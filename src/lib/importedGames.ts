// Games imported from another site's replay file (Profile → Game history, "Import a game from cyberpunk-tcg-sim.online";
// docs/GAME_RECORD.md "A game from cyberpunk-tcg-sim.online"), kept in this browser with their Game review: the record the
// review replays (one sample of the rival's hidden cards), the record as converted (with `?`), what was assumed, and the
// review once it is run. A store of its own, `nct.importedGames.v1`: an imported game is never in the practice log, so it
// counts for no profile figure, no bot statistic and no shared profile, and its review never in the practice log's counts.
// Read as untrusted (another tab, an older copy, someone's edits): strings cleaned and capped, decks only of our card
// ids, the review through the review store's own reader. At most IMPORTED_MAX games and IMPORTED_CHARS characters, the
// oldest dropped first. Pure apart from localStorage, every access of which is guarded.
import { CARD_BY_ID } from '../engine/cards';
import type { DeckList, PlayerId } from '../engine/types';
import { cleanText } from './cleanText';
import type { GameReviewRecord } from './gameReview';
import { asReviewRecord } from './gameReviewStore';

export const IMPORTED_KEY = 'nct.importedGames.v1';
export const IMPORTED_KIND = 'nct-imported-games';
export const IMPORTED_SCHEMA = 1;
export const IMPORTED_MAX = 12;
export const IMPORTED_CHARS = 1_500_000;
/** Fired on window when the store changes in this tab. */
export const IMPORTED_CHANGED = 'nct:imported-games-changed';

export type ImportedResult = 'win' | 'loss' | 'draw' | 'unfinished';

export interface ImportedGame {
  id: string;
  /** the site the replay file came from */
  source: 'cyberpunk-tcg-sim.online';
  /** when it was imported (ISO) */
  imported: string;
  /** the day it was played (YYYY-MM-DD), when the file gives it */
  day: string | null;
  /** your seat in the record */
  me: PlayerId;
  /** your deck's name, as you wrote it there */
  deck: string;
  /** the rival's Legends the file shows, left to right (null: never shown) */
  rivalLegends: (string | null)[];
  result: ImportedResult;
  turns: number;
  /** the full-information record the review replays: the converted record with one sample of the hidden cards */
  record: string;
  /** the record as converted, with `?` where the file hides something */
  open: string;
  decks: [DeckList, DeckList];
  /** what was assumed, and the first difference from the file's game when there is one: plain sentences */
  notes: string[];
  review?: GameReviewRecord;
}

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const ids = (v: unknown, max: number): string[] | null => {
  if (!Array.isArray(v) || v.length > max) return null;
  return v.every((x) => typeof x === 'string' && Object.prototype.hasOwnProperty.call(CARD_BY_ID, x)) ? (v as string[]) : null;
};
const deckOf = (v: unknown): DeckList | null => {
  if (!isObj(v)) return null;
  const legends = ids(v.legends, 3);
  const main = ids(v.main, 80);
  if (!legends || !main) return null;
  return { name: cleanText(v.name, 80) || 'deck', legends: [...legends], main: [...main], sideboard: [] };
};
const RESULTS: readonly ImportedResult[] = ['win', 'loss', 'draw', 'unfinished'];

/** One stored game, read strictly; null when it is not one. */
export function asImportedGame(v: unknown): ImportedGame | null {
  if (!isObj(v)) return null;
  const id = cleanText(v.id, 60);
  if (!/^sim-[a-z0-9]{6,40}$/.test(id) || v.source !== 'cyberpunk-tcg-sim.online') return null;
  if (v.me !== 0 && v.me !== 1) return null;
  if (typeof v.record !== 'string' || v.record.length > 60_000 || typeof v.open !== 'string' || v.open.length > 60_000) return null;
  if (!Array.isArray(v.decks) || v.decks.length !== 2) return null;
  const a = deckOf(v.decks[0]);
  const b = deckOf(v.decks[1]);
  if (!a || !b) return null;
  const legends = Array.isArray(v.rivalLegends) ? v.rivalLegends.slice(0, 3).map((x) => (typeof x === 'string' && Object.prototype.hasOwnProperty.call(CARD_BY_ID, x) ? x : null)) : [];
  const day = typeof v.day === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v.day) ? v.day : null;
  const g: ImportedGame = {
    id,
    source: 'cyberpunk-tcg-sim.online',
    imported: cleanText(v.imported, 40),
    day,
    me: v.me,
    deck: cleanText(v.deck, 80),
    rivalLegends: legends,
    result: RESULTS.includes(v.result as ImportedResult) ? (v.result as ImportedResult) : 'unfinished',
    turns: typeof v.turns === 'number' && Number.isInteger(v.turns) && v.turns >= 0 && v.turns <= 500 ? v.turns : 0,
    record: v.record,
    open: v.open,
    decks: [a, b],
    notes: Array.isArray(v.notes) ? v.notes.slice(0, 20).map((x) => cleanText(x, 600)).filter(Boolean) : [],
  };
  const review = v.review === undefined ? null : asReviewRecord(v.review);
  if (review && review.id === id) g.review = review;
  return g;
}

/** The stored list, newest first; a store from a newer version or an unreadable one reads as empty. */
export function parseImported(raw: string | null): ImportedGame[] {
  if (!raw) return [];
  try {
    const doc = JSON.parse(raw) as unknown;
    if (!isObj(doc) || doc.kind !== IMPORTED_KIND || doc.schema !== IMPORTED_SCHEMA || !Array.isArray(doc.games)) return [];
    const out: ImportedGame[] = [];
    for (const x of doc.games.slice(0, IMPORTED_MAX)) {
      const g = asImportedGame(x);
      if (g && !out.some((y) => y.id === g.id)) out.push(g);
    }
    return out;
  } catch {
    return [];
  }
}

/** The text stored for these games: newest first, cut to the caps (the oldest dropped first). */
export function importedText(games: readonly ImportedGame[]): string {
  const keep = games.slice(0, IMPORTED_MAX);
  for (;;) {
    const text = JSON.stringify({ kind: IMPORTED_KIND, schema: IMPORTED_SCHEMA, games: keep });
    if (text.length <= IMPORTED_CHARS || keep.length <= 1) return text;
    keep.pop();
  }
}

export function loadImported(): ImportedGame[] {
  try {
    return parseImported(localStorage.getItem(IMPORTED_KEY));
  } catch {
    return [];
  }
}

function save(games: readonly ImportedGame[]): boolean {
  try {
    localStorage.setItem(IMPORTED_KEY, importedText(games));
  } catch {
    return false;
  }
  try {
    window.dispatchEvent(new Event(IMPORTED_CHANGED));
  } catch {
    /* no window (tests) */
  }
  return true;
}

/** Keep a game (replacing one with the same id), newest first. False when the browser refused to store it. */
export function addImported(g: ImportedGame): boolean {
  return save([g, ...loadImported().filter((x) => x.id !== g.id)]);
}

/** Keep a game's review. */
export function keepImportedReview(id: string, review: GameReviewRecord): boolean {
  const games = loadImported();
  const i = games.findIndex((x) => x.id === id);
  if (i < 0) return false;
  games[i] = { ...games[i]!, review };
  return save(games);
}

export function deleteImported(id: string): boolean {
  return save(loadImported().filter((x) => x.id !== id));
}

/** A stable id for an imported game: a hash of its record as converted. */
export function importedId(open: string): string {
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < open.length; i++) {
    const c = open.charCodeAt(i);
    h1 = Math.imul(h1 ^ c, 16777619) >>> 0;
    h2 = Math.imul(h2 ^ c, 2246822519) >>> 0;
  }
  return `sim-${h1.toString(36).padStart(7, '0')}${h2.toString(36).padStart(7, '0')}`;
}
