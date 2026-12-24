import React from 'react';
import { ChatAnalytics, Insights } from '../../types';
import { busiestHour, hourLabel, pct, plural } from '../../lib/format';
import { useNames } from '../../lib/names';
import { useInView } from '../../lib/motion';
import { Bars } from '../Bars';
import { Heatmap } from '../Heatmap';
import { Section } from '../Section';
import { TideClock } from '../tide/TideClock';
import { Chapter, Columns, Fig, Lead, More, Person } from './parts';

const isWeekend = (d: string) => d === 'Saturday' || d === 'Sunday';

/** Each person's own day, midnight to midnight, on one shared scale of hours. */
const PersonHours: React.FC<{ rows: Insights['texting_hours'] }> = ({ rows }) => {
  const { label, color } = useNames();
  const [ref, seen] = useInView<HTMLUListElement>();
  return (
    <ul ref={ref} className={`border-t border-ink/80 ${seen ? 'is-in' : ''}`}>
      {rows.map((p) => {
        const max = Math.max(...p.hourly, 1);
        return (
          <li key={p.name} className="border-b border-rule py-5">
            <div className="flex items-baseline justify-between gap-4 mb-3">
              <span className="font-medium min-w-0">
                <Person name={p.name} />
              </span>
              <span className="text-muted whitespace-nowrap">
                {p.peak_period}, around <span className="water text-xl text-ink">{hourLabel(p.peak_hour)}</span>
              </span>
            </div>
            <div
              role="img"
              aria-label={`${label(p.name)} writes most around ${hourLabel(p.peak_hour)}, ${p.peak_period}.`}
              className="flex items-end gap-[2px] h-16 border-b border-ink"
            >
              {p.hourly.map((v, h) => (
                <span
                  key={h}
                  title={`${hourLabel(h)}, ${plural(v, 'message')}`}
                  className="flex-1 grow-y"
                  style={{
                    height: `${v ? Math.max((v / max) * 100, 3) : 0}%`,
                    backgroundColor: color(p.name),
                    opacity: h === p.peak_hour ? 1 : 0.5,
                    transitionDelay: `${h * 16}ms`,
                  }}
                />
              ))}
            </div>
            <div aria-hidden="true" className="mt-1.5 grid grid-cols-4 text-xs text-muted">
              <span>00</span>
              <span>06</span>
              <span>12</span>
              <span>18</span>
            </div>
          </li>
        );
      })}
    </ul>
  );
};

/** The hours the chat comes in. */
export const ClockChapter: React.FC<{ data: ChatAnalytics }> = ({ data }) => {
  const { insights: ins, timeline } = data;
  const hourly = timeline.hourly.map((h) => h.count);
  const { hour: peak, share } = busiestHour(timeline.hourly);
  const crowd = ins.texting_hours.length > 3;

  return (
    <Chapter id="clock" name="The tide clock" about="When you talk most" tone="deep">
      <div className="grid lg:grid-cols-[minmax(0,26rem)_1fr] gap-x-16 gap-y-10 items-center">
        <figure>
          <TideClock hourly={hourly} scrub label={`Messages by hour of the day. Busiest: ${hourLabel(peak)}.`} className="w-full max-w-[24rem] mx-auto lg:max-w-none" />
          <figcaption className="mt-3 text-center text-sm text-muted">Midnight at the top. The thick part of the rim is night, 18:00 to 06:00.</figcaption>
        </figure>
        <div>
          <Lead>
            You talk most between <Fig>{hourLabel(peak)}</Fig> and <Fig>{hourLabel((peak + 1) % 24)}</Fig>. {pct(share)} of all messages
            arrive in that hour, and {pct(ins.heatmap.weekend_share)} on weekends.
          </Lead>
          {!crowd && <PersonHours rows={ins.texting_hours} />}
        </div>
      </div>

      <div className="mt-14">
        <h3 className="title text-[1.5rem] mb-5">The whole week</h3>
        <Heatmap data={ins.heatmap} />
      </div>

      <More what={`Weekdays, months and parts of the day${crowd ? ', and each person’s hours' : ''}`}>
        <div className="grid lg:grid-cols-2 gap-x-12">
          <Section title="By weekday" note="Weekends in the deeper blue">
            <Columns
              label="Messages by weekday"
              items={timeline.day_of_week.map((d) => ({ label: d.day, short: d.day.slice(0, 3), value: d.count, deep: isWeekend(d.day) }))}
            />
          </Section>
          <Section title="By month" note="Every year added together">
            <Columns
              label="Messages by calendar month"
              items={ins.time_of_day.monthly.map((m) => ({ label: m.month, short: m.month.slice(0, 3), value: m.count }))}
            />
          </Section>
        </div>
        <Section title="Parts of the day" note="Share of all messages">
          <Bars
            suffix="%"
            items={ins.time_of_day.buckets.map((b) => ({ label: b.label, value: b.percentage, detail: plural(b.count, 'message') }))}
          />
        </Section>
        {crowd && (
          <Section title="When each person writes">
            <PersonHours rows={ins.texting_hours} />
          </Section>
        )}
      </More>
    </Chapter>
  );
};
