import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ChatAnalytics } from '../types';
import { canShareFiles, canvasOf, Ctx, GROUNDS, loadFaces, paintBars, paintMark, paintStack, savePng, sharePng, toPng, write } from '../lib/canvas';
import { everyDay } from '../lib/days';
import { busiestHour, formatDates, formatGap, formatReply, formatSpan, hourLabel, listOf, pct, plural } from '../lib/format';
import { cue } from '../lib/sound';
import { useNames } from '../lib/names';
import { periodsOf } from '../lib/periods';
import { whoOf } from '../lib/who';
import { IconCopy, IconDownload, IconSave } from './icons';

type Tone = 'paper' | 'ink' | 'green' | 'orange';
const TONES: { id: Tone; name: string }[] = [
  { id: 'ink', name: 'Black' },
  { id: 'paper', name: 'White' },
  { id: 'green', name: 'Green' },
  { id: 'orange', name: 'Orange' },
];

interface Line {
  label: string;
  value: string;
  detail?: string;
  /** Said in full where there is room, in the copied text. */
  full?: string;
}

/** The numbers worth posting, in plain words. Shared by the picture and the copied text. */
export function summaryLines(data: ChatAnalytics, label: (n: string) => string): Line[] {
  const { overview: o, wrapped: w, insights: i, participants } = data;
  const top = participants[0];
  // A line that names someone needs one clear leader.
  const [quick, slower] = i.responsiveness.per_sender.filter((person) => person.replies >= 10);
  const [opener, runnerUp] = [...i.openers.per_sender].sort((a, b) => b.opened - a.opened);
  const emoji = data.emojis.overall[0];
  const silence = i.conversations.longest_silence;
  const peak = busiestHour(data.timeline.hourly);
  const lines: Line[] = [
    { label: 'Messages', value: o.total_messages.toLocaleString(), detail: `in ${formatSpan(o.span_days)}` },
    { label: 'Longest streak', value: plural(w.max_streak, 'day'), detail: w.streak_start ? `from ${w.streak_start}` : undefined },
  ];
  if (silence.days > 0) lines.push({ label: 'Longest silence', value: formatGap(silence.days), detail: silence.ended ? `until ${silence.ended}` : undefined });
  if (peak.clear) lines.push({ label: 'Busiest hour', value: hourLabel(peak.hour), detail: `${pct(peak.share)} of messages` });
  if (opener && opener.opened > (runnerUp?.opened ?? 0) && participants.length > 1)
    lines.push({ label: 'Starts the chat', value: label(opener.name), detail: `${pct(opener.opened_share)} of the time` });
  if (emoji) lines.push({ label: 'Top emoji', value: emoji.emoji, detail: `sent ${plural(emoji.count, 'time')}` });
  if (i.responsiveness.median_minutes !== null) lines.push({ label: 'Usual reply', value: formatReply(i.responsiveness.median_minutes) });
  if (participants.length > 1 && top.messages > participants[1].messages) lines.push({ label: 'Sends the most', value: label(top.name), detail: `${pct(top.percentage)} of messages` });
  if (quick && slower && formatReply(quick.median_minutes) !== formatReply(slower.median_minutes))
    lines.push({ label: 'Replies fastest', value: label(quick.name), detail: `usually in ${formatReply(quick.median_minutes)}` });
  const peaks = data.timeline.daily.filter((d) => d.count === w.busiest_count).length; // days that reached the record
  const each = plural(w.busiest_count ?? 0, 'message');
  if (peaks > 1)
    lines.push({
      label: 'Busiest days',
      value: `${peaks} days`,
      detail: `${each} each`,
      full: peaks > 3 ? `${peaks} days, first on ${w.busiest_date} (${each} each)` : `${listOf(i.busiest_days.slice(0, peaks).map((d) => d.date))} (${each} each)`,
    });
  else if (w.busiest_date) lines.push({ label: 'Busiest day', value: w.busiest_date, detail: each });
  lines.push({ label: 'Words', value: o.total_words.toLocaleString(), detail: w.book_pages ? `about ${plural(w.book_pages, 'printed page')}` : undefined });
  return lines;
}

/** The names as this card should show them. */
interface CardNames {
  people: string[];
  label: (n: string) => string;
  slot: (n: string) => number;
  hidden: boolean;
}

export function summaryText(data: ChatAnalytics, names: Pick<CardNames, 'people' | 'label' | 'hidden'>): string {
  const { overview: o } = data;
  const body = summaryLines(data, names.label)
    .map((l) => `${l.label}: ${l.full ?? `${l.value}${l.detail ? ` (${l.detail})` : ''}`}`)
    .join('\n');
  return `${whoOf(data, names)}, ${formatDates(o.date_start, o.date_end)}\n\n${body}\n\nMade with ConvoMetrics`;
}

const W = 1080;
const H = 1350;

/** The whole chat on one picture: who, how much, when, and six figures. */
function paintSummary(ctx: Ctx, data: ChatAnalytics, names: CardNames, tone: Tone) {
  const g = GROUNDS[tone];
  const { overview: o, insights: ins } = data;
  const pad = 80;
  const inner = W - pad * 2;
  ctx.fillStyle = g.bg;
  ctx.fillRect(0, 0, W, H);
  write(ctx, whoOf(data, names), pad - 2, 148, { size: 80, color: g.fg, weight: 700, max: inner });
  write(ctx, formatDates(o.date_start, o.date_end), pad, 206, { size: 34, color: g.sub, max: inner });
  write(ctx, o.total_messages.toLocaleString(), pad - 6, 412, { size: 216, color: g.fg, weight: 700, max: inner });
  write(ctx, `${o.total_messages === 1 ? 'message' : 'messages'} in ${formatSpan(o.span_days)}`, pad, 492, { size: 42, color: g.fg, weight: 600, max: inner });

  const box = { x: pad, y: 546, w: inner, h: 290 };
  const periods = periodsOf(data, 36);
  const shown = ins.share_over_time.people;
  const hue = (n: string) => g.people[names.slot(n)];
  if (periods.length > 2) paintStack(ctx, periods.map((p) => p.counts), box, shown.map(hue));
  else paintBars(ctx, o.span_days === 1 ? data.timeline.hourly.map((h) => h.count) : everyDay(data.timeline.daily).map((d) => d.count), box, () => g.fg);
  ctx.fillStyle = g.faint;
  ctx.fillRect(pad, box.y + box.h + 6, inner, 3);

  const lines = summaryLines(data, names.label).slice(1, 7);
  const col = (inner - 40) / 2;
  lines.forEach((l, i) => {
    const x = pad + (i % 2) * (col + 40);
    const y = 906 + Math.floor(i / 2) * 116;
    write(ctx, l.label, x, y, { size: 30, color: g.sub, max: col });
    write(ctx, l.value, x, y + 52, { size: 50, color: g.fg, weight: 700, max: col });
  });
  paintMark(ctx, pad, H - 70, g, 32);
  write(ctx, 'convometricsapp.vercel.app', W - pad, H - 70, { size: 30, color: g.sub, align: 'right' });
}

/** The card you can post, with its controls. What you see is the picture that is saved. */
export const SummaryCard: React.FC<{ data: ChatAnalytics }> = ({ data }) => {
  const { people, label, alias, slot, hidden } = useNames();
  const [tone, setTone] = useState<Tone>('ink');
  const [named, setNamed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const timer = useRef<number>();
  const view = useRef<HTMLCanvasElement>(null);
  const made = useRef<{ data: ChatAnalytics; names: CardNames; tone: Tone; blob: Blob }>();

  // Names stay off the card until they are asked for, and never appear while hidden on the page.
  const showNames = named && !hidden;
  const cardNames = useMemo<CardNames>(() => ({ people, label: showNames ? label : alias, slot, hidden: !showNames }), [people, showNames, label, alias, slot]);

  useEffect(() => {
    let live = true;
    const paint = () => {
      const ctx = view.current?.getContext('2d');
      if (live && ctx) paintSummary(ctx, data, cardNames, tone);
    };
    paint();
    loadFaces().then(paint);
    return () => {
      live = false;
    };
  }, [data, cardNames, tone]);

  const say = (msg: string) => {
    setNote(msg);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setNote(null), 3500);
  };
  const done = (msg: string) => {
    cue('saved');
    say(msg);
  };
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const picture = async () => {
    // Kept, so a second try goes straight to the share sheet, but only for the very card that is on screen.
    const last = made.current;
    if (last && last.data === data && last.names === cardNames && last.tone === tone) return last.blob;
    await loadFaces();
    const [canvas, ctx] = canvasOf(W, H);
    paintSummary(ctx, data, cardNames, tone);
    const blob = await toPng(canvas);
    made.current = { data, names: cardNames, tone, blob };
    return blob;
  };
  const run = async (job: () => Promise<void>, failed: string) => {
    setBusy(true);
    try {
      await job();
    } catch {
      cue('sorry');
      say(failed);
    } finally {
      setBusy(false);
    }
  };
  const file = `convometrics-${data.overview.date_start}-${data.overview.date_end}.png`;
  const sheet = canShareFiles();
  const canCopy = typeof ClipboardItem !== 'undefined' && !!navigator.clipboard?.write;

  return (
    <div className="mt-8 grid grid-cols-[minmax(0,1fr)] lg:grid-cols-[minmax(0,27rem)_minmax(0,1fr)] gap-x-14 gap-y-8 items-start">
      <canvas ref={view} width={W} height={H} role="img" aria-label={summaryText(data, cardNames)} className="block w-full h-auto rounded-2xl ring-1 ring-ink/10" />
      <div className="lg:pt-2">
        <h2 className="text-[1.3125rem]">A picture of the whole chat</h2>
        <p className="mt-1.5 text-muted max-w-md">Sized for a post or a status. It is made on this device.</p>

        <fieldset className="mt-7">
          <legend className="mb-2.5 font-medium">Colour</legend>
          <div className="flex flex-wrap gap-x-4 gap-y-3">
            {TONES.map((c) => (
              <label key={c.id} className="cursor-pointer text-[0.9063rem] text-muted">
                <input type="radio" name="card-colour" value={c.id} checked={tone === c.id} onChange={() => setTone(c.id)} className="peer sr-only" />
                <span
                  aria-hidden="true"
                  className="block w-16 h-11 rounded-[10px] border border-ink/20 ring-offset-2 ring-offset-bg peer-checked:ring-2 peer-checked:ring-ink peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-[6px] peer-focus-visible:outline-ink"
                  style={{ backgroundColor: GROUNDS[c.id].bg }}
                />
                <span className="block mt-2 text-center">{c.name}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <label className={`mt-7 flex items-start gap-3 max-w-md ${hidden ? 'opacity-60' : 'cursor-pointer'}`}>
          <input type="checkbox" checked={showNames} disabled={hidden} onChange={(e) => setNamed(e.target.checked)} className="mt-0.5 w-5 h-5 shrink-0" style={{ accentColor: 'rgb(var(--ink))' }} />
          <span>
            <span className="font-medium">Put names on the card</span>
            <span className="block text-muted">
              {hidden
                ? 'Names are hidden. Show them first if you want them here.'
                : data.participants.length > 2
                ? 'Off to start with, so the card only says how many of you there are.'
                : data.participants.length === 2
                ? 'Off to start with, so the card says Person A and Person B.'
                : 'Off to start with, so the card says Person A.'}
            </span>
          </span>
        </label>

        <div className="mt-7 flex flex-wrap gap-2.5">
          {sheet && (
            <button
              className="btn-solid"
              disabled={busy}
              onClick={() =>
                run(async () => {
                  await sharePng(await picture(), file);
                }, 'Couldn’t share this picture. Try again or save it.')
              }
            >
              <IconSave />
              Share the card
            </button>
          )}
          <button
            className={sheet ? 'btn' : 'btn-solid'}
            disabled={busy}
            onClick={() =>
              run(async () => {
                savePng(await picture(), file);
                done('Saved to your device.');
              }, 'Couldn’t save this picture. Try again.')
            }
          >
            <IconDownload />
            Save picture
          </button>
          {canCopy && !sheet && (
            <button
              className="btn"
              disabled={busy}
              onClick={() =>
                run(async () => {
                  await navigator.clipboard.write([new ClipboardItem({ 'image/png': await picture() })]);
                  done('Picture copied.');
                }, 'This browser can’t copy pictures. Save it instead.')
              }
            >
              <IconCopy />
              Copy picture
            </button>
          )}
          <button
            className="btn"
            onClick={() =>
              run(async () => {
                await navigator.clipboard.writeText(summaryText(data, cardNames));
                done('Copied as text.');
              }, 'Couldn’t copy the text. Try again.')
            }
          >
            Copy as text
          </button>
        </div>
        <p className="mt-3 min-h-[1.5rem] text-muted" aria-live="polite">
          {note}
        </p>
      </div>
    </div>
  );
};
