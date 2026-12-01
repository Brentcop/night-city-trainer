// STAT-2 (docs/ROADMAP3.md): the 90% rank range per deck (src/lib/rankRanges.ts), checked against an exact case, against an
// independent simulation with its own sampler and seed, and as stored in ratings.json.
import { describe, expect, it } from 'vitest';
import { RATINGS } from '../src/data/index';
import { centralRange, RANK_DRAWS, RANK_LEVEL, RANK_SEED, rankCounts, rankRanges } from '../src/lib/rankRanges';
import { OVERLAP_WORDS, rankRangeText, seatEdgeWords } from '../src/lib/rankWords';
import { expectedVs, fitRatings, seededRandom, type RatedGame } from '../src/lib/ratingModel';
import { rankProblems } from '../scripts/check-data';

const σ = (x: number) => 1 / (1 + Math.exp(-x));
/** Φ by the error function's series (good to 1e-7 here). */
function phi(x: number): number {
  let sum = x;
  let term = x;
  for (let k = 1; k < 80; k++) {
    term *= (-x * x) / (2 * k);
    sum += term / (2 * k + 1);
  }
  return 0.5 + sum / Math.sqrt(2 * Math.PI);
}
function synth(truth: number[], games: number, seed: number): RatedGame[] {
  const r = seededRandom(seed);
  return Array.from({ length: games }, (_, q) => {
    const i = Math.floor(r() * truth.length);
    const j = (i + 1 + Math.floor(r() * (truth.length - 1))) % truth.length;
    const first = (q % 2) as 0 | 1;
    return { a: `d${i}`, b: `d${j}`, first, s: r() < σ(truth[i]! - truth[j]! + (first === 0 ? 0.35 : -0.35)) ? 1 : 0 };
  });
}

describe('the rank distribution', () => {
  it('two decks: the chance to be first is Φ(difference / its sd), with the covariance between them counted', () => {
    const fit = { r: [0.15, -0.15], cov: [[0.04, 0.03, 0], [0.03, 0.05, 0], [0, 0, 0.01]] };
    // Var(r1 − r2) = 0.04 + 0.05 − 2·0.03; without the covariance it would be 0.09 and the chance 0.84, not 0.96
    const exact = phi(0.3 / Math.sqrt(0.03));
    const c = rankCounts(fit, { draws: 40_000 });
    expect(c[0]![0]! / 40_000).toBeCloseTo(exact, 2);
    expect(c[0]![0]! + c[1]![0]!).toBe(40_000);
    expect(exact - phi(0.3 / Math.sqrt(0.09))).toBeGreaterThan(0.1);
  });
  it('agrees with an independent simulation of a small fit: another sampler, another seed, ranked by expectedVs', () => {
    const truth = [0.7, 0.5, 0.4, 0.1, 0, -0.1, -0.4, -0.8];
    const names = truth.map((_, k) => `d${k}`);
    const fit = fitRatings(synth(truth, 500, 3), { names });
    const n = names.length;
    const all = names.map((_, k) => k);
    // the sampler: a Gibbs-free conditional construction over (r, h) jointly, by Gaussian elimination on the covariance
    const r = seededRandom(77);
    const gauss = () => {
      // polar method (the code under test uses Box–Muller)
      for (;;) {
        const u = 2 * r() - 1;
        const v = 2 * r() - 1;
        const s = u * u + v * v;
        if (s > 0 && s < 1) return u * Math.sqrt((-2 * Math.log(s)) / s);
      }
    };
    const C = fit.cov.map((row) => [...row]);
    const pivots: number[] = [];
    const coef: number[][] = [];
    for (let k = 0; k <= n; k++) {
      pivots.push(Math.sqrt(C[k]![k]!));
      const col = C.map((row) => row[k]! / C[k]![k]!);
      coef.push(col);
      for (let i = k + 1; i <= n; i++) for (let j = k + 1; j <= n; j++) C[i]![j]! -= col[i]! * col[j]! * C[k]![k]!;
    }
    const draws = 30_000;
    const counts = names.map(() => new Array<number>(n).fill(0));
    for (let d = 0; d < draws; d++) {
      const x = [...fit.r, fit.h];
      for (let k = 0; k <= n; k++) {
        const e = pivots[k]! * gauss();
        for (let i = k; i <= n; i++) x[i]! += coef[k]![i]! * e;
      }
      const ratings = x.slice(0, n);
      const wr = all.map((k) => expectedVs(ratings, k, ratings[k]!, all, x[n]!));
      [...all].sort((a, b) => wr[b]! - wr[a]!).forEach((k, place) => counts[k]![place]!++);
    }
    const got = rankCounts(fit);
    for (const k of all)
      for (let p = 0; p < n; p++) expect(Math.abs(got[k]![p]! / RANK_DRAWS - counts[k]![p]! / draws), `${names[k]} at place ${p + 1}`).toBeLessThan(0.025);
    rankRanges(fit).forEach((x, k) => {
      const y = centralRange(counts[k]!);
      expect(Math.abs(x.lo - y.lo)).toBeLessThanOrEqual(1);
      expect(Math.abs(x.hi - y.hi)).toBeLessThanOrEqual(1);
    });
  });
  it('the place by rating is the place by expected win rate, whatever h', () => {
    const r = seededRandom(5);
    for (let t = 0; t < 200; t++) {
      const x = Array.from({ length: 9 }, () => 2 * r() - 1);
      const h = r();
      const all = x.map((_, k) => k);
      const wr = all.map((k) => expectedVs(x, k, x[k]!, all, h));
      expect([...all].sort((a, b) => wr[b]! - wr[a]!)).toEqual([...all].sort((a, b) => x[b]! - x[a]!));
    }
  });
  it('is the same every time for the same fit and seed, and narrows with more games', () => {
    const truth = [0.6, 0.3, 0.1, 0, -0.2, -0.5];
    const names = truth.map((_, k) => `d${k}`);
    const few = fitRatings(synth(truth, 120, 8), { names });
    const many = fitRatings(synth(truth, 6000, 8), { names });
    expect(rankRanges(few)).toEqual(rankRanges(few));
    const width = (f: typeof few) => rankRanges(f).reduce((a, x) => a + x.hi - x.lo, 0);
    expect(width(many)).toBeLessThan(width(few));
  });
  it('a 90% range leaves at most 5% of the draws on each side', () => {
    expect(centralRange([5, 90, 5])).toEqual({ lo: 2, hi: 2 });
    expect(centralRange([6, 88, 6])).toEqual({ lo: 1, hi: 3 });
    expect(centralRange([100, 0, 0])).toEqual({ lo: 1, hi: 1 });
    expect(centralRange([0, 4, 96])).toEqual({ lo: 3, hi: 3 });
  });
});

describe('the stored ranges', () => {
  it('ratings.json has one per deck, with the draws and the seed, inside the places there are', () => {
    expect(RATINGS.ranks).toEqual({ level: RANK_LEVEL, draws: RANK_DRAWS, seed: RANK_SEED });
    expect(rankProblems(RATINGS as never)).toEqual([]);
    RATINGS.decks.forEach((d, i) => {
      // with the recorded games every deck's own place lies in its range (not true of every possible fit)
      expect(d.rankLo!, d.name).toBeLessThanOrEqual(i + 1);
      expect(d.rankHi!, d.name).toBeGreaterThanOrEqual(i + 1);
    });
  });
  it('check:data: optional, but all or none, whole, ordered and with their record', () => {
    const d = (name: string, rankLo?: unknown, rankHi?: unknown) => ({ name, ...(rankLo === undefined ? {} : { rankLo }), ...(rankHi === undefined ? {} : { rankHi }) });
    const ranks = { level: 0.9, draws: 4000, seed: 1 };
    expect(rankProblems({ decks: [d('A'), d('B')] })).toEqual([]);
    expect(rankProblems({ decks: [d('A', 1, 1), d('B', 1, 2)], ranks })).toEqual([]);
    expect(rankProblems({ decks: [d('A', 1, 1), d('B', 1, 2)] }).join()).toContain('without a `ranks` record');
    expect(rankProblems({ decks: [d('A', 1, 1), d('B')], ranks }).join()).toContain('"B" has no valid rank range');
    for (const bad of [[2, 1], [0, 1], [1, 3], [1.5, 2], ['1', 2]] as const) expect(rankProblems({ decks: [d('A', ...bad), d('B', 1, 2)], ranks })).toHaveLength(1);
    expect(rankProblems({ decks: [d('A')], ranks }).join()).toContain('no deck has a rank range');
  });
});

describe('the words', () => {
  it('the range, or nothing for an older file', () => {
    expect(rankRangeText({ rankLo: 2, rankHi: 5 })).toBe('2–5');
    expect(rankRangeText({ rankLo: 1, rankHi: 1 })).toBe('1');
    expect(rankRangeText({})).toBeNull();
    expect(rankRangeText(undefined)).toBeNull();
  });
  it('the seat edge is the swing between the seats, not the edge over an even game', () => {
    expect(seatEdgeWords(0.08875736)).toBe('Between two even decks, the one going first wins 58.9% of the games: 17.8 points between the seats.');
    expect(OVERLAP_WORDS).not.toContain('not meaningfully different');
  });
});
