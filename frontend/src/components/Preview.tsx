import React from 'react';
import { ChatAnalytics } from '../types';
import { NamesProvider } from '../lib/names';
import sample from '../data/sample.json';
import { Overview } from './pages/Overview';
import { RangePicker } from './RangePicker';
import { Frame, PageHead } from './Report';

const data = sample as unknown as ChatAnalytics;
const people = data.participants.map((p) => p.name);
const nothing = () => {};

/** The real report on the sample chat, for looking at. */
export const Preview: React.FC = () => (
  <NamesProvider people={people} counted={people}>
    <Frame page="overview" onReset={nothing} still>
      <div className="min-w-0 px-[1.125rem] md:px-10 pt-5 md:pt-8">
        <PageHead data={data} page="overview" still>
          <RangePicker range={data.range} disabled={false} onApply={nothing} />
        </PageHead>
        <Overview data={data} onApplyRange={nothing} />
      </div>
    </Frame>
  </NamesProvider>
);
