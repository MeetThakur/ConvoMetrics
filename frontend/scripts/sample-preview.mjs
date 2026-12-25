// Writes the start screen's sample data from the real engine, so its preview can never drift from the report.
// Run after changing analysis/sample.py or the engine's output: npm run sample
import { writeFile } from 'node:fs/promises';
import { currentEngineFiles, loadEngine } from '../tests/engine-harness.mjs';

const { analyze } = await loadEngine(await currentEngineFiles());
const { data } = JSON.parse(analyze(new Uint8Array(), ''));
const out = new URL('../src/data/', import.meta.url);

// Everything the preview draws. Of the word index it needs one word: the one "What stands out" names.
const { words, ...index } = data.word_index;
const top = data.words.overall[0].word;
await writeFile(new URL('sample.json', out), `${JSON.stringify({ ...data, word_index: { ...index, words: { [top]: words[top] } } })}\n`);
console.log('Wrote sample.json');
