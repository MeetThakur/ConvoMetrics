import React from 'react';
import { useNames } from '../lib/names';
import { Page } from '../lib/route';
import { useInView } from '../lib/motion';
import { useMedia, useNarrow } from '../lib/useNarrow';
import { IconNext } from './icons';

/** A person's colour beside their name. */
export const Dot: React.FC<{ name: string }> = ({ name }) => {
  const { color } = useNames();
  return <span aria-hidden="true" className="inline-block w-[9px] h-[9px] rounded-full shrink-0 self-center" style={{ backgroundColor: color(name) }} />;
};
/** A name with its colour, on as many lines as it needs. */
export const Person: React.FC<{ name: string; className?: string }> = ({ name, className = '' }) => {
  const { label } = useNames();
  return (
    <span className={`inline-flex items-baseline gap-2 min-w-0 max-w-full ${className}`}>
      <Dot name={name} />
      <span className="min-w-0 [overflow-wrap:anywhere]">{label(name)}</span>
    </span>
  );
};

/** One part of a page. */
export const Section: React.FC<{ title: string; note?: React.ReactNode; aside?: React.ReactNode; className?: string; id?: string; children: React.ReactNode }> = ({ title, note, aside, className = '', id, children }) => {
  const [ref, seen] = useInView<HTMLElement>('0px 0px -6% 0px', 0);
  return (
  <section ref={ref} id={id} className={`reveal min-w-0 mt-12 md:mt-16 scroll-mt-6 ${seen ? 'is-seen' : ''} ${className}`}>
    <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3 mb-5">
      <div className="min-w-0">
        <h2 className="text-[1.3125rem]">{title}</h2>
        {note && <p className="mt-1 text-muted max-w-[44rem]">{note}</p>}
      </div>
      {aside}
    </div>
    {children}
  </section>
  );
};
/** Two parts side by side where there is room. */
export const Pair: React.FC<{ children: React.ReactNode }> = ({ children }) => <div className="grid grid-cols-[minmax(0,1fr)] lg:grid-cols-2 gap-x-14">{children}</div>;

export interface Stat {
  label: string;
  value: React.ReactNode;
  unit?: string;
  note?: React.ReactNode;
}
/** The page's main figures in one row. */
export const Stats: React.FC<{ items: Stat[] }> = ({ items }) => {
  const [ref, seen] = useInView<HTMLDListElement>();
  return (
  <dl ref={ref} className={`stats ${seen ? 'is-seen' : ''} mt-8 grid grid-cols-2 lg:grid-cols-4 gap-x-6 lg:gap-x-10 gap-y-7`}>
    {items.map((s, i) => (
      <div key={s.label} className="stat pt-3 flex flex-col" style={{ '--i': i } as React.CSSProperties}>
        <dt className="text-muted">{s.label}</dt>
        <dd className="mt-2 figure text-[1.875rem] md:text-[2.375rem] lg:max-xl:text-[1.8125rem] whitespace-nowrap">
          <span className="stat-figure">
            {s.value}
            {s.unit && <span className="ml-1.5 text-[1rem] font-medium tracking-normal text-muted">{s.unit}</span>}
          </span>
        </dd>
        {s.note && <dd className="mt-2 text-[0.9063rem] text-muted leading-snug">{s.note}</dd>}
      </div>
    ))}
  </dl>
  );
};

/** Rows with a hairline between them. */
export const Rows: React.FC<{ ordered?: boolean; children: React.ReactNode }> = ({ ordered, children }) => {
  const Tag = ordered ? 'ol' : 'ul';
  return <Tag className="border-y border-line divide-y divide-line">{children}</Tag>;
};
/** A ranked row: its place, what it is, and the figure. */
export const RankRow: React.FC<{ rank: number; value: React.ReactNode; note?: React.ReactNode; children: React.ReactNode }> = ({ rank, value, note, children }) => (
  <li className="grid grid-cols-[1.5rem_minmax(0,1fr)_auto] gap-x-3 py-3 items-baseline">
    <span className="text-muted">{rank}</span>
    <span className="min-w-0 [overflow-wrap:anywhere]">
      {children}
      {note && <span className="block text-[0.9063rem] text-muted">{note}</span>}
    </span>
    <span className="font-semibold whitespace-nowrap">{value}</span>
  </li>
);
/** A fact and its value. */
export const FactRow: React.FC<{ name: string; children: React.ReactNode }> = ({ name, children }) => (
  <div className="grid grid-cols-[8.5rem_minmax(0,1fr)] gap-x-4 py-3">
    <dt className="text-muted">{name}</dt>
    <dd className="min-w-0">{children}</dd>
  </div>
);

/** Whose figures to show. A few people fit side by side; more go in a menu. */
export const PersonPicker: React.FC<{ value: string; names: string[]; onChange: (v: string) => void; about: string }> = ({ value, names, onChange, about }) => {
  const { label } = useNames();
  const room = useNarrow() ? 280 : 480;
  if (names.length < 2) return null;
  const wide = ['Everyone', ...names.map(label)].reduce((n, s) => n + 28 + s.length * 8.5, 0);
  if (names.length <= 3 && wide <= room)
    return (
      <div role="group" aria-label={about} className="seg">
        {['', ...names].map((n) => (
          <button key={n} aria-pressed={value === n} onClick={() => onChange(n)}>
            {n === '' ? 'Everyone' : label(n)}
          </button>
        ))}
      </div>
    );
  return (
    <select aria-label={about} value={value} onChange={(e) => onChange(e.target.value)} className="field min-w-0 max-w-full w-[14rem] cursor-pointer">
      <option value="">Everyone</option>
      {names.map((n) => (
        <option key={n} value={n}>
          {label(n)}
        </option>
      ))}
    </select>
  );
};

/** Figures by person: a table where there is room, and on a phone each name with its figures under it. */
export const PeopleTable: React.FC<{ heads: string[]; rows: { name: string; cells: React.ReactNode[] }[] }> = ({ heads, rows }) => {
  const phone = useNarrow();
  const tight = useMedia('(max-width: 1023px)');
  // As a list where the columns would squeeze the names.
  if (phone || (tight && heads.length > 3))
    return (
      <ul className="border-y border-line divide-y divide-line">
        {rows.map((r) => (
          <li key={r.name} className="py-4">
            <Person name={r.name} className="font-semibold" />
            <dl className="mt-3 grid grid-cols-3 md:grid-cols-6 gap-x-4 gap-y-3">
              {heads.map((h, i) => (
                <div key={h} className="flex flex-col justify-between">
                  <dt className="text-[0.8125rem] text-muted leading-snug">{h}</dt>
                  <dd className="mt-0.5">{r.cells[i]}</dd>
                </div>
              ))}
            </dl>
          </li>
        ))}
      </ul>
    );
  return (
    <table className="w-full text-left">
      <thead>
        <tr className="border-b border-ink/70 text-[0.875rem] text-muted">
          {['Name', ...heads].map((h, i) => (
            <th key={h} scope="col" className={`py-2.5 font-medium align-bottom ${i ? 'pl-5 text-right' : ''}`}>
              {h}
            </th>
          ))}
        </tr>
      </thead>
      <tbody className="divide-y divide-line border-b border-line">
        {rows.map((r) => (
          <tr key={r.name}>
            <th scope="row" className="py-3 font-medium">
              <Person name={r.name} />
            </th>
            {r.cells.map((c, i) => (
              <td key={i} className="py-3 pl-5 text-right whitespace-nowrap">
                {c}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
};

/** A way on to the next page, so the whole report can be read from start to end. */
export const NextPage: React.FC<{ to: Page; name: string; about: string }> = ({ to, name, about }) => (
  <a href={`#${to}`} className="ruled group mt-20 md:mt-28 flex items-center justify-between gap-6 border-t border-line pt-6 pb-2">
    <span>
      <span className="block text-[1.5rem] md:text-[1.75rem] font-[650] tracking-[-0.03em] leading-tight">{name}</span>
      <span className="mt-1 block text-muted">{about}</span>
    </span>
    <span className="shrink-0 transition-transform duration-300 ease-out group-hover:translate-x-1.5">
      <IconNext className="w-7 h-7" />
    </span>
  </a>
);
