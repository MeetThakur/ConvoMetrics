import React, { useState } from 'react';
import { Insights } from '../../types';
import { hourLabel, plural } from '../../lib/format';
import { useNarrow } from '../../lib/useNarrow';
import { Scale, tint } from './Calendar';
import { DataTable } from './DataTable';
import { Scrub, Stepper } from './Scrub';
import { Wipe } from './Wipe';

/**
 * Seven days by twenty-four hours, one tile an hour. Wide screens run the hours across; phones stand it on
 * end, so a day is a column wide enough for a finger.
 */
export const Week: React.FC<{ data: Insights['heatmap'] }> = ({ data }) => {
  const narrow = useNarrow();
  const peak = Math.max(0, data.days.indexOf(data.peak.day)) * 24 + data.peak.hour;
  const [at, setAt] = useState<number | null>(null);
  const max = Math.max(data.peak.count, 1);
  const i = at ?? peak;
  const count = (k: number) => data.rows[Math.floor(k / 24)][k % 24];
  const name = (k: number) => `${data.days[Math.floor(k / 24)]}, ${hourLabel(k % 24)} to ${hourLabel((k + 1) % 24)}`;
  const clamp = (n: number, top: number) => Math.min(top, Math.max(0, n));
  const cells = Array.from({ length: 168 }, (_, k) => (narrow ? (k % 7) * 24 + Math.floor(k / 7) : k));
  const marks = [0, 6, 12, 18];

  const tiles = (
    <Wipe>
      <div
        role="img"
        aria-label={`Messages by weekday and hour. Busiest: ${name(peak)}, ${plural(data.peak.count, 'message')}.`}
        className="grid gap-[3px]"
        style={{ gridTemplateColumns: `repeat(${narrow ? 7 : 24}, minmax(0, 1fr))` }}
      >
        {cells.map((k) => (
          <span key={k} className={`h-[1.0625rem] md:h-8 rounded-[4px] ${k === i ? 'relative z-10 ring-2 ring-ink ring-offset-2 ring-offset-bg' : ''}`} style={{ backgroundColor: tint(count(k), max) }} />
        ))}
      </div>
      <Scrub
        count={168}
        index={at}
        home={peak}
        keep
        onIndex={setAt}
        pick={(x, y) => clamp(Math.floor((narrow ? x : y) * 7), 6) * 24 + clamp(Math.floor((narrow ? y : x) * 24), 23)}
        say={(k) => `${name(k)}, ${plural(count(k), 'message')}`}
        level={(k) => count(k) / max}
        label="Read an hour of the week"
      />
    </Wipe>
  );

  return (
    <div>
      <div className="mb-6">
        <Stepper unit="hour" onStep={(by) => setAt((i + by + 168) % 168)}>
          <span className="block font-semibold">{name(i)}</span>
          <span className="block text-muted">
            {plural(count(i), 'message')}
            {i === peak && ', the most'}
          </span>
        </Stepper>
      </div>
      <div className="grid grid-cols-[2.75rem_1fr] gap-x-2 text-[0.8125rem] text-muted">
        {narrow ? (
          <>
            <span />
            <div aria-hidden="true" className="grid grid-cols-7 mb-1.5 text-center">
              {data.days.map((d) => (
                <span key={d}>{d.slice(0, 3)}</span>
              ))}
            </div>
            <div aria-hidden="true" className="grid grid-rows-4">
              {marks.map((h) => (
                <span key={h}>{hourLabel(h)}</span>
              ))}
            </div>
            {tiles}
          </>
        ) : (
          <>
            <div aria-hidden="true" className="grid grid-rows-7">
              {data.days.map((d) => (
                <span key={d} className="flex items-center">
                  {d.slice(0, 3)}
                </span>
              ))}
            </div>
            {tiles}
            <span />
            <div aria-hidden="true" className="mt-2 grid grid-cols-4">
              {marks.map((h) => (
                <span key={h}>{hourLabel(h)}</span>
              ))}
            </div>
          </>
        )}
      </div>
      <Scale />
      <DataTable
        caption="Messages by weekday and hour"
        heads={['Day', ...Array.from({ length: 24 }, (_, h) => hourLabel(h))]}
        rows={data.days.map((d, k) => [d, ...data.rows[k]])}
      />
    </div>
  );
};
