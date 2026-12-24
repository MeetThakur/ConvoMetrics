import React, { useState } from 'react';
import { hourLabel, pct, plural } from '../../lib/format';
import { DataTable } from './DataTable';
import { ScrubArea } from './ScrubArea';

interface TideClockProps {
  /** Messages in each hour of the day, midnight first. */
  hourly: number[];
  /** Point at an hour to read it. */
  scrub?: boolean;
  label: string;
  /** What the middle says at rest: the busiest hour, or its share where the hour is already written beside it. */
  centre?: 'hour' | 'share';
  className?: string;
}

const C = 180;
const R0 = 74;
const R1 = 142;
const RING = 152;

const at = (angle: number, r: number) => `${(C + Math.cos(angle) * r).toFixed(2)} ${(C + Math.sin(angle) * r).toFixed(2)}`;
const angleOf = (h: number) => (h / 24) * Math.PI * 2 - Math.PI / 2;

/** One hour as a wedge from the inner ring outward. The outer edge follows the hour's share of the peak. */
export const wedge = (h: number, v: number, r0 = R0, r1 = R1) => {
  const a = angleOf(h - 0.44);
  const b = angleOf(h + 0.44);
  const r = r0 + (r1 - r0) * v;
  return `M${at(a, r0)} L${at(a, r)} A${r} ${r} 0 0 1 ${at(b, r)} L${at(b, r0)} A${r0} ${r0} 0 0 0 ${at(a, r0)} Z`;
};
const arc = (from: number, to: number, r: number) => {
  const a = angleOf(from);
  const b = angleOf(to);
  return `M${at(a, r)} A${r} ${r} 0 0 1 ${at(b, r)}`;
};

/** The 24 hours as a dial: midnight at the top, day and night on the rim, the busiest hour lit. */
export const TideClock: React.FC<TideClockProps> = ({ hourly, scrub = false, label, centre = 'hour', className = '' }) => {
  const [hour, setHour] = useState<number | null>(null);
  const max = Math.max(...hourly, 1);
  const peak = hourly.indexOf(Math.max(...hourly));
  const h = hour ?? peak;
  const total = hourly.reduce((a, b) => a + b, 0) || 1;
  const share = pct((hourly[h] / total) * 100);

  return (
    <div className={`relative aspect-square ${className}`}>
      <svg viewBox="0 0 360 360" className="block w-full h-full" role="img" aria-label={label}>
        {/* The rim: daylight hours open, night hours solid. */}
        <path d={arc(6, 18, RING)} fill="none" stroke="rgb(var(--ink))" strokeWidth={1} />
        <path d={arc(18, 30, RING)} fill="none" stroke="rgb(var(--ink))" strokeWidth={6} />
        {[50, 100].map((p) => (
          <circle key={p} cx={C} cy={C} r={R0 + ((R1 - R0) * p) / 100} fill="none" stroke="rgb(var(--rule))" strokeDasharray="1 5" strokeLinecap="round" />
        ))}
        {hourly.map((v, i) => (
          <path
            key={i}
            d={wedge(i, v / max)}
            fill={i === h ? 'rgb(var(--accent))' : v / max > 0.66 ? 'rgb(var(--d5))' : v / max > 0.33 ? 'rgb(var(--d4))' : 'rgb(var(--d3))'}
          />
        ))}
        <circle cx={C} cy={C} r={R0} fill="none" stroke="rgb(var(--ink))" strokeWidth={1.25} />
        {Array.from({ length: 24 }, (_, i) => (
          <path key={i} d={`M${at(angleOf(i), RING + 4)} L${at(angleOf(i), RING + (i % 6 ? 8 : 12))}`} stroke="rgb(var(--ink))" strokeWidth={i % 6 ? 0.75 : 1.5} />
        ))}
        {[0, 6, 12, 18].map((i) => (
          <text key={i} x={C + Math.cos(angleOf(i)) * (RING + 21)} y={C + Math.sin(angleOf(i)) * (RING + 21) + 4.5} textAnchor="middle" fontSize={13} fill="rgb(var(--muted))">
            {String(i).padStart(2, '0')}
          </text>
        ))}
        <text x={C} y={C + 6} textAnchor="middle" fontSize={44} fill="rgb(var(--ink))" className="water">
          {hour === null && centre === 'share' ? share : hourLabel(h)}
        </text>
        <text x={C} y={C + 28} textAnchor="middle" fontSize={13} fill="rgb(var(--muted))">
          {hour !== null ? `${share} of messages` : centre === 'share' ? 'in that hour' : 'busiest hour'}
        </text>
      </svg>
      {scrub && (
        <ScrubArea
          count={24}
          index={hour}
          home={peak}
          wrap
          onIndex={setHour}
          pick={(x, y) => {
            const dx = x - 0.5;
            const dy = y - 0.5;
            if (Math.hypot(dx, dy) > 0.5) return null;
            const turn = (Math.atan2(dy, dx) + Math.PI / 2 + Math.PI * 2) % (Math.PI * 2);
            return Math.round((turn / (Math.PI * 2)) * 24) % 24;
          }}
          say={(i) => `${hourLabel(i)}, ${plural(hourly[i], 'message')}`}
          label={`Read an hour. ${label}`}
          className="rounded-full"
        />
      )}
      {scrub && <DataTable caption="Messages by hour" heads={['Hour', 'Messages']} rows={hourly.map((v, i) => [hourLabel(i), v])} />}
    </div>
  );
};
