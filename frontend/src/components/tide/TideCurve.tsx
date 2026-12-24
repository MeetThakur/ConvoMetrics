import React, { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { DAY_ROOM, dayLines, longDate, monthName, niceStep, resampleTide, seriesOf, shortDate, TideDay, tideScale, waterPath } from '../../lib/tide';
import { plural } from '../../lib/format';
import { reducedMotion } from '../../lib/motion';
import { DayTable } from './DataTable';

export type { TideDay } from '../../lib/tide';

interface TideCurveProps {
  /** Messages per day. Days with no messages may be missing; they count as zero. */
  days: TideDay[];
  /** Drawing height in px, or 'fill' to take the height of the parent. */
  height?: number | 'fill';
  /** Lets the reader drag across the water (or use arrow keys) to read any day. */
  scrub?: boolean;
  /** Rise on mount, a slow swell, and ripples under the pointer. Off under reduced motion. */
  alive?: boolean;
  /** Low water and a restless swell, while a chat is being read. */
  waiting?: boolean;
  /** Names high water (the busiest day) and low water (the longest run of days with no messages). */
  marks?: boolean;
  /** Lights the busiest day without the written labels. */
  flare?: boolean;
  /** Faint level lines, so heights can be read. */
  levels?: boolean;
  /** The time scale along the foot, like a chart's border. */
  scale?: boolean;
  /** Left and right inset for text on a full-bleed drawing, so labels sit on the page's edges. */
  inset?: number;
  /** What the chart shows, for screen readers. */
  label: string;
  className?: string;
}

/** Depth bands: each a fraction of the water column, pale at the surface, deeper toward the datum. */
const BANDS = [
  { f: 1, fill: 'rgb(var(--d1))' },
  { f: 0.8, fill: 'rgb(var(--d2))' },
  { f: 0.6, fill: 'rgb(var(--d3))' },
  { f: 0.4, fill: 'rgb(var(--d4))' },
  { f: 0.2, fill: 'rgb(var(--d5))' },
];

const DAY = 86_400_000;
const ROW = 46; // height of one written mark
/** Room for a line of small label text. */
const roomFor = (text: string) => Math.max(92, Math.round(text.length * 6.7));
/** The mark for a line cut short: a slanted gap across it. */
const brokenAt = (x: number, y: number, half: number) => `M${x - half} ${y}l${half * 2} ${-half * 0.85}v${half}l${-half * 2} ${half * 0.85}z`;
const easeOut = (t: number) => 1 - Math.pow(1 - t, 4);

function useSize<T extends HTMLElement>(): [React.RefObject<T>, { w: number; h: number }] {
  const ref = useRef<T>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const read = () => setSize({ w: Math.round(el.clientWidth), h: Math.round(el.clientHeight) });
    read();
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, size];
}

/**
 * A chat as a tide. The water is the average number of messages a day. Pointing at a day reads its real count,
 * and over a few weeks, where every day has room, each one also stands in the water as a line.
 */
export const TideCurve: React.FC<TideCurveProps> = ({
  days,
  height = 300,
  scrub = false,
  alive = false,
  waiting = false,
  marks = true,
  flare = false,
  levels = false,
  scale = true,
  inset = 0,
  label,
  className = '',
}) => {
  const [boxRef, { w: width, h: boxH }] = useSize<HTMLDivElement>();
  const H = height === 'fill' ? boxH : height;
  const series = useMemo(() => seriesOf(days), [days]);
  const [cursor, setCursor] = useState<number | null>(null);

  const drawn = useMemo(() => {
    if (!series || width < 10) return null;
    const points = resampleTide(series, width);
    const measure = tideScale(series, points);
    const lines = dayLines(series, width, DAY_ROOM);
    const xOf = (i: number) => (series.n === 1 ? width / 2 : (i / (series.n - 1)) * width);

    // The two written marks, shorter on a phone so both stay on one row.
    const tight = width < 560;
    const peak = series.raw[series.peak];
    const date = shortDate(series.start + series.peak * DAY);
    const said = tight ? peak.toLocaleString() : plural(peak, 'message');
    const high = { text: series.peaks > 1 ? `${said} on each of ${series.peaks} days` : tight ? `${said} on ${date}` : `${said}, ${date}`, x: 0, w: 0 };
    const peakX = xOf(series.peak);
    high.w = roomFor(high.text);
    const edge = Math.min(inset, 12);
    const flip = peakX > width - edge - high.w;
    high.x = flip ? Math.min(width - edge, peakX + 8) - high.w : Math.max(edge, peakX - 8);

    // Low water's label hangs from its guide, on whichever side is free. If neither is, it takes a second row.
    let low: { x0: number; x1: number; mid: number; text: string; left: number; w: number; row: number; flip: boolean } | null = null;
    if (series.lwLen >= 2) {
      const x0 = xOf(series.lwStart);
      const x1 = xOf(series.lwStart + series.lwLen - 1);
      const mid = (x0 + x1) / 2;
      const text = `${series.lwLen} ${tight ? 'quiet days' : 'days without a message'}`;
      const w = roomFor(text);
      const sides = [
        { left: mid - 1, flip: false },
        { left: mid + 1 - w, flip: true },
      ].filter((p) => p.left >= edge && p.left + w <= width - edge);
      const clear = sides.find((p) => p.left > high.x + high.w + 6 || p.left + w < high.x - 6);
      const side = clear ?? sides[0] ?? { left: Math.max(edge, Math.min(width - edge - w, mid - w / 2)), flip: false };
      low = { x0, x1, mid, text, w, row: clear ? 0 : 1, ...side };
    }
    return { points, measure, lines, xOf, peakX, flip, high, low };
  }, [series, width, inset]);

  const base = H - (scale ? 30 : 1);
  // On a short screen the water matters more than its labels: low water's goes first, then high water's.
  const rows = !marks ? 0 : [1 + (drawn?.low?.row ?? 0), 1].find((n) => base - 28 - n * ROW >= 60) ?? 0;
  const top = rows ? 28 + rows * ROW : flare ? 34 : 8;
  const depth = Math.max(1, base - top);

  const surfaceRef = useRef<SVGPathElement>(null);
  const bandRefs = useRef<(SVGPathElement | null)[]>([]);
  const contourRefs = useRef<(SVGPathElement | null)[]>([]);
  const rippleX = useRef<number | null>(null);
  const live = useRef({ waiting });
  live.current.waiting = waiting;

  // The water is painted straight to the paths, so the swell never re-renders React.
  useLayoutEffect(() => {
    if (!drawn || depth < 10) return;
    const { points, measure } = drawn;
    const paint = (level: number, swell: number, t: number, ripple: number) => {
      const ys = points.map((p) => {
        const share = measure.share(p.v);
        let y = share * depth * level;
        if (swell) y += swell * (0.35 + share) * (Math.sin(p.x / 62 + t * 0.9) + 0.6 * Math.sin(p.x / 23 - t * 1.5));
        if (ripple > 0.01 && rippleX.current !== null) {
          const d = Math.abs(p.x - rippleX.current);
          y += ripple * 8 * Math.exp(-d / 90) * Math.cos(d / 13 - t * 5);
        }
        return Math.max(0, y);
      });
      BANDS.forEach((b, i) => {
        const line = waterPath(points, ys, base, b.f);
        bandRefs.current[i]?.setAttribute('d', `${line} L${width} ${base} L0 ${base} Z`);
        if (i === 0) surfaceRef.current?.setAttribute('d', line);
        else contourRefs.current[i]?.setAttribute('d', line);
      });
    };

    if (!alive || reducedMotion()) {
      paint(1, 0, 0, 0);
      return;
    }

    let raf = 0;
    let last = 0;
    let start = 0;
    let level = 0;
    let swell = 0;
    let ripple = 0;
    let visible = true;
    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
    if (boxRef.current) io.observe(boxRef.current);
    paint(0, 0, 0, 0);

    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      if (!start) start = now;
      if (!visible || document.hidden || now - last < 24) return;
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      const low = live.current.waiting;
      level += ((low ? 0.3 : 1) - level) * (low ? 0.05 : 0.1);
      if (!low) level = Math.max(level, easeOut(Math.min(1, (now - start) / 1400)));
      swell += ((low ? 6 : 2.2) - swell) * 0.05;
      ripple += ((rippleX.current === null ? 0 : 1) - ripple) * Math.min(1, dt * 5);
      paint(level, swell, now / 1000, ripple);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
    };
  }, [drawn, depth, base, width, alive, boxRef]);

  if (!series) return null;

  const ready = !!drawn && depth > 10;
  const share = (v: number) => drawn?.measure.share(v) ?? 0;
  const yOf = (v: number) => base - share(v) * depth;
  /** Still water at x, in messages a day. */
  const waterAt = (x: number) => {
    const p = drawn?.points ?? [];
    if (!p.length) return 0;
    const pos = (x / width) * (p.length - 1);
    const a = Math.max(0, Math.min(p.length - 1, Math.floor(pos)));
    const b = Math.min(p.length - 1, a + 1);
    return p[a].v + (p[b].v - p[a].v) * (pos - a);
  };

  // Level lines at round numbers of messages a day.
  const full = drawn?.measure.full ?? 1;
  const step = niceStep(full / 3);
  const poles = drawn ? [...(marks || flare ? [drawn.peakX] : []), ...(marks && drawn.low ? [drawn.low.mid] : [])] : [];
  const levelSide = poles.some((x) => x < 195) && !poles.some((x) => x > width - 195) ? 'right' : 'left';
  const grid = levels && ready ? [1, 2, 3, 4].map((k) => k * step).filter((v) => v < full * 0.93) : [];

  const peakCount = series.raw[series.peak];
  const low = rows && drawn?.low && drawn.low.row < rows ? drawn.low : null;

  // The border scale: alternating blocks of days, months or years, whichever is legible.
  const blocks: { x0: number; x1: number; text: string; strong: boolean }[] = [];
  if (scale && ready) {
    const endT = series.start + series.n * DAY;
    const unit = series.n <= 45 ? 'day' : width / (series.n / 30.44) >= 6 ? 'month' : 'year';
    const push = (a: number, b: number, text: string, strong: boolean) => {
      const x0 = Math.max(0, ((a - series.start) / DAY / series.n) * width);
      const x1 = Math.min(width, ((b - series.start) / DAY / series.n) * width);
      if (x1 > x0) blocks.push({ x0, x1, text, strong });
    };
    const s = new Date(series.start);
    if (unit === 'day') {
      for (let t = series.start; t < endT; t += DAY) {
        const d = new Date(t);
        push(t, t + DAY, `${d.getUTCDate()} ${monthName(d.getUTCMonth())}`, d.getUTCDate() === 1);
      }
    } else if (unit === 'month') {
      for (let y = s.getUTCFullYear(), m = s.getUTCMonth(); Date.UTC(y, m, 1) < endT; m === 11 ? ((m = 0), y++) : m++) {
        const strong = m === 0 || blocks.length === 0;
        push(Date.UTC(y, m, 1), Date.UTC(y, m + 1, 1), strong ? String(y) : monthName(m), strong);
      }
    } else {
      for (let y = s.getUTCFullYear(); Date.UTC(y, 0, 1) < endT; y++) push(Date.UTC(y, 0, 1), Date.UTC(y + 1, 0, 1), String(y), true);
    }
  }
  // Labels only where there is room; years win over months.
  const labelled: typeof blocks = [];
  const taken: [number, number][] = [];
  for (const strong of [true, false]) {
    for (const b of blocks) {
      if (b.strong !== strong) continue;
      // On a full-bleed drawing the first label steps in from the screen's edge.
      const x = Math.max(b.x0, inset ? 12 : 0);
      const span: [number, number] = [x - 8, x + (b.text.length > 4 ? 44 : 34)];
      if (span[1] > width - (inset ? 4 : 0) || x > b.x1 + 8) continue;
      if (taken.some(([a, z]) => span[0] < z && span[1] > a)) continue;
      taken.push(span);
      labelled.push(b);
    }
  }

  const cur = cursor === null || !drawn ? null : { t: series.start + cursor * DAY, x: drawn.xOf(cursor), n: series.raw[cursor] };
  const readW = 182;

  const read = (e: React.PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    rippleX.current = e.clientX - r.left;
    setCursor(Math.max(0, Math.min(series.n - 1, Math.round(((e.clientX - r.left) / r.width) * (series.n - 1)))));
  };
  const clear = () => {
    rippleX.current = null;
    setCursor(null);
  };
  // A finger that lifts leaves its reading up; tapping elsewhere puts it away.
  const leave = (e: React.PointerEvent) => {
    if (e.pointerType === 'mouse') clear();
    else rippleX.current = null;
  };
  const move = (i: number) => {
    const next = Math.max(0, Math.min(series.n - 1, i));
    rippleX.current = drawn?.xOf(next) ?? null;
    setCursor(next);
  };
  const onKey = (e: React.KeyboardEvent) => {
    const by = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 30, PageDown: -30 }[e.key];
    if (by !== undefined) {
      e.preventDefault();
      move((cursor ?? series.peak) + by);
    } else if (e.key === 'Home' || e.key === 'End') {
      e.preventDefault();
      move(e.key === 'Home' ? 0 : series.n - 1);
    } else if (e.key === 'Escape' && cursor !== null) {
      e.stopPropagation();
      clear();
    }
  };
  const said = (i: number) => `${longDate(series.start + i * DAY)}, ${series.raw[i] ? plural(series.raw[i], 'message') : 'no messages'}`;

  return (
    <div ref={boxRef} className={`relative select-none ${className}`} style={{ height: height === 'fill' ? '100%' : height }}>
      {ready && drawn && (
        <svg width={width} height={H} viewBox={`0 0 ${width} ${H}`} role="img" aria-label={label} className="block overflow-visible">
          {grid.map((v) => (
            <line
              key={v}
              x1={0}
              x2={width}
              y1={Math.round(yOf(v)) + 0.5}
              y2={Math.round(yOf(v)) + 0.5}
              stroke="rgb(var(--ink) / 0.4)"
              strokeDasharray="1 7"
              strokeLinecap="round"
            />
          ))}

          {/* Each day at its real count, standing in the averaged water like piles in the sea. */}
          {drawn.lines.length > 0 && (
            <g className={`transition-opacity duration-500 ${waiting ? 'opacity-0' : ''}`}>
              <path
                d={drawn.lines.map((l) => `M${l.x.toFixed(1)} ${base}V${yOf(l.v).toFixed(1)}`).join('')}
                stroke="rgb(var(--ink) / 0.34)"
                strokeWidth={Math.min(5, Math.max(1.25, (width / series.n) * 0.2))}
                fill="none"
              />
              {drawn.lines
                .filter((l) => drawn.measure.broken(l.v) && !((marks || flare) && l.x === drawn.peakX))
                .map((l) => (
                  <path key={l.x} d={brokenAt(Math.max(6, Math.min(width - 6, l.x)), top + 18, 4.5)} fill="rgb(var(--paper))" stroke="rgb(var(--ink) / 0.6)" />
                ))}
            </g>
          )}

          {BANDS.map((b, i) => (
            <path key={b.f} ref={(el) => (bandRefs.current[i] = el)} fill={b.fill} />
          ))}
          {BANDS.map((b, i) =>
            i === 0 ? null : <path key={`c${b.f}`} ref={(el) => (contourRefs.current[i] = el)} fill="none" stroke="rgb(var(--ink) / 0.16)" />,
          )}
          <path ref={surfaceRef} fill="none" stroke="rgb(var(--ink))" strokeWidth={1.75} strokeLinejoin="round" />

          {/* Chart datum: the zero line, then the border scale. */}
          <line x1={0} x2={width} y1={base + 0.5} y2={base + 0.5} stroke="rgb(var(--ink))" />
          {blocks.map((b, i) => (
            <rect
              key={i}
              x={b.x0}
              y={base + 3.5}
              width={b.x1 - b.x0}
              height={5}
              fill={i % 2 ? 'rgb(var(--sheet))' : 'rgb(var(--ink))'}
              stroke="rgb(var(--ink))"
              strokeWidth={0.75}
            />
          ))}
          {labelled.map((b) => (
            <text
              key={`t${b.x0}`}
              x={Math.max(b.x0 + 1, inset ? 12 : 0)}
              y={base + 24}
              fontSize={12}
              fill={b.strong ? 'rgb(var(--ink))' : 'rgb(var(--muted))'}
              fontWeight={b.strong ? 600 : 400}
            >
              {b.text}
            </text>
          ))}

          {(marks || flare) && !waiting && !cur && (
            <g>
              <line x1={drawn.peakX} x2={drawn.peakX} y1={yOf(peakCount)} y2={yOf(Math.min(peakCount, waterAt(drawn.peakX)))} stroke="rgb(var(--ink))" strokeWidth={2} />
              {/* A day beyond the scale has its line broken, as charts do. */}
              {drawn.measure.broken(peakCount) && (
                <path
                  d={brokenAt(drawn.peakX, yOf(peakCount) + 26, 6)}
                  fill="rgb(var(--paper))"
                  stroke="rgb(var(--ink))"
                  strokeWidth={1.25}
                />
              )}
              {/* A chart light: the magenta flare printed beside every lighthouse. */}
              <path
                d="M2 -3 C 5 -13 14 -21 25 -23 C 23 -12 14 -4 2 -3 Z"
                fill="rgb(var(--accent))"
                transform={`translate(${drawn.peakX} ${yOf(peakCount)})${drawn.flip ? ' scale(-1 1)' : ''}`}
              />
              <circle cx={drawn.peakX} cy={yOf(peakCount)} r={3.5} fill="rgb(var(--sheet))" stroke="rgb(var(--ink))" strokeWidth={1.75} />
              {low && (
                <>
                  <path
                    d={`M${low.mid} ${low.row * ROW + 42} V${base - 10}`}
                    fill="none"
                    stroke="rgb(var(--accent))"
                    strokeWidth={1.5}
                  />
                  <path d={`M${low.x0} ${base - 11} V${base - 4} H${low.x1} V${base - 11}`} fill="none" stroke="rgb(var(--accent))" strokeWidth={2} />
                </>
              )}
            </g>
          )}

          {cur && (
            <g>
              <line x1={cur.x} x2={cur.x} y1={yOf(cur.n)} y2={base} stroke="rgb(var(--accent))" strokeWidth={2} />
              {drawn.measure.broken(cur.n) && <path d={brokenAt(cur.x, yOf(cur.n) + 24, 6)} fill="rgb(var(--paper))" stroke="rgb(var(--accent))" strokeWidth={1.25} />}
              <circle cx={cur.x} cy={yOf(cur.n)} r={5} fill="rgb(var(--accent))" stroke="rgb(var(--sheet))" strokeWidth={2} />
            </g>
          )}
        </svg>
      )}

      {/* The levels are written on the left, or on the right where a mark stands in their way. */}
      {grid.map((v, i) => (
        <span
          key={v}
          aria-hidden="true"
          className="tide-label absolute text-xs leading-none pointer-events-none"
          style={{ [levelSide]: 12, top: yOf(v) - 15 }}
        >
          {v.toLocaleString()}
          {i === grid.length - 1 ? ' messages a day, on average' : ''}
        </span>
      ))}

      {/* High and low water, set as chart text: italic for water, upright for the reading. */}
      {rows > 0 && ready && drawn && !waiting && !cur && (
        <div aria-hidden="true" className="pointer-events-none">
          <div className={`absolute top-0 leading-tight whitespace-nowrap ${drawn.flip ? 'text-right' : ''}`} style={{ left: drawn.high.x, width: drawn.high.w }}>
            <span className="water block text-[1.1875rem]">High water</span>
            <span className="tide-label inline-block text-[0.8125rem]">{drawn.high.text}</span>
          </div>
          {low && (
            <div className={`absolute leading-tight whitespace-nowrap ${low.flip ? 'text-right' : ''}`} style={{ top: low.row * ROW, left: low.left, width: low.w }}>
              <span className="water block text-[1.1875rem]">Low water</span>
              <span className="tide-label inline-block text-[0.8125rem]">{low.text}</span>
            </div>
          )}
        </div>
      )}

      {cur && (
        <div
          aria-hidden="true"
          className="absolute z-10 pointer-events-none rounded-md bg-ink text-paper px-3 py-2 shadow-[0_10px_24px_-12px_rgb(0_0_0/0.55)]"
          style={{ width: readW, left: Math.max(4, Math.min(width - readW - 4, cur.x - readW / 2)), top: Math.max(0, yOf(cur.n) - 76) }}
        >
          <div className="text-xs opacity-75">{longDate(cur.t)}</div>
          <div className="water text-xl leading-tight">{cur.n ? plural(cur.n, 'message') : 'No messages'}</div>
        </div>
      )}

      {scrub && ready && (
        <div
          role="slider"
          tabIndex={0}
          aria-label={`Read a day. ${label}`}
          aria-valuemin={0}
          aria-valuemax={series.n - 1}
          aria-valuenow={cursor ?? series.peak}
          aria-valuetext={said(cursor ?? series.peak)}
          onKeyDown={onKey}
          onBlur={clear}
          onPointerMove={read}
          onPointerDown={read}
          onPointerLeave={leave}
          onPointerCancel={leave}
          className="absolute inset-x-0 cursor-crosshair touch-pan-y rounded-md"
          style={{ top: Math.max(0, top - 26), bottom: scale ? 28 : 0 }}
        />
      )}
      {scrub && <DayTable caption={label} series={series} />}
    </div>
  );
};
