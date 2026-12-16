import React, { useEffect, useMemo, useState } from 'react';

const FALLBACK = ['💬', '✨', '💚', '📈', '🎉'];

/** Small seeded random so a burst looks the same between renders. */
function rng(seed: number) {
  let t = seed;
  return () => {
    t = (t + 0x6d2b79f5) | 0;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r;
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * A one-off celebration when results arrive: the chat's own favourite emoji rise from the bottom of the
 * screen and fall away. Decorative, inert, and hidden under reduced motion.
 */
export const EmojiBurst: React.FC<{ emojis: string[]; seed: number }> = ({ emojis, seed }) => {
  const [done, setDone] = useState(false);
  useEffect(() => {
    setDone(false);
    const id = window.setTimeout(() => setDone(true), 2600);
    return () => window.clearTimeout(id);
  }, [seed]);

  const particles = useMemo(() => {
    const pool = emojis.length ? emojis.slice(0, 8) : FALLBACK;
    const rand = rng(seed + 1);
    return Array.from({ length: 26 }, (_, i) => ({
      e: pool[i % pool.length],
      x: `${8 + rand() * 84}%`,
      dx: `${(rand() - 0.5) * 220}px`,
      dy: `${-(window.innerHeight * (0.35 + rand() * 0.45))}px`,
      r: `${(rand() - 0.5) * 140}deg`,
      s: (0.8 + rand() * 0.9).toFixed(2),
      size: `${1.4 + rand() * 1.4}rem`,
      t: `${1500 + rand() * 700}ms`,
      d: `${rand() * 260}ms`,
    }));
  }, [emojis, seed]);

  if (done) return null;
  return (
    <div aria-hidden="true" className="burst-layer pointer-events-none fixed inset-0 z-40 overflow-hidden">
      {particles.map((p, i) => (
        <span
          key={i}
          className="burst-particle"
          style={
            {
              '--x': p.x,
              '--dx': p.dx,
              '--dy': p.dy,
              '--r': p.r,
              '--s': p.s,
              '--size': p.size,
              '--t': p.t,
              '--d': p.d,
            } as React.CSSProperties
          }
        >
          {p.e}
        </span>
      ))}
    </div>
  );
};
