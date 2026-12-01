// Rank ranges (ROADMAP3 STAT-2): which places each rated deck could really hold, given luck in the games so far. A rank is
// the place by the expected win rate against the library (`expectedVs`, both seats averaged), and its 90% range comes from
// the fit's own uncertainty: RANK_DRAWS draws of every rating and the going-first term from the normal with the fit's full
// covariance (the one the forecast draws from and the 90% ranges use, so decks that shared games move together), the decks
// ranked in each draw, and per deck the 5th to 95th percentile of its ranks. Seeded: the same fit gives the same ranges, so
// an unchanged rebuild of ratings.json is byte-identical. scripts/ratings.ts writes them as `rankLo` / `rankHi` and the
// draws, seed and level as `ranks`; nothing that computes other numbers reads them.
//
// In a draw a deck's place is simply its place by rating: for one h, expectedVs rises with the deck's own rating and a
// higher-rated deck's opponents are the weaker ones, so both orders are the same (tests/rank-ranges.test.ts). The draw of h
// therefore never changes a rank and is not made.
//
// What a range is not: model error (a deck's real matchups differ from what one rating per deck predicts) or how people play.
import { cholesky } from './forecast';
import { seededRandom, type RatingFit } from './ratingModel';

/** Draws of the ratings. A range's end is the edge of 5% of them; with 4,000 an end moves by at most a place between seeds. */
export const RANK_DRAWS = 4000;
export const RANK_SEED = 20_261_201;
/** The range's level: 5% of the draws may lie below it and 5% above. */
export const RANK_LEVEL = 0.9;

export interface RankRange {
  lo: number;
  hi: number;
}

/** Per deck (in `fit.names` order), how many of the draws put it at each place (index 0 = first). */
export function rankCounts(fit: Pick<RatingFit, 'r' | 'cov'>, o: { draws?: number; seed?: number } = {}): number[][] {
  const n = fit.r.length;
  // the ratings' block of the covariance (a marginal of the joint normal: h's row and column are left out)
  const L = cholesky(fit.cov.slice(0, n).map((row) => row.slice(0, n)));
  const rnd = seededRandom(o.seed ?? RANK_SEED);
  const gauss = () => Math.sqrt(-2 * Math.log(1 - rnd())) * Math.cos(2 * Math.PI * rnd());
  const counts = fit.r.map(() => new Array<number>(n).fill(0));
  const z = new Float64Array(n);
  const x = new Float64Array(n);
  for (let d = 0; d < (o.draws ?? RANK_DRAWS); d++) {
    for (let i = 0; i < n; i++) z[i] = gauss();
    for (let i = 0; i < n; i++) {
      let s = fit.r[i]!;
      for (let j = 0; j <= i; j++) s += L[i * n + j]! * z[j]!;
      x[i] = s;
    }
    fit.r
      .map((_, k) => k)
      .sort((a, b) => x[b]! - x[a]! || a - b)
      .forEach((k, place) => counts[k]![place]!++);
  }
  return counts;
}

/**
 * The central range of one deck's places: the first place with more than (1 − level)/2 of the draws at it or above, and the
 * first with at least 1 − (1 − level)/2. At most 5% of the draws are above the range and at most 5% below it.
 */
export function centralRange(counts: readonly number[], level = RANK_LEVEL): RankRange {
  const total = counts.reduce((a, x) => a + x, 0);
  const tail = ((1 - level) / 2) * total;
  let seen = 0;
  let lo = 0;
  for (let k = 0; k < counts.length; k++) {
    seen += counts[k]!;
    if (!lo && seen > tail + 1e-9) lo = k + 1;
    if (seen >= total - tail - 1e-9) return { lo, hi: k + 1 };
  }
  return { lo: lo || 1, hi: Math.max(1, counts.length) };
}

/** Every deck's 90% rank range, in `fit.names` order. */
export const rankRanges = (fit: Pick<RatingFit, 'r' | 'cov'>, o: { draws?: number; seed?: number; level?: number } = {}): RankRange[] => rankCounts(fit, o).map((c) => centralRange(c, o.level));
