/*
 * Pictures people save: the tide card and the story moments, painted on a canvas with the same arithmetic
 * and the same paths as the drawings on screen. Everything is made on the device.
 */
import { plural } from './format';
import { dayLines, monthName, niceStep, resampleTide, seriesOf, shortDate, streamShape, TideDay, tideScale, waterPath } from './tide';

/** Colour channels by token name, as in index.css: { '--ink': '11 37 64', ... }. */
export type Tones = Record<string, string>;
export const SERIF = '"Source Serif 4 Variable", Georgia, serif';
export const SANS = '"Schibsted Grotesk Variable", system-ui, sans-serif';

export const ink = (t: Tones, token: string, alpha = 1) => `rgb(${t[token]} / ${alpha})`;

export async function loadFaces() {
  try {
    await Promise.all([
      document.fonts.load(`italic 400 90px ${SERIF}`, 'Aa0'),
      document.fonts.load(`400 30px ${SANS}`, 'Aa0'),
      document.fonts.load(`700 30px ${SANS}`, 'Aa0'),
    ]);
  } catch {
    // The fallback faces are fine.
  }
}

type Ctx = CanvasRenderingContext2D;
type Box = { x: number; y: number; w: number; h: number };

export function write(
  ctx: Ctx,
  text: string,
  x: number,
  y: number,
  o: { size: number; color: string; water?: boolean; weight?: number; align?: CanvasTextAlign; max?: number },
) {
  let size = o.size;
  const font = () => (o.water ? `italic 400 ${size}px ${SERIF}` : `${o.weight ?? 400} ${size}px ${SANS}`);
  ctx.letterSpacing = o.weight === 700 ? '-0.04em' : '0em'; // headings are set tight, as on the page
  ctx.font = font();
  // Long names shrink to fit rather than being squeezed.
  if (o.max) while (ctx.measureText(text).width > o.max && size > 18) ctx.font = ((size -= 2), font());
  ctx.fillStyle = o.color;
  ctx.textAlign = o.align ?? 'left';
  ctx.fillText(text, x, y);
  ctx.textAlign = 'left';
  ctx.letterSpacing = '0em';
  return size;
}

/** Wraps text into lines no wider than `max`, writes them, and returns the y below the last line. */
export function writeLines(
  ctx: Ctx,
  text: string,
  x: number,
  y: number,
  o: { size: number; color: string; water?: boolean; max: number; leading?: number; most?: number },
) {
  ctx.font = o.water ? `italic 400 ${o.size}px ${SERIF}` : `400 ${o.size}px ${SANS}`;
  const lines: string[] = [];
  let line = '';
  for (const word of text.split(/\s+/)) {
    const next = line ? `${line} ${word}` : word;
    if (line && ctx.measureText(next).width > o.max) {
      lines.push(line);
      line = word;
    } else line = next;
  }
  if (line) lines.push(line);
  const shown = lines.slice(0, o.most ?? 99);
  if (shown.length < lines.length) shown[shown.length - 1] = `${shown[shown.length - 1].replace(/[\s,.]+$/, '')}…`;
  const step = o.size * (o.leading ?? 1.35);
  shown.forEach((l, i) => write(ctx, l, x, y + i * step, { size: o.size, color: o.color, water: o.water }));
  return y + shown.length * step;
}

/** The tide, filling `box`: the averaged water, every day as a line, and high water lit and optionally named. */
export function paintTide(ctx: Ctx, days: TideDay[], box: Box, t: Tones, o: { marks?: boolean; flare?: boolean; scale?: boolean; levels?: boolean } = {}) {
  const s = seriesOf(days);
  if (!s) return;
  const foot = o.scale ? 48 : 0;
  const top = o.marks ? 118 : o.flare ? 70 : 12;
  const base = box.h - foot;
  const depth = base - top;
  const points = resampleTide(s, box.w, 20);
  const m = tideScale(s, points);
  const yOf = (v: number) => base - m.share(v) * depth;
  const ys = points.map((p) => m.share(p.v) * depth);
  ctx.save();
  ctx.translate(box.x, box.y);

  const step = niceStep(m.full / 3);
  const grid = o.levels ? [1, 2, 3, 4].map((k) => k * step).filter((v) => v < m.full * 0.93) : [];
  ctx.strokeStyle = ink(t, '--ink', 0.4);
  ctx.lineWidth = 2.5;
  ctx.setLineDash([2.5, 16]);
  grid.forEach((v) => (ctx.beginPath(), ctx.moveTo(0, yOf(v)), ctx.lineTo(box.w, yOf(v)), ctx.stroke()));
  ctx.setLineDash([]);

  const lines = dayLines(s, box.w, 12);
  ctx.strokeStyle = ink(t, '--ink', 0.34);
  ctx.lineWidth = Math.min(12, Math.max(3, (box.w / s.n) * 0.2));
  lines.forEach((l) => (ctx.beginPath(), ctx.moveTo(l.x, base), ctx.lineTo(l.x, yOf(l.v)), ctx.stroke()));
  const peakX = s.n === 1 ? box.w / 2 : (s.peak / (s.n - 1)) * box.w;
  /** The mark for a line cut short, because its day runs beyond the scale. */
  const breakAt = (x: number, y: number, half: number) => {
    const gap = new Path2D(`M${x - half} ${y}l${half * 2} ${-half * 0.85}v${half}l${-half * 2} ${half * 0.85}z`);
    ctx.fillStyle = ink(t, '--paper');
    ctx.fill(gap);
    ctx.lineWidth = half / 5;
    ctx.stroke(gap);
  };
  ctx.strokeStyle = ink(t, '--ink', 0.6);
  lines.filter((l) => m.broken(l.v) && !((o.marks || o.flare) && l.x === peakX)).forEach((l) => breakAt(Math.max(15, Math.min(box.w - 15, l.x)), top + 48, 12));

  [1, 0.8, 0.6, 0.4, 0.2].forEach((f, i) => {
    const line = waterPath(points, ys, base, f);
    ctx.fillStyle = ink(t, `--d${i + 1}`);
    ctx.fill(new Path2D(`${line} L${box.w} ${base} L0 ${base} Z`));
    ctx.strokeStyle = i ? ink(t, '--ink', 0.16) : ink(t, '--ink');
    ctx.lineWidth = i ? 2 : 4.5;
    ctx.stroke(new Path2D(line));
  });
  grid.forEach((v, i) => {
    const text = `${v.toLocaleString()}${i === grid.length - 1 ? ' messages a day, on average' : ''}`;
    ctx.font = `400 25px ${SANS}`;
    const w = ctx.measureText(text).width;
    // On the left, or on the right where the high-water mark stands in the way.
    const x = (o.marks || o.flare) && peakX < 430 ? box.w - 32 - w : 32;
    ctx.fillStyle = ink(t, '--paper', 0.82);
    ctx.fillRect(x - 8, yOf(v) - 40, w + 16, 33);
    write(ctx, text, x, yOf(v) - 15, { size: 25, color: ink(t, '--muted') });
  });

  if (o.marks || o.flare) {
    const px = peakX;
    const count = s.raw[s.peak];
    const py = yOf(count);
    const flip = px > box.w - 420;
    ctx.strokeStyle = ink(t, '--ink');
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(px, base - ys[Math.round((px / box.w) * (ys.length - 1))]);
    ctx.stroke();
    if (m.broken(count)) breakAt(px, py + 68, 16);
    ctx.save();
    ctx.translate(px, py);
    if (flip) ctx.scale(-1, 1);
    ctx.scale(2.6, 2.6);
    ctx.fillStyle = ink(t, '--accent');
    ctx.fill(new Path2D('M2 -3 C 5 -13 14 -21 25 -23 C 23 -12 14 -4 2 -3 Z'));
    ctx.restore();
    ctx.beginPath();
    ctx.arc(px, py, 9, 0, Math.PI * 2);
    ctx.fillStyle = ink(t, '--sheet');
    ctx.fill();
    ctx.lineWidth = 4.5;
    ctx.stroke();
    if (o.marks) {
      const x = flip ? Math.min(box.w - 36, px - 78) : Math.max(36, px + 78);
      const align: CanvasTextAlign = flip ? 'right' : 'left';
      write(ctx, 'High water', x, py - 62, { size: 44, color: ink(t, '--ink'), water: true, align });
      write(ctx, s.peaks > 1 ? `${plural(count, 'message')} on each of ${s.peaks} days` : `${plural(count, 'message')}, ${shortDate(s.start + s.peak * 86_400_000)}`, x, py - 24, { size: 27, color: ink(t, '--muted'), align });
    }
  }
  if (o.scale) {
    const months = s.n / 30.44;
    const byYear = box.w / months < 14;
    const d0 = new Date(s.start);
    let y = d0.getUTCFullYear();
    let m = byYear ? 0 : d0.getUTCMonth();
    let free = 0;
    for (let k = 0; ; k++) {
      const a = Date.UTC(y, m, 1);
      const b = byYear ? Date.UTC(y + 1, 0, 1) : Date.UTC(y, m + 1, 1);
      if (a >= s.start + s.n * 86_400_000) break;
      const x0 = Math.max(0, ((a - s.start) / 86_400_000 / s.n) * box.w);
      const x1 = Math.min(box.w, ((b - s.start) / 86_400_000 / s.n) * box.w);
      ctx.fillStyle = k % 2 ? ink(t, '--sheet') : ink(t, '--ink');
      ctx.fillRect(x0, base + 6, x1 - x0, 10);
      const strong = m === 0 || k === 0;
      const x = Math.max(x0, 14);
      if ((strong || !byYear) && x >= free && x < box.w - 80 && (strong || months < 16)) {
        write(ctx, strong ? String(y) : monthName(m), x, base + 44, { size: 25, weight: strong ? 600 : 400, color: ink(t, strong ? '--ink' : '--muted') });
        free = x + 96;
      }
      if (byYear || m === 11) (y++, (m = 0));
      else m++;
    }
    ctx.strokeStyle = ink(t, '--ink');
    ctx.lineWidth = 1.5;
    ctx.strokeRect(0, base + 6, box.w, 10);
  }
  ctx.fillStyle = ink(t, '--ink');
  ctx.fillRect(0, base - 1, box.w, 3);
  ctx.restore();
}

/** Everyone's currents, with names where they fit. */
export function paintStream(ctx: Ctx, counts: number[][], people: { label: string; color: string }[], box: Box, t: Tones) {
  const shape = streamShape(counts, people.map((p) => p.label), box.w, box.h, 52);
  ctx.save();
  ctx.translate(box.x, box.y);
  shape.layers.forEach((d, k) => {
    ctx.fillStyle = people[k].color;
    ctx.fill(new Path2D(d));
    ctx.strokeStyle = ink(t, '--paper');
    ctx.lineWidth = 4;
    ctx.stroke(new Path2D(d));
  });
  shape.names.forEach((n) => n && write(ctx, n.text, n.x, n.y + 16, { size: 52, color: ink(t, '--on-current'), water: true, align: 'center' }));
  ctx.restore();
}

/** One broad column a person, in their colour, with their name and figure standing on it. */
export function paintPeople(ctx: Ctx, items: { label: string; value: number; color: string }[], box: Box, t: Tones) {
  const max = Math.max(...items.map((i) => i.value), 1);
  const w = box.w / items.length;
  items.forEach((p, i) => {
    const h = Math.max(6, (p.value / max) * (box.h - 210));
    const x = box.x + i * w;
    ctx.fillStyle = p.color;
    ctx.fillRect(x, box.y + box.h - h, w, h);
    const pad = i ? 40 : 84; // the first lines up with the text above
    write(ctx, p.value.toLocaleString(), x + pad, box.y + box.h - h - 76, { size: 96, color: ink(t, '--ink'), water: true, max: w - pad - 10 });
    write(ctx, p.label, x + pad, box.y + box.h - h - 26, { size: 36, color: ink(t, '--ink'), max: w - pad - 10 });
  });
}

/** Upright bars, one per value, on the foot of `box`. */
export function paintColumns(ctx: Ctx, values: number[], box: Box, color: (i: number) => string) {
  const max = Math.max(...values, 1);
  const w = box.w / values.length;
  values.forEach((v, i) => {
    const h = v ? Math.max(6, (v / max) * box.h) : 0;
    ctx.fillStyle = color(i);
    ctx.fillRect(box.x + i * w, box.y + box.h - h, Math.max(1, w - Math.min(6, w * 0.18)), h);
  });
}

/** The brand line on every picture. */
export function paintMark(ctx: Ctx, x: number, y: number, t: Tones, align: CanvasTextAlign = 'left') {
  write(ctx, 'ConvoMetrics', x, y, { size: 30, weight: 600, color: ink(t, '--ink'), align });
}

export function canvasOf(w: number, h: number): [HTMLCanvasElement, Ctx] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')!];
}

export const toPng = (canvas: HTMLCanvasElement) =>
  new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('The picture could not be made.'))), 'image/png'),
  );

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
    return (
      window.matchMedia('(pointer: coarse)').matches &&
      !!navigator.canShare?.({ files: [new File([''], 'a.png', { type: 'image/png' })] })
    );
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
