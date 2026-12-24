import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ChatAnalytics } from '../../types';
import { busiestHour, hourLabel, pct } from '../../lib/format';
import { scrollStyle } from '../../lib/motion';
import { NamesProvider, useNames } from '../../lib/names';
import { TONES } from '../../lib/tones';
import { Moment, momentsOf } from '../story/moments';
import { pictureOf } from '../story/picture';
import { WordWater } from '../almanac/WordWater';
import { Currents } from '../tide/Currents';
import { TideClock } from '../tide/TideClock';
import { IconArrow, IconBack, IconClose } from '../tide/icons';
import sample from '../../data/sample-almanac.json';

/*
 * What a chat turns into, shown with the report's own drawings on the sample chat. Loaded only when someone
 * scrolls this far, so the first screen stays light.
 */
const data = sample as unknown as ChatAnalytics;
const PEOPLE = data.participants.map((p) => p.name);

/** A story moment as the picture it saves to, drawn at three fifths of the size. */
const Poster: React.FC<{ moment: Moment; onOpen: (url: string, said: string) => void }> = ({ moment, onOpen }) => {
  const [url, setUrl] = useState<string>();
  useEffect(() => {
    let made: string | undefined;
    let live = true;
    pictureOf(moment, 0.6)
      .then((blob) => {
        if (live) setUrl((made = URL.createObjectURL(blob)));
      })
      .catch(() => {});
    return () => {
      live = false;
      if (made) URL.revokeObjectURL(made);
    };
  }, [moment]);
  const said = [moment.title, moment.quote ?? moment.figure, moment.unit, moment.text].filter(Boolean).join('. ');
  return (
    <li className="snap-start shrink-0 w-[62vw] max-w-[17rem]">
      <button
        onClick={() => url && onOpen(url, said)}
        aria-label={`See it larger. ${said}`}
        className="group block w-full aspect-[9/16] shadow-[0_24px_40px_-28px_rgb(4_16_30/0.75)]"
        style={{ background: `rgb(${TONES[moment.tone]['--paper']})` }}
      >
        {url && <img src={url} alt="" width={648} height={1152} className="fade-in block w-full h-full" />}
      </button>
    </li>
  );
};

const Samples: React.FC = () => {
  const names = useNames();
  const moments = useMemo(() => momentsOf(data, names), [names]);
  const share = data.insights.share_over_time;
  const stream = useMemo(
    () => ({
      people: share.people.map((n) => ({ name: n, label: n, color: names.color(n) })),
      periods: share.periods.map((p) => ({ label: p.label, counts: share.people.map((n) => p.counts[n]) })),
    }),
    [share, names],
  );
  const row = useRef<HTMLUListElement>(null);
  const box = useRef<HTMLDialogElement>(null);
  const [large, setLarge] = useState<{ url: string; said: string }>();
  const slide = (by: number) => row.current?.scrollBy({ left: by * row.current.clientWidth * 0.7, behavior: scrollStyle() });
  const hourly = data.timeline.hourly.map((h) => h.count);
  const peak = busiestHour(data.timeline.hourly);
  const starter = [...data.insights.openers.per_sender].sort((a, b) => b.opened_share - a.opened_share)[0];

  return (
    <>
      <section aria-labelledby="moments-title" className="py-20 md:py-28 bg-surface">
        <div className="wrap flex items-end justify-between gap-8">
          <div>
          <h2 id="moments-title" className="title text-[2.25rem] md:text-[3.25rem]">
            First, the moments
          </h2>
          <p className="mt-4 max-w-xl text-lg text-muted leading-relaxed">
            The biggest numbers in your chat, one screen each. Save any of them as a picture. Tap one to see it larger.
          </p>
          </div>
          <div className="hidden md:flex gap-2 shrink-0">
            <button onClick={() => slide(-1)} aria-label="Earlier moments" className="btn !px-0 w-12 h-12">
              <IconBack />
            </button>
            <button onClick={() => slide(1)} aria-label="Later moments" className="btn !px-0 w-12 h-12">
              <IconArrow />
            </button>
          </div>
        </div>
        <ul
          ref={row}
          tabIndex={0}
          aria-label="Moments from the sample chat"
          className="page-row mt-10 md:mt-14 flex gap-4 md:gap-6 overflow-x-auto snap-x pb-8 [scrollbar-width:none]"
        >
          {moments.map((m) => (
            <Poster
              key={m.id}
              moment={m}
              onOpen={(url, said) => {
                setLarge({ url, said });
                box.current?.showModal();
              }}
            />
          ))}
        </ul>
        <dialog ref={box} aria-label="A moment, larger" className="lightbox" onClick={() => box.current?.close()}>
          {large && <img src={large.url} alt={large.said} width={648} height={1152} className="block w-auto h-auto max-w-[92vw] max-h-[84svh]" />}
          <button className="btn story-btn mt-3 mx-auto !flex" style={TONES.deep as React.CSSProperties}>
            <IconClose className="w-[1.125rem] h-[1.125rem]" />
            Close
          </button>
        </dialog>
      </section>

      <section aria-labelledby="almanac-preview-title" className="py-20 md:py-28">
        <div className="wrap">
          <h2 id="almanac-preview-title" className="title text-[2.25rem] md:text-[3.25rem]">
            Then the full report
          </h2>
          <p className="mt-4 max-w-xl text-lg text-muted leading-relaxed">
            Days, people, hours, words and media, with a chart for each. Drag across the stream or the clock below to see their numbers. They come from the sample chat.
          </p>
          <h3 className="title mt-14 text-[1.75rem] md:text-[2.5rem]">Who carries the chat</h3>
          <p className="mt-3 mb-6 max-w-xl text-lg text-muted leading-relaxed">
            {PEOPLE[0]} and {PEOPLE[1]} send about the same number of messages. {starter.name} starts {pct(starter.opened_share)} of the conversations.
          </p>
          <Currents {...stream} scrub height={280} label="Messages a month from Sam and Alex in the sample chat" />
        </div>
      </section>

      <section aria-labelledby="clock-preview-title" className="bg-paper text-ink py-20 md:py-28" style={TONES.deep as React.CSSProperties}>
        <div className="wrap grid md:grid-cols-2 gap-x-16 gap-y-10 items-center">
          <TideClock hourly={hourly} scrub label="Messages by hour in the sample chat" className="w-full max-w-[28rem] mx-auto" />
          <div>
            <h3 id="clock-preview-title" className="title text-[1.75rem] md:text-[2.5rem]">
              When you talk
            </h3>
            <p className="mt-4 max-w-md text-lg text-muted leading-relaxed">
              {PEOPLE[0]} and {PEOPLE[1]} talk most between {hourLabel(peak.hour)} and {hourLabel((peak.hour + 1) % 24)}. Midnight is at the top of the
              dial and noon at the bottom.
            </p>
          </div>
        </div>
      </section>

      <section aria-labelledby="words-preview-title" className="py-20 md:py-28">
        <div className="wrap">
          <h3 id="words-preview-title" className="title text-[1.75rem] md:text-[2.5rem]">
            What you say most
          </h3>
          <p className="mt-4 mb-10 max-w-xl text-lg text-muted leading-relaxed">
            Counted for each person. In your own report you can look up any word and see who says it.
          </p>
          <WordWater words={data.words.overall.slice(0, 18)} />
        </div>
      </section>
    </>
  );
};

export const Preview: React.FC = () => (
  <NamesProvider people={PEOPLE}>
    <Samples />
  </NamesProvider>
);
