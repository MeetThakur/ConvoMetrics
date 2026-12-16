import React from 'react';
import { useNames } from '../lib/names';
import { Reveal } from '../lib/motion';

interface SectionProps {
  title: string;
  note?: string;
  aside?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}

/** A double-bezel card: a tinted tray holding a raised plate. Fades in as it scrolls into view. */
export const Section: React.FC<SectionProps> = ({ title, note, aside, children, className = '' }) => (
  <Reveal as="section" className={`shell mb-4 ${className}`}>
    <div className="core p-6 sm:p-9">
      <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3 mb-8">
        <div className="min-w-0">
          <h3 className="font-display text-2xl">{title}</h3>
          {note && <p className="mt-1 text-sm text-muted max-w-xl">{note}</p>}
        </div>
        {aside}
      </div>
      {children}
    </div>
  </Reveal>
);

interface UserSelectProps {
  value: string;
  names: string[];
  onChange: (v: string) => void;
}

export const UserSelect: React.FC<UserSelectProps> = ({ value, names, onChange }) => {
  const { label } = useNames();
  return (
    <label className="flex items-center gap-2 text-sm text-muted">
      Show
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="field cursor-pointer appearance-none pr-8 bg-[length:12px] bg-[right_0.8rem_center] bg-no-repeat bg-[url('data:image/svg+xml,%3Csvg%20xmlns=%22http://www.w3.org/2000/svg%22%20viewBox=%220%200%2012%2012%22%3E%3Cpath%20d=%22M3%204.5%206%207.5%209%204.5%22%20fill=%22none%22%20stroke=%22%23888%22%20stroke-width=%221.3%22/%3E%3C/svg%3E')]"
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
  return <Tag className={`divide-y divide-rule/70 ${className}`}>{children}</Tag>;
};

/** Short table styles, shared so every table in the app lines up. */
export const th = 'py-2 font-medium';
export const thead = 'text-[11px] uppercase tracking-[0.14em] text-muted border-b border-rule/70';
