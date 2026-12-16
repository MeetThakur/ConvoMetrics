import React, { useEffect, useState } from 'react';
import { useTheme } from '../lib/theme';
import { useNames } from '../lib/names';

interface HeaderProps {
  onLoadSample: () => void;
  onReset: () => void;
  hasData: boolean;
  isLoading: boolean;
}

const REPO = 'https://github.com/MeetThakur/ConvoMetrics';

const Sun = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true">
    <circle cx="12" cy="12" r="4" />
    <path d="M12 2v2m0 16v2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4M2 12h2m16 0h2M4.9 19.1l1.4-1.4m11.4-11.4 1.4-1.4" />
  </svg>
);
const Moon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true">
    <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />
  </svg>
);

/** The brand mark: two speech tiles, the second in mint. */
export const Mark: React.FC<{ className?: string }> = ({ className = 'w-7 h-7' }) => (
  <svg viewBox="0 0 28 28" className={className} aria-hidden="true">
    <rect x="1" y="3" width="17" height="14" rx="5" fill="rgb(var(--ink))" />
    <rect x="10" y="11" width="17" height="14" rx="5" fill="rgb(var(--mint))" />
    <path d="M15 21v-4m4 4v-6m4 6v-3" stroke="rgb(var(--on-mint))" strokeWidth="1.8" strokeLinecap="round" />
  </svg>
);

export const Header: React.FC<HeaderProps> = ({ onLoadSample, onReset, hasData, isLoading }) => {
  const [theme, toggleTheme] = useTheme();
  const { hidden, setHidden } = useNames();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [open]);

  const close = (fn?: () => void) => () => {
    setOpen(false);
    fn?.();
  };

  const item = 'chip whitespace-nowrap';
  const themeLabel = `Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`;

  // Shared between the desktop island and the mobile overlay.
  const actions: { key: string; node: (cls: string, after?: () => void) => React.ReactNode }[] = [
    ...(hasData
      ? [{ key: 'new', node: (c: string, a?: () => void) => <button onClick={close(() => { a?.(); onReset(); })} className={c}>New file</button> }]
      : []),
    {
      key: 'sample',
      node: (c, a) => (
        <button onClick={close(() => { a?.(); onLoadSample(); })} disabled={isLoading} className={c}>
          Sample chat
        </button>
      ),
    },
    ...(hasData
      ? [
          {
            key: 'hide',
            node: (c: string) => (
              <button
                onClick={() => setHidden(!hidden)}
                aria-pressed={hidden}
                title="Swap names for Person A, Person B… so screenshots are safe to share"
                className={c}
              >
                {hidden ? 'Show names' : 'Hide names'}
              </button>
            ),
          },
        ]
      : []),
    {
      key: 'gh',
      node: (c) => (
        <a href={REPO} target="_blank" rel="noopener noreferrer" className={c}>
          GitHub
        </a>
      ),
    },
  ];

  return (
    <>
      <header className="fixed inset-x-0 top-4 z-30 mx-auto max-w-6xl px-4 sm:px-8 pointer-events-none">
        <div className="pointer-events-auto w-full flex items-center justify-between gap-3 rounded-full bg-paper/75 backdrop-blur-xl pl-2 pr-2 py-1.5 shadow-[0_12px_32px_-20px_rgb(0_0_0/0.35)] ring-1 ring-ink/[0.07]">
          <button
            onClick={close(onReset)}
            className="group flex items-center gap-2.5 rounded-full pl-1.5 pr-3 min-h-[2.5rem] transition-transform duration-500 ease-fluid active:scale-[0.97]"
          >
            <Mark className="w-7 h-7 transition-transform duration-500 ease-fluid group-hover:-rotate-6" />
            <span className="font-display text-[1.05rem]">ConvoMetrics</span>
          </button>

          <nav aria-label="Main" className="hidden md:flex items-center gap-1">
            {actions.map((a) => (
              <React.Fragment key={a.key}>{a.node(item)}</React.Fragment>
            ))}
            <button onClick={toggleTheme} className="chip !px-2.5" aria-label={themeLabel}>
              <span key={theme} className="spin-in inline-flex">{theme === 'dark' ? <Sun /> : <Moon />}</span>
            </button>
          </nav>

          <div className="flex md:hidden items-center gap-1">
            <button onClick={toggleTheme} className="chip !px-3 min-w-[2.75rem] min-h-[2.75rem] justify-center" aria-label={themeLabel}>
              <span key={theme} className="spin-in inline-flex">{theme === 'dark' ? <Sun /> : <Moon />}</span>
            </button>
            <button
              onClick={() => setOpen(!open)}
              aria-expanded={open}
              aria-controls="mobile-menu"
              aria-label={open ? 'Close menu' : 'Open menu'}
              className="relative w-11 h-11 rounded-full bg-ink/[0.06] transition-transform duration-500 ease-fluid active:scale-95"
            >
              <span
                className={`absolute left-1/2 top-1/2 h-[1.5px] w-4 -translate-x-1/2 bg-ink transition-transform duration-500 ease-fluid ${
                  open ? 'rotate-45' : '-translate-y-[4px]'
                }`}
              />
              <span
                className={`absolute left-1/2 top-1/2 h-[1.5px] w-4 -translate-x-1/2 bg-ink transition-transform duration-500 ease-fluid ${
                  open ? '-rotate-45' : 'translate-y-[4px]'
                }`}
              />
            </button>
          </div>
        </div>
      </header>

      <div
        id="mobile-menu"
        className={`md:hidden fixed inset-0 z-20 bg-paper/85 backdrop-blur-3xl transition-[opacity,visibility] duration-500 ease-fluid ${
          open ? 'opacity-100 visible' : 'opacity-0 invisible pointer-events-none'
        }`}
      >
        <nav aria-label="Menu" className="flex flex-col gap-2 px-6 pt-32">
          {actions.map((a, i) => (
            <div
              key={a.key}
              className={`overflow-hidden transition-all duration-700 ease-fluid ${
                open ? 'translate-y-0 opacity-100' : 'translate-y-12 opacity-0'
              }`}
              style={{ transitionDelay: open ? `${100 + i * 60}ms` : '0ms' }}
            >
              {a.node(
                'font-display text-4xl py-2 text-left disabled:opacity-40 aria-pressed:text-accent',
                () => setOpen(false)
              )}
            </div>
          ))}
        </nav>
      </div>
    </>
  );
};
