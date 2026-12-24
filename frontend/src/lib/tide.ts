/*
 * The arithmetic behind the tide drawings. Shared by the on-screen curve and the cards drawn on canvas,
 * so a saved picture always matches what was on screen.
 */

export interface TideDay {
  date: string;
  count: number;
}

export interface TideSeries {
  /** UTC midnight of the first day. */
  start: number;
  /** Days covered, first to last inclusive. */
  n: number;
  /** Messages on each day, zero where there were none. */
  raw: number[];
  /** How many days reached the record. */
  peaks: number;
  /** Index of the busiest day. */
  peak: number;
  /** The longest run of days with no messages. */
  lwStart: number;
  lwLen: number;
}

const DAY = 86_400_000;
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export const monthName = (m: number) => MONTHS[m];
export const toUtc = (iso: string) => Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10));
export const shortDate = (t: number) => {
  const d = new Date(t);
  return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
};
export const longDate = (t: number) => `${WEEKDAYS[new Date(t).getUTCDay()]} ${shortDate(t)}`;

export function seriesOf(days: TideDay[]): TideSeries | null {
  if (!days.length) return null;
  const start = toUtc(days[0].date);
  const n = Math.round((toUtc(days[days.length - 1].date) - start) / DAY) + 1;
  const raw = new Array<number>(n).fill(0);
  for (const d of days) raw[Math.round((toUtc(d.date) - start) / DAY)] = d.count;

  let peak = 0;
  for (let i = 1; i < n; i++) if (raw[i] > raw[peak]) peak = i;

  let lwStart = -1;
  let lwLen = 0;
  for (let i = 0; i < n; ) {
    let j = i;
    while (j < n && raw[j] === 0) j++;
    if (j - i > lwLen) {
      lwLen = j - i;
      lwStart = i;
    }
    i = j + 1;
  }
  return { start, n, raw, peak, peaks: raw.filter((v) => v === raw[peak]).length, lwStart, lwLen };
}

export interface TidePoint {
  x: number;
  v: number;
}

/**
 * The water surface: messages a day, averaged with a bell-shaped window about as wide as the gap between
 * drawn points. Phones draw closer points, so a silence of a few weeks still shows as low water there.
 */
export function resampleTide(s: TideSeries, width: number, gap = width < 560 ? 7 : 15): TidePoint[] {
  // At least two days to a point, or a few weeks would look like broken glass.
  const most = s.n > 28 ? Math.ceil(s.n / 2) : s.n;
  const count = Math.max(2, Math.min(most, Math.round(width / gap)));
  const sigma = Math.max(0.6, (s.n / count) * 1.05);
  const reach = Math.ceil(sigma * 3);
  return Array.from({ length: count }, (_, k) => {
    const centre = (k / (count - 1)) * (s.n - 1);
    let sum = 0;
    let weight = 0;
    for (let i = Math.max(0, Math.floor(centre - reach)); i <= Math.min(s.n - 1, Math.ceil(centre + reach)); i++) {
      const g = Math.exp(-((i - centre) ** 2) / (2 * sigma * sigma));
      sum += s.raw[i] * g;
      weight += g;
    }
    return { x: (k / (count - 1)) * width, v: weight ? sum / weight : 0 };
  });
}

export const DAY_NAMES = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

/** Width a day needs on screen before its own line is drawn. */
export const DAY_ROOM = 4.5;

/**
 * How tall things are drawn. The water is the average. A few days run far beyond the rest and would flatten
 * everything else, so the scale stops short of them and their lines are drawn broken, as a chart does.
 */
export function tideScale(s: TideSeries, points: TidePoint[]) {
  const average = Math.max(...points.map((p) => p.v), 0.5);
  const top = Math.max(...s.raw, 1);
  const full = Math.max(1, Math.min(top, average * 1.7));
  return { full, share: (v: number) => Math.min(1, v / full), broken: (v: number) => v > full };
}

/** Every day at its real count, where each has at least `room` px to stand in. Otherwise none: some would mislead. */
export function dayLines(s: TideSeries, width: number, room: number): { x: number; v: number }[] {
  if (s.n < 2 || width / s.n < room) return [];
  return s.raw.map((v, i) => ({ x: (i / (s.n - 1)) * width, v })).filter((d) => d.v > 0);
}

/** A smooth line through points `ys` px above `base`, scaled by `f`. Flat tangents at peaks, so it never overshoots. */
export function waterPath(points: TidePoint[], ys: number[], base: number, f = 1): string {
  const n = points.length;
  const y = (i: number) => base - ys[i] * f;
  const slope = (i: number) => {
    if (i === 0 || i === n - 1) return 0;
    const a = y(i) - y(i - 1);
    const b = y(i + 1) - y(i);
    return a * b <= 0 ? 0 : (2 * a * b) / (a + b);
  };
  let d = `M${points[0].x.toFixed(1)} ${y(0).toFixed(1)}`;
  for (let i = 0; i < n - 1; i++) {
    const third = (points[i + 1].x - points[i].x) / 3;
    d += ` C${(points[i].x + third).toFixed(1)} ${(y(i) + slope(i) / 3).toFixed(1)} ${(points[i + 1].x - third).toFixed(1)} ${(
      y(i + 1) - slope(i + 1) / 3
    ).toFixed(1)} ${points[i + 1].x.toFixed(1)} ${y(i + 1).toFixed(1)}`;
  }
  return d;
}

/** 1, 2 or 5 times a power of ten, at or above `v`. */
export function niceStep(v: number): number {
  const p = 10 ** Math.floor(Math.log10(Math.max(v, 1)));
  return ([1, 2, 5, 10].find((k) => k * p >= v) ?? 10) * p;
}

export interface StreamShape {
  /** One closed shape per person, in order. */
  layers: string[];
  /** Where each name fits inside its own current, if anywhere. */
  names: ({ x: number; y: number; text: string } | null)[];
  x: (i: number) => number;
}

/** Everyone's messages per period as currents stacked round a centre line. `counts[i][k]` is person k in period i. */
export function streamShape(counts: number[][], labels: string[], width: number, height: number, type = 21): StreamShape {
  const n = counts.length;
  const totals = counts.map((c) => c.reduce((a, b) => a + b, 0));
  const unit = (height - 6) / Math.max(...totals, 1);
  const x = (i: number) => (n === 1 ? width / 2 : (i / (n - 1)) * width);
  const edges = [totals.map((t) => (t * unit) / 2)];
  labels.forEach((_, k) => edges.push(edges[k].map((e, i) => e - counts[i][k] * unit)));
  const there = (e: number[]) => waterPath(e.map((_, i) => ({ x: x(i), v: 0 })), e, height / 2);
  // The same edge walked right to left, so two edges close into one shape.
  const back = (e: number[]) =>
    waterPath(e.map((_, i) => ({ x: x(n - 1 - i), v: 0 })), [...e].reverse(), height / 2).replace(/^M/, 'L');
  // A name goes where its current stays widest over the whole length of the word, not just at one point.
  const edgeAt = (e: number[], px: number) => {
    const pos = Math.max(0, Math.min(n - 1, (px / width) * (n - 1)));
    const i = Math.min(n - 1, Math.floor(pos));
    return e[i] + (e[Math.min(n - 1, i + 1)] - e[i]) * (pos - i);
  };
  const place = (name: string, k: number) => {
    const half = name.length * type * 0.24 + type * 0.5;
    let best: { x: number; y: number; text: string } | null = null;
    let room = type * 1.15;
    for (let at = half; at <= width - half; at += Math.max(4, width / 160)) {
      let top = Infinity;
      let bottom = -Infinity;
      for (let d = -1; d <= 1; d += 0.25) {
        top = Math.min(top, edgeAt(edges[k], at + d * half));
        bottom = Math.max(bottom, edgeAt(edges[k + 1], at + d * half));
      }
      if (top - bottom > room) {
        room = top - bottom;
        best = { x: at, y: height / 2 - (top + bottom) / 2, text: name };
      }
    }
    return best;
  };
  // A long name that doesn't fit goes by its first word; the key beside the drawing has it in full.
  const names = labels.map((name, k) => {
    const first = name.split(/\s+/)[0];
    return place(name, k) ?? (first !== name && /\p{L}/u.test(first) ? place(first, k) : null);
  });
  return { layers: labels.map((_, k) => `${there(edges[k])} ${back(edges[k + 1])} Z`), names, x };
}

/** The days between two times, quiet ones included, kept inside the chat's own range. */
export function sliceDays(s: TideSeries, from: number, to: number): TideDay[] {
  const a = Math.max(0, Math.round((from - s.start) / DAY));
  const b = Math.min(s.n - 1, Math.round((to - s.start) / DAY));
  const out: TideDay[] = [];
  for (let i = a; i <= b; i++) out.push({ date: new Date(s.start + i * DAY).toISOString().slice(0, 10), count: s.raw[i] });
  return out;
}

/** "17 Mar 2024" (how the engine writes dates) to UTC midnight. */
export const parseDay = (text: string) => Date.parse(`${text} UTC`);
