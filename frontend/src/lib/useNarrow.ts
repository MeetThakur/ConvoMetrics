import { useCallback, useSyncExternalStore } from 'react';

/** Whether a media query matches, kept up to date. */
export function useMedia(query: string) {
  const watch = useCallback(
    (on: () => void) => {
      const list = window.matchMedia(query);
      list.addEventListener('change', on);
      return () => list.removeEventListener('change', on);
    },
    [query],
  );
  return useSyncExternalStore(watch, () => window.matchMedia(query).matches);
}

/** True on phone-width screens, for drawings that change shape and not just size. */
export const useNarrow = () => useMedia('(max-width: 767px)');
