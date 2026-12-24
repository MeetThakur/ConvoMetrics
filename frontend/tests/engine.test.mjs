// Engine accuracy and speed, under the same Pyodide runtime the browser uses.
// Each case's output must match its recorded fingerprint byte for byte (tests/engine-fingerprints.json).
// After an intended output change: check it by hand, then `node tests/engine.test.mjs --update`.
import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';
import { test } from 'node:test';
import { cases, currentEngineFiles, fingerprint, loadEngine, makeFixtures } from './engine-harness.mjs';

const FINGERPRINTS = new URL('./engine-fingerprints.json', import.meta.url);

test('engine output matches the recorded fingerprints, and date changes reuse the parsed chat', { timeout: 300_000 }, async (t) => {
  const recorded = JSON.parse(await readFile(FINGERPRINTS, 'utf8'));
  const { python, analyze } = await loadEngine(await currentEngineFiles());
  const timings = {};
  const seen = {};

  for (const c of cases(makeFixtures(python))) {
    const started = performance.now();
    const out = analyze(c.bytes, c.name, c.start, c.end);
    timings[c.id] = performance.now() - started;
    assert.ok(!out.startsWith('{"error"'), `${c.id}: ${out.slice(0, 200)}`);
    seen[c.id] = fingerprint(out);
  }

  if (process.argv.includes('--update')) {
    recorded.cases = seen;
    await writeFile(FINGERPRINTS, `${JSON.stringify(recorded, null, 2)}\n`);
    t.diagnostic('fingerprints updated');
  }
  for (const [id, hash] of Object.entries(recorded.cases)) {
    assert.equal(seen[id], hash, `${id}: output changed`);
  }

  for (const [id, ms] of Object.entries(timings)) t.diagnostic(`${id.padEnd(26)} ${Math.round(ms)} ms`);
  // Generous ceilings so a slow machine passes but a return to per-row parsing does not.
  assert.ok(timings['whatsapp-50k.txt'] < 20_000, '50k-message chat took over 20 s');
  // A date change right after the full run reuses the parsed messages, so it is much faster.
  assert.ok(timings['whatsapp-50k.txt 2022 H1'] < timings['whatsapp-50k.txt'] / 3, 'date change re-parsed the file');
});
