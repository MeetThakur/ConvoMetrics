import React, { useEffect, useMemo, useState } from 'react';
import { WordIndex } from '../../types';
import { searchIndex } from '../../lib/search';
import { useNames } from '../../lib/names';
import { Bars } from '../Bars';
import { IconArrow } from '../tide/icons';
import { Columns, Fig } from './parts';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
/** "2024-03" -> "Mar 2024"; "2024-03-09" -> "9 Mar". */
const periodLabel = (p: string) => (p.length === 7 ? `${MONTHS[+p.slice(5) - 1]} ${p.slice(0, 4)}` : `${+p.slice(8)} ${MONTHS[+p.slice(5, 7) - 1]}`);

/** Look any word up: who says it and when. Works on the index built on this device. */
export const WordSearch: React.FC<{ index: WordIndex; query: { word: string } }> = ({ index, query }) => {
  const { label, color, isNameWord } = useNames();
  const [term, setTerm] = useState(query.word);
  const [asked, setAsked] = useState(query.word);
  useEffect(() => {
    setTerm(query.word);
    setAsked(query.word);
  }, [query]);

  const [empty, setEmpty] = useState(false);
  const outcome = useMemo(() => (asked ? searchIndex(index, asked) : null), [index, asked]);
  const found = outcome?.kind === 'result' ? outcome.result : null;
  const blocked = found ? isNameWord(found.term) : false;

  // Fill the quiet months in, so a word's gaps show as gaps.
  const columns = useMemo(() => {
    if (!found) return [];
    const counts = new Map(found.timeline.map((t) => [t.date, t.count]));
    const all = index.periods.map((p) => ({ label: periodLabel(p), short: p.length === 7 ? periodLabel(p).slice(0, 3) : periodLabel(p), value: counts.get(p) ?? 0 }));
    const from = all.findIndex((c) => c.value);
    let to = all.length;
    while (to > from + 1 && !all[to - 1].value) to--;
    return all.slice(Math.max(0, from), to);
  }, [found, index.periods]);

  return (
    <div id="search" className="scroll-mt-20">
      <form
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          setEmpty(!term.trim());
          setAsked(term.trim());
        }}
        className="flex items-end gap-3 max-w-2xl"
      >
        <label className="flex-1 min-w-0">
          <span className="block text-muted mb-1">Look up any word</span>
          <input
            type="search"
            value={term}
            onChange={(e) => setTerm(e.target.value)}
            placeholder="Type a word"
            aria-label="Word to search for"
            className="word-field water w-full bg-transparent border-b border-ink/80 pb-2 text-3xl md:text-4xl leading-tight placeholder:text-muted"
          />
        </label>
        <button type="submit" className="btn-solid">
          Search
          <IconArrow className="w-4 h-4" />
        </button>
      </form>

      <div aria-live="polite">
        {empty && !asked && <p className="mt-4 text-muted">Type a word first, then search.</p>}
        {outcome?.kind === 'error' && <p className="mt-4 text-danger">{outcome.message}</p>}
        {blocked && <p className="mt-4 text-muted">That word is part of a hidden name, so it can't be searched while names are hidden.</p>}
        {found && !blocked && found.total === 0 && <p className="mt-4 text-muted">Nobody has used “{found.term}” in this chat.</p>}
        {found && !blocked && found.total > 0 && (
          <div className="fade-in mt-8 grid lg:grid-cols-2 gap-x-12 gap-y-10">
            <div>
              <p className="text-xl leading-snug mb-5">
                <span className="water text-[1.3em]">“{found.term}”</span> appears <Fig>{found.total.toLocaleString()}</Fig> {found.total === 1 ? 'time' : 'times'}
              </p>
              <Bars items={found.by_sender.map((s) => ({ label: label(s.sender), value: s.count, color: color(s.sender) }))} />
            </div>
            {columns.length > 1 && (
              <Columns
                label={`Uses of “${found.term}” by ${index.granularity}`}
                items={columns}
                unit={['time', 'times']}
                height={150}
                every={Math.ceil(columns.length / (index.granularity === 'month' ? 12 : 6))}
              />
            )}
          </div>
        )}
      </div>
    </div>
  );
};
