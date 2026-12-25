import React, { useEffect, useRef } from 'react';
import { reading } from '../../lib/sound';
import { IconBack, IconNext } from '../icons';

interface ScrubProps {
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
  /** The reading stays until another is picked, for charts that show it somewhere permanent. */
  keep?: boolean;
  /** A click or Enter on a reading. */
  onChoose?: (i: number) => void;
  /** How much a reading is, 0 to 1, which is heard as a higher note. */
  level?: (i: number) => number;
  className?: string;
}

/**
 * A transparent layer over a chart that reads it: pointer, touch and arrow keys, announced as a slider. A
 * finger reads with a tap or by moving sideways, so scrolling the page over a chart leaves it alone. What it
 * read stays up until something else is tapped.
 */
export const Scrub: React.FC<ScrubProps> = ({ count, index, home, onIndex, pick, say, label, keep, onChoose, level, className = '' }) => {
  const at = (e: React.PointerEvent<HTMLDivElement> | React.MouseEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    return pick((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height);
  };
  const ref = useRef<HTMLDivElement>(null);
  /** Where a finger came down, and whether it has set off sideways since. */
  const finger = useRef<{ x: number; y: number; along: boolean } | null>(null);
  const read = (e: React.PointerEvent<HTMLDivElement>) => {
    const f = e.pointerType === 'touch' ? finger.current : null;
    if (e.pointerType === 'touch') {
      if (!f) return;
      const [dx, dy] = [Math.abs(e.clientX - f.x), Math.abs(e.clientY - f.y)];
      f.along ||= dx > 8 && dx > dy;
      if (!f.along) return;
    }
    const i = at(e);
    if (i === null && keep) return;
    // Only a pointer that moved is heard, not a page scrolling under one.
    if (i !== null && i !== index && level && (f || e.movementX || e.movementY)) reading(level(i), f ? 0.1 : 0.07);
    onIndex(i);
  };
  const up = index !== null && !keep;
  const drop = useRef(onIndex);
  drop.current = onIndex;
  useEffect(() => {
    if (!up) return;
    const away = (e: PointerEvent) => !ref.current?.contains(e.target as Node) && drop.current(null);
    document.addEventListener('pointerdown', away);
    return () => document.removeEventListener('pointerdown', away);
  }, [up]);
  const move = (i: number) => {
    const to = Math.max(0, Math.min(count - 1, i));
    if (level) reading(level(to));
    onIndex(to);
  };
  return (
    <div
      ref={ref}
      role="slider"
      tabIndex={0}
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={count - 1}
      aria-valuenow={index ?? home}
      aria-valuetext={say(index ?? home)}
      onPointerMove={read}
      onPointerDown={(e) => (finger.current = e.pointerType === 'touch' ? { x: e.clientX, y: e.clientY, along: false } : null)}
      onPointerLeave={(e) => e.pointerType === 'mouse' && !keep && onIndex(null)}
      onBlur={() => !keep && onIndex(null)}
      onClick={(e) => {
        const i = at(e);
        if (i === null) return;
        if (finger.current) {
          if (level) reading(level(i));
          onIndex(onChoose ? null : i);
        }
        onChoose?.(i);
      }}
      onKeyDown={(e) => {
        const by = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key];
        if (by !== undefined) {
          e.preventDefault();
          move((index ?? home) + by);
        } else if (e.key === 'Home' || e.key === 'End') {
          e.preventDefault();
          move(e.key === 'Home' ? 0 : count - 1);
        } else if (e.key === 'Enter' && onChoose) {
          e.preventDefault();
          onChoose(index ?? home);
        }
      }}
      className={`absolute inset-0 touch-pan-y ${onChoose ? 'cursor-pointer' : 'cursor-crosshair'} ${className}`}
    />
  );
};

/** A reading with a step either side of it, for charts whose marks are smaller than a fingertip. */
export const Stepper: React.FC<{ onStep: (by: number) => void; atStart?: boolean; atEnd?: boolean; unit: string; children: React.ReactNode }> = ({ onStep, atStart, atEnd, unit, children }) => (
  <div className="flex items-center gap-2">
    <button onClick={() => onStep(-1)} disabled={atStart} aria-label={`Previous ${unit}`} className="btn shrink-0 !px-0 w-11 !min-h-[2.75rem]">
      <IconBack className="w-[18px] h-[18px]" />
    </button>
    <div className="flex-1 md:flex-none md:w-[17rem] min-w-0 text-center leading-snug" aria-live="polite">
      {children}
    </div>
    <button onClick={() => onStep(1)} disabled={atEnd} aria-label={`Next ${unit}`} className="btn shrink-0 !px-0 w-11 !min-h-[2.75rem]">
      <IconNext className="w-[18px] h-[18px]" />
    </button>
  </div>
);
