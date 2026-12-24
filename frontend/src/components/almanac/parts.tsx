import React, { useId, useState } from 'react';
import { useNames } from '../../lib/names';
import { useInView } from '../../lib/motion';
import { useNarrow } from '../../lib/useNarrow';
import { Tone, TONES } from '../../lib/tones';
import { th, thead } from '../Section';
import { DataTable } from '../tide/DataTable';
import { ScrubArea } from '../tide/ScrubArea';

/** A chapter of the almanac: its water name, and the plain question it answers. Some stand on a ground of their own. */
export const Chapter: React.FC<{ id: string; name: string; about: string; tone?: Tone; ground?: string; children: React.ReactNode }> = ({ id, name, about, tone, ground, children }) => (
  <section
    id={id}
    aria-labelledby={`${id}-title`}
    className={`scroll-mt-14 py-20 md:py-28 bg-paper text-ink ${ground ?? ''}`}
    style={tone ? (TONES[tone] as React.CSSProperties) : undefined}
  >
    <div className="wrap">
      <header className="mb-8 md:mb-10">
        <h2 id={`${id}-title`} className="title text-[2.75rem] md:text-6xl">
          {name}
        </h2>
        <p className="mt-3 text-lg text-muted">{about}</p>
      </header>
      {children}
    </div>
  </section>
);

/** The chapter's opening sentence. Figures inside it are set in <Fig>. */
export const Lead: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <p className="max-w-[44rem] text-xl md:text-2xl leading-[1.5] mb-10 md:mb-12">{children}</p>
);
export const Fig: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <span className="water text-[1.4em] leading-none">{children}</span>
);

/** A person's colour, as a buoy beside their name. */
export const Buoy: React.FC<{ name: string }> = ({ name }) => {
  const { color } = useNames();
  return <span aria-hidden="true" className="inline-block w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: color(name) }} />;
};
/** A name with its buoy, on as many lines as it needs. */
export const Person: React.FC<{ name: string }> = ({ name }) => {
  const { label } = useNames();
  return (
    <span className="inline-flex items-baseline gap-2 min-w-0 max-w-full">
      <Buoy name={name} />
      <span className="min-w-0 [overflow-wrap:anywhere]">{label(name)}</span>
    </span>
  );
};

/** Figures by person: a table where there is room, and on a phone each full name with its figures under it. */
export const PeopleTable: React.FC<{ heads: string[]; rows: { name: string; cells: React.ReactNode[] }[] }> = ({ heads, rows }) => {
  const narrow = useNarrow();
  if (narrow)
    return (
      <ul className="border-t border-ink/80">
        {rows.map((r) => (
          <li key={r.name} className="py-4 border-b border-rule">
            <Person name={r.name} />
            <dl className="mt-2 grid grid-cols-3 gap-x-4 gap-y-3">
              {heads.map((h, i) => (
                <div key={h} className="flex flex-col justify-between">
                  <dt className="legend leading-snug">{h}</dt>
                  <dd>{r.cells[i]}</dd>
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
        <tr className={thead}>
          {['Name', ...heads].map((h, i) => (
            <th key={h} scope="col" className={`${th} ${i ? 'pl-6 text-right' : ''}`}>
              {h}
            </th>
          ))}
        </tr>
      </thead>
      <tbody className="divide-y divide-rule border-b border-rule">
        {rows.map((r) => (
          <tr key={r.name}>
            <th scope="row" className="py-3 font-normal">
              <Person name={r.name} />
            </th>
            {r.cells.map((c, i) => (
              <td key={i} className="py-3 pl-6 text-right whitespace-nowrap">
                {c}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
};

export interface Reading {
  name: string;
  figure: React.ReactNode;
  unit?: string;
  detail?: React.ReactNode;
}

/** Readings set as a tide table: what it is, the figure, and when. */
export const Readings: React.FC<{ rows: Reading[]; className?: string }> = ({ rows, className = '' }) => (
  <dl className={`border-t border-ink/80 ${className}`}>
    {rows.map((r) => (
      <div
        key={r.name}
        className="grid grid-cols-[minmax(0,1fr)_auto] md:grid-cols-[minmax(9rem,13rem)_minmax(11rem,15rem)_1fr] items-baseline gap-x-5 gap-y-1 border-b border-rule py-4"
      >
        <dt className="text-[1.0625rem]">{r.name}</dt>
        <dd className="text-right md:text-left whitespace-nowrap">
          <span className="water text-[2rem] md:text-[2.375rem] leading-none">{r.figure}</span>
          {r.unit && <span className="ml-1.5 text-muted">{r.unit}</span>}
        </dd>
        {r.detail && <dd className="col-span-2 md:col-span-1 text-muted leading-relaxed">{r.detail}</dd>}
      </div>
    ))}
  </dl>
);

/** The rest of a chapter, one tap away. Its content is only built once it is opened. */
export const More: React.FC<{ what: string; children: React.ReactNode }> = ({ what, children }) => {
  const [open, setOpen] = useState(false);
  const [built, setBuilt] = useState(false);
  const id = useId();
  return (
    <div className="mt-12 md:mt-16">
      <button
        data-more
        aria-expanded={open}
        aria-controls={id}
        onClick={() => {
          setBuilt(true);
          setOpen(!open);
        }}
        className="group w-full flex items-center justify-between gap-6 border-y border-ink/80 py-4 text-left transition-colors duration-200 hover:bg-surface/70"
      >
        <span>
          <span className="block text-[1.0625rem] font-medium">{open ? 'Show less' : 'Show more'}</span>
          <span className="block text-muted">{what}</span>
        </span>
        <span className="relative shrink-0 w-11 h-11 rounded-full border border-ink/30 group-hover:border-ink transition-colors duration-200" aria-hidden="true">
          <span className="absolute left-1/2 top-1/2 w-4 h-[1.5px] -translate-x-1/2 -translate-y-1/2 bg-ink" />
          <span className={`absolute left-1/2 top-1/2 w-[1.5px] h-4 -translate-x-1/2 -translate-y-1/2 bg-ink fade-calm transition-transform duration-300 ease-fluid ${open ? 'scale-y-0' : ''}`} />
        </span>
      </button>
      <div id={id} hidden={!open} className="pt-12">
        {built && children}
      </div>
    </div>
  );
};

export interface Column {
  label: string;
  /** Shorter label under the bar. */
  short?: string;
  value: number;
  /** Drawn in the deeper tint, e.g. weekends. */
  deep?: boolean;
}

/** Upright bars on a datum line. The tallest is lit; point at any bar to read it. */
export const Columns: React.FC<{
  items: Column[];
  label: string;
  unit?: [string, string];
  height?: number;
  /** Show every nth label when there are too many to fit. */
  every?: number;
}> = ({ items, label, unit = ['message', 'messages'], height = 190, every = 1 }) => {
  const [ref, seen] = useInView<HTMLDivElement>();
  const [at, setAt] = useState<number | null>(null);
  const max = Math.max(...items.map((i) => i.value), 1);
  const peak = items.reduce((b, it, i) => (it.value > items[b].value ? i : b), 0);
  const i = at ?? peak;
  const say = (k: number) => `${items[k].label}, ${items[k].value.toLocaleString()} ${items[k].value === 1 ? unit[0] : unit[1]}`;
  return (
    <div ref={ref} className={seen ? 'is-in' : ''}>
      <p aria-hidden="true" className="mb-3 text-muted">
        <span className="text-ink font-medium">{items[i].label}</span> {items[i].value.toLocaleString()}{' '}
        {items[i].value === 1 ? unit[0] : unit[1]}
        {at === null && items.length > 1 ? ', the most' : ''}
      </p>
      <div className="relative flex items-end gap-[3px] border-b border-ink" style={{ height }}>
        {items.map((it, k) => (
          <div
            key={it.label}
            className="flex-1 grow-y"
            style={{
              height: `${Math.max((it.value / max) * 100, it.value ? 1.5 : 0)}%`,
              backgroundColor: k === i ? 'rgb(var(--accent))' : it.deep ? 'rgb(var(--d5))' : 'rgb(var(--d3))',
              transitionDelay: `${Math.min(k, 24) * 18}ms`,
            }}
          />
        ))}
        <ScrubArea
          count={items.length}
          index={at}
          home={peak}
          onIndex={setAt}
          pick={(x) => Math.max(0, Math.min(items.length - 1, Math.floor(x * items.length)))}
          say={say}
          label={label}
        />
      </div>
      <div aria-hidden="true" className="flex gap-[3px] mt-2 text-xs text-muted">
        {items.map((it, k) => (
          <span key={it.label} className="flex-1 min-w-0 text-center whitespace-nowrap overflow-visible">
            {k % every === 0 ? (it.short ?? it.label) : ''}
          </span>
        ))}
      </div>
      <DataTable caption={label} heads={['', unit[1]]} rows={items.map((it) => [it.label, it.value])} />
    </div>
  );
};
