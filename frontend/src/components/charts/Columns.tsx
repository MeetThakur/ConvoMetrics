import React, { useEffect, useState } from 'react';
import { useInView } from '../../lib/motion';
import { DataTable } from './DataTable';
import { Scrub } from './Scrub';

export interface Column {
  label: string;
  /** Shorter label under the bar. */
  short?: string;
  value: number;
}

/** Upright bars. The tallest is picked out until another is read. */
export const Columns: React.FC<{
  items: Column[];
  label: string;
  unit?: [string, string];
  height?: number;
  /** Show every nth label when there are too many to fit. */
  every?: number;
  color?: string;
  /** Smaller labels, for ones that are long for their bars. */
  dense?: boolean;
}> = ({ items, label, unit = ['message', 'messages'], height = 168, every = 1, color, dense }) => {
  const [ref, seen] = useInView<HTMLDivElement>();
  const [at, setAt] = useState<number | null>(null);
  useEffect(() => setAt(null), [label, items.length]);
  const max = Math.max(...items.map((i) => i.value), 1);
  const peak = items.reduce((b, it, i) => (it.value > items[b].value ? i : b), 0);
  const alone = items.filter((i) => i.value === items[peak].value).length === 1;
  const i = at === null ? peak : Math.min(at, items.length - 1);
  const say = (k: number) => `${items[k].label}, ${items[k].value.toLocaleString()} ${items[k].value === 1 ? unit[0] : unit[1]}`;
  return (
    <div ref={ref} className={seen ? 'is-in' : ''}>
      <p aria-hidden="true" className="mb-4 text-muted">
        <span className="text-ink font-semibold">{items[i].label}</span>, {items[i].value.toLocaleString()} {items[i].value === 1 ? unit[0] : unit[1]}
        {at === null && items.length > 1 && alone ? ', the most' : ''}
      </p>
      <div className="relative flex items-end gap-[3px] border-b border-ink/30" style={{ height }}>
        {items.map((it, k) => (
          <span
            key={it.label}
            className="flex-1 rounded-t-[4px] grow-y"
            style={{
              height: `${it.value ? Math.max((it.value / max) * 100, 1.5) : 0}%`,
              backgroundColor: color ?? `rgb(var(--h${k === i ? 6 : 2}))`,
              opacity: color && k !== i ? 0.4 : 1,
              transitionDelay: seen ? `${Math.min(k, 24) * 14}ms` : undefined,
            }}
          />
        ))}
        <Scrub
          count={items.length}
          index={at === null ? null : i}
          home={peak}
          onIndex={setAt}
          pick={(x) => Math.max(0, Math.min(items.length - 1, Math.floor(x * items.length)))}
          say={say}
          level={(k) => items[k].value / max}
          label={label}
        />
      </div>
      <div aria-hidden="true" className={`flex gap-[3px] mt-2 text-muted ${dense ? 'text-[0.75rem] max-[359px]:text-[0.6875rem] tracking-[-0.02em]' : 'text-[0.8125rem]'}`}>
        {items.map((it, k) => (
          <span key={it.label} className={`flex-1 min-w-0 flex whitespace-nowrap ${every > 1 ? 'justify-start' : 'justify-center'}`}>
            {k % every === 0 ? (it.short ?? it.label) : ''}
          </span>
        ))}
      </div>
      <DataTable caption={label} heads={['', unit[1]]} rows={items.map((it) => [it.label, it.value])} />
    </div>
  );
};
