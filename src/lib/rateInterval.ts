// 95% intervals for raw win rates on a page (ROADMAP3 LUCK-2; docs/RANDOMNESS.md §5, items 5 and 8): a matchup's rate with
// the word it earns, and a card's "Δ when drawn" with its range. Pure and light: pages that only show numbers import it.
//
// One definition per number: a rate's interval is the decision report's Wilson score interval (src/analysis/decisions.ts
// `wilson`; written out here because that module is hashed by the game cache and pulls the engine in;
// tests/rate-interval.test.ts holds the two equal), and a gap's interval is Newcombe's, with the same minimum a side as the
// card facts (src/lib/cardFacts.ts `cardAnalysis`, which shows the same gap; the same test compares them).
import { newcombeDiff } from '../ai/packageLift';

export interface RateInterval {
  lo: number;
  hi: number;
}

/** Wilson's 95% score interval for a win rate: `score` (wins, ties half) out of `games`. */
export function rateInterval(score: number, games: number, z = 1.96): RateInterval {
  if (games <= 0) return { lo: 0, hi: 1 };
  const p = score / games;
  const z2 = z * z;
  const den = 1 + z2 / games;
  const centre = (p + z2 / (2 * games)) / den;
  const half = (z * Math.sqrt((p * (1 - p)) / games + z2 / (4 * games * games))) / den;
  return { lo: Math.max(0, centre - half), hi: Math.min(1, centre + half) };
}

/** "41–67%" */
export const rateIntervalText = (i: RateInterval): string => `${Math.round(100 * i.lo)}–${Math.round(100 * i.hi)}%`;

// ---------------------------------------------------------------- the matchup verdict

/**
 * Below this many games the only word is "Too few games": the 95% range is 15 points or more either side there, and the old
 * word was "not even" for 64% of truly even matchups at 40 games, 75% at 10 (docs/RANDOMNESS.md §5).
 */
export const VERDICT_MIN_GAMES = 40;

export type VerdictTone = 'pos' | 'neu' | 'neg';
export interface MatchupVerdict extends RateInterval {
  word: 'Strong' | 'Favored' | 'Slightly favored' | 'Even' | 'Could be even' | 'Slightly unfavored' | 'Unfavored' | 'Hard' | 'Too few games';
  tone: VerdictTone;
}

/**
 * What a raw win rate over `n` games lets one say about a matchup. A word for a side needs the 95% interval clear of 50%;
 * then 62% and 38% are the lines of Strong and Hard, 55% and 45% of Favored and Unfavored. "Even" needs the whole
 * interval within 45% to 55%; anything else that reaches 50% is "Could be even".
 */
export function matchupVerdict(v: number, n: number): MatchupVerdict {
  const iv = rateInterval(v * n, n);
  const say = (word: MatchupVerdict['word'], tone: VerdictTone): MatchupVerdict => ({ ...iv, word, tone });
  if (n < VERDICT_MIN_GAMES) return say('Too few games', 'neu');
  if (iv.lo <= 0.5 && iv.hi >= 0.5) return say(iv.lo >= 0.45 && iv.hi <= 0.55 ? 'Even' : 'Could be even', 'neu');
  if (v > 0.5) return v >= 0.62 ? say('Strong', 'pos') : v >= 0.55 ? say('Favored', 'pos') : say('Slightly favored', 'neu');
  return v <= 0.38 ? say('Hard', 'neg') : v <= 0.45 ? say('Unfavored', 'neg') : say('Slightly unfavored', 'neu');
}

// ---------------------------------------------------------------- a card's gap when drawn

/** A side (drawn, or not drawn) with fewer games than this gives no interval: the decision report's minimum (MIN_SLICE_GAMES). */
export const DRAW_GAP_MIN_GAMES = 20;

/** The card figures read here (CardStat in src/analysis/analyze.ts; JSON turns NaN into null). */
export interface DrawnCard {
  seenGames: number;
  wrSeen: number | null;
  wrNotSeen: number | null;
}
/** "Δ when drawn" with Newcombe's 95% interval. */
export interface DrawGap extends RateInterval {
  gap: number;
}

const fin = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x);

/** The gap of a card drawn in `c.seenGames` of the list's `games` games, or null when a side is thin. An association, not value. */
export function drawGap(c: DrawnCard, games: number): DrawGap | null {
  const not = games - c.seenGames;
  if (!fin(c.wrSeen) || !fin(c.wrNotSeen) || c.seenGames < DRAW_GAP_MIN_GAMES || not < DRAW_GAP_MIN_GAMES) return null;
  const a = rateInterval(c.wrSeen * c.seenGames, c.seenGames);
  const b = rateInterval(c.wrNotSeen * not, not);
  const d = newcombeDiff(c.wrSeen, a.lo, a.hi, c.wrNotSeen, b.lo, b.hi);
  return { gap: c.wrSeen - c.wrNotSeen, lo: d.low95, hi: d.high95 };
}

/** Whether a gap's interval leaves zero, and on which side (0: it reaches zero, or there is none). */
export const gapSide = (g: DrawGap | null): 1 | 0 | -1 => (!g ? 0 : g.lo > 0 ? 1 : g.hi < 0 ? -1 : 0);

/** A signed number of win-rate points: "+16", "−4.2", "0" (one decimal in a range, so a range clear of zero never reads as reaching it). */
export function pointsText(x: number, digits = 0): string {
  const r = Number((100 * x).toFixed(digits));
  return `${r > 0 ? '+' : r < 0 ? '−' : ''}${Math.abs(r).toFixed(digits)}`;
}
/** "+2.1 to +17.4" (win-rate points) */
export const gapIntervalText = (g: RateInterval): string => `${pointsText(g.lo, 1)} to ${pointsText(g.hi, 1)}`;
