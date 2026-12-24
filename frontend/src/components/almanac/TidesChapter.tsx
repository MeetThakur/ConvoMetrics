import React from 'react';
import { ChatAnalytics } from '../../types';
import { useNames } from '../../lib/names';
import { formatDuration, formatGap, formatSpan, listOf, pct, rankOf, plural } from '../../lib/format';
import { Calendar } from '../Calendar';
import { Bars } from '../Bars';
import { RankedList, Section } from '../Section';
import { Chapter, Fig, Lead, More, Person, Reading, Readings } from './parts';

/** When you talked: the days, the runs and the silences. */
export const TidesChapter: React.FC<{ data: ChatAnalytics }> = ({ data }) => {
  const { label, scrub } = useNames();
  const { overview: o, wrapped: w, insights: ins, timeline } = data;
  const { busiest_days: busiest, milestones, yearly, streaks, time_of_day: tod, conversations: c } = ins;
  const you = data.participants.length === 2 ? 'The two of you' : data.participants.length > 2 ? 'The group' : 'This chat';

  const peaks = timeline.daily.filter((d) => d.count === busiest[0]?.count).length; // days that reached the record

  const rows: Reading[] = [];
  const gap = formatGap(c.longest_silence.days).split(' ');
  if (busiest[0])
    rows.push({
      name: 'High water',
      figure: busiest[0].count.toLocaleString(),
      unit: busiest[0].count === 1 ? 'message' : 'messages',
      detail:
        peaks > 3
          ? `Reached on ${peaks} days, first on ${busiest[0].date}.`
          : peaks > 1
          ? `Reached on ${listOf(busiest.slice(0, peaks).map((d) => d.date))}.`
          : `Your busiest day, ${busiest[0].date}${busiest[0].top_sender ? `. ${label(busiest[0].top_sender)} sent the most.` : '.'}`,
    });
  if (c.longest_silence.days > 0)
    rows.push({
      name: 'Low water',
      figure: gap[0],
      unit: gap[1],
      detail: `The longest gap between two messages${c.longest_silence.ended ? `. It ended on ${c.longest_silence.ended}.` : '.'}`,
    });
  rows.push({
    name: 'Longest streak',
    figure: w.max_streak.toLocaleString(),
    unit: w.max_streak === 1 ? 'day' : 'days',
    detail: w.max_streak > 1 && w.streak_start && w.streak_end ? `Something every day from ${w.streak_start} to ${w.streak_end}.` : 'The most days in a row with a message.',
  });
  rows.push({
    name: 'Conversations',
    figure: c.total.toLocaleString(),
    detail: `A new one starts after an hour of quiet.${c.avg_minutes >= 1 ? ` They last ${formatDuration(c.avg_minutes)} on average.` : ''}`,
  });
  rows.push({
    name: 'In print',
    figure: w.book_pages.toLocaleString(),
    unit: w.book_pages === 1 ? 'page' : 'pages',
    detail: `${plural(o.total_words, 'word')}, at about 250 to a page.`,
  });

  return (
    <Chapter id="tides" name="The tides" about="When you talked, day by day">
      <Lead>
        {you} sent <Fig>{o.total_messages.toLocaleString()}</Fig> {o.total_messages === 1 ? 'message' : 'messages'}
        {o.span_days === 1 ? (
          ', all on one day.'
        ) : o.days_talked === o.span_days ? (
          <> in {formatSpan(o.span_days)}, and never missed a day.</>
        ) : (
          <>
            {' '}
            in {formatSpan(o.span_days)}, on <Fig>{o.days_talked.toLocaleString()}</Fig> of {o.span_days.toLocaleString()} days.
          </>
        )}
        {w.first_msg && (
          <>
            {' '}
            It starts on {w.first_date} with {label(w.first_sender)}: <span className="water">“{scrub(w.first_msg)}”</span>
          </>
        )}
      </Lead>
      <Readings rows={rows} />

      <div className="mt-14">
        <h3 className="title text-[1.5rem] mb-5">Every day</h3>
        <Calendar daily={timeline.daily} />
      </div>

      <More what="Busiest days, other streaks, milestones and each year">
        <div className="grid lg:grid-cols-2 gap-x-12">
          <Section title="Busiest days" note="Most messages in one day">
            <RankedList>
              {busiest.map((d, i) => (
                <li key={d.date} className="grid grid-cols-[1.5rem_minmax(0,1fr)_auto] gap-3 py-2.5 items-baseline">
                  <span className="text-muted">{rankOf(busiest.map((x) => x.count), i)}</span>
                  <span className="flex flex-wrap items-baseline gap-x-3">
                    {d.date}
                    <span className="text-muted text-sm">{d.top_sender ? `most from ${label(d.top_sender)}` : 'evenly split'}</span>
                  </span>
                  <span className="water text-xl">{d.count.toLocaleString()}</span>
                </li>
              ))}
            </RankedList>
          </Section>

          <Section
            title="Streaks and milestones"
            note={streaks.count_over_week ? `${streaks.count_over_week} ${streaks.count_over_week === 1 ? 'streak' : 'streaks'} of a week or longer` : undefined}
          >
            <dl className="divide-y divide-rule border-b border-rule">
              {streaks.top.slice(0, 3).map((s, i) => (
                <div key={s.start} className="grid grid-cols-[8.5rem_minmax(0,1fr)] gap-3 py-2.5">
                  <dt className="text-muted">{i === 0 ? 'Longest streak' : i === 1 ? 'Second longest' : 'Third longest'}</dt>
                  <dd>
                    {plural(s.days, 'day')} <span className="text-muted">from {s.start} to {s.end}</span>
                  </dd>
                </div>
              ))}
              {milestones.messages.map((m) => (
                <div key={m.number} className="grid grid-cols-[8.5rem_minmax(0,1fr)] gap-3 py-2.5">
                  <dt className="text-muted">Message {m.number.toLocaleString()}</dt>
                  <dd className="flex flex-wrap items-baseline gap-x-3">
                    {m.date} <Person name={m.sender} />
                  </dd>
                </div>
              ))}
              <div className="grid grid-cols-[8.5rem_minmax(0,1fr)] gap-3 py-2.5">
                <dt className="text-muted">Busiest month</dt>
                <dd>
                  {milestones.busiest_month.label}{' '}
                  <span className="text-muted">with {plural(milestones.busiest_month.count, 'message')}</span>
                </dd>
              </div>
              {milestones.busiest_year && (
                <div className="grid grid-cols-[8.5rem_minmax(0,1fr)] gap-3 py-2.5">
                  <dt className="text-muted">Busiest year</dt>
                  <dd>
                    {milestones.busiest_year.label}{' '}
                    <span className="text-muted">with {plural(milestones.busiest_year.count, 'message')}</span>
                  </dd>
                </div>
              )}
              <div className="grid grid-cols-[8.5rem_minmax(0,1fr)] gap-3 py-2.5">
                <dt className="text-muted">A normal day</dt>
                <dd>
                  {plural(tod.messages_per_active_day, 'message')} <span className="text-muted">{tod.active_percentage >= 100 ? 'a day' : `on the days you talked, ${pct(tod.active_percentage)} of them all`}</span>
                </dd>
              </div>
            </dl>
          </Section>
        </div>

        {yearly.length > 1 && (
          <Section title="Year by year">
            <Bars
              items={yearly.map((y) => ({
                label: String(y.year),
                value: y.count,
                detail: `on ${plural(y.days, 'day')}, ${pct(y.top_share)} from ${label(y.top_sender)}`,
              }))}
            />
          </Section>
        )}
      </More>
    </Chapter>
  );
};
