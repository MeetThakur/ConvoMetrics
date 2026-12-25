import React from 'react';
import { ChatAnalytics, Insights } from '../../types';
import { busiestHour, hourLabel, pct, plural, rankOf } from '../../lib/format';
import { useInView } from '../../lib/motion';
import { useNames } from '../../lib/names';
import { Bars } from '../charts/Bars';
import { Calendar } from '../charts/Calendar';
import { Columns } from '../charts/Columns';
import { DataTable } from '../charts/DataTable';
import { Week } from '../charts/Week';
import { FactRow, NextPage, Pair, Person, RankRow, Rows, Section, Stats } from '../parts';

/** "Late night (00–05)" -> ["Late night", "12 am to 5 am"], in the clock the rest of the page uses. */
const partOfDay = (text: string): [string, string] => {
  const m = /^(.*) \((\d+)\D(\d+)\)$/.exec(text);
  return m ? [m[1], `${hourLabel(+m[2])} to ${hourLabel(+m[3])}`] : [text, ''];
};

/** Each person's own day, midnight to midnight, on the same hours. */
const PersonHours: React.FC<{ rows: Insights['texting_hours'] }> = ({ rows }) => {
  const { label, color } = useNames();
  const [ref, seen] = useInView<HTMLUListElement>();
  return (
    <>
      <ul ref={ref} className={`grid md:grid-cols-2 ${rows.length > 2 ? 'xl:grid-cols-3' : ''} gap-x-14 gap-y-9 ${seen ? 'is-in' : ''}`}>
        {rows.map((p) => {
          const max = Math.max(...p.hourly, 1);
          return (
            <li key={p.name} className="min-w-0">
              <p className="flex flex-wrap items-baseline justify-between gap-x-4 mb-3">
                <Person name={p.name} className="font-semibold" />
                <span className="text-muted">Most around {hourLabel(p.peak_hour)}</span>
              </p>
              <div role="img" aria-label={`${label(p.name)} writes most around ${hourLabel(p.peak_hour)}, ${p.peak_period}.`} className="flex items-end gap-[2px] h-20 border-b border-ink/30">
                {p.hourly.map((v, h) => (
                  <span
                    key={h}
                    title={`${hourLabel(h)}, ${plural(v, 'message')}`}
                    className="flex-1 rounded-t-[3px] grow-y"
                    style={{ height: `${v ? Math.max((v / max) * 100, 3) : 0}%`, backgroundColor: color(p.name), opacity: h === p.peak_hour ? 1 : 0.42, transitionDelay: `${h * 12}ms` }}
                  />
                ))}
              </div>
              <div aria-hidden="true" className="mt-1.5 grid grid-cols-4 text-[0.8125rem] text-muted">
                {[0, 6, 12, 18].map((h) => (
                  <span key={h}>{hourLabel(h)}</span>
                ))}
              </div>
            </li>
          );
        })}
      </ul>
      <DataTable caption="Messages by hour for each person" heads={['Hour', ...rows.map((p) => label(p.name))]} rows={Array.from({ length: 24 }, (_, h) => [hourLabel(h), ...rows.map((p) => p.hourly[h])])} />
    </>
  );
};

export const Activity: React.FC<{ data: ChatAnalytics }> = ({ data }) => {
  const { label } = useNames();
  const { overview: o, wrapped: w, insights: ins, timeline } = data;
  const { busiest_days: busiest, milestones, yearly, streaks, time_of_day: tod } = ins;
  const peak = busiestHour(timeline.hourly);

  return (
    <>
      <Stats
        items={[
          { label: 'Days with messages', value: o.days_talked.toLocaleString(), unit: `of ${o.span_days.toLocaleString()}`, note: pct(tod.active_percentage) },
          { label: 'A normal day', value: tod.messages_per_active_day.toLocaleString(), unit: tod.messages_per_active_day === 1 ? 'message' : 'messages', note: 'Averaged over days with messages' },
          { label: 'Longest streak', value: w.max_streak.toLocaleString(), unit: w.max_streak === 1 ? 'day' : 'days', note: w.max_streak > 1 && w.streak_start ? `${w.streak_start} to ${w.streak_end}` : undefined },
          { label: 'On weekends', value: pct(ins.heatmap.weekend_share), note: 'Of all messages' },
        ]}
      />

      <Section title="Every day">
        <Calendar daily={timeline.daily} />
      </Section>

      <Section title="The week, hour by hour">
        <Week data={ins.heatmap} />
      </Section>

      <Pair>
        <Section title="By hour">
          <Columns label="Messages by hour" every={6} items={timeline.hourly.map((h, i) => ({ label: `${hourLabel(i)} to ${hourLabel((i + 1) % 24)}`, short: hourLabel(i), value: h.count }))} />
        </Section>
        <Section title="By part of the day">
          <Bars
            items={tod.buckets.map((b) => {
              const [name, hours] = partOfDay(b.label);
              return { key: b.label, label: name, value: b.count, show: pct(b.percentage), note: hours };
            })}
          />
        </Section>
        <Section title="By weekday">
          <Columns label="Messages by weekday" items={timeline.day_of_week.map((d) => ({ label: d.day, short: d.day.slice(0, 3), value: d.count }))} />
        </Section>
        <Section title="By month of the year">
          <Columns label="Messages by calendar month, every year added together" items={tod.monthly.map((m) => ({ label: m.month, value: m.count, short: m.month.slice(0, 3) }))} />
        </Section>
      </Pair>

      {ins.texting_hours.length > 1 && (
        <Section title="When each person writes" note={peak.clear ? `Overall, ${hourLabel(peak.hour)} is busiest with ${plural(peak.count, 'message')}.` : undefined}>
          <PersonHours rows={ins.texting_hours} />
        </Section>
      )}

      <Pair>
        <Section title="Busiest days">
          <Rows ordered>
            {busiest.map((d, i) => (
              <RankRow key={d.date} rank={rankOf(busiest, i, (x) => x.count)} value={d.count.toLocaleString()} note={d.top_sender ? `Most from ${label(d.top_sender)}` : 'Evenly split'}>
                {d.date}
              </RankRow>
            ))}
          </Rows>
        </Section>
        <div className="min-w-0">
        <Section title="Longest streaks" note={streaks.count_over_week ? `${plural(streaks.count_over_week, 'streak')} of a week or longer` : undefined}>
          {streaks.top.length ? (
            <Rows ordered>
              {streaks.top.map((s, i) => (
                <RankRow key={s.start} rank={rankOf(streaks.top, i, (x) => x.days)} value={plural(s.days, 'day')} >
                  {s.start === s.end ? s.start : `${s.start} to ${s.end}`}
                </RankRow>
              ))}
            </Rows>
          ) : (
            <p className="text-muted">No two days in a row with messages yet.</p>
          )}
        </Section>
        {yearly.length > 0 && (
          <Section title="Year by year">
            <Bars items={yearly.map((y) => ({ key: String(y.year), label: String(y.year), value: y.count, note: `${plural(y.days, 'day')}, ${pct(y.top_share)} from ${label(y.top_sender)}` }))} />
          </Section>
        )}
        </div>
      </Pair>

        <Section title="Milestones">
          <dl className="grid grid-cols-[minmax(0,1fr)] lg:grid-cols-2 gap-x-14 border-b border-line lg:border-b-0 [&>div]:border-t [&>div]:border-line">
            {milestones.messages.map((m) => (
              <FactRow key={m.number} name={`Message ${m.number.toLocaleString()}`}>
                <span className="flex flex-wrap items-baseline justify-between gap-x-4">
                  {m.date} <Person name={m.sender} />
                </span>
              </FactRow>
            ))}
            <FactRow name="Busiest month">
              <span className="flex items-baseline justify-between gap-x-2">
                {milestones.busiest_month.label} <span className="font-semibold">{milestones.busiest_month.count.toLocaleString()}</span>
              </span>
            </FactRow>
            {milestones.busiest_year && (
              <FactRow name="Busiest year">
                <span className="flex flex-wrap items-baseline justify-between gap-x-4">
                  {milestones.busiest_year.label} <span className="font-semibold">{milestones.busiest_year.count.toLocaleString()}</span>
                </span>
              </FactRow>
            )}
          </dl>
        </Section>

      <NextPage to="replies" name="Replies" about="How fast they come, who starts, and the long silences" />
    </>
  );
};
