import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { PALETTE } from './theme';

/** A long name by its first word, for places with room for one. Phone numbers stay whole. */
export const shortName = (name: string) => {
  const first = name.split(/\s+/)[0];
  return name.length > 12 && /\p{L}/u.test(first) ? first : name;
};

export interface NamesApi {
  hidden: boolean;
  setHidden: (v: boolean) => void;
  custom: Record<string, string>;
  rename: (name: string, value: string) => void;
  /** Name to show: "Person A" when hidden, a custom name if set, else the real one. */
  label: (name: string) => string;
  /** "Person A", whatever the current setting. */
  alias: (name: string) => string;
  /** One colour per person, the same in every chart. */
  color: (name: string) => string;
  /** Hides real names inside free text (used for the first-message quote). */
  scrub: (text: string) => string;
  /** True for words that are part of someone's name (hidden from word lists when names are hidden). */
  isNameWord: (word: string) => boolean;
}

const NamesContext = createContext<NamesApi | null>(null);

const letter = (i: number) =>
  i < 26 ? String.fromCharCode(65 + i) : `${String.fromCharCode(65 + (i % 26))}${Math.floor(i / 26)}`;

export const NamesProvider: React.FC<{ people: string[]; children: React.ReactNode }> = ({
  people,
  children,
}) => {
  const [hidden, setHidden] = useState(false);
  const [custom, setCustom] = useState<Record<string, string>>({});

  const rename = useCallback((name: string, value: string) => {
    setCustom((c) => ({ ...c, [name]: value }));
  }, []);

  const api = useMemo<NamesApi>(() => {
    const index = new Map(people.map((n, i) => [n, i]));
    const crowded = people.length > 6;
    const alias = (name: string) => (index.has(name) ? `Person ${letter(index.get(name)!)}` : name);

    const label = (name: string) => {
      if (name === 'Others' || !index.has(name)) return name;
      if (hidden) return alias(name);
      return custom[name]?.trim() || name;
    };

    const color = (name: string) => {
      const i = index.get(name);
      if (i === undefined) return PALETTE[5];
      // Past six people, only the top five get their own colour; the rest share the sixth.
      return crowded && i >= 5 ? PALETTE[5] : PALETTE[i % PALETTE.length];
    };

    // Everything a person might be called in the messages: the full name, each part of it, and any name given
    // here. Short parts count too ("Al", "Jo"), because hiding a little too much beats showing a name.
    const tokens = new Map<string, string>();
    people.forEach((n) => {
      for (const name of [n, custom[n] ?? '']) {
        const whole = name.trim().toLowerCase();
        if (whole) tokens.set(whole, alias(n));
        for (const part of whole.split(/[^\p{L}\p{N}\p{M}]+/u)) if (part.length > 1) tokens.set(part, alias(n));
      }
    });
    // Whole words only, in any script, so "Sam" is hidden and "same" is left alone.
    const pattern = tokens.size
      ? new RegExp(
          `(?<![\\p{L}\\p{N}])(?:${[...tokens.keys()]
            .sort((a, b) => b.length - a.length)
            .map((t) => t.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&'))
            .join('|')})(?![\\p{L}\\p{N}])`,
          'giu',
        )
      : null;

    return {
      hidden,
      setHidden,
      custom,
      rename,
      label,
      alias,
      color,
      scrub: (text) => (hidden && pattern ? text.replace(pattern, (m) => tokens.get(m.toLowerCase()) ?? m) : text),
      isNameWord: (word) => hidden && (tokens.has(word.toLowerCase()) || (!!pattern && word.replace(pattern, '') !== word)),
    };
  }, [people, hidden, custom, rename]);

  return <NamesContext.Provider value={api}>{children}</NamesContext.Provider>;
};

export function useNames(): NamesApi {
  const ctx = useContext(NamesContext);
  if (!ctx) throw new Error('useNames must be used inside NamesProvider');
  return ctx;
}
