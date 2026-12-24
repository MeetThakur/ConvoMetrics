import React from 'react';
import { plural } from '../../lib/format';

/** A stretch of water seen from above: uneven depth contours, the way a chart draws a basin. */
const CONTOURS = [1, 0.82, 0.62].map((scale, k) => {
  const n = 64;
  const pts = Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2;
    const r = scale * (0.92 + 0.045 * Math.sin(2 * a + 0.6 + k * 0.5) + 0.04 * Math.sin(3 * a + 2 - k * 0.4) + 0.012 * Math.cos(7 * a + k));
    // A rounded oblong rather than an oval, so the corners hold words too.
    const c = Math.cos(a);
    const s = Math.sin(a);
    return [500 + 520 * r * Math.sign(c) * Math.abs(c) ** 0.78, 250 + 262 * r * Math.sign(s) * Math.abs(s) ** 0.78];
  });
  const mid = (p: number[], q: number[]) => `${((p[0] + q[0]) / 2).toFixed(1)} ${((p[1] + q[1]) / 2).toFixed(1)}`;
  return `M${mid(pts[n - 1], pts[0])} ${pts.map((p, i) => `Q${p[0].toFixed(1)} ${p[1].toFixed(1)} ${mid(p, pts[(i + 1) % n])}`).join(' ')} Z`;
});
const Basin: React.FC = () => (
  <svg aria-hidden="true" viewBox="0 0 1000 500" preserveAspectRatio="none" className="absolute inset-0 w-full h-full overflow-visible">
    {CONTOURS.map((d, i) => (
      <path key={i} d={d} fill={`rgb(var(--d${i + 1}) / ${i === 2 ? 0.45 : 0.75})`} stroke="rgb(var(--ink) / 0.2)" strokeWidth={1} vectorEffect="non-scaling-stroke" />
    ))}
  </svg>
);

/**
 * The most used words set across a stretch of water, bigger the more they are said, each with its count
 * the way a chart prints a depth. Tap one to look it up.
 */
export const WordWater: React.FC<{ words: { word: string; count: number }[]; onPick?: (w: string) => void }> = ({ words, onPick }) => {
  const max = words[0]?.count || 1;
  const min = words[words.length - 1]?.count ?? 0;
  const size = (c: number) => 1.15 + Math.pow((c - min) / Math.max(1, max - min), 0.75) * 2.5;
  return (
    <div className="relative">
      <Basin />
      <ul className="relative flex flex-wrap items-baseline justify-center gap-x-6 gap-y-0 md:gap-x-10 md:gap-y-3 px-3 py-14 md:px-28 md:py-20">
      {words.map((w) => {
        const body = (
          <>
            {w.word}
            <span className="ml-1 not-italic font-sans text-xs text-ink/75">{w.count.toLocaleString()}</span>
          </>
        );
        return (
          <li key={w.word} className="water leading-[1.15]" style={{ fontSize: `clamp(1.1rem, ${size(w.count) * 0.72}rem + 0.9vw, ${size(w.count)}rem)` }}>
            {onPick ? (
              <button onClick={() => onPick(w.word)} aria-label={`Look up “${w.word}”, said ${plural(w.count, 'time')}`} className="min-h-[2.75rem] md:min-h-0 px-1.5 -mx-1.5 hover:text-accent transition-colors duration-200">
                {body}
              </button>
            ) : (
              body
            )}
          </li>
        );
      })}
      </ul>
    </div>
  );
};
