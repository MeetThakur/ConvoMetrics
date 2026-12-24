// Writes the start screen's sample data from the real engine, so its previews can never drift from the report.
// Run after changing analysis/sample.py or the engine's output: npm run sample
import { writeFile } from 'node:fs/promises';
import { currentEngineFiles, loadEngine } from '../tests/engine-harness.mjs';

const { analyze } = await loadEngine(await currentEngineFiles());
const { data } = JSON.parse(analyze(new Uint8Array(), ''));
const out = new URL('../src/data/', import.meta.url);

// The first screen needs only the daily counts, so they travel with the page itself.
await writeFile(new URL('sample-tide.json', out), `${JSON.stringify({ days: data.timeline.daily.map((d) => [d.date, d.count]) })}\n`);

// Everything the previews draw. Of the word index they need one word: the one the story tells.
const { words, ...index } = data.word_index;
const top = data.words.overall[0].word;
await writeFile(new URL('sample-almanac.json', out), `${JSON.stringify({ ...data, word_index: { ...index, words: { [top]: words[top] } } })}\n`);
console.log('Wrote sample-tide.json and sample-almanac.json');
