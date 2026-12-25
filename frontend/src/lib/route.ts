import { useSyncExternalStore } from 'react';

export const PAGES = ['overview', 'people', 'activity', 'replies', 'words', 'emoji', 'media', 'save', 'story'] as const;
export type Page = (typeof PAGES)[number];

const read = (): Page => {
  const id = window.location.hash.slice(1);
  return (PAGES as readonly string[]).includes(id) ? (id as Page) : 'overview';
};
const watch = (on: () => void) => {
  window.addEventListener('hashchange', on);
  return () => window.removeEventListener('hashchange', on);
};

/** The page in the address, so Back works and a page can be reloaded. Nothing about the chat goes in it. */
export const usePage = () => useSyncExternalStore(watch, read);

/** Leaves the report's address behind when the report itself goes. */
export const clearPage = () => {
  if (!window.location.hash) return;
  window.history.replaceState(null, '', window.location.pathname);
  window.dispatchEvent(new HashChangeEvent('hashchange'));
};
