import React from 'react';
import { ChatAnalytics } from '../../types';
import { pct, plural } from '../../lib/format';
import { useNames } from '../../lib/names';
import { Bars } from '../Bars';
import { Section } from '../Section';
import { Chapter, Fig, Lead } from './parts';

/** Everything in the chat that isn't words. */
export const FlotsamChapter: React.FC<{ data: ChatAnalytics }> = ({ data }) => {
  const { label, color } = useNames();
  const { media: m, deleted_messages: deleted } = data.insights;
  const nothing = !m.media_total && !m.links_total;
  const by = (key: 'media' | 'links') =>
    [...m.per_sender].sort((a, b) => b[key] - a[key]).map((p) => ({ label: label(p.name), value: p[key], color: color(p.name) }));

  return (
    <Chapter id="flotsam" name="Photos and links" about="Everything you sent that isn't words">
      <Lead>
        {nothing ? (
          <>No photos, videos, stickers or links were found in this export.</>
        ) : (
          <>
            You sent <Fig>{m.media_total.toLocaleString()}</Fig> photos, videos and stickers, {pct(m.media_share)} of all messages, and{' '}
            <Fig>{m.links_total.toLocaleString()}</Fig> {m.links_total === 1 ? 'link' : 'links'}.
          </>
        )}{' '}
        {deleted === null
          ? 'Deleted messages carry no date, so they are left out of a date range.'
          : deleted > 0
          ? `${plural(deleted, 'message was', 'messages were')} deleted.`
          : 'No deleted messages were found in this export.'}
      </Lead>

      {!nothing && (
        <div className="grid md:grid-cols-2 gap-x-12">
          {m.media_total > 0 && (
            <Section title="Who sends media">
              <Bars items={by('media')} />
            </Section>
          )}
          {m.links_total > 0 && (
            <>
              <Section title="Who sends links">
                <Bars items={by('links')} />
              </Section>
              <Section title="Where the links go">
                <Bars items={m.platforms.map((p) => ({ label: p.name, value: p.count }))} />
              </Section>
              {m.top_domains.length > 0 && (
                <Section title="Top sites">
                  <Bars items={m.top_domains.map((d) => ({ label: d.name, value: d.count }))} />
                </Section>
              )}
            </>
          )}
        </div>
      )}
    </Chapter>
  );
};
