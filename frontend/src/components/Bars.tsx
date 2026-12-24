import React from 'react';
import { useInView } from '../lib/motion';

export interface BarItem {
  label: string;
  value: number;
  color?: string;
  detail?: string;
  /** Shown instead of the raw value, e.g. "2 h 10 min". */
  display?: string;
}

/** Level bars: the name and its figure on one line, the bar under them. Reads the same at any width. */
export const Bars: React.FC<{ items: BarItem[]; suffix?: string }> = ({ items, suffix = '' }) => {
  const max = Math.max(...items.map((i) => i.value), 1);
  const [ref, seen] = useInView<HTMLUListElement>();
  return (
    <ul ref={ref} className={`space-y-4 ${seen ? 'is-in' : ''}`}>
      {items.map((item, i) => (
        <li key={i}>
          <div className="flex items-baseline gap-4">
            <span className={`[overflow-wrap:anywhere] ${item.detail ? 'shrink-0 max-w-[50%]' : 'min-w-0'}`}>{item.label}</span>
            {item.detail && <span className="ml-auto text-sm text-muted text-right">{item.detail}</span>}
            <span className={`water text-xl leading-none whitespace-nowrap ${item.detail ? '' : 'ml-auto'}`}>
              {item.display ?? `${item.value.toLocaleString()}${suffix}`}
            </span>
          </div>
          <div className="mt-1.5 h-2 bg-d1/70">
            <div
              className="h-full grow-x"
              style={{
                width: `${(item.value / max) * 100}%`,
                backgroundColor: item.color ?? 'rgb(var(--d5))',
                transitionDelay: `${Math.min(i, 10) * 45}ms`,
              }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
};
