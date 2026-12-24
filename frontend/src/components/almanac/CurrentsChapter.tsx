import React, { useMemo } from 'react';
import { ChatAnalytics, Insights } from '../../types';
import { formatDuration, formatReply, pct, plural, rankOf } from '../../lib/format';
import { useNames } from '../../lib/names';
import { useInView } from '../../lib/motion';
import { Bars } from '../Bars';
import { RankedList, Section } from '../Section';
import { Currents } from '../tide/Currents';
import { Chapter, Fig, Lead, More, PeopleTable, Person } from './parts';

const balanceWord = (b: number) => (b >= 90 ? 'close to even' : b >= 75 ? 'fairly even' : b >= 50 ? 'a little one-sided' : 'mostly one person');
/** "within a minute" / "over 3 min": avoids the clumsy "over under a minute". */
const spanLabel = (minutes: number) => (minutes < 1 ? 'within a minute' : `over ${formatDuration(minutes)}`);

interface Question {
  ask: string;
  rows: { name: string; value: number; show: string }[];
  /** Two amounts to compare, not two parts of a whole. */
  apart?: boolean;
  /** For reply times the smaller number wins. */
  low?: boolean;
}

/**
 * For two people, one either side of the middle. Shares are a pull on one rope; amounts are two bars that
 * grow outward from the middle on the same scale.
 */
const Pull: React.FC<{ questions: Question[]; a: string; b: string }> = ({ questions, a, b }) => {
  const { label, color } = useNames();
  const [ref, seen] = useInView<HTMLDivElement>();
  return (
    <div ref={ref} className={`border-t border-ink/80 ${seen ? 'is-in' : ''}`}>
      <div className="grid grid-cols-2 gap-4 py-3 border-b border-rule font-medium">
        <Person name={a} />
        <span className="justify-self-end min-w-0">
          <Person name={b} />
        </span>
      </div>
      {questions.map((q) => {
        const va = q.rows.find((r) => r.name === a);
        const vb = q.rows.find((r) => r.name === b);
        if (!va || !vb) return null;
        const share = (va.value / (va.value + vb.value || 1)) * 100;
        const most = Math.max(va.value, vb.value) || 1;
        const level = va.show === vb.show; // the same once rounded, so neither is picked out
        const aWins = !level && va.value > vb.value !== !!q.low;
        const cell = (win: boolean) => `water leading-none ${win || level ? 'text-[2rem]' : 'text-[1.5rem] text-muted'}`;
        return (
          <div key={q.ask} className="py-4 border-b border-rule">
            <div className="grid grid-cols-[1fr_auto_1fr] items-baseline gap-3">
              <span className={cell(aWins)}>
                <span className="sr-only">{label(a)}: </span>
                {va.show}
              </span>
              <span className="text-center text-muted">{q.ask}</span>
              <span className={`text-right ${cell(!level && !aWins)}`}>
                <span className="sr-only">{label(b)}: </span>
                {vb.show}
              </span>
            </div>
            {q.apart ? (
              <div aria-hidden="true" className="relative mt-3 grid grid-cols-2 h-2">
                <span className="block h-full bg-d1/70">
                  <span className="block h-full ml-auto grow-x !origin-right" style={{ width: `${(va.value / most) * 100}%`, backgroundColor: color(a) }} />
                </span>
                <span className="block h-full bg-d1/70">
                  <span className="block h-full grow-x" style={{ width: `${(vb.value / most) * 100}%`, backgroundColor: color(b) }} />
                </span>
                <span className="absolute left-1/2 -top-1 -bottom-1 w-[1.5px] bg-ink" />
              </div>
            ) : (
              <div aria-hidden="true" className="relative mt-3 flex h-2">
                <span className="block h-full grow-x" style={{ width: `${share}%`, backgroundColor: color(a) }} />
                <span className="block h-full flex-1" style={{ backgroundColor: color(b) }} />
                <span className="absolute left-1/2 -top-1 -bottom-1 w-[1.5px] bg-ink" />
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};

/** The most people named in one place in a big group. */
const MOST = 8;
const BIG = 'water shrink-0 whitespace-nowrap text-[2rem] leading-none';

/** For a group: who leads each question, and the two behind them. */
const Leaders: React.FC<{ questions: Question[] }> = ({ questions }) => (
  <dl className="border-t border-ink/80">
    {questions.map((q) => {
      const sorted = [...q.rows].sort((x, y) => (q.low ? x.value - y.value : y.value - x.value));
      if (!sorted.length) return null;
      // People who read the same share the lead, under one figure when there are several of them.
      const leads = sorted.filter((r) => r.show === sorted[0].show);
      const rest = sorted.slice(leads.length, 3);
      return (
        <div key={q.ask} className="grid md:grid-cols-[14rem_1fr] gap-x-6 gap-y-2 border-b border-rule py-4 items-baseline">
          <dt className="text-muted">{q.ask}</dt>
          <dd className="min-w-0 flex flex-wrap items-baseline gap-x-8 gap-y-1">
            {leads.length > 2 ? (
              <span className="flex flex-wrap items-baseline gap-x-5 gap-y-1">
                <span className={BIG}>{leads[0].show}</span>
                {leads.length === sorted.length ? 'Everyone' : leads.slice(0, MOST).map((r) => <Person key={r.name} name={r.name} />)}
                {leads.length < sorted.length && leads.length > MOST && <span className="text-muted">and {leads.length - MOST} more</span>}
              </span>
            ) : (
              leads.map((r) => (
                <span key={r.name} className="inline-flex items-baseline gap-2 min-w-0 max-w-full">
                  <Person name={r.name} />
                  <span className={BIG}>{r.show}</span>
                </span>
              ))
            )}
            {rest.map((r) => (
              <span key={r.name} className="inline-flex items-baseline gap-2 min-w-0 max-w-full text-muted">
                <Person name={r.name} />
                <span className="water shrink-0 whitespace-nowrap text-xl">{r.show}</span>
              </span>
            ))}
          </dd>
        </div>
      );
    })}
  </dl>
);

const ReplyBands: React.FC<{ dist: Insights['reply_distribution'] }> = ({ dist }) => {
  const [ref, seen] = useInView<HTMLDivElement>();
  const tint = (i: number) => `rgb(var(--d${Math.max(1, 6 - i)}))`;
  // In a big group, the people who reply most.
  const people = dist.per_sender.length > 1 ? dist.per_sender : [];
  const replies = (p: (typeof people)[number]) => p.buckets.reduce((n, b) => n + b.count, 0);
  const shown = people.length > MOST ? [...people].sort((x, y) => replies(y) - replies(x)).slice(0, MOST) : people;
  const strips = [{ name: '', buckets: dist.overall }, ...shown];
  return (
    <div ref={ref} className={seen ? 'is-in' : ''}>
      <ul className="space-y-5">
        {strips.map((s) => (
          <li key={s.name || 'all'} className="grid sm:grid-cols-[10rem_1fr] gap-x-6 gap-y-1.5 items-center">
            <span className="min-w-0">{s.name ? <Person name={s.name} /> : 'Everyone'}</span>
            <span
              className="flex h-6 w-full"
              role="img"
              aria-label={s.buckets.map((b) => `${b.label} ${b.percentage}%`).join(', ')}
            >
              {s.buckets.map((b, i) => (
                <span
                  key={b.label}
                  title={`${b.label}: ${b.percentage}% (${b.count.toLocaleString()} replies)`}
                  className="h-full border-r-2 border-paper last:border-r-0 grow-x"
                  style={{ width: `${b.percentage}%`, backgroundColor: tint(i), transitionDelay: `${i * 60}ms` }}
                />
              ))}
            </span>
          </li>
        ))}
      </ul>
      <ul className="mt-5 flex flex-wrap gap-x-6 gap-y-1.5 text-sm">
        {dist.overall.map((b, i) => (
          <li key={b.label} className="flex items-center gap-2">
            <span aria-hidden="true" className="w-3 h-3 border border-ink/30" style={{ backgroundColor: tint(i) }} />
            {b.label} <span className="text-muted">{b.percentage}%</span>
          </li>
        ))}
      </ul>
      {people.length > MOST && <p className="mt-4 text-sm text-muted">The {MOST} people who reply most, of {people.length}.</p>}
    </div>
  );
};

/** Who carries the chat. */
export const CurrentsChapter: React.FC<{ data: ChatAnalytics }> = ({ data }) => {
  const { label, color } = useNames();
  const { participants: people, insights: ins, overview: o, wrapped: w } = data;
  const { share_over_time: share, openers, responsiveness: r, double_texting: dt, conversations: c, rallies, rally_gap_minutes: gap } = ins;

  const stream = useMemo(
    () => ({
      people: share.people.map((n) => ({ name: n, label: label(n), color: color(n) })),
      periods: share.periods.map((p) => ({ label: p.label, counts: share.people.map((n) => p.counts[n] ?? 0) })),
    }),
    [share, label, color],
  );

  const awards = w.awards ?? [];
  const questions: Question[] = [
    { ask: 'Sends the messages', rows: people.map((p) => ({ name: p.name, value: p.percentage, show: pct(p.percentage) })) },
    { ask: 'Starts the chat', rows: openers.per_sender.map((p) => ({ name: p.name, value: p.opened_share, show: pct(p.opened_share) })) },
    { ask: 'Has the last word', rows: openers.per_sender.map((p) => ({ name: p.name, value: p.closed_share, show: pct(p.closed_share) })) },
    { ask: 'First of the day', rows: openers.per_sender.map((p) => ({ name: p.name, value: p.first_of_day_share, show: pct(p.first_of_day_share) })) },
    { ask: 'Usual reply', low: true, apart: true, rows: r.per_sender.map((p) => ({ name: p.name, value: p.median_minutes, show: formatReply(p.median_minutes) })) },
    { ask: 'Words a message', apart: true, rows: people.map((p) => ({ name: p.name, value: p.avg_words, show: String(p.avg_words) })) },
  ];
  const best = rallies.longest[0];
  const titles = (list: typeof awards) => (
    <ul className="grid md:grid-cols-2 gap-x-12 border-t border-ink/80">
      {list.map((a) => (
        <li key={a.title} className="flex flex-wrap justify-between gap-x-4 gap-y-0.5 py-3.5 border-b border-rule items-baseline">
          <span className="font-semibold leading-tight whitespace-nowrap">{a.title}</span>
          <span className="min-w-0 max-w-full">
            <Person name={a.recipient} />
          </span>
          <span className="basis-full text-muted">{a.description}</span>
        </li>
      ))}
    </ul>
  );

  return (
    <Chapter id="currents" name="Currents" about="Who carries the chat">
      {people.length === 1 ? (
        <Lead>
          Only {label(people[0].name)} wrote in this chat, <Fig>{people[0].messages.toLocaleString()}</Fig> {people[0].messages === 1 ? 'message' : 'messages'}.
        </Lead>
      ) : (
        <Lead>
          {label(people[0].name)} sent <Fig>{pct(people[0].percentage)}</Fig> of the messages
          {people.length === 2 ? (
            <>
              {' '}
              and {label(people[1].name)} <Fig>{pct(people[1].percentage)}</Fig>, which is {balanceWord(o.balance)}.
            </>
          ) : (
            <>
              , {people[0].messages === people[1].messages ? 'level with' : 'ahead of'} {label(people[1].name)} with {pct(people[1].percentage)}
              {people[2] ? ` and ${label(people[2].name)} with ${pct(people[2].percentage)}` : ''}.
            </>
          )}
        </Lead>
      )}

      {stream.periods.length > 1 && (
        <figure className="mb-14">
          <Currents
            {...stream}
            scrub
            height={300}
            label={`Messages from each person by ${share.granularity}, ${stream.periods[0].label} to ${stream.periods[stream.periods.length - 1].label}`}
          />
          <figcaption className="mt-3 flex flex-wrap gap-x-6 gap-y-1 text-muted">
            {stream.people.map((p) => (
              <span key={p.name} className="inline-flex items-center gap-2 text-ink">
                <span aria-hidden="true" className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: p.color }} />
                {p.label}
              </span>
            ))}
            <span>The wider the current, the more they sent that {share.granularity}.</span>
          </figcaption>
        </figure>
      )}

      {people.length === 2 && <Pull questions={questions} a={people[0].name} b={people[1].name} />}
      {people.length > 2 && <Leaders questions={questions} />}
      {people.length > 1 && r.per_sender.length > 1 && (
        <p className="mt-4 text-sm text-muted max-w-2xl">
          The usual reply is the median time to answer, leaving out gaps over 6 hours. Shorter is faster.
        </p>
      )}

      {awards.length > 0 && (
        <div className="mt-14">
          <h3 className="title text-[1.5rem] mb-4">Titles held</h3>
          {titles(awards.slice(0, 6))}
        </div>
      )}

      <More what="Reply times, long conversations, double-texting and the full table by person">
        {awards.length > 6 && <Section title="More titles">{titles(awards.slice(6))}</Section>}
        <Section
          title="Reply speed"
          note={`The usual time to answer${r.median_minutes === null ? '' : `, ${formatReply(r.median_minutes)} overall`}. Gaps over 6 hours are left out.`}
        >
          {r.same_timestamp > 0 && (
            <p className="mb-5 max-w-2xl text-muted">
              {r.same_timestamp.toLocaleString()} {r.same_timestamp === 1 ? 'reply shares' : 'replies share'} a timestamp with the message
              before. Their exact timing is unknown, so they are counted apart.
            </p>
          )}
          {r.per_sender.length === 0 ? (
            <p className="text-muted">No reply gaps long enough to measure.</p>
          ) : (
            <Bars
              items={r.per_sender.map((p) => ({
                label: label(p.name),
                value: p.median_minutes,
                display: formatReply(p.median_minutes),
                color: color(p.name),
                detail: `${plural(p.replies, 'reply', 'replies')}`,
              }))}
            />
          )}
        </Section>

        {ins.reply_distribution.overall.some((b) => b.count > 0) && (
          <Section title="How long replies take" note="Share of replies in each time band">
            <ReplyBands dist={ins.reply_distribution} />
          </Section>
        )}

        {people.length > 1 && (
          <Section
            title="Who starts and ends conversations"
            note={`Across ${plural(openers.conversations, 'conversation')} and ${plural(openers.days, 'day')}. A conversation starts after an hour of quiet.`}
          >
            <PeopleTable
              heads={['Started', 'Ended', 'First of the day']}
              rows={openers.per_sender.map((p) => ({
                name: p.name,
                cells: ([['opened', 'opened_share'], ['closed', 'closed_share'], ['first_of_day', 'first_of_day_share']] as const).map(([n, s]) => (
                  <>
                    {p[n].toLocaleString()} <span className="text-muted">{pct(p[s])}</span>
                  </>
                )),
              }))}
            />
          </Section>
        )}

        <Section title="By person">
          <PeopleTable
            heads={['Messages', 'Share', 'Words', 'Words a message', 'Emoji']}
            rows={people.map((p) => ({
              name: p.name,
              cells: [p.messages.toLocaleString(), pct(p.percentage), p.words.toLocaleString(), p.avg_words, p.emojis.toLocaleString()],
            }))}
          />
          {people.length > 1 && (
            <p className="mt-4 text-muted">
              Balance score {o.balance} out of 100. At 100 everyone sends the same number of messages; at 0 one person sends them all.
            </p>
          )}
        </Section>

        <div className="grid lg:grid-cols-2 gap-x-12">
          <Section title="Longest conversations" note="Most time without an hour's break">
            {!c.longest.length && <p className="text-muted">Every conversation here is a single message long.</p>}
            <RankedList>
              {c.longest.map((s, i) => (
                <li key={i} className="grid grid-cols-[1.5rem_minmax(0,1fr)_auto] gap-3 py-2.5 items-baseline">
                  <span className="text-muted">{rankOf(c.longest.map((x) => x.minutes), i)}</span>
                  <span>
                    {s.date} <span className="text-muted text-sm whitespace-nowrap">{plural(s.messages, 'message')}</span>
                  </span>
                  <span>{formatDuration(s.minutes)}</span>
                </li>
              ))}
            </RankedList>
          </Section>

          <Section title="Longest rallies" note={`Messages in a row with no gap over ${gap} minutes`}>
            {!best ? (
              <p className="text-muted">
                None yet. A rally takes four or more messages from at least two people, each within {gap} minutes of the last.
              </p>
            ) : (
              <>
                <RankedList>
                  {rallies.longest.map((ra, i) => (
                    <li key={i} className="grid grid-cols-[1.5rem_minmax(0,1fr)_auto] gap-3 py-2.5 items-baseline">
                      <span className="text-muted">{rankOf(rallies.longest.map((x) => x.messages), i)}</span>
                      <span>
                        {ra.date} <span className="text-muted text-sm whitespace-nowrap">from {ra.time}, {spanLabel(ra.minutes)}</span>
                      </span>
                      <span>{ra.messages.toLocaleString()} messages</span>
                    </li>
                  ))}
                </RankedList>
                {rallies.ping_pong && (
                  <p className="mt-4 text-muted">
                    Longest exchange with the sender changing every time: {rallies.ping_pong.messages} messages on {rallies.ping_pong.date} from{' '}
                    {rallies.ping_pong.time}.
                  </p>
                )}
              </>
            )}
          </Section>
        </div>

        <Section title="Double-texting" note="Longest run of messages from one person with no reply">
          <Bars
            items={dt.map((d) => ({ label: label(d.name), value: d.run, color: color(d.name), detail: `in a row on ${d.date}` }))}
          />
        </Section>
      </More>
    </Chapter>
  );
};

