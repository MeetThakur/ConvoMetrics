import React from 'react';
import { OverviewData } from '../types';
import { Count } from '../lib/motion';
import { formatSpan } from '../lib/format';

const Tile: React.FC<{ label: string; value: number; detail?: string; i: number }> = ({ label, value, detail, i }) => (
  <div className="shell rise-in" style={{ animationDelay: `${200 + i * 80}ms` }}>
    <div className="core h-full p-5 sm:p-6 flex flex-col">
      <dt className="text-[11px] uppercase tracking-[0.14em] text-muted">{label}</dt>
      <dd className="num mt-auto pt-6 text-3xl sm:text-4xl leading-none">
        <Count value={value} />
      </dd>
      {detail && <dd className="mt-2 text-sm text-muted">{detail}</dd>}
    </div>
  </div>
);

/** The headline bento: messages large in mint, the rest around it. */
export const MetricsOverview: React.FC<{ overview: OverviewData }> = ({ overview }) => (
  <dl className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-4">
    <div className="shell col-span-2 lg:row-span-2 rise-in" style={{ animationDelay: '120ms' }}>
      <div className="core core-mint h-full min-h-[15rem] p-7 sm:p-9 flex flex-col">
        <dt className="text-[11px] uppercase tracking-[0.14em] opacity-70">Messages</dt>
        <dd className="num mt-auto pt-10 text-[clamp(3.5rem,9vw,6.5rem)] leading-[0.9] !tracking-[-0.05em]">
          <Count value={overview.total_messages} />
        </dd>
        <dd className="mt-3 text-sm opacity-70">
          over {formatSpan(overview.span_days)}, on {overview.days_talked.toLocaleString()} of{' '}
          {overview.span_days.toLocaleString()} days
        </dd>
      </div>
    </div>
    <Tile i={0} label="Words" value={overview.total_words} />
    <Tile i={1} label="Emoji" value={overview.emojis_total} />
    <Tile i={2} label="Days with messages" value={overview.days_talked} />
    <Tile i={3} label="People" value={overview.participants_count} />
  </dl>
);
