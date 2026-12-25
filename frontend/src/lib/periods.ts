import { ChatAnalytics } from '../types';
import { own } from './format';
import { DAY, isoOf, MONTHS, shortDate, toUtc } from './days';

export interface Period {
  /** "Nov 2024", "Oct to Dec 2024" or "Week of 4 Nov 2024". */
  label: string;
  /** In a sentence: "in Nov 2024", "from Oct to Dec 2024", "in the week of 4 Nov 2024". */
  said: string;
  /** Under the chart: "Nov ’24". */
  tick: string;
  /** Dates it covers, kept inside the chat. */
  start: string;
  end: string;
  counts: number[];
  total: number;
}

/** Messages from each person by month or week, joined into longer stretches when there are more than `most`. */
export function periodsOf(data: ChatAnalytics, most: number): Period[] {
  const { share_over_time: share } = data.insights;
  const first = toUtc(data.overview.date_start);
  const last = toUtc(data.overview.date_end);
  const by = Math.max(1, Math.ceil(share.periods.length / Math.max(1, most)));
  const at = new Date(first);
  const monday = first - ((at.getUTCDay() + 6) % 7) * DAY;
  const monthly = share.granularity === 'month';
  const startOf = (i: number) => (monthly ? Date.UTC(at.getUTCFullYear(), at.getUTCMonth() + i, 1) : monday + i * 7 * DAY);
  const month = (t: number, year = true) => `${MONTHS[new Date(t).getUTCMonth()]}${year ? ` ${new Date(t).getUTCFullYear()}` : ''}`;

  const out: Period[] = [];
  for (let i = 0; i < share.periods.length; i += by) {
    const part = share.periods.slice(i, i + by);
    const from = startOf(i);
    const to = startOf(i + part.length) - DAY;
    const counts = share.people.map((n) => part.reduce((sum, p) => sum + (own(p.counts, n) ?? 0), 0));
    const sameYear = new Date(from).getUTCFullYear() === new Date(to).getUTCFullYear();
    const one = part.length === 1;
    const label = monthly ? (one ? month(from) : `${month(from, !sameYear)} to ${month(to)}`) : one ? `Week of ${shortDate(from)}` : `${shortDate(from)} to ${shortDate(to)}`;
    out.push({
      label,
      said: !one ? `from ${label}` : monthly ? `in ${label}` : `in the w${label.slice(1)}`,
      tick: monthly ? `${month(from, false)} ’${String(new Date(from).getUTCFullYear()).slice(2)}` : shortDate(from).replace(/ \d{4}$/, ''),
      start: isoOf(Math.max(from, first)),
      end: isoOf(Math.min(to, last)),
      counts,
      total: counts.reduce((a, b) => a + b, 0),
    });
  }
  return out;
}
