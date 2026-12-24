import React from 'react';
import { ChatAnalytics } from '../../types';
import { exportDailyCsv, exportJson, exportPeopleCsv } from '../../lib/export';
import { useNames } from '../../lib/names';
import { Section } from '../Section';
import { ShareCard } from '../ShareCard';
import { IconDownload } from '../tide/icons';
import { Buoy, Chapter } from './parts';

const looksLikePhone = (n: string) => /^\+?[\d\s()-]{7,}$/.test(n);

/** Take the chat away with you: the card, the names on it, and the raw figures. */
export const HarbourChapter: React.FC<{ data: ChatAnalytics }> = ({ data }) => {
  const names = useNames();
  const people = data.participants.map((p) => p.name);
  const files: { name: string; what: string; get: () => void }[] = [
    { name: 'All stats (JSON)', what: 'Every number in this report', get: () => exportJson(data, names) },
    { name: 'People (CSV)', what: 'One row a person', get: () => exportPeopleCsv(data, names) },
    { name: 'Messages per day (CSV)', what: 'One row a day', get: () => exportDailyCsv(data) },
  ];

  return (
    <Chapter id="harbour" name="Share it" about="Make a card, change the names or download the numbers" ground="ground-shallows">
      <ShareCard data={data} />

      <div className="mt-20 grid lg:grid-cols-2 gap-x-12">
        <Section
          title="Names"
          note={
            people.some(looksLikePhone)
              ? 'Some of these are phone numbers. Give them names and they change everywhere.'
              : 'Change how anyone is shown. It applies everywhere, only on this device.'
          }
        >
          {names.hidden && <p className="mb-4 text-muted">Names are hidden, so this is switched off. Show names to change them.</p>}
          <ul className="max-h-[22rem] overflow-y-auto divide-y divide-rule border-b border-rule">
            {people.map((n) => (
              <li key={n} className="grid grid-cols-[1fr_1.2fr] items-center gap-4 py-2.5">
                <span className="flex items-center gap-2 min-w-0 text-muted" title={names.hidden ? undefined : n}>
                  <Buoy name={n} />
                  <span className="min-w-0 [overflow-wrap:anywhere]">{names.hidden ? names.alias(n) : n}</span>
                </span>
                <input
                  type="text"
                  value={names.hidden ? '' : names.custom[n] ?? ''}
                  disabled={names.hidden}
                  onChange={(e) => names.rename(n, e.target.value)}
                  placeholder="Show as"
                  aria-label={`Show ${names.hidden ? names.alias(n) : n} as`}
                  className="field w-full min-w-0"
                />
              </li>
            ))}
          </ul>
        </Section>

        <Section title="Downloads" note={`Files follow what is on screen: hidden or renamed people stay that way.`}>
          <ul className="divide-y divide-rule border-b border-rule">
            {files.map((f) => (
              <li key={f.name} className="flex items-center justify-between gap-4 py-3">
                <span>
                  <span className="block">{f.name}</span>
                  <span className="block text-sm text-muted">{f.what}</span>
                </span>
                <button className="btn" onClick={f.get} aria-label={`Download ${f.name}`}>
                  <IconDownload className="w-[1.125rem] h-[1.125rem]" />
                  Download
                </button>
              </li>
            ))}
          </ul>
        </Section>
      </div>
    </Chapter>
  );
};
