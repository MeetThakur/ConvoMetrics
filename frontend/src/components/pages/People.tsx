import React, { useMemo, useState } from 'react';
import { ChatAnalytics } from '../../types';
import { formatReply, own, pct, plural, rankOf } from '../../lib/format';
import { useInView, useWidth } from '../../lib/motion';
import { useNames } from '../../lib/names';
import { periodsOf } from '../../lib/periods';
import { useNarrow } from '../../lib/useNarrow';
import { Bars, Split } from '../charts/Bars';
import { Months } from '../charts/Months';
import { Dot, NextPage, PeopleTable, Person, Section } from '../parts';

const balanceWord = (b: number) => (b >= 90 ? 'close to even' : b >= 75 ? 'fairly even' : b >= 50 ? 'a little one-sided' : 'mostly one person');

interface Question {
  ask: string;
  rows: { name: string; value: number; show: string }[];
  /** Two amounts to compare, not two parts of a whole. */
  apart?: boolean;
  /** For reply times the smaller number wins. */
  low?: boolean;
}

/** Two people, one either side: parts of a whole share one bar, amounts grow outward from the middle. */
const Versus: React.FC<{ questions: Question[]; a: string; b: string }> = ({ questions, a, b }) => {
  const { label, color } = useNames();
  const [ref, seen] = useInView<HTMLDivElement>();
  return (
    <div ref={ref} className={`grid grid-cols-[minmax(0,1fr)] lg:grid-cols-2 gap-x-14 ${seen ? 'is-in' : ''}`}>
      {questions.map((q) => {
        const va = q.rows.find((r) => r.name === a);
        const vb = q.rows.find((r) => r.name === b);
        if (!va || !vb) return null;
        const most = Math.max(va.value, vb.value) || 1;
        const level = va.show === vb.show; // the same once rounded, so neither is picked out
        const aWins = !level && va.value > vb.value !== !!q.low;
        const cell = (win: boolean) => `figure text-[1.75rem] ${win || level ? '' : 'text-muted'}`;
        return (
          <div key={q.ask} className="border-t border-line pt-4 pb-6">
            <p className="text-muted">{q.ask}</p>
            <div className="mt-3 flex items-end justify-between gap-4 [overflow-wrap:anywhere]">
              <span className="min-w-0">
                <span className={cell(aWins)}>{va.show}</span>
                <span className="mt-1.5 flex items-center gap-2 text-[0.9063rem]">
                  <Dot name={a} />
                  {label(a)}
                </span>
              </span>
              <span className="min-w-0 text-right">
                <span className={cell(!level && !aWins)}>{vb.show}</span>
                <span className="mt-1.5 flex items-center justify-end gap-2 text-[0.9063rem]">
                  {label(b)}
                  <Dot name={b} />
                </span>
              </span>
            </div>
            <div aria-hidden="true" className="mt-3">
              {q.apart ? (
                <span className="grid grid-cols-2 gap-[3px] h-2.5">
                  <span className="rounded-[5px] bg-soft">
                    <span className="block h-full rounded-[5px] ml-auto grow-x !origin-right" style={{ width: `${(va.value / most) * 100}%`, backgroundColor: color(a) }} />
                  </span>
                  <span className="rounded-[5px] bg-soft">
                    <span className="block h-full rounded-[5px] grow-x" style={{ width: `${(vb.value / most) * 100}%`, backgroundColor: color(b) }} />
                  </span>
                </span>
              ) : (
                <Split
                  label=""
                  parts={[
                    { key: a, value: va.value, color: color(a) },
                    { key: b, value: vb.value, color: color(b) },
                  ]}
                />
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
};

/** The most people named in one place in a big group. */
const MOST = 8;

/** For a group: who leads each question, and the two behind them. */
const Leaders: React.FC<{ questions: Question[] }> = ({ questions }) => (
  <dl className="border-b border-line">
    {questions.map((q) => {
      const sorted = [...q.rows].sort((x, y) => (q.low ? x.value - y.value : y.value - x.value));
      if (!sorted.length) return null;
      // People who read the same share the lead, under one figure when there are several of them.
      const leads = sorted.filter((r) => r.show === sorted[0].show);
      const rest = sorted.slice(leads.length, 3);
      return (
        <div key={q.ask} className="grid grid-cols-[minmax(0,1fr)] md:grid-cols-[13rem_minmax(0,1fr)] gap-x-6 gap-y-3 border-t border-line py-4 items-baseline">
          <dt className="text-muted">{q.ask}</dt>
          <dd className="min-w-0 grid grid-cols-2 md:grid-cols-3 gap-x-6 gap-y-3">
            {leads.length > 2 ? (
              <span className="col-span-2 md:col-span-3">
                <span className="figure block text-[1.625rem]">{leads[0].show}</span>
                <span className="mt-1.5 flex flex-wrap gap-x-5 gap-y-1">
                  {leads.length === sorted.length ? 'Everyone' : leads.slice(0, MOST).map((r) => <Person key={r.name} name={r.name} />)}
                  {leads.length < sorted.length && leads.length > MOST && <span className="text-muted">and {leads.length - MOST} more</span>}
                </span>
              </span>
            ) : (
              [...leads, ...rest].map((r, i) => (
                <span key={r.name} className={`min-w-0 ${i < leads.length ? '' : 'text-muted'}`}>
                  <span className="figure block text-[1.625rem]">{r.show}</span>
                  <Person name={r.name} className="mt-1.5" />
                </span>
              ))
            )}
          </dd>
        </div>
      );
    })}
  </dl>
);

const looksLikePhone = (n: string) => /^\+?[\d\s()-]{7,}$/.test(n);

/** What everyone is called, here and in everything saved from here. */
const Rename: React.FC<{ people: string[] }> = ({ people }) => {
  const names = useNames();
  return (
    <Section
      id="names"
      title="Change names"
      note={
        names.hidden
          ? 'Names are hidden, so this is switched off. Show names to change them.'
          : people.some(looksLikePhone)
          ? 'Some of these are phone numbers. Give them names and they change everywhere.'
          : 'Change how anyone is shown. It applies everywhere, and only on this device.'
      }
    >
      <ul className="grid md:grid-cols-2 gap-x-14 border-b border-line md:border-b-0">
        {people.map((n) => (
          <li key={n} className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] items-center gap-4 py-2.5 border-t border-line" title={names.hidden ? undefined : n}>
            <span className="inline-flex items-baseline gap-2 min-w-0">
              <Dot name={n} />
              <span className="min-w-0 [overflow-wrap:anywhere]">{names.hidden ? names.alias(n) : n}</span>
            </span>
            <input
              type="text"
              value={names.hidden ? '' : own(names.custom, n) ?? ''}
              disabled={names.hidden}
              onChange={(e) => names.rename(n, e.target.value)}
              placeholder="Show as"
              aria-label={`Show ${names.hidden ? names.alias(n) : n} as`}
              className="field w-full min-w-0"
            />
          </li>
        ))}
      </ul>
    </Section>
  );
};

export const People: React.FC<{ data: ChatAnalytics }> = ({ data }) => {
  const { label, color } = useNames();
  const narrow = useNarrow();
  const [ref, width] = useWidth<HTMLDivElement>();
  const [at, setAt] = useState<number | null>(null);
  const { participants: people, insights: ins, overview: o, wrapped: w } = data;
  const { share_over_time: share, openers, responsiveness: r, tone, style } = ins;
  const periods = useMemo(() => periodsOf(data, narrow ? 24 : 60), [data, narrow]);
  const drawn = useMemo(() => share.people.map((name) => ({ name, label: label(name), color: color(name) })), [share, label, color]);
  const awards = w.awards ?? [];
  const pair = people.length === 2;
  const read = at === null ? null : periods[Math.min(at, periods.length - 1)];
  const per100 = (n: number, of: number) => Math.round((n / Math.max(of, 1)) * 100);

  const questions: Question[] = [
    { ask: 'Sends the messages', rows: people.map((p) => ({ name: p.name, value: p.percentage, show: pct(p.percentage) })) },
    { ask: 'Starts the conversation', rows: openers.per_sender.map((p) => ({ name: p.name, value: p.opened_share, show: pct(p.opened_share) })) },
    { ask: 'Has the last word', rows: openers.per_sender.map((p) => ({ name: p.name, value: p.closed_share, show: pct(p.closed_share) })) },
    { ask: 'Writes first in the day', rows: openers.per_sender.map((p) => ({ name: p.name, value: p.first_of_day_share, show: pct(p.first_of_day_share) })) },
    { ask: 'Usual time to reply', low: true, apart: true, rows: r.per_sender.map((p) => ({ name: p.name, value: p.median_minutes, show: formatReply(p.median_minutes) })) },
    { ask: 'Words in a message', apart: true, rows: people.map((p) => ({ name: p.name, value: p.avg_words, show: String(p.avg_words) })) },
    { ask: 'Messages with a laugh in', apart: true, rows: tone.map((p) => ({ name: p.name, value: p.laugh_share, show: pct(p.laugh_share) })) },
    { ask: 'Questions in 100 messages', apart: true, rows: style.map((p) => ({ name: p.name, value: per100(p.questions, p.messages), show: String(per100(p.questions, p.messages)) })) },
    { ask: 'Emoji in 100 messages', apart: true, rows: people.map((p) => ({ name: p.name, value: per100(p.emojis, p.messages), show: String(per100(p.emojis, p.messages)) })) },
  ];

  return (
    <>
      <div className="mt-8">
        {people.length === 1 ? (
          <p className="text-[1.1875rem]">
            Only {label(people[0].name)} wrote in this chat, {plural(people[0].messages, 'message')} in all.
          </p>
        ) : pair ? (
          <>
            <div className="flex justify-between gap-6">
              {people.map((p, i) => (
                <div key={p.name} className={`min-w-0 ${i ? 'text-right' : ''}`}>
                  <p className="figure text-[clamp(2.5rem,7vw,4.25rem)]">{pct(p.percentage)}</p>
                  <p className="mt-2 text-[1.0313rem]">
                    <Person name={p.name} className="font-semibold" /> <span className="text-muted whitespace-nowrap">{plural(p.messages, 'message')}</span>
                  </p>
                </div>
              ))}
            </div>
            <div className="mt-5">
              <Split
                height="h-5"
                label={people.map((p) => `${label(p.name)} ${pct(p.percentage)}`).join(', ')}
                parts={people.map((p) => ({ key: p.name, value: p.messages, color: color(p.name) }))}
              />
            </div>
          </>
        ) : (
          <Bars
            columns={people.length > 5}
            items={people.map((p, i) => ({
              key: p.name,
              label: (
                <span className="flex">
                  <span className="w-7 shrink-0 text-muted">{rankOf(people, i, (x) => x.messages)}</span>
                  <span className="min-w-0">{label(p.name)}</span>
                </span>
              ),
              value: p.messages,
              color: color(p.name),
              note: pct(p.percentage),
            }))}
          />
        )}
        {people.length > 1 && (
          <p className="mt-4 text-muted">
            That is {balanceWord(o.balance)}, {o.balance} out of 100 for balance. At 100 everyone sends the same amount.
          </p>
        )}
      </div>

      {people.length > 1 && (
        <Section title={pair ? 'Side by side' : 'Who leads'} note="The usual reply leaves out gaps over 6 hours, and shorter is faster.">
          {pair ? <Versus questions={questions.slice(1)} a={people[0].name} b={people[1].name} /> : <Leaders questions={questions.slice(1)} />}
        </Section>
      )}

      {people.length > 1 && periods.length > 1 && (
        <Section
          title="Who wrote when"
          note={
            read
              ? `${read.label}: ${drawn.map((p, k) => `${p.label} ${pct((read.counts[k] / Math.max(read.total, 1)) * 100)}`).join(', ')}`
              : `Each person’s part of the messages, by ${share.granularity}`
          }
        >
          <div className="mb-5 flex flex-wrap gap-x-5 gap-y-1 text-[0.9375rem]">
            {drawn.map((p) => (
              <Person key={p.name} name={p.name} />
            ))}
          </div>
          <div ref={ref}>
            <Months shares periods={periods} people={drawn} width={width} height={narrow ? 200 : 260} at={at} onAt={setAt} label={`Share of messages by ${share.granularity}`} />
          </div>
        </Section>
      )}

      {people.length > 1 && awards.length > 0 && (
        <Section title="Titles" note="A tie means nobody gets it.">
          <ul className="grid md:grid-cols-2 gap-x-14 border-b border-line md:border-b-0">
            {awards.map((a) => (
              <li key={a.title} className="border-t border-line py-4">
                <span className="flex flex-wrap items-baseline justify-between gap-x-4">
                  <span className="text-[1.0625rem] font-semibold tracking-[-0.018em]">{a.title}</span>
                  <Person name={a.recipient} className="font-medium" />
                </span>
                <span className="block mt-0.5 text-muted">{a.description.replace(/\b[AP]M\b/g, (m) => m.toLowerCase())}</span>
              </li>
            ))}
          </ul>
        </Section>
      )}

      <Section title={people.length > 1 ? 'Everyone’s totals' : 'Totals'}>
        <PeopleTable
          heads={['Messages', 'Share', 'Words', 'Words a message', 'Characters', 'Emoji']}
          rows={people.map((p) => ({
            name: p.name,
            cells: [p.messages.toLocaleString(), pct(p.percentage), p.words.toLocaleString(), p.avg_words, p.chars.toLocaleString(), p.emojis.toLocaleString()],
          }))}
        />
      </Section>

      <Rename people={people.map((p) => p.name)} />
      <NextPage to="activity" name="Activity" about="Every day, every hour, the streaks and the records" />
    </>
  );
};
