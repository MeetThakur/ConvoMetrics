import React, { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { pct } from '../../lib/format';
import { shortName } from '../../lib/names';
import { streamShape } from '../../lib/tide';
import { DataTable } from './DataTable';
import { ScrubArea } from './ScrubArea';

interface CurrentsProps {
  people: { name: string; label: string; color: string }[];
  /** One entry per month or week: how many messages each person sent, in the order of `people`. */
  periods: { label: string; counts: number[] }[];
  height?: number;
  scrub?: boolean;
  /** Keeps the dates this far from the edges when the drawing runs off the page. */
  inset?: number;
  label: string;
  className?: string;
}

/**
 * The chat as a stream seen from above. Each person is a current: how wide it runs is how much they sent
 * that month, and together they make the width of the water.
 */
export const Currents: React.FC<CurrentsProps> = ({ people, periods, height = 260, scrub = false, inset = 0, label, className = '' }) => {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const [at, setAt] = useState<number | null>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const read = () => setWidth(el.clientWidth);
    read();
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const foot = 28;
  const H = height - foot;
  const n = periods.length;

  const shape = useMemo(
    () => (width < 20 || n < 2 ? null : streamShape(periods.map((p) => p.counts), people.map((p) => p.label), width, H)),
    [width, n, periods, people, H],
  );

  // Period labels where they fit.
  const every = Math.max(1, Math.ceil((n * (74 + inset)) / Math.max(width, 1)));
  const cur = at === null ? null : periods[at];
  const curTotal = cur ? cur.counts.reduce((a, b) => a + b, 0) || 1 : 1;
  const boxW = 190;

  return (
    <div ref={ref} className={`relative select-none ${className}`} style={{ height }}>
      {shape && (
        <svg width={width} height={height} role="img" aria-label={label} className="block overflow-visible">
          {people.map((p, k) => (
            <path key={p.name} d={shape.layers[k]} fill={p.color} stroke="rgb(var(--paper))" strokeWidth={1.5} />
          ))}
          {people.map((p, k) => {
            const s = shape.names[k];
            return s ? (
              <text key={p.name} x={s.x} y={s.y + 7} textAnchor="middle" className="water" fontSize={21} fill="rgb(var(--on-current))">
                {s.text}
              </text>
            ) : null;
          })}
          <line x1={0} x2={width} y1={H + 4.5} y2={H + 4.5} stroke="rgb(var(--ink))" />
          {periods.map((p, i) =>
            i % every === 0 && Math.max(inset, shape.x(i)) + p.label.length * 6.6 < width - inset ? (
              <g key={i} aria-hidden="true">
                <line x1={shape.x(i) + 0.5} x2={shape.x(i) + 0.5} y1={H + 4} y2={H + 9} stroke="rgb(var(--ink))" />
                <text x={Math.max(inset, shape.x(i))} y={H + 23} fontSize={12} fill="rgb(var(--muted))">
                  {p.label}
                </text>
              </g>
            ) : null,
          )}
          {at !== null && <line x1={shape.x(at)} x2={shape.x(at)} y1={0} y2={H + 4} stroke="rgb(var(--ink))" strokeWidth={1.5} />}
        </svg>
      )}
      {cur && at !== null && shape && (
        <div
          aria-hidden="true"
          className="absolute top-2 pointer-events-none rounded-md bg-ink text-paper px-3 py-2 text-sm shadow-[0_10px_24px_-12px_rgb(0_0_0/0.55)]"
          style={{ width: boxW, left: Math.max(0, Math.min(width - boxW, shape.x(at) + (shape.x(at) > width / 2 ? -boxW - 12 : 12))) }}
        >
          <div className="text-xs opacity-75">{cur.label}</div>
          {people.map((p, k) => (
            <div key={p.name} className="flex justify-between gap-3 leading-snug">
              <span className="min-w-0 [overflow-wrap:anywhere]">{shortName(p.label)}</span>
              <span className="shrink-0 whitespace-nowrap">
                {cur.counts[k].toLocaleString()} <span className="opacity-70">({pct((cur.counts[k] / curTotal) * 100)})</span>
              </span>
            </div>
          ))}
        </div>
      )}
      {scrub && shape && (
        <ScrubArea
          count={n}
          index={at}
          home={0}
          onIndex={setAt}
          pick={(x) => Math.max(0, Math.min(n - 1, Math.round(x * (n - 1))))}
          say={(i) => `${periods[i].label}: ${people.map((p, k) => `${p.label} ${periods[i].counts[k]}`).join(', ')}`}
          label={`Read a period. ${label}`}
        />
      )}
      {scrub && <DataTable caption={label} heads={['Period', ...people.map((p) => p.label)]} rows={periods.map((p) => [p.label, ...p.counts])} />}
    </div>
  );
};
