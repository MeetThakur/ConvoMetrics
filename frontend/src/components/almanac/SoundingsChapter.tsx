import React, { useState } from 'react';
import { ChatAnalytics } from '../../types';
import { pct, plural, rankOf } from '../../lib/format';
import { scrollStyle } from '../../lib/motion';
import { useNames } from '../../lib/names';
import { Bars } from '../Bars';
import { RankedList, Section, UserSelect } from '../Section';
import { Buoy, Chapter, More, PeopleTable, Person } from './parts';
import { WordSearch } from './WordSearch';
import { WordWater } from './WordWater';

// Past this the others have all but never said the word, and "336 times more" is noise.
const RARE = 20;
const lift = (n: number) => (n >= RARE ? 'hardly ever by anyone else' : `${n} times more than others`);

/** The words, emoji and habits in the messages. */
export const SoundingsChapter: React.FC<{ data: ChatAnalytics }> = ({ data }) => {
  const { label, color, scrub, isNameWord } = useNames();
  const [who, setWho] = useState('All');
  const [emojiWho, setEmojiWho] = useState('All');
  // Counted, so tapping the same word again looks it up again.
  const [query, setQuery] = useState({ word: '', n: 0 });
  const { words, emojis, participants: people, insights: ins } = data;
  const { style, tone, vocabulary, common_messages: common } = ins;
  const names = people.map((p) => p.name);

  // With names hidden, leave out words that are someone's name so the list doesn't give them away.
  const list = (who === 'All' ? words.overall : words.by_sender[who] ?? []).filter((w) => !isNameWord(w.word));
  const signatures = vocabulary.per_sender.map((p) => ({ ...p, signature: p.signature.filter((s) => !isNameWord(s.word)) })).filter((p) => p.signature.length);
  const topEmoji = (emojiWho === 'All' ? emojis.overall : emojis.by_sender[emojiWho] ?? []).slice(0, 10);
  const favourites = people.map((p) => ({ name: p.name, top: emojis.by_sender[p.name]?.[0] })).filter((f) => f.top);
  const longest = vocabulary.longest_message;

  const lookUp = (w: string) => {
    setQuery((q) => ({ word: w, n: q.n + 1 }));
    document.getElementById('search')?.scrollIntoView({ block: 'center', behavior: scrollStyle() });
  };

  const share = (n: number, of: number) => (n / Math.max(of, 1)) * 100;
  const habits: { title: string; note: string; rows: { name: string; n: number; share: number }[] }[] = [
    { title: 'Questions', note: 'Messages with a question mark', rows: style.map((p) => ({ name: p.name, n: p.questions, share: share(p.questions, p.messages) })) },
    { title: 'Exclamations', note: 'Messages with an exclamation mark', rows: style.map((p) => ({ name: p.name, n: p.exclamations, share: share(p.exclamations, p.messages) })) },
    { title: 'Laughter', note: 'haha, lol, 😂 and similar', rows: tone.map((p) => ({ name: p.name, n: p.laughs, share: p.laugh_share })) },
    { title: 'Shouting', note: 'Messages in ALL CAPS', rows: tone.map((p) => ({ name: p.name, n: p.caps, share: p.caps_share })) },
    { title: 'Emoji only', note: 'Messages with nothing but emoji', rows: tone.map((p) => ({ name: p.name, n: p.emoji_only, share: share(p.emoji_only, p.messages) })) },
    { title: 'Late nights', note: 'Messages between midnight and 5 AM', rows: style.map((p) => ({ name: p.name, n: p.night, share: share(p.night, p.messages) })) },
  ];

  return (
    <Chapter id="soundings" name="Your words" about="What you say most, and who says it">
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 mb-5">
        <p className="text-muted">Common filler words are left out. Tap a word to look it up.</p>
        {people.length > 1 && <UserSelect value={who} names={names} onChange={setWho} />}
      </div>
      {list.length ? <WordWater words={list} onPick={lookUp} /> : <p className="text-muted">Not enough words to chart yet.</p>}

      <div className="mt-12">
        <WordSearch index={data.word_index} query={query} />
      </div>

      {signatures.length > 1 && (
        <div className="mt-16">
          <h3 className="title text-[1.5rem]">Signature words</h3>
          <p className="text-muted mt-1 mb-5">Words one person uses far more than anyone else. The figure is how many times more.</p>
          <ul className="border-t border-ink/80">
            {signatures.map((p) => (
              <li key={p.name} className="grid md:grid-cols-[12rem_1fr] gap-x-6 gap-y-3 border-b border-rule py-5 items-baseline">
                <span className="font-medium min-w-0">
                  <Person name={p.name} />
                </span>
                <span className="flex flex-wrap gap-x-6">
                  {p.signature.map((s) => (
                    <button
                      key={s.word}
                      onClick={() => lookUp(s.word)}
                      aria-label={`Look up “${s.word}”, said ${plural(s.count, 'time')}, ${lift(s.lift)}`}
                      className="water text-2xl leading-tight min-h-[2.75rem] px-1 -mx-1 hover:text-accent transition-colors duration-200"
                    >
                      {s.word}
                      <span className="ml-1 not-italic font-sans text-xs text-muted">{s.lift >= RARE ? 'hardly anyone else' : `${s.lift}×`}</span>
                    </button>
                  ))}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {emojis.overall.length > 0 && (
        <div className="mt-16">
          <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3 mb-5">
            <h3 className="title text-[1.5rem]">Emoji</h3>
            {people.length > 1 && <UserSelect value={emojiWho} names={names} onChange={setEmojiWho} />}
          </div>
          {topEmoji.length ? (
            <ol className="grid grid-cols-5 md:grid-cols-10 border-y border-ink/80">
              {topEmoji.map((e, i) => (
                <li key={e.emoji} className={`py-6 text-center border-rule ${i >= 5 ? 'border-t md:border-t-0' : ''}`}>
                  <span className="block text-[2.25rem] leading-none">{e.emoji}</span>
                  <span className="block mt-3 water text-xl leading-none">{e.count.toLocaleString()}</span>
                </li>
              ))}
            </ol>
          ) : (
            <p className="text-muted">{label(emojiWho)} hasn't used any.</p>
          )}
          {favourites.length > 1 && (
            <p className="mt-4 flex flex-wrap gap-x-6 gap-y-1.5 text-muted">
              {favourites.slice(0, 8).map((f) => (
                <span key={f.name} className="inline-flex items-center gap-2">
                  <Buoy name={f.name} />
                  {label(f.name)}’s favourite is <span className="text-xl leading-none">{f.top!.emoji}</span>
                </span>
              ))}
            </p>
          )}
        </div>
      )}

      <More what="Writing habits, vocabulary, repeated messages and the top fifteen words">
        <div className="grid md:grid-cols-2 gap-x-12">
          {habits.map((h) => (
            <Section key={h.title} title={h.title} note={h.note}>
              {h.rows.every((r) => !r.n) ? (
                <p className="text-muted">None in this chat.</p>
              ) : (
                <Bars
                  items={[...h.rows].sort((a, b) => b.n - a.n).map((r) => ({ label: label(r.name), value: r.n, color: color(r.name), detail: `${pct(r.share)} of theirs` }))}
                />
              )}
            </Section>
          ))}
        </div>

        <Section title="Vocabulary" note="Richness is unique words divided by the square root of all words, so it is fair to people who write less.">
          <PeopleTable
            heads={['Words', 'Different words', 'Richness']}
            rows={vocabulary.per_sender.map((p) => ({ name: p.name, cells: [p.words.toLocaleString(), p.unique_words.toLocaleString(), p.richness] }))}
          />
          {longest && (
            <figure className="mt-10 max-w-2xl">
              <blockquote className="water text-2xl leading-snug">
                “{scrub(longest.preview.length >= 160 ? longest.preview.replace(/[\s,.]+\S*$/, '…') : longest.preview)}”
              </blockquote>
              <figcaption className="mt-3 text-muted">
                The longest message, {plural(longest.words, 'word')} from {label(longest.sender)} on {longest.date}
              </figcaption>
            </figure>
          )}
        </Section>

        <div className="grid lg:grid-cols-2 gap-x-12">
          <Section title="Top fifteen words" note={who === 'All' ? 'Number of times used' : `Number of times ${label(who)} used them`}>
            {list.length ? (
              <Bars items={list.slice(0, 15).map((w) => ({ label: w.word, value: w.count }))} />
            ) : (
              <p className="text-muted">No words to count here.</p>
            )}
          </Section>
          {common.length > 0 && (
            <Section title="Repeated messages" note="The same exact text, sent many times">
              <RankedList>
                {common.map((m, i) => (
                  <li key={m.text} className="grid grid-cols-[1.5rem_minmax(0,1fr)_auto] gap-3 py-2.5 items-baseline">
                    <span className="text-muted">{rankOf(common.map((x) => x.count), i)}</span>
                    <span className="min-w-0">
                      <span className="water text-lg break-words">“{scrub(m.text)}”</span>{' '}
                      <span className="text-muted text-sm">mostly {label(m.top_sender)}</span>
                    </span>
                    <span>{m.count.toLocaleString()}×</span>
                  </li>
                ))}
              </RankedList>
            </Section>
          )}
        </div>
      </More>
    </Chapter>
  );
};
