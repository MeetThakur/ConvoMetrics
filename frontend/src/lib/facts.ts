import { ChatAnalytics } from '../types';
import { DAY, emptyDays, parseDay, seriesOf, sliceDays, toUtc } from './days';
import { band, busiestHour, formatGap, formatReply, hourLabel, own, pct, plural, withinMinute } from './format';
import { NamesApi } from './names';
import { Page } from './route';
import { searchIndex } from './search';

export type Thumb =
  | { kind: 'split'; parts: { key: string; value: number; color: string }[] }
  | { kind: 'spark'; values: number[]; lit?: [number, number]; gap?: [number, number] };

export interface Fact {
  id: string;
  title: string;
  detail: string;
  page: Page;
  thumb: Thumb;
}

/** Fewer conversations or replies than this say nothing about habits. */
export const ENOUGH = 5;

/** Many values averaged down to bars wide enough to see. */
export const thin = (v: number[], most: number) => {
  if (v.length <= most) return v;
  return Array.from({ length: most }, (_, i) => {
    const part = v.slice(Math.floor((i / most) * v.length), Math.floor(((i + 1) / most) * v.length));
    return part.reduce((a, b) => a + b, 0) / part.length;
  });
};

/** "16.3" against "7.2" -> "more than twice as often as Sam". */
const times = (ratio: number) => (ratio >= 3.5 ? `${Math.round(ratio)} times as often` : ratio >= 2.8 ? 'three times as often' : ratio >= 1.8 ? 'twice as often' : 'more');

/** What is worth knowing first. A fact that names someone needs one clear leader, so ties are left out. */
export function factsOf(data: ChatAnalytics, names: NamesApi): Fact[] {
  const { label, color, isNameWord } = names;
  const { insights: ins, wrapped: w, participants: people } = data;
  const series = seriesOf(data.timeline.daily);
  const facts: Fact[] = [];
  if (!series) return facts;
  const group = people.length > 2;
  const dayAt = (t: number) => Math.round((t - series.start) / DAY);
  const around = (from: number, to: number, pad: number) => {
    const a = Math.max(0, from - pad);
    return { a, values: sliceDays(series, series.start + a * DAY, series.start + (to + pad) * DAY).map((d) => d.count) };
  };
  /** The biggest five by name, everyone else as one part. */
  const parts = (rows: { name: string; value: number }[]) => {
    const by = new Map(rows.map((r) => [r.name, r]));
    const order = people.map((p) => by.get(p.name)).filter((r): r is { name: string; value: number } => !!r);
    const rest = order.slice(5).reduce((n, r) => n + r.value, 0);
    const named = order.slice(0, 5).map((r) => ({ key: r.name, value: r.value, color: color(r.name) }));
    return rest ? [...named, { key: 'Others', value: rest, color: color('Others') }] : named;
  };

  const openers = [...ins.openers.per_sender].sort((a, b) => b.opened - a.opened);
  if (openers.length > 1 && ins.openers.conversations >= ENOUGH && openers[0].opened > openers[1].opened)
    facts.push({
      id: 'starts',
      title: `${label(openers[0].name)} starts ${openers[0].opened_share > 50 ? 'most' : 'the most'} conversations`,
      detail: `${pct(openers[0].opened_share)} of ${ins.openers.conversations.toLocaleString()}`,
      page: 'replies',
      thumb: { kind: 'split', parts: parts(openers.map((p) => ({ name: p.name, value: p.opened }))) },
    });

  const laughs = [...ins.tone].sort((a, b) => b.laugh_share - a.laugh_share);
  if (laughs.length > 1 && laughs[0].laughs >= 5 && laughs[0].laugh_share > laughs[1].laugh_share)
    facts.push({
      id: 'laughs',
      title: group || !laughs[1].laugh_share ? `${label(laughs[0].name)} laughs the most` : `${label(laughs[0].name)} laughs ${times(laughs[0].laugh_share / laughs[1].laugh_share)}`,
      detail: `In ${pct(laughs[0].laugh_share)} of messages, ${label(laughs[1].name)} in ${pct(laughs[1].laugh_share)}`,
      page: 'words',
      thumb: { kind: 'split', parts: parts(laughs.map((p) => ({ name: p.name, value: p.laughs }))) },
    });

  const median = ins.responsiveness.median_minutes;
  const bands = ins.reply_distribution.overall.filter((b) => b.label !== 'Same timestamp');
  if (median !== null && bands.reduce((n, b) => n + b.count, 0) >= ENOUGH) {
    const most = bands.reduce((b, x, i) => (x.count > bands[b].count ? i : b), 0);
    const quick = withinMinute(ins.reply_distribution.overall);
    facts.push({
      id: 'reply',
      title: median < 1 ? 'Replies usually come within a minute' : `Replies usually take ${formatReply(median)}`,
      detail: quick !== null ? `${pct(quick)} come within a minute` : `${pct(bands[most].percentage)} take ${band(bands[most].label)}`,
      page: 'replies',
      thumb: { kind: 'spark', values: bands.map((b) => b.count), lit: [most, most] },
    });
  }

  const peak = busiestHour(data.timeline.hourly);
  if (peak.clear) facts.push({
    id: 'hour',
    title: `${hourLabel(peak.hour)} is ${people.length > 1 ? 'your' : 'the'} busiest hour`,
    detail: `${pct(peak.share)} of all messages`,
    page: 'activity',
    thumb: { kind: 'spark', values: data.timeline.hourly.map((h) => h.count), lit: [peak.hour, peak.hour] },
  });

  if (w.max_streak > 2 && w.streak_start && w.streak_end) {
    const from = dayAt(parseDay(w.streak_start));
    const { a, values } = around(from, from + w.max_streak - 1, Math.min(30, Math.round(w.max_streak / 3) + 4));
    const bars = thin(values, 75);
    const scale = bars.length / values.length;
    facts.push({
      id: 'streak',
      title: `${w.max_streak.toLocaleString()} days without a gap`,
      detail: `${w.streak_start} to ${w.streak_end}`,
      page: 'activity',
      thumb: { kind: 'spark', values: bars, lit: [Math.round((from - a) * scale), Math.round((from - a + w.max_streak) * scale) - 1] },
    });
  }

  const silence = ins.conversations.longest_silence;
  const empty = emptyDays(series, silence);
  if (silence.days >= 1 && empty.n) {
    const { a, values } = around(empty.start, empty.start + empty.n - 1, Math.max(14, empty.n));
    const bars = thin(values, 75);
    const scale = bars.length / values.length;
    facts.push({
      id: 'silence',
      title: `${formatGap(silence.days)} of silence`,
      detail: silence.ended ? `It ended on ${silence.ended}` : 'The longest gap between two messages',
      page: 'replies',
      thumb: { kind: 'spark', values: bars, gap: [(empty.start - a) * scale, (empty.start + empty.n - a) * scale] },
    });
  }

  const top = ins.busiest_days[0];
  if (top && series.n > 6 && series.peaks === 1 && top.count > ins.time_of_day.messages_per_active_day * 1.2) {
    const day = dayAt(parseDay(top.date));
    const { a, values } = around(day, day, 21);
    facts.push({
      id: 'day',
      title: `${plural(top.count, 'message')} in one day`,
      detail: `${top.date}. A normal day has ${Math.round(ins.time_of_day.messages_per_active_day).toLocaleString()}`,
      page: 'activity',
      thumb: { kind: 'spark', values, lit: [day - a, day - a] },
    });
  }

  const words = data.words.overall.filter((x) => !isNameWord(x.word));
  if (words[0]?.count > 2 && words[0].count > (words[1]?.count ?? 0)) {
    const hit = searchIndex(data.word_index, words[0].word);
    const by = hit.kind === 'result' ? hit.result.by_sender.map((s) => ({ name: s.sender, value: s.count })) : [];
    facts.push({
      id: 'word',
      title: `“${words[0].word}” is ${people.length > 1 ? 'your' : 'the'} top word`,
      detail: `Said ${plural(words[0].count, 'time')}`,
      page: 'words',
      thumb: by.length > 1 ? { kind: 'split', parts: parts(by) } : { kind: 'spark', values: words.slice(0, 8).map((x) => x.count), lit: [0, 0] },
    });
  }

  const [face, second] = data.emojis.overall;
  if (face && face.count > 2 && face.count > (second?.count ?? 0)) {
    const by = people.map((p) => ({ name: p.name, value: own(data.emojis.by_sender, p.name)?.find((e) => e.emoji === face.emoji)?.count ?? 0 })).filter((p) => p.value);
    facts.push({
      id: 'emoji',
      title: `${face.emoji} is ${people.length > 1 ? 'your' : 'the'} top emoji`,
      detail: `Sent ${plural(face.count, 'time')}`,
      page: 'emoji',
      // Each person's list stops at their top ten, so the split is drawn only when it accounts for every one.
      thumb: by.length > 1 && by.reduce((n, p) => n + p.value, 0) === face.count ? { kind: 'split', parts: parts(by) } : { kind: 'spark', values: data.emojis.overall.slice(0, 8).map((e) => e.count), lit: [0, 0] },
    });
  }

  const month = ins.milestones.busiest_month;
  if (month?.label && ins.share_over_time.periods.length > 2 && toUtc(data.overview.date_end) - toUtc(data.overview.date_start) > 90 * DAY)
    facts.push({
      id: 'month',
      title: `${month.label} was the busiest month`,
      detail: plural(month.count, 'message'),
      page: 'activity',
      thumb: monthThumb(data),
    });
  return facts;
}

function monthThumb(data: ChatAnalytics): Thumb {
  const totals = data.insights.share_over_time.periods.map((p) => Object.values(p.counts).reduce((a, b) => a + b, 0));
  const bars = thin(totals, 48);
  const at = bars.indexOf(Math.max(...bars));
  return { kind: 'spark', values: bars, lit: [at, at] };
}
