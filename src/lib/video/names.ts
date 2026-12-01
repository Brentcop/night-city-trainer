// Card names in spoken words (docs/VIDEO.md): automatic captions write "proceed" for Placide and "Crochets" for a Kiroshi.
// This lists the cards a phrase may mean, by sound and by spelling, with a score. They are guesses: they are shown as
// guesses, and nothing ever puts one into a transcript, a note or a record by itself. Pure.
import { CARDS } from '../../engine/cards';
import { foldText } from '../cardMentions';

export interface NameGuess {
  id: string;
  name: string;
  /** the words of the phrase it was read from */
  words: string;
  /** 0 to 1: 1 is the name itself */
  score: number;
}

/** What players call a card, beside its name. Only what the names do not give. */
const NICKNAMES: Record<string, string> = {
  captain: 'muamar_reyes_el_capitan',
};

const letters = (s: string) =>
  foldText(s)
    .replace(/'/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

/** A rough key of how a word sounds: its consonants, with the letters that sound alike written alike. */
export function soundKey(text: string): string {
  const k = letters(text)
    .replace(/ /g, '')
    .replace(/^kn/, 'n')
    .replace(/^wr/, 'r')
    .replace(/sch|tch|ch|sh/g, 'x')
    .replace(/ph/g, 'f')
    .replace(/th/g, 't')
    .replace(/wh/g, 'w')
    .replace(/gh/g, 'g')
    .replace(/ck/g, 'k')
    .replace(/c(?=[eiy])/g, 's')
    .replace(/[cq]/g, 'k')
    .replace(/z/g, 's')
    .replace(/dge/g, 'j')
    .replace(/v/g, 'f');
  return ((k[0] ?? '') + k.slice(1).replace(/[aeiouyhw]/g, '')).replace(/(.)\1+/g, '$1');
}

const ALIKE = ['lr', 'bp', 'dt', 'gkj', 'fv', 'szx', 'mn'];
const cost = (a: string, b: string) => (a === b ? 0 : ALIKE.some((g) => g.includes(a) && g.includes(b)) ? 0.45 : /[aeiouy]/.test(a) && /[aeiouy]/.test(b) ? 0.5 : 1);

/** 1 for the same text, 0 for nothing in common (edit distance, letters that sound alike costing less). */
export function likeness(a: string, b: string): number {
  if (!a || !b) return 0;
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    for (let j = 1; j <= b.length; j++) cur[j] = Math.min((prev[j] ?? 0) + 1, (cur[j - 1] ?? 0) + 1, (prev[j - 1] ?? 0) + cost(a[i - 1]!, b[j - 1]!));
    prev = cur;
  }
  return Math.max(0, 1 - (prev[b.length] ?? 0) / Math.max(a.length, b.length));
}

interface Alias {
  id: string;
  text: string;
  sound: string;
  /** a part of the name counts a little less than the whole */
  weight: number;
}
let aliases: Alias[] | null = null;
function allAliases(): Alias[] {
  if (aliases) return aliases;
  const out: Alias[] = [];
  const add = (id: string, text: string, weight: number) => {
    const t = letters(text);
    if (t.replace(/ /g, '').length >= 4 && !out.some((a) => a.id === id && a.text === t)) out.push({ id, text: t, sound: soundKey(t), weight });
  };
  for (const c of CARDS) {
    add(c.id, c.displayName, 1);
    add(c.id, c.name, 1);
    if (c.subname) add(c.id, c.subname, 0.97);
    const words = letters(c.name).split(' ');
    if (words.length > 1) for (const w of words) if (w.length >= 5) add(c.id, w, 0.93);
  }
  for (const [text, id] of Object.entries(NICKNAMES)) add(id, text, 0.97);
  return (aliases = out);
}

/** Below this a likeness is chance. */
export const MIN_GUESS = 0.58;

/** The cards a phrase may mean, best first: every run of one to four of its words against every name. */
export function likelyCards(phrase: string, max = 5): NameGuess[] {
  const words = letters(phrase).split(' ').filter(Boolean).slice(0, 12);
  const best = new Map<string, NameGuess>();
  const nameOf = new Map(CARDS.map((c) => [c.id, c.displayName]));
  for (let i = 0; i < words.length; i++)
    for (let n = 1; n <= 4 && i + n <= words.length; n++) {
      const part = words.slice(i, i + n).join(' ');
      if (part.replace(/ /g, '').length < 4) continue;
      const sound = soundKey(part);
      for (const a of allAliases()) {
        const spelled = likeness(part.replace(/ /g, ''), a.text.replace(/ /g, ''));
        // a short sound key matches too much by itself
        const score = a.weight * (a.sound.length >= 3 ? Math.max(spelled, 0.45 * spelled + 0.55 * likeness(sound, a.sound)) : spelled);
        const had = best.get(a.id);
        if (score >= MIN_GUESS && (!had || score > had.score + 0.005)) best.set(a.id, { id: a.id, name: nameOf.get(a.id) ?? a.id, words: part, score: Math.round(score * 100) / 100 });
      }
    }
  return [...best.values()].sort((a, b) => b.score - a.score || a.name.localeCompare(b.name)).slice(0, max);
}

/** The guesses as one line for a person. */
export const guessWords = (gs: readonly NameGuess[]): string => (gs.length ? gs.map((g) => `${g.name} (${g.score.toFixed(2)}, from “${g.words}”)`).join('; ') : 'no card name sounds like that');
