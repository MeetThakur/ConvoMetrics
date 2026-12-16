import React, { useEffect, useState } from 'react';
import { DateRange } from '../types';
import { RangeParams } from '../lib/localAnalysis';

interface RangeFilterProps {
  range: DateRange;
  disabled: boolean;
  onApply: (range: RangeParams) => void;
}

export const RangeFilter: React.FC<RangeFilterProps> = ({ range, disabled, onApply }) => {
  const [from, setFrom] = useState(range.start ?? range.full_start);
  const [to, setTo] = useState(range.end ?? range.full_end);

  // Keep the inputs in step when a chip (or a new file) changes the applied range.
  useEffect(() => {
    setFrom(range.start ?? range.full_start);
    setTo(range.end ?? range.full_end);
  }, [range]);

  const isAll = !range.start && !range.end;

  return (
    <div className="flex flex-wrap items-center gap-2">
      <div
        className="flex flex-wrap gap-1 rounded-full bg-ink/[0.04] p-1 ring-1 ring-inset ring-ink/[0.06]"
        role="group"
        aria-label="Date range"
      >
        <button className="chip" aria-pressed={isAll} disabled={disabled} onClick={() => onApply({ start: null, end: null })}>
          All time
        </button>
        {range.years.length > 1 &&
          range.years.map((y) => {
            const start = `${y.year}-01-01`;
            const end = `${y.year}-12-31`;
            return (
              <button
                key={y.year}
                className="chip num"
                aria-pressed={range.start === start && range.end === end}
                disabled={disabled}
                onClick={() => onApply({ start, end })}
              >
                {y.year}
              </button>
            );
          })}
      </div>

      <form
        className="flex flex-wrap items-center gap-2 text-sm text-muted"
        onSubmit={(e) => {
          e.preventDefault();
          onApply({ start: from || null, end: to || null });
        }}
      >
        <label className="flex items-center gap-2">
          <span className="sr-only">From</span>
          <input
            type="date"
            aria-label="From"
            value={from}
            min={range.full_start}
            max={range.full_end}
            onChange={(e) => setFrom(e.target.value)}
            className="field num"
          />
        </label>
        <span aria-hidden="true">→</span>
        <label className="flex items-center gap-2">
          <span className="sr-only">to</span>
          <input
            type="date"
            aria-label="To"
            value={to}
            min={range.full_start}
            max={range.full_end}
            onChange={(e) => setTo(e.target.value)}
            className="field num"
          />
        </label>
        <button type="submit" disabled={disabled || !from || !to} className="btn-solid !min-h-[2.25rem]">
          {disabled ? 'Updating…' : 'Apply'}
        </button>
      </form>
    </div>
  );
};
