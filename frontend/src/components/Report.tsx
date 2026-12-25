import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ChatAnalytics } from '../types';
import { formatDates } from '../lib/format';
import { RangeParams } from '../lib/localAnalysis';
import { useNames } from '../lib/names';
import { Page, usePage } from '../lib/route';
import { useSound } from '../lib/sound';
import { useTheme } from '../lib/theme';
import { whoOf } from '../lib/who';
import {
  IconActivity,
  IconClose,
  IconEmoji,
  IconEye,
  IconEyeOff,
  IconFile,
  IconMedia,
  IconMoon,
  IconMore,
  IconOverview,
  IconPeople,
  IconReplies,
  IconSave,
  IconSound,
  IconStory,
  IconSun,
  IconWords,
  Mark,
} from './icons';
import { Activity } from './pages/Activity';
import { Emoji } from './pages/Emoji';
import { Media } from './pages/Media';
import { Overview } from './pages/Overview';
import { People } from './pages/People';
import { Replies } from './pages/Replies';
import { Save } from './pages/Save';
import { Story } from './pages/Story';
import { Words } from './pages/Words';
import { RangePicker } from './RangePicker';
import { Viewer } from './story/Viewer';

export const NAV: { id: Page; name: string; Icon: React.FC<{ className?: string }> }[] = [
  { id: 'overview', name: 'Overview', Icon: IconOverview },
  { id: 'people', name: 'People', Icon: IconPeople },
  { id: 'activity', name: 'Activity', Icon: IconActivity },
  { id: 'replies', name: 'Replies', Icon: IconReplies },
  { id: 'words', name: 'Words', Icon: IconWords },
  { id: 'emoji', name: 'Emoji', Icon: IconEmoji },
  { id: 'media', name: 'Links and media', Icon: IconMedia },
  { id: 'save', name: 'Save and share', Icon: IconSave },
  { id: 'story', name: 'Story', Icon: IconStory },
];
/** What a phone's tab bar has room for. The rest sit behind More. */
const TABS: Page[] = ['overview', 'people', 'activity', 'words'];

const NavLinks: React.FC<{ page: Page; ids?: Page[]; onGo?: () => void }> = ({ page, ids, onGo }) => (
  <>
    {NAV.filter((n) => !ids || ids.includes(n.id)).map(({ id, name, Icon }) => (
      <a key={id} href={`#${id}`} aria-current={page === id ? 'page' : undefined} className="nav-link" onClick={onGo}>
        <Icon className="w-[19px] h-[19px]" />
        {name}
      </a>
    ))}
  </>
);

const Tools: React.FC<{ onReset: () => void; onDone?: () => void }> = ({ onReset, onDone }) => {
  const { hidden, setHidden } = useNames();
  const [theme, toggle] = useTheme();
  const [sound, toggleSound] = useSound();
  return (
    <>
      <button className="nav-link" aria-pressed={hidden} onClick={() => setHidden(!hidden)}>
        {hidden ? <IconEyeOff className="w-[19px] h-[19px]" /> : <IconEye className="w-[19px] h-[19px]" />}
        {hidden ? 'Show names' : 'Hide names'}
      </button>
      <button className="nav-link" onClick={toggle}>
        {theme === 'dark' ? <IconSun className="w-[19px] h-[19px]" /> : <IconMoon className="w-[19px] h-[19px]" />}
        {theme === 'dark' ? 'Light colours' : 'Dark colours'}
      </button>
      <button className="nav-link" onClick={toggleSound}>
        <IconSound on={sound} className="w-[19px] h-[19px]" />
        {sound ? 'Turn sound off' : 'Turn sound on'}
      </button>
      <button
        className="nav-link"
        onClick={() => {
          onDone?.();
          onReset();
        }}
      >
        <IconFile className="w-[19px] h-[19px]" />
        Open another chat
      </button>
    </>
  );
};

/** The rest of the pages and the settings, on a phone. */
const MoreSheet: React.FC<{ page: Page; onReset: () => void; onClose: () => void }> = ({ page, onReset, onClose }) => {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (el && !el.open) el.showModal();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label="More"
      onClose={onClose}
      onClick={(e) => e.target === e.currentTarget && ref.current?.close()}
      className="sheet-in m-0 mt-auto w-full max-w-none max-h-[88dvh] rounded-t-[20px] bg-side text-ink p-0 backdrop:bg-black/40"
    >
      <div className="p-3 pb-[max(1rem,env(safe-area-inset-bottom))]">
        <div className="flex items-center justify-between pl-3">
          <h2 className="text-[1.125rem]">More</h2>
          <button className="grid place-items-center w-11 h-11 rounded-xl" aria-label="Close" onClick={() => ref.current?.close()}>
            <IconClose />
          </button>
        </div>
        <div className="mt-1 grid gap-0.5 [&_.nav-link]:min-h-[3rem]">
          <NavLinks page={page} ids={NAV.map((n) => n.id).filter((id) => !TABS.includes(id))} onGo={() => ref.current?.close()} />
          <hr className="my-2 mx-3 border-line" />
          <Tools onReset={onReset} onDone={() => ref.current?.close()} />
        </div>
      </div>
    </dialog>
  );
};

/** The frame every page sits in: a sidebar where there is room, tabs along the bottom on a phone. */
export const Frame: React.FC<{ page: Page; onReset: () => void; children: React.ReactNode; /** Drawn small on the start page, not to be used. */ still?: boolean }> = ({ page, onReset, children, still }) => {
  const [more, setMore] = useState(false);
  return (
    <div className={`md:grid md:grid-cols-[15.25rem_minmax(0,1fr)] bg-bg ${still ? '' : 'app-frame min-h-[100dvh]'}`}>
      <aside className={`hidden md:flex flex-col bg-side border-r border-line px-3.5 py-5 ${still ? '' : 'sticky top-0 h-[100dvh] overflow-y-auto'}`}>
        <span className="flex items-center gap-2.5 px-2.5 pb-6 text-[1.0625rem] font-[650] tracking-[-0.02em]">
          <Mark />
          ConvoMetrics
        </span>
        <nav aria-label="Report" className="rail relative grid gap-px">
          <span aria-hidden="true" className="nav-pill" style={{ transform: `translateY(calc(${NAV.findIndex((n) => n.id === page)} * (var(--row) + 1px)))` }} />
          <NavLinks page={page} />
        </nav>
        <div className={`grid gap-px pt-6 ${still ? '' : 'mt-auto'}`}>
          <Tools onReset={onReset} />
        </div>
      </aside>
      {children}
      {!still && (
        <nav aria-label="Report" className="md:hidden fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 bg-bg border-t border-line pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] text-[0.75rem] font-medium">
          <span aria-hidden="true" className="tab-mark" style={{ transform: `translateX(${100 * (TABS.includes(page) ? TABS.indexOf(page) : TABS.length)}%)` }} />
          {NAV.filter((n) => TABS.includes(n.id)).map(({ id, name, Icon }) => (
            <a key={id} href={`#${id}`} aria-current={page === id ? 'page' : undefined} className={`grid justify-items-center content-center gap-0.5 min-h-[3rem] ${page === id ? 'text-ink' : 'text-muted'}`}>
              <Icon className="w-[23px] h-[23px]" />
              {name}
            </a>
          ))}
          <button className={`grid justify-items-center content-center gap-0.5 min-h-[3rem] ${TABS.includes(page) ? 'text-muted' : 'text-ink'}`} aria-haspopup="dialog" onClick={() => setMore(true)}>
            <IconMore className="w-[23px] h-[23px]" />
            More
          </button>
        </nav>
      )}
      {more && <MoreSheet page={page} onReset={onReset} onClose={() => setMore(false)} />}
    </div>
  );
};

/** The chat's name on the overview; elsewhere the page's name, with the chat under it. */
export const PageHead: React.FC<{ data: ChatAnalytics; page: Page; still?: boolean; children?: React.ReactNode }> = ({ data, page, still, children }) => {
  const names = useNames();
  const { overview: o } = data;
  const who = whoOf(data, names);
  const dates = formatDates(o.date_start, o.date_end);
  return (
    <header className="flex flex-wrap items-start justify-between gap-x-8 gap-y-4">
      <div className="min-w-0 max-w-full">
        <h1 id={still ? undefined : 'page-title'} tabIndex={-1} className="text-[1.75rem] md:text-[1.875rem] outline-none [overflow-wrap:anywhere]">
          {page === 'overview' ? who : NAV.find((n) => n.id === page)!.name}
        </h1>
        <p className="mt-1 text-muted [overflow-wrap:anywhere]">{page === 'overview' ? `${data.platform}, ${dates}` : `${who}, ${dates}`}</p>
      </div>
      {children}
    </header>
  );
};

interface ReportProps {
  data: ChatAnalytics;
  isLoading: boolean;
  error: string | null;
  onApplyRange: (range: RangeParams) => void;
  onReset: () => void;
}

export const Report: React.FC<ReportProps> = ({ data, isLoading, error, onApplyRange, onReset }) => {
  const page = usePage();
  const [playing, setPlaying] = useState<number | null>(null);
  const opener = useRef<HTMLElement | null>(null);

  // A new chat or page starts at its top, with focus on its heading so a screen reader says where it is.
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
    document.getElementById('page-title')?.focus({ preventScroll: true });
  }, [page]);

  // Counting other dates draws the page again. If that took the button that was pressed, focus goes to the heading.
  useEffect(() => {
    if (document.activeElement === document.body) document.getElementById('page-title')?.focus({ preventScroll: true });
  }, [data]);

  // Readings and selections belong to the dates they were made on. The words page keeps its search.
  const { start, end } = data.range;
  const view = page === 'words' ? page : `${page} ${start} ${end}`;

  const play = (from: number) => {
    opener.current = document.activeElement as HTMLElement | null;
    setPlaying(from);
  };
  const stop = useCallback(() => {
    setPlaying(null);
    window.setTimeout(() => opener.current?.focus({ preventScroll: true }), 0);
  }, []);

  const covered = playing !== null ? { inert: '' } : {}; // the page rests while the story is over it
  return (
    <>
      <div {...covered}>
        <Frame page={page} onReset={onReset}>
          <main id="main" data-report={page} className="min-w-0 px-[1.125rem] md:px-10 xl:px-14 pt-5 md:pt-8 pb-[7.5rem] md:pb-20">
            <div className="max-w-[70rem] mx-auto">
              <PageHead data={data} page={page}>
                <div className="w-full md:w-auto">
                  <RangePicker range={data.range} disabled={isLoading} onApply={onApplyRange} />
                  <p role="status" className={isLoading ? 'mt-2 text-[0.9063rem] text-muted md:text-right' : 'sr-only'}>
                    {isLoading ? 'Counting again…' : ''}
                  </p>
                  {error && (
                    <p role="alert" className="mt-2 text-danger md:text-right">
                      {error}
                    </p>
                  )}
                </div>
              </PageHead>
              <div key={view} aria-busy={isLoading} {...(isLoading ? { inert: '' } : {})} className={`page-in transition-opacity duration-200 ${isLoading ? 'opacity-40' : ''}`}>
                {page === 'overview' && <Overview data={data} onApplyRange={onApplyRange} />}
                {page === 'people' && <People data={data} />}
                {page === 'activity' && <Activity data={data} />}
                {page === 'replies' && <Replies data={data} />}
                {page === 'words' && <Words data={data} />}
                {page === 'emoji' && <Emoji data={data} />}
                {page === 'media' && <Media data={data} />}
                {page === 'save' && <Save data={data} />}
                {page === 'story' && <Story data={data} onPlay={play} />}
              </div>
            </div>
          </main>
        </Frame>
      </div>
      {playing !== null && <Viewer data={data} from={playing} onClose={stop} />}
    </>
  );
};
