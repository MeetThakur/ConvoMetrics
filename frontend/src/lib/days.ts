/* Dates and daily counts. Days are UTC midnights, so no time zone can shift one. */

export interface Day {
  date: string;
  count: number;
}

export interface DaySeries {
  /** UTC midnight of the first day. */
  start: number;
  /** Days covered, first to last inclusive. */
  n: number;
  /** Messages on each day, zero where there were none. */
  raw: number[];
  /** How many days reached the record. */
  peaks: number;
}

export const DAY = 86_400_000;
export const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
export const DAY_NAMES = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export const toUtc = (iso: string) => Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10));
export const isoOf = (t: number) => new Date(t).toISOString().slice(0, 10);
/** The engine writes its dates as "16 Nov 2024". */
export const parseDay = (text: string) => {
  const [d, m, y] = text.split(' ');
  return Date.UTC(+y, MONTHS.indexOf(m), +d);
};
export const shortDate = (t: number) => {
  const d = new Date(t);
  return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
};
export const longDate = (t: number) => `${WEEKDAYS[new Date(t).getUTCDay()]} ${shortDate(t)}`;

export function seriesOf(days: Day[]): DaySeries | null {
  if (!days.length) return null;
  const start = toUtc(days[0].date);
  const n = Math.round((toUtc(days[days.length - 1].date) - start) / DAY) + 1;
  const raw = new Array<number>(n).fill(0);
  for (const d of days) raw[Math.round((toUtc(d.date) - start) / DAY)] = d.count;
  const top = Math.max(...raw);
  return { start, n, raw, peaks: raw.filter((v) => v === top).length };
}

/** The days between two moments, with zeroes filled in, kept inside the chat. */
export function sliceDays(s: DaySeries, from: number, to: number): Day[] {
  const a = Math.max(0, Math.round((from - s.start) / DAY));
  const b = Math.min(s.n - 1, Number.isFinite(to) ? Math.round((to - s.start) / DAY) : s.n - 1);
  return s.raw.slice(a, b + 1).map((count, i) => ({ date: isoOf(s.start + (a + i) * DAY), count }));
}

/** Every day from first to last, the quiet ones too. The engine lists only days with messages. */
export function everyDay(days: Day[]): Day[] {
  const s = seriesOf(days);
  return s ? sliceDays(s, s.start, Infinity) : [];
}

/** The empty days inside the longest silence: where they start in the series, and how many there are. */
export function emptyDays(s: DaySeries, silence: { began: string; ended: string }) {
  if (!silence.began) return { start: 0, n: 0 };
  const [from, to] = [silence.began, silence.ended].map((d) => Math.round((parseDay(d) - s.start) / DAY));
  return { start: from + 1, n: Math.max(0, to - from - 1) };
}

/** A round step that gives about `parts` gridlines up to `max`. */
export function niceStep(max: number, parts = 4): number {
  const raw = Math.max(max, 1) / parts;
  const base = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].find((m) => m * base >= raw * 0.85)! * base;
  return Math.max(1, Math.round(step));
}
