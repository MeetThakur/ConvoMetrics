import { flushSync } from 'react-dom';
import { RefObject, useEffect, useLayoutEffect, useRef, useState } from 'react';

export const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
/** For scrolls started in code, which don't heed the stylesheet's reduced-motion rule. */
export const scrollStyle = (): ScrollBehavior => (reducedMotion() ? 'auto' : 'smooth');

let latest: ViewTransition | null = null;
/**
 * Changes the page with a transition between the two pictures of it, where the browser can. `kind` picks the
 * transition in index.css: `open` grows the report out of the start page, `theme` fades one set of colours into the other.
 * Resolves once the change is made, which is before the transition has finished.
 */
export async function glide(kind: 'open' | 'theme', change: () => void) {
  const root = document.documentElement;
  if (reducedMotion() || !document.startViewTransition || document.hidden) return change();
  root.dataset.glide = kind;
  const moving = document.startViewTransition(() => flushSync(change));
  latest = moving;
  moving.finished.finally(() => latest === moving && delete root.dataset.glide).catch(() => {}); // a newer one may still need it
  moving.ready.catch(() => {}); // skipped, for example by a resize; the change itself still happens
  await moving.updateCallbackDone;
}

/** True once the element has scrolled into view (and stays true). */
export function useInView<T extends HTMLElement>(margin = '0px 0px -10% 0px', threshold = 0): [RefObject<T>, boolean] {
  const ref = useRef<T>(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || seen) return;
    if (!('IntersectionObserver' in window)) {
      setSeen(true);
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setSeen(true);
          io.disconnect();
        }
      },
      { rootMargin: margin, threshold }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [margin, threshold, seen]);
  return [ref, seen];
}

/** An element's width, kept up to date, for charts that lay themselves out in real pixels. */
export function useWidth<T extends HTMLElement>(): [RefObject<T>, number] {
  const ref = useRef<T>(null);
  const [width, setWidth] = useState(0);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const read = () => setWidth(el.clientWidth);
    read();
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, width];
}
