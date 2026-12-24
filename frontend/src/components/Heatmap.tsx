import React, { useState } from 'react';
import { Insights } from '../types';
import { hourLabel, plural } from '../lib/format';
import { useNarrow } from '../lib/useNarrow';
import { DataTable } from './tide/DataTable';
import { ScrubArea, Stepper } from './tide/ScrubArea';
import { tint } from './Calendar';

/**
 * Seven days by twenty-four hours, one tile an hour, the picked one lit. Wide screens run the hours across;
 * phones stand it on end, so a day is a column wide enough for a finger.
 */
export const Heatmap: React.FC<{ data: Insights['heatmap'] }> = ({ data }) => {
  const narrow = useNarrow();
  const peak = Math.max(0, data.days.indexOf(data.peak.day)) * 24 + data.peak.hour;
  const [at, setAt] = useState<number | null>(null);
  const max = Math.max(data.peak.count, 1);
  const i = at ?? peak;
  const count = (k: number) => data.rows[Math.floor(k / 24)][k % 24];
  const name = (k: number) => `${data.days[Math.floor(k / 24)]}, ${hourLabel(k % 24)} to ${hourLabel((k % 24) + 1)}`;
  const clamp = (n: number, top: number) => Math.min(top, Math.max(0, n));
  const cells = narrow
    ? Array.from({ length: 168 }, (_, k) => (k % 7) * 24 + Math.floor(k / 7)) // hour by hour, a day per column
    : Array.from({ length: 168 }, (_, k) => k);

  const tiles = (
    <div className="relative">
      <div
        role="img"
        aria-label={`Messages by weekday and hour. Busiest: ${name(peak)}, ${plural(data.peak.count, 'message')}.`}
        className="grid gap-px"
        style={{ gridTemplateColumns: `repeat(${narrow ? 7 : 24}, minmax(0, 1fr))` }}
      >
        {cells.map((k) => (
          <span key={k} className="h-[1.125rem] md:h-9" style={{ backgroundColor: k === i ? 'rgb(var(--accent))' : tint(count(k), max) }} />
        ))}
      </div>
      <ScrubArea
        count={168}
        index={at}
        home={peak}
        keep
        onIndex={setAt}
        pick={(x, y) => {
          const day = clamp(Math.floor((narrow ? x : y) * 7), 6);
          const hour = clamp(Math.floor((narrow ? y : x) * 24), 23);
          return day * 24 + hour;
        }}
        say={(k) => `${name(k)}, ${plural(count(k), 'message')}`}
        label="Read an hour of the week"
      />
    </div>
  );

  return (
    <div>
      <div className="mb-5">
        <Stepper unit="hour" onStep={(by) => setAt((i + by + 168) % 168)}>
          <span className="block font-medium">{name(i)}</span>
          <span className="block text-muted">
            {plural(count(i), 'message')}
            {i === peak && ', the most'}
          </span>
        </Stepper>
      </div>
      {narrow ? (
        <div className="grid grid-cols-[2.25rem_1fr] gap-x-2">
          <span />
          <div aria-hidden="true" className="grid grid-cols-7 mb-1.5 text-center text-xs text-muted">
            {data.days.map((d) => (
              <span key={d}>{d.slice(0, 3)}</span>
            ))}
          </div>
          <div aria-hidden="true" className="grid grid-rows-4 text-xs text-muted">
            {[0, 6, 12, 18].map((h) => (
              <span key={h}>{hourLabel(h)}</span>
            ))}
          </div>
          {tiles}
        </div>
      ) : (
        <div className="grid grid-cols-[2.25rem_1fr] gap-x-2">
          <div aria-hidden="true" className="grid grid-rows-7 text-xs text-muted">
            {data.days.map((d) => (
              <span key={d} className="flex items-center">
                {d.slice(0, 3)}
              </span>
            ))}
          </div>
          {tiles}
          <span />
          <div aria-hidden="true" className="mt-1.5 grid grid-cols-4 text-xs text-muted">
            {[0, 6, 12, 18].map((h) => (
              <span key={h}>{hourLabel(h)}</span>
            ))}
          </div>
        </div>
      )}
      <DataTable
        caption="Messages by weekday and hour"
        heads={['Day', ...Array.from({ length: 24 }, (_, h) => hourLabel(h))]}
        rows={data.days.map((d, k) => [d, ...data.rows[k]])}
      />
    </div>
  );
};
