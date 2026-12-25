import React from 'react';
import { useInView } from '../../lib/motion';

export interface Bar {
  key: string;
  label: React.ReactNode;
  value: number;
  /** A person's colour. Everything else is grey, with the longest in ink. */
  color?: string;
  note?: string;
  /** Shown instead of the raw value, e.g. "2 h 10 min". */
  show?: string;
  onPick?: () => void;
  /** What the button does, for a screen reader. */
  say?: string;
}

/** Level bars: the name and its figure on one line, the bar under them. Reads the same at any width. */
export const Bars: React.FC<{ items: Bar[]; columns?: boolean }> = ({ items, columns }) => {
  const max = Math.max(...items.map((i) => i.value), 1);
  const [ref, seen] = useInView<HTMLUListElement>();
  return (
    <ul ref={ref} className={`${columns ? 'md:columns-2 md:gap-x-14' : ''} ${seen ? 'is-in' : ''}`}>
      {items.map((b, i) => {
        const long = (b.note?.length ?? 0) > 22;
        const body = (
          <>
            {/* A long note goes under the name on a phone, so it doesn't squeeze it. */}
            <span className={`flex items-baseline gap-x-3 ${long ? 'max-md:flex-wrap' : ''}`}>
              <span className="flex-1 min-w-0 [overflow-wrap:anywhere]">{b.label}</span>
              {b.note && <span className={`text-[0.9063rem] text-muted md:text-right md:max-w-[62%] ${long ? 'max-md:order-last max-md:basis-full' : ''}`}>{b.note}</span>}
              <span className="font-semibold whitespace-nowrap">{b.show ?? b.value.toLocaleString()}</span>
            </span>
            <span className="block mt-2 h-2 rounded-full bg-soft overflow-hidden">
              <span
                className="block h-full rounded-full grow-x"
                style={{
                  width: `${(b.value / max) * 100}%`,
                  backgroundColor: b.color ?? `rgb(var(--h${b.value === max ? 6 : 3}))`,
                  transitionDelay: `${Math.min(i, 12) * 35}ms`,
                }}
              />
            </span>
          </>
        );
        return (
          <li key={b.key} className="break-inside-avoid pb-4">
            {b.onPick ? (
              <button onClick={b.onPick} aria-label={b.say} className="group block w-full text-left -mx-2 px-2 pt-1 pb-1.5 rounded-lg hover:bg-side" style={{ width: 'calc(100% + 1rem)' }}>
                {body}
              </button>
            ) : (
              body
            )}
          </li>
        );
      })}
    </ul>
  );
};

/** One whole split between people or bands, with a gap between the parts. */
export const Split: React.FC<{ parts: { key: string; value: number; color: string; title?: string }[]; label: string; height?: string }> = ({ parts, label, height = 'h-2.5' }) => {
  const total = parts.reduce((n, p) => n + p.value, 0) || 1;
  return (
    <span role="img" aria-label={label} className={`flex gap-[3px] w-full ${height}`}>
      {parts
        .filter((p) => p.value > 0)
        .map((p) => (
          <span key={p.key} title={p.title} className="h-full rounded-[5px] min-w-[3px]" style={{ flex: `${p.value / total} 1 0%`, background: p.color }} />
        ))}
    </span>
  );
};
