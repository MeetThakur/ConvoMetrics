import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ChatAnalytics } from '../../types';
import { everyDay, shortDate, toUtc } from '../../lib/days';
import { Fact, factsOf } from '../../lib/facts';
import { formatSpan, hourLabel, plural } from '../../lib/format';
import { RangeParams } from '../../lib/localAnalysis';
import { useWidth } from '../../lib/motion';
import { useNames } from '../../lib/names';
import { cue, voices } from '../../lib/sound';
import { periodsOf } from '../../lib/periods';
import { useNarrow } from '../../lib/useNarrow';
import { Columns } from '../charts/Columns';
import { Split } from '../charts/Bars';
import { Months } from '../charts/Months';
import { Spark } from '../charts/Spark';
import { IconClose, IconNext, IconPause, IconPlay } from '../icons';
import { Roll } from '../Roll';
import { NextPage, Person, Section, Stats } from '../parts';

/** The total, and the whole chat under it. Reading a bar changes the figure above. */
const Hero: React.FC<{ data: ChatAnalytics; onApplyRange?: (r: RangeParams) => void }> = ({ data, onApplyRange }) => {
  const { label, color } = useNames();
  const narrow = useNarrow();
  const [ref, width] = useWidth<HTMLDivElement>();
  const [at, setAt] = useState<number | null>(null);
  const [pinned, setPinned] = useState<number | null>(null);
  const [only, setOnly] = useState<number | null>(null);
  const { overview: o, insights: ins } = data;
  const periods = useMemo(() => periodsOf(data, narrow ? 24 : 60), [data, narrow]);
  const people = useMemo(() => ins.share_over_time.people.map((name) => ({ name, label: label(name), color: color(name) })), [ins, label, color]);
  const totals = people.map((_, k) => periods.reduce((n, p) => n + p.counts[k], 0));

  /*
   * The chat played back: the bars come in one by one, the total counts up to match, and each person has a
   * voice. A place belongs to the bars it was counted on; a narrower window draws different ones.
   */
  const [place, setPlace] = useState<{ of: typeof periods; i: number } | null>(null);
  const heard = place?.of === periods ? place.i : null;
  const frame = useRef(0);
  const halt = () => {
    cancelAnimationFrame(frame.current);
    setPlace(null);
  };
  useEffect(
    () => () => {
      halt();
      setAt(null);
      setPinned(null);
    },
    [periods],
  );
  const playBack = () => {
    if (heard !== null) return halt();
    setAt(null);
    setPinned(null);
    const parts = (p: (typeof periods)[number]) => (only === null ? p.counts.slice(0, 3) : [p.counts[only]]);
    const max = Math.max(...periods.flatMap(parts), 1);
    const each = Math.min(190, Math.max(100, 5600 / periods.length));
    let before = performance.now();
    let played = 0;
    let i = -1;
    const step = (now: number) => {
      played += Math.min(each, Math.max(0, now - before)); // no further than one bar, so it waits while the tab is hidden
      before = now;
      const k = Math.floor(played / each);
      if (k >= periods.length) {
        cue('end');
        return setPlace(null);
      }
      if (k !== i) {
        i = k;
        setPlace({ of: periods, i: k });
        voices(parts(periods[k]).map((c) => c / max));
      }
      frame.current = requestAnimationFrame(step);
    };
    frame.current = requestAnimationFrame(step);
  };

  const shown = heard === null ? at ?? pinned : null;
  const sofar = heard === null ? null : periods.slice(0, heard + 1).reduce((n, p) => n + (only === null ? p.total : p.counts[only]), 0);
  const period = shown === null ? null : periods[Math.min(shown, periods.length - 1)];
  const picked = pinned === null ? null : periods[Math.min(pinned, periods.length - 1)];
  const figure = sofar ?? (period ? (only === null ? period.total : period.counts[only]) : only === null ? o.total_messages : totals[only]);
  const unit = `${figure === 1 ? 'message' : 'messages'}${only === null ? '' : ` from ${people[only].label}`}`;
  const daily = everyDay(data.timeline.daily);
  const oneDay = o.span_days === 1;

  return (
    <div className="mt-8 md:mt-9">
      <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-5">
        <div>
          <p className="figure text-[clamp(3.25rem,16.4vw,4rem)] md:text-[clamp(4rem,9vw,6.75rem)]" data-total>
            <Roll value={figure} quick={heard !== null || at !== null} />
          </p>
          <p className="mt-2.5 text-[1.0313rem] text-muted">
            {heard !== null
              ? `${unit} by ${periods[heard].label.replace(/^Week/, 'the week').replace(/^.* to /, '')}`
              : period
              ? `${unit} ${period.said}`
              : oneDay
              ? `${unit}, all on ${shortDate(toUtc(o.date_start))}`
              : `${unit} in ${formatSpan(o.span_days)}${only === null ? `, on ${o.days_talked === o.span_days ? 'every one' : o.days_talked.toLocaleString()} of ${o.span_days.toLocaleString()} days` : ''}`}
          </p>
        </div>
        {people.length > 1 && periods.length < 3 && (
          <p className="flex flex-wrap gap-x-5 gap-y-1">
            {people.map((p, k) => (
              <span key={p.name} className="inline-flex items-center gap-2 font-medium">
                <span aria-hidden="true" className="w-[9px] h-[9px] rounded-full" style={{ backgroundColor: p.color }} />
                <span className="max-w-[11rem] truncate">{p.label}</span>
                <span className="font-normal text-muted">{totals[k].toLocaleString()}</span>
              </span>
            ))}
          </p>
        )}
        {people.length > 1 && periods.length >= 3 && (
          <div role="group" aria-label="Show one person" className="-ml-2.5 md:ml-0 md:-mr-2.5 flex flex-wrap gap-x-1 gap-y-0.5">
            {people.map((p, k) => (
              <button
                key={p.name}
                aria-pressed={only === k}
                onClick={() => {
                  halt();
                  setOnly(only === k ? null : k);
                }}
                className={`inline-flex items-center gap-2 rounded-lg px-2.5 min-h-[2.75rem] md:min-h-[2.25rem] text-[0.9375rem] font-medium transition-colors hover:bg-soft ${
                  only === k ? 'bg-soft' : only === null ? '' : 'text-muted'
                }`}
              >
                <span aria-hidden="true" className="w-[9px] h-[9px] rounded-full" style={{ backgroundColor: p.color, opacity: only === null || only === k ? 1 : 0.35 }} />
                <span className="max-w-[11rem] truncate">{p.label}</span>
                <span className="text-muted">{(period ? period.counts[k] : totals[k]).toLocaleString()}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      <div ref={ref} className="mt-6">
        {periods.length >= 3 ? (
          <Months
            periods={periods}
            people={people}
            width={width}
            height={narrow ? 236 : 332}
            at={heard ?? shown}
            upTo={heard}
            onAt={(i) => heard === null && setAt(i)}
            onChoose={
              onApplyRange
                ? (i) => {
                    halt();
                    setPinned(pinned === i ? null : i);
                  }
                : undefined
            }
            only={only}
            label={`Messages by ${ins.share_over_time.granularity}`}
          />
        ) : oneDay ? (
          <Columns label="Messages by hour" height={220} every={6} items={data.timeline.hourly.map((h, i) => ({ label: hourLabel(i), value: h.count }))} />
        ) : (
          <Columns label="Messages a day" height={220} every={Math.ceil(daily.length / 6)} items={daily.map((d) => ({ label: shortDate(toUtc(d.date)), short: shortDate(toUtc(d.date)).replace(/ \d{4}$/, ''), value: d.count }))} />
        )}
      </div>
      {onApplyRange && periods.length >= 3 && (
        <div className="mt-3 min-h-[2.875rem] flex flex-wrap items-center justify-between gap-x-4 gap-y-2.5 text-[0.9375rem] text-muted">
          {picked ? (
            <span className="fade-in flex items-center gap-2 max-w-full">
              <button className="btn !px-4 py-1.5 !whitespace-normal text-left" onClick={() => onApplyRange({ start: picked.start, end: picked.end })}>
                Show only {picked.label.replace(/^Week/, 'the week')}
              </button>
              <button className="btn !px-0 w-[2.875rem] shrink-0 !border-transparent" aria-label="Clear the selection" onClick={() => setPinned(null)}>
                <IconClose className="w-[18px] h-[18px]" />
              </button>
            </span>
          ) : (
            <span className="flex-1 min-w-[10rem]">{`Select a ${ins.share_over_time.periods.length > periods.length ? 'bar' : ins.share_over_time.granularity} to look at it on its own.`}</span>
          )}
          <button onClick={playBack} className="btn !px-4 shrink-0 text-ink">
            {heard === null ? <IconPlay className="w-[18px] h-[18px]" /> : <IconPause className="w-[18px] h-[18px]" />}
            {heard === null ? 'Play it back' : 'Stop'}
          </button>
        </div>
      )}
    </div>
  );
};

const FactRow: React.FC<{ fact: Fact }> = ({ fact }) => (
  <li className="ruled border-t border-line">
    <a href={`#${fact.page}`} className="group grid grid-cols-[minmax(0,1fr)_6.5rem] md:grid-cols-[minmax(0,1fr)_9.375rem_1.25rem] items-center gap-4 md:gap-5 py-[1.125rem]">
      <span className="min-w-0">
        <span className="block text-[1.0625rem] font-semibold tracking-[-0.018em] leading-snug [overflow-wrap:anywhere]">{fact.title}</span>
        <span className="block mt-0.5 text-muted">{fact.detail}</span>
      </span>
      {fact.thumb.kind === 'split' ? (
        <span aria-hidden="true">
          <Split label="" parts={fact.thumb.parts} />
        </span>
      ) : (
        <Spark
          values={fact.thumb.values}
          gap={fact.thumb.gap}
          lit={((l) => (l ? (i: number) => i >= l[0] && i <= l[1] : undefined))(fact.thumb.lit)}
        />
      )}
      <IconNext className="hidden md:block w-5 h-5 text-muted transition-transform duration-200 ease-out group-hover:translate-x-1 group-hover:text-ink" />
    </a>
  </li>
);

export const Overview: React.FC<{ data: ChatAnalytics; onApplyRange?: (r: RangeParams) => void }> = ({ data, onApplyRange }) => {
  const names = useNames();
  const { overview: o, wrapped: w, insights: ins } = data;
  const facts = useMemo(() => factsOf(data, names), [data, names]);
  const { media } = ins;
  return (
    <>
      <Hero data={data} onApplyRange={onApplyRange} />

      <Section title="What stands out" className="!mt-8 md:!mt-10">
        <ul className="grid grid-cols-[minmax(0,1fr)] xl:grid-cols-2 gap-x-12 border-b border-line xl:border-b-0">
          {facts.map((f) => (
            <FactRow key={f.id} fact={f} />
          ))}
        </ul>
      </Section>

      <Section title="In total">
        <Stats
          items={[
            { label: 'Words', value: o.total_words.toLocaleString(), note: w.book_pages ? `About ${plural(w.book_pages, 'printed page')}` : undefined },
            { label: 'Emoji', value: o.emojis_total.toLocaleString(), note: `${((o.emojis_total / Math.max(o.total_messages, 1)) * 100).toFixed(0)} in every 100 messages` },
            { label: 'Media', value: media.media_total.toLocaleString(), note: 'Photos, videos and stickers' },
            { label: 'Links', value: media.links_total.toLocaleString() },
          ]}
        />
      </Section>

      {w.first_msg && (
        <Section title="The first message">
          <figure>
            <blockquote className="text-[clamp(1.5rem,3.4vw,2.25rem)] font-semibold tracking-[-0.03em] leading-[1.18] max-w-[46rem] [overflow-wrap:anywhere]">“{names.scrub(w.first_msg)}”</blockquote>
            <figcaption className="mt-3 text-muted flex flex-wrap gap-x-2">
              <Person name={w.first_sender} className="text-ink font-medium" /> on {w.first_date}
            </figcaption>
          </figure>
        </Section>
      )}

      <NextPage to="people" name="People" about="Who writes, who starts and who holds which title" />
    </>
  );
};
