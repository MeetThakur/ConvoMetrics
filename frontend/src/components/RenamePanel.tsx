import React, { useState } from 'react';
import { useNames } from '../lib/names';

const looksLikePhone = (n: string) => /^\+?[\d\s()-]{7,}$/.test(n);

export const RenamePanel: React.FC<{ people: string[] }> = ({ people }) => {
  const { custom, rename, hidden } = useNames();
  const [open, setOpen] = useState(false);
  const hasPhones = people.some(looksLikePhone);

  return (
    <div className="text-sm">
      <button
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        className="chip !px-3 -ml-3 text-muted"
      >
        {open ? 'Done renaming' : 'Rename people'}
      </button>
      {hasPhones && !open && (
        <span className="ml-1 text-muted">Some names look like phone numbers.</span>
      )}

      {open && (
        <div className="mt-3 shell"><div className="core p-5 sm:p-6">
          {hidden && (
            <p className="mb-3 text-muted">Names are hidden right now. Custom names show again when you show names.</p>
          )}
          <ul className="grid sm:grid-cols-2 gap-x-8 gap-y-3">
            {people.map((name) => (
              <li key={name} className="flex items-center gap-3">
                <span className="w-32 truncate text-muted" title={name}>
                  {name}
                </span>
                <input
                  type="text"
                  value={custom[name] ?? ''}
                  onChange={(e) => rename(name, e.target.value)}
                  placeholder="Show as…"
                  aria-label={`Display name for ${name}`}
                  className="field flex-1 min-w-0"
                />
              </li>
            ))}
          </ul>
        </div></div>
      )}
    </div>
  );
};
