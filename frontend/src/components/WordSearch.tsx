import React, { useEffect, useMemo, useState } from 'react';
import { WordIndex } from '../types';
import { everyDay, MONTHS } from '../lib/days';
import { useNames } from '../lib/names';
import { searchIndex } from '../lib/search';
import { Bars } from './charts/Bars';
import { Columns } from './charts/Columns';
import { IconSearch } from './icons';

/** "2024-03" -> "Mar 2024"; "2024-03-09" -> "9 Mar". */
const periodLabel = (p: string) => (p.length === 7 ? `${MONTHS[+p.slice(5) - 1]} ${p.slice(0, 4)}` : `${+p.slice(8)} ${MONTHS[+p.slice(5, 7) - 1]}`);

/** Every month (or day) from the first to the last. The index lists only the ones with messages. */
const stretch = (periods: string[]) => {
  const out: string[] = [];
  const last = periods[periods.length - 1];
  if (last?.length === 10) return everyDay(periods.map((date) => ({ date, count: 1 }))).map((d) => d.date);
  for (let at = periods[0]; at && at <= last; ) {
    out.push(at);
    const [y, m] = at.split('-').map(Number);
    at = m === 12 ? `${y + 1}-01` : `${y}-${String(m + 1).padStart(2, '0')}`;
  }
  return out;
};

/** Look any word up: who says it and when. Works on the index built on this device. */
export const WordSearch: React.FC<{ index: WordIndex; query: { word: string } }> = ({ index, query }) => {
  const { label, color, isNameWord, hidden } = useNames();
  const [term, setTerm] = useState(query.word);
  const [asked, setAsked] = useState(query.word);
  const [empty, setEmpty] = useState(false);
  useEffect(() => {
    setTerm(query.word);
    setAsked(query.word);
  }, [query]);
  // What was typed may be a name.
  useEffect(() => {
    if (!hidden) return;
    setTerm('');
    setAsked('');
  }, [hidden]);

  const outcome = useMemo(() => (asked ? searchIndex(index, asked) : null), [index, asked]);
  const found = outcome?.kind === 'result' ? outcome.result : null;
  const blocked = found ? isNameWord(found.term) : false;

  // Fill the quiet months in, so a word's gaps show as gaps.
  const columns = useMemo(() => {
    if (!found) return [];
    const counts = new Map(found.timeline.map((t) => [t.date, t.count]));
    const all = stretch(index.periods).map((p) => ({ label: periodLabel(p), short: p.length === 7 ? `${periodLabel(p).slice(0, 3)} ’${p.slice(2, 4)}` : periodLabel(p), value: counts.get(p) ?? 0 }));
    const from = all.findIndex((c) => c.value);
    let to = all.length;
    while (to > from + 1 && !all[to - 1].value) to--;
    return all.slice(Math.max(0, from), to);
  }, [found, index.periods]);

  return (
    <div id="search" className="scroll-mt-6 rounded-2xl bg-side p-4 md:p-6">
      <form
        role="search"
        className="flex gap-2.5"
        onSubmit={(e) => {
          e.preventDefault();
          setEmpty(!term.trim());
          setAsked(term.trim());
        }}
      >
        <label className="relative flex-1 min-w-0">
          <IconSearch className="absolute left-3.5 top-1/2 -translate-y-1/2 w-5 h-5 text-muted pointer-events-none" />
          <input type="search" value={term} onChange={(e) => setTerm(e.target.value)} placeholder="Look up any word" aria-label="Word to search for" className="field w-full !pl-11 !min-h-[2.875rem] !rounded-xl" />
        </label>
        <button type="submit" className="btn-solid">
          Search
        </button>
      </form>
      <div aria-live="polite">
        {empty && !asked && <p className="mt-4 text-muted">Type a word first, then search.</p>}
        {outcome?.kind === 'error' && <p className="mt-4 text-danger">{outcome.message}</p>}
        {blocked && <p className="mt-4 text-muted">That word is part of a hidden name, so it can’t be searched while names are hidden.</p>}
        {found && !blocked && found.total === 0 && <p className="mt-4 text-muted">Nobody has used “{found.term}” in this chat.</p>}
        {found && !blocked && found.total > 0 && (
          <div className="fade-in mt-7 grid grid-cols-[minmax(0,1fr)] lg:grid-cols-2 gap-x-14 gap-y-9">
            <div>
              <p className="mb-6">
                <span className="figure block text-[clamp(2rem,6vw,3rem)] pb-1 [overflow-wrap:anywhere]">“{found.term}”</span>
                <span className="block mt-1.5 text-muted">
                  Said {found.total.toLocaleString()} {found.total === 1 ? 'time' : 'times'}
                </span>
              </p>
              <Bars items={found.by_sender.map((s) => ({ key: s.sender, label: label(s.sender), value: s.count, color: color(s.sender) }))} />
            </div>
            {columns.length > 1 && (
              <Columns label={`Uses of “${found.term}” by ${index.granularity}`} items={columns} unit={['time', 'times']} height={170} every={Math.ceil(columns.length / 5)} />
            )}
          </div>
        )}
      </div>
    </div>
  );
};
