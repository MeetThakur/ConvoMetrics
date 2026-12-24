import { ChatAnalytics } from '../../types';
import { NamesApi, shortName } from '../../lib/names';
import { busiestHour, formatGap, formatSpan, hourLabel, listOf, pct, plural } from '../../lib/format';
import { searchIndex } from '../../lib/search';
import { whoOf } from '../../lib/who';
import { longDate, parseDay, seriesOf, shortDate, sliceDays, TideDay } from '../../lib/tide';
import { Tone } from '../../lib/tones';

/** What a moment shows under its words. The screen and the saved picture each draw it from this. */
export type Art =
  | { kind: 'tide'; days: TideDay[]; marks?: boolean; flare?: boolean; levels?: boolean; label: string }
  | { kind: 'stream'; people: { name: string; label: string; token: string }[]; counts: number[][]; labels: string[]; label: string }
  | { kind: 'dial'; hourly: number[]; label: string }
  | { kind: 'columns'; values: number[]; label: string }
  | { kind: 'people'; items: { name: string; label: string; token: string; count: number }[]; label: string }
  | { kind: 'emoji'; items: { emoji: string; count: number }[] };

export interface Moment {
  id: string;
  tone: Tone;
  title: string;
  /** The reading itself, set large. */
  figure?: string;
  unit?: string;
  /** Words instead of a figure. */
  quote?: string;
  /** The words are someone's own message, which stays readable when names are hidden. */
  verbatim?: boolean;
  text: string;
  art: Art;
}

const DAY = 86_400_000;
const FOLD = 5;
/** Long streaks are averaged down to bars wide enough to see on a phone. */
const thin = (v: number[], most = 78) => {
  if (v.length <= most) return v;
  return Array.from({ length: most }, (_, i) => {
    const part = v.slice(Math.floor((i / most) * v.length), Math.floor(((i + 1) / most) * v.length));
    return part.reduce((a, b) => a + b, 0) / part.length;
  });
};

/** A chat's biggest readings, in the order they are told. Any that the chat has no data for is left out. */
export function momentsOf(data: ChatAnalytics, names: NamesApi): Moment[] {
  const { label, scrub, isNameWord } = names;
  const { overview: o, wrapped: w, insights: ins, participants: people } = data;
  const s = seriesOf(data.timeline.daily);
  if (!s) return [];
  const list: Moment[] = [];
  const pair = people.length === 2;
  /** People who share a lead: two by name, more by their number. */
  const together = (all: string[]) => (all.length === 2 ? `${label(all[0])} and ${label(all[1])}` : `${all.length} people`);
  /** The colour a person has everywhere else in the report. */
  const tokenOf = (name: string) => `--p${Math.min(Math.max(0, people.findIndex((p) => p.name === name)), 5) + 1}`;

  list.push({
    id: 'chart',
    tone: 'deep',
    title: whoOf(data, names),
    figure: o.total_messages.toLocaleString(),
    unit: o.total_messages === 1 ? 'message' : 'messages',
    text:
      o.span_days === 1
        ? `All on one day, ${longDate(s.start)}.`
        : o.days_talked === o.span_days
        ? `In ${formatSpan(o.span_days)}, with something said every single day.`
        : `In ${formatSpan(o.span_days)}, with something said on ${o.days_talked.toLocaleString()} of ${o.span_days.toLocaleString()} days.`,
    art: { kind: 'tide', days: data.timeline.daily, levels: true, label: `Messages a day, ${shortDate(s.start)} to ${shortDate(s.start + (s.n - 1) * DAY)}` },
  });

  const top = ins.busiest_days[0];
  const usual = Math.round(ins.time_of_day.messages_per_active_day);
  // A record only if it stands out from an ordinary day.
  if (top && s.n > 6 && top.count >= 5 && top.count > usual * 1.2) {
    const t = parseDay(top.date);
    list.push({
      id: 'high',
      tone: 'sun',
      title: 'High water',
      figure: top.count.toLocaleString(),
      unit: s.peaks > 1 ? `messages on each of ${s.peaks} days` : 'messages in one day',
      text: `${
        s.peaks > 3
          ? `The first was ${longDate(t)}`
          : s.peaks > 1
          ? listOf(ins.busiest_days.slice(0, s.peaks).map((d) => d.date))
          : `${longDate(t)}${top.top_sender ? `, and ${label(top.top_sender)} sent the most` : ''}`
      }. On days you talk, you average ${plural(usual, 'message')}.`,
      art: { kind: 'tide', days: sliceDays(s, t - 24 * DAY, t + 24 * DAY), flare: true, label: `The weeks around ${top.date}` },
    });
  }

  const silence = ins.conversations.longest_silence;
  if (silence.days >= 2 && s.lwLen >= 1) {
    const from = s.start + s.lwStart * DAY;
    const to = from + (s.lwLen - 1) * DAY;
    const pad = Math.max(12, Math.round(s.lwLen * 0.9)) * DAY;
    list.push({
      id: 'low',
      tone: 'shallow',
      title: 'Low water',
      figure: formatGap(silence.days).split(' ')[0],
      unit: 'days of silence',
      text: `Your longest gap between two messages.${silence.ended ? ` It ended on ${silence.ended}.` : ''}`,
      art: { kind: 'tide', days: sliceDays(s, from - pad, to + pad), label: 'The weeks around the longest silence' },
    });
  }

  const share = ins.share_over_time;
  if (people.length > 1 && share.periods.length > 1) {
    const [starter, second] = [...ins.openers.per_sender].sort((a, b) => b.opened_share - a.opened_share);
    const shown = share.people.slice(0, FOLD + 1);
    const level = people.filter((p) => p.messages === people[0].messages).length;
    list.push({
      id: 'currents',
      tone: 'paper',
      title: 'Currents',
      quote: !pair
        ? level === people.length
          ? 'Everyone sent the same number of messages'
          : level > 1
          ? `${together(people.slice(0, level).map((p) => p.name))} sent the most, ${pct(people[0].percentage)} each`
          : `${label(people[0].name)} sent the most, ${pct(people[0].percentage)} of the messages`
        : people[0].messages === people[1].messages
        ? 'You sent exactly as many messages as each other'
        : `${label(people[0].name)} sent ${pct(people[0].percentage)} of the messages`,
      text: [
        pair
          ? `${label(people[1].name)} sent ${pct(people[1].percentage)}.`
          : level > 1
          ? level === people.length
            ? `That is ${plural(people[0].messages, 'message')} each.`
            : ''
          : `${label(people[1].name)} came next with ${pct(people[1].percentage)}.`,
        starter && starter.opened_share > 115 / people.length && starter.opened > (second?.opened ?? 0)
          ? `${shortName(label(starter.name))} started ${pct(starter.opened_share)} of the conversations${pair ? '' : ', the most in the group'}.`
          : '',
      ]
        .join(' ')
        .trim(),
      art: {
        kind: 'stream',
        people: shown.map((n, i) => ({ name: n, label: label(n), token: `--p${Math.min(i, 5) + 1}` })),
        counts: share.periods.map((p) => shown.map((n) => p.counts[n] ?? 0)),
        labels: share.periods.map((p) => p.label),
        label: `Messages from each person by ${share.granularity}`,
      },
    });
  }

  const hourly = data.timeline.hourly.map((h) => h.count);
  if (o.total_messages >= 10) {
    const { hour, share: inHour } = busiestHour(data.timeline.hourly);
    const weekends = o.span_days >= 14 ? `Weekends bring ${pct(ins.heatmap.weekend_share)} of the messages.` : `${pct(inHour)} of the messages arrive in that hour.`;
    const [a, b] = ins.texting_hours;
    list.push({
      id: 'clock',
      tone: 'deep',
      title: 'When you talk',
      quote: `You talk most between ${hourLabel(hour)} and ${hourLabel((hour + 1) % 24)}`,
      text:
        pair && a && b && a.peak_hour !== b.peak_hour
          ? `${label(a.name)} writes most around ${hourLabel(a.peak_hour)} and ${label(b.name)} around ${hourLabel(b.peak_hour)}. ${weekends}`
          : weekends,
      art: { kind: 'dial', hourly, label: `Messages by hour. Busiest: ${hourLabel(hour)}` },
    });
  }

  if (w.max_streak > 2 && w.streak_start && w.streak_end) {
    list.push({
      id: 'streak',
      tone: 'light',
      title: 'Longest streak',
      figure: w.max_streak.toLocaleString(),
      unit: 'days in a row',
      text: `You never missed a day from ${w.streak_start} to ${w.streak_end}.${
        ins.streaks.count_over_week > 1 ? ` It is one of ${ins.streaks.count_over_week} streaks of a week or more.` : ''
      }`,
      art: {
        kind: 'columns',
        values: thin(sliceDays(s, parseDay(w.streak_start), parseDay(w.streak_end)).map((d) => d.count)),
        label: 'Messages over the days of the streak',
      },
    });
  }

  const word = data.words.overall.find((x) => !isNameWord(x.word));
  if (word && word.count > 2) {
    const found = searchIndex(data.word_index, word.word);
    const by = found.kind === 'result' ? found.result.by_sender : [];
    const equal = by.filter((p) => p.count === by[0].count).length;
    const when = found.kind === 'result' ? found.result.timeline : [];
    list.push({
      id: 'soundings',
      tone: 'shallow',
      title: 'Your word',
      figure: `“${word.word}”`,
      unit: `You said it ${plural(word.count, 'time')}`,
      text:
        by.length > 1
          ? pair
            ? by[0].count === by[1].count
              ? `${plural(by[0].count, 'time')} each.`
              : `${label(by[0].sender)} said it ${plural(by[0].count, 'time')} and ${label(by[1].sender)} ${by[1].count.toLocaleString()}.`
            : equal > 1
            ? `${together(by.slice(0, equal).map((p) => p.sender))} said it${equal === by.length ? '' : ' the most,'} ${plural(by[0].count, 'time')} each.`
            : `${label(by[0].sender)} said it the most, ${plural(by[0].count, 'time')}.${by.length > 3 ? ' These are the top three.' : ''}`
          : by.length && people.length > 1
          ? `Every time, it was ${label(by[0].sender)}.`
          : (data.words.overall.find((x) => x !== word && !isNameWord(x.word))?.count ?? 0) < word.count
          ? 'Nothing else comes up as often.'
          : 'Other words come up just as often.',
      art:
        by.length > 1 && !(equal > 3)
        ? {
            kind: 'people',
            items: by.slice(0, 3).map((p) => ({ name: p.sender, label: label(p.sender), token: tokenOf(p.sender), count: p.count })),
            label: `Who said “${word.word}”`,
          }
        : when.length > 3
        ? { kind: 'columns', values: thin(when.map((t) => t.count)), label: `Uses of “${word.word}” over time` }
        : { kind: 'tide', days: data.timeline.daily, label: 'Messages a day' },
    });
  }

  const [face, ...others] = data.emojis.overall;
  if (face && face.count > 2) {
    const used = people.map((p) => ({ name: label(p.name), top: data.emojis.by_sender[p.name]?.[0]?.emoji, n: data.emojis.by_sender[p.name]?.find((e) => e.emoji === face.emoji)?.count ?? 0 }));
    const [most, next] = [...used].sort((a, b) => b.n - a.n);
    list.push({
      id: 'emoji',
      tone: 'deep',
      title: 'Your emoji',
      figure: face.emoji,
      unit: `You sent it ${plural(face.count, 'time')}`,
      text:
        pair && used[0].top && used[1].top
          ? used[0].top === used[1].top
            ? `Both of you use ${face.emoji} more than any other emoji.`
            : `${used[0].name} uses ${used[0].top} most, and ${used[1].name} ${used[1].top}.`
          : people.length > 1 && most.n > next.n
          ? `${most.name} sent it the most, ${plural(most.n, 'time')}.`
          : others.length
          ? 'No other emoji comes up as often.'
          : 'It is the only emoji in the chat.',
      art: others.length > 1 ? { kind: 'emoji', items: others.slice(0, 4) } : { kind: 'tide', days: data.timeline.daily, label: 'Messages a day' },
    });
  }

  if (w.first_msg) {
    list.push({
      id: 'first',
      tone: 'paper',
      title: 'The first message',
      quote: `“${scrub(w.first_msg)}”`,
      verbatim: true,
      text: `${label(w.first_sender)}, ${w.first_date}`,
      art: { kind: 'tide', days: sliceDays(s, s.start, s.start + 40 * DAY), label: 'The first weeks of the chat' },
    });
  }
  return list;
}
