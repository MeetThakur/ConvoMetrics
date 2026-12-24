import React, { useMemo } from 'react';
import { DAY_NAMES, shortDate, TideSeries } from '../../lib/tide';

/**
 * The numbers behind a drawing, for screen readers that prefer a table to stepping through the chart. The
 * wrapper does the clipping, because a table on its own ignores a one-pixel width.
 */
export const DataTable: React.FC<{ caption: string; heads: string[]; rows: (string | number)[][] }> = ({ caption, heads, rows }) => (
  <div className="sr-only">
    <table>
      <caption>{caption}</caption>
      <thead>
        <tr>
          {heads.map((h) => (
            <th key={h} scope="col">
              {h}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((r, i) => (
          <tr key={i}>{r.map((c, k) => (k ? <td key={k}>{c}</td> : <th key={k} scope="row">{c}</th>))}</tr>
        ))}
      </tbody>
    </table>
  </div>
);

const DAY = 86_400_000;

/** Every day of a chat, a week to a row, with the days nobody wrote as 0. */
export const DayTable: React.FC<{ caption: string; series: TideSeries }> = ({ caption, series }) => {
  const rows = useMemo(() => {
    const lead = (new Date(series.start).getUTCDay() + 6) % 7; // days from Monday to the first day
    return Array.from({ length: Math.ceil((lead + series.n) / 7) }, (_, w) => [
      shortDate(series.start + (w * 7 - lead) * DAY),
      ...DAY_NAMES.map((_, d) => series.raw[w * 7 + d - lead] ?? ''),
    ]);
  }, [series]);
  return <DataTable caption={caption} heads={['Week from', ...DAY_NAMES]} rows={rows} />;
};
