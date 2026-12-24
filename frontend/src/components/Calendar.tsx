import React, { useMemo, useState } from 'react';
import { DailyPoint } from '../types';
import { DAY_NAMES, longDate, monthName, seriesOf, toUtc } from '../lib/tide';
import { DayTable } from './tide/DataTable';
import { plural } from '../lib/format';
import { ScrubArea, Stepper } from './tide/ScrubArea';

const DAY = 86_400_000;

/** How deep a count goes, 1 to 6: shallows for a few messages, deep water for many. */
const deep = (v: number, max: number) => Math.min(6, 1 + Math.floor(Math.pow(v / max, 0.7) * 5.99));
export const tint = (v: number, max: number) => (v ? `rgb(var(--d${deep(v, max)}))` : 'rgb(var(--ink) / 0.05)');

interface Year {
  year: number;
  /** UTC midnight of the Monday on or before 1 January. */
  origin: number;
  weeks: number;
  /** Days with a reading, first to last. */
  days: { t: number; count: number; week: number; dow: number }[];
}

/** Every day of the chat, one strip a year: weeks across, Monday to Sunday down. */
export const Calendar: React.FC<{ daily: DailyPoint[] }> = ({ daily }) => {
  const series = useMemo(() => seriesOf(daily), [daily]);
  const { years, max } = useMemo(() => {
    const counts = new Map(daily.map((d) => [toUtc(d.date), d.count]));
    const first = toUtc(daily[0].date);
    const last = toUtc(daily[daily.length - 1].date);
    const years: Year[] = [];
    for (let y = new Date(first).getUTCFullYear(); y <= new Date(last).getUTCFullYear(); y++) {
      const jan1 = Date.UTC(y, 0, 1);
      const dec31 = Date.UTC(y, 11, 31);
      const origin = jan1 - ((new Date(jan1).getUTCDay() + 6) % 7) * DAY;
      const days: Year['days'] = [];
      for (let t = Math.max(first, jan1); t <= Math.min(last, dec31); t += DAY) {
        const k = Math.round((t - origin) / DAY);
        days.push({ t, count: counts.get(t) ?? 0, week: Math.floor(k / 7), dow: k % 7 });
      }
      years.push({ year: y, origin, weeks: Math.floor((dec31 - origin) / DAY / 7) + 1, days });
    }
    return { years, max: Math.max(...daily.map((d) => d.count), 1) };
  }, [daily]);

  // One reading for the whole calendar, so it can be stepped from year to year. It starts on the busiest day.
  const all = useMemo(() => years.flatMap((y) => y.days), [years]);
  const busiest = useMemo(() => all.reduce((b, d, i) => (d.count > all[b].count ? i : b), 0), [all]);
  const [picked, setPicked] = useState<number | null>(null);
  const at = Math.min(picked ?? busiest, all.length - 1);
  const day = all[at];
  const said = (d: Year['days'][number]) => (d.count ? plural(d.count, 'message') : 'No messages');

  // The seven days around it, large enough to tap.
  const monday = day.t - ((new Date(day.t).getUTCDay() + 6) % 7) * DAY;
  const week = Array.from({ length: 7 }, (_, i) => {
    const k = Math.round((monday + i * DAY - all[0].t) / DAY);
    return { t: monday + i * DAY, k, d: all[k] as Year['days'][number] | undefined };
  });

  return (
    <div>
      <div className="mb-6 flex flex-col md:flex-row md:items-center md:justify-between gap-x-10 gap-y-5">
        <Stepper unit="day" atStart={at === 0} atEnd={at === all.length - 1} onStep={(by) => setPicked(at + by)}>
          <span className="block font-medium">{longDate(day.t)}</span>
          <span className="block text-muted">
            {said(day)}
            {day.count === max && (series && series.peaks > 1 ? `, one of the ${series.peaks} busiest days` : ', the busiest day')}
          </span>
        </Stepper>
        <div role="group" aria-label="That week" className="grid grid-cols-7 gap-1 md:w-[26rem]">
          {week.map(({ t, k, d }, i) => (
            <button
              key={t}
              disabled={!d}
              aria-pressed={k === at}
              aria-label={d ? `${longDate(t)}, ${said(d)}` : undefined}
              onClick={() => setPicked(k)}
              className={`week-day ${d && d.count && deep(d.count, max) > 4 ? 'is-deep' : ''}`}
              style={{ backgroundColor: k === at ? undefined : d ? tint(d.count, max) : 'transparent' }}
            >
              <span className="block text-xs">{DAY_NAMES[i]}</span>
              <span className="water block text-lg leading-none mt-0.5">{d ? d.count.toLocaleString() : ''}</span>
            </button>
          ))}
        </div>
      </div>

      <div className={`grid gap-x-12 gap-y-6 ${years.length > 1 ? 'lg:grid-cols-2' : ''}`}>
        {years.map((y) => {
          const first = Math.round((y.days[0].t - all[0].t) / DAY);
          return (
            <div key={y.year}>
              <p className="water text-xl leading-none mb-2">{y.year}</p>
              <div className="relative">
                <svg
                  viewBox={`0 0 ${y.weeks * 10} 70`}
                  className="block w-full h-auto"
                  role="img"
                  aria-label={`Messages a day in ${y.year}: ${y.days.filter((d) => d.count).length} of ${y.days.length} days had messages.`}
                >
                  {y.days.map((d, i) => (
                    <rect
                      key={d.t}
                      x={d.week * 10 + 0.5}
                      y={d.dow * 10 + 0.5}
                      width={9}
                      height={9}
                      fill={first + i === at ? 'rgb(var(--accent))' : tint(d.count, max)}
                    />
                  ))}
                </svg>
                <ScrubArea
                  count={y.days.length}
                  index={at >= first && at < first + y.days.length ? at - first : null}
                  home={0}
                  keep
                  onIndex={(i) => i !== null && setPicked(first + i)}
                  pick={(x, v) => {
                    const t = y.origin + (Math.floor(x * y.weeks) * 7 + Math.min(6, Math.floor(v * 7))) * DAY;
                    const i = Math.round((t - y.days[0].t) / DAY);
                    return i < 0 || i >= y.days.length ? null : i;
                  }}
                  say={(i) => `${longDate(y.days[i].t)}, ${said(y.days[i])}`}
                  label={`Read a day in ${y.year}`}
                />
              </div>
              <div aria-hidden="true" className="relative h-4 mt-1.5 text-xs text-muted">
                {[0, 2, 4, 6, 8, 10].map((m) => (
                  <span key={m} className="absolute" style={{ left: `${((Date.UTC(y.year, m, 1) - y.origin) / DAY / 7 / y.weeks) * 100}%` }}>
                    {monthName(m)}
                  </span>
                ))}
              </div>
            </div>
          );
        })}
      </div>
      {series && <DayTable caption="Messages a day, week by week" series={series} />}
      <p aria-hidden="true" className="mt-5 flex items-center gap-1 text-sm text-muted">
        <span className="mr-1">Quiet</span>
        {[0, 0.02, 0.2, 0.4, 0.65, 1].map((v) => (
          <span key={v} className="w-3 h-3" style={{ backgroundColor: tint(v, 1) }} />
        ))}
        <span className="ml-1">Busy</span>
      </p>
    </div>
  );
};
