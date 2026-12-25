import { ReplyBucket } from '../types';

/** 0.4 -> "under a minute", 75 -> "1 h 15 min", 3000 -> "2.1 days" */
export function formatDuration(minutes: number): string {
  if (minutes < 1) return 'under a minute';
  const whole = Math.round(minutes);
  if (whole < 60) return `${whole} min`;
  if (whole < 1440) {
    const m = whole % 60;
    return m ? `${Math.floor(whole / 60)} h ${m} min` : `${whole / 60} h`;
  }
  return `${(minutes / 1440).toFixed(1)} days`;
}

/** A usual reply time. Two people's are often close, so short ones keep a decimal: 5.12 -> "5.1 min". */
export const formatReply = (minutes: number) =>
  minutes >= 1 && minutes < 9.95 ? `${Math.round(minutes * 10) / 10} min` : formatDuration(minutes);

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** "2023-01-07" -> "7 Jan 2023", as the engine writes its dates. Falls back to the input if it isn't an ISO date. */
export function formatDate(iso: string, withYear = true): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!m) return iso;
  const [, y, mo, d] = m;
  return `${Number(d)} ${MONTHS[Number(mo) - 1]}${withYear ? ` ${y}` : ''}`;
}

/** Two dates as a range, or the one date when they are the same. */
export const formatDates = (start: string, end: string) => (start === end ? formatDate(start) : `${formatDate(start)} to ${formatDate(end)}`);

/** 1 -> "1 message", 1200 -> "1,200 messages". */
export const plural = (n: number, one: string, many = `${one}s`) => `${n.toLocaleString()} ${n === 1 ? one : many}`;

/** A share, the same everywhere it is written: 51.52 -> "51.5%", 40 -> "40%". */
export const pct = (n: number) => `${n.toLocaleString(undefined, { maximumFractionDigits: 1 })}%`;

/** A silence measured in days: 19.58 -> "19.6 days", 0.7 -> "17 hours", 0.02 -> "29 min". */
export function formatGap(days: number): string {
  if (days >= 2) return `${days.toLocaleString(undefined, { maximumFractionDigits: 1 })} days`;
  const min = Math.max(1, Math.round(days * 1440));
  return min < 60 ? `${min} min` : plural(Math.round(min / 60), 'hour');
}

/** 700 -> "1 year 11 months", 45 -> "6 weeks", 5 -> "5 days" */
export function formatSpan(days: number): string {
  if (days < 14) return `${days} ${days === 1 ? 'day' : 'days'}`;
  if (days < 60) return `${Math.round(days / 7)} weeks`;
  const months = Math.round(days / 30.44);
  if (months < 12) return `${months} months`;
  const years = Math.floor(months / 12);
  const rest = months % 12;
  const y = `${years} ${years === 1 ? 'year' : 'years'}`;
  return rest ? `${y} ${rest} ${rest === 1 ? 'month' : 'months'}` : y;
}

/** 0 -> "12 am", 22 -> "10 pm" */
export const hourLabel = (h: number) => `${h % 12 || 12} ${h % 24 < 12 ? 'am' : 'pm'}`;

/** "1–5 min" -> "1 to 5 min" */
export const band = (text: string) => text.replace('–', ' to ');

/**
 * The share of replies known to come within a minute, those with the same timestamp among them. Null when the
 * file's times have no seconds, because then one that took under a minute can look like it took a whole one.
 */
export const withinMinute = (bands: ReplyBucket[]) => {
  const [same, quick] = ['Same timestamp', 'Under a minute'].map((l) => bands.find((b) => b.label === l)?.count ?? 0);
  return quick ? ((same + quick) / bands.reduce((n, b) => n + b.count, 0)) * 100 : null;
};

/** "17:43" -> "5:43 pm" */
export const clock = (time: string) => {
  const [h, m] = time.split(':');
  return `${+h % 12 || 12}:${m} ${+h < 12 ? 'am' : 'pm'}`;
};

/** The hour of the day with the most messages, its share of all of them, and whether it says anything: no tie, and enough messages. */
export function busiestHour(hourly: { count: number }[]) {
  const counts = hourly.map((h) => h.count);
  const count = Math.max(...counts, 0);
  const total = counts.reduce((a, b) => a + b, 0);
  const clear = total >= 10 && counts.filter((c) => c === count).length === 1;
  return { hour: Math.max(0, counts.indexOf(count)), count, share: total ? (count / total) * 100 : 0, clear };
}

/** Place in a list sorted from the most down. Equal values share a place. */
export function rankOf<T>(rows: T[], i: number, value: (row: T) => number) {
  while (i > 0 && value(rows[i - 1]) === value(rows[i])) i--;
  return i + 1;
}

/** What an object holds under a name. People can be called anything, "constructor" included, which every object seems to have. */
export const own = <T,>(o: Record<string, T>, name: string): T | undefined => (Object.prototype.hasOwnProperty.call(o, name) ? o[name] : undefined);

/** "19 Jul", "19 Jul and 17 Nov", "19 Jul, 17 Nov and 19 Nov". */
export const listOf = (items: string[]) => (items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`);
