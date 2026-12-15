// A real event's results (docs/systems/event-results.md): the Chicago Edgerunner Open Regional's top 64, from the
// melee.gg standings the owner saved on 2026-12-14, without names (src/data/events/eorChicago2026.json). Placings,
// records, match points and the library file each place played; no player or store name, and nothing from a video.
// Pure and small: Home (in the entry chunk) reads the champion and the top 8 from here; the results page (#/results)
// reads the rest.
import data from '../data/events/eorChicago2026.json';

export interface ResultRow {
  place: number;
  /** melee's colour letters, in melee's order ("GGR"); `pillOf` gives ours */
  colours: string;
  /** "13-1-1": matches won-lost-drawn */
  matches: string;
  /** "26-8-3": games won-lost-drawn */
  games: string;
  points: number;
  /** the library deck file this place played, or null when its list was not shared */
  deck: string | null;
}

export interface EventResults {
  kind: 'event-results';
  schema: 1;
  event: { id: string; name: string; city: string; start: string; end: string; source: string };
  rows: ResultRow[];
}

export const EOR_CHICAGO = data as EventResults;

/** "13-1-1" → won, lost, drawn; null when it is not three whole numbers. */
export function parseRecord(s: string): { w: number; l: number; d: number } | null {
  const m = /^(\d+)-(\d+)-(\d+)$/.exec(s);
  return m ? { w: Number(m[1]), l: Number(m[2]), d: Number(m[3]) } : null;
}

const PILL_ORDER = 'RBGY';

/** Colour letters in the pill's order (Red, Blue, Green, Yellow): melee's "GGR" is our "RGG". */
export const pillOf = (colours: string): string =>
  [...colours.toUpperCase()].sort((a, b) => PILL_ORDER.indexOf(a) - PILL_ORDER.indexOf(b)).join('');

/** Each place that played the same list as a better place, with that place: 27 → 4. */
export function repeatsOf(rows: readonly ResultRow[]): Map<number, number> {
  const first = new Map<string, number>();
  const out = new Map<number, number>();
  for (const r of [...rows].sort((a, b) => a.place - b.place)) {
    if (!r.deck) continue;
    const at = first.get(r.deck);
    if (at === undefined) first.set(r.deck, r.place);
    else out.set(r.place, at);
  }
  return out;
}

/** The Legends part of a deck name: "Chicago EOR #1: Alt / Jackie / Hanako (BBG)" → "Alt / Jackie / Hanako". */
export const trioOf = (deckName: string): string => deckName.replace(/^[^:]*:\s*/, '').replace(/\s*\([RBGY]+\)\s*$/, '');

export interface ResultGroup {
  key: string;
  label: string;
  /** places in the group */
  count: number;
  /** its best place */
  best: number;
}

/** Places grouped by `keyOf` (null leaves a row out), most places first, then best place. */
export function groupRows(rows: readonly ResultRow[], keyOf: (r: ResultRow) => { key: string; label: string } | null): ResultGroup[] {
  const groups = new Map<string, ResultGroup>();
  for (const r of rows) {
    const k = keyOf(r);
    if (!k) continue;
    const g = groups.get(k.key);
    if (g) {
      g.count++;
      g.best = Math.min(g.best, r.place);
    } else groups.set(k.key, { key: k.key, label: k.label, count: 1, best: r.place });
  }
  return [...groups.values()].sort((a, b) => b.count - a.count || a.best - b.best);
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** "Dec 11–13" (or "Nov 30 – Dec 2" across months) from two YYYY-MM-DD days. */
export function eventDays(start: string, end: string): string {
  const [, m1, d1] = start.split('-').map(Number);
  const [, m2, d2] = end.split('-').map(Number);
  const a = `${MONTHS[(m1 ?? 1) - 1]} ${d1}`;
  if (start === end) return a;
  return m1 === m2 ? `${a}–${d2}` : `${a} – ${MONTHS[(m2 ?? 1) - 1]} ${d2}`;
}

/** "Chicago EOR · Dec 11–13" */
export const EOR_CHICAGO_TITLE = `${EOR_CHICAGO.event.city} EOR · ${eventDays(EOR_CHICAGO.event.start, EOR_CHICAGO.event.end)}`;
