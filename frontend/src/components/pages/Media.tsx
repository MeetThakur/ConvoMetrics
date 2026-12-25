import React from 'react';
import { ChatAnalytics } from '../../types';
import { pct, plural } from '../../lib/format';
import { useNames } from '../../lib/names';
import { Bars } from '../charts/Bars';
import { NextPage, Pair, Section, Stats } from '../parts';

export const Media: React.FC<{ data: ChatAnalytics }> = ({ data }) => {
  const { label, color } = useNames();
  const { media: m, deleted_messages: deleted } = data.insights;
  const by = (key: 'media' | 'links') => [...m.per_sender].sort((a, b) => b[key] - a[key]).map((p) => ({ key: p.name, label: label(p.name), value: p[key], color: color(p.name) }));

  return (
    <>
      <Stats
        items={[
          { label: 'Media', value: m.media_total.toLocaleString(), note: 'Photos, videos and stickers' },
          { label: 'Share of messages', value: pct(m.media_share) },
          { label: 'Links', value: m.links_total.toLocaleString() },
          { label: 'Deleted messages', value: deleted === null ? 'Not dated' : deleted.toLocaleString() },
        ]}
      />
      {deleted === null && <p className="mt-6 text-muted">Deleted messages carry no date, so they are left out of a date range. Pick All time to see them.</p>}
      {!m.media_total && !m.links_total && <p className="mt-10 text-muted">No photos, videos, stickers or links were found in this export.</p>}
      <Pair>
        {m.media_total > 0 && (
          <Section title="Who sends media">
            <Bars items={by('media')} />
          </Section>
        )}
        {m.links_total > 0 && (
          <Section title="Who sends links">
            <Bars items={by('links')} />
          </Section>
        )}
        {m.links_total > 0 && (
          <Section title="Where the links go">
            <Bars items={m.platforms.map((p) => ({ key: p.name, label: p.name, value: p.count, note: pct((p.count / Math.max(m.links_total, 1)) * 100) }))} />
          </Section>
        )}
        {m.top_domains.length > 0 && (
          <Section title="Top sites" note={`Out of ${plural(m.links_total, 'link')}`}>
            <Bars items={m.top_domains.map((d) => ({ key: d.name, label: d.name, value: d.count }))} />
          </Section>
        )}
      </Pair>
      <NextPage to="save" name="Save and share" about="A picture of the whole chat, and the numbers as files" />
    </>
  );
};
