import { ChatAnalytics } from '../types';
import { NamesApi } from './names';

/** "WhatsApp Chat with Family.txt" or "WhatsApp Chat - Family.zip" -> "Family". */
export function titleFromFile(name: string): string | undefined {
  const m = /^WhatsApp Chat (?:with|-|\u2013) (.+?)(?: ?\(\d+\))?\.(?:txt|zip)$/i.exec(name.normalize('NFC'));
  return m?.[1].trim() || undefined;
}

/**
 * Whose chat this is, short enough for a title. Pairs go by their names; larger groups by the group's own
 * name, or by their size when names are hidden or the file didn't say.
 */
export function whoOf(data: ChatAnalytics, names: Pick<NamesApi, 'label'> & { hidden: boolean }): string {
  const n = data.participants.map((p) => names.label(p.name));
  if (n.length <= 1) return n[0] ?? 'This chat';
  if (n.length === 2) return `${n[0]} & ${n[1]}`;
  if (data.title && !names.hidden) return data.title;
  const three = `${n[0]}, ${n[1]} & ${n[2]}`;
  return n.length === 3 && three.length <= 30 ? three : `A group of ${n.length}`;
}

/** Title sizes step down for long names, so they stay two or three lines on a phone. */
export const titleSize = (text: string) =>
  text.length > 34 ? 'clamp(2rem, 8vw, 4rem)' : text.length > 20 ? 'clamp(2.375rem, 9.5vw, 4.75rem)' : 'clamp(2.75rem, 11.5vw, 5.75rem)';
