import React, { useEffect, useState } from 'react';
import { DateRange } from '../types';
import { RangeParams } from '../lib/localAnalysis';
import { formatDates } from '../lib/format';
import { IconCalendar } from './tide/icons';

interface RangeFilterProps {
  range: DateRange;
  disabled: boolean;
  onApply: (range: RangeParams) => void;
}

/** Which part of the chat to chart: all of it, one year, or any two dates. */
export const RangeFilter: React.FC<RangeFilterProps> = ({ range, disabled, onApply }) => {
  const [from, setFrom] = useState(range.start ?? range.full_start);
  const [to, setTo] = useState(range.end ?? range.full_end);
  const [picking, setPicking] = useState(false);

  // Keep the inputs in step when a chip (or a new file) changes the applied range.
  useEffect(() => {
    setFrom(range.start ?? range.full_start);
    setTo(range.end ?? range.full_end);
  }, [range]);

  const isAll = !range.start && !range.end;
  const years = range.years.length > 1 ? range.years : [];
  const year = years.find((y) => range.start === `${y.year}-01-01` && range.end === `${y.year}-12-31`);
  const custom = !isAll && !year;

  return (
    <div className="min-w-0 max-w-full">
      <div role="group" aria-label="Dates charted" className="-mx-5 px-5 md:mx-0 md:px-0 flex items-center gap-1 overflow-x-auto [scrollbar-width:none]">
        <button className="chip shrink-0" aria-pressed={isAll} disabled={disabled} onClick={() => onApply({ start: null, end: null })}>
          All time
        </button>
        {years.map((y) => (
          <button
            key={y.year}
            className="chip shrink-0"
            aria-pressed={year === y}
            disabled={disabled}
            onClick={() => onApply({ start: `${y.year}-01-01`, end: `${y.year}-12-31` })}
          >
            {y.year}
          </button>
        ))}
        <button className={`chip shrink-0 gap-2 ${custom ? 'is-active' : ''}`} aria-expanded={picking} disabled={disabled} onClick={() => setPicking(!picking)}>
          <IconCalendar className="w-4 h-4" />
          {custom ? formatDates(range.start ?? range.full_start, range.end ?? range.full_end) : 'Pick dates'}
        </button>
      </div>
      {picking && (
        <form
          className="fade-in mt-3 flex flex-wrap items-end gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            setPicking(false);
            onApply({ start: from || null, end: to || null });
          }}
        >
          {(
            [
              ['From', from, setFrom, range.full_start, to || range.full_end],
              ['To', to, setTo, from || range.full_start, range.full_end],
            ] as const
          ).map(([name, value, set, min, max]) => (
            <label key={name} className="text-sm text-muted">
              <span className="block mb-1">{name}</span>
              <input type="date" value={value} min={min} max={max} onChange={(e) => set(e.target.value)} className="field" />
            </label>
          ))}
          <button type="submit" disabled={disabled || !from || !to} className="btn-solid">
            Show these dates
          </button>
        </form>
      )}
    </div>
  );
};
