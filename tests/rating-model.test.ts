// SIM-6: the power-rating model with its full covariance (src/lib/ratingModel.ts), the coverage of its intervals on
// simulated ratings, and the extra-games planner.
import { describe, expect, it } from 'vitest';
import { RATINGS } from '../src/data/index';
import { hFromEdge } from '../src/lib/anchoredRating';
import { expectedVs, expectedVsSlope, fieldGradient, fieldInterval, fitRatings, invertSpd, planExtraGames, predictPair, PRIOR_SD_START, priorSdStep, seededRandom, simulateCoverage, type RatedGame } from '../src/lib/ratingModel';

const σ = (x: number) => 1 / (1 + Math.exp(-x));

/** Random games between `n` decks with true ratings `truth`, seats alternating. */
function synthGames(truth: number[], games: number, seed: number): RatedGame[] {
  const r = seededRandom(seed);
  const out: RatedGame[] = [];
  for (let q = 0; q < games; q++) {
    const i = Math.floor(r() * truth.length);
    let j = Math.floor(r() * (truth.length - 1));
    if (j >= i) j++;
    const first = (q % 2) as 0 | 1;
    const p = σ(truth[i]! - truth[j]! + (first === 0 ? 0.1 : -0.1));
    out.push({ a: `d${i}`, b: `d${j}`, first, s: r() < p ? 1 : 0 });
  }
  return out;
}

// REVIEW_2026-11-24 L6 / B.3: the prior's sd is fitted to the games (empirical Bayes, EM) unless one is given.
describe('the prior sd fitted to the games', () => {
  const gauss = (r: () => number) => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());
  /** 60 decks with ratings of sd `sd`, about `per` games each */
  const worldOf = (sd: number, per: number, seed: number) => {
    const r = seededRandom(seed);
    const truth = Array.from({ length: 60 }, () => gauss(r) * sd);
    return synthGames(truth, (60 * per) / 2, seed + 1);
  };
  it('recovers the spread of the true ratings, thin or thick', () => {
    for (const [sd, per] of [[0.5, 40], [0.5, 400], [1, 60]] as const) {
      const fits = [1, 2, 3, 4, 5].map((s) => fitRatings(worldOf(sd, per, 100 * s)).prior);
      const mean = fits.reduce((a, x) => a + x, 0) / fits.length;
      expect(mean, `sd ${sd}, ${per} games`).toBeGreaterThan(sd * 0.8);
      expect(mean, `sd ${sd}, ${per} games`).toBeLessThan(sd * 1.2);
    }
  });
  it('is a fixed point of its EM step, marked fitted; a given sd is used as given', () => {
    const games = worldOf(0.5, 60, 7);
    const fit = fitRatings(games);
    expect(fit.priorFitted).toBe(true);
    expect(priorSdStep(fit)).toBeCloseTo(fit.prior, 5);
    const fixed = fitRatings(games, { prior: 1 });
    expect(fixed.prior).toBe(1);
    expect(fixed.priorFitted).toBeUndefined();
    // the same games give the same fit, to the last bit (ratings.json and the upset yardstick rely on it)
    expect(fitRatings(games).r).toEqual(fit.r);
  });
  it('with no games the sd stays where the iteration starts', () => {
    expect(fitRatings([], { names: ['x', 'y'] }).prior).toBe(PRIOR_SD_START);
  });
});

describe('the rating fit', () => {
  it('inverts a positive-definite matrix', () => {
    const m = [
      [4, 1, 0.5],
      [1, 3, 0.2],
      [0.5, 0.2, 2],
    ];
    const inv = invertSpd(m);
    for (let i = 0; i < 3; i++)
      for (let j = 0; j < 3; j++) {
        const x = m[i]!.reduce((s, v, k) => s + v * inv[k]![j]!, 0);
        expect(x).toBeCloseTo(i === j ? 1 : 0, 12);
      }
    expect(() => invertSpd([[0]])).toThrow();
  });

  it('recovers the ratings, centred, with the going-first term', () => {
    const truth = [0.8, 0.3, 0, -0.4, -0.7];
    const fit = fitRatings(synthGames(truth, 6000, 1), { names: truth.map((_, k) => `d${k}`) });
    expect(fit.r.reduce((a, x) => a + x, 0)).toBeCloseTo(0, 6);
    const mean = truth.reduce((a, x) => a + x, 0) / truth.length;
    fit.r.forEach((x, k) => expect(Math.abs(x - (truth[k]! - mean))).toBeLessThan(0.12));
    expect(fit.h).toBeGreaterThan(0.03);
    expect(fit.h).toBeLessThan(0.17);
    expect(fit.played.reduce((a, x) => a + x, 0)).toBe(12000);
  });

  it('the full interval is never narrower than the diagonal one here, and both contain the estimate', () => {
    const truth = Array.from({ length: 12 }, (_, k) => (k - 6) / 6);
    const fit = fitRatings(synthGames(truth, 500, 2));
    const all = fit.names.map((_, k) => k);
    for (const k of all) {
      const f = fieldInterval(fit, k, all);
      const d = fieldInterval(fit, k, all, { mode: 'diagonal' });
      expect(f.wr).toBe(d.wr);
      expect(f.lo).toBeLessThan(f.wr);
      expect(f.hi).toBeGreaterThan(f.wr);
      expect(f.hi - f.lo).toBeGreaterThanOrEqual(d.hi - d.lo - 1e-9);
      expect(f.wr).toBeCloseTo(expectedVs(fit.r, k, fit.r[k]!, all, fit.h), 12);
    }
  });

  it('coverage on simulated ratings: the full interval is near 90% and no worse than the diagonal one', () => {
    const c = simulateCoverage({ decks: 20, rounds: 12, reps: 40, seed: 5 });
    expect(c.full).toBeGreaterThan(0.85);
    expect(c.full).toBeGreaterThanOrEqual(c.diagonal);
    expect(c.fullWidth).toBeGreaterThan(c.diagonalWidth);
  });
});

// ROADMAP3 STAT-3: the expected win rate against a field is the seat-averaged prediction, in one definition
describe('the expected win rate counts both seats', () => {
  const truth = Array.from({ length: 12 }, (_, k) => (k - 6) / 4);
  const fit = fitRatings(synthGames(truth, 900, 21));
  const all = fit.names.map((_, k) => k);
  it('equals the mean of predictPair over the field, whatever the field', () => {
    expect(Math.abs(fit.h)).toBeGreaterThan(0.01);
    for (const pool of [all, [0, 3, 7], [2, 5]])
      for (const k of all) {
        const others = pool.filter((j) => j !== k);
        const mean = others.reduce((a, j) => a + predictPair(fit, k, j), 0) / others.length;
        expect(Math.abs(expectedVs(fit.r, k, fit.r[k]!, pool, fit.h) - mean)).toBeLessThan(1e-12);
      }
  });
  it('averages 50% over the field, and a game on the play and one on the draw are equally counted', () => {
    expect(all.reduce((a, k) => a + expectedVs(fit.r, k, fit.r[k]!, all, fit.h), 0) / all.length).toBeCloseTo(0.5, 12);
    for (const h of [0, 0.2, 0.6]) expect(predictPair({ r: [0.5, 0], h }, 0, 1)).toBeCloseTo((σ(0.5 + h) + σ(0.5 - h)) / 2, 15);
    // going first or second: a bigger going-first term pulls a favourite's average toward 50%
    expect(predictPair({ r: [0.8, 0], h: 0.5 }, 0, 1)).toBeLessThan(predictPair({ r: [0.8, 0], h: 0 }, 0, 1));
  });
  it('its gradient, h included, is the numerical derivative; the slope is its own entry', () => {
    const e = 1e-5;
    for (const h of [fit.h, 0.4])
      for (const k of [0, 5, 11])
        for (const pool of [all, [1, 4, 9, 11]]) {
          const g = fieldGradient({ r: fit.r, h }, k, pool);
          expect(g).toHaveLength(all.length + 1);
          for (const j of all) {
            const up = [...fit.r];
            const dn = [...fit.r];
            up[j]! += e;
            dn[j]! -= e;
            expect(g[j]!).toBeCloseTo((expectedVs(up, k, up[k]!, pool, h) - expectedVs(dn, k, dn[k]!, pool, h)) / (2 * e), 8);
          }
          expect(g[all.length]!).toBeCloseTo((expectedVs(fit.r, k, fit.r[k]!, pool, h + e) - expectedVs(fit.r, k, fit.r[k]!, pool, h - e)) / (2 * e), 8);
          expect(expectedVsSlope(fit.r, k, fit.r[k]!, pool, h)).toBeCloseTo(g[k]!, 12);
        }
    // the best and worst decks' rates do move with h
    expect(Math.abs(fieldGradient({ r: fit.r, h: 0.4 }, 11, all)[all.length]!)).toBeGreaterThan(0.005);
  });
  it('the interval’s variance is gᵀΣg over the ratings and h, h’s covariances included', () => {
    const g = fieldGradient(fit, 11, all);
    const n = all.length;
    let v = 0;
    let noH = 0;
    for (let i = 0; i <= n; i++)
      for (let j = 0; j <= n; j++) {
        v += g[i]! * g[j]! * fit.cov[i]![j]!;
        if (i < n && j < n) noH += g[i]! * g[j]! * fit.cov[i]![j]!;
      }
    expect(fieldInterval(fit, 11, all).sdWr).toBeCloseTo(Math.sqrt(v), 12);
    expect(v).not.toBeCloseTo(noH, 12);
  });
  it('ratings.json’s wrField is the seat-averaged prediction of its own ratings and going-first edge', () => {
    const rows = RATINGS.decks;
    const f = { r: rows.map((d) => d.rating), h: hFromEdge(RATINGS.firstPlayerEdge) };
    rows.forEach((d, k) => {
      const mean = rows.reduce((a, _, j) => (j === k ? a : a + predictPair(f, k, j)), 0) / (rows.length - 1);
      expect(Math.abs(d.wrField - mean), d.name).toBeLessThan(1e-9);
      expect(d.wrFieldLo, d.name).toBeLessThan(d.wrField);
      expect(d.wrFieldHi, d.name).toBeGreaterThan(d.wrField);
    });
    const meta = rows.map((d, j) => (d.origin?.startsWith('choom.gg meta') ? j : -1)).filter((j) => j >= 0);
    expect(meta.length).toBeGreaterThan(0);
    rows.forEach((d, k) => {
      const others = meta.filter((j) => j !== k);
      expect(Math.abs(d.wrMeta! - others.reduce((a, j) => a + predictPair(f, k, j), 0) / others.length), d.name).toBeLessThan(1e-9);
    });
  });
  it('coverage with a going-first term of the recorded size: near 90%, as before', () => {
    const c = simulateCoverage({ decks: 30, rounds: 20, reps: 40, seed: 9, h: 0.36 });
    expect(c.full).toBeGreaterThan(0.87);
    expect(c.full).toBeLessThan(0.93);
  });
});

describe('the extra-games planner', () => {
  const truth = Array.from({ length: 10 }, (_, k) => (k - 5) / 4);
  const fit = fitRatings(synthGames(truth, 300, 3));

  it('spends the budget in batches and lowers the weighted variance more than an even spread', () => {
    for (const target of ['tiers', 'width'] as const) {
      const plan = planExtraGames(fit, { budget: 100, batch: 10, target });
      expect(plan.picks.reduce((a, p) => a + p.games, 0)).toBe(100);
      expect(plan.after).toBeLessThan(plan.before);
      expect(plan.after).toBeLessThanOrEqual(plan.evenAfter + 1e-12);
      expect(plan.evenGamesForSame).toBeGreaterThanOrEqual(100);
      for (const d of plan.decks) expect(d.sdPlan).toBeLessThanOrEqual(d.sdNow + 1e-12);
    }
  });

  it('pairs only eligible decks', () => {
    const plan = planExtraGames(fit, { budget: 60, batch: 20, eligible: [0, 1, 2] });
    for (const p of plan.picks) {
      expect([0, 1, 2]).toContain(p.a);
      expect([0, 1, 2]).toContain(p.b);
    }
  });

  it('its expected variance matches a refit with the planned information added', () => {
    // adding games exactly at the predicted rate changes the Hessian by the planned amount: compare the predicted spread
    // with the spread of a refit on the old games plus expected-score games (s = p, a fractional score)
    const plan = planExtraGames(fit, { budget: 40, batch: 40, target: 'width' });
    const p = plan.picks[0]!;
    const extra: RatedGame[] = Array.from({ length: 40 }, (_, g) => {
      const first = (g % 2) as 0 | 1;
      return { a: fit.names[p.a]!, b: fit.names[p.b]!, first, s: σ(fit.r[p.a]! - fit.r[p.b]! + (first === 0 ? fit.h : -fit.h)) };
    });
    const refit = fitRatings([...synthGames(truth, 300, 3), ...extra], { names: fit.names });
    const all = fit.names.map((_, k) => k);
    for (const k of [p.a, p.b]) expect(fieldInterval(refit, k, all).sdWr).toBeCloseTo(plan.decks[k]!.sdPlan, 2);
  });
});
