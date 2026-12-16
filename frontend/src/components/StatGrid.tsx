import React from 'react';
import { Count } from '../lib/motion';

export interface Stat {
  label: string;
  /** Numbers count up; strings are shown as-is. */
  value: number | string;
  decimals?: number;
  suffix?: string;
  unit?: string;
  detail?: string;
}

interface StatGridProps {
  stats: Stat[];
  /** Tailwind column count at the sm breakpoint. */
  cols?: 2 | 3 | 4 | 5;
  size?: 'lg' | 'md';
  className?: string;
}

const COLS = { 2: 'sm:grid-cols-2', 3: 'sm:grid-cols-3', 4: 'sm:grid-cols-4', 5: 'sm:grid-cols-5' };

/** Flat tiles of headline numbers. Numbers count up the first time they scroll into view. */
export const StatGrid: React.FC<StatGridProps> = ({ stats, cols = 4, size = 'md', className = '' }) => (
  <dl className={`grid grid-cols-2 ${COLS[cols]} gap-2 ${className}`}>
    {stats.map((s) => (
      <div key={s.label} className="tile p-4 sm:p-5 flex flex-col">
        <dt className="text-[11px] uppercase tracking-[0.14em] text-muted">{s.label}</dt>
        <dd className={`num mt-3 ${size === 'lg' ? 'text-3xl sm:text-4xl' : 'text-2xl sm:text-[1.75rem]'} leading-none`}>
          {typeof s.value === 'number' ? (
            <Count value={s.value} decimals={s.decimals} suffix={s.suffix} />
          ) : (
            s.value
          )}
          {s.unit && <span className="font-sans text-sm text-muted ml-1.5 tracking-normal">{s.unit}</span>}
        </dd>
        {s.detail && <dd className="mt-auto pt-2 text-sm text-muted">{s.detail}</dd>}
      </div>
    ))}
  </dl>
);
