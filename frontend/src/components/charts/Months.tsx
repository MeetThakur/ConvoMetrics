import React, { useMemo } from 'react';
import { niceStep } from '../../lib/days';
import { plural } from '../../lib/format';
import { Period } from '../../lib/periods';
import { DataTable } from './DataTable';
import { Scrub } from './Scrub';

/** Messages over time, one bar a month, each person's part in their own colour. */
export const Months: React.FC<{
  periods: Period[];
  people: { name: string; label: string; color: string }[];
  width: number;
  height: number;
  at: number | null;
  onAt: (i: number | null) => void;
  onChoose?: (i: number) => void;
  /** Draw every bar full height and compare the parts. */
  shares?: boolean;
  /** The chat being played back: everything after this bar waits. */
  upTo?: number | null;
  /** Only this person's part. */
  only?: number | null;
  label: string;
}> = ({ periods, people, width, height, at: asked, onAt, onChoose, shares, upTo = null, only = null, label }) => {
  const n = periods.length;
  const at = asked === null ? null : Math.min(asked, n - 1); // a narrower window draws fewer bars
  const value = (p: Period) => (only === null ? p.total : p.counts[only]);
  const max = shares ? 100 : Math.max(...periods.map(value), 1);
  const step = shares ? 25 : niceStep(max);
  const ticks = Array.from({ length: Math.floor(max / step + 0.001) }, (_, i) => (i + 1) * step);
  const gutter = Math.max(30, String(Math.max(...ticks, 0).toLocaleString()).length * 8 + 12);
  const foot = 28;
  const top = 10;
  const plot = height - foot - top;
  const slot = (width - gutter) / n;
  const bar = Math.max(2, Math.min(44, slot * (slot < 9 ? 0.78 : 0.64)));
  const base = top + plot;
  const every = Math.max(1, Math.ceil(58 / slot));
  const say = (i: number) => {
    const p = periods[i];
    return `${p.label}, ${plural(p.total, 'message')}${people.length > 1 ? `. ${people.map((x, k) => `${x.label} ${p.counts[k].toLocaleString()}`).join(', ')}` : ''}`;
  };
  const home = useMemo(() => periods.reduce((b, p, i) => (p.total > periods[b].total ? i : b), 0), [periods]);
  if (!width) return <div style={{ height }} />;

  return (
    <div className="relative" style={{ height }}>
      <svg width={width} height={height} className="block" role="img" aria-label={label}>
        {ticks.map((t) => {
          const y = base - (t / max) * plot;
          return (
            <g key={t}>
              <path d={`M${gutter} ${y}H${width}`} stroke="rgb(var(--line))" />
              <text x={0} y={y + 4} fontSize={12.5} fill="rgb(var(--muted))">
                {t.toLocaleString()}
                {shares ? '%' : ''}
              </text>
            </g>
          );
        })}
        <rect x={gutter} y={0} width={slot} height={base} rx={4} fill="rgb(var(--soft))" className="chart-cursor" style={{ transform: `translateX(${(at ?? home) * slot}px)`, opacity: at === null ? 0 : 1 }} />
        {periods.map((p, i) => {
          const x = gutter + i * slot + (slot - bar) / 2;
          let y = base;
          return (
            <g key={p.start} opacity={upTo !== null ? (i <= upTo ? 1 : 0.14) : at === null || at === i ? 1 : 0.42} style={{ transition: 'opacity 200ms' }}>
              <g className="bar-in" style={{ animationDelay: `${Math.min(i, 40) * 14}ms` }}>
                {p.counts.map((c, k) => {
                  if (!c || (only !== null && only !== k)) return null;
                  const h = Math.max(((shares ? (c / (p.total || 1)) * 100 : c) / max) * plot, 1);
                  y -= h;
                  const gap = h > 5 && y + h < base ? 2 : 0;
                  return <rect key={k} x={x} y={y} width={bar} height={h - gap} rx={Math.min(3, bar / 3, (h - gap) / 2)} fill={people[k].color} />;
                })}
              </g>
            </g>
          );
        })}
        <path d={`M${gutter} ${base + 0.5}H${width}`} stroke="rgb(var(--ink) / 0.35)" />
        {periods.map((p, i) => {
          const x = gutter + i * slot + (slot - bar) / 2;
          // The last few labels are left off rather than run past the edge.
          return i % every === 0 && x + 48 <= width ? (
            <text key={p.start} x={x} y={height - 6} fontSize={13} fill="rgb(var(--muted))">
              {p.tick}
            </text>
          ) : null;
        })}
      </svg>
      <Scrub
        count={n}
        index={at}
        home={home}
        onIndex={onAt}
        onChoose={onChoose}
        pick={(x) => {
          const px = x * width - gutter;
          return px < 0 ? null : Math.min(n - 1, Math.floor(px / slot));
        }}
        say={say}
        level={shares || upTo !== null ? undefined : (i) => value(periods[i]) / max}
        label={label}
      />
      <DataTable
        caption={label}
        heads={['', 'All', ...(people.length > 1 ? people.map((p) => p.label) : [])]}
        rows={periods.map((p) => [p.label, p.total, ...(people.length > 1 ? p.counts : [])])}
      />
    </div>
  );
};
