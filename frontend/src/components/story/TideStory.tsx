import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ChatAnalytics } from '../../types';
import { shortName, useNames } from '../../lib/names';
import { canShareFiles, savePng, sharePng } from '../../lib/pictures';
import { TONES } from '../../lib/tones';
import { Currents } from '../tide/Currents';
import { TideClock } from '../tide/TideClock';
import { TideCurve } from '../tide/TideCurve';
import { IconArrow, IconBack, IconClose, IconDownload, IconEye, IconEyeOff, IconShare } from '../tide/icons';
import { titleSize, whoOf } from '../../lib/who';
import { Art, Moment, momentsOf } from './moments';
import { pictureOf } from './picture';

/** Draws a moment's art, filling the bottom of the screen edge to edge. */
const ArtView: React.FC<{ art: Art }> = ({ art }) => {
  switch (art.kind) {
    case 'tide':
      return <TideCurve days={art.days} height="fill" alive marks={false} flare={art.flare} levels={art.levels} scale={false} label={art.label} />;
    case 'stream':
      return <StreamArt art={art} />;
    case 'dial':
      return (
        <div className="h-full flex items-center px-5 md:px-0 pb-28 md:pb-24">
          <TideClock hourly={art.hourly} label={art.label} centre="share" className="!aspect-auto w-full h-full max-h-[36rem]" />
        </div>
      );
    case 'columns': {
      const max = Math.max(...art.values, 1);
      return (
        <div role="img" aria-label={art.label} className="h-full flex items-end gap-px md:gap-[3px]">
          {art.values.map((v, i) => (
            <span
              key={i}
              className="column-in flex-1 bg-d4"
              style={{ height: `${Math.max(2, (v / max) * 100)}%`, animationDelay: `${Math.min(900, i * (900 / art.values.length))}ms` }}
            />
          ))}
        </div>
      );
    }
    case 'people': {
      const max = Math.max(...art.items.map((p) => p.count), 1);
      return (
        <ul aria-label={art.label} className="h-full pb-24 box-border">
          <li className="h-full flex border-b-2 border-ink">
            {art.items.map((p, i) => (
              <span key={p.name} className="flex-1 min-w-0 h-full flex flex-col justify-end">
                <span
                  className={`${i ? 'pl-3 pr-1 md:px-10' : 'pl-5 pr-1 md:pl-[max(2.5rem,calc((100vw-76rem)/2+2.5rem))]'} pb-2 leading-tight`}
                >
                  <span className={"water block text-5xl md:text-6xl"}>{p.count.toLocaleString()}</span>
                  <span className="block line-clamp-2 [overflow-wrap:anywhere]">{shortName(p.label)}</span>
                </span>
                <span
                  className="column-in block w-full shrink"
                  style={{ height: `calc(${(p.count / max) * 100}% - ${(p.count / max) * 5.5}rem)`, minHeight: 3, backgroundColor: `rgb(var(${p.token}))`, animationDelay: `${i * 90}ms` }}
                />
              </span>
            ))}
          </li>
        </ul>
      );
    }
    case 'emoji':
      return (
        <ul className="h-full flex items-center justify-around px-3 pb-28 md:pb-8 max-w-4xl mx-auto">
          {art.items.map((e) => (
            <li key={e.emoji} className="text-center">
              <span className="block text-[clamp(2.75rem,13vw,5.5rem)] leading-none">{e.emoji}</span>
              <span className="block mt-3 water text-2xl">{e.count.toLocaleString()}</span>
            </li>
          ))}
        </ul>
      );
  }
};

const StreamArt: React.FC<{ art: Extract<Art, { kind: 'stream' }> }> = ({ art }) => {
  const box = useRef<HTMLDivElement>(null);
  const [h, setH] = useState(0);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const read = () => setH(el.clientHeight);
    read();
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const people = useMemo(() => art.people.map((p) => ({ name: p.name, label: p.label, color: `rgb(var(${p.token}))` })), [art]);
  const periods = useMemo(() => art.counts.map((counts, i) => ({ label: art.labels[i], counts })), [art]);
  return (
    <div ref={box} className="h-full pb-28 box-border">
      {h > 160 && <Currents people={people} periods={periods} height={h - 112} inset={20} label={art.label} />}
    </div>
  );
};

/**
 * The moments: a chat's biggest readings, one screen each, before the report. Step with a tap, a swipe
 * or the arrow keys; leave at any point.
 */
export const TideStory: React.FC<{ data: ChatAnalytics; onClose: () => void }> = ({ data, onClose }) => {
  const names = useNames();
  const touch = useMemo(() => window.matchMedia('(pointer: coarse)').matches, []);
  const reduce = useReducedMotion();
  const [index, setIndex] = useState(0);
  const [dir, setDir] = useState(1);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState('');
  const ref = useRef<HTMLDivElement>(null);
  const next = useRef<HTMLButtonElement>(null);
  const made = useRef<{ of: Moment; blob: Blob }>();
  const moments = useMemo<Moment[]>(() => momentsOf(data, names), [data, names]);
  const count = moments.length;
  const m = moments[Math.min(index, count - 1)];
  const last = index >= count - 1;
  const beside = m?.art.kind === 'dial'; // on wide screens the dial stands beside its words

  const go = useCallback(
    (by: number) => {
      if (index + by >= count) return onClose();
      if (index + by < 0) return;
      // Back switches off on the first screen, so the keyboard moves to Next.
      if (index + by === 0 && by < 0) next.current?.focus({ preventScroll: true });
      setDir(by);
      setNote('');
      setIndex(index + by);
    },
    [index, count, onClose],
  );

  const goRef = useRef(go);
  goRef.current = go;
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    ref.current?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => {
      const onButton = (e.target as HTMLElement).closest?.('button');
      if (e.key === 'Escape') closeRef.current();
      else if (e.key === 'ArrowRight' || (e.key === ' ' && !onButton)) (e.preventDefault(), goRef.current(1));
      else if (e.key === 'ArrowLeft') (e.preventDefault(), goRef.current(-1));
      else if (e.key === 'Tab' && ref.current) {
        // Keep focus inside while the story covers the page.
        const f = [...ref.current.querySelectorAll<HTMLElement>('button:not(:disabled)')];
        const at = f.indexOf(document.activeElement as HTMLElement);
        if (e.shiftKey ? at <= 0 : at === f.length - 1) {
          e.preventDefault();
          f[e.shiftKey ? f.length - 1 : 0]?.focus();
        }
      }
    };
    document.addEventListener('keydown', onKey);
    const root = document.documentElement;
    const overflow = root.style.overflow;
    root.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      root.style.overflow = overflow;
      before?.focus?.({ preventScroll: true });
    };
  }, []);

  if (!m) return null;

  const sheet = canShareFiles();
  const make = async (share: boolean) => {
    setBusy(true);
    setNote('');
    try {
      // Kept, so a second try goes straight to the share sheet.
      if (made.current?.of !== m) made.current = { of: m, blob: await pictureOf(m) };
      const { blob } = made.current;
      const file = `convometrics-${m.id}.png`;
      if (share) await sharePng(blob, file);
      else {
        savePng(blob, file);
        setNote('Saved to your device');
      }
    } catch {
      setNote(share ? 'Couldn’t share this picture. Try again or save it.' : 'Couldn’t save this picture. Try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      ref={ref}
      role="dialog"
      aria-modal="true"
      aria-label={`The moments of ${whoOf(data, names)}`}
      tabIndex={-1}
      className="fixed inset-0 z-50 outline-none overflow-hidden fade-calm transition-colors duration-500 bg-paper text-ink"
      data-tone={m.tone}
      style={TONES[m.tone] as React.CSSProperties}
    >
      <div className="h-full flex flex-col">
        <div className="wrap relative z-20 pt-[max(0.75rem,env(safe-area-inset-top))]">
          <div className="flex gap-1.5" aria-hidden="true">
            {moments.map((x, i) => (
              <span key={x.id} className="h-[3px] flex-1 bg-ink/20 overflow-hidden">
                <span className="block h-full bg-ink origin-left fade-calm transition-transform duration-300 ease-fluid" style={{ transform: `scaleX(${i <= index ? 1 : 0})` }} />
              </span>
            ))}
          </div>
          <div className="mt-1.5 -mx-3 flex items-center justify-between">
            <button onClick={() => names.setHidden(!names.hidden)} aria-pressed={names.hidden} className="chip story-chip gap-2 min-h-[2.75rem]">
              {names.hidden ? <IconEyeOff className="w-[1.125rem] h-[1.125rem]" /> : <IconEye className="w-[1.125rem] h-[1.125rem]" />}
              {names.hidden ? 'Show names' : 'Hide names'}
            </button>
            <button onClick={onClose} className="chip story-chip gap-2 min-h-[2.75rem]">
              Skip to the report
              <IconClose className="w-[1.125rem] h-[1.125rem]" />
            </button>
          </div>
        </div>

        <p className="sr-only" aria-live="polite">
          {[`${index + 1} of ${count}`, m.title, m.quote ?? m.figure, m.unit, m.text].filter(Boolean).join('. ')}
        </p>
        <div className="relative flex-1 min-h-0" data-moment={m.id} data-count={count}>
          <AnimatePresence initial={false} custom={dir}>
            <motion.section
              key={m.id}
              custom={dir}
              variants={{
                enter: (d: number) => (reduce ? { opacity: 0 } : { opacity: 0, x: d * 90 }),
                center: { opacity: 1, x: 0 },
                exit: (d: number) => (reduce ? { opacity: 0 } : { opacity: 0, x: d * -90, transition: { duration: 0.18 } }),
              }}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{ duration: reduce ? 0.15 : 0.45, ease: [0.22, 1, 0.36, 1] }}
              drag={reduce || !touch ? false : 'x'}
              dragConstraints={{ left: 0, right: 0 }}
              dragElastic={0.16}
              onDragEnd={(_, i) => {
                if (i.offset.x < -60 || i.velocity.x < -450) go(1);
                else if (i.offset.x > 60 || i.velocity.x > 450) go(-1);
              }}
              onTap={(e) => {
                // A mouse has the buttons and may be selecting text; a finger taps through.
                const { clientX: x, pointerType } = e as PointerEvent;
                if (typeof x === 'number' && pointerType !== 'mouse') go(x < window.innerWidth * 0.28 ? -1 : 1);
              }}
              aria-label={`${index + 1} of ${count}`}
              className={`absolute inset-0 flex flex-col touch-pan-y ${touch ? 'select-none cursor-pointer' : ''} ${beside ? 'md:wrap md:grid md:grid-cols-2 md:gap-x-10' : ''}`}
            >
              <div className={`shrink-0 pt-3 md:pt-8 ${beside ? 'wrap md:!px-0' : 'wrap md:grid md:grid-cols-[1fr_minmax(0,24rem)] md:gap-x-16 md:items-end'}`}>
                <div className="min-w-0">
                  <h2
                    className={m.id === 'chart' ? 'water leading-[1.02] break-words line-clamp-3 pb-[0.08em]' : 'title text-[1.75rem] md:text-[2.5rem]'}
                    style={m.id === 'chart' ? { fontSize: titleSize(m.title) } : undefined}
                  >
                    {m.title}
                  </h2>
                  {m.quote && (
                    <blockquote
                      className="water mt-6 md:mt-8 pb-2 leading-[1.06] break-words line-clamp-5"
                      style={{ fontSize: m.quote.length < 26 ? 'clamp(3.25rem, 15vw, 7rem)' : m.quote.length > 60 ? 'min(clamp(1.75rem, 7.5vw, 3.5rem), 6svh)' : `min(${beside ? 'clamp(2.25rem, 10vw, 4rem)' : 'clamp(2.25rem, 10vw, 4.75rem)'}, 9svh)` }}
                    >{m.quote}</blockquote>
                  )}
                  {m.figure && (
                    <p>
                      <span
                        className={`block leading-[0.92] whitespace-nowrap ${m.id === 'emoji' ? 'mt-6 mb-5 !leading-none' : `water tracking-[-0.035em] ${m.figure.startsWith('“') ? 'mt-7 pb-[0.14em]' : 'mt-1'}`}`}
                        style={{ fontSize: `min(${m.id === 'chart' ? 24 : 46}vw, ${m.id === 'chart' ? 20 : m.id === 'emoji' ? 20 : 27}svh, ${Math.round(168 / Math.max(3, m.figure.length))}vw, 15rem)` }}
                      >
                        {m.figure}
                      </span>
                      {m.unit && <span className="block text-xl md:text-2xl mt-2">{m.unit}</span>}
                    </p>
                  )}
                </div>
                <p className="mt-4 md:mb-2 text-[1.0625rem] md:text-xl leading-relaxed text-muted max-w-[26rem]">{m.text}</p>
              </div>
              <div className="flex-1 min-h-0 mt-4">
                <ArtView art={m.art} />
              </div>
            </motion.section>
          </AnimatePresence>
        </div>

        <div className="absolute inset-x-0 bottom-0 z-20 pointer-events-none">
          {/* What just happened, or what this picture will carry, above the controls. */}
          <div className="wrap flex justify-center sm:justify-start">
            <p role="status" className={note || (m.verbatim && names.hidden) ? 'fade-in rounded-full bg-ink text-paper px-4 py-2 text-sm' : 'sr-only'}>
              {note || (m.verbatim && names.hidden ? 'Names are hidden. The message itself stays in the picture.' : '')}
            </p>
          </div>
          <div className="wrap flex items-center gap-2.5 pt-3 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
            <button onClick={() => go(-1)} disabled={index === 0} aria-label="Back" className="btn story-btn pointer-events-auto !px-0 w-[3.25rem] h-[3.25rem]">
              <IconBack />
            </button>
            {sheet && (
              <button onClick={() => make(true)} disabled={busy} className="btn story-btn btn-lg !gap-1.5 whitespace-nowrap pointer-events-auto">
                <IconShare />
                Share
              </button>
            )}
            <button
              onClick={() => make(false)}
              disabled={busy}
              aria-label="Save picture"
              className={`btn story-btn whitespace-nowrap pointer-events-auto ${sheet ? '!px-0 w-[3.25rem] h-[3.25rem]' : 'btn-lg !gap-1.5'}`}
            >
              <IconDownload />
              {!sheet && (
                <span>
                  Save<span className="hidden sm:inline"> picture</span>
                </span>
              )}
            </button>
            <button ref={next} onClick={() => go(1)} className="btn-solid story-next btn-lg pointer-events-auto whitespace-nowrap grow sm:grow-0 sm:ml-auto sm:min-w-[11rem]">
              {last ? 'See the full report' : 'Next'}
              <IconArrow />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
