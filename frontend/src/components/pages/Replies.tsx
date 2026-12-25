import React from 'react';
import { ChatAnalytics, Insights } from '../../types';
import { band, clock, formatDuration, formatGap, formatReply, pct, plural, rankOf, withinMinute } from '../../lib/format';
import { useNames } from '../../lib/names';
import { useMedia } from '../../lib/useNarrow';
import { Bars, Split } from '../charts/Bars';
import { Columns } from '../charts/Columns';
import { DataTable } from '../charts/DataTable';
import { NextPage, Pair, PeopleTable, Person, RankRow, Rows, Section, Stats } from '../parts';

/** "within a minute" / "over 3 min": avoids the clumsy "over under a minute". */
const spanLabel = (minutes: number) => (minutes < 1 ? 'within a minute' : `over ${formatDuration(minutes)}`);
/** The most people drawn in one place in a big group. */
const MOST = 8;

const Bands: React.FC<{ dist: Insights['reply_distribution'] }> = ({ dist }) => {
  const { label } = useNames();
  // Fast is dark and slow is light, so a quick replier's bar is mostly ink. Replies that share a timestamp have
  // no known speed, so they are hatched, at the end.
  const timed = dist.labels.map((l, i) => ({ label: band(l), i })).filter((l) => dist.labels[l.i] !== 'Same timestamp');
  const unknown = dist.labels.indexOf('Same timestamp');
  if (dist.overall[unknown]?.count) timed.push({ label: 'Same timestamp', i: unknown });
  const tint = (k: number) => (timed[k].i === unknown ? 'repeating-linear-gradient(135deg, rgb(var(--h3)) 0 1.5px, transparent 1.5px 5px)' : `rgb(var(--h${Math.max(1, 6 - k)}))`);
  const rows = [...dist.per_sender].sort((a, b) => b.buckets.reduce((s, x) => s + x.count, 0) - a.buckets.reduce((s, x) => s + x.count, 0)).slice(0, MOST);
  return (
    <>
      <div aria-hidden="true" className="mb-6 flex flex-wrap gap-x-5 gap-y-1 text-[0.9063rem] text-muted">
        {timed.map((l, k) => (
          <span key={l.label} className="inline-flex items-center gap-2">
            <span className="w-3 h-3 rounded-[3px]" style={{ background: tint(k) }} />
            {l.label}
          </span>
        ))}
      </div>
      <ul className={`grid grid-cols-[minmax(0,1fr)] gap-x-14 gap-y-6 ${rows.length > 4 ? 'md:grid-cols-2' : ''}`}>
        {rows.map((p) => (
          <li key={p.name}>
            <span className="flex items-baseline justify-between gap-4 mb-2">
              <Person name={p.name} className="font-semibold" />
              {withinMinute(dist.overall) !== null && <span className="text-muted shrink-0">{pct(p.fastest_share)} within a minute</span>}
            </span>
            <Split
              height="h-4"
              label={`${label(p.name)}: ${p.buckets.map((b) => `${band(b.label)} ${pct(b.percentage)}`).join(', ')}`}
              parts={timed.map((l, k) => ({ key: l.label, value: p.buckets[l.i].count, color: tint(k), title: `${l.label}, ${pct(p.buckets[l.i].percentage)}` }))}
            />
          </li>
        ))}
      </ul>
      {dist.per_sender.length > MOST && <p className="mt-5 text-muted">The {MOST} people who reply most, of {dist.per_sender.length}.</p>}
      <DataTable caption="Share of replies in each time band" heads={['Name', ...dist.labels.map(band)]} rows={dist.per_sender.map((p) => [label(p.name), ...p.buckets.map((b) => pct(b.percentage))])} />
    </>
  );
};

export const Replies: React.FC<{ data: ChatAnalytics }> = ({ data }) => {
  const { label, color } = useNames();
  const { insights: ins, participants: people } = data;
  const { responsiveness: r, openers, conversations: c, rallies, rally_gap_minutes: gap, reply_distribution: dist, double_texting: runs } = ins;
  const tight = useMedia('(max-width: 1279px)');
  const answered = dist.overall.some((b) => b.count > 0);
  const silence = c.longest_silence.ended ? formatGap(c.longest_silence.days).split(' ') : ['None'];

  return (
    <>
      <Stats
        items={[
          { label: 'Usual time to reply', value: r.median_minutes === null ? 'None' : formatReply(r.median_minutes), note: r.median_minutes === null ? 'No gaps long enough to measure' : `${!r.same_timestamp && dist.overall.reduce((n, b) => n + b.count, 0) >= 10 ? 'Half are faster. ' : ''}The average is ${formatReply(r.avg_minutes ?? r.median_minutes)}` },
          { label: 'Conversations', value: c.total.toLocaleString(), note: 'A new one starts after an hour of quiet' },
          { label: 'A conversation lasts', value: c.longest.length ? formatDuration(c.avg_minutes) : 'None', note: c.longest.length ? 'On average' : 'No conversation has two messages' },
          { label: 'Longest silence', value: silence[0], unit: silence[1], note: c.longest_silence.ended ? `It ended on ${c.longest_silence.ended}` : undefined },
        ]}
      />

      {r.per_sender.length > 0 && (
        <Section title="Who replies faster" note="The usual time each person takes to answer. Gaps over 6 hours are left out, and shorter is faster.">
          <Bars columns={r.per_sender.length > 5} items={r.per_sender.map((p) => ({ key: p.name, label: label(p.name), value: p.median_minutes, show: formatReply(p.median_minutes), color: color(p.name), note: `${formatReply(p.avg_minutes)} on average, ${plural(p.replies, 'reply', 'replies')}` }))} />
          {r.same_timestamp > 0 && (
            <p className="mt-1 max-w-[44rem] text-muted">
              {r.same_timestamp.toLocaleString()} {r.same_timestamp === 1 ? 'reply shares' : 'replies share'} a timestamp with the message before. Their exact timing is unknown, so they are counted apart.
            </p>
          )}
        </Section>
      )}

      {answered && (
        <Section title="How long replies take">
          <div className={`grid grid-cols-[minmax(0,1fr)] gap-x-14 gap-y-10 ${dist.per_sender.length > 1 && dist.per_sender.length <= 4 ? 'lg:grid-cols-2' : ''}`}>
          <Columns label="Replies by how long they took" unit={['reply', 'replies']} height={208} dense={tight} items={dist.overall.map((b) => ({ label: `${band(b.label)} (${pct(b.percentage)})`, short: b.label === 'Same timestamp' ? 'Same' : b.label === 'Under a minute' ? (tight ? '<1m' : '<1 min') : tight ? b.label.replace(/ (\w)\w*$/, '$1') : b.label, value: b.count }))} />
          {dist.per_sender.length > 1 && (
            <div>
              <Bands dist={dist} />
            </div>
          )}
          </div>
        </Section>
      )}

      {people.length > 1 && (
        <Section title="Who starts, who ends" note={`Across ${plural(openers.conversations, 'conversation')} and ${plural(openers.days, 'day')}`}>
          <PeopleTable
            heads={['Started', 'Ended', 'First of the day']}
            rows={openers.per_sender.map((p) => ({
              name: p.name,
              cells: (
                [
                  [p.opened, p.opened_share],
                  [p.closed, p.closed_share],
                  [p.first_of_day, p.first_of_day_share],
                ] as const
              ).map(([n, s]) => (
                <>
                  {n.toLocaleString()} <span className="text-muted">{pct(s)}</span>
                </>
              )),
            }))}
          />
        </Section>
      )}

      <Pair>
        <Section title="Longest conversations" note="Without an hour’s break">
          {c.longest.length ? (
            <Rows ordered>
              {c.longest.map((s, i) => (
                <RankRow key={i} rank={rankOf(c.longest, i, (x) => x.minutes)} value={formatDuration(s.minutes)} note={plural(s.messages, 'message')}>
                  {s.date}
                </RankRow>
              ))}
            </Rows>
          ) : (
            <p className="text-muted">Every conversation here is a single message long.</p>
          )}
        </Section>
        <Section title="Fastest back-and-forth" note={`Most messages with no gap over ${gap} minutes`}>
          {rallies.longest.length ? (
            <>
              <Rows ordered>
                {rallies.longest.map((x, i) => (
                  <RankRow key={i} rank={rankOf(rallies.longest, i, (y) => y.messages)} value={plural(x.messages, 'message')} note={`From ${clock(x.time)}, ${spanLabel(x.minutes)}`}>
                    {x.date}
                  </RankRow>
                ))}
              </Rows>
              {rallies.ping_pong && (
                <p className="mt-4 text-muted">
                  The longest strictly taking turns: {rallies.ping_pong.messages} messages on {rallies.ping_pong.date} from {clock(rallies.ping_pong.time)}.
                </p>
              )}
            </>
          ) : (
            <p className="text-muted">None yet. It takes four or more messages from at least two people, each within {gap} minutes of the last.</p>
          )}
        </Section>
      </Pair>

      {runs.length > 0 && (
        <Section title="Most messages in a row" note="The longest run from one person with nobody answering in between">
          <Bars columns={runs.length > 5} items={runs.map((d) => ({ key: d.name, label: label(d.name), value: d.run, color: color(d.name), note: d.date }))} />
        </Section>
      )}

      <NextPage to="words" name="Words" about="What you say most, and who says it" />
    </>
  );
};
