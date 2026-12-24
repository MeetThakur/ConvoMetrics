import React from 'react';

/* One small line icon set, 24px grid, 1.5px stroke, drawn for this app. */
const I: React.FC<{ d: string; className?: string }> = ({ d, className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={d} />
  </svg>
);

export const IconOpen = (p: { className?: string }) => <I {...p} d="M12 15V4m-4 4 4-4 4 4M5 14v4.5A1.5 1.5 0 0 0 6.5 20h11a1.5 1.5 0 0 0 1.5-1.5V14" />;
export const IconArrow = (p: { className?: string }) => <I {...p} d="M5 12h14m-5-5 5 5-5 5" />;
export const IconBack = (p: { className?: string }) => <I {...p} d="M19 12H5m5-5-5 5 5 5" />;
export const IconClose = (p: { className?: string }) => <I {...p} d="M6 6l12 12M18 6 6 18" />;
export const IconSun = (p: { className?: string }) => <I {...p} d="M12 4v1.5m0 13V20m8-8h-1.5M5.5 12H4m13.66-5.66-1.06 1.06M7.4 16.6l-1.06 1.06m11.32 0-1.06-1.06M7.4 7.4 6.34 6.34M15.5 12a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0Z" />;
export const IconMoon = (p: { className?: string }) => <I {...p} d="M19.5 14.5A7.5 7.5 0 0 1 9.5 4.5a7.5 7.5 0 1 0 10 10Z" />;
export const IconEye = (p: { className?: string }) => <I {...p} d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Zm9.5 2.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z" />;
export const IconEyeOff = (p: { className?: string }) => <I {...p} d="M3 3l18 18M10.6 5.6A9.6 9.6 0 0 1 12 5.5C18 5.5 21.5 12 21.5 12a17 17 0 0 1-3.1 3.9M6.6 6.6C3.9 8.4 2.5 12 2.5 12S6 18.5 12 18.5c1.6 0 3-.4 4.2-1M9.9 9.9a3 3 0 0 0 4.2 4.2" />;
export const IconMenu = (p: { className?: string }) => <I {...p} d="M4 7h16M4 12h16M4 17h10" />;
export const IconCalendar = (p: { className?: string }) => <I {...p} d="M4.5 6.5h15v13h-15zM4.5 10.5h15M8.5 4v4m7-4v4" />;
export const IconDownload = (p: { className?: string }) => <I {...p} d="M12 4v11m-4-4 4 4 4-4M5 20h14" />;
export const IconShare = (p: { className?: string }) => <I {...p} d="M12 15V4m-4 4 4-4 4 4M7 11H5.5v9h13v-9H17" />;
export const IconPlay = (p: { className?: string }) => <I {...p} d="M8 5.5v13l10-6.5-10-6.5Z" />;
export const IconLock = (p: { className?: string }) => <I {...p} d="M6.5 10.5h11v9h-11zM8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5" />;
export const IconPencil = (p: { className?: string }) => <I {...p} d="M4 20h4L19 9l-4-4L4 16v4Zm9-13 4 4" />;
export const IconGithub = ({ className = 'w-5 h-5' }: { className?: string }) => (
  <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
    <path d="M12 2.5a9.5 9.5 0 0 0-3 18.5c.5.1.6-.2.6-.5v-1.7c-2.6.6-3.2-1.2-3.2-1.2-.4-1.1-1-1.4-1-1.4-.9-.6 0-.6 0-.6 1 .1 1.5 1 1.5 1 .9 1.5 2.3 1.1 2.9.8.1-.6.3-1.1.6-1.3-2.1-.2-4.3-1-4.3-4.7 0-1 .4-1.9 1-2.6-.1-.2-.4-1.2.1-2.5 0 0 .8-.3 2.6 1a9 9 0 0 1 4.7 0c1.8-1.3 2.6-1 2.6-1 .5 1.3.2 2.3.1 2.5.6.7 1 1.5 1 2.6 0 3.7-2.2 4.5-4.3 4.7.3.3.6.9.6 1.8v2.7c0 .3.2.6.7.5A9.5 9.5 0 0 0 12 2.5Z" />
  </svg>
);
