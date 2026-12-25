import React, { useState } from 'react';
import { ChatAnalytics } from '../../types';
import { own, pct, plural, rankOf } from '../../lib/format';
import { scrollStyle } from '../../lib/motion';
import { useNames } from '../../lib/names';
import { Bars } from '../charts/Bars';
import { NextPage, PeopleTable, Person, PersonPicker, RankRow, Rows, Section, Stats } from '../parts';
import { WordSearch } from '../WordSearch';

// Past this the others have all but never said the word, and "336 times more" is noise.
const RARE = 20;
const lift = (n: number) => (n >= RARE ? 'hardly ever said by anyone else' : `${n} times more than others`);

export const Words: React.FC<{ data: ChatAnalytics }> = ({ data }) => {
  const { label, color, scrub, isNameWord } = useNames();
  const [picked, setWho] = useState('');
  // A new object each time, so picking the same word again looks it up again.
  const [query, setQuery] = useState({ word: '' });
  const { words, participants: people, insights: ins, overview: o, wrapped: w } = data;
  const who = people.some((p) => p.name === picked) ? picked : ''; // this page stays up when the dates change
  const { style, tone, vocabulary, common_messages: common } = ins;

  // With names hidden, leave out words that are someone's name so the list doesn't give them away.
  const list = (!who ? words.overall : own(words.by_sender, who) ?? []).filter((x) => !isNameWord(x.word));
  const signatures = vocabulary.per_sender.map((p) => ({ ...p, signature: p.signature.filter((s) => !isNameWord(s.word)) })).filter((p) => p.signature.length);
  const longest = vocabulary.longest_message;

  const lookUp = (word: string) => {
    setQuery({ word });
    document.getElementById('search')?.scrollIntoView({ block: 'start', behavior: scrollStyle() });
  };

  const share = (n: number, of: number) => (n / Math.max(of, 1)) * 100;
  const habits: { title: string; note: string; rows: { name: string; n: number; share: number }[] }[] = [
    { title: 'Questions', note: 'With a question mark', rows: style.map((p) => ({ name: p.name, n: p.questions, share: share(p.questions, p.messages) })) },
    { title: 'Laughter', note: 'haha, lol, 😂 and similar', rows: tone.map((p) => ({ name: p.name, n: p.laughs, share: p.laugh_share })) },
    { title: 'Exclamations', note: 'With an exclamation mark', rows: style.map((p) => ({ name: p.name, n: p.exclamations, share: share(p.exclamations, p.messages) })) },
    { title: 'Shouting', note: 'All in capitals', rows: tone.map((p) => ({ name: p.name, n: p.caps, share: p.caps_share })) },
    { title: 'Late nights', note: 'Sent between midnight and 5 am', rows: style.map((p) => ({ name: p.name, n: p.night, share: share(p.night, p.messages) })) },
    { title: 'Emoji only', note: 'Nothing but emoji', rows: tone.map((p) => ({ name: p.name, n: p.emoji_only, share: share(p.emoji_only, p.messages) })) },
  ];

  return (
    <>
      <Stats
        items={[
          { label: 'Words', value: o.total_words.toLocaleString() },
          { label: 'Different words', value: vocabulary.unique_words_total.toLocaleString() },
          { label: 'In print', value: w.book_pages.toLocaleString(), unit: w.book_pages === 1 ? 'page' : 'pages', note: 'At about 250 words to a page' },
          { label: 'Longest message', value: (longest?.words ?? 0).toLocaleString(), unit: longest?.words === 1 ? 'word' : 'words', note: longest ? `${label(longest.sender)}, ${longest.date}` : undefined },
        ]}
      />

      <div className="mt-10">
        <WordSearch index={data.word_index} query={query} />
      </div>

      <Section
        title="Most used words"
        note="Common words like “the” are left out. Select one to look it up."
        aside={<PersonPicker about="Whose words" value={who} names={people.map((p) => p.name)} onChange={setWho} />}
      >
        {list.length ? (
          <Bars columns={list.length > 8} items={list.map((x) => ({ key: x.word, label: x.word, value: x.count, onPick: () => lookUp(x.word), say: `Look up “${x.word}”, said ${plural(x.count, 'time')}` }))} />
        ) : (
          <p className="text-muted">Not enough words to count yet.</p>
        )}
      </Section>

      {signatures.length > 1 && (
        <Section title="Words they own" note="Said far more by one person than by anyone else. The figure is how many times more.">
          <ul className="border-b border-line">
            {signatures.map((p) => (
              <li key={p.name} className="grid grid-cols-[minmax(0,1fr)] md:grid-cols-[13rem_minmax(0,1fr)] gap-x-6 gap-y-3 border-t border-line py-5 items-baseline">
                <Person name={p.name} className="font-semibold" />
                <span className="flex flex-wrap gap-2">
                  {p.signature.map((s) => (
                    <button
                      key={s.word}
                      onClick={() => lookUp(s.word)}
                      aria-label={`Look up “${s.word}”, said ${plural(s.count, 'time')}, ${lift(s.lift)}`}
                      className="inline-flex items-baseline gap-1.5 rounded-[10px] bg-soft px-3 py-2 min-h-[2.75rem] font-medium transition-colors hover:bg-line [overflow-wrap:anywhere]"
                    >
                      {s.word}
                      <span className="text-[0.875rem] font-normal text-muted">{s.lift >= RARE ? 'only them' : `${s.lift}×`}</span>
                    </button>
                  ))}
                </span>
              </li>
            ))}
          </ul>
        </Section>
      )}

      <Section title="Habits" note="Messages of each kind, and what part of their own messages that is">
        <div className="grid grid-cols-[minmax(0,1fr)] md:grid-cols-2 gap-x-14 gap-y-9">
          {habits.map((h) => (
            <div key={h.title} className="min-w-0">
              <h3 className="text-[1.0625rem]">
                {h.title} <span className="ml-1 font-normal tracking-normal text-[0.9063rem] text-muted">{h.note}</span>
              </h3>
              <div className="mt-4">
                {h.rows.every((r) => !r.n) ? (
                  <p className="text-muted">None in this chat.</p>
                ) : (
                  <Bars items={[...h.rows].sort((a, b) => b.n - a.n).slice(0, 8).map((r) => ({ key: r.name, label: label(r.name), value: r.n, color: color(r.name), note: pct(r.share) }))} />
                )}
                {h.rows.length > 8 && <p className="text-[0.9063rem] text-muted">The top 8 of {h.rows.length}.</p>}
              </div>
            </div>
          ))}
        </div>
      </Section>

      <Section title="Vocabulary" note="Counts words of three letters or more. Richness is different words divided by the square root of them all, so it is fair to people who write less.">
        <PeopleTable
          heads={['Words counted', 'Different words', 'Richness', 'Longest message']}
          rows={vocabulary.per_sender.map((p) => ({
            name: p.name,
            cells: [p.words.toLocaleString(), p.unique_words.toLocaleString(), p.richness, p.longest_message ? plural(p.longest_message.words, 'word') : 'None'],
          }))}
        />
      </Section>

      {longest && (
        <Section title="The longest message">
          <figure className="max-w-[46rem]">
            <blockquote className="text-[1.25rem] leading-[1.5] [overflow-wrap:anywhere]">“{scrub(longest.preview)}”</blockquote>
            <figcaption className="mt-3 text-muted flex flex-wrap gap-x-2">
              <Person name={longest.sender} className="text-ink font-medium" />
              {longest.date}, {plural(longest.words, 'word')} and {plural(longest.chars, 'character')}
            </figcaption>
          </figure>
        </Section>
      )}

      {common.length > 0 && (
        <Section title="Sent again and again" note="The same exact message, many times over">
          <div className="grid grid-cols-[minmax(0,1fr)] md:grid-cols-2 gap-x-14">
            {[common.slice(0, Math.ceil(common.length / 2)), common.slice(Math.ceil(common.length / 2))].map((half, k) =>
              half.length ? (
                <Rows key={k} ordered>
                  {half.map((m) => (
                    <RankRow
                      key={m.text}
                      rank={rankOf(common, common.indexOf(m), (x) => x.count)}
                      value={`${m.count.toLocaleString()} times`}
                      note={people.length > 1 ? `${m.top_sender_count === m.count ? 'All' : m.top_sender_count.toLocaleString()} from ${label(m.top_sender)}` : undefined}
                    >
                      {scrub(m.text)}
                    </RankRow>
                  ))}
                </Rows>
              ) : null,
            )}
          </div>
        </Section>
      )}

      <NextPage to="emoji" name="Emoji" about="The favourites, and who uses them" />
    </>
  );
};
