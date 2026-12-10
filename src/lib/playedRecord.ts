// The small part of a deck's record that deck tiles and pickers need (the Home page's entry chunk includes it), and
// the simulator-version checks. The full summary for the deck profile is src/lib/deckRecord.ts.

/**
 * Mirror of SIM_VERSION in src/lib/tournament.ts (tests/deck-record.test.ts checks they match). Kept here because
 * importing tournament.ts would pull the bots and the engine into every page that only wants to label old data.
 */
export const CURRENT_SIM_VERSION = 14;

/** 1st, 2nd, 3rd, 4th … 11th, 12th, 13th, 21st … (here, not in deckRecord.ts, so deck tiles and Home can use it). */
export function ordinal(n: number): string {
  const t = n % 100;
  const s = t >= 11 && t <= 13 ? 'th' : n % 10 === 1 ? 'st' : n % 10 === 2 ? 'nd' : n % 10 === 3 ? 'rd' : 'th';
  return `${n}${s}`;
}

/** Below this many games a number is shown as a small sample (the `.num.thin` convention in Num.tsx). */
export const SMALL_SAMPLE = 20;

export interface RatingRow {
  name: string;
  file: string;
  rating: number;
  games: number;
  wrField: number;
  wrFieldLo: number;
  wrFieldHi: number;
  /** the 90% range of its place by power rating (src/lib/rankRanges.ts); absent in files built before 2026-12-01 */
  rankLo?: number;
  rankHi?: number;
  wrMeta: number | null;
  events: number;
  titles: number;
  top8: number;
  avgFinish: number | null;
  matches: string;
  gamesRecord?: string;
}

export interface RatingsFile {
  decks: RatingRow[];
  /** absent in files built before manifests; for an aggregate, the lowest input version (0 if any input has none) */
  manifest?: { simVersion?: number; bot?: { level?: string }; createdAt?: string };
}

const ok = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x);

/** "329-156" → [329, 156]; anything else → null. */
export function parseWL(s: string | undefined): [number, number] | null {
  const [, w, l] = s?.match(/^(\d+)-(\d+)$/) ?? [];
  return w !== undefined && l !== undefined ? [+w, +l] : null;
}

/** The bots a recorded run names, as the site words them (lookahead is Medium's agent; deep is the pre-tier Deep bot). */
const BOT_WORD: Readonly<Record<string, string>> = { easy: 'Easy', fast: 'Easy', medium: 'Medium', lookahead: 'Medium', hard: 'Hard', deep: 'Deep' };
/** The site's word for a recorded bot, or undefined for a name it has none for. */
export const botWord = (bot: string | null | undefined): string | undefined => (bot ? BOT_WORD[bot] : undefined);
/**
 * "420 Hard-bot games": a finals report's games with the bot that played them. Seasons 1 and 2 played their finals with
 * the Deep bot, Season 3 with Hard, so the caption reads the report; a report that names no bot (or one not listed) says
 * only the games.
 */
export function finalsGamesWords(games: number, bot?: string | null): string {
  const word = botWord(bot);
  return word ? `${games} ${word}-bot games` : `${games} games`;
}

/** True when a version is missing or older than the current simulator. */
export const isHistorical = (v: number | null | undefined, current = CURRENT_SIM_VERSION) => !ok(v) || v < current;

/** Tournament ratings are historical when their manifest (or, without one, any recorded event) predates the current simulator. */
export function ratingsHistorical(r: RatingsFile | undefined, events?: { simVersion?: number }[], current = CURRENT_SIM_VERSION): boolean {
  if (r?.manifest && ok(r.manifest.simVersion)) return isHistorical(r.manifest.simVersion, current);
  if (events?.length) return events.some((e) => isHistorical(e.simVersion, current));
  return true;
}

/** The one-line tournament summary for a deck tile or picker: Swiss game win rate and its sample. */
export function tileRecord(row: RatingRow | undefined): { wr: number; n: number; games: number; titles: number; top8: number; events: number } | null {
  if (!row || !(row.games > 0)) return null;
  const wl = parseWL(row.gamesRecord);
  if (!wl || wl[0] + wl[1] === 0) return null;
  return { wr: wl[0] / (wl[0] + wl[1]), n: wl[0] + wl[1], games: row.games, titles: row.titles, top8: row.top8, events: row.events };
}
