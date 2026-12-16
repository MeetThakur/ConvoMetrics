import React, { useEffect, useRef, useState } from 'react';
import { Progress } from '../lib/localAnalysis';
import { Reveal } from '../lib/motion';
import whatsapp from '../assets/icons/whatsapp.svg';
import telegram from '../assets/icons/telegram.svg';
import textFile from '../assets/icons/text.svg';
import jsonFile from '../assets/icons/json.svg';
import zipFile from '../assets/icons/zip.svg';

interface UploadDropzoneProps {
  onFileUpload: (file: File) => void;
  onLoadSample: () => void;
  isLoading: boolean;
  progress: Progress | null;
  error: string | null;
}


// Brand and file-type icons, bundled so they load from the app's own assets.
const ICONS: Record<string, string> = { whatsapp, telegram, text: textFile, json: jsonFile, zip: zipFile };
const icon = (name: string) => ICONS[name];

const Arrow: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
    <path d="M7 17 17 7M9 7h8v8" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const UploadGlyph = () => (
  <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true">
    <path d="M12 15V4m-4.5 4.5L12 4l4.5 4.5M4 14.5V19a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-4.5" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

/* ---------- Small product fragments for the feature bento (decorative; no figures). ---------- */

const HEAT = Array.from({ length: 7 * 24 }, (_, i) => {
  const d = Math.floor(i / 24);
  const h = i % 24;
  const evening = Math.exp(-((h - 21) ** 2) / 10);
  const lunch = 0.45 * Math.exp(-((h - 13) ** 2) / 4);
  const weekend = d >= 5 ? 1.15 : 1;
  const wobble = 0.85 + 0.3 * Math.abs(Math.sin(i * 12.9898) % 1);
  return Math.min(1, (evening + lunch) * weekend * wobble * (h < 7 ? 0.1 : 1));
});

const MiniHeatmap = () => (
  <div aria-hidden="true" className="grid gap-[3px]" style={{ gridTemplateColumns: 'repeat(24, minmax(0, 1fr))' }}>
    {HEAT.map((v, i) => (
      <span
        key={i}
        className="heat-cell aspect-square rounded-[3px]"
        style={
          {
            backgroundColor: v > 0.92 ? 'rgb(var(--mint))' : `rgb(var(--p1) / ${0.08 + v * 0.85})`,
            '--i': (i % 24) + Math.floor(i / 24),
          } as React.CSSProperties
        }
      />
    ))}
  </div>
);

const MiniShare = () => (
  <div aria-hidden="true" className="space-y-3">
    {[
      ['rgb(var(--p1))', 58],
      ['rgb(var(--p2))', 42],
    ].map(([c, w], i) => (
      <div key={i} className="flex items-center gap-3">
        <span className="w-6 h-6 rounded-full shrink-0" style={{ backgroundColor: c as string }} />
        <span className="h-2.5 flex-1 rounded-full bg-ink/[0.06] overflow-hidden">
          <span className="block h-full rounded-full" style={{ width: `${w}%`, backgroundColor: c as string }} />
        </span>
      </div>
    ))}
  </div>
);

const MiniBubbles = () => (
  <div aria-hidden="true" className="space-y-2 text-sm">
    <div className="w-fit max-w-[80%] rounded-2xl rounded-bl-md bg-ink/[0.06] px-3.5 py-2">are you up?</div>
    <div className="ml-auto w-fit max-w-[80%] rounded-2xl rounded-br-md bg-mint text-[rgb(var(--on-mint))] px-3.5 py-2">
      always 😂
    </div>
  </div>
);

const MiniCard = () => (
  <div aria-hidden="true" className="relative h-full min-h-[9rem]">
    <div className="absolute right-0 top-0 w-[8.5rem] aspect-[4/5] rounded-2xl bg-ink p-3.5 text-paper rotate-[4deg] transition-transform duration-700 ease-fluid group-hover:rotate-[7deg] shadow-[0_20px_40px_-24px_rgb(0_0_0/0.6)]">
      <div className="h-1.5 w-10 rounded-full bg-paper/30" />
      <div className="mt-3 h-6 w-16 rounded-md bg-mint" />
      <div className="mt-3 space-y-1.5">
        <div className="h-1.5 rounded-full bg-paper/20" />
        <div className="h-1.5 w-4/5 rounded-full bg-paper/20" />
        <div className="h-1.5 w-3/5 rounded-full bg-paper/20" />
      </div>
    </div>
    <div className="absolute right-[6.5rem] top-5 w-[7.5rem] aspect-[4/5] rounded-2xl bg-mint p-3.5 -rotate-[5deg] transition-transform duration-700 ease-fluid group-hover:-rotate-[8deg]">
      <div className="h-1.5 w-10 rounded-full bg-ink/25" />
      <div className="mt-3 h-6 w-14 rounded-md bg-ink" />
      <div className="mt-3 space-y-1.5">
        <div className="h-1.5 rounded-full bg-ink/15" />
        <div className="h-1.5 w-3/5 rounded-full bg-ink/15" />
      </div>
    </div>
  </div>
);

const FEATURES: { title: string; body: string; visual: React.ReactNode; span: string }[] = [
  {
    title: 'Activity',
    body: 'A calendar with every day you talked, a heatmap of weekdays against hours, and your longest streak and longest silence.',
    visual: <MiniHeatmap />,
    span: 'md:col-span-7',
  },
  {
    title: 'People',
    body: 'Who sends more messages, who usually starts a conversation and who ends it.',
    visual: <MiniShare />,
    span: 'md:col-span-5',
  },
  {
    title: 'Words and emoji',
    body: 'The words and emoji each person uses most. You can also search for any word.',
    visual: <MiniBubbles />,
    span: 'md:col-span-5 md:order-last',
  },
  {
    title: 'Share card',
    body: 'A 1080 × 1350 image of the main numbers. Hide names first and it says Person A and Person B.',
    visual: <MiniCard />,
    span: 'md:col-span-7 md:order-last',
  },
];

const STEPS: { app: string; icon: string; steps: string[] }[] = [
  {
    app: 'WhatsApp',
    icon: 'whatsapp',
    steps: ['Open the chat and tap the contact or group name.', 'Choose Export chat, then Without media.', 'Open the .txt or .zip here.'],
  },
  {
    app: 'Telegram',
    icon: 'telegram',
    steps: [
      'In Telegram Desktop, open the chat menu (⋮).',
      'Choose Export chat history and untick media.',
      'Pick Machine-readable JSON and open result.json here.',
    ],
  },
];

/** Progress while a file is read: a typing bubble, the two steps, and the seconds so far. */
const LoadingSteps: React.FC<{ progress: Progress }> = ({ progress }) => {
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    const started = performance.now();
    const id = window.setInterval(() => setSeconds((performance.now() - started) / 1000), 100);
    return () => window.clearInterval(id);
  }, []);
  const steps = [
    { label: 'Loading the analysis engine', done: progress.phase === 'analysing' },
    { label: 'Counting your messages', done: false },
  ];
  const current = progress.phase === 'preparing' ? 0 : 1;
  return (
    <div aria-live="polite" className="fade-in mt-auto">
      <div className="w-fit rounded-2xl rounded-bl-md bg-surface px-4 py-3 flex gap-1.5" aria-hidden="true">
        {[0, 1, 2].map((i) => (
          <span key={i} className="typing-dot w-2 h-2 rounded-full bg-ink" style={{ animationDelay: `${i * 150}ms` }} />
        ))}
      </div>
      <p className="mt-5 num text-xs text-muted truncate">{progress.name}</p>
      <ol className="mt-4 space-y-2.5">
        {steps.map((step, i) => (
          <li key={step.label} className={`flex items-center gap-3 transition-colors duration-500 ${i > current ? 'text-muted' : ''}`}>
            <span
              className={`grid place-items-center w-5 h-5 rounded-full text-[11px] transition-all duration-500 ease-fluid ${
                step.done ? 'bg-mint text-[rgb(var(--on-mint))] scale-100' : i === current ? 'ring-2 ring-p1 scale-90' : 'ring-1 ring-ink/20 scale-90'
              }`}
              aria-hidden="true"
            >
              {step.done ? '✓' : ''}
            </span>
            <span className="font-display text-lg">
              {step.label}
              {i === current && <span className="blink">…</span>}
            </span>
          </li>
        ))}
      </ol>
      <div className="mt-6 flex items-center gap-3">
        <div className="h-1.5 flex-1 rounded-full bg-ink/[0.06] overflow-hidden">
          <div className="w-full h-full rounded-full shimmer" />
        </div>
        <span className="num text-xs text-muted w-12 text-right">{seconds.toFixed(1)}s</span>
      </div>
    </div>
  );
};

export const UploadDropzone: React.FC<UploadDropzoneProps> = ({
  onFileUpload,
  onLoadSample,
  isLoading,
  progress,
  error,
}) => {
  const [isDragging, setIsDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const pick = (files: FileList | null) => {
    if (files && files.length > 0) onFileUpload(files[0]);
  };
  const choose = () => !isLoading && inputRef.current?.click();
  const stagger = (i: number) => ({ animationDelay: `${120 + i * 110}ms` });

  return (
    <>
      {/* Hero: copy on the left, the dropzone on the right. */}
      <section className="grid lg:grid-cols-12 gap-x-10 gap-y-12 items-start content-center min-h-[calc(100dvh-8rem)] pb-16">
        <div className="lg:col-span-7">
          <p className="rise-in eyebrow mb-7" style={stagger(0)}>
            <span className="eyebrow-dot" />
            Free, open source, no sign-up
          </p>
          <h1
            className="rise-in font-display text-[clamp(2.75rem,6.6vw,5.75rem)] leading-[0.98] !tracking-[-0.05em]"
            style={stagger(1)}
          >
            <span className="highlight isolate">Stats</span> for your WhatsApp and Telegram chats
          </h1>
          <p className="rise-in mt-7 text-lg text-muted leading-relaxed max-w-xl" style={stagger(2)}>
            Open a chat export to see who sends more messages, what time of day you talk, how long replies take and
            which words each person uses most. Your browser does the counting, so the chat never leaves your device.
          </p>
          <div className="rise-in mt-10 flex flex-wrap items-center gap-3" style={stagger(3)}>
            <button onClick={choose} disabled={isLoading} className="group btn-solid btn-lg w-full sm:w-auto justify-between">
              Open a chat export
              <span className="btn-icon">
                <Arrow />
              </span>
            </button>
            <button onClick={onLoadSample} disabled={isLoading} className="btn min-h-[3.25rem] px-6 w-full sm:w-auto">
              Try the sample chat
            </button>
          </div>
          <p className="rise-in mt-6 num text-xs text-muted" style={stagger(4)}>
            .txt, .json or .zip, up to 50 MB
          </p>
        </div>

        <div className="lg:col-span-5 rise-in" style={stagger(3)}>
          <div className="shell">
            <div
              role="button"
              tabIndex={0}
              aria-label="Choose a chat export file"
              aria-busy={isLoading}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  choose();
                }
              }}
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDragging(false);
                if (!isLoading) pick(e.dataTransfer.files);
              }}
              onClick={choose}
              className={`core group relative overflow-hidden p-7 sm:p-9 min-h-[24rem] flex flex-col transition-[transform,background-color] duration-700 ease-fluid focus-visible:!rounded-[calc(2rem-6px)] ${
                isLoading ? 'cursor-progress' : 'cursor-pointer hover:-translate-y-0.5'
              } ${isDragging ? 'dropzone-ring !bg-mint/20 scale-[1.01]' : ''}`}
            >
              <input
                ref={inputRef}
                type="file"
                accept=".txt,.json,.zip"
                onChange={(e) => {
                  pick(e.target.files);
                  e.target.value = ''; // lets the same file be chosen again after an error
                }}
                className="hidden"
                disabled={isLoading}
              />

              <div className="flex items-center justify-between">
                <div className="flex -space-x-2">
                  {['whatsapp', 'telegram'].map((n, i) => (
                    <span
                      key={n}
                      className={`grid place-items-center w-11 h-11 rounded-full bg-card ring-4 ring-card transition-transform duration-500 ease-fluid ${
                        isDragging ? (i ? 'translate-x-2 -translate-y-1 rotate-12' : '-translate-y-1 -rotate-12') : ''
                      }`}
                    >
                      <img src={icon(n)} alt="" width={30} height={30} className="w-[30px] h-[30px]" />
                    </span>
                  ))}
                </div>
              </div>

              {isLoading && progress ? (
                <LoadingSteps progress={progress} />
              ) : (
                <div className="mt-auto">
                  <span
                    className={`grid place-items-center w-12 h-12 rounded-full bg-mint text-[rgb(var(--on-mint))] mb-6 transition-transform duration-700 ease-fluid group-hover:-translate-y-1 ${
                      isDragging ? 'scale-125 -translate-y-2' : 'float'
                    }`}
                  >
                    <UploadGlyph />
                  </span>
                  <p className="font-display text-2xl sm:text-[1.75rem] leading-tight">
                    {isLoading ? 'Loading…' : isDragging ? 'Drop the file' : 'Drop your export here'}
                  </p>
                  <p className="mt-1.5 text-sm text-muted">or click to pick a file</p>
                  <ul className="mt-7 flex flex-wrap gap-2" aria-label="Accepted files">
                    {[
                      ['text', 'WhatsApp .txt'],
                      ['json', 'Telegram result.json'],
                      ['zip', '.zip of either'],
                    ].map(([ic, label]) => (
                      <li key={ic} className="inline-flex items-center gap-1.5 rounded-full bg-surface pl-1.5 pr-3 py-1 text-xs">
                        <img src={icon(ic)} alt="" width={18} height={18} className="w-[18px] h-[18px]" />
                        {label}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>
          {error && (
            <p role="alert" className="fade-in mt-4 rounded-2xl bg-danger/10 px-4 py-3 text-sm text-danger">
              {error}
            </p>
          )}
        </div>
      </section>

      {/* What you get: an asymmetric bento. */}
      <section aria-labelledby="features" className="py-24 sm:py-32">
        <Reveal className="max-w-2xl mb-14">
          <h2 id="features" className="font-display text-4xl sm:text-6xl leading-[1.02]">
            What's in the report
          </h2>
          <p className="mt-5 text-lg text-muted">
            Ten sections: people, activity, conversations, writing style, words, word search, emoji, links and media, a
            share card, and downloads as JSON or CSV.
          </p>
        </Reveal>
        <div className="grid md:grid-cols-12 gap-4">
          {FEATURES.map((f, i) => (
            <Reveal key={f.title} delay={i} className={`shell group ${f.span}`}>
              <div
                className={`core h-full p-7 sm:p-8 flex gap-8 transition-transform duration-700 ease-fluid group-hover:-translate-y-0.5 ${
                  'flex-col'
                }`}
              >
                <div>
                  <h3 className="font-display text-2xl">{f.title}</h3>
                  <p className="mt-2 text-muted leading-relaxed">{f.body}</p>
                </div>
                <div className="mt-auto">{f.visual}</div>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* How to export. */}
      <section aria-labelledby="export-help" className="py-24 sm:py-32">
        <Reveal className="max-w-2xl mb-14">
          <h2 id="export-help" className="font-display text-4xl sm:text-6xl leading-[1.02]">
            How to export a chat
          </h2>
        </Reveal>
        <div className="grid md:grid-cols-2 gap-4">
          {STEPS.map((s, i) => (
            <Reveal key={s.app} delay={i} className="shell">
              <div className="core h-full p-7 sm:p-9">
                <div className="flex items-center gap-3">
                  <img src={icon(s.icon)} alt="" width={36} height={36} className="w-9 h-9" />
                  <h3 className="font-display text-2xl">From {s.app}</h3>
                </div>
                <ol className="mt-8 space-y-5">
                  {s.steps.map((step, n) => (
                    <li key={n} className="grid grid-cols-[2.25rem_1fr] items-baseline gap-2">
                      <span className="num text-xs text-muted">{String(n + 1).padStart(2, '0')}</span>
                      <span className="leading-relaxed">{step}</span>
                    </li>
                  ))}
                </ol>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* Privacy band. */}
      <section aria-labelledby="privacy" className="py-24 sm:py-32">
        <Reveal className="shell">
          <div className="core !bg-[#151515] text-[#f5f5f5] ring-1 ring-white/10 p-8 sm:p-14 grid lg:grid-cols-12 gap-10">
            <div className="lg:col-span-5">
              <h2 id="privacy" className="font-display text-4xl sm:text-5xl leading-[1.04]">
                Your chat stays on your device
              </h2>
              <p className="mt-5 text-white/65 leading-relaxed">
                ConvoMetrics has no server and no accounts. The page you're on reads the file and works out every number
                itself.
              </p>
            </div>
            <ul className="lg:col-span-7 grid gap-3">
              {[
                ['Read in your browser', 'ZIP files are unpacked in memory, and the analysis runs in a background worker.'],
                ['Nothing uploaded', 'The page only downloads its own code and the analysis engine, both from this site.'],
                ['Cleared when you leave', 'Close the tab or open another file and the chat and its results are gone.'],
              ].map(([t, b]) => (
                <li key={t} className="rounded-[1.25rem] bg-white/[0.06] p-5 sm:px-6 sm:grid sm:grid-cols-[17rem_1fr] sm:gap-6 sm:items-baseline">
                  <h3 className="font-display text-2xl">{t}</h3>
                  <p className="mt-2 sm:mt-0 text-sm text-white/60 leading-relaxed">{b}</p>
                </li>
              ))}
            </ul>
          </div>
        </Reveal>
      </section>
    </>
  );
};
