import React from 'react';
import { ChatAnalytics } from '../types';
import { exportDailyCsv, exportJson, exportPeopleCsv } from '../lib/export';
import { useNames } from '../lib/names';

export const ExportBar: React.FC<{ data: ChatAnalytics }> = ({ data }) => {
  const names = useNames();

  return (
    <div className="shell">
      <div className="core p-6 sm:p-9">
      <div className="flex flex-wrap gap-2">
        <button className="btn-solid" onClick={() => exportJson(data, names)}>
          All stats (JSON)
        </button>
        <button className="btn" onClick={() => exportPeopleCsv(data, names)}>
          People (CSV)
        </button>
        <button className="btn" onClick={() => exportDailyCsv(data)}>
          Messages per day (CSV)
        </button>
      </div>
      <p className="mt-4 text-sm text-muted max-w-2xl">
        Exports follow what is on screen: hidden or renamed people stay hidden or renamed.
        {names.hidden && ' Words and emoji lists can still contain names that people mentioned.'}
      </p>
      </div>
    </div>
  );
};
