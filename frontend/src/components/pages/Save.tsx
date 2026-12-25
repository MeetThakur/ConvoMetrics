import React from 'react';
import { ChatAnalytics } from '../../types';
import { exportDailyCsv, exportJson, exportPeopleCsv } from '../../lib/export';
import { cue } from '../../lib/sound';
import { useNames } from '../../lib/names';
import { IconDownload } from '../icons';
import { NextPage, Section } from '../parts';
import { SummaryCard } from '../SummaryCard';

export const Save: React.FC<{ data: ChatAnalytics }> = ({ data }) => {
  const names = useNames();
  const files: { name: string; what: string; get: () => void }[] = [
    { name: 'All stats (JSON)', what: 'Every number in this report', get: () => exportJson(data, names) },
    { name: 'People (CSV)', what: 'One row a person, for a spreadsheet', get: () => exportPeopleCsv(data, names) },
    { name: 'Messages per day (CSV)', what: 'One row a day, for a spreadsheet', get: () => exportDailyCsv(data) },
  ];
  return (
    <>
      <SummaryCard data={data} />
      <Section title="The numbers" note="Files follow what is on screen: hidden or renamed people stay that way.">
        <ul className="border-y border-line divide-y divide-line">
          {files.map((f) => (
            <li key={f.name} className="flex items-center justify-between gap-4 py-3.5">
              <span>
                <span className="block font-medium">{f.name}</span>
                <span className="block text-muted">{f.what}</span>
              </span>
              <button className="btn" onClick={() => {
                  f.get();
                  cue('saved');
                }} aria-label={`Download ${f.name}`}>
                <IconDownload className="w-[18px] h-[18px]" />
                <span className="max-sm:sr-only">Download</span>
              </button>
            </li>
          ))}
        </ul>
      </Section>
      <NextPage to="story" name="Story" about="The best of it, one card at a time" />
    </>
  );
};
