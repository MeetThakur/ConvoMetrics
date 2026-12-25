import { useSyncExternalStore } from 'react';
import { glide } from './motion';

export type Theme = 'light' | 'dark';

const listeners = new Set<() => void>();
const watch = (on: () => void) => {
  listeners.add(on);
  return () => listeners.delete(on);
};
// index.html sets the attribute before the first paint, from the saved choice or the system's.
const read = (): Theme => (document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light');

const toggle = () => void glide('theme', swap);
const swap = () => {
  const next: Theme = read() === 'dark' ? 'light' : 'dark';
  document.documentElement.dataset.theme = next;
  try {
    localStorage.setItem('theme', next);
  } catch {
    // storage unavailable; the choice just won't persist
  }
  listeners.forEach((on) => on());
};

/** Current theme plus a toggle, the same everywhere it is used. */
export const useTheme = (): [Theme, typeof toggle] => [useSyncExternalStore(watch, read), toggle];

/** One colour per person, ordered so neighbours stay distinguishable. The values live in index.css. */
export const PALETTE = [1, 2, 3, 4, 5, 6].map((n) => `rgb(var(--p${n}))`);
