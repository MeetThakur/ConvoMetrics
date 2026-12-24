import { ChatAnalytics } from '../types';
import { seriesOf, sliceDays } from './tide';

function download(filename: string, mime: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: mime }));
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

const csvCell = (v: unknown) => {
  const s = v === null || v === undefined ? '' : String(v);
  // Quote anything with a delimiter, quote or newline. Prefix formula starters so Excel won't run them.
  const safe = /^[=+\-@]/.test(s) && Number.isNaN(Number(s)) ? `'${s}` : s;
  return /[",\n\r]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
};
const toCsv = (rows: unknown[][]) => rows.map((r) => r.map(csvCell).join(',')).join('\n') + '\n';

interface Names {
  label: (n: string) => string;
  scrub: (t: string) => string;
  isNameWord: (w: string) => boolean;
}

/** Fields that quote a message, where a name can sit in the middle of a sentence. */
const MESSAGE = new Set(['first_msg', 'text', 'preview']);

/**
 * Rewrites every name, in values, in object keys and inside quoted messages, so a file never says more than
 * the screen does. While names are hidden, words that are part of a name are dropped from word lists.
 */
function mapNames(value: unknown, names: Names, key = ''): unknown {
  if (typeof value === 'string') {
    const shown = names.label(value);
    return MESSAGE.has(key) ? names.scrub(value) : shown;
  }
  if (Array.isArray(value)) {
    return value
      .filter((v) => !(v && typeof v === 'object' && 'word' in v && names.isNameWord(String(v.word))))
      .map((v) => mapNames(v, names));
  }
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [names.label(k), mapNames(v, names, k)]));
  }
  return value;
}

export function exportJson(data: ChatAnalytics, names: Names) {
  // The word index is for in-browser search and would bloat the file. The title comes from the file's name,
  // which can be a person's, so it stays out too.
  const { word_index: _omit, title: _title, ...rest } = data;
  const body = mapNames(rest, names);
  download('convometrics-stats.json', 'application/json', JSON.stringify(body, null, 2));
}

export function exportPeopleCsv(data: ChatAnalytics, names: Names) {
  const { insights: ins } = data;
  const by = <T extends { name: string }>(rows: T[]) => new Map(rows.map((r) => [r.name, r]));
  const reply = by(ins.responsiveness.per_sender);
  const style = by(ins.style);
  const media = by(ins.media.per_sender);
  const runs = by(ins.double_texting);

  const rows: unknown[][] = [
    [
      'name', 'messages', 'share_percent', 'words', 'avg_words_per_message', 'emojis',
      'median_reply_minutes', 'questions', 'exclamations', 'late_night_messages',
      'media', 'links', 'longest_run_in_a_row',
    ],
    ...data.participants.map((p) => [
      names.label(p.name), p.messages, p.percentage, p.words, p.avg_words, p.emojis,
      reply.get(p.name)?.median_minutes, style.get(p.name)?.questions, style.get(p.name)?.exclamations,
      style.get(p.name)?.night, media.get(p.name)?.media, media.get(p.name)?.links, runs.get(p.name)?.run,
    ]),
  ];
  download('convometrics-people.csv', 'text/csv', toCsv(rows));
}

export function exportDailyCsv(data: ChatAnalytics) {
  // Every day from first to last, with 0 for the ones nobody wrote on.
  const s = seriesOf(data.timeline.daily);
  const rows: unknown[][] = [['date', 'messages'], ...(s ? sliceDays(s, s.start, Infinity).map((d) => [d.date, d.count]) : [])];
  download('convometrics-daily.csv', 'text/csv', toCsv(rows));
}
