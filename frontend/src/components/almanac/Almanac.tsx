import React, { useEffect, useRef } from 'react';
import { ChatAnalytics } from '../../types';
import { DOCK } from '../../lib/dock';
import { formatDates, formatSpan, plural } from '../../lib/format';
import { RangeParams } from '../../lib/localAnalysis';
import { scrollStyle, useActiveSection } from '../../lib/motion';
import { useNames } from '../../lib/names';
import { DAY_ROOM } from '../../lib/tide';
import { useMedia } from '../../lib/useNarrow';
import { usePageInset } from '../../lib/usePageInset';
import { titleSize, whoOf } from '../../lib/who';
import { RangeFilter } from '../RangeFilter';
import { Mark } from '../tide/Mark';
import { TideCurve } from '../tide/TideCurve';
import { TitleBlock } from '../tide/TitleBlock';
import { IconPlay, IconShare } from '../tide/icons';
import { ClockChapter } from './ClockChapter';
import { CurrentsChapter } from './CurrentsChapter';
import { FlotsamChapter } from './FlotsamChapter';
import { HarbourChapter } from './HarbourChapter';
import { SoundingsChapter } from './SoundingsChapter';
import { TidesChapter } from './TidesChapter';

/** The bar uses plain words; the chapter's water name waits at its title. */
const CHAPTERS = [
  { id: 'tides', label: 'Days' },
  { id: 'currents', label: 'People' },
  { id: 'clock', label: 'Hours' },
  { id: 'soundings', label: 'Words' },
  { id: 'flotsam', label: 'Media' },
  { id: 'harbour', label: 'Share' },
];
const IDS = CHAPTERS.map((c) => c.id);

const ChapterBar: React.FC<{ note: string }> = ({ note }) => {
  const active = useActiveSection(IDS, 140);
  const list = useRef<HTMLUListElement>(null);
  useEffect(() => {
    // Keep the current chapter in view on narrow screens without moving the page.
    const ul = list.current;
    const el = ul?.querySelector<HTMLElement>('[aria-current]');
    if (ul && el) ul.scrollTo({ left: el.offsetLeft - ul.clientWidth / 2 + el.offsetWidth / 2, behavior: scrollStyle() });
  }, [active]);
  return (
    <nav aria-label="Chapters" className="sticky top-0 z-30 bg-paper/95 backdrop-blur-sm border-b border-rule">
      <div className="wrap flex items-center gap-3">
        <a href="#main" aria-label="Back to the top" className="hidden md:block shrink-0 rounded-md">
          <Mark className="w-7 h-7" />
        </a>
        <ul ref={list} className="relative flex flex-1 justify-between md:justify-start md:gap-2 overflow-x-auto [scrollbar-width:none] -mx-2">
          {CHAPTERS.map((c) => (
            <li key={c.id} className="shrink-0">
              <a href={`#${c.id}`} aria-current={active === c.id ? 'location' : undefined} className="chapter-link">
                {c.label}
              </a>
            </li>
          ))}
        </ul>
        <p className="hidden md:block shrink min-w-0 truncate text-sm text-muted">{note}</p>
      </div>
    </nav>
  );
};

interface AlmanacProps {
  data: ChatAnalytics;
  isLoading: boolean;
  error: string | null;
  onApplyRange: (range: RangeParams) => void;
  onReplay: () => void;
}

/** The report: the chat's own tide first, then its chapters. */
export const Almanac: React.FC<AlmanacProps> = ({ data, isLoading, error, onApplyRange, onReplay }) => {
  const who = whoOf(data, useNames());
  const inset = usePageInset();
  const { overview: o } = data;
  const span = formatDates(o.date_start, o.date_end);
  const lined = useMedia(`(min-width: ${o.span_days * DAY_ROOM}px)`); // room for a line a day

  return (
    <>
      <section aria-labelledby="almanac-title" className="relative h-[100svh] min-h-[35rem] flex flex-col pt-[4.5rem] md:pt-24">
        <div className="wrap flex items-start justify-between gap-10">
          <div className="min-w-0">
          <h1
            id="almanac-title"
            className="water leading-[0.98] tracking-[-0.025em] break-words line-clamp-3 pb-[0.12em]"
            style={{ fontSize: titleSize(who) }}
          >
            {who}
          </h1>
          <p className="mt-3 md:mt-4 text-base md:text-lg text-muted">
            {/chat$/i.test(data.platform) ? `The ${data.platform.toLowerCase()}` : `${data.platform} chat`}, {span}
          </p>
          </div>
          <TitleBlock>
            <p>
              {plural(o.total_messages, 'message')} in {formatSpan(o.span_days)}
            </p>
            <p>
              The wave smooths out the daily counts.{lined ? ' Each line is one day.' : ''} Move across it to read any one day.
            </p>
          </TitleBlock>
        </div>
        <p className="wrap lg:hidden mt-1.5 text-sm text-muted">The wave smooths out the days. {lined ? 'Each line is one. ' : ''}Drag to read one.</p>
        <div className="relative flex-1 min-h-[10rem] mt-3 lg:mt-4">
          <TideCurve
            days={data.timeline.daily}
            height="fill"
            scrub={!isLoading}
            alive
            waiting={isLoading}
            marks={!isLoading}
            levels={!isLoading}
            inset={inset}
            label={`Messages a day, ${span}`}
          />
        </div>
        <div className="relative z-10 bg-paper text-ink" style={DOCK}>
          <div className="wrap py-4 flex flex-col-reverse md:flex-row md:items-center md:justify-between gap-x-8 gap-y-3">
            <RangeFilter range={data.range} disabled={isLoading} onApply={onApplyRange} />
            <div className="flex gap-3 shrink-0">
              <a href="#harbour" className="btn-solid whitespace-nowrap grow md:grow-0">
                <IconShare className="w-[1.125rem] h-[1.125rem]" />
                Make a card
              </a>
              <button data-replay onClick={onReplay} className="btn whitespace-nowrap grow md:grow-0">
                <IconPlay className="w-[1.125rem] h-[1.125rem]" />
                <span>
                  Replay<span className="hidden sm:inline"> the moments</span>
                </span>
              </button>
            </div>
          </div>
          {error && (
            <p role="alert" className="wrap pb-4 text-danger">
              {error}
            </p>
          )}
        </div>
      </section>

      <ChapterBar note={`${who}, ${data.range.start ? span : 'all time'}`} />

      <div aria-busy={isLoading} className={`transition-opacity duration-300 ${isLoading ? 'opacity-50' : ''}`}>
        <TidesChapter data={data} />
        <CurrentsChapter data={data} />
        <ClockChapter data={data} />
        <SoundingsChapter data={data} />
        <FlotsamChapter data={data} />
        <HarbourChapter data={data} />
      </div>
    </>
  );
};
