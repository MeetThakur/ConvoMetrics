import React, { useEffect, useRef, useState } from 'react';
import { ChatAnalytics } from './types';
import { Progress, RangeParams, analyzeLocally, checkFile, releaseAnalysisWorker, warmAnalysis } from './lib/localAnalysis';
import { NamesProvider, useNames } from './lib/names';
import { Reveal, useActiveSection } from './lib/motion';
import { formatDate, formatSpan } from './lib/format';
import { Header, Mark } from './components/Header';
import { UploadDropzone } from './components/UploadDropzone';
import { ChatWrapped } from './components/ChatWrapped';
import { MetricsOverview } from './components/MetricsOverview';
import { RangeFilter } from './components/RangeFilter';
import { RenamePanel } from './components/RenamePanel';
import { ExportBar } from './components/ExportBar';
import { ShareCard } from './components/ShareCard';
import { EmojiBurst } from './components/EmojiBurst';
import { OverviewTab } from './components/Tabs/OverviewTab';
import { ActivityTab } from './components/Tabs/ActivityTab';
import { ConversationsTab } from './components/Tabs/ConversationsTab';
import { StyleTab } from './components/Tabs/StyleTab';
import { WordsTab } from './components/Tabs/WordsTab';
import { WordSearcherTab } from './components/Tabs/WordSearcherTab';
import { EmojiTab } from './components/Tabs/EmojiTab';
import { MediaTab } from './components/Tabs/MediaTab';

type Source = { kind: 'file'; file: File } | { kind: 'sample' };

const SECTIONS = [
  { id: 'people', label: 'People' },
  { id: 'activity', label: 'Activity' },
  { id: 'conversations', label: 'Conversations' },
  { id: 'style', label: 'Style' },
  { id: 'words', label: 'Words' },
  { id: 'search', label: 'Word search' },
  { id: 'emoji', label: 'Emoji' },
  { id: 'media', label: 'Links & media' },
  { id: 'share', label: 'Share' },
  { id: 'export', label: 'Export' },
];
const SECTION_IDS = SECTIONS.map((s) => s.id);

const GroupHeading: React.FC<{ id: string; children: React.ReactNode }> = ({ id, children }) => {
  const n = SECTION_IDS.indexOf(id) + 1;
  return (
    <Reveal as="div" className="mt-28 sm:mt-36 mb-8 scroll-mt-28" id={id}>
      <p className="eyebrow mb-5">
        <span className="num">{String(n).padStart(2, '0')}</span>
        <span aria-hidden="true">/</span>
        <span className="num">{String(SECTION_IDS.length).padStart(2, '0')}</span>
      </p>
      <h2 className="font-display text-4xl sm:text-6xl leading-[1.02]">{children}</h2>
    </Reveal>
  );
};

const NO_RANGE: RangeParams = { start: null, end: null };

/** The headline over the dashboard: who, and when. */
const Title: React.FC<{ data: ChatAnalytics }> = ({ data }) => {
  const { label } = useNames();
  const names = data.participants.map((p) => label(p.name));
  const who =
    names.length === 1
      ? names[0]
      : names.length === 2
      ? `${names[0]} & ${names[1]}`
      : names.length <= 4
      ? `${names.slice(0, -1).join(', ')} & ${names[names.length - 1]}`
      : `${names.slice(0, 3).join(', ')} & ${names.length - 3} more`;
  return (
    <div className="pt-6 sm:pt-12 mb-10">
      <p className="rise-in eyebrow mb-6">
        <span className="eyebrow-dot" />
        {data.platform} · {formatSpan(data.overview.span_days)}
      </p>
      <h1
        className="rise-in font-display text-[clamp(2.75rem,7vw,6rem)] leading-[0.98] !tracking-[-0.05em] break-words"
        style={{ animationDelay: '80ms' }}
      >
        {who}
      </h1>
      <p className="rise-in mt-5 num text-sm text-muted" style={{ animationDelay: '160ms' }}>
        {formatDate(data.overview.date_start)} <span aria-hidden="true">→</span> {formatDate(data.overview.date_end)}
      </p>
    </div>
  );
};

/** Section links in a floating dock pinned to the bottom of the screen. */
const Nav: React.FC<{ after: React.RefObject<HTMLElement> }> = ({ after }) => {
  const active = useActiveSection(SECTION_IDS);
  const listRef = useRef<HTMLDivElement>(null);
  // The dock rises in once the headline numbers have scrolled away.
  const [shown, setShown] = useState(false);
  const [pill, setPill] = useState<{ x: number; w: number } | null>(null);
  useEffect(() => {
    const el = after.current;
    if (!el || !('IntersectionObserver' in window)) return setShown(true);
    const io = new IntersectionObserver(([e]) => setShown(!e.isIntersecting && e.boundingClientRect.top < 0));
    io.observe(el);
    return () => io.disconnect();
  }, [after]);
  useEffect(() => {
    // Keep the active link centred in the dock without touching the page's own scroll,
    // and slide the highlight under it.
    const list = listRef.current;
    const el = list?.querySelector<HTMLElement>('[aria-current]');
    if (list && el) {
      list.scrollTo({ left: el.offsetLeft - list.clientWidth / 2 + el.offsetWidth / 2, behavior: 'smooth' });
      setPill({ x: el.offsetLeft, w: el.offsetWidth });
    }
  }, [active, shown]);
  return (
    <nav
      aria-label="Sections"
      className={`fixed inset-x-0 bottom-4 z-20 flex justify-center px-4 pointer-events-none transition-[transform,opacity] duration-700 ease-fluid motion-reduce:transition-none ${
        shown ? 'translate-y-0 opacity-100' : 'translate-y-24 opacity-0'
      }`}
    >
      <div
        ref={listRef}
        className={`${shown ? 'pointer-events-auto' : 'invisible'} relative max-w-full flex gap-1 overflow-x-auto rounded-full bg-paper/75 backdrop-blur-xl p-1.5 ring-1 ring-ink/[0.08] shadow-[0_16px_40px_-20px_rgb(0_0_0/0.45)] [scrollbar-width:none]`}
      >
        {pill && (
          <span
            aria-hidden="true"
            className="absolute left-0 top-1.5 bottom-1.5 rounded-full bg-ink transition-[transform,width] duration-500 ease-fluid"
            style={{ width: pill.w, transform: `translateX(${pill.x}px)` }}
          />
        )}
        {SECTIONS.map((sec) => (
          <a
            key={sec.id}
            href={`#${sec.id}`}
            aria-current={active === sec.id ? 'location' : undefined}
            className={`chip relative whitespace-nowrap hover:!bg-transparent ${
              active === sec.id ? '!text-paper' : ''
            }`}
          >
            {sec.label}
          </a>
        ))}
      </div>
    </nav>
  );
};

export const App: React.FC = () => {
  const [data, setData] = useState<ChatAnalytics | null>(null);
  const [source, setSource] = useState<Source | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [progress, setProgress] = useState<Progress | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [burst, setBurst] = useState(0);
  const activeAnalysis = useRef<AbortController | null>(null);
  const overviewEnd = useRef<HTMLDivElement>(null);

  useEffect(() => () => {
    activeAnalysis.current?.abort();
    releaseAnalysisWorker();
  }, []);

  // On the start screen, load the engine once the page is idle so the first file opens faster.
  useEffect(() => {
    if (data) return;
    const idle = window.requestIdleCallback ?? ((cb: () => void) => window.setTimeout(cb, 1200));
    const cancel = window.cancelIdleCallback ?? window.clearTimeout;
    const id = idle(() => warmAnalysis(), { timeout: 2500 });
    return () => cancel(id);
  }, [data]);

  const run = async (src: Source, range: RangeParams, celebrate = false) => {
    if (activeAnalysis.current) return;
    const controller = new AbortController();
    activeAnalysis.current = controller;
    setIsLoading(true);
    setError(null);
    try {
      const file = src.kind === 'file' ? src.file : null;
      const result = await analyzeLocally({ file, range }, setProgress, controller.signal);
      if (controller.signal.aborted) return;
      setData(result);
      setSource(src);
      if (celebrate) setBurst((n) => n + 1);
      if (!data) window.scrollTo({ top: 0 });
    } catch (err) {
      if (!controller.signal.aborted) {
        setError(err instanceof Error ? err.message : 'Something went wrong.');
      }
    } finally {
      if (activeAnalysis.current === controller) {
        activeAnalysis.current = null;
        setIsLoading(false);
        setProgress(null);
      }
    }
  };

  const handleFileUpload = (file: File) => {
    const problem = checkFile(file);
    if (problem) {
      setError(problem);
      return;
    }
    setSearchQuery('');
    run({ kind: 'file', file }, NO_RANGE, true);
  };

  const handleLoadSample = () => {
    setSearchQuery('');
    run({ kind: 'sample' }, NO_RANGE, true);
  };

  const handleApplyRange = (range: RangeParams) => {
    if (source) run(source, range);
  };

  const handleReset = () => {
    activeAnalysis.current?.abort();
    activeAnalysis.current = null;
    releaseAnalysisWorker();
    setIsLoading(false);
    setProgress(null);
    setData(null);
    setSource(null);
    setError(null);
    setSearchQuery('');
    window.scrollTo({ top: 0 });
  };

  const handleSelectWord = (word: string) => {
    setSearchQuery(word);
    document.getElementById('search')?.scrollIntoView({ behavior: 'smooth' });
  };

  const people = data?.participants.map((p) => p.name) ?? [];

  return (
    <NamesProvider people={people}>
      <div className="min-h-[100dvh] flex flex-col">
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-24 focus:z-40 btn-solid">
          Skip to content
        </a>
        <Header
          onLoadSample={handleLoadSample}
          onReset={handleReset}
          hasData={!!data}
          isLoading={isLoading}
        />

        <main id="main" className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-8 pt-28 pb-10">
          {!data ? (
            <UploadDropzone
              onFileUpload={handleFileUpload}
              onLoadSample={handleLoadSample}
              isLoading={isLoading}
              progress={progress}
              error={error}
            />
          ) : (
            <div
              aria-busy={isLoading}
              className={`transition-[opacity,filter] duration-500 ease-fluid ${isLoading ? 'opacity-60 saturate-50' : ''}`}
            >
              {burst > 0 && <EmojiBurst seed={burst} emojis={data.emojis.overall.map((e) => e.emoji)} />}
              {isLoading && (
                <div aria-hidden="true" className="fixed inset-x-0 top-0 z-40 h-[3px] overflow-hidden">
                  <div className="top-progress h-full w-full rounded-full bg-p1" />
                </div>
              )}
              <Title data={data} />

              {error && (
                <p role="alert" className="fade-in mb-6 rounded-2xl bg-danger/10 px-4 py-3 text-sm text-danger">
                  {error}
                </p>
              )}
              <div className="rise-in mb-4 flex flex-col gap-3" style={{ animationDelay: '220ms' }}>
                <RangeFilter range={data.range} disabled={isLoading} onApply={handleApplyRange} />
                <RenamePanel people={people} />
              </div>

              <MetricsOverview overview={data.overview} />
              <div ref={overviewEnd} aria-hidden="true" />
              <ChatWrapped wrapped={data.wrapped} insights={data.insights} />

              <Nav after={overviewEnd} />

              <GroupHeading id="people">People</GroupHeading>
              <OverviewTab
                participants={data.participants}
                share={data.insights.share_over_time}
                openers={data.insights.openers}
                balance={data.overview.balance}
              />

              <GroupHeading id="activity">Activity</GroupHeading>
              <ActivityTab timeline={data.timeline} insights={data.insights} />

              <GroupHeading id="conversations">Conversations</GroupHeading>
              <ConversationsTab insights={data.insights} />

              <GroupHeading id="style">Style</GroupHeading>
              <StyleTab style={data.insights.style} tone={data.insights.tone} vocabulary={data.insights.vocabulary} />

              <GroupHeading id="words">Words</GroupHeading>
              <WordsTab
                words={data.words}
                participants={data.participants}
                vocabulary={data.insights.vocabulary}
                common={data.insights.common_messages}
                onSelectWord={handleSelectWord}
              />

              <GroupHeading id="search">Word search</GroupHeading>
              <WordSearcherTab index={data.word_index} initialQuery={searchQuery} />

              <GroupHeading id="emoji">Emoji</GroupHeading>
              <EmojiTab emojis={data.emojis} participants={data.participants} />

              <GroupHeading id="media">Links &amp; media</GroupHeading>
              <MediaTab media={data.insights.media} deleted={data.insights.deleted_messages} />

              <GroupHeading id="share">Share</GroupHeading>
              <ShareCard data={data} />

              <GroupHeading id="export">Export</GroupHeading>
              <ExportBar data={data} />
            </div>
          )}
        </main>

        <footer className={`px-4 sm:px-8 pt-10 ${data ? 'pb-28' : 'pb-10'}`}>
          <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-t border-rule/70 pt-6 text-sm text-muted">
            <span className="flex items-center gap-2.5">
              <Mark className="w-5 h-5" />
              Everything runs in your browser.
            </span>
            <span className="flex flex-wrap gap-x-5 gap-y-1">
              <a
                href="https://github.com/MeetThakur/ConvoMetrics"
                target="_blank"
                rel="noopener noreferrer"
                className="link hover:text-ink"
              >
                Open source on GitHub
              </a>
              <span>WhatsApp and Telegram are trademarks of their owners.</span>
            </span>
          </div>
        </footer>
      </div>
    </NamesProvider>
  );
};

export default App;
