import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ChatAnalytics } from '../types';
import { useNames } from '../lib/names';
import { busiestHour, formatDates, formatGap, formatReply, formatSpan, hourLabel, listOf, pct, plural } from '../lib/format';
import { canShareFiles, canvasOf, ink, loadFaces, paintMark, paintTide, savePng, sharePng, toPng, write } from '../lib/pictures';
import { Tone, TONES } from '../lib/tones';
import { whoOf } from '../lib/who';
import { IconDownload, IconShare } from './tide/icons';

type CardTone = Extract<Tone, 'deep' | 'paper' | 'sun'>;
const CARD_TONES: { id: CardTone; name: string }[] = [
  { id: 'deep', name: 'Night' },
  { id: 'paper', name: 'Day' },
  { id: 'sun', name: 'High water' },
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
  lines.push({ label: 'Busiest hour', value: hourLabel(peak.hour), detail: `${pct(peak.share)} of messages` });
  if (opener && opener.opened > (runnerUp?.opened ?? 0) && participants.length > 1)
    lines.push({ label: 'Starts the chat', value: label(opener.name), detail: `${pct(opener.opened_share)} of the time` });
  if (emoji) lines.push({ label: 'Top emoji', value: emoji.emoji, detail: `used ${plural(emoji.count, 'time')}` });
  if (participants.length > 1 && top.messages > participants[1].messages) lines.push({ label: 'Sends the most', value: label(top.name), detail: `${pct(top.percentage)} of messages` });
  if (quick && slower && formatReply(quick.median_minutes) !== formatReply(slower.median_minutes)) lines.push({ label: 'Replies fastest', value: label(quick.name), detail: `usually in ${formatReply(quick.median_minutes)}` });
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
  label: (n: string) => string;
  hidden: boolean;
}

export function summaryText(data: ChatAnalytics, names: CardNames): string {
  const { overview: o } = data;
  const body = summaryLines(data, names.label)
    .map((l) => `${l.label}: ${l.full ?? `${l.value}${l.detail ? ` (${l.detail})` : ''}`}`)
    .join('\n');
  return `${whoOf(data, names)}, ${formatDates(o.date_start, o.date_end)}\n\n${body}\n\nMade with ConvoMetrics`;
}

const SITE = 'convometricsapp.vercel.app';
const W = 1080;
const H = 1350;

/** Paints the tide card: names, the whole chat's tide, and six readings under it. */
function paintCard(ctx: CanvasRenderingContext2D, data: ChatAnalytics, names: CardNames, tone: CardTone) {
  const t = TONES[tone];
  const { overview: o } = data;
  const inset = 40;
  const pad = 88;
  ctx.fillStyle = ink(t, '--paper');
  ctx.fillRect(0, 0, W, H);

  // The neatline: a chart's double border.
  ctx.strokeStyle = ink(t, '--ink');
  ctx.lineWidth = 3;
  ctx.strokeRect(inset, inset, W - inset * 2, H - inset * 2);
  ctx.lineWidth = 1.25;
  ctx.strokeRect(inset + 9, inset + 9, W - inset * 2 - 18, H - inset * 2 - 18);

  write(ctx, whoOf(data, names), pad - 4, 176, { size: 104, color: ink(t, '--ink'), water: true, max: W - pad * 2 });
  write(ctx, `${data.platform}, ${formatDates(o.date_start, o.date_end)}`, pad, 232, { size: 30, color: ink(t, '--muted'), max: W - pad * 2 });

  paintTide(ctx, data.timeline.daily, { x: inset + 9, y: 260, w: W - inset * 2 - 18, h: 470 }, t, { marks: true, scale: true, levels: true });

  const lines = summaryLines(data, names.label).slice(0, 6);
  const top = 762;
  const row = (H - inset - 92 - top) / lines.length;
  lines.forEach((l, i) => {
    const y = top + i * row;
    if (i) {
      ctx.fillStyle = ink(t, '--rule');
      ctx.fillRect(pad, y, W - pad * 2, 1.5);
    }
    const mid = y + row / 2 + 14;
    write(ctx, l.label, pad, mid - 3, { size: 32, color: ink(t, '--ink') });
    if (l.detail) write(ctx, l.detail, W / 2 - 60, mid - 3, { size: 28, color: ink(t, '--muted'), max: 330 });
    write(ctx, l.value, W - pad, mid, { size: 56, color: ink(t, '--ink'), water: true, align: 'right', max: 330 });
  });
  paintMark(ctx, W - pad, H - inset - 40, t, 'right');
  write(ctx, SITE, pad, H - inset - 40, { size: 28, color: ink(t, '--muted') });
}

/** The card you can post, with its controls. What you see is the picture that is saved. */
export const ShareCard: React.FC<{ data: ChatAnalytics }> = ({ data }) => {
  const { label, alias, hidden } = useNames();
  const [tone, setTone] = useState<CardTone>('deep');
  const [named, setNamed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const timer = useRef<number>();
  const view = useRef<HTMLCanvasElement>(null);
  const made = useRef<Blob | null>(null);

  // Names stay off the card until they are asked for, and never appear while hidden on the page.
  const showNames = named && !hidden;
  const cardNames = useMemo<CardNames>(() => ({ label: showNames ? label : alias, hidden: !showNames }), [showNames, label, alias]);

  useEffect(() => {
    let live = true;
    made.current = null;
    const paint = () => {
      const ctx = view.current?.getContext('2d');
      if (live && ctx) paintCard(ctx, data, cardNames, tone);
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
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const picture = async () => {
    if (made.current) return made.current; // kept, so a second try goes straight to the share sheet
    await loadFaces();
    const [canvas, ctx] = canvasOf(W, H);
    paintCard(ctx, data, cardNames, tone);
    return (made.current = await toPng(canvas));
  };
  const run = async (job: () => Promise<void>, failed: string) => {
    setBusy(true);
    try {
      await job();
    } catch {
      say(failed);
    } finally {
      setBusy(false);
    }
  };
  const file = `convometrics-${data.overview.date_start}-${data.overview.date_end}.png`;
  const sheet = canShareFiles();
  const canCopy = typeof ClipboardItem !== 'undefined' && !!navigator.clipboard?.write;

  return (
    <div className="grid lg:grid-cols-[minmax(0,30rem)_1fr] gap-x-16 gap-y-10 items-start">
      <canvas
        ref={view}
        width={W}
        height={H}
        role="img"
        aria-label={summaryText(data, cardNames)}
        className="block w-full h-auto shadow-[0_24px_48px_-28px_rgb(4_16_30/0.7)]"
      />
      <div className="lg:pt-4">
        <h3 className="title text-[1.5rem]">Your card</h3>
        <p className="mt-2 text-muted max-w-md">A portrait picture of the whole chat, sized for a story or a post. It is drawn on this device.</p>

        <fieldset className="mt-8">
          <legend className="mb-3 font-medium">Colour</legend>
          <div className="flex gap-3">
            {CARD_TONES.map((c) => (
              <label key={c.id} className="group cursor-pointer text-center text-sm">
                <input type="radio" name="card-colour" value={c.id} checked={tone === c.id} onChange={() => setTone(c.id)} className="peer sr-only" />
                <span
                  aria-hidden="true"
                  className="block w-20 h-12 rounded-md border-2 border-ink/20 peer-checked:border-accent peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-accent transition-colors duration-200"
                  style={{ background: `linear-gradient(rgb(${TONES[c.id]['--paper']}) 58%, rgb(${TONES[c.id]['--d3']}) 58%)` }}
                />
                <span className="block mt-1.5 text-muted peer-checked:text-ink">{c.name}</span>
              </label>
            ))}
          </div>
        </fieldset>

        {data.participants.length > 0 && (
          <label className={`mt-8 flex items-start gap-3 max-w-md ${hidden ? 'opacity-60' : 'cursor-pointer'}`}>
            <input type="checkbox" checked={showNames} disabled={hidden} onChange={(e) => setNamed(e.target.checked)} className="tick mt-0.5" />
            <span>
              <span className="font-medium">Put names on the card</span>
              <span className="block text-muted">
                {hidden ? 'Names are hidden on this page. Show them first if you want them here.' : data.participants.length > 2
                  ? 'Off by default, so the card only says how many of you there are.'
                  : data.participants.length === 2
                  ? 'Off by default, so the card says Person A and Person B.'
                  : 'Off by default, so the card says Person A.'}
              </span>
            </span>
          </label>
        )}

        <div className="mt-8 flex flex-wrap gap-3">
          {sheet && (
            <button
              className="btn-solid btn-lg"
              disabled={busy}
              onClick={() => run(async () => { await sharePng(await picture(), file); }, 'Couldn’t share this picture. Try again or save it.')}
            >
              <IconShare />
              Share the card
            </button>
          )}
          <button
            className={`${sheet ? 'btn' : 'btn-solid'} btn-lg`}
            disabled={busy}
            onClick={() => run(async () => { savePng(await picture(), file); say('Saved to your device.'); }, 'Couldn’t save this picture. Try again.')}
          >
            <IconDownload />
            Save picture
          </button>
          {canCopy && !sheet && (
            <button
              className="btn btn-lg"
              disabled={busy}
              onClick={() => run(async () => { await navigator.clipboard.write([new ClipboardItem({ 'image/png': await picture() })]); say('Picture copied.'); }, 'This browser can’t copy pictures. Save it instead.')}
            >
              Copy picture
            </button>
          )}
          <button
            className="btn btn-lg"
            onClick={() => run(async () => { await navigator.clipboard.writeText(summaryText(data, cardNames)); say('Copied as text.'); }, 'Couldn’t copy the text. Try again.')}
          >
            Copy as text
          </button>
        </div>
        <p className="mt-4 min-h-[1.5rem] text-muted" aria-live="polite">
          {note}
        </p>
      </div>
    </div>
  );
};
