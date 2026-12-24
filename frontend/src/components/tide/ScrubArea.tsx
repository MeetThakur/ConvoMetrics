import React from 'react';
import { IconArrow, IconBack } from './icons';

interface ScrubAreaProps {
  /** How many readings there are to step through. */
  count: number;
  index: number | null;
  /** Where the keyboard starts from when nothing is picked. */
  home: number;
  onIndex: (i: number | null) => void;
  /** Which reading sits under the pointer, given its position inside the area (0 to 1 each way). */
  pick: (x: number, y: number) => number | null;
  /** The reading in words. */
  say: (i: number) => string;
  label: string;
  /** Hours wrap round; dates do not. */
  wrap?: boolean;
  /** The reading stays until another is picked, for charts that show it somewhere permanent. */
  keep?: boolean;
  className?: string;
}

/**
 * A transparent layer over a drawing that reads it: pointer, touch and arrow keys, announced as a slider. A
 * finger that lifts leaves its reading up; it goes when something else is tapped.
 */
export const ScrubArea: React.FC<ScrubAreaProps> = ({ count, index, home, onIndex, pick, say, label, wrap, keep, className = '' }) => {
  const read = (e: React.PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const i = pick((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height);
    if (i !== null || !keep) onIndex(i);
  };
  const move = (i: number) => onIndex(wrap ? (i + count) % count : Math.max(0, Math.min(count - 1, i)));
  return (
    <div
      role="slider"
      tabIndex={0}
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={count - 1}
      aria-valuenow={index ?? home}
      aria-valuetext={say(index ?? home)}
      onPointerMove={read}
      onPointerDown={read}
      onPointerLeave={(e) => e.pointerType === 'mouse' && !keep && onIndex(null)}
      onBlur={() => !keep && onIndex(null)}
      onKeyDown={(e) => {
        const by = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key];
        if (by !== undefined) {
          e.preventDefault();
          move((index ?? home) + by);
        } else if (e.key === 'Home' || e.key === 'End') {
          e.preventDefault();
          onIndex(e.key === 'Home' ? 0 : count - 1);
        }
      }}
      className={`absolute inset-0 cursor-crosshair touch-pan-y ${className}`}
    />
  );
};

/** A reading with a step either side of it, for charts whose marks are smaller than a fingertip. */
export const Stepper: React.FC<{
  onStep: (by: number) => void;
  atStart?: boolean;
  atEnd?: boolean;
  unit: string;
  children: React.ReactNode;
}> = ({ onStep, atStart, atEnd, unit, children }) => (
  <div className="flex items-center gap-2 md:gap-3">
    <button onClick={() => onStep(-1)} disabled={atStart} aria-label={`Previous ${unit}`} className="btn shrink-0 !px-0 w-11 h-11">
      <IconBack className="w-4 h-4" />
    </button>
    <div className="flex-1 md:flex-none md:min-w-[17rem] min-w-0 text-center leading-snug" aria-live="polite">
      {children}
    </div>
    <button onClick={() => onStep(1)} disabled={atEnd} aria-label={`Next ${unit}`} className="btn shrink-0 !px-0 w-11 h-11">
      <IconArrow className="w-4 h-4" />
    </button>
  </div>
);
