import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ChatAnalytics } from './types';
import { Progress, RangeParams, analyzeLocally, checkFile, releaseAnalysisWorker, warmAnalysis } from './lib/localAnalysis';
import { glide } from './lib/motion';
import { NamesProvider } from './lib/names';
import { clearPage } from './lib/route';
import { cue } from './lib/sound';
import { titleFromFile } from './lib/who';
import { Start } from './components/Start';

// The report is fetched while the first chat is being read, so the start page stays light.
const loadReport = () => import('./components/Report');
type ReportView = Awaited<ReturnType<typeof loadReport>>['Report'];

type Source = { kind: 'file'; file: File } | { kind: 'sample' };

const ALL_TIME: RangeParams = { start: null, end: null };
const NOBODY: string[] = [];

export const App: React.FC = () => {
  const [data, setData] = useState<ChatAnalytics | null>(null);
  /** Everyone in the whole chat, so names, letters and colours hold whichever dates are counted. */
  const [people, setPeople] = useState(NOBODY);
  const [Report, setReport] = useState<ReportView | null>(null);
  const [source, setSource] = useState<Source | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [progress, setProgress] = useState<Progress | null>(null);
  const [error, setError] = useState<string | null>(null);
  const activeAnalysis = useRef<AbortController | null>(null);

  useEffect(
    () => () => {
      activeAnalysis.current?.abort();
      releaseAnalysisWorker();
    },
    [],
  );

  // On the start page, load the engine once the page is idle so the first file opens faster.
  useEffect(() => {
    if (data) return;
    clearPage(); // a reload loses the chat, so a page left in the address means nothing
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
    // Nothing is shown until the report's own code has arrived, so a dropped connection is an error beside
    // the buttons and not a blank page.
    const report = loadReport().then(
      (m) => m.Report,
      () => null,
    );
    try {
      const file = src.kind === 'file' ? src.file : null;
      const result = await analyzeLocally({ file, range }, setProgress, controller.signal);
      const arrived = await report;
      if (controller.signal.aborted) return;
      if (!arrived) throw new Error('The report could not be loaded. Check your connection, then reload the page.');
      const show = () => {
        setReport(() => arrived);
        setData({ ...result, title: file ? titleFromFile(file.name) : undefined });
        setSource(src);
        setIsLoading(false);
        setProgress(null);
        if (!fresh) return;
        setPeople(result.participants.map((p) => p.name));
        clearPage();
        window.scrollTo({ top: 0, behavior: 'instant' });
      };
      if (!fresh) return show();
      cue('open');
      await glide('open', show);
    } catch (err) {
      if (controller.signal.aborted) return;
      cue('sorry');
      setError(err instanceof Error ? err.message : 'Something went wrong.');
    } finally {
      if (activeAnalysis.current === controller) {
        activeAnalysis.current = null;
        setIsLoading(false);
        setProgress(null);
      }
    }
  };

  const openFile = (file: File) => {
    const problem = checkFile(file);
    if (problem) {
      cue('sorry');
      setError(problem);
    } else run({ kind: 'file', file }, ALL_TIME, true);
  };

  const reset = () => {
    activeAnalysis.current?.abort();
    activeAnalysis.current = null;
    releaseAnalysisWorker();
    setIsLoading(false);
    setProgress(null);
    setData(null);
    setSource(null);
    setError(null);
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  const counted = useMemo(() => data?.participants.map((p) => p.name) ?? NOBODY, [data]);

  if (!data || !Report) return <Start onFile={openFile} onSample={() => run({ kind: 'sample' }, ALL_TIME, true)} isLoading={isLoading} progress={progress} error={error} />;
  return (
    <NamesProvider key={source?.kind === 'file' ? `${source.file.name}${source.file.lastModified}` : 'sample'} people={people} counted={counted}>
      <Report data={data} isLoading={isLoading} error={error} onApplyRange={(range) => source && run(source, range, false)} onReset={() => glide('open', reset)} />
    </NamesProvider>
  );
};

export default App;
