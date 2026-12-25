import { useSyncExternalStore } from 'react';

/*
 * The app's sounds. They are made here, note by note, so there is nothing to download and nothing leaves the
 * device. Buttons and links are silent: a sound either reads the chat out (a chart, the playback, a story card)
 * or says that something has finished or failed. They are quiet, and only ever follow something the person did.
 * All the notes come from one five-note scale, so any of them sound right together.
 */

const KEY = 'sound';
const SCALE = [0, 2, 4, 7, 9];
const LOWEST = 196; // the G below middle C
/** How many notes a chart's values are spread over. */
const STEPS = 13;

let on = true;
try {
  on = localStorage.getItem(KEY) !== 'off';
} catch {
  // storage unavailable; sound starts on
}

interface Desk {
  ctx: AudioContext;
  dry: GainNode;
  room: GainNode;
}
let desk: Desk | null = null;
/** Whether anything has been pressed yet. Browsers allow no sound before that. */
let pressed = false;

function setUp(): Desk | null {
  if (desk) return desk;
  if (typeof AudioContext === 'undefined') return null;
  // On an iPhone: play over someone's music without stopping it, and keep to the silent switch.
  const session = (navigator as { audioSession?: { type: string } }).audioSession;
  if (session) session.type = 'ambient';
  const ctx = new AudioContext({ latencyHint: 'interactive' });
  const out = ctx.createDynamicsCompressor();
  out.threshold.value = -20;
  out.ratio.value = 5;
  const level = ctx.createGain();
  level.gain.value = 0.5;
  out.connect(level).connect(ctx.destination);
  const dry = ctx.createGain();
  dry.connect(out);

  // A small room: noise that dies away in under a second.
  const long = Math.floor(ctx.sampleRate * 0.9);
  const echo = ctx.createBuffer(2, long, ctx.sampleRate);
  for (let c = 0; c < 2; c++) {
    const side = echo.getChannelData(c);
    for (let i = 0; i < long; i++) side[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / long, 3.2);
  }
  const reverb = ctx.createConvolver();
  reverb.buffer = echo;
  const room = ctx.createGain();
  room.gain.value = 0.22;
  room.connect(reverb).connect(out);
  return (desk = { ctx, dry, room });
}

const pitch = (step: number) => LOWEST * 2 ** ((12 * Math.floor(step / SCALE.length) + SCALE[((step % SCALE.length) + SCALE.length) % SCALE.length]) / 12);

let quietAt = 0;
interface Note {
  /** Place on the scale; 0 is the lowest. */
  step: number;
  /** Seconds from now. */
  after?: number;
  gain?: number;
  /** -1 is left, 1 is right. */
  pan?: number;
  /** Seconds it rings for. */
  ring?: number;
  /** Swells in instead of being struck. */
  soft?: boolean;
}

/** One note, like a felt mallet on wood: a plain tone, with a brighter one that is gone almost at once. */
function strike(d: Desk, { step, after = 0, gain = 0.2, pan = 0, ring = 0.55, soft }: Note) {
  const { ctx } = d;
  const t = ctx.currentTime + after + 0.004;
  const f = pitch(step);
  const body = ctx.createGain();
  body.gain.setValueAtTime(0.0001, t);
  body.gain.exponentialRampToValueAtTime(gain, t + (soft ? 0.14 : 0.006));
  body.gain.exponentialRampToValueAtTime(0.0001, t + ring);
  const side = ctx.createStereoPanner();
  side.pan.value = pan;
  body.connect(side);
  side.connect(d.dry);
  side.connect(d.room);

  const tone = ctx.createOscillator();
  tone.frequency.value = f;
  tone.connect(body);
  tone.start(t);
  tone.stop(t + ring + 0.05);
  tone.onended = () => side.disconnect();

  if (!soft) {
    const edge = ctx.createGain();
    edge.gain.setValueAtTime(gain * 0.32, t);
    edge.gain.exponentialRampToValueAtTime(0.0001, t + 0.07);
    const bright = ctx.createOscillator();
    bright.frequency.value = f * 3.98;
    bright.connect(edge).connect(side);
    bright.start(t);
    bright.stop(t + 0.09);
  }

  // The bars on the sound switch move while something is ringing (index.css).
  const now = performance.now();
  quietAt = Math.max(quietAt, now + (after + ring) * 1000);
  document.documentElement.dataset.sounding = '';
  window.setTimeout(() => performance.now() >= quietAt - 20 && delete document.documentElement.dataset.sounding, (after + ring) * 1000 + 20);
}

function play(notes: Note[]) {
  if (!on || document.hidden || !pressed) return;
  const d = setUp();
  if (!d) return;
  if (d.ctx.state === 'running') notes.forEach((n) => strike(d, n));
  else d.ctx.resume().then(() => d === desk && notes.forEach((n) => strike(d, n)), () => {});
}

/** Stops everything at once. The desk goes too: one that was only paused would finish its notes when it came back. */
function hush() {
  desk?.ctx.close().catch(() => {});
  desk = null;
  quietAt = 0;
  delete document.documentElement.dataset.sounding;
}

const CUES = {
  on: [{ step: 5, gain: 0.11, ring: 0.3 }, { step: 8, gain: 0.12, ring: 0.45, after: 0.075 }],
  open: [0, 2, 4, 7, 9].map((step, i) => ({ step, after: i * 0.07, gain: 0.13, ring: 1.1, pan: (i - 2) * 0.2 })),
  saved: [{ step: 7, gain: 0.13, ring: 0.6 }, { step: 10, gain: 0.13, ring: 1, after: 0.09 }],
  sorry: [{ step: 2, gain: 0.13, ring: 0.35 }, { step: 0, gain: 0.13, ring: 0.6, after: 0.12 }],
  end: [{ step: 5, gain: 0.12, ring: 1.4, pan: -0.25 }, { step: 7, gain: 0.1, ring: 1.4, after: 0.05 }, { step: 10, gain: 0.1, ring: 1.6, after: 0.1, pan: 0.25 }],
} satisfies Record<string, Note[]>;
export type Cue = keyof typeof CUES;
export const cue = (name: Cue) => play(CUES[name]);

let last = 0;
/** A chart's value as a note: more is higher. `level` is 0 to 1, and nothing at all is silent. */
export function reading(level: number, gain = 0.1) {
  const now = performance.now();
  if (level <= 0 || now - last < 50) return;
  last = now;
  play([{ step: Math.round(Math.min(1, level) * (STEPS - 1)), gain, ring: 0.42 }]);
}

/** One stretch of the chat, with a voice for each person: each has their own side and their own octave. */
export function voices(levels: number[]) {
  const few = levels.slice(0, 3);
  play(
    few.flatMap((level, k) =>
      level <= 0 ? [] : [{ step: Math.round(Math.min(1, level) * 9) + [0, 5, 2][k], gain: 0.15 - k * 0.02, ring: 0.7, after: k * 0.03, pan: few.length === 1 ? 0 : [-0.45, 0.45, 0][k] }],
    ),
  );
}

/** Four chords that lead into one another, one for each story card, so the story has a tune of its own. */
const CHORDS = [[0, 2, 4, 7], [-1, 2, 5, 6], [-2, 1, 3, 6], [1, 3, 5, 8]];
export function chord(i: number) {
  const steps = CHORDS[i % CHORDS.length];
  play([
    ...steps.map((step, k) => ({ step, soft: true, gain: 0.038, ring: 2.6, pan: (k - 1.5) * 0.3 })),
    ...steps.map((step, k) => ({ step: step + 5, after: 0.12 + k * 0.1, gain: 0.05, ring: 0.9, pan: (k - 1.5) * 0.3 })),
  ]);
}

const listeners = new Set<() => void>();
const watch = (f: () => void) => {
  listeners.add(f);
  return () => listeners.delete(f);
};
function toggle() {
  if (on) {
    on = false;
    hush();
  } else {
    on = true;
    cue('on');
  }
  try {
    localStorage.setItem(KEY, on ? 'on' : 'off');
  } catch {
    // the choice just won't be kept
  }
  listeners.forEach((f) => f());
}
/** Whether sound is on, and the switch. */
export const useSound = (): [boolean, () => void] => [useSyncExternalStore(watch, () => on), toggle];

document.addEventListener('visibilitychange', () => document.hidden && hush());

/** Safari only starts sound during a press, and most of these come a moment after one, so every press sees to it. */
const wake = () => {
  if (navigator.userActivation && !navigator.userActivation.isActive) return; // Escape and the like don't count
  pressed = true;
  if (!on) return;
  const d = setUp();
  if (d && d.ctx.state !== 'running') d.ctx.resume().catch(() => {});
};
document.addEventListener('click', wake, true);
document.addEventListener('keydown', wake, true);
