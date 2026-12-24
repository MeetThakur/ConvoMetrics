import React from 'react';
import { useNames } from '../lib/names';

interface SectionProps {
  title: string;
  note?: string;
  aside?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}

/** A part of a chapter: a rule across the top, then its name. */
export const Section: React.FC<SectionProps> = ({ title, note, aside, children, className = '' }) => (
  <section className={`plate min-w-0 mb-14 ${className}`}>
    <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3 mb-6">
      <div className="min-w-0">
        <h3 className="title text-[1.375rem]">{title}</h3>
        {note && <p className="mt-1 text-sm text-muted max-w-xl">{note}</p>}
      </div>
      {aside}
    </div>
    {children}
  </section>
);

interface UserSelectProps {
  value: string;
  names: string[];
  onChange: (v: string) => void;
}

export const UserSelect: React.FC<UserSelectProps> = ({ value, names, onChange }) => {
  const { label } = useNames();
  return (
    <label className="flex items-center gap-2 text-sm text-muted min-w-0 max-w-full">
      Show
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="field min-w-0 max-w-[15rem] truncate cursor-pointer appearance-none pr-8 bg-[length:12px] bg-[right_0.8rem_center] bg-no-repeat bg-[url('data:image/svg+xml,%3Csvg%20xmlns=%22http://www.w3.org/2000/svg%22%20viewBox=%220%200%2012%2012%22%3E%3Cpath%20d=%22M3%204.5%206%207.5%209%204.5%22%20fill=%22none%22%20stroke=%22%23888%22%20stroke-width=%221.3%22/%3E%3C/svg%3E')]"
      >
        <option value="All">Everyone</option>
        {names.map((n) => (
          <option key={n} value={n}>
            {label(n)}
          </option>
        ))}
      </select>
    </label>
  );
};

/** Small ranked list with a hairline between rows. */
export const RankedList: React.FC<{ children: React.ReactNode; ordered?: boolean; className?: string }> = ({
  children,
  ordered = true,
  className = '',
}) => {
  const Tag = ordered ? 'ol' : 'ul';
  return <Tag className={`divide-y divide-rule border-b border-rule ${className}`}>{children}</Tag>;
};

/** Short table styles, shared so every table in the app lines up. */
export const th = 'py-2 font-medium';
export const thead = 'legend text-left border-b border-ink/70';
