import React, { Suspense, lazy, useEffect, useRef, useState } from 'react';
import { DOCK } from '../../lib/dock';
import { Progress } from '../../lib/localAnalysis';
import { resampleTide, seriesOf, waterPath } from '../../lib/tide';
import { scrollStyle, useInView } from '../../lib/motion';
import { usePageInset } from '../../lib/usePageInset';
import { TideCurve } from '../tide/TideCurve';
import { TitleBlock } from '../tide/TitleBlock';
import { IconArrow, IconLock, IconOpen } from '../tide/icons';
import sample from '../../data/sample-tide.json';
import whatsapp from '../../assets/icons/whatsapp.svg';
import telegram from '../../assets/icons/telegram.svg';

/** Room kept for the previews while they load: their measured height, so the page doesn't jump. */
const PREVIEW_SPACE = 'h-[184rem] md:h-[191rem]';
const Preview = lazy(() => import('./Preview').then((m) => ({ default: m.Preview })));

interface StartScreenProps {
  onFileUpload: (file: File) => void;
  onLoadSample: () => void;
  isLoading: boolean;
  progress: Progress | null;
  error: string | null;
}

const SAMPLE_DAYS = (sample.days as [string, number][]).map(([date, count]) => ({ date, count }));

/** Progress while a file is read: the two steps and the seconds so far. */
const Soundings: React.FC<{ progress: Progress }> = ({ progress }) => {
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    const started = performance.now();
    const id = window.setInterval(() => setSeconds((performance.now() - started) / 1000), 100);
    return () => window.clearInterval(id);
  }, []);
  const preparing = progress.phase === 'preparing';
  const steps = [
    { label: 'Loading the analysis engine', state: preparing ? 'now' : 'done' },
    { label: 'Counting messages and replies', state: preparing ? 'next' : 'now' },
  ];
  return (
    <div aria-live="polite" className="fade-in w-full">
      <div className="flex items-baseline justify-between gap-4">
        <p className="num text-sm text-muted truncate">{progress.name}</p>
        <p className="num text-sm text-muted">{seconds.toFixed(1)} s</p>
      </div>
      <ol className="mt-3 space-y-2">
        {steps.map((s) => (
          <li key={s.label} className={`flex items-center gap-3 ${s.state === 'next' ? 'text-muted' : ''}`}>
            <span
              aria-hidden="true"
              className={`grid place-items-center w-5 h-5 rounded-full border text-[11px] ${
                s.state === 'done'
                  ? 'bg-ink border-ink text-paper'
                  : s.state === 'now'
                  ? 'border-accent'
                  : 'border-rule'
              }`}
            >
              {s.state === 'done' ? (
                <svg viewBox="0 0 12 12" className="w-3 h-3" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M2.5 6.3 5 8.7l4.5-5.2" />
                </svg>
              ) : s.state === 'now' ? (
                <span className="blink w-2 h-2 rounded-full bg-accent" />
              ) : null}
            </span>
            <span>{s.label}</span>
          </li>
        ))}
      </ol>
      <div className="mt-4 h-1 rounded-full bg-d1 overflow-hidden">
        <div className="h-full w-full shimmer" />
      </div>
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

/** The sample's own tide again, as the line where the page goes under. */
const SHORE = (() => {
  const series = seriesOf(SAMPLE_DAYS)!;
  const points = resampleTide(series, 1440, 60);
  const max = Math.max(...points.map((p) => p.v));
  return `${waterPath(points, points.map((p) => (p.v / max) * 92), 100)} L1440 100 L0 100 Z`;
})();

const PRIVACY: [string, string][] = [
  ['Your export', 'Opened, unzipped and read by this tab. It is never sent anywhere, because there is no server to send it to.'],
  ['The counting', 'Done here too, by a small engine the page downloads once (about 15 MB).'],
  ['Afterwards', 'Nothing about the chat is kept. Close the tab and it is gone. The app itself stays cached, so next time it opens even without a connection.'],
];

export const StartScreen: React.FC<StartScreenProps> = ({ onFileUpload, onLoadSample, isLoading, progress, error }) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const inset = usePageInset();
  const [previewRef, near] = useInView<HTMLDivElement>('0px 0px 900px 0px', 0);

  // Progress and errors live in the dock, so bring it into view if the file was chosen further down.
  useEffect(() => {
    if (isLoading) window.scrollTo({ top: 0, behavior: scrollStyle() });
  }, [isLoading]);

  const choose = () => !isLoading && inputRef.current?.click();
  const take = (files: FileList | null | undefined) => {
    if (files && files.length) onFileUpload(files[0]);
  };
  const latest = useRef(take);
  latest.current = take;

  // A file can be dropped anywhere on the start screen.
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
      if (!isLoading) latest.current(e.dataTransfer?.files);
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

  return (
    <>
      <input
        ref={inputRef}
        type="file"
        accept=".txt,.json,.zip"
        className="hidden"
        disabled={isLoading}
        onChange={(e) => {
          take(e.target.files);
          e.target.value = ''; // lets the same file be chosen again after an error
        }}
      />

      {/* First screen: the chart. The water takes whatever height the headline and the dock leave. */}
      <section aria-labelledby="start-title" className="relative h-[100svh] min-h-[35rem] flex flex-col pt-[4.5rem] md:pt-24">
        <div className="wrap flex items-start justify-between gap-10">
          <div className="max-w-[40rem]">
            <h1 id="start-title" className="title text-[clamp(2.625rem,11vw,5.25rem)]">
              Read the tides of your chat.
            </h1>
            <p className="mt-4 md:mt-6 max-w-[33rem] text-base md:text-lg leading-relaxed text-muted">
              Open a WhatsApp or Telegram export to see when you talk, who starts, how fast replies come and the words
              you lean on.
            </p>
          </div>
          <TitleBlock title="Sam & Alex">
            <p>The sample chat, made up for this page</p>
            <p>The wave smooths out the daily counts. Move across it to read any one day.</p>
          </TitleBlock>
        </div>

        <p className="wrap lg:hidden mt-4 text-sm leading-snug text-muted">
          <span className="text-ink font-medium">Sample chat, Sam &amp; Alex.</span> The wave smooths out the days. Drag to read one.
        </p>

        <div className="relative flex-1 min-h-[10rem] mt-3 lg:-mt-4">
          <TideCurve
            days={SAMPLE_DAYS}
            height="fill"
            scrub={!isLoading}
            alive
            waiting={isLoading}
            marks={!isLoading}
            levels={!isLoading}
            inset={inset}
            label="Messages a day in the sample chat, January 2023 to November 2024"
          />
        </div>

        {/* The dock: the working actions, always at the foot of the first screen. */}
        <div className="relative z-10 bg-paper text-ink pb-[env(safe-area-inset-bottom)]" style={DOCK}>
          <div className="wrap py-4 md:py-5">
            {isLoading && progress ? (
              <Soundings progress={progress} />
            ) : (
              <div className="flex flex-wrap items-center gap-x-3 gap-y-3 md:gap-x-4">
                <button onClick={choose} disabled={isLoading} className="btn-solid btn-lg grow md:grow-0">
                  <IconOpen />
                  Open a chat export
                </button>
                <button onClick={onLoadSample} disabled={isLoading} className="btn btn-lg grow md:grow-0">
                  Try the sample
                </button>
                <p className="basis-full md:basis-auto md:ml-auto flex items-start md:items-center gap-2 text-sm text-muted">
                  <IconLock className="w-4 h-4 shrink-0 mt-0.5 md:mt-0" />
                  <span>
                    Read on this device, never uploaded.
                    <span className="hidden md:inline"> Drop the file anywhere on this page.</span>
                  </span>
                </p>
              </div>
            )}
            {error && (
              <p role="alert" className="fade-in mt-3 text-[0.9375rem] text-danger">
                {error}
              </p>
            )}
          </div>
        </div>
      </section>

      {/* How to export, set like a tide table. */}
      <section aria-labelledby="export-title" className="wrap py-20 md:py-28">
        <h2 id="export-title" className="title text-[2.25rem] md:text-[3.25rem]">
          Export the chat first
        </h2>
        <p className="mt-4 max-w-xl text-lg text-muted leading-relaxed">
          Both apps can save a chat as a file. Leave the media out: ConvoMetrics only reads the messages.
        </p>
        <div className="mt-10 grid md:grid-cols-2 gap-x-12 gap-y-10">
          {STEPS.map((s) => (
            <div key={s.app} className="plate">
              <h3 className="flex items-center gap-3 text-lg font-medium">
                <img src={s.icon} alt="" width={28} height={28} className="w-7 h-7" />
                From {s.app}
              </h3>
              <ol className="mt-4">
                {s.steps.map((step, i) => (
                  <li key={i} className="grid grid-cols-[2rem_1fr] gap-2 py-3 border-b border-rule leading-relaxed">
                    <span className="num text-muted">{i + 1}</span>
                    <span>{step}</span>
                  </li>
                ))}
              </ol>
            </div>
          ))}
        </div>
      </section>

      {/* What a chat turns into, drawn from the sample. Fetched as the reader nears it. */}
      <div ref={previewRef} data-previews>
        {near ? (
          <Suspense fallback={<div className={PREVIEW_SPACE} />}>
            <Preview />
          </Suspense>
        ) : (
          <div className={PREVIEW_SPACE} />
        )}
      </div>

      {/* The page goes under: where the chat goes, which is nowhere. */}
      <svg aria-hidden="true" viewBox="0 0 1440 100" preserveAspectRatio="none" className="block w-full h-16 md:h-24 -mb-px" style={DOCK}>
        <path d={SHORE} fill="rgb(var(--paper))" />
      </svg>
      <section aria-labelledby="private-title" className="bg-paper text-ink" style={DOCK}>
        <div className="wrap py-20 md:py-28 grid md:grid-cols-12 gap-x-10 gap-y-12">
          <div className="md:col-span-5">
            <h2 id="private-title" className="title text-[2.25rem] md:text-[3.25rem]">
              It stays on this device
            </h2>
            <button onClick={choose} disabled={isLoading} className="btn-solid btn-lg mt-8 w-full sm:w-auto">
              Open a chat export
              <IconArrow />
            </button>
          </div>
          <dl className="md:col-span-7 border-t border-ink/70">
            {PRIVACY.map(([k, v]) => (
              <div key={k} className="grid sm:grid-cols-[9rem_1fr] gap-x-6 gap-y-1 py-5 border-b border-rule">
                <dt className="font-medium">{k}</dt>
                <dd className="text-muted leading-relaxed">{v}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {dragging && (
        <div aria-hidden="true" className="fixed inset-0 z-40 grid place-items-center bg-ink/80 backdrop-blur-sm fade-in">
          <div className="text-center text-paper">
            <p className="title text-5xl md:text-7xl">Drop it here</p>
            <p className="mt-3 text-paper/75">Anywhere on the page will do.</p>
          </div>
        </div>
      )}
    </>
  );
};
