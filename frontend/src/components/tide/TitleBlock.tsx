import React from 'react';

/** The title block printed on every chart: double-ruled, top right, saying what is drawn. Wide screens only. */
export const TitleBlock: React.FC<{ title?: string; children: React.ReactNode }> = ({ title, children }) => (
  <div className="hidden lg:block shrink-0 w-64 mt-3 border border-ink/80 outline outline-1 outline-offset-[3px] outline-ink/40 px-4 py-3 text-sm leading-relaxed text-muted [&>p+p]:mt-2 [&>p+p]:pt-2 [&>p+p]:border-t [&>p+p]:border-rule">
    {title && <span className="water block text-xl leading-tight text-ink">{title}</span>}
    {children}
  </div>
);
