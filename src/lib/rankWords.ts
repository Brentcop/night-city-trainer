// The words for ranks and ranges (STAT-2): the Power ratings page and the deck page say the same thing. The ranges themselves
// are drawn by src/lib/rankRanges.ts and stored in ratings.json; nothing here computes them.
import type { RatingRow } from './playedRecord';

/** What a rank range says, for the middle of a sentence. */
export const RANK_RANGE_MEANS = 'which places the deck could really hold, given luck in the games so far';

/** "2–5", "1" when the range is one place, or null for a row without one (an older ratings file, or no row). */
export function rankRangeText(row: Pick<RatingRow, 'rankLo' | 'rankHi'> | undefined): string | null {
  if (!row || !Number.isInteger(row.rankLo) || !Number.isInteger(row.rankHi)) return null;
  return row.rankLo === row.rankHi ? `${row.rankLo}` : `${row.rankLo}–${row.rankHi}`;
}

/** What overlapping 90% ranges do and do not say. */
export const OVERLAP_WORDS = 'Overlapping ranges do not mean two decks are equal, and they do not show which is better: compare their head-to-head and their rank ranges.';

/** "Between two even decks, the one going first wins 58.9% of the games: 17.8 points between the seats." `edge`: ratings.json firstPlayerEdge. */
export const seatEdgeWords = (edge: number): string => `Between two even decks, the one going first wins ${(100 * (0.5 + edge)).toFixed(1)}% of the games: ${(200 * edge).toFixed(1)} points between the seats.`;
