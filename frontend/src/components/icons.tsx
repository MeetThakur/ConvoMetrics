import React from 'react';

type P = { className?: string };
const icon = (d: string) => {
  const Icon: React.FC<P> = ({ className = 'w-5 h-5' }) => (
    <svg viewBox="0 0 20 20" className={`shrink-0 ${className}`} fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={d} />
    </svg>
  );
  return Icon;
};

export const IconOverview = icon('M3 10.5V16M8 4v12M13 8v8M17.5 12.500V16');
export const IconPeople = icon('M7.5 9.500a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM2 16.500c.4-3.1 2.6-4.5 5.5-4.500s5.1 1.4 5.5 4.500M13.2 4a2.9 2.9 0 0 1 0 5.300M15.2 12.400c1.7.7 2.6 2.1 2.8 4.1');
export const IconActivity = icon('M4.5 4h11A1.5 1.5 0 0 1 17 5.500v10a1.5 1.5 0 0 1-1.5 1.500h-11A1.5 1.5 0 0 1 3 15.500v-10A1.5 1.5 0 0 1 4.5 4ZM3 8h14M7 2.500V5M13 2.500V5');
export const IconReplies = icon('M10 17.500a7.5 7.5 0 1 0 0-15 7.5 7.5 0 0 0 0 15ZM10 6v4.300l2.8 1.6');
export const IconWords = icon('M4 6.500V4.500h12v2M10 4.500v11M7.5 15.500h5');
export const IconEmoji = icon('M10 17.500a7.5 7.5 0 1 0 0-15 7.5 7.5 0 0 0 0 15ZM7 11.800c1.4 2.1 4.6 2.1 6 0M7.6 7.800v.1M12.4 7.800v.1');
export const IconMedia = icon('M8.2 11.800l3.6-3.600M9.3 6l1.5-1.500a3.3 3.3 0 0 1 4.7 4.700L14 10.700M10.7 14l-1.5 1.500a3.3 3.3 0 0 1-4.7-4.700L6 9.3');
export const IconSave = icon('M10 12.500V3M6.5 6.5 10 3l3.5 3.500M4 11v4.500A1.5 1.5 0 0 0 5.5 17h9a1.5 1.5 0 0 0 1.5-1.500V11');
export const IconStory = icon('M7 2.500h6A2.5 2.5 0 0 1 15.5 5v10a2.5 2.5 0 0 1-2.5 2.500H7A2.5 2.5 0 0 1 4.5 15V5A2.5 2.5 0 0 1 7 2.500ZM8.8 7.500v5l3.7-2.5-3.7-2.500Z');
export const IconMore = icon('M4 6h12M4 10h12M4 14h12');
export const IconEye = icon('M2 10s2.9-5 8-5 8 5 8 5-2.9 5-8 5-8-5-8-5ZM10 12.200a2.2 2.2 0 1 0 0-4.4 2.2 2.2 0 0 0 0 4.400Z');
export const IconEyeOff = icon('M3 3l14 14M8.6 5.100A8.7 8.7 0 0 1 10 5c5.1 0 8 5 8 5a13 13 0 0 1-2.3 2.800M5.3 6.500A13 13 0 0 0 2 10s2.9 5 8 5a8.4 8.4 0 0 0 3.3-.7M8.4 8.400a2.2 2.2 0 0 0 3.2 3.2');
export const IconSun = icon('M10 13.200a3.2 3.2 0 1 0 0-6.4 3.2 3.2 0 0 0 0 6.400ZM10 2.500V4M10 16v1.500M17.5 10H16M4 10H2.500M15.3 4.700l-1 1M5.7 14.300l-1 1M15.3 15.300l-1-1M5.7 5.700l-1-1');
export const IconMoon = icon('M16.8 12A7 7 0 0 1 8 3.200a7 7 0 1 0 8.8 8.800Z');
export const IconFile = icon('M11 2.500H6A1.5 1.5 0 0 0 4.5 4v12A1.5 1.5 0 0 0 6 17.500h8a1.5 1.5 0 0 0 1.5-1.500V7L11 2.500ZM11 2.500V7h4.5');
export const IconNext = icon('M7.5 4.5 13 10l-5.5 5.5');
export const IconBack = icon('M12.5 4.5 7 10l5.5 5.5');
export const IconClose = icon('M5 5l10 10M15 5 5 15');
export const IconPlay = icon('M7 4.500v11l8.5-5.500L7 4.500Z');
export const IconPause = icon('M7 4.500v11M13 4.500v11');
export const IconCopy = icon('M8.500 7h6A1.5 1.5 0 0 1 16 8.500v7a1.500 1.500 0 0 1-1.500 1.500h-6A1.500 1.500 0 0 1 7 15.500v-7A1.500 1.500 0 0 1 8.500 7ZM13 7V4.500A1.500 1.500 0 0 0 11.500 3h-6A1.500 1.500 0 0 0 4 4.500v7A1.500 1.500 0 0 0 5.500 13H7');
export const IconDownload = icon('M10 3v9.500M6.5 9 10 12.5 13.5 9M4 16.500h12');
export const IconSearch = icon('M9 14.500a5.5 5.5 0 1 0 0-11 5.5 5.5 0 0 0 0 11ZM13 13l3.8 3.8');
export const IconCheck = icon('M4.5 10.5 8.3 14l7.2-8');
export const IconGithub: React.FC<P> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" className={`shrink-0 ${className}`} fill="currentColor" aria-hidden="true">
    <path d="M12 2.5a9.5 9.5 0 0 0-3 18.5c.5.1.6-.2.6-.5v-1.700c-2.6.6-3.2-1.2-3.2-1.2-.4-1.1-1-1.4-1-1.4-.9-.6 0-.6 0-.6 1 .1 1.5 1 1.5 1 .9 1.5 2.3 1.1 2.9.8.1-.6.3-1.1.6-1.3-2.1-.2-4.3-1-4.3-4.7 0-1 .4-1.9 1-2.6-.1-.2-.4-1.2.1-2.5 0 0 .8-.3 2.6 1a9 9 0 0 1 4.7 0c1.8-1.3 2.6-1 2.6-1 .5 1.3.2 2.3.1 2.5.6.7 1 1.5 1 2.6 0 3.7-2.2 4.5-4.3 4.7.3.3.6.9.6 1.800v2.700c0 .3.2.6.7.5A9.5 9.5 0 0 0 12 2.500Z" />
  </svg>
);

/** The app's mark: three bars in a rounded square. */
/** The sound switch: bars that move while something is ringing, and lie flat when sound is off. */
export const IconSound: React.FC<P & { on: boolean }> = ({ className = 'w-5 h-5', on }) => (
  <svg viewBox="0 0 20 20" className={`shrink-0 eq ${on ? '' : 'is-off'} ${className}`} fill="currentColor" aria-hidden="true">
    {[7, 12, 9, 5].map((h, i) => (
      <rect key={i} x={2.6 + i * 4} y={(20 - h) / 2} width={1.9} height={h} rx={0.95} />
    ))}
  </svg>
);
export const Mark: React.FC<P> = ({ className = 'w-[26px] h-[26px]' }) => (
  <svg viewBox="0 0 26 26" className={`shrink-0 ${className}`} aria-hidden="true">
    <rect width="26" height="26" rx="8" fill="rgb(var(--ink))" />
    <g fill="rgb(var(--bg))">
      <rect x="6" y="12" width="3.4" height="8" rx="1.7" />
      <rect x="11.3" y="6" width="3.4" height="14" rx="1.7" />
      <rect x="16.6" y="9.5" width="3.4" height="10.5" rx="1.7" />
    </g>
  </svg>
);
