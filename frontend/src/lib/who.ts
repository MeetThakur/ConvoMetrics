import { ChatAnalytics } from '../types';
import { NamesApi } from './names';

/** "WhatsApp Chat with Family.txt" or "WhatsApp Chat - Family.zip" -> "Family". */
export function titleFromFile(name: string): string | undefined {
  const m = /^WhatsApp Chat (?:with|-|\u2013) (.+?)(?: ?\(\d+\))?\.(?:txt|zip)$/i.exec(name.normalize('NFC'));
  return m?.[1].trim() || undefined;
}

/**
 * Whose chat this is, short enough for a title. Pairs go by their names; larger groups by the group's own
 * name, or by their size when names are hidden or the file didn't say. It stays the same for any dates.
 */
export function whoOf(data: ChatAnalytics, names: Pick<NamesApi, 'label' | 'people' | 'hidden'>): string {
  const n = names.people.map((p) => names.label(p));
  if (n.length <= 1) return n[0] ?? 'This chat';
  if (n.length === 2) return `${n[0]} & ${n[1]}`;
  if (data.title && !names.hidden) return data.title;
  const three = `${n[0]}, ${n[1]} & ${n[2]}`;
  return n.length === 3 && three.length <= 30 ? three : `A group of ${n.length}`;
}
