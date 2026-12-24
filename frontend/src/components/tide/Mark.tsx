import React from 'react';

/** The ConvoMetrics mark: a swell over the chart datum, with a magenta light at high water. */
export const Mark: React.FC<{ className?: string }> = ({ className = 'w-7 h-7' }) => (
  <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
    <rect x="1" y="1" width="30" height="30" rx="8" fill="rgb(var(--ink))" />
    <path d="M5 22c3-1 4-7 7-7s3 4 6 4 3-9 6-9 2 6 3 7v7H5z" fill="rgb(var(--d4))" />
    <path d="M5 22c3-1 4-7 7-7s3 4 6 4 3-9 6-9 2 6 3 7" fill="none" stroke="rgb(var(--paper))" strokeWidth="1.6" strokeLinejoin="round" />
    <path d="M5 24.5h22" stroke="rgb(var(--paper))" strokeWidth="1.2" />
    <circle cx="24" cy="7" r="2.2" fill="rgb(var(--accent))" />
  </svg>
);
