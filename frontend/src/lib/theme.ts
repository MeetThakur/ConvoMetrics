import { useCallback, useEffect, useState } from 'react';

export type Theme = 'light' | 'dark';

const systemTheme = (): Theme =>
  window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';

/** Current theme plus a toggle. Follows the OS until the user picks one. */
export function useTheme(): [Theme, () => void] {
  const [theme, setTheme] = useState<Theme>(() => {
    const set = document.documentElement.dataset.theme;
    return set === 'dark' || set === 'light' ? set : systemTheme();
  });

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  const toggle = useCallback(() => {
    const next: Theme = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    try {
      localStorage.setItem('theme', next);
    } catch {
      // storage unavailable; the choice just won't persist
    }
  }, [theme]);

  return [theme, toggle];
}

/** One colour per person, ordered so neighbours stay distinguishable. The values live in index.css. */
export const PALETTE = [1, 2, 3, 4, 5, 6].map((n) => `rgb(var(--p${n}))`);
