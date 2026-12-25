import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ChatAnalytics } from '../../types';
import { canShareFiles, canvasOf, loadFaces, savePng, sharePng, toPng } from '../../lib/canvas';
import { reducedMotion } from '../../lib/motion';
import { chord, cue, useSound } from '../../lib/sound';
import { useNames } from '../../lib/names';
import { whoOf } from '../../lib/who';
import { IconBack, IconClose, IconDownload, IconEye, IconEyeOff, IconNext, IconPause, IconPlay, IconSave, IconSound } from '../icons';
import { Card, CARD_H, CARD_W, cardsOf } from './cards';

const ENTER = 1400; // how long a card takes to draw itself
const STAY = 6500; // how long it stays up

/** One card, drawn at its real size and scaled to fit. */
export const CardCanvas: React.FC<{ card: Card; scale?: number; animate?: boolean; className?: string }> = ({ card, scale = 1, animate, className = '' }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const ctx = ref.current?.getContext('2d');
    if (!ctx) return;
    let frame = 0;
    let live = true;
    const draw = (t: number) => {
      ctx.setTransform(scale, 0, 0, scale, 0, 0);
      card.paint(ctx, t);
    };
    const start = () => {
      if (!live) return;
      if (!animate || reducedMotion()) return draw(1);
      const from = performance.now();
      const step = (now: number) => {
        const t = Math.min(1, Math.max(0, (now - from) / ENTER));
        draw(t);
        if (t < 1 && live) frame = requestAnimationFrame(step);
      };
      frame = requestAnimationFrame(step);
    };
    draw(animate && !reducedMotion() ? 0 : 1);
    loadFaces().then(start);
    return () => {
      live = false;
      cancelAnimationFrame(frame);
    };
  }, [card, scale, animate]);
  return <canvas ref={ref} width={CARD_W * scale} height={CARD_H * scale} role="img" aria-label={card.say} className={`block w-full h-auto ${className}`} />;
};

/** The cards one at a time, full screen. They play on their own; a tap, a key or a swipe steps through them. */
export const Viewer: React.FC<{ data: ChatAnalytics; from: number; onClose: () => void }> = ({ data, from, onClose }) => {
  const names = useNames();
  const [index, setIndex] = useState(from);
  const [playing, setPlaying] = useState(() => !reducedMotion());
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState('');
  const root = useRef<HTMLDivElement>(null);
  const made = useRef<{ of: Card; blob: Blob }>();
  const press = useRef<{ x: number; y: number } | null>(null);
  const cards = useMemo(() => cardsOf(data, names), [data, names]);
  const count = cards.length;
  const at = Math.min(index, count - 1);
  const card = cards[at];
  const last = at === count - 1;
  const sheet = useMemo(canShareFiles, []);

  const [sound, toggleSound] = useSound();
  useEffect(() => {
    if (card) chord(at);
  }, [at]); // eslint-disable-line react-hooks/exhaustive-deps

  const go = useCallback(
    (by: number) => {
      setNote('');
      setIndex((i) => Math.max(0, Math.min(count - 1, i + by)));
    },
    [count],
  );
  const latest = useRef({ go, onClose });
  latest.current = { go, onClose };

  useEffect(() => {
    root.current?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => {
      const onButton = (e.target as HTMLElement).closest?.('button');
      if (e.key === 'Escape') latest.current.onClose();
      else if (e.key === 'ArrowRight') (e.preventDefault(), latest.current.go(1));
      else if (e.key === 'ArrowLeft') (e.preventDefault(), latest.current.go(-1));
      else if (e.key === ' ' && !onButton) (e.preventDefault(), setPlaying((p) => !p));
      else if (e.key === 'Tab' && root.current) {
        // Keep focus inside while the cards cover the page.
        const f = [...root.current.querySelectorAll<HTMLElement>('button:not(:disabled)')].filter((b) => b.offsetParent);
        const k = f.indexOf(document.activeElement as HTMLElement);
        if (e.shiftKey ? k <= 0 : k < 0 || k === f.length - 1) {
          e.preventDefault();
          f[e.shiftKey ? f.length - 1 : 0]?.focus();
        }
      }
    };
    document.addEventListener('keydown', onKey);
    const html = document.documentElement;
    const overflow = html.style.overflow;
    html.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      html.style.overflow = overflow;
    };
  }, []);

  if (!card) return null;

  const make = async (share: boolean) => {
    setBusy(true);
    setPlaying(false);
    setNote('');
    try {
      // Kept, so a second try goes straight to the share sheet.
      if (made.current?.of !== card) {
        await loadFaces();
        const [canvas, ctx] = canvasOf(CARD_W, CARD_H);
        card.paint(ctx, 1);
        made.current = { of: card, blob: await toPng(canvas) };
      }
      const file = `convometrics-${card.id}.png`;
      if (share) await sharePng(made.current.blob, file);
      else {
        savePng(made.current.blob, file);
        cue('saved');
        setNote('Saved to your device');
      }
    } catch {
      cue('sorry');
      setNote(share ? 'Couldn’t share this card. Try again or save it.' : 'Couldn’t save this card. Try again.');
    } finally {
      setBusy(false);
    }
  };

  const round = 'grid place-items-center w-12 h-12 rounded-full bg-white/10 text-white transition-colors hover:bg-white/20 aria-disabled:opacity-30 aria-disabled:hover:bg-white/10 aria-disabled:cursor-default'; // still focusable at the ends, so focus isn't dropped
  const pill = 'inline-flex items-center justify-center gap-2 h-12 rounded-xl px-4 font-semibold whitespace-nowrap transition-colors disabled:opacity-50';

  return (
    <div
      ref={root}
      role="dialog"
      aria-modal="true"
      aria-label={`${whoOf(data, names)} as a story`}
      tabIndex={-1}
      data-story={card.id}
      className="viewer fixed inset-0 z-50 outline-none bg-[#0b0c0e] text-white flex items-center justify-center gap-5 md:gap-8 fade-in"
    >
      <p className="sr-only" aria-live="polite">
        Card {at + 1} of {count}. {card.say}
      </p>
      <button className={`viewer-step left-3 ${round}`} aria-label="Previous card" aria-disabled={at === 0} onClick={() => go(-1)}>
        <IconBack />
      </button>

      <div className="viewer-stage">
        <div aria-hidden="true" className="flex gap-1">
          {cards.map((c, i) => (
            <span key={c.id} className="h-[3px] flex-1 rounded-full bg-white/25 overflow-hidden">
              <span
                key={i === at ? `${c.id}-on` : c.id}
                className={`block h-full bg-white ${i === at && playing ? 'timer' : ''}`}
                style={i === at && playing ? { animationDuration: `${STAY}ms` } : { transform: `scaleX(${i <= at ? 1 : 0})`, transformOrigin: 'left' }}
                onAnimationEnd={() => (last ? setPlaying(false) : go(1))}
              />
            </span>
          ))}
        </div>
        <div className="flex items-center justify-between py-1.5 -mx-1.5">
          <span className="flex">
            <button className="grid place-items-center w-11 h-11 rounded-lg text-white/85 hover:text-white" aria-label={playing ? 'Pause' : 'Play'} onClick={() => setPlaying(!playing)}>
              {playing ? <IconPause /> : <IconPlay />}
            </button>
            <button className="grid place-items-center w-11 h-11 rounded-lg text-white/85 hover:text-white" aria-label={sound ? 'Turn sound off' : 'Turn sound on'} onClick={toggleSound}>
              <IconSound on={sound} />
            </button>
          </span>
          <button className="inline-flex items-center gap-2 h-11 px-1.5 rounded-lg text-[0.9375rem] font-medium whitespace-nowrap text-white/85 hover:text-white" aria-pressed={names.hidden} onClick={() => names.setHidden(!names.hidden)}>
            {names.hidden ? <IconEyeOff className="w-[18px] h-[18px]" /> : <IconEye className="w-[18px] h-[18px]" />}
            {names.hidden ? 'Show names' : 'Hide names'}
          </button>
          <button className="inline-flex items-center gap-2 h-11 px-1.5 rounded-lg text-[0.9375rem] font-medium text-white/85 hover:text-white" onClick={onClose}>
            Close
            <IconClose className="w-[18px] h-[18px]" />
          </button>
        </div>

        <div
          key={card.id}
          className="viewer-card card-in rounded-2xl overflow-hidden touch-pan-y select-none cursor-pointer"
          onPointerDown={(e) => (press.current = { x: e.clientX, y: e.clientY })}
          onPointerCancel={() => (press.current = null)}
          onPointerUp={(e) => {
            const p = press.current;
            press.current = null;
            if (!p) return;
            const dx = e.clientX - p.x;
            if (Math.abs(e.clientY - p.y) > 60 && Math.abs(dx) < 50) return;
            if (Math.abs(dx) > 45) return go(dx < 0 ? 1 : -1);
            const r = e.currentTarget.getBoundingClientRect();
            go((e.clientX - r.left) / r.width < 0.3 ? -1 : 1);
          }}
        >
          <CardCanvas card={card} animate />
        </div>

        <div className="mt-3 flex gap-2">
          {sheet && (
            <button className={`${pill} flex-1 bg-white text-[#14161a] hover:bg-white/90`} disabled={busy} onClick={() => make(true)}>
              <IconSave />
              Share
            </button>
          )}
          <button className={`${pill} flex-1 ${sheet ? 'bg-white/10 hover:bg-white/20' : 'bg-white text-[#14161a] hover:bg-white/90'}`} disabled={busy} onClick={() => make(false)}>
            <IconDownload />
            Save picture
          </button>
        </div>
        <p role="status" className="h-6 mt-1.5 text-center text-[0.875rem] text-white/80 whitespace-nowrap overflow-hidden text-ellipsis">
          {note || (card.id === 'first' && names.hidden ? 'The message itself stays in the picture' : `${at + 1} of ${count}`)}
        </p>
      </div>

      <button className={`viewer-step right-3 ${round}`} aria-label="Next card" aria-disabled={last} onClick={() => go(1)}>
        <IconNext />
      </button>
    </div>
  );
};
