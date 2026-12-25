import React, { useEffect, useState } from 'react';

/** How wide each digit is, in ems, at the weight of `.figure`. Measured once, when the font is there. */
let widths: number[] | null = null;
async function measure() {
  const face = '620 100px "Onest Variable", system-ui, sans-serif';
  await document.fonts.load(face, '0123456789').catch(() => {});
  const ctx = document.createElement('canvas').getContext('2d');
  if (!ctx) return;
  ctx.font = face;
  widths = Array.from({ length: 10 }, (_, d) => ctx.measureText(String(d)).width / 100);
}
const TRACKING = 0.045; // the same as .figure

/** A large figure whose digits roll to their new places when it changes. `quick` is for one that keeps changing. */
export const Roll: React.FC<{ value: number; quick?: boolean }> = ({ value, quick }) => {
  const [ready, setReady] = useState(!!widths);
  useEffect(() => {
    if (!widths) measure().then(() => setReady(!!widths));
  }, []);
  const text = value.toLocaleString();
  if (!ready || !widths) return <>{text}</>;
  const chars = [...text];
  return (
    <>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true" className={`whitespace-nowrap select-none ${quick ? 'is-quick' : ''}`}>
        {chars.map((c, i) => {
          const place = chars.length - i; // counted from the right, so the units stay the units
          if (!/[0-9]/.test(c)) return <span key={`mark-${place}`}>{c}</span>;
          return (
            <span key={place} className="roll" style={{ width: `${widths![+c] - TRACKING}em` }}>
              <span className="invisible">0</span>
              <span className="roll-window">
                <span className="roll-strip" style={{ transform: `translateY(${-c * 10}%)` }}>
                  {Array.from({ length: 10 }, (_, d) => (
                    <span key={d}>{d}</span>
                  ))}
                </span>
              </span>
            </span>
          );
        })}
      </span>
    </>
  );
};
