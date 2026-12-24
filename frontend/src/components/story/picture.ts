import { canvasOf, ink, loadFaces, paintColumns, paintMark, paintPeople, paintStream, paintTide, toPng, write, writeLines } from '../../lib/pictures';
import { TONES } from '../../lib/tones';
import { wedge } from '../tide/TideClock';
import { Moment } from './moments';

const W = 1080;
const H = 1920;
const PAD = 84;

/** One story moment as a 1080 by 1920 picture, or a smaller copy of it. */
export async function pictureOf(m: Moment, scale = 1): Promise<Blob> {
  await loadFaces();
  const t = TONES[m.tone];
  const [canvas, ctx] = canvasOf(Math.round(W * scale), Math.round(H * scale));
  ctx.scale(scale, scale);
  const fg = ink(t, '--ink');
  const dim = ink(t, '--muted');
  ctx.fillStyle = ink(t, '--paper');
  ctx.fillRect(0, 0, W, H);

  paintMark(ctx, PAD, 150, t);
  // The chat's own name is set like its other words; a heading is upright.
  if (m.id === 'chart') write(ctx, m.title, PAD - 3, 300, { size: 96, color: fg, water: true, max: W - PAD * 2 });
  else write(ctx, m.title, PAD - 3, 292, { size: 76, color: fg, weight: 700, max: W - PAD * 2 });
  let y = 300;
  if (m.quote) {
    const size = m.quote.length < 26 ? 176 : 98;
    y = writeLines(ctx, m.quote, PAD, 360 + size, { size, color: fg, water: true, max: W - PAD * 2, leading: 1.1, most: 5 }) - size * 0.55;
  } else if (m.figure) {
    const water = m.id !== 'emoji'; // italics would slant an emoji
    const size = write(ctx, m.figure, PAD - 8, 0, { size: water ? 340 : 280, color: 'transparent', water, max: W - PAD * 2 });
    y = 330 + size * (water ? 0.86 : 1);
    write(ctx, m.figure, PAD - 8, y, { size, color: fg, water });
    if (m.unit) write(ctx, m.unit, PAD, (y += 104), { size: 52, color: fg });
  }
  writeLines(ctx, m.text, PAD, y + 82, { size: 40, color: dim, max: W - PAD * 2 - 60, leading: 1.4 });

  const { art } = m;
  if (art.kind === 'tide') paintTide(ctx, art.days, { x: 0, y: 1080, w: W, h: 840 }, t, { flare: art.flare, levels: art.levels });
  else if (art.kind === 'columns') paintColumns(ctx, art.values, { x: 0, y: 1160, w: W, h: 760 }, () => ink(t, '--d4'));
  else if (art.kind === 'people') paintPeople(ctx, art.items.map((p) => ({ label: p.label, value: p.count, color: ink(t, p.token) })), { x: 0, y: 1090, w: W, h: 830 }, t);
  else if (art.kind === 'stream')
    paintStream(ctx, art.counts, art.people.map((p) => ({ label: p.label, color: ink(t, p.token) })), { x: 0, y: 1090, w: W, h: 740 }, t);
  else if (art.kind === 'emoji') {
    const step = (W - PAD * 2) / Math.max(1, art.items.length);
    art.items.forEach((e, i) => {
      const x = PAD + step * (i + 0.5);
      write(ctx, e.emoji, x, 1560, { size: 128, color: fg, align: 'center' });
      write(ctx, e.count.toLocaleString(), x, 1650, { size: 54, color: fg, water: true, align: 'center' });
    });
  } else {
    // The dial, from the same wedges as the screen, on a 360-unit square.
    const max = Math.max(...art.hourly, 1);
    const peak = art.hourly.indexOf(max);
    ctx.save();
    ctx.translate(W / 2 - 400, 1040);
    ctx.scale(800 / 360, 800 / 360);
    art.hourly.forEach((v, h) => {
      ctx.fillStyle = h === peak ? ink(t, '--accent') : ink(t, v / max > 0.66 ? '--d5' : v / max > 0.33 ? '--d4' : '--d3');
      ctx.fill(new Path2D(wedge(h, v / max)));
    });
    ctx.strokeStyle = fg;
    for (const [from, to, w] of [[0, Math.PI, 5], [Math.PI, Math.PI * 2, 1]] as const) {
      ctx.lineWidth = w;
      ctx.beginPath();
      // Night runs over the top half, day under the bottom.
      ctx.arc(180, 180, 152, from + Math.PI, to + Math.PI);
      ctx.stroke();
    }
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.arc(180, 180, 74, 0, Math.PI * 2);
    ctx.stroke();
    const total = art.hourly.reduce((a, b) => a + b, 0) || 1;
    write(ctx, `${Math.round((max / total) * 1000) / 10}%`, 180, 186, { size: 44, color: fg, water: true, align: 'center' });
    write(ctx, 'in that hour', 180, 208, { size: 13, color: dim, align: 'center' });
    [0, 6, 12, 18].forEach((h) => {
      const a = (h / 24) * Math.PI * 2 - Math.PI / 2;
      write(ctx, String(h).padStart(2, '0'), 180 + Math.cos(a) * 172, 180 + Math.sin(a) * 172 + 5, { size: 14, color: dim, align: 'center' });
    });
    ctx.restore();
  }
  return toPng(canvas);
}
