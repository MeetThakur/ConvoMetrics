import React, { useEffect, useState } from 'react';
import { DateRange } from '../types';
import { RangeParams } from '../lib/localAnalysis';
import { formatDates } from '../lib/format';
import { useNarrow } from '../lib/useNarrow';
import { IconActivity } from './icons';

/** Which part of the chat to count: all of it, one year, or any two dates. */
export const RangePicker: React.FC<{ range: DateRange; disabled: boolean; onApply: (range: RangeParams) => void }> = ({ range, disabled, onApply }) => {
  const [from, setFrom] = useState(range.start ?? range.full_start);
  const [to, setTo] = useState(range.end ?? range.full_end);
  const [picking, setPicking] = useState(false);
  const narrow = useNarrow();
  const few = narrow ? 2 : 4; // more years than this go in a menu, not a row

  // Keep the inputs in step when a button (or a new file) changes the applied range.
  useEffect(() => {
    setFrom(range.start ?? range.full_start);
    setTo(range.end ?? range.full_end);
  }, [range]);

  const isAll = !range.start && !range.end;
  const years = range.years.length > 1 ? range.years : [];
  const year = years.find((y) => range.start === `${y.year}-01-01` && range.end === `${y.year}-12-31`);
  const custom = !isAll && !year;
  const pickYear = (y: number) => onApply({ start: `${y}-01-01`, end: `${y}-12-31` });

  return (
    <div className="w-full md:w-auto md:text-right">
      <div className="flex flex-wrap items-center md:justify-end gap-2">
        {years.length > few && (
          <select
            aria-label="Year"
            className="field cursor-pointer"
            disabled={disabled}
            value={year?.year ?? ''}
            onChange={(e) => (e.target.value ? pickYear(+e.target.value) : onApply({ start: null, end: null }))}
          >
            <option value="">{custom ? 'Pick a year' : 'All years'}</option>
            {years.map((y) => (
              <option key={y.year} value={y.year}>
                {y.year}
              </option>
            ))}
          </select>
        )}
        <div role="group" aria-label="Dates counted" className={`seg ${years.length && years.length <= few ? 'w-full md:w-auto' : ''}`}>
          <button aria-pressed={isAll} disabled={disabled} onClick={() => onApply({ start: null, end: null })} className="max-md:!px-2">
            All time
          </button>
          {years.length <= few &&
            years.map((y) => (
              <button key={y.year} aria-pressed={year === y} disabled={disabled} onClick={() => pickYear(y.year)} className="max-md:!px-2">
                {y.year}
              </button>
            ))}
          <button className={`max-md:!px-2 ${custom ? 'is-on' : ''}`} aria-expanded={picking} disabled={disabled} onClick={() => setPicking(!picking)}>
            <IconActivity className="w-4 h-4 max-md:hidden" />
            {custom && !narrow ? formatDates(range.start ?? range.full_start, range.end ?? range.full_end) : 'Pick dates'}
          </button>
        </div>
      </div>
      {picking && (
        <form
          className="fade-in mt-3 flex flex-wrap items-end md:justify-end gap-3 text-left"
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
            <label key={name} className="text-[0.875rem] text-muted">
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
