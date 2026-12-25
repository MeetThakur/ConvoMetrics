import React, { Suspense, lazy, useEffect, useRef, useState } from 'react';
import telegram from '../assets/icons/telegram.svg';
import whatsapp from '../assets/icons/whatsapp.svg';
import { Progress } from '../lib/localAnalysis';
import { scrollStyle, useInView } from '../lib/motion';
import { useSound } from '../lib/sound';
import { useTheme } from '../lib/theme';
import { IconCheck, IconFile, IconGithub, IconMoon, IconSound, IconSun, Mark } from './icons';

const Preview = lazy(() => import('./Preview').then((m) => ({ default: m.Preview })));
const REPO = 'https://github.com/MeetThakur/ConvoMetrics';

interface StartProps {
  onFile: (file: File) => void;
  onSample: () => void;
  isLoading: boolean;
  progress: Progress | null;
  error: string | null;
}

/** While a file is read: the two steps and the seconds so far. */
const Working: React.FC<{ progress: Progress }> = ({ progress }) => {
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    const started = performance.now();
    const id = window.setInterval(() => setSeconds((performance.now() - started) / 1000), 100);
    return () => window.clearInterval(id);
  }, []);
  const preparing = progress.phase === 'preparing';
  const steps = [
    { label: 'Loading the engine', state: preparing ? 'now' : 'done' },
    { label: 'Counting messages and replies', state: preparing ? 'next' : 'now' },
  ];
  return (
    <div className="fade-in max-w-[26rem]">
      <p className="flex justify-between gap-4 text-muted">
        <span className="truncate">{progress.name}</span>
        <span className="tabular-nums">{seconds.toFixed(1)} s</span>
      </p>
      <div className="mt-3 h-1.5 rounded-full bg-soft overflow-hidden">
        <div className="sweep h-full w-2/5 rounded-full bg-ink" />
      </div>
      <ol aria-live="polite" className="mt-4 space-y-2">
        {steps.map((s) => (
          <li key={s.label} className={`flex items-center gap-2.5 ${s.state === 'next' ? 'text-muted' : 'font-medium'}`}>
            <span aria-hidden="true" className={`grid place-items-center w-5 h-5 rounded-full ${s.state === 'done' ? 'bg-ink text-bg' : s.state === 'now' ? 'border-2 border-ink' : 'border-2 border-line'}`}>
              {s.state === 'done' && <IconCheck className="w-3.5 h-3.5" />}
            </span>
            {s.label}
            {s.state === 'done' && <span className="sr-only">, done</span>}
          </li>
        ))}
      </ol>
    </div>
  );
};

const STEPS: { app: string; icon: string; steps: string[] }[] = [
  {
    app: 'WhatsApp',
    icon: whatsapp,
    steps: ['Open the chat and tap the contact or group name.', 'Choose Export chat, then Without media.', 'Save it to your files, then open the .txt or .zip here.'],
  },
  {
    app: 'Telegram',
    icon: telegram,
    steps: [
      'On a computer, open the chat in Telegram Desktop. The phone app can’t export.',
      'Open the three-dot menu, choose Export chat history and untick the media.',
      'Set the format to Machine-readable JSON, then open result.json here.',
    ],
  },
];

const COUNTED: [string, string][] = [
  ['People', 'Who writes most, who starts, who has the last word, and a title for everyone who earns one'],
  ['Activity', 'Every day on a calendar, every hour of the week, streaks, milestones and record days'],
  ['Replies', 'Usual reply times, the longest silences, the longest talks and who writes most without an answer'],
  ['Words', 'Most used words, words only one of you says, questions, laughter and any word you look up'],
  ['Emoji', 'The favourites for the chat and for each person'],
  ['Links and media', 'Who sends photos and links, and which sites they go to'],
  ['Save and share', 'A picture of the whole chat, and every number as a file'],
  ['Story', 'The best of it as cards you can play, save or send'],
];

const PRIVACY: [string, string][] = [
  ['Your export', 'Opened, unzipped and read by this tab. It is never sent anywhere, because there is no server to send it to.'],
  ['The counting', 'Done here too, by a small engine the page downloads once (about 15 MB).'],
  ['Afterwards', 'Nothing about the chat is kept. Close the tab and it is gone. The app itself stays cached, so it opens without a connection next time.'],
];

/** A heading whose words come up from behind their line, one after another. */
const Rising: React.FC<{ children: string }> = ({ children }) => (
  <>
    {children.split(' ').map((word, i) => (
      <React.Fragment key={i}>
        {i > 0 && ' '}
        <span className="rising">
          <span style={{ '--i': i } as React.CSSProperties}>{word}</span>
        </span>
      </React.Fragment>
    ))}
  </>
);

/** Settles into place when it is first scrolled to. */
const Reveal: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [ref, seen] = useInView<HTMLDivElement>('0px 0px -8% 0px', 0);
  return (
    <div ref={ref} className={`reveal ${seen ? 'is-seen' : ''}`}>
      {children}
    </div>
  );
};

export const Start: React.FC<StartProps> = ({ onFile, onSample, isLoading, progress, error }) => {
  const [theme, toggleTheme] = useTheme();
  const [sound, toggleSound] = useSound();
  const input = useRef<HTMLInputElement>(null);
  const place = useRef<HTMLDivElement>(null);
  const [dragging, setDragging] = useState(false);

  // Progress and errors show beside the buttons, so bring them into view if the file came from further down.
  useEffect(() => {
    if (!isLoading && !error) return;
    window.scrollTo({ top: 0, behavior: scrollStyle() });
    // The pressed button gives way to the progress and comes back with an error, so the keyboard waits here.
    if (document.activeElement === document.body) place.current?.focus({ preventScroll: true });
  }, [isLoading, error]);

  const choose = () => !isLoading && input.current?.click();
  const latest = useRef(onFile);
  latest.current = onFile;

  // A file can be dropped anywhere on the page.
  useEffect(() => {
    let depth = 0;
    const hasFile = (e: DragEvent) => Array.from(e.dataTransfer?.types ?? []).includes('Files');
    const enter = (e: DragEvent) => {
      if (!hasFile(e)) return;
      e.preventDefault();
      depth++;
      setDragging(true);
    };
    const over = (e: DragEvent) => hasFile(e) && e.preventDefault();
    const leave = (e: DragEvent) => {
      if (!hasFile(e)) return;
      depth = Math.max(0, depth - 1);
      if (!depth) setDragging(false);
    };
    const drop = (e: DragEvent) => {
      if (!hasFile(e)) return;
      e.preventDefault();
      depth = 0;
      setDragging(false);
      const file = e.dataTransfer?.files[0];
      if (!isLoading && file) latest.current(file);
    };
    window.addEventListener('dragenter', enter);
    window.addEventListener('dragover', over);
    window.addEventListener('dragleave', leave);
    window.addEventListener('drop', drop);
    return () => {
      window.removeEventListener('dragenter', enter);
      window.removeEventListener('dragover', over);
      window.removeEventListener('dragleave', leave);
      window.removeEventListener('drop', drop);
    };
  }, [isLoading]);

  const top = 'inline-flex items-center gap-2 min-h-[2.75rem] px-2.5 rounded-lg font-medium hover:bg-soft transition-colors';

  return (
    <>
      <input
        ref={input}
        type="file"
        accept=".txt,.json,.zip"
        className="hidden"
        disabled={isLoading}
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) onFile(file);
          e.target.value = ''; // lets the same file be chosen again after an error
        }}
      />

      <header className="wrap flex items-center justify-between gap-4 h-[4.25rem]">
        <span className="flex items-center gap-2.5 text-[1.0625rem] font-[650] tracking-[-0.02em]">
          <Mark />
          ConvoMetrics
        </span>
        <span className="flex items-center gap-1 -mr-2.5">
          <button className={`${top} max-md:hidden`} onClick={() => document.getElementById('export')?.scrollIntoView({ behavior: scrollStyle() })}>
            How to export a chat
          </button>
          <a className={top} href={REPO} target="_blank" rel="noopener noreferrer">
            <IconGithub />
            <span className="max-sm:sr-only">GitHub</span>
          </a>
          <button className={top} onClick={toggleSound} aria-label={sound ? 'Turn sound off' : 'Turn sound on'}>
            <IconSound on={sound} />
          </button>
          <button className={top} onClick={toggleTheme} aria-label={theme === 'dark' ? 'Use light colours' : 'Use dark colours'}>
            {theme === 'dark' ? <IconSun /> : <IconMoon />}
          </button>
        </span>
      </header>

      <main id="main">
        <section aria-labelledby="start-title" className="wrap pt-6 md:pt-14 grid grid-cols-[minmax(0,1fr)] lg:grid-cols-[minmax(0,1.9fr)_minmax(0,1fr)] gap-x-10 gap-y-6 items-end">
          <h1 id="start-title" className="text-[clamp(2.625rem,5.9vw,5.125rem)] !tracking-[-0.047em] !leading-[1]">
            <Rising>See who texts first and who takes ages to reply.</Rising>
          </h1>
          <div ref={place} tabIndex={-1} className="outline-none lg:pb-2 settle" style={{ '--after': '420ms' } as React.CSSProperties}>
            {isLoading && progress ? (
              <Working progress={progress} />
            ) : (
              <>
                <p className="text-[1.0938rem] md:text-[1.1875rem] text-muted max-w-[30rem]">Open a WhatsApp or Telegram export. It’s read on your device and never uploaded.</p>
                <div className="mt-6 flex flex-wrap gap-2.5">
                  <button onClick={choose} className="btn-solid !min-h-[3.125rem] grow sm:grow-0">
                    <IconFile />
                    Open a chat export
                  </button>
                  <button onClick={onSample} className="btn !min-h-[3.125rem] grow sm:grow-0">
                    Try a sample chat
                  </button>
                </div>
              </>
            )}
            {error && (
              <p role="alert" className="fade-in mt-4 text-danger">
                {error}
              </p>
            )}
          </div>
        </section>

        <div className="wrap mt-9 md:mt-14 settle settle-far" style={{ '--after': '300ms' } as React.CSSProperties}>
          <div className="app-frame group relative h-[33rem] md:h-[45rem] overflow-hidden rounded-t-[18px] border border-b-0 border-line bg-bg shadow-[0_-10px_60px_-30px_rgb(0_0_0/0.35)]">
            <div {...{ inert: '' }} aria-hidden="true">
              <Suspense fallback={null}>
                <Preview />
              </Suspense>
            </div>
            <button onClick={onSample} disabled={isLoading} className="absolute inset-0 grid place-items-end justify-items-center pb-7 !rounded-t-[18px] !outline-offset-[-3px] bg-gradient-to-t from-bg to-transparent to-[24%]">
              <span className="btn-solid shadow-[0_8px_30px_-8px_rgb(0_0_0/0.5)] transition-transform duration-200 ease-out group-hover:-translate-y-1">Look around the sample chat</span>
            </button>
          </div>
        </div>

        <div className="border-t border-line">
          <section id="export" aria-labelledby="export-title" className="wrap scroll-mt-6 py-16 md:py-24">
            <Reveal>
            <h2 id="export-title" className="text-[clamp(1.875rem,4vw,2.75rem)]">
              How to export a chat
            </h2>
            <p className="mt-3 text-[1.0938rem] text-muted max-w-[36rem]">Both apps can save a chat as a file. Leave the media out, since only the messages are read.</p>
            <div className="mt-9 grid md:grid-cols-2 gap-x-14 gap-y-10">
              {STEPS.map((s) => (
                <div key={s.app}>
                  <h3 className="flex items-center gap-3 text-[1.1875rem] pb-4">
                    <img src={s.icon} alt="" width={28} height={28} className="w-7 h-7" />
                    {s.app}
                  </h3>
                  <ol className="border-y border-line divide-y divide-line">
                    {s.steps.map((step, i) => (
                      <li key={i} className="grid grid-cols-[1.75rem_1fr] py-3.5">
                        <span className="font-semibold">{i + 1}</span>
                        <span>{step}</span>
                      </li>
                    ))}
                  </ol>
                </div>
              ))}
            </div>
            </Reveal>
          </section>
        </div>

        <div className="bg-side">
          <section aria-labelledby="counted-title" className="wrap py-16 md:py-24">
            <Reveal>
            <h2 id="counted-title" className="text-[clamp(1.875rem,4vw,2.75rem)]">
              What it counts
            </h2>
            <dl className="mt-9 grid md:grid-cols-2 gap-x-14">
              {COUNTED.map(([k, v]) => (
                <div key={k} className="ruled border-t border-ink/15 py-5">
                  <dt className="text-[1.0938rem] font-semibold tracking-[-0.018em]">{k}</dt>
                  <dd className="mt-1 text-muted max-w-[32rem]">{v}</dd>
                </div>
              ))}
            </dl>
            </Reveal>
          </section>
        </div>

        <section aria-labelledby="private-title" className="wrap py-16 md:py-24 grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)] gap-x-16 gap-y-8">
          <div>
            <h2 id="private-title" className="text-[clamp(1.875rem,4vw,2.75rem)]">
              It stays on your device
            </h2>
            <button onClick={choose} disabled={isLoading} className="btn-solid mt-7 max-sm:w-full">
              <IconFile />
              Open a chat export
            </button>
          </div>
          <dl className="border-y border-line divide-y divide-line">
            {PRIVACY.map(([k, v]) => (
              <div key={k} className="grid sm:grid-cols-[9rem_1fr] gap-x-6 gap-y-1 py-5">
                <dt className="font-semibold">{k}</dt>
                <dd className="text-muted">{v}</dd>
              </div>
            ))}
          </dl>
        </section>
      </main>

      <footer className="border-t border-line">
        <div className="wrap py-7 flex flex-wrap items-center justify-between gap-x-8 gap-y-2 text-[0.9063rem] text-muted">
          <a href={REPO} target="_blank" rel="noopener noreferrer" className="link">
            Open source on GitHub
          </a>
          <span>WhatsApp and Telegram are trademarks of their owners.</span>
        </div>
      </footer>

      {dragging && (
        <div aria-hidden="true" className="fade-in fixed inset-0 z-40 grid place-items-center bg-ink/85 text-bg">
          <p className="text-[clamp(2.5rem,8vw,5rem)] font-[650] tracking-[-0.045em]">Drop it anywhere</p>
        </div>
      )}
    </>
  );
};
