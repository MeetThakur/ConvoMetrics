import React, { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react';
import { ChatAnalytics } from './types';
import { Progress, RangeParams, analyzeLocally, checkFile, releaseAnalysisWorker, warmAnalysis } from './lib/localAnalysis';
import { NamesProvider } from './lib/names';
import { DOCK } from './lib/dock';
import { titleFromFile } from './lib/who';
import { Header, Mark } from './components/Header';
import { StartScreen } from './components/start/StartScreen';

// The report is fetched while the first chat is being read, so the start screen stays light.
const loadStory = () => import('./components/story/TideStory');
const loadAlmanac = () => import('./components/almanac/Almanac');
const TideStory = lazy(() => loadStory().then((m) => ({ default: m.TideStory })));
const Almanac = lazy(() => loadAlmanac().then((m) => ({ default: m.Almanac })));

type Source = { kind: 'file'; file: File } | { kind: 'sample' };

const ALL_TIME: RangeParams = { start: null, end: null };
const REPO = 'https://github.com/MeetThakur/ConvoMetrics';
const NOBODY: string[] = [];

export const App: React.FC = () => {
  const [data, setData] = useState<ChatAnalytics | null>(null);
  const [source, setSource] = useState<Source | null>(null);
  const [story, setStory] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [progress, setProgress] = useState<Progress | null>(null);
  const [error, setError] = useState<string | null>(null);
  const replayed = useRef(false);
  const activeAnalysis = useRef<AbortController | null>(null);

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

  const run = async (src: Source, range: RangeParams, fresh: boolean) => {
    if (activeAnalysis.current) return;
    const controller = new AbortController();
    activeAnalysis.current = controller;
    setIsLoading(true);
    setError(null);
    // Nothing is shown until the report's own code has arrived, so a dropped connection is an error in the
    // dock and not a blank page.
    const report = Promise.all([loadStory(), loadAlmanac()]).then(
      () => true,
      () => false,
    );
    try {
      const file = src.kind === 'file' ? src.file : null;
      const result = await analyzeLocally({ file, range }, setProgress, controller.signal);
      const arrived = await report;
      if (controller.signal.aborted) return;
      if (!arrived) throw new Error('The report could not be loaded. Check your connection, then reload the page.');
      setData({ ...result, title: file ? titleFromFile(file.name) : undefined });
      setSource(src);
      if (fresh) {
        replayed.current = false;
        setStory(true);
        window.scrollTo({ top: 0, behavior: 'instant' });
      }
    } catch (err) {
      if (!controller.signal.aborted) setError(err instanceof Error ? err.message : 'Something went wrong.');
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
    if (problem) setError(problem);
    else run({ kind: 'file', file }, ALL_TIME, true);
  };
  const handleLoadSample = () => run({ kind: 'sample' }, ALL_TIME, true);

  const handleReset = () => {
    activeAnalysis.current?.abort();
    activeAnalysis.current = null;
    releaseAnalysisWorker();
    setIsLoading(false);
    setProgress(null);
    setData(null);
    setSource(null);
    setStory(false);
    setError(null);
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  const closeStory = useCallback(() => {
    setStory(false);
    // After a replay, back to its button. The first time, the control that opened the story is gone.
    const to = replayed.current ? document.querySelector<HTMLElement>('[data-replay]') : null;
    window.setTimeout(() => (to ?? document.getElementById('main'))?.focus({ preventScroll: true }), 0);
  }, []);

  const people = React.useMemo(() => data?.participants.map((p) => p.name) ?? NOBODY, [data]);
  const covered = story && data ? { inert: '' } : {}; // the page rests while the story is over it

  return (
    <NamesProvider people={people}>
      <div {...covered} className="contents">
        <Header onLoadSample={handleLoadSample} onReset={handleReset} hasData={!!data} isLoading={isLoading} />
        <main id="main" data-page tabIndex={-1} className="flex-1 w-full outline-none">
          {!data ? (
            <StartScreen onFileUpload={handleFileUpload} onLoadSample={handleLoadSample} isLoading={isLoading} progress={progress} error={error} />
          ) : (
            <Suspense fallback={<div className="min-h-[100svh]" />}>
              <Almanac
                data={data}
                isLoading={isLoading}
                error={error}
                onApplyRange={(range) => source && run(source, range, false)}
                onReplay={() => {
                  replayed.current = true;
                  setStory(true);
                }}
              />
            </Suspense>
          )}
        </main>
        <footer data-page className="bg-paper text-ink" style={DOCK}>
          <div className="wrap py-8 flex flex-wrap items-center justify-between gap-x-8 gap-y-3 text-sm text-muted">
            <span className="flex items-center gap-2.5">
              <Mark className="w-6 h-6" />
              Everything runs in this browser tab.
            </span>
            <span className="flex flex-wrap gap-x-6 gap-y-2">
              <a href={REPO} target="_blank" rel="noopener noreferrer" className="link hover:text-ink">
                Open source on GitHub
              </a>
              <span>WhatsApp and Telegram are trademarks of their owners.</span>
            </span>
          </div>
        </footer>
      </div>
      {story && data && (
        <Suspense fallback={null}>
          <TideStory data={data} onClose={closeStory} />
        </Suspense>
      )}
    </NamesProvider>
  );
};

export default App;
