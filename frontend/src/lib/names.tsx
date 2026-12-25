import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { own } from './format';
import { PALETTE } from './theme';

/** A long name by its first word, for places with room for one. Phone numbers stay whole. */
export const shortName = (name: string) => {
  const first = name.split(/\s+/)[0];
  return name.length > 12 && /\p{L}/u.test(first) ? first : name;
};

export interface NamesApi {
  /** Everyone in the whole chat, most messages first, whatever dates are being counted. */
  people: string[];
  hidden: boolean;
  setHidden: (v: boolean) => void;
  custom: Record<string, string>;
  rename: (name: string, value: string) => void;
  /** Name to show: "Person A" when hidden, a custom name if set, else the real one. */
  label: (name: string) => string;
  /** "Person A", whatever the current setting. */
  alias: (name: string) => string;
  /** One colour per person, the same in every chart and for any dates. */
  color: (name: string) => string;
  /** Which of the six colours that is. */
  slot: (name: string) => number;
  /** Hides real names inside free text (used for the first-message quote). */
  scrub: (text: string) => string;
  /** True for words that are part of someone's name (hidden from word lists when names are hidden). */
  isNameWord: (word: string) => boolean;
}

/**
 * Who gets which colour. Up to six people keep one each. Past that the busiest five of the whole chat do and
 * the rest share the sixth, except that someone in the top five of the dates being counted borrows the colour
 * of someone who isn't.
 */
function slotsOf(people: string[], counted: string[]) {
  const slots = new Map(people.map((n, i) => [n, Math.min(i, 5)]));
  if (people.length <= 6) return slots;
  const top = counted.slice(0, 5);
  const away = people.slice(0, 5).filter((n) => !top.includes(n));
  for (const n of top) {
    if (slots.get(n) !== 5) continue;
    const from = away.shift()!;
    slots.set(n, slots.get(from)!);
    slots.set(from, 5);
  }
  return slots;
}

const NamesContext = createContext<NamesApi | null>(null);

/** Chinese, Japanese, Thai and others put no spaces between words. */
const UNSPACED = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}\p{Script=Lao}\p{Script=Khmer}\p{Script=Myanmar}]/u;
const bare = (text: string) => text.toLowerCase().replace(/[^\p{L}\p{N}\p{M}]+/gu, '');

const letter = (i: number) =>
  i < 26 ? String.fromCharCode(65 + i) : `${String.fromCharCode(65 + (i % 26))}${Math.floor(i / 26)}`;

export const NamesProvider: React.FC<{
  /** Everyone in the whole chat. */
  people: string[];
  /** Those who wrote in the dates being counted, most first. */
  counted: string[];
  children: React.ReactNode;
}> = ({ people, counted, children }) => {
  const [hidden, setHidden] = useState(false);
  const [custom, setCustom] = useState<Record<string, string>>({});

  const rename = useCallback((name: string, value: string) => {
    setCustom((c) => ({ ...c, [name]: value }));
  }, []);

  const api = useMemo<NamesApi>(() => {
    const index = new Map(people.map((n, i) => [n, i]));
    const slots = slotsOf(people, counted);
    const alias = (name: string) => (index.has(name) ? `Person ${letter(index.get(name)!)}` : name);

    const label = (name: string) => {
      if (name === 'Others' || !index.has(name)) return name;
      if (hidden) return alias(name);
      return own(custom, name)?.trim() || name;
    };

    const slot = (name: string) => slots.get(name) ?? 5;

    // Everything a person might be called in the messages: the full name, each part of it, and any name given
    // here. Short parts count too ("Al", "Jo"), because hiding a little too much beats showing a name.
    const tokens = new Map<string, string>();
    people.forEach((n) => {
      for (const name of [n, own(custom, n) ?? '']) {
        const whole = name.trim().toLowerCase();
        if (whole) tokens.set(whole, alias(n));
        for (const part of whole.split(/[^\p{L}\p{N}\p{M}]+/u)) if (part.length > 1) tokens.set(part, alias(n));
        // And as people type them: "annemarie", "obrien".
        for (const part of [whole, ...whole.split(/\s+/)].map(bare)) if (part.length > 1) tokens.set(part, alias(n));
      }
    });
    // Whole words only, so "Sam" is hidden and "same" is left alone, with "Sams" for "Sam's". Scripts written
    // without spaces have no whole words to go by, so there a name is hidden wherever it stands.
    const escaped = [...tokens.keys()].sort((a, b) => b.length - a.length).map((t) => ({ t, safe: t.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&') }));
    const either = (list: typeof escaped) => list.map((x) => x.safe).join('|');
    const spaced = either(escaped.filter((x) => !UNSPACED.test(x.t)));
    const unspaced = either(escaped.filter((x) => UNSPACED.test(x.t)));
    const pattern = tokens.size
      ? new RegExp([unspaced && `(?:${unspaced})`, spaced && `(?<![\\p{L}\\p{N}])(?:${spaced})(?=s?(?![\\p{L}\\p{N}]))`].filter(Boolean).join('|'), 'giu')
      : null;
    // The word lists drop punctuation, so "Anne-Marie's" is "annemaries" there.
    const run = new Set<string>();
    for (const name of [...people, ...Object.values(custom)])
      for (const part of [name, ...name.split(/\s+/)]) {
        const joined = bare(part);
        if (joined.length > 1) run.add(joined).add(`${joined}s`);
      }

    // The engine shortens a quote between words. One with no spaces for a long way is cut anywhere, perhaps
    // halfway through a name, and half a name still says who it is.
    const cutName = (text: string) => {
      const last = /\S{40,}(?=…$)/u.exec(text)?.[0].toLowerCase();
      if (!last) return text;
      for (const { t } of escaped)
        for (let k = t.length - 1; k > 0; k--) if (last.endsWith(t.slice(0, k))) return `${text.slice(0, -1 - k)} ${tokens.get(t)}…`;
      return text;
    };

    return {
      people,
      hidden,
      setHidden,
      custom,
      rename,
      label,
      alias,
      color: (name) => PALETTE[slot(name)],
      slot,
      scrub: (text) => (hidden && pattern ? cutName(text).replace(pattern, (m) => tokens.get(m.toLowerCase()) ?? m) : text),
      isNameWord: (word) => hidden && (run.has(bare(word)) || (!!pattern && word.replace(pattern, '') !== word)),
    };
  }, [people, counted, hidden, custom, rename]);

  return <NamesContext.Provider value={api}>{children}</NamesContext.Provider>;
};

export function useNames(): NamesApi {
  const ctx = useContext(NamesContext);
  if (!ctx) throw new Error('useNames must be used inside NamesProvider');
  return ctx;
}
