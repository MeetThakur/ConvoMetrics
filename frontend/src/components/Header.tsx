import React, { useEffect, useRef, useState } from 'react';
import { useTheme } from '../lib/theme';
import { useNames } from '../lib/names';
import { Mark } from './tide/Mark';
import { IconClose, IconEye, IconEyeOff, IconGithub, IconMenu, IconMoon, IconSun } from './tide/icons';

export { Mark };

interface HeaderProps {
  onLoadSample: () => void;
  onReset: () => void;
  hasData: boolean;
  isLoading: boolean;
}

const REPO = 'https://github.com/MeetThakur/ConvoMetrics';

export const Header: React.FC<HeaderProps> = ({ onLoadSample, onReset, hasData, isLoading }) => {
  const [theme, toggleTheme] = useTheme();
  const { hidden, setHidden } = useNames();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const sheet = useRef<HTMLDivElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 8);
    on();
    window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    // Turning a phone on its side brings the full bar back, so the sheet goes.
    const wide = window.matchMedia('(min-width: 768px)');
    const onWide = () => wide.matches && setOpen(false);
    document.addEventListener('keydown', onKey);
    wide.addEventListener('change', onWide);
    document.body.style.overflow = 'hidden';
    // The page under the sheet rests; the bar stays reachable to close it.
    const page = document.querySelectorAll('[data-page]');
    page.forEach((el) => el.setAttribute('inert', ''));
    sheet.current?.querySelector<HTMLElement>('button, a')?.focus({ preventScroll: true });
    return () => {
      document.removeEventListener('keydown', onKey);
      wide.removeEventListener('change', onWide);
      document.body.style.overflow = '';
      page.forEach((el) => el.removeAttribute('inert'));
      toggle.current?.focus({ preventScroll: true });
    };
  }, [open]);

  const then = (fn: () => void) => () => {
    setOpen(false);
    fn();
  };
  const themeLabel = `Switch to ${theme === 'dark' ? 'day' : 'night'} chart`;
  const solid = (scrolled && !hasData) || open;

  return (
    <>
    <header
      // Over the report it scrolls away and the chapter bar takes its place.
      className={`${hasData && !open ? 'absolute' : 'fixed'} inset-x-0 top-0 z-40 transition-[background-color,border-color] duration-200 ${
        solid ? 'bg-paper/95 backdrop-blur-md border-b border-rule' : 'border-b border-transparent'
      }`}
    >
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-3 focus:z-50 btn-solid"
      >
        Skip to content
      </a>
      <div className="wrap flex items-center justify-between gap-4 h-14 md:h-16">
        <button
          onClick={then(onReset)}
          aria-label={hasData ? 'ConvoMetrics, back to the start' : 'ConvoMetrics'}
          className="flex items-center gap-2.5 min-h-[2.75rem] -ml-1 pl-1 pr-2 rounded-md"
        >
          <Mark className="w-7 h-7" />
          <span className="text-[1.05rem] font-semibold tracking-[-0.01em]">ConvoMetrics</span>
        </button>

        <nav aria-label="Main" className="hidden md:flex items-center gap-1">
          {hasData && (
            <button onClick={onReset} className="chip">
              New file
            </button>
          )}
          <button onClick={onLoadSample} disabled={isLoading} className="chip">
            Sample chat
          </button>
          {hasData && (
            <button
              onClick={() => setHidden(!hidden)}
              aria-pressed={hidden}
              title="Swap names for Person A, Person B… so screenshots are safe to share"
              className="chip gap-2"
            >
              {hidden ? <IconEyeOff className="w-4 h-4" /> : <IconEye className="w-4 h-4" />}
              {hidden ? 'Show names' : 'Hide names'}
            </button>
          )}
          <a href={REPO} target="_blank" rel="noopener noreferrer" className="chip gap-2">
            <IconGithub className="w-4 h-4" />
            GitHub
          </a>
          <button
            onClick={toggleTheme}
            className="chip !px-2.5 min-w-[2.5rem] justify-center"
            aria-label={themeLabel}
            title={themeLabel}
          >
            {theme === 'dark' ? <IconSun className="w-[1.15rem] h-[1.15rem]" /> : <IconMoon className="w-[1.15rem] h-[1.15rem]" />}
          </button>
        </nav>

        <div className="flex md:hidden items-center gap-1">
          {hasData && (
            <button
              onClick={() => setHidden(!hidden)}
              aria-pressed={hidden}
              aria-label={hidden ? 'Show names' : 'Hide names'}
              className="chip !px-0 w-11 h-11 justify-center"
            >
              {hidden ? <IconEyeOff /> : <IconEye />}
            </button>
          )}
          <button onClick={toggleTheme} className="chip !px-0 w-11 h-11 justify-center" aria-label={themeLabel}>
            {theme === 'dark' ? <IconSun /> : <IconMoon />}
          </button>
          <button
            ref={toggle}
            onClick={() => setOpen(!open)}
            aria-expanded={open}
            aria-controls="menu-sheet"
            aria-label={open ? 'Close menu' : 'Open menu'}
            className="chip !px-0 w-11 h-11 justify-center"
          >
            {open ? <IconClose /> : <IconMenu />}
          </button>
        </div>
      </div>

    </header>
      {open && (
        <div id="menu-sheet" ref={sheet} className="md:hidden fixed inset-x-0 top-14 bottom-0 z-40 bg-paper fade-in overflow-y-auto">
          <nav aria-label="Menu" className="wrap py-4">
            <ul className="border-t border-ink/80">
              {hasData && (
                <li>
                  <button onClick={then(onReset)} className="w-full text-left title text-2xl py-5 border-b border-rule">
                    New file
                  </button>
                </li>
              )}
              <li>
                <button
                  onClick={then(onLoadSample)}
                  disabled={isLoading}
                  className="w-full text-left title text-2xl py-5 border-b border-rule disabled:opacity-40"
                >
                  Sample chat
                </button>
              </li>
              <li>
                <a href={REPO} target="_blank" rel="noopener noreferrer" className="block title text-2xl py-5 border-b border-rule">
                  GitHub
                </a>
              </li>
            </ul>
            <p className="mt-6 text-sm text-muted">Everything runs in this browser tab. Your chat is never uploaded.</p>
          </nav>
        </div>
      )}
    </>
  );
};
