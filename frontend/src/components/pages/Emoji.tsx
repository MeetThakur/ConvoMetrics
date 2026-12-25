import React, { useState } from 'react';
import { ChatAnalytics } from '../../types';
import { own, pct, plural } from '../../lib/format';
import { useInView } from '../../lib/motion';
import { useNames } from '../../lib/names';
import { Bars } from '../charts/Bars';
import { NextPage, Pair, Person, PersonPicker, Section, Stats } from '../parts';

export const Emoji: React.FC<{ data: ChatAnalytics }> = ({ data }) => {
  const { label, color } = useNames();
  const [who, setWho] = useState('');
  const [ref, seen] = useInView<HTMLOListElement>();
  const { emojis, participants: people, overview: o, insights: ins } = data;
  const top = !who ? emojis.overall : own(emojis.by_sender, who) ?? [];
  const max = Math.max(...top.map((e) => e.count), 1);
  const favourites = people.map((p) => ({ name: p.name, list: (own(emojis.by_sender, p.name) ?? []).slice(0, 5) })).filter((f) => f.list.length);
  const alone = ins.tone.reduce((n, p) => n + p.emoji_only, 0);
  const rate = (n: number, of: number) => (n / Math.max(of, 1)) * 100;
  const [first, second] = emojis.overall;

  return (
    <>
      <Stats
        items={[
          { label: 'Emoji sent', value: o.emojis_total.toLocaleString() },
          { label: 'In 100 messages', value: rate(o.emojis_total, o.total_messages).toFixed(0) },
          { label: 'Messages with only emoji', value: alone.toLocaleString(), note: `${pct(rate(alone, o.total_messages))} of all messages` },
          ...(first ? [{ label: first.count === second?.count ? 'Among the most used' : 'Most used', value: first.emoji, note: plural(first.count, 'time') }] : []),
        ]}
      />
      {!emojis.overall.length ? (
        <p className="mt-10 text-muted">Nobody has used an emoji here.</p>
      ) : (
        <>
          <Section title="Most used" aside={<PersonPicker about="Whose emoji" value={who} names={people.map((p) => p.name)} onChange={setWho} />}>
            {top.length ? (
              <ol ref={ref} className={`grid grid-cols-4 sm:grid-cols-5 gap-x-4 md:gap-x-8 gap-y-8 ${seen ? 'is-in' : ''}`}>
                {top.map((e, i) => (
                  <li key={e.emoji} className="text-center">
                    <span className="block text-[2.375rem] md:text-[3rem] leading-none">{e.emoji}</span>
                    <span className="block mt-3 font-semibold">{e.count.toLocaleString()}</span>
                    <span aria-hidden="true" className="block mt-2 h-1.5 rounded-full bg-soft overflow-hidden">
                      <span
                        className="block h-full rounded-full grow-x"
                        style={{ width: `${(e.count / max) * 100}%`, backgroundColor: !who ? `rgb(var(--h${e.count === max ? 6 : 3}))` : color(who), transitionDelay: `${i * 30}ms` }}
                      />
                    </span>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="text-muted">{label(who)} hasn’t used any.</p>
            )}
          </Section>

          {people.length > 1 && (
            <Section title="Everyone’s favourites">
              <ul className="border-b border-line">
                {favourites.map((f) => (
                  <li key={f.name} className="grid grid-cols-[minmax(0,1fr)] md:grid-cols-[13rem_minmax(0,1fr)] gap-x-6 gap-y-3 border-t border-line py-4 items-center">
                    <Person name={f.name} className="font-semibold" />
                    <span className="flex flex-wrap gap-x-6 gap-y-2">
                      {f.list.map((e) => (
                        <span key={e.emoji} className="inline-flex items-center gap-2">
                          <span className="text-[1.5rem] leading-none">{e.emoji}</span>
                          <span className="text-muted">{e.count.toLocaleString()}</span>
                        </span>
                      ))}
                    </span>
                  </li>
                ))}
              </ul>
            </Section>
          )}

          {people.length > 1 && (
            <Pair>
              <Section title="Who sends the most">
                <Bars
                  items={[...people]
                    .sort((a, b) => b.emojis - a.emojis)
                    .map((p) => ({ key: p.name, label: label(p.name), value: p.emojis, color: color(p.name), note: `${rate(p.emojis, p.messages).toFixed(0)} in 100 messages` }))}
                />
              </Section>
              <Section title="Who sends nothing but emoji">
                <Bars
                  items={[...ins.tone]
                    .sort((a, b) => b.emoji_only - a.emoji_only)
                    .map((p) => ({ key: p.name, label: label(p.name), value: p.emoji_only, color: color(p.name), note: `${pct(rate(p.emoji_only, p.messages))} of their messages` }))}
                />
              </Section>
            </Pair>
          )}
        </>
      )}
      <NextPage to="media" name="Links and media" about="Photos, videos, stickers and where the links go" />
    </>
  );
};
