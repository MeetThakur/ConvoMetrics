import { ChatAnalytics } from '../../types';
import { bar, Box, Ctx, Ground, GROUNDS, linesOf, paintBars, paintMark, paintStack, phase, write, writeBlock, widthOf } from '../../lib/canvas';
import { DAY, emptyDays, longDate, parseDay, seriesOf, sliceDays } from '../../lib/days';
import { ENOUGH, thin } from '../../lib/facts';
import { band, busiestHour, formatDates, formatGap, formatReply, formatSpan, hourLabel, pct, plural, withinMinute } from '../../lib/format';
import { NamesApi, shortName } from '../../lib/names';
import { periodsOf } from '../../lib/periods';
import { searchIndex } from '../../lib/search';
import { whoOf } from '../../lib/who';

export const CARD_W = 1080;
export const CARD_H = 1920;
const PAD = 84;
const INNER = CARD_W - PAD * 2;
/** Where a card's drawing goes, clear of the words above and the mark below. */
const ART: Box = { x: PAD, y: 980, w: INNER, h: 660 };

export interface Card {
  id: string;
  /** Everything the card says, for a screen reader. */
  say: string;
  /** Draws the card over its ground. `t` runs from 0 to 1 as it arrives. */
  paint: (ctx: Ctx, t: number) => void;
}

/** White on a colour if it can be read there, or else near-black. */
const inkOn = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => (parseInt(hex.slice(i, i + 2), 16) / 255) ** 2.2);
  return 1.05 / (0.2126 * r + 0.7152 * g + 0.0722 * b + 0.05) >= 4.5 ? '#fff' : '#14161a';
};

/** A number that counts up to itself. */
const count = (n: number, t: number) => Math.round(n * phase(t, 0, 0.7)).toLocaleString();

/** The chat in cards, best first look to first message. One with nothing to say is left out. */
export function cardsOf(data: ChatAnalytics, names: NamesApi): Card[] {
  const { scrub, isNameWord } = names;
  const { overview: o, wrapped: w, insights: ins, participants: people } = data;
  /** Long names by their first word, unless someone else would be called the same. */
  const label = (name: string) => {
    const short = shortName(names.label(name));
    return names.people.some((p) => p !== name && shortName(names.label(p)) === short) ? names.label(name) : short;
  };
  const s = seriesOf(data.timeline.daily);
  if (!s) return [];
  const cards: Card[] = [];
  const pair = people.length === 2;
  const who = whoOf(data, names);
  const hue = (g: Ground, name: string) => g.people[names.slot(name)];
  const add = (id: string, tone: keyof typeof GROUNDS, say: string, paint: (ctx: Ctx, g: Ground, t: number) => void) => {
    const ground = GROUNDS[tone];
    cards.push({
      id,
      say,
      paint: (ctx, t) => {
        ctx.fillStyle = ground.bg;
        ctx.fillRect(0, 0, CARD_W, CARD_H);
        paint(ctx, ground, t);
        paintMark(ctx, PAD, CARD_H - 96, ground);
      },
    });
  };
  /** A figure, what it counts, and a line about it. */
  const figure = (ctx: Ctx, g: Ground, big: string, unit: string, text: string) => {
    const size = write(ctx, big, PAD - 8, 420, { size: 330, color: g.fg, weight: 700, max: INNER });
    const below = 420 + size * 0.06;
    const end = writeBlock(ctx, unit, PAD, below + 58, { size: 74, color: g.fg, weight: 600, max: INNER, most: 2 });
    writeBlock(ctx, text, PAD, end + 34, { size: 42, color: g.sub, weight: 400, max: INNER, most: 4, leading: 1.36 });
  };
  /** A sentence that is the point, and a line about it. */
  const statement = (ctx: Ctx, g: Ground, line: string, text: string) => {
    const end = writeBlock(ctx, line, PAD - 4, 170, { size: 148, color: g.fg, max: INNER, most: 4, leading: 1.02 });
    return writeBlock(ctx, text, PAD, end + 44, { size: 42, color: g.sub, weight: 400, max: INNER, most: 3, leading: 1.36 });
  };
  /** Names, bars and figures, one under another. */
  const ranks = (ctx: Ctx, g: Ground, items: { name: string; value: number; show: string }[], t: number, box = ART) => {
    const plain = g === GROUNDS.orange || g === GROUNDS.green; // a person's own colour would be lost on these
    const max = Math.max(...items.map((i) => i.value), 1);
    const row = Math.min(box.h / items.length, 220);
    const top = box.y + box.h - row * items.length;
    items.forEach((it, i) => {
      const y = top + i * row;
      const size = Math.min(56, row * 0.32);
      const right = widthOf(ctx, it.show, size, 700);
      write(ctx, label(it.name), box.x, y + size, { size, color: g.fg, weight: 600, max: box.w - right - 40 });
      write(ctx, it.show, box.x + box.w, y + size, { size, color: g.fg, weight: 700, align: 'right' });
      const h = Math.min(64, row * 0.3);
      bar(ctx, box.x, y + size + 26, box.w, h, g.faint, h / 3);
      bar(ctx, box.x, y + size + 26, Math.max(h * 0.6, box.w * (it.value / max) * phase(t, 0.1 + i * 0.08, 0.6)), h, plain ? g.fg : hue(g, it.name), h / 3);
    });
  };

  /* The whole chat. */
  const periods = periodsOf(data, 30);
  const long = periods.length > 2;
  const span = o.span_days === 1 ? `All on ${longDate(s.start)}` : `In ${formatSpan(o.span_days)}, on ${o.days_talked === o.span_days ? 'every one' : o.days_talked.toLocaleString()} of ${o.span_days.toLocaleString()} days`;
  const drawn = ins.share_over_time.people;
  add('total', 'ink', `${who}. ${plural(o.total_messages, 'message')}. ${span}.`, (ctx, g, t) => {
    write(ctx, who, PAD, 190, { size: 74, color: g.fg, weight: 600, max: INNER });
    write(ctx, formatDates(o.date_start, o.date_end), PAD, 256, { size: 38, color: g.sub, max: INNER });
    const full = o.total_messages.toLocaleString();
    // Set to the finished width, so the number doesn't change size as it counts.
    let size = 340;
    while (widthOf(ctx, full, size, 700) > INNER + 10 && size > 60) size -= 4;
    write(ctx, count(o.total_messages, t), PAD - 8, 640, { size, color: g.fg, weight: 700 });
    const end = writeBlock(ctx, o.total_messages === 1 ? 'message' : 'messages', PAD, 700, { size: 74, color: g.fg, weight: 600, max: INNER, most: 1 });
    writeBlock(ctx, `${span}.`, PAD, end + 26, { size: 42, color: g.sub, weight: 400, max: INNER, most: 2, leading: 1.3 });
    const legend = people.length > 1 && people.length <= 6;
    const box = { ...ART, h: legend ? 570 : 660 };
    if (long) paintStack(ctx, periods.map((p) => p.counts), box, drawn.map((n) => hue(g, n)), t);
    else paintBars(ctx, o.span_days === 1 ? data.timeline.hourly.map((h) => h.count) : s.raw, box, () => g.fg, t);
    if (legend) {
      let x = PAD;
      drawn.forEach((n) => {
        const name = label(n);
        const width = widthOf(ctx, name, 36, 600);
        if (x + width + 40 > CARD_W - PAD) return;
        bar(ctx, x, 1606, 24, 24, hue(g, n), 12);
        write(ctx, name, x + 38, 1631, { size: 36, color: g.fg, weight: 600 });
        x += width + 92;
      });
    }
  });

  /* Who wrote it. */
  if (people.length > 1) {
    const level = people.filter((p) => p.messages === people[0].messages).length;
    const line =
      level === people.length
        ? pair
          ? 'You wrote exactly the same amount'
          : 'Everyone wrote the same amount'
        : level > 1
        ? `${level} people share the lead`
        : pair
        ? `${label(people[0].name)} wrote ${pct(people[0].percentage)} of it`
        : `${label(people[0].name)} wrote the most`;
    const text = pair
      ? `${plural(people[0].messages, 'message')} from ${label(people[0].name)}, ${people[1].messages.toLocaleString()} from ${label(people[1].name)}.`
      : `${pct(people[0].percentage)} of ${plural(o.total_messages, 'message')}${level > 1 ? ' each' : ''}, with ${people.length} people writing.`;
    add('who', 'paper', `${line}. ${text}`, (ctx, g, t) => {
      statement(ctx, g, line, text);
      if (!pair) return ranks(ctx, g, people.slice(0, 5).map((p) => ({ name: p.name, value: p.messages, show: pct(p.percentage) })), t, { ...ART, y: 860, h: 780 });
      const gap = 16;
      let x = PAD;
      const total = people[0].messages + people[1].messages;
      people.forEach((p, i) => {
        const w = (INNER - gap) * (p.messages / total);
        const h = ART.h * phase(t, i * 0.1, 0.7);
        const fill = hue(g, p.name);
        bar(ctx, x, ART.y + ART.h - h, w, h, fill, 36);
        if (t > 0.55 && w > 200) {
          ctx.globalAlpha = phase(t, 0.55, 0.4);
          write(ctx, pct(p.percentage), x + 36, ART.y + ART.h - 100, { size: 84, color: inkOn(fill), weight: 700, max: w - 72 });
          write(ctx, label(p.name), x + 38, ART.y + ART.h - 44, { size: 42, color: inkOn(fill), weight: 600, max: w - 76 });
          ctx.globalAlpha = 1;
        }
        x += w + gap;
      });
    });
  }

  /* Who starts. */
  const [starter, next] = [...ins.openers.per_sender].sort((a, b) => b.opened - a.opened);
  if (starter && next && ins.openers.conversations >= ENOUGH && starter.opened > next.opened) {
    const share = Math.round(starter.opened_share);
    const line = `${label(starter.name)} starts ${starter.opened_share > 50 ? 'most' : 'the most'} conversations`;
    const text = `${share} in every 100. ${label(next.name)} starts ${Math.round(next.opened_share)}.`;
    add('starts', 'sand', `${line}. ${text}`, (ctx, g, t) => {
      const end = statement(ctx, g, line, text);
      const cell = 78;
      const r = 27;
      const left = PAD + r;
      const top = Math.max(880, end + 56) + r;
      for (let i = 0; i < 100; i++) {
        const on = phase(t, (i / 100) * 0.7, 0.3);
        if (!on) continue;
        ctx.fillStyle = i < share ? hue(g, starter.name) : pair ? hue(g, next.name) : g.faint;
        ctx.beginPath();
        ctx.arc(left + (i % 10) * (cell + 15.5), top + Math.floor(i / 10) * cell, r * on, 0, 7);
        ctx.fill();
      }
    });
  }

  /* Who laughs, written out. */
  const laughs = [...ins.tone].sort((a, b) => b.laugh_share - a.laugh_share).slice(0, 3);
  if (laughs.length > 1 && laughs[0].laughs >= 5 && laughs[0].laugh_share > laughs[1].laugh_share * 1.2) {
    const line = `${label(laughs[0].name)} laughs the most`;
    const text = `In ${pct(laughs[0].laugh_share)} of ${pair ? 'messages' : 'their messages'}. ${label(laughs[1].name)} laughs in ${pct(laughs[1].laugh_share)}.`;
    add('laughs', 'orange', `${line}. ${text}`, (ctx, g, t) => {
      statement(ctx, g, line, text);
      const row = ART.h / laughs.length;
      laughs.forEach((p, i) => {
        const y = ART.y + i * row;
        write(ctx, `${label(p.name)}, ${pct(p.laugh_share)}`, PAD, y + 42, { size: 42, color: g.sub, weight: 600, max: INNER });
        const size = 150;
        const one = widthOf(ctx, 'ha', size, 700);
        const n = Math.max(p.laughs ? 1 : 0, Math.round((p.laugh_share / laughs[0].laugh_share) * Math.floor(INNER / one)));
        write(ctx, 'ha'.repeat(Math.ceil(n * phase(t, 0.1 + i * 0.12, 0.7))) || (t > 0.5 ? '…' : ''), PAD - 6, y + 180, { size, color: g.fg, weight: 700, max: INNER + 10 });
      });
    });
  }

  /* How fast replies are. */
  const median = ins.responsiveness.median_minutes;
  const bands = ins.reply_distribution.overall.filter((b) => b.label !== 'Same timestamp');
  if (median !== null && bands.reduce((n, b) => n + b.count, 0) >= ENOUGH) {
    const quick = withinMinute(ins.reply_distribution.overall);
    const [value, ...unit] = median < 1 ? ['<1', 'min'] : formatReply(median).split(' ');
    const big = unit.length === 1 ? `${value} ${unit[0]}` : formatReply(median);
    const common = bands.reduce((b, x) => (x.count > b.count ? x : b));
    const text = quick !== null ? `${pct(quick)} of replies come within a minute.` : `${pct(common.percentage)} take ${band(common.label)}.`;
    add('reply', 'ink', `${formatReply(median)} is how long a reply usually takes. ${text}`, (ctx, g, t) => {
      figure(ctx, g, big, 'is how long a reply usually takes', text);
      const most = Math.max(...bands.map((b) => b.count));
      const box = { ...ART, y: 1080, h: 470 };
      paintBars(ctx, bands.map((b) => b.count), box, (i) => (bands[i].count === most ? g.fg : g.faint), t);
      const slot = box.w / bands.length;
      bands.forEach((b, i) => write(ctx, b.label === 'Under a minute' ? '<1 min' : b.label, box.x + (i + 0.5) * slot, box.y + box.h + 56, { size: 30, color: g.sub, align: 'center', max: slot - 8 }));
    });
  }

  /* The hour. */
  const peak = busiestHour(data.timeline.hourly);
  if (peak.clear) {
    const [a, b] = ins.texting_hours;
    const text =
      pair && a && b && a.peak_hour !== b.peak_hour
        ? `${label(a.name)} writes most around ${hourLabel(a.peak_hour)}, ${label(b.name)} around ${hourLabel(b.peak_hour)}.`
        : `${pct(peak.share)} of all messages arrive in that hour.`;
    add('hour', 'paper', `${hourLabel(peak.hour)} is ${people.length > 1 ? 'your' : 'the'} busiest hour. ${text}`, (ctx, g, t) => {
      figure(ctx, g, hourLabel(peak.hour), `is ${people.length > 1 ? 'your' : 'the'} busiest hour`, text);
      const box = { ...ART, h: 590 };
      paintBars(ctx, data.timeline.hourly.map((h) => h.count), box, (i) => (i === peak.hour ? g.fg : g.faint), t);
      [0, 6, 12, 18].forEach((h) => write(ctx, hourLabel(h), box.x + (h / 24) * box.w + 4, box.y + box.h + 56, { size: 32, color: g.sub }));
    });
  }

  /* The biggest day. A record only counts if it stands out from an ordinary one. */
  const top = ins.busiest_days[0];
  const usual = Math.round(ins.time_of_day.messages_per_active_day);
  if (top && s.n > 6 && top.count >= 5 && top.count > usual * 1.2) {
    const at = parseDay(top.date);
    const days = sliceDays(s, at - 24 * DAY, at + 24 * DAY);
    const text = `${s.peaks > 1 ? `The first of ${s.peaks} days that busy was ${longDate(at)}` : longDate(at)}. A normal day has ${plural(usual, 'message')}.`;
    add('day', 'sand', `${plural(top.count, 'message')} in one day. ${text}`, (ctx, g, t) => {
      figure(ctx, g, t < 0.7 ? count(top.count, t) : top.count.toLocaleString(), top.count === 1 ? 'message in one day' : 'messages in one day', text);
      paintBars(ctx, days.map((d) => d.count), ART, (i) => (days[i].count === top.count ? g.fg : g.faint), t);
    });
  }

  /* The longest streak, a square a day. */
  if (w.max_streak > 2 && w.streak_start && w.streak_end) {
    const run = sliceDays(s, parseDay(w.streak_start), parseDay(w.streak_end)).map((d) => d.count);
    const most = Math.max(...run);
    const text = `Every day from ${w.streak_start} to ${w.streak_end}.`;
    add('streak', 'green', `${w.max_streak} days in a row. ${text}`, (ctx, g, t) => {
      figure(ctx, g, count(w.max_streak, t), 'days in a row', text);
      let cols = 5;
      while ((INNER / cols) * Math.ceil(run.length / cols) > ART.h) cols++;
      const cell = INNER / cols;
      const top = ART.y + ART.h - cell * Math.ceil(run.length / cols);
      run.forEach((v, i) => {
        const on = phase(t, (i / run.length) * 0.7, 0.3);
        ctx.globalAlpha = (0.32 + 0.68 * (v / most)) * on;
        bar(ctx, PAD + (i % cols) * cell, top + Math.floor(i / cols) * cell, cell * 0.86, cell * 0.86, g.fg, cell * 0.2);
      });
      ctx.globalAlpha = 1;
    });
  }

  /* The longest silence. */
  const silence = ins.conversations.longest_silence;
  const empty = emptyDays(s, silence);
  if (silence.days >= 2 && empty.n) {
    const from = s.start + empty.start * DAY;
    const pad = Math.max(12, Math.round(empty.n * 0.9));
    const days = sliceDays(s, from - pad * DAY, from + (empty.n - 1 + pad) * DAY).map((d) => d.count);
    const lead = Math.min(pad, empty.start);
    const [big] = formatGap(silence.days).split(' ');
    const text = `The longest gap between two messages.${silence.ended ? ` It ended on ${silence.ended}.` : ''}`;
    add('silence', 'ink', `${big} days of silence. ${text}`, (ctx, g, t) => {
      figure(ctx, g, big, 'days of silence', text);
      const bars = thin(days, 90);
      const slot = INNER / bars.length;
      const k = bars.length / days.length;
      paintBars(ctx, bars, ART, () => g.faint, t);
      const on = phase(t, 0.35, 0.6);
      bar(ctx, PAD + lead * k * slot, ART.y + ART.h - 16, empty.n * k * slot * on, 16, g.fg);
    });
  }

  /* The word. */
  const word = data.words.overall.find((x) => !isNameWord(x.word));
  if (word && word.count > 2) {
    const hit = searchIndex(data.word_index, word.word);
    const by = hit.kind === 'result' ? hit.result.by_sender : [];
    const line = `“${word.word}”`;
    const text = `Said ${plural(word.count, 'time')}${by.length > 1 ? '' : by.length && people.length > 1 ? `, always by ${label(by[0].sender)}` : ''}.`;
    add('word', 'orange', `The most used word is ${line}. ${text}`, (ctx, g, t) => {
      write(ctx, 'The most used word', PAD, 190, { size: 50, color: g.sub, weight: 600 });
      const size = write(ctx, line, PAD - 6, 470, { size: 300, color: g.fg, weight: 700, max: INNER });
      write(ctx, text, PAD, 470 + size * 0.2 + 70, { size: 50, color: g.fg, weight: 600, max: INNER });
      if (by.length > 1) ranks(ctx, g, by.slice(0, 4).map((p) => ({ name: p.sender, value: p.count, show: p.count.toLocaleString() })), t);
      else {
        const more = data.words.overall.filter((x) => !isNameWord(x.word)).slice(0, 8);
        paintBars(ctx, more.map((x) => x.count), ART, (i) => (i ? g.faint : g.fg), t);
      }
    });
  }

  /* The emoji. */
  const [face, ...others] = data.emojis.overall;
  if (face && face.count > 2) {
    const text = `Sent ${plural(face.count, 'time')}.`;
    add('emoji', 'sand', `The most used emoji is ${face.emoji}. ${text}`, (ctx, g, t) => {
      write(ctx, 'The most used emoji', PAD, 190, { size: 50, color: g.sub, weight: 600 });
      const size = 520 * (0.82 + 0.18 * phase(t, 0, 0.5));
      ctx.font = `${size}px ${'"Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif'}`;
      ctx.letterSpacing = '0em';
      ctx.fillStyle = g.fg;
      ctx.textAlign = 'center';
      ctx.fillText(face.emoji, CARD_W / 2, 560 + size * 0.42);
      write(ctx, plural(face.count, 'time'), CARD_W / 2, 1090, { size: 110, color: g.fg, weight: 700, align: 'center', max: INNER });
      const row = others.slice(0, 4);
      row.forEach((e, i) => {
        const x = PAD + (INNER / row.length) * (i + 0.5);
        ctx.globalAlpha = phase(t, 0.3 + i * 0.1, 0.4);
        ctx.font = '130px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif';
        ctx.letterSpacing = '0em';
        ctx.fillStyle = g.fg;
        ctx.textAlign = 'center';
        ctx.fillText(e.emoji, x, 1440);
        write(ctx, e.count.toLocaleString(), x, 1540, { size: 46, color: g.fg, weight: 600, align: 'center' });
      });
      ctx.globalAlpha = 1;
    });
  }

  /* Where it started. */
  if (w.first_msg) {
    const quote = scrub(w.first_msg);
    add('first', 'green', `The first message. “${quote}” ${label(w.first_sender)}, ${w.first_date}`, (ctx, g, t) => {
      write(ctx, 'The first message', PAD, 190, { size: 50, color: g.sub, weight: 600 });
      // Set as the message it was, in a bubble that slides up into the middle.
      const on = phase(t, 0, 0.6);
      const inner = INNER - 120;
      let size = 150;
      let lines = linesOf(ctx, quote, size, 700, inner);
      while (lines.length * size * 1.1 > 860 && size > 52) lines = linesOf(ctx, quote, (size -= 6), 700, inner);
      const most = Math.floor(860 / (size * 1.1));
      if (lines.length > most) lines = [...lines.slice(0, most - 1), `${lines[most - 1].replace(/[\s,.]+$/, '')}…`];
      const w2 = Math.max(...lines.map((l) => widthOf(ctx, l, size, 700))) + 120;
      const h = lines.length * size * 1.1 + 116;
      const y = Math.max(300, 960 - h / 2) + 60 * (1 - on);
      ctx.globalAlpha = on;
      ctx.fillStyle = g.fg;
      ctx.beginPath();
      ctx.roundRect(PAD, y, w2, h, [70, 70, 70, 14]);
      ctx.fill();
      lines.forEach((l, i) => write(ctx, l, PAD + 60, y + 58 + size * (0.86 + i * 1.1), { size, color: g.bg, weight: 700 }));
      write(ctx, label(w.first_sender), PAD, y + h + 88, { size: 56, color: g.fg, weight: 600, max: INNER });
      write(ctx, w.first_date, PAD, y + h + 152, { size: 46, color: g.sub });
      ctx.globalAlpha = 1;
    });
  }
  return cards;
}
