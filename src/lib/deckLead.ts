// A deck's lead number (STAT-1): the power rating's expected win rate against the library with its 90% range, from its
// row in ratings.json. Tiles, deck pickers, the deck page and Home lead with it and the gallery's "power rating" sort
// orders by exactly it; the Swiss record is second, with its games (a Swiss rate is about a hundred games, mostly against
// decks with the same record, so it can sit many points from the rating). Pure and small (Home is in the entry chunk);
// whose row a deck has is decided once, in TierBadges.tsx (recordedRow; `leadOf` there is this on that row).
import { ratingsHistorical, SMALL_SAMPLE, type RatingRow, type RatingsFile } from './playedRecord';

export interface DeckLead {
  /** expected win rate against the library, 0 to 1: the number shown first and the gallery's sort key */
  v: number;
  /** its 90% range */
  lo: number;
  hi: number;
  /** rated games behind it */
  games: number;
  /** under SMALL_SAMPLE games: shown as a small sample */
  small: boolean;
  /** the ratings were fitted on an older simulator version */
  historical: boolean;
}

/** What a deck with no rating says in place of a number. */
export const NOT_RATED = 'Not rated yet';

const ok = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x);

/** The lead number of a ratings row, or null: no row, or no game on the deck's current list (not rated yet). */
export function deckLead(row: Pick<RatingRow, 'wrField' | 'wrFieldLo' | 'wrFieldHi' | 'games'> | undefined, ratings: RatingsFile): DeckLead | null {
  if (!row || !(row.games > 0) || !ok(row.wrField)) return null;
  const v = row.wrField;
  return { v, lo: ok(row.wrFieldLo) ? row.wrFieldLo : v, hi: ok(row.wrFieldHi) ? row.wrFieldHi : v, games: row.games, small: row.games < SMALL_SAMPLE, historical: ratingsHistorical(ratings) };
}

/** Every figure is rounded to tenths of a point once, so the short form and the range agree. */
const tenths = (x: number) => Math.round(x * 1000);
const t1 = (t: number) => (t / 10).toFixed(1);

/** "69.8%" */
export const leadPct = (v: number): string => `${t1(tenths(v))}%`;
/** "±1.6": the wider side of the 90% range as shown, so the value ± this covers the range. */
export const leadPlusMinus = (l: DeckLead): string => `±${t1(Math.max(tenths(l.hi) - tenths(l.v), tenths(l.v) - tenths(l.lo)))}`;
/** "68.2–71.3": the 90% range, in percent. */
export const leadRange = (l: DeckLead): string => `${t1(tenths(l.lo))}–${t1(tenths(l.hi))}`;

/** What qualifies the number where it is shown: " (small sample)", " (older simulator)", both or ''. */
export function leadMark(l: DeckLead): string {
  const marks = [l.small ? 'small sample' : '', l.historical ? 'older simulator' : ''].filter(Boolean);
  return marks.length ? ` (${marks.join(', ')})` : '';
}

/** "69.8% ±1.6": option texts (a tile shows the same, its value in bold). */
export const leadShort = (l: DeckLead): string => `${leadPct(l.v)} ${leadPlusMinus(l)}${leadMark(l)}`;

/** "expected vs the library (90% range 68.2–71.3)": the words after the number where there is room. */
export const leadExpected = (l: DeckLead): string => `expected vs the library (90% range ${leadRange(l)})${leadMark(l)}`;

/** The tooltip: what the number is, its field, range, games and age. `field`: the rated decks. */
export const leadTitle = (l: DeckLead, field: number): string =>
  `Power rating: expected win rate against the library, ${field} deck${field === 1 ? '' : 's'}: ${leadPct(l.v)} (90% range ${leadRange(l)}) from ${l.games.toLocaleString('en-US')} rated games${leadMark(l)}`;

/** Said where titles and top 8s are counted: the order of titles is not the order of strength. */
export const TITLES_LUCK = 'Titles and top 8s are partly luck: one event is few games, so the strongest deck often does not win it.';

/** "Swiss 61% in 114 games": the tournament record, shown second. */
export const swissWords = (r: { wr: number; n: number }): string =>
  `Swiss ${Math.round(r.wr * 100)}% in ${r.n.toLocaleString('en-US')} game${r.n === 1 ? '' : 's'}${r.n < SMALL_SAMPLE ? ' (small sample)' : ''}`;
