// A fixture ratings set for tests that render a deck's Power or rating (docs/systems/ratings.md). Every rating series
// run moves src/data/ratings.json, and a simulator bump empties it until the series re-rates, so a test that checks a
// page shows the right figure renders these rows and reads its expected figures from them, never from today's file.
import type { RatingsData, RatingsRow } from '../src/data/index';

/** A ratings row with these figures (no events, ranks or records). */
export function ratedRow(name: string, file: string, f: { wr: number; lo: number; hi: number; games: number }): RatingsRow {
  return {
    name,
    file,
    rating: Math.log(f.wr / (1 - f.wr)),
    se: 0.05,
    games: f.games,
    wrField: f.wr,
    wrFieldLo: f.lo,
    wrFieldHi: f.hi,
    wrMeta: null,
    events: 0,
    titles: 0,
    top8: 0,
    avgFinish: null,
    matches: '',
  };
}

/** `base` with `rows` as its decks, fitted on `simVersion` (default: the version `base` names). */
export function ratingsWith(base: RatingsData, rows: RatingsRow[], simVersion?: number): RatingsData {
  const manifest = { ...base.manifest, ...(simVersion === undefined ? {} : { simVersion }) };
  return { ...base, decks: rows, manifest };
}
