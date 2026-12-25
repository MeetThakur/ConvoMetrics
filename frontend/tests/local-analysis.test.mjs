import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { chromium } from 'playwright';
import { preview } from 'vite';

const PAGES = ['overview', 'people', 'activity', 'replies', 'words', 'emoji', 'media', 'save', 'story'];

/** Follow a link in the report's own menu, on a desktop or under "More" on a phone. */
async function open(page, id) {
  const link = page.locator(`nav[aria-label="Report"] a[href="#${id}"]:visible`);
  if (!(await link.count()) && !(await page.locator(`[data-report="${id}"]`).count())) {
    await page.getByRole('button', { name: 'More', exact: true }).click();
    await page.getByRole('dialog', { name: 'More' }).locator(`a[href="#${id}"]`).click();
  } else if (await link.count()) await link.click();
  await page.locator(`[data-report="${id}"]`).waitFor();
}

async function exportedStats(page) {
  await open(page, 'save');
  const pendingDownload = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download All stats (JSON)' }).click();
  const download = await pendingDownload;
  return JSON.parse(await readFile(await download.path(), 'utf8'));
}

/** The report itself comes first: nothing plays or covers it. */
async function opened(page, title) {
  await page.locator('[data-report="overview"]').waitFor();
  await page.getByRole('heading', { level: 1, name: title, exact: true }).waitFor();
  assert.equal(await page.getByRole('dialog').count(), 0, 'something covers the report');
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
  await opened(page, 'Ivy & Jules');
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
  await open(page, 'replies');
  await page.getByText(/1 reply shares a timestamp/).waitFor();

  await context.setOffline(true);
  await page.getByRole('button', { name: '2024', exact: true }).click();
  await page.getByText('Ivy & Jules, 20 Jan 2024', { exact: true }).waitFor();
  const filtered = await exportedStats(page);
  assert.equal(filtered.overview.total_messages, 3);
  assert.equal(filtered.range.start, '2024-01-01');

  await open(page, 'words');
  await page.getByRole('searchbox', { name: 'Word to search for' }).fill('coffee');
  await page.getByRole('button', { name: 'Search', exact: true }).click();
  await page.getByText('Said 1 time', { exact: true }).waitFor();

  // A new chat starts a new engine, which needs the network here because the service worker is blocked.
  await context.setOffline(false);
  await page.getByRole('button', { name: 'Open another chat', exact: true }).click();
  await page.getByRole('button', { name: 'Try a sample chat', exact: true }).click();
  await opened(page, SAMPLE);
  assert.equal((await exportedStats(page)).overview.total_messages, 13_350);

  // The story is the last page, and only plays when asked to.
  const menu = await page.locator('nav[aria-label="Report"]:visible a').evaluateAll((links) => links.map((a) => a.hash.slice(1)));
  assert.deepEqual(menu, PAGES);
  await open(page, 'story');
  const play = page.getByRole('button', { name: 'Play the story' });
  await play.click();
  const story = page.getByRole('dialog', { name: 'Sam & Alex as a story' });
  await story.waitFor();
  const first = await story.getByRole('img').first().getAttribute('aria-label');
  await page.keyboard.press('ArrowRight');
  await page.waitForFunction((was) => document.querySelector('[role=dialog] canvas').getAttribute('aria-label') !== was, first);
  const [card] = await Promise.all([page.waitForEvent('download'), story.getByRole('button', { name: /^Save/ }).click()]);
  const png = await readFile(await card.path());
  assert.deepEqual([png.toString('latin1', 1, 4), png.readUInt32BE(16), png.readUInt32BE(20)], ['PNG', 1080, 1920]);
  await page.keyboard.press('Escape');
  await story.waitFor({ state: 'detached' });

  await page.getByRole('button', { name: 'Open another chat', exact: true }).click();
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
  await page.getByRole('button', { name: 'Try a sample chat', exact: true }).click();
  await opened(page, SAMPLE);
  await page.close();

  // Offline: a new tab opens the app, analyzes the sample and loads the report's code from the cache.
  await context.setOffline(true);
  page = await context.newPage();
  await page.goto(origin);
  await page.getByRole('button', { name: 'Try a sample chat', exact: true }).click();
  await opened(page, SAMPLE);
  await open(page, 'activity');
  await page.getByRole('heading', { name: 'Every day', exact: true }).waitFor();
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
  const says = ['supper at the usual place', 'ask rosalind, she knows', 'BO! also the boat', 'football tomorrow 😂', 'Maximiliana’s turn', 'has anyone asked Zachary'];
  const lines = Array.from({ length: 900 }, (_, i) => {
    const at = new Date(Date.UTC(2023, 0, 13, 8, 0) + i * 5 * 3_600_000 + (i % 7) * 60_000);
    const two = (n) => String(n).padStart(2, '0');
    const who = people[(i * 5) % 11 % people.length];
    return `${two(at.getUTCDate())}/${two(at.getUTCMonth() + 1)}/${at.getUTCFullYear()}, ${two(at.getUTCHours())}:${two(at.getUTCMinutes())} - ${who}: ${says[(i * 5) % says.length]}`;
  });
  // Someone who left before the year looked at below, and is still talked about.
  lines.unshift('01/12/2022, 09:00 - Zachary Quill: goodbye all');
  await page.locator('input[type=file]').setInputFiles({
    name: 'WhatsApp Chat with Sunday Football.txt',
    mimeType: 'text/plain',
    buffer: Buffer.from(lines.join('\n')),
  });
  // A group goes by the name in its file.
  await opened(page, 'Sunday Football');

  for (const id of PAGES) {
    await open(page, id);
    const sideways = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    assert.equal(sideways, 0, `${id} scrolls sideways on a phone`);
  }

  // A name given by hand is hidden as well.
  await open(page, 'people');
  await page.getByRole('textbox', { name: 'Show +44 7700 900123 as' }).fill('Theodora');
  await page.getByText('Theodora').first().waitFor();
  await page.getByRole('button', { name: 'More', exact: true }).click();
  await page.getByRole('button', { name: 'Hide names' }).click();
  await page.keyboard.press('Escape');
  await open(page, 'overview');
  await page.getByRole('heading', { level: 1, name: 'A group of 5', exact: true }).waitFor();
  await page.getByRole('button', { name: '2023', exact: true }).click();
  await page.getByText(/^WhatsApp, 13 Jan 2023 to/).waitFor();
  let shown = '';
  for (const id of PAGES) {
    await open(page, id);
    shown += await page.evaluate(() => {
      const attributes = [...document.querySelectorAll('*')].flatMap((e) => ['title', 'aria-label', 'placeholder', 'aria-valuetext', 'href'].map((a) => e.getAttribute(a) ?? ''));
      return [document.title, document.getElementById('main').textContent, ...attributes, ...[...document.querySelectorAll('input')].map((i) => i.value), ''].join('\n');
    });
  }
  const saved = JSON.stringify(await exportedStats(page));
  for (const secret of [...people, 'Zachary', 'Sunday Football', 'Theodora', 'Maximiliana', 'Rosalind']) {
    const word = new RegExp(`(?<![\\p{L}\\p{N}])${secret.replace('+', '\\+')}(?![\\p{L}\\p{N}])`, 'iu');
    assert.ok(!word.test(shown), `"${secret}" is still on the page`);
    assert.ok(!word.test(saved), `"${secret}" is in the export`);
  }
  assert.ok(saved.includes('boat'), 'a word that only contains a name was lost');
});

test('keeps odd names hidden and survives a date change on every page', { timeout: 90_000 }, async (t) => {
  const server = await preview({ preview: { host: '127.0.0.1', port: 0 } });
  t.after(() => server.close());
  const browser = await chromium.launch();
  t.after(() => browser.close());
  const context = await browser.newContext({ serviceWorkers: 'block', viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce' });
  const page = await context.newPage();
  const crashes = [];
  page.on('pageerror', (e) => crashes.push(e.message));
  await page.goto(`http://127.0.0.1:${server.httpServer.address().port}`);

  // Names that are also words the app, its files or JavaScript use, names with punctuation, and one with no spaces around it.
  const people = ['Others', 'constructor', 'messages', 'All', 'Anne-Marie', 'Zoe O’Brien', '李雷', 'Quentin'];
  const says = ['has anne-marie called', "Quentin's late again", '我和李雷去吃饭', 'annemarie please', 'supper then', 'Quentins turn'];
  const two = (n) => String(n).padStart(2, '0');
  const line = (at, who, text) => `${two(at.getUTCDate())}/${two(at.getUTCMonth() + 1)}/${at.getUTCFullYear()}, ${two(at.getUTCHours())}:${two(at.getUTCMinutes())} - ${who}: ${text}`;
  const lines = Array.from({ length: 700 }, (_, i) => line(new Date(Date.UTC(2022, 0, 14) + i * 14 * 3_600_000), people[(i * 3) % people.length], says[i % says.length]));
  // The next year has three weeks and one person in it. The first message runs past where it is cut, inside a name.
  lines.push(...Array.from({ length: 30 }, (_, i) => line(new Date(Date.UTC(2024, 0, 14) + i * 17 * 3_600_000), 'Quentin', says[i % says.length])));
  lines.unshift(line(new Date(Date.UTC(2022, 0, 13)), 'Quentin', `${'x'.repeat(135)} Quentin`));
  await page.locator('input[type=file]').setInputFiles({ name: 'odd.txt', mimeType: 'text/plain', buffer: Buffer.from(lines.join('\n')) });
  await opened(page, 'A group of 8');

  // Read the last mark of every chart, pick someone out, then count a year where none of that exists.
  for (const id of PAGES) {
    await open(page, id);
    if (id === 'overview') await page.getByRole('group', { name: 'Show one person' }).getByRole('button').nth(3).click();
    if (id === 'words') {
      await page.getByRole('searchbox', { name: 'Word to search for' }).fill('Quentin');
      await page.getByRole('button', { name: 'Search', exact: true }).click();
      await page.getByText(/^Said \d+ times?$/).waitFor();
    }
    for (const slider of await page.getByRole('slider').all()) await slider.press('End');
    await page.getByRole('button', { name: '2024', exact: true }).click();
    await page.getByText(/14 Jan 2024 to/).first().waitFor();
    await page.locator(`[data-report="${id}"]`).waitFor();
    await page.getByRole('button', { name: 'All time', exact: true }).click();
    await page.getByText(/13 Jan 2022 to/).first().waitFor();
  }
  assert.deepEqual(crashes, []);

  // A half-typed search goes too, and the file keeps its shape.
  await open(page, 'words');
  await page.getByRole('searchbox', { name: 'Word to search for' }).fill('Quentin');
  await page.getByRole('button', { name: 'Hide names' }).click();
  let shown = '';
  for (const id of ['words', ...PAGES.filter((x) => x !== 'words')]) {
    await open(page, id);
    shown += await page.evaluate(() => {
      const attributes = [...document.querySelectorAll('#main *')].flatMap((e) => ['title', 'aria-label', 'aria-valuetext'].map((a) => e.getAttribute(a) ?? ''));
      return [document.getElementById('main').innerText, ...attributes, ...[...document.querySelectorAll('input')].map((i) => i.value), ''].join('\n');
    });
  }
  const stats = await exportedStats(page);
  for (const secret of [/anne-?marie/i, /quentin/i, /quent/i, /brien/i, /李雷/, /\(one person\)/])
    for (const [where, text] of [['the page', shown], ['the export', JSON.stringify(stats)]]) assert.ok(!secret.test(text), `${secret} is in ${where}: ${text.match(new RegExp(`.{0,40}${secret.source}.{0,40}`, 'i'))?.[0]}`);
  assert.equal(stats.participants.length, 8);
  assert.ok(stats.participants.every((p) => /^Person [A-H]$/.test(p.name) && p.messages > 0));

  // Two people given one name stay two people in a file.
  await page.getByRole('button', { name: 'Show names' }).click();
  await open(page, 'people');
  for (const n of ['Anne-Marie', 'Quentin']) await page.getByRole('textbox', { name: `Show ${n} as` }).fill('Sam');
  assert.deepEqual(Object.keys((await exportedStats(page)).words.by_sender).filter((k) => /^Sam/.test(k)).sort(), ['Sam', 'Sam (2)']);
  assert.deepEqual(crashes, []);
});

test('sound follows what was done and can be turned off, and playback ends on the total', { timeout: 60_000 }, async (t) => {
  const server = await preview({ preview: { host: '127.0.0.1', port: 0 } });
  t.after(() => server.close());
  const browser = await chromium.launch();
  t.after(() => browser.close());
  const context = await browser.newContext({ serviceWorkers: 'block' });
  await context.addInitScript(() => {
    window.notes = 0;
    const start = OscillatorNode.prototype.start;
    OscillatorNode.prototype.start = function (...a) {
      window.notes++;
      return start.apply(this, a);
    };
  });
  const page = await context.newPage();
  const problems = [];
  page.on('pageerror', (e) => problems.push(e.message));
  page.on('console', (m) => m.type() === 'error' && problems.push(m.text()));
  const notes = () => page.evaluate(() => window.notes);
  await page.goto(`http://127.0.0.1:${server.httpServer.address().port}`);

  // Four people over eight months, so there is a chart to play and a menu to pick a person from.
  const people = ['Asha', 'Bo', 'Cleo', 'Dev'];
  const lines = [];
  for (let m = 1; m <= 8; m++) for (let i = 0; i < 20 + m; i++) lines.push(`${String(m).padStart(2, '0')}/${String(1 + (i % 28)).padStart(2, '0')}/2024, 10:${String(i).padStart(2, '0')} - ${people[(i + m) % 4]}: ${people[(i + m) % 4].toLowerCase()}word tea`);
  const total = lines.length;
  await page.locator('input[type=file]').setInputFiles({ name: 'WhatsApp Chat with Tea.txt', mimeType: 'text/plain', buffer: Buffer.from(lines.sort((a, b) => a.slice(0, 5).localeCompare(b.slice(0, 5))).join('\n')) });
  await page.locator('[data-report="overview"]').waitFor();
  const figure = () => page.locator('[data-report] [data-total] .sr-only').textContent();
  assert.equal(await figure(), String(total));

  const play = page.getByRole('button', { name: 'Play it back' });
  let before = await notes();
  await play.click();
  await page.getByText(/^messages by /).waitFor();
  assert.ok(Number(await figure()) < total, 'the count did not start low');
  await play.waitFor({ timeout: 10_000 });
  assert.equal(await figure(), String(total));
  assert.ok((await notes()) > before, 'playback was silent');

  // Moving around the report makes no sound.
  before = await notes();
  await open(page, 'words');
  assert.equal(await notes(), before, 'a link made a sound');

  // One person's words, then everyone's again.
  const who = page.getByRole('combobox').first();
  const bo = page.locator('[data-report] section').filter({ hasText: 'Most used words' }).getByText('boword', { exact: true });
  await bo.waitFor();
  await who.selectOption({ label: 'Asha' });
  await bo.waitFor({ state: 'detached' });
  await who.selectOption({ label: 'Everyone' });
  await bo.waitFor();

  await page.getByRole('button', { name: 'Turn sound off' }).click();
  before = await notes();
  await open(page, 'overview');
  await play.click();
  await page.getByRole('button', { name: 'Stop', exact: true }).click();
  assert.equal(await figure(), String(total), 'stopping did not bring the total back');
  assert.equal(await notes(), before, 'made a sound while off');
  await page.reload();
  await page.getByRole('button', { name: 'Turn sound on' }).first().waitFor(); // the choice is kept

  assert.deepEqual(problems, []);
});

test('shows everything at once with reduced motion', { timeout: 60_000 }, async (t) => {
  const server = await preview({ preview: { host: '127.0.0.1', port: 0 } });
  t.after(() => server.close());
  const browser = await chromium.launch();
  t.after(() => browser.close());
  const page = await (await browser.newContext({ serviceWorkers: 'block', reducedMotion: 'reduce' })).newPage();
  await page.goto(`http://127.0.0.1:${server.httpServer.address().port}`);
  await page.getByRole('button', { name: 'Try a sample chat' }).click();
  await opened(page, SAMPLE);
  for (const id of PAGES) {
    await open(page, id);
    const unseen = await page.evaluate(() => [...document.querySelectorAll('[data-report] .reveal, [data-report] .wipe')].filter((el) => getComputedStyle(el).opacity !== '1' || getComputedStyle(el).clipPath !== 'none').length);
    assert.equal(unseen, 0, `${id} hides something until it is scrolled to`);
  }
});

test('a reading ends when the pointer leaves, and nothing plays or breaks behind the reader’s back', { timeout: 90_000 }, async (t) => {
  const server = await preview({ preview: { host: '127.0.0.1', port: 0 } });
  t.after(() => server.close());
  const browser = await chromium.launch();
  t.after(() => browser.close());
  const crashes = [];
  // Four years, so months are joined up on a narrow screen and not on a wide one.
  const lines = [];
  for (let m = 0; m < 48; m++) for (let i = 0; i < 6; i++) lines.push(`${String((m % 12) + 1).padStart(2, '0')}/${String(1 + i * 3).padStart(2, '0')}/${2020 + Math.floor(m / 12)}, 10:0${i} - ${i % 2 ? 'Asha' : 'Bo'}: hello there`);
  const start = async (options) => {
    const context = await browser.newContext({ serviceWorkers: 'block', ...options });
    await context.addInitScript(() => {
      window.notes = 0;
      const start = OscillatorNode.prototype.start;
      OscillatorNode.prototype.start = function (...a) {
        window.notes++;
        return start.apply(this, a);
      };
    });
    const page = await context.newPage();
    page.on('pageerror', (e) => crashes.push(e.message));
    await page.goto(`http://127.0.0.1:${server.httpServer.address().port}`);
    await page.locator('input[type=file]').setInputFiles({ name: 'long.txt', mimeType: 'text/plain', buffer: Buffer.from(lines.join('\n')) });
    await opened(page, 'Asha & Bo');
    await page.waitForTimeout(900); // the opening sound and the chart's first drawing
    return page;
  };
  const figure = (page) => page.locator('[data-report] [data-total] .sr-only').textContent();
  const notes = (page) => page.evaluate(() => window.notes);
  const settles = async (page, value, why) => {
    for (let i = 0; i < 20 && (await figure(page)) !== value; i++) await page.waitForTimeout(50);
    assert.equal(await figure(page), value, why);
  };
  const all = String(lines.length);

  const wide = await start({ viewport: { width: 1000, height: 800 } });
  const chart = wide.locator('[data-report] [role=slider]').first();
  await chart.hover();
  await settles(wide, '6', 'pointing at a month did not show it');
  await wide.mouse.move(2, 2);
  await settles(wide, all, 'the total stayed on a month after the pointer left');

  await wide.getByRole('button', { name: 'Play it back' }).click();
  await wide.waitForTimeout(1200);
  await wide.setViewportSize({ width: 600, height: 800 });
  await settles(wide, all, 'playback did not end when its chart changed');

  await wide.evaluate(() => {
    Object.defineProperty(document, 'hidden', { get: () => true, configurable: true });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  const before = await notes(wide);
  await wide.getByRole('button', { name: 'Play it back' }).click();
  await wide.waitForTimeout(600);
  assert.equal(await notes(wide), before, 'played in a tab nobody is looking at');

  const phone = await start({ viewport: { width: 360, height: 740 }, hasTouch: true, isMobile: true });
  const box = await phone.locator('[data-report] [role=slider]').first().boundingBox();
  const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
  const silent = await notes(phone);
  const touch = await phone.context().newCDPSession(phone);
  await touch.send('Input.synthesizeScrollGesture', { x, y, yDistance: -250, gestureSourceType: 'touch', speed: 900 });
  assert.ok((await phone.evaluate(() => scrollY)) > 100, 'the page did not scroll from the chart');
  await settles(phone, all, 'scrolling past the chart picked a month');
  assert.equal(await notes(phone), silent, 'scrolling past the chart made a sound');

  const sideways = () => phone.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  await phone.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
  await phone.touchscreen.tap(x, y);
  await phone.getByRole('button', { name: /^Show only/ }).waitFor();
  assert.ok((await sideways()) <= 0, 'a picked month is wider than a phone');
  await phone.locator('[data-report] h2').first().tap();
  await open(phone, 'story');
  assert.ok((await sideways()) <= 0, 'the story is wider than a phone');
  await phone.getByRole('button', { name: 'Play the story' }).tap();
  const story = phone.getByRole('dialog');
  await story.getByRole('button', { name: 'Pause' }).tap();
  const card = () => story.getByRole('img').first().getAttribute('aria-label');
  const first = await card();
  await story.getByRole('button', { name: 'Next card' }).focus(); // small screens hide it from sight only
  await phone.keyboard.press('Enter');
  for (let i = 0; i < 20 && (await card()) === first; i++) await phone.waitForTimeout(50);
  assert.notEqual(await card(), first, 'a screen reader cannot move along the story');

  assert.deepEqual(crashes, []);
});

test('a big group’s longest list is drawn', { timeout: 90_000 }, async (t) => {
  const server = await preview({ preview: { host: '127.0.0.1', port: 0 } });
  t.after(() => server.close());
  const browser = await chromium.launch();
  t.after(() => browser.close());
  const page = await (await browser.newContext({ serviceWorkers: 'block', viewport: { width: 390, height: 844 } })).newPage();
  await page.goto(`http://127.0.0.1:${server.httpServer.address().port}`);
  const lines = Array.from({ length: 1200 }, (_, i) => `01/${String(1 + Math.floor(i / 48)).padStart(2, '0')}/2024, ${String(Math.floor((i % 48) / 2)).padStart(2, '0')}:${i % 2 ? '30' : '00'} - Member ${1 + (i % 240)}: hello ${i % 7 ? 'there' : 'all?'}`);
  await page.locator('input[type=file]').setInputFiles({ name: 'big.txt', mimeType: 'text/plain', buffer: Buffer.from(lines.join('\n')) });
  await page.locator('[data-report="overview"]').waitFor();
  for (const id of ['people', 'replies', 'words', 'media']) {
    await open(page, id);
    for (let y = 0; y < (await page.evaluate(() => document.documentElement.scrollHeight)); y += 700) {
      await page.evaluate((to) => scrollTo({ top: to, behavior: 'instant' }), y);
      await page.waitForTimeout(25);
    }
    const hidden = await page.evaluate(() => [...document.querySelectorAll('[data-report] .grow-x')].filter((e) => !e.closest('.is-in')).length);
    assert.equal(hidden, 0, `${id} has bars that never appear`);
  }
});
