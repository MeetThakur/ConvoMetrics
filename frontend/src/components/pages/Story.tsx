import React, { useMemo } from 'react';
import { ChatAnalytics } from '../../types';
import { useNames } from '../../lib/names';
import { IconPlay } from '../icons';
import { cardsOf } from '../story/cards';
import { CardCanvas } from '../story/Viewer';

/** The last page: the report's best moments as cards to play, save or send. */
export const Story: React.FC<{ data: ChatAnalytics; onPlay: (from: number) => void }> = ({ data, onPlay }) => {
  const names = useNames();
  const cards = useMemo(() => cardsOf(data, names), [data, names]);
  return (
    <>
      <div className="mt-6 flex flex-wrap items-center justify-between gap-x-8 gap-y-4">
        <p className="text-muted max-w-[34rem]">{cards.length} cards, each a picture you can save or send. {names.hidden ? 'Names are hidden on them.' : 'Hide names first if you want them left off.'}</p>
        <button className="btn-solid max-sm:w-full" onClick={() => onPlay(0)}>
          <IconPlay />
          Play the story
        </button>
      </div>
      <ul className="mt-8 grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-3 md:gap-5">
        {cards.map((c, i) => (
          <li key={c.id} className="dealt" style={{ '--i': i } as React.CSSProperties}>
            <button
              onClick={() => onPlay(i)}
              aria-label={`Open card ${i + 1}: ${c.say}`}
              className="block w-full rounded-[14px] overflow-hidden ring-1 ring-ink/10 transition-transform duration-500 ease-out hover:-translate-y-1.5"
            >
              <CardCanvas card={c} scale={0.45} />
            </button>
          </li>
        ))}
      </ul>
    </>
  );
};
