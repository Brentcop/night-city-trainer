// The card search's filters, shared by the Cards page and the deck editor's card search. Pure: plain data in, plain
// data out (type imports only). Within a group the choices are alternatives (Red or Blue); across groups they all
// hold (Red and a Unit and cost 2). The text search matches every word typed, anywhere in a card's name, rules text,
// tags, keywords and any extra words the caller passes (the Cards page passes the bot's roles).
import type { CardDef, CardType, Color, Keyword } from '../engine/types';

export const FILTER_COLORS: readonly Color[] = ['Red', 'Blue', 'Green', 'Yellow'];
export const FILTER_TYPES: readonly CardType[] = ['Legend', 'Unit', 'Gear', 'Program'];
/** Cost buckets: 1 to 6, then 7 for "7 or more". A card with no cost (some Legends) is in none. */
export const COST_BUCKETS: readonly number[] = [1, 2, 3, 4, 5, 6, 7];
export const COST_TOP = 7;
export const FILTER_KEYWORDS: readonly { key: Keyword; label: string }[] = [
  { key: 'blocker', label: 'Blocker' },
  { key: 'quick', label: 'Quick' },
  { key: 'goSolo', label: 'Go Solo' },
  { key: 'adrenaline', label: 'Adrenaline' },
];
const KEYWORD_LABEL: Record<Keyword, string> = Object.fromEntries(FILTER_KEYWORDS.map((k) => [k.key, k.label])) as Record<Keyword, string>;

export interface CardFilter {
  text: string;
  colors: Color[];
  types: CardType[];
  /** cost buckets (see COST_BUCKETS) */
  costs: number[];
  keywords: Keyword[];
}

export const NO_FILTER: CardFilter = { text: '', colors: [], types: [], costs: [], keywords: [] };

export type CardSort = 'cost' | 'name' | 'power';

/** Lower case, accents and apostrophes dropped, every other mark a space: "{Go Solo}" reads "go solo". */
export function foldText(s: string): string {
  return s
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[’'`]/g, '')
    .replace(/[^a-z0-9€$+]+/g, ' ')
    .trim();
}

/** The words of a search, folded; empty for blank text. */
export function searchWords(text: string): string[] {
  const t = foldText(text);
  return t ? t.split(' ') : [];
}

/** Everything the text search looks in for one card, folded into one string. */
export function cardSearchText(c: CardDef, extra: readonly string[] = []): string {
  return ' ' + foldText([c.displayName, c.text, c.type, ...c.tags, ...c.keywords.map((k) => KEYWORD_LABEL[k] ?? k), ...extra].join(' ')) + ' ';
}

/** The cost bucket of a card (7 for 7 or more), or null when it has no cost. */
export function costBucket(c: Pick<CardDef, 'cost'>): number | null {
  return c.cost === null ? null : Math.min(COST_TOP, c.cost);
}

/** Whether one card passes the filter. `extra` is more words to search (roles). */
export function matchesFilter(c: CardDef, f: CardFilter, extra: readonly string[] = []): boolean {
  if (f.colors.length && !f.colors.includes(c.color)) return false;
  if (f.types.length && !f.types.includes(c.type)) return false;
  if (f.costs.length) {
    const b = costBucket(c);
    if (b === null || !f.costs.includes(b)) return false;
  }
  if (f.keywords.length && !f.keywords.some((k) => c.keywords.includes(k))) return false;
  const words = searchWords(f.text);
  if (words.length) {
    const hay = cardSearchText(c, extra);
    if (!words.every((w) => hay.includes(w))) return false;
  }
  return true;
}

/** Cheapest first (no cost last), most power first, or by name; ties by name. A new list. */
export function sortCards(list: readonly CardDef[], sort: CardSort): CardDef[] {
  const name = (a: CardDef, b: CardDef) => a.displayName.localeCompare(b.displayName);
  const cost = (c: CardDef) => c.cost ?? Infinity;
  return [...list].sort((a, b) =>
    sort === 'name' ? name(a, b) : sort === 'power' ? (b.power ?? -1) - (a.power ?? -1) || name(a, b) : cost(a) - cost(b) || name(a, b),
  );
}

export interface FilterOptions {
  /** more words to search per card id (the Cards page: the bot's roles) */
  extra?: Readonly<Record<string, readonly string[]>>;
  /** a further test every card must pass (the deck editor: fits the deck's RAM) */
  also?: (c: CardDef) => boolean;
  sort?: CardSort;
}

/** The cards that pass, sorted (cost by default). */
export function filterCards(cards: readonly CardDef[], f: CardFilter, opts: FilterOptions = {}): CardDef[] {
  const kept = cards.filter((c) => matchesFilter(c, f, opts.extra?.[c.id]) && (!opts.also || opts.also(c)));
  return sortCards(kept, opts.sort ?? 'cost');
}

/** Add a choice to a group, or take it out when it is already there. */
export function toggle<T>(list: readonly T[], v: T): T[] {
  return list.includes(v) ? list.filter((x) => x !== v) : [...list, v];
}

/** How many filters are set (the text counts as one). */
export function activeFilters(f: CardFilter): number {
  return (f.text.trim() ? 1 : 0) + f.colors.length + f.types.length + f.costs.length + f.keywords.length;
}

/** "24 of 150 cards" */
export function countText(shown: number, total: number): string {
  return `${shown} of ${total} card${total === 1 ? '' : 's'}`;
}

/** The label of a cost bucket: "7+" for the top one. */
export function costLabelOf(b: number): string {
  return b >= COST_TOP ? `${COST_TOP}+` : String(b);
}

/**
 * Whether a card fits the deck's RAM: a Legend always does, and so does every card while the deck has fewer than three
 * Legends (the limits are not known yet); otherwise its RAM is at most its colour's limit.
 */
export function fitsRam(c: CardDef, legends: number, limits: Readonly<Record<Color, number>>): boolean {
  return c.type === 'Legend' || legends < 3 || c.ram <= limits[c.color];
}
