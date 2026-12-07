// A matchup's interval and its leave-one-event-out check.
// Part of the findings builder (scripts/evidence-build.ts, docs/EVIDENCE.md), split from that one file by kind of
// finding on 2026-12-07; the code is as it was there.
import { eventRatedGames, type GamesEvent, type ListGate } from '../../src/lib/ratingGames';
import { fitLogistic } from '../../src/lib/logistic';
import { predictPair, type RatedGame, type RatingFit } from '../../src/lib/ratingModel';
import { h2hEstimator, MAX_PRIOR_GAMES, pairSpreadSd, pairSpreadVar } from '../../src/lib/h2hModel';
import { Z95 } from '../../src/lib/findings';
import { isConstructedEvent } from '../../src/lib/playFormat';
import { sigmoid } from '../../src/lib/sigmoid';
import { clamp01, logit } from './common';
import type { EvidenceInputs } from './inputs';
/** A local binding, so a hot loop calls it directly (through the import it was 30% slower under the test runner). */
const σ = sigmoid;

// ---------------------------------------------------------------- matchups: the interval and its check

/** The variance of a seat-averaged prediction (predictPair) from the fit's full covariance (delta method). */
export function predictionVariance(fit: Pick<RatingFit, 'r' | 'h' | 'cov'>, i: number, j: number): number {
  const d = fit.r[i]! - fit.r[j]!;
  const p1 = σ(d + fit.h);
  const p2 = σ(d - fit.h);
  const w1 = p1 * (1 - p1);
  const w2 = p2 * (1 - p2);
  const n = fit.r.length;
  const g = new Map<number, number>([
    [i, (w1 + w2) / 2],
    [j, -(w1 + w2) / 2],
    [n, (w1 - w2) / 2],
  ]);
  let v = 0;
  for (const [a, ga] of g) for (const [b, gb] of g) v += ga * gb * fit.cov[a]![b]!;
  return Math.max(0, v);
}

/**
 * The variance of (a pairing's true win rate − its stored estimate). The estimate is p̂ = prediction + (w − e)/(g + M),
 * with M the head-to-head file's prior weight, so with the pair's true rate spread τ² around the prediction:
 *   Var = (M/(M + g))²·(Var(prediction) + τ²) + g·p(1−p)/(M + g)²
 * (the beta posterior of a prior worth M games when τ² = p(1−p)/(M + 1)).
 */
export const matchupVariance = (p: number, g: number, m: number, varPrediction: number, tau2: number): number => (m / (m + g)) ** 2 * (varPrediction + tau2) + (g * p * (1 - p)) / (m + g) ** 2;

/** A 95% interval for a rate from its variance, drawn on the logit scale (it stays inside 0–1). */
export function logitInterval(p: number, variance: number, z = Z95): [number, number] {
  const q = clamp01(p);
  const sd = Math.sqrt(variance) / (q * (1 - q));
  return [σ(logit(q) - z * sd), σ(logit(q) + z * sd)];
}

export interface PairSpread {
  /** τ² at an even pairing (p = ½): the variance of a pairing's true win rate around the ratings' prediction, and its SD */
  tau2: number;
  sd: number;
  /** the head-to-head file's prior weight in games: a pairing at p has τ² = p(1−p)/(M + 1) (`pairSpreadVar`) */
  priorGames: number;
  /** measured: the file's spread estimate is above the floor (false: no spread beyond chance, M at its cap, or no model) */
  measured: boolean;
  /** the pairings and games it was measured on, and the fit's χ² with its degrees of freedom (null in older files) */
  pairings: number;
  games: number;
  chi2: number | null;
  df: number | null;
}

/**
 * The pair spread the matchup intervals use: the head-to-head file's own (src/lib/h2hModel.ts `fitShrinkage`, the one
 * estimate of it since 2026-11-24, fitted on the pooled games with the fit's share added back), read from its model
 * block. A pairing at p has τ² = p(1−p)/(M + 1) with M the file's prior weight (`pairSpreadVar`), so the interval and the
 * stored estimate assume the same spread. Until 2026-11-24 τ² was measured apart, on the deep bot's meta pairings
 * (analysis.json), and the estimate's own spread was biased toward zero.
 */
export function pairSpread(h2h: Pick<NonNullable<EvidenceInputs['h2h']>, 'model' | 'pairs' | 'games'> | null): PairSpread {
  const m = h2h?.model;
  if (!m) return { tau2: pairSpreadVar(0.5, MAX_PRIOR_GAMES), sd: pairSpreadSd(MAX_PRIOR_GAMES), priorGames: MAX_PRIOR_GAMES, measured: false, pairings: 0, games: 0, chi2: null, df: null };
  const floor = 1 / (MAX_PRIOR_GAMES + 1);
  return {
    tau2: pairSpreadVar(0.5, m.priorGames),
    sd: pairSpreadSd(m.priorGames),
    priorGames: m.priorGames,
    measured: (m.rhoRaw ?? m.rho) > floor,
    pairings: h2h.pairs.length,
    games: h2h.games ?? h2h.pairs.reduce((a, x) => a + x[3], 0),
    chi2: m.chi2 ?? null,
    df: m.df ?? null,
  };
}

export interface MatchupCheck {
  matches: number;
  games: number;
  /** calibration: the logistic slope of the result on the logit of the per-seat chance, and its standard error */
  slope: number;
  slopeSe: number;
  /** the favoured deck's score and expected score */
  favouredWins: number;
  favouredExpected: number;
  /** mean product of the residuals of games 1 and 2 of each held-out match (the squared distance of truth from estimate) */
  squaredDistance: number;
  squaredDistanceSe: number;
  /** the mean variance the interval claims for the held-out pairings, with the pair spread and without it */
  claimedVariance: number;
  claimedWithoutSpread: number;
  /** each training fold's own shrinkage weight (games), in event order */
  foldPriorGames: number[];
}

/** One event's matches, each as its rated games (eventRatedGames over the one match: copies play as their deck). */
export function eventMatches(e: GamesEvent, gate?: ListGate): RatedGame[][] {
  if (!isConstructedEvent(e)) return [];
  return [...e.rounds, ...e.bracket].flatMap((part) => part.matches.map((m) => eventRatedGames({ ...(e.setup ? { setup: e.setup } : {}), ...(e.decks ? { decks: e.decks } : {}), rounds: [{ matches: [m] }], bracket: [] }, gate))).filter((gs) => gs.length > 0);
}

/**
 * Leave one event out, match by match: fit ratings and shrinkage on the other events (h2hEstimator); each held-out game's
 * chance is the training fit's prediction for its seat plus the pairing's shrunk residual (estimate − seat-averaged
 * prediction). (a) Calibration: the logistic slope of the result on the logit of that chance (1 = calibrated, below 1 =
 * over-confident), and the favoured deck's score against expected. (b) The squared distance of the truth from the
 * estimate: given the pairing's true rate, the residuals of games 1 and 2 of a match are independent and both are always
 * played, so the mean of their product estimates it with no binomial correction; beside it, the mean variance the
 * interval claims: matchupVariance with the fold's own shrinkage weight and the pair spread `pairSpreadVar` at
 * `spreadPriorGames` (the head-to-head file's prior weight, which the page's intervals use; default: each fold's own), and
 * without any spread.
 */
export function matchupCheck(perEvent: readonly (readonly RatedGame[][])[], spreadPriorGames?: number): MatchupCheck {
  const names = [...new Set(perEvent.flatMap((e) => e.flatMap((m) => m.flatMap((g) => [g.a, g.b]))))];
  const xs: number[][] = [];
  const ys: number[] = [];
  let favW = 0;
  let favE = 0;
  const prods: number[] = [];
  let claimed = 0;
  let claimed0 = 0;
  let matches = 0;
  const foldPriorGames: number[] = [];
  perEvent.forEach((held, e) => {
    const train = perEvent.flatMap((x, k) => (k === e ? [] : x.flat()));
    if (!train.length) return;
    const est = h2hEstimator(train, { names });
    foldPriorGames.push(est.shrinkage.priorGames);
    const idx = new Map(est.fit.names.map((n, k) => [n, k]));
    for (const m of held) {
      const a = m[0]!.a;
      const b = m[0]!.b;
      const i = idx.get(a);
      const j = idx.get(b);
      if (a === b || i === undefined || j === undefined) continue;
      const rec = est.lookup(a, b);
      const pred = predictPair(est.fit, i, j);
      const p = rec.p ?? pred;
      const resid = p - pred;
      const d = est.fit.r[i]! - est.fit.r[j]!;
      const rs: number[] = [];
      for (const g of m) {
        const c = Math.min(1 - 1e-3, Math.max(1e-3, σ(d + (g.first === 0 ? est.fit.h : -est.fit.h)) + resid));
        xs.push([logit(c)]);
        ys.push(g.s);
        favW += c >= 0.5 ? g.s : 1 - g.s;
        favE += c >= 0.5 ? c : 1 - c;
        rs.push(g.s - c);
      }
      matches++;
      if (rs.length >= 2) {
        prods.push(rs[0]! * rs[1]!);
        const vp = predictionVariance(est.fit, i, j);
        claimed += matchupVariance(p, rec.g, est.shrinkage.priorGames, vp, pairSpreadVar(p, spreadPriorGames ?? est.shrinkage.priorGames));
        claimed0 += matchupVariance(p, rec.g, est.shrinkage.priorGames, vp, 0);
      }
    }
  });
  const fit = xs.length ? fitLogistic(xs, ys) : null;
  const n = prods.length;
  const mean = n ? prods.reduce((s, x) => s + x, 0) / n : 0;
  const sd = n > 1 ? Math.sqrt(prods.reduce((s, x) => s + (x - mean) ** 2, 0) / (n - 1)) : 0;
  return {
    matches,
    games: ys.length,
    slope: fit?.beta[0] ?? NaN,
    slopeSe: fit?.se[0] ?? NaN,
    favouredWins: favW,
    favouredExpected: favE,
    squaredDistance: mean,
    squaredDistanceSe: n > 1 ? sd / Math.sqrt(n) : 0,
    claimedVariance: n ? claimed / n : 0,
    claimedWithoutSpread: n ? claimed0 / n : 0,
    foldPriorGames,
  };
}
