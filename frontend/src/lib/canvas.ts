/*
 * Pictures people save: the summary card and the story cards. They are drawn on a canvas, on this device, and
 * what is on the screen is the picture itself.
 */
export type Ctx = CanvasRenderingContext2D;
export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** A picture's colours. The people's match --p1 to --p6 in index.css, light and dark. */
export interface Ground {
  bg: string;
  fg: string;
  sub: string;
  /** Tracks and unlit bars. */
  faint: string;
  people: string[];
}
const LIGHT = ['#14624a', '#d66c40', '#3f6fd8', '#b0449c', '#c08a00', '#0092a8'];
const DARK = ['#2aa873', '#e8743f', '#5a8bf0', '#c566b6', '#b98608', '#00a3bb'];
/** On a coloured ground people are told apart by strength, not hue. */
const steps = (rgb: string) => [1, 0.55, 0.38, 0.28, 0.2, 0.15].map((a) => `rgb(${rgb} / ${a})`);
export const GROUNDS = {
  ink: { bg: '#14161a', fg: '#ffffff', sub: '#a9aeb6', faint: '#484d55', people: DARK },
  paper: { bg: '#ffffff', fg: '#14161a', sub: '#5f646d', faint: '#dfe0e0', people: LIGHT },
  sand: { bg: '#efefea', fg: '#14161a', sub: '#565b63', faint: '#cfd0cb', people: LIGHT },
  green: { bg: '#14624a', fg: '#ffffff', sub: '#c8e4d7', faint: '#4a8672', people: steps('255 255 255') },
  orange: { bg: '#d66c40', fg: '#14161a', sub: '#331504', faint: '#b5552d', people: steps('20 22 26') },
} satisfies Record<string, Ground>;

const SANS = '"Onest Variable", system-ui, sans-serif';

export async function loadFaces() {
  try {
    await Promise.all([400, 600, 700].map((w) => document.fonts.load(`${w} 40px ${SANS}`, 'Aa0')));
  } catch {
    // The fallback face is fine.
  }
}

export interface Type {
  size: number;
  color: string;
  weight?: number;
  align?: CanvasTextAlign;
  /** Wider text is set smaller until it fits. */
  max?: number;
}
const setFace = (ctx: Ctx, size: number, weight = 400) => {
  ctx.letterSpacing = weight >= 600 ? (size > 60 ? '-0.045em' : '-0.02em') : '-0.01em';
  ctx.font = `${weight} ${size}px ${SANS}`;
};

/** More characters than any card has room for; the rest would only take time to measure. */
const LONGEST = 300;

export function write(ctx: Ctx, text: string, x: number, y: number, o: Type) {
  text = text.slice(0, LONGEST);
  let size = o.size;
  setFace(ctx, size, o.weight);
  if (o.max) while (ctx.measureText(text).width > o.max && size > 18) setFace(ctx, (size -= 2), o.weight);
  ctx.fillStyle = o.color;
  ctx.textAlign = o.align ?? 'left';
  ctx.fillText(text, x, y);
  ctx.textAlign = 'left';
  return size;
}

export const widthOf = (ctx: Ctx, text: string, size: number, weight?: number) => {
  setFace(ctx, size, weight);
  return ctx.measureText(text).width;
};

/** Breaks text into lines no wider than `max`. A word too long for a line is broken too. */
export function linesOf(ctx: Ctx, text: string, size: number, weight: number, max: number) {
  setFace(ctx, size, weight);
  const fits = (s: string) => ctx.measureText(s).width <= max;
  const lines: string[] = [];
  let line = '';
  text = text.slice(0, LONGEST);
  // A space or a hyphen can end a line.
  for (let word of text.split(/\s+|(?<=\p{L}-)(?=\p{L})/u)) {
    const joined = /\p{L}-$/u.test(line) ? line + word : `${line} ${word}`;
    if (line && fits(joined)) {
      line = joined;
      continue;
    }
    if (line) lines.push(line);
    while (!fits(word)) {
      const chars = [...word];
      let n = chars.length - 1;
      while (n > 1 && !fits(chars.slice(0, n).join(''))) n--;
      lines.push(chars.slice(0, n).join(''));
      word = chars.slice(n).join('');
    }
    line = word;
  }
  if (line) lines.push(line);
  return lines;
}

/** Sets text in the largest size that takes no more than `most` lines. `y` is the first baseline's top; returns the bottom. */
export function writeBlock(ctx: Ctx, text: string, x: number, y: number, o: Type & { max: number; most: number; least?: number; leading?: number }) {
  let size = o.size;
  const least = o.least ?? 44;
  const weight = o.weight ?? 700;
  let lines = linesOf(ctx, text, size, weight, o.max);
  const whole = () => text.split(/\s+|(?<=\p{L}-)(?=\p{L})/u).every((word) => widthOf(ctx, word, size, weight) <= o.max);
  while ((lines.length > o.most || !whole()) && size > least) lines = linesOf(ctx, text, (size -= 4), weight, o.max);
  if (lines.length > o.most) {
    lines = lines.slice(0, o.most);
    lines[o.most - 1] = `${lines[o.most - 1].replace(/[\s,.]+$/, '')}…`;
  }
  const step = size * (o.leading ?? 1.06);
  lines.forEach((l, i) => write(ctx, l, x, y + size * 0.78 + i * step, { size, color: o.color, weight }));
  return y + size * 0.78 + (lines.length - 1) * step + size * 0.22;
}

export function bar(ctx: Ctx, x: number, y: number, w: number, h: number, color: string, r = 8) {
  if (h <= 0 || w <= 0) return;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, Math.min(r, w / 2, h / 2));
  ctx.fill();
}

const clamp = (n: number) => Math.min(1, Math.max(0, n));
/** How far along one part of an animation is: `t` runs 0 to 1, the part from `from` for `long`. Starts fast, settles. */
export const phase = (t: number, from: number, long: number) => 1 - Math.pow(1 - clamp((t - from) / long), 4);

/** Stacked bars over time, each person's part in their colour. */
export function paintStack(ctx: Ctx, counts: number[][], box: Box, colors: string[], t = 1) {
  const n = counts.length;
  const max = Math.max(...counts.map((c) => c.reduce((a, b) => a + b, 0)), 1);
  const slot = box.w / n;
  const w = Math.min(slot * 0.68, 120);
  counts.forEach((c, i) => {
    const grow = phase(t, (i / n) * 0.45, 0.5);
    let y = box.y + box.h;
    c.forEach((v, k) => {
      const h = (v / max) * box.h * grow;
      if (h < 0.5) return;
      y -= h;
      const gap = h > 12 ? 4 : 0;
      bar(ctx, box.x + i * slot + (slot - w) / 2, y, w, h - gap, colors[Math.min(k, colors.length - 1)], w / 4);
    });
  });
}

/** Plain bars, with some of them lit. */
export function paintBars(ctx: Ctx, values: number[], box: Box, color: (i: number) => string, t = 1) {
  const max = Math.max(...values, 1);
  const slot = box.w / values.length;
  const w = slot * (slot > 30 ? 0.72 : 0.78);
  values.forEach((v, i) => {
    const h = v ? Math.max(4, (v / max) * box.h * phase(t, (i / values.length) * 0.45, 0.5)) : 0;
    bar(ctx, box.x + i * slot + (slot - w) / 2, box.y + box.h - h, w, h, color(i), w / 4);
  });
}

/** The mark and the name, on one line. `y` is the text's baseline. */
export function paintMark(ctx: Ctx, x: number, y: number, g: Ground, size = 34) {
  const s = size * 1.25;
  const top = y - size * 0.36 - s / 2;
  bar(ctx, x, top, s, s, g.fg, s * 0.3);
  const k = s / 26;
  for (const [bx, by, h] of [
    [6, 12, 8],
    [11.3, 6, 14],
    [16.6, 9.5, 10.5],
  ])
    bar(ctx, x + bx * k, top + by * k, 3.4 * k, h * k, g.bg, 2 * k);
  write(ctx, 'ConvoMetrics', x + s + size * 0.42, y, { size, color: g.fg, weight: 600 });
}

export function canvasOf(w: number, h: number): [HTMLCanvasElement, Ctx] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')!];
}

export const toPng = (canvas: HTMLCanvasElement) =>
  new Promise<Blob>((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('The picture could not be made.'))), 'image/png'));

export function savePng(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 2000);
}

/** True where the system share sheet takes pictures, which in practice is phones and tablets. */
export function canShareFiles(): boolean {
  try {
    return window.matchMedia('(pointer: coarse)').matches && !!navigator.canShare?.({ files: [new File([''], 'a.png', { type: 'image/png' })] });
  } catch {
    return false;
  }
}

/** Opens the share sheet. Throws if the system turns the picture down; closing the sheet is not a failure. */
export async function sharePng(blob: Blob, name: string) {
  try {
    await navigator.share({ files: [new File([blob], name, { type: 'image/png' })] });
  } catch (e) {
    if (!(e instanceof DOMException && e.name === 'AbortError')) throw e;
  }
}
