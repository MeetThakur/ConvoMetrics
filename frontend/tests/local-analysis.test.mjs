import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { chromium } from 'playwright';
import { preview } from 'vite';

async function exportedStats(page) {
  const pendingDownload = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download All stats (JSON)' }).click();
  const download = await pendingDownload;
  return JSON.parse(await readFile(await download.path(), 'utf8'));
}

/** The report opens on its story; step past it to the almanac. */
async function openAlmanac(page, title) {
  const story = page.getByRole('dialog');
  await story.waitFor();
  await story.getByRole('button', { name: 'Skip to the report' }).click();
  await story.waitFor({ state: 'detached' });
  await page.getByRole('heading', { level: 1, name: title, exact: true }).waitFor();
}
const SAMPLE = /^(Sam & Alex|Alex & Sam)$/;

test('analyzes a local export and a sample without sending chat data', { timeout: 60_000 }, async (t) => {
  const server = await preview({ preview: { host: '127.0.0.1', port: 0 } });
  t.after(() => server.close());
  const origin = `http://127.0.0.1:${server.httpServer.address().port}`;

  const browser = await chromium.launch();
  t.after(() => browser.close());
  const context = await browser.newContext({ serviceWorkers: 'block' });
  const unauthorized = [];
  await context.route('**/*', (route) => {
    const request = route.request();
    const url = new URL(request.url());
    const isAsset = url.pathname === '/' || /^\/(assets|analysis)\//.test(url.pathname);
    if (url.origin === origin && request.method() === 'GET' && isAsset && !url.search) {
      return route.continue();
    }
    unauthorized.push(request.url());
    return route.abort();
  });
  const page = await context.newPage();

  await page.goto(origin);
  await page.locator('input[type=file]').setInputFiles({
    name: 'chat.txt',
    mimeType: 'text/plain',
    buffer: Buffer.from([
      '12/31/2023, 10:00 - Ivy: coffee 👍🏽',
      '01/20/2024, 11:00 - Jules: coffee?',
      '01/20/2024, 11:01 - Ivy: yes!',
      '01/20/2024, 11:01 - Jules: alright',
    ].join('\n')),
  });
  await openAlmanac(page, 'Ivy & Jules');
  const full = await exportedStats(page);
  assert.equal(full.platform, 'WhatsApp');
  assert.equal(full.overview.total_messages, 4);
  assert.equal(full.emojis.overall[0].emoji, '👍🏽');
  assert.equal(full.insights.responsiveness.median_minutes, 1);
  assert.equal(full.insights.responsiveness.avg_minutes, 1);
  assert.equal(full.insights.responsiveness.same_timestamp, 1);
  assert.deepEqual(full.insights.reply_distribution.overall[0],
    { label: 'Same timestamp', count: 1, percentage: 50 });
  // The daily file has every day from first to last, quiet ones included.
  const [daily] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Download Messages per day (CSV)' }).click()]);
  const days = (await readFile(await daily.path(), 'utf8')).replace(/^\uFEFF/, '').trim().split(/\r?\n/);
  assert.deepEqual([days.length, days[1], days[2], days.at(-1)], [22, '2023-12-31,1', '2024-01-01,0', '2024-01-20,3']);
  await page.getByRole('button', { name: /^Show more.*Reply times/ }).click();
  await page.getByText(/1 reply shares a timestamp/).waitFor();

  await context.setOffline(true);
  await page.getByRole('button', { name: '2024', exact: true }).click();
  await page.getByText(/^WhatsApp chat, 20 Jan 2024$/).waitFor();
  const filtered = await exportedStats(page);
  assert.equal(filtered.overview.total_messages, 3);
  assert.equal(filtered.range.start, '2024-01-01');

  await page.getByRole('searchbox', { name: 'Word to search for' }).fill('coffee');
  await page.getByRole('button', { name: 'Search', exact: true }).click();
  await page.getByText(/“coffee” appears\s+1\s+time/).waitFor();

  await page.getByRole('button', { name: 'Sample chat', exact: true }).click();
  await openAlmanac(page, SAMPLE);
  assert.equal((await exportedStats(page)).overview.total_messages, 13_350);
  await page.getByRole('button', { name: 'New file', exact: true }).click();
  await page.getByRole('button', { name: 'Open a chat export' }).first().waitFor();
  assert.deepEqual(unauthorized, []);
});

test('opens and analyzes offline after one online visit', { timeout: 120_000 }, async (t) => {
  const server = await preview({ preview: { host: '127.0.0.1', port: 0 } });
  t.after(() => server.close());
  const origin = `http://127.0.0.1:${server.httpServer.address().port}`;

  const browser = await chromium.launch();
  t.after(() => browser.close());
  const context = await browser.newContext();

  // Online: let the service worker install, then load the engine once.
  let page = await context.newPage();
  await page.goto(origin);
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.reload();
  assert.ok(await page.evaluate(() => !!navigator.serviceWorker.controller));
  await page.getByRole('button', { name: 'Try the sample', exact: true }).click();
  await openAlmanac(page, SAMPLE);
  await page.close();

  // Offline: a new tab opens the app, analyzes the sample and loads the report's code from the cache.
  await context.setOffline(true);
  page = await context.newPage();
  await page.goto(origin);
  await page.getByRole('button', { name: 'Try the sample', exact: true }).click();
  await openAlmanac(page, SAMPLE);
  await page.getByRole('heading', { name: 'The tide clock', exact: true }).waitFor();
  assert.equal((await exportedStats(page)).overview.total_messages, 13_350);
});

test('fits a phone with a long-named group, and hides names everywhere', { timeout: 90_000 }, async (t) => {
  const server = await preview({ preview: { host: '127.0.0.1', port: 0 } });
  t.after(() => server.close());
  const browser = await chromium.launch();
  t.after(() => browser.close());
  const context = await browser.newContext({ serviceWorkers: 'block', viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const page = await context.newPage();
  await page.goto(`http://127.0.0.1:${server.httpServer.address().port}`);

  const people = ['Maximiliana Featherstonehaugh-Cholmondeley', '+44 7700 900123', 'Aunt Rosalind', 'Bo'];
  // Names turn up inside messages too, short ones and in any case, next to words that only contain them.
  const says = ['supper at the usual place', 'ask rosalind, she knows', 'BO! also the boat', 'football tomorrow 😂', 'Maximiliana’s turn'];
  const lines = Array.from({ length: 900 }, (_, i) => {
    const at = new Date(Date.UTC(2023, 0, 13, 8, 0) + i * 5 * 3_600_000 + (i % 7) * 60_000);
    const two = (n) => String(n).padStart(2, '0');
    const who = people[(i * 5) % 11 % people.length];
    return `${two(at.getUTCDate())}/${two(at.getUTCMonth() + 1)}/${at.getUTCFullYear()}, ${two(at.getUTCHours())}:${two(at.getUTCMinutes())} - ${who}: ${says[(i * 3) % says.length]}`;
  });
  await page.locator('input[type=file]').setInputFiles({
    name: 'WhatsApp Chat with Sunday Football.txt',
    mimeType: 'text/plain',
    buffer: Buffer.from(lines.join('\n')),
  });
  // A group goes by the name in its file.
  await page.getByRole('dialog').getByRole('heading', { name: 'Sunday Football' }).waitFor();
  await openAlmanac(page, 'Sunday Football');

  for (const more of await page.locator('[data-more]').all()) await more.click();
  const sideways = () => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  assert.equal(await sideways(), 0, 'the report scrolls sideways on a phone');

  // A name given by hand is hidden as well.
  await page.getByRole('textbox', { name: 'Show +44 7700 900123 as' }).fill('Theodora');
  await page.getByRole('button', { name: 'Hide names' }).click();
  await page.getByRole('heading', { level: 1, name: 'A group of 4', exact: true }).waitFor();
  const shown = await page.evaluate(() => {
    const main = document.getElementById('main');
    const attributes = [...main.querySelectorAll('*')].flatMap((e) => ['title', 'aria-label', 'placeholder', 'aria-valuetext'].map((a) => e.getAttribute(a) ?? ''));
    return [main.innerText, ...attributes, ...[...main.querySelectorAll('input')].map((i) => i.value)].join('\n');
  });
  const saved = JSON.stringify(await exportedStats(page));
  for (const secret of [...people, 'Sunday Football', 'Theodora', 'Maximiliana', 'Rosalind']) {
    const word = new RegExp(`(?<![\\p{L}\\p{N}])${secret.replace('+', '\\+')}(?![\\p{L}\\p{N}])`, 'iu');
    assert.ok(!word.test(shown), `"${secret}" is still on the page`);
    assert.ok(!word.test(saved), `"${secret}" is in the export`);
  }
  assert.ok(saved.includes('boat'), 'a word that only contains a name was lost');
});
