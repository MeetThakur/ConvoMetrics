import React from 'react';

/** A thumbnail chart beside a fact. The words next to it say what it shows, so it is hidden from screen readers. */
export const Spark: React.FC<{ values: number[]; lit?: (i: number) => boolean; color?: string; /** A run of empty days to underline. */ gap?: [number, number] }> = ({ values, lit, color = 'rgb(var(--ink))', gap }) => {
  const max = Math.max(...values, 1);
  const step = 150 / Math.max(values.length, 1);
  const w = step * (step > 6 ? 0.74 : 0.8);
  return (
    <svg viewBox="0 0 150 42" className="block w-full" aria-hidden="true">
      {values.map((v, i) => {
        const h = v ? Math.max(1.5, (v / max) * 40) : 0;
        return <rect key={i} x={i * step} y={42 - h} width={w} height={h} rx={Math.min(1.5, w / 3)} fill={lit?.(i) ? color : 'rgb(var(--h2))'} />;
      })}
      {gap && <rect x={gap[0] * step} y={38} width={(gap[1] - gap[0]) * step} height={4} rx={2} fill={color} />}
    </svg>
  );
};
