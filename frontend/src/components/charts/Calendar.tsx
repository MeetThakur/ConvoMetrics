import React, { useMemo, useState } from 'react';
import { DAY, Day, DAY_NAMES, longDate, MONTHS, seriesOf } from '../../lib/days';
import { plural } from '../../lib/format';
import { useNarrow } from '../../lib/useNarrow';
import { DayTable } from './DataTable';
import { Scrub, Stepper } from './Scrub';
import { Wipe } from './Wipe';

/** How busy a count is, 1 to 6. */
export const depth = (v: number, max: number) => Math.min(6, 1 + Math.floor(Math.pow(v / max, 0.7) * 5.99));
export const tint = (v: number, max: number) => `rgb(var(--h${v ? depth(v, max) : 0}))`;

/** A year, or on a phone half of one, so a day is big enough to see. */
interface Strip {
  name: string;
  /** Its months, first to last. */
  year: number;
  months: [number, number];
  /** UTC midnight of the Monday on or before its first day. */
  origin: number;
  weeks: number;
  /** Days covered, first to last. */
  days: { t: number; count: number; week: number; dow: number }[];
}

/** Every day of the chat: weeks across, Monday to Sunday down. */
export const Calendar: React.FC<{ daily: Day[] }> = ({ daily }) => {
  const narrow = useNarrow();
  const series = useMemo(() => seriesOf(daily)!, [daily]);
  const max = useMemo(() => Math.max(...series.raw, 1), [series]);
  const strips = useMemo(() => {
    const last = series.start + (series.n - 1) * DAY;
    const out: Strip[] = [];
    const parts: [number, number][] = narrow ? [[0, 5], [6, 11]] : [[0, 11]];
    for (let y = new Date(series.start).getUTCFullYear(); y <= new Date(last).getUTCFullYear(); y++) {
      for (const [a, b] of parts) {
        const from = Date.UTC(y, a, 1);
        const to = Date.UTC(y, b + 1, 0);
        const origin = from - ((new Date(from).getUTCDay() + 6) % 7) * DAY;
        const days: Strip['days'] = [];
        for (let t = Math.max(series.start, from); t <= Math.min(last, to); t += DAY) {
          const k = Math.round((t - origin) / DAY);
          days.push({ t, count: series.raw[Math.round((t - series.start) / DAY)], week: Math.floor(k / 7), dow: k % 7 });
        }
        if (days.length) out.push({ name: narrow ? `${MONTHS[a]} to ${MONTHS[b]} ${y}` : String(y), year: y, months: [a, b], origin, weeks: Math.floor((to - origin) / DAY / 7) + 1, days });
      }
    }
    return out;
  }, [series, narrow]);

  // One reading for the whole calendar, so it can be stepped from year to year. It starts on the busiest day.
  const [picked, setPicked] = useState<number | null>(null);
  const at = Math.min(picked ?? series.raw.indexOf(max), series.n - 1);
  const t = series.start + at * DAY;
  const count = series.raw[at];
  const said = (n: number) => (n ? plural(n, 'message') : 'No messages');

  return (
    <div>
      <Stepper unit="day" atStart={at === 0} atEnd={at === series.n - 1} onStep={(by) => setPicked(at + by)}>
        <span className="block font-semibold">{longDate(t)}</span>
        <span className="block text-muted">
          {said(count)}
          {count === max && (series.peaks > 1 ? `, one of the ${series.peaks} busiest days` : ', your busiest day')}
        </span>
      </Stepper>
      <div className={`mt-7 grid gap-x-14 gap-y-7 ${strips.length > 3 ? 'lg:grid-cols-2' : ''}`}>
        {strips.map((y) => {
          const first = Math.round((y.days[0].t - series.start) / DAY);
          return (
            <div key={y.name}>
              <p className="font-semibold mb-2">{y.name}</p>
              <Wipe>
                <svg
                  viewBox={`0 0 ${y.weeks * 10} 70`}
                  className="block w-full h-auto overflow-visible"
                  role="img"
                  aria-label={`Messages a day, ${y.name}: ${y.days.filter((d) => d.count).length} of ${y.days.length} days had messages.`}
                >
                  {y.days.map((d) => (
                    <rect key={d.t} x={d.week * 10 + 0.6} y={d.dow * 10 + 0.6} width={8.8} height={8.8} rx={2} fill={tint(d.count, max)} />
                  ))}
                  {at >= first && at < first + y.days.length && (
                    <g transform={`translate(${y.days[at - first].week * 10} ${y.days[at - first].dow * 10})`}>
                      <rect x={-1.5} y={-1.5} width={13} height={13} rx={3.6} fill="rgb(var(--ink))" />
                      <rect x={-0.4} y={-0.4} width={10.8} height={10.8} rx={2.8} fill="rgb(var(--bg))" />
                      <rect x={0.8} y={0.8} width={8.4} height={8.4} rx={1.8} fill={tint(count, max)} />
                    </g>
                  )}
                </svg>
                <Scrub
                  count={y.days.length}
                  index={at >= first && at < first + y.days.length ? at - first : null}
                  home={0}
                  keep
                  onIndex={(i) => i !== null && setPicked(first + i)}
                  pick={(x, v) => {
                    const i = Math.round((y.origin + (Math.floor(x * y.weeks) * 7 + Math.min(6, Math.floor(v * 7))) * DAY - y.days[0].t) / DAY);
                    return i < 0 || i >= y.days.length ? null : i;
                  }}
                  say={(i) => `${longDate(y.days[i].t)}, ${said(y.days[i].count)}`}
                  level={(i) => y.days[i].count / max}
                  label={`Read a day, ${y.name}`}
                />
              </Wipe>
              <div aria-hidden="true" className="relative h-4 mt-1.5 text-[0.8125rem] text-muted">
                {Array.from({ length: y.months[1] - y.months[0] + 1 }, (_, m) => m + y.months[0])
                  .filter((m) => narrow || m % 2 === 0)
                  .map((m) => (
                  <span key={m} className="absolute" style={{ left: `${((Date.UTC(y.year, m, 1) - y.origin) / DAY / 7 / y.weeks) * 100}%` }}>
                    {MONTHS[m]}
                  </span>
                ))}
              </div>
            </div>
          );
        })}
      </div>
      <DayTable caption={`Messages a day, week by week, ${DAY_NAMES[0]} to ${DAY_NAMES[6]}`} series={series} />
      <Scale />
    </div>
  );
};

export const Scale: React.FC = () => (
  <p aria-hidden="true" className="mt-6 flex items-center gap-[3px] text-[0.875rem] text-muted">
    <span className="mr-1.5">Fewer</span>
    {[0, 1, 2, 3, 4, 5, 6].map((v) => (
      <span key={v} className="w-3.5 h-3.5 rounded-[3px]" style={{ backgroundColor: `rgb(var(--h${v}))` }} />
    ))}
    <span className="ml-1.5">More messages</span>
  </p>
);
