// The Game review's sequential measurement (REVIEW_MEASURE 9, docs/REVIEW_2026-12-03.md O2 and O3): a flagged move is
// confirmed on fresh worlds looked at 8, 16, 24 and 32 at a time and stopped once its result is settled (confirmSettled),
// and a Mistake or Blunder played on to the end is stopped at a look once the verdict of all its worlds is settled
// (toEndSettled). Both stop deterministically: the same review always stops at the same look with the same figures.
import { describe, expect, it } from 'vitest';
import { Game } from '../src/engine/engine';
import { CARDS } from '../src/engine/cards';
import { makeTierBot } from '../src/ai/tiers';
import { reviewGame, type DecisionReview, type GameReview, type ReviewOptions } from '../src/ai/reviewer';
import type { Agent, Decision, DeckList } from '../src/engine/types';
import {
  BLUNDER_GIGS,
  buildReviewRecord,
  CHECK_GIGS,
  CLOSE_GIGS,
  CONFIRM_Z,
  confirmFlag,
  confirmSettled,
  GAME_REVIEW_CONFIRM,
  GAME_REVIEW_LOOKS,
  GAME_REVIEW_ROLLOUTS,
  GAME_REVIEW_TO_END,
  GIG,
  looksUpTo,
  measuredAsNow,
  MISTAKE_GIGS,
  moveToEnd,
  REVIEW_MEASURE,
  rerateRecord,
  reviewConfirm,
  reviewToEnd,
  TO_END_FLIP,
  TO_END_SIMS,
  toEndFlag,
  toEndSettled,
  toEndVerdict,
  type ToEndVerdict,
} from '../src/lib/gameReview';
import { asReviewRecord } from '../src/lib/gameReviewStore';
import { explain } from '../src/lib/reviewWords';
import { COACH_CONFIRM_WORLDS } from '../src/ai/coach';

describe('the numbers, as measured (docs/REVIEW_2026-12-03.md §5)', () => {
  it('screen 6, confirm up to 32 at looks of 8, the check to the end up to 32 at the same looks; the coach keeps its 16', () => {
    expect([REVIEW_MEASURE, GAME_REVIEW_ROLLOUTS, GAME_REVIEW_CONFIRM, GAME_REVIEW_TO_END]).toEqual([9, 6, 32, 32]);
    expect(GAME_REVIEW_LOOKS).toEqual([8, 16, 24, 32]);
    expect([CONFIRM_Z, TO_END_SIMS, TO_END_FLIP]).toEqual([2.5, 400, 0.02]);
    expect(COACH_CONFIRM_WORLDS).toBe(16);
    expect(looksUpTo(32)).toEqual([8, 16, 24, 32]);
    expect(looksUpTo(16)).toEqual([8, 16]);
    expect(looksUpTo(8)).toEqual([8]);
    expect(looksUpTo(2)).toEqual([2]);
    expect(reviewConfirm(32)).toMatchObject({ worlds: 32, looks: [8, 16, 24, 32], flag: confirmFlag, settled: confirmSettled });
    expect(reviewToEnd(32)).toMatchObject({ worlds: 32, looks: [8, 16, 24, 32], flag: toEndFlag, settle: toEndSettled });
  });
});

describe('confirmSettled: the confirmation stops once its ±2.5 SE interval sits inside one band', () => {
  // gap and SE in points (40 points = 1 Gig)
  const pts = (gigs: number) => gigs * GIG;
  it('settled when wholly below the check line, or inside one band and clear of 0 or of the close-call line', () => {
    // 0.05 ± 0.0625 Gigs: reaches below CHECK_GIGS only
    expect(confirmSettled(pts(0.05), pts(0.025))).toBe(true);
    // 2 ± 0.25 Gigs: inside the Mistake band, clear of 0
    expect(confirmSettled(pts(2), pts(0.1))).toBe(true);
    // 5 ± 0.5 Gigs: past every edge
    expect(confirmSettled(pts(5), pts(0.2))).toBe(true);
    // 0.5 ± 0.25 Gigs: inside the Slip band (0.25 to 0.75), clear of 0
    expect(confirmSettled(pts(0.5), pts(0.1))).toBe(true);
  });
  it('not settled while the interval holds a band edge, or reaches 0 with its top past the close-call line', () => {
    // 1.5 ± 0.625: holds MISTAKE_GIGS
    expect(confirmSettled(pts(1.5), pts(0.25))).toBe(false);
    // 3 ± 0.25: holds BLUNDER_GIGS
    expect(confirmSettled(pts(3), pts(0.1))).toBe(false);
    // 0.3 ± 0.25: holds CLOSE_GIGS
    expect(confirmSettled(pts(0.3), pts(0.1))).toBe(false);
    // a gap with no spread (fixed terms) gets FIXED_GAP_SE_GIGS, as withinNoise does: 0.05 ± 0.625 holds the close-call line
    expect(confirmSettled(pts(0.05), 0)).toBe(false);
    expect(confirmSettled(pts(0.05), pts(0.024))).toBe(false);
  });
  it('matches the measured rule (vana.py `design`) on a grid', () => {
    const vana = (g: number, s: number) => {
      const sEff = s < 0.025 ? 0.25 : s;
      const lo = g - 2.5 * sEff;
      const hi = g + 2.5 * sEff;
      let stable = [0.15, 1, 3].every((e) => !(lo < e && e <= hi)) && (lo > 0 || hi < 0.15);
      if (hi < 0.375) stable = true;
      return stable;
    };
    expect([CLOSE_GIGS, MISTAKE_GIGS, BLUNDER_GIGS, CHECK_GIGS]).toEqual([0.15, 1, 3, 0.375]);
    for (let g = 0; g <= 4; g += 0.05) for (let s = 0; s <= 1; s += 0.01) expect(confirmSettled(pts(g), pts(s)), `${g} ${s}`).toBe(vana(Math.max(0, g), s));
  });
});

describe('toEndSettled: the check to the end stops once the verdict of all its worlds is settled', () => {
  const ones = (k: number, v: number) => Array.from({ length: k }, () => v);
  it('a clear gap is kept at the first look; even games go on; at the last look it is the verdict of the games played', () => {
    expect(toEndSettled(ones(8, 1), ones(8, 0), 32, 7)).toBe('kept');
    const half = [1, 0, 1, 0, 1, 0, 1, 0];
    expect(toEndSettled(half, half, 32, 7)).toBeNull();
    expect(toEndSettled(ones(32, 1), ones(32, 1), 32, 7)).toBe('decided');
    expect(toEndSettled([...ones(20, 1), ...ones(12, 0)], [...ones(10, 1), ...ones(22, 0)], 32, 7)).toBe('kept');
    // ties are cells of their own
    expect(toEndSettled([0.5, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1], [0.5, ...ones(15, 0)], 32, 3)).toBe('kept');
  });
  it('the same games and seed always give the same answer', () => {
    const b = [1, 1, 0, 1, 1, 0, 1, 1, 1, 0, 1, 1, 0, 1, 1, 1];
    const m = [0, 1, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0, 0, 1, 0];
    const first = toEndSettled(b, m, 32, 12345);
    for (let k = 0; k < 5; k++) expect(toEndSettled([...b], [...m], 32, 12345)).toBe(first);
  });
  it('on made-up checks, gives the 32-world verdict nearly always, on fewer worlds (as measured: 98.8% on 20.4 worlds)', () => {
    // a seeded stream of made-up checks: each move pair's chances of winning drawn at random, 32 worlds played
    let x = 99;
    const rnd = () => ((x = (x * 1664525 + 1013904223) >>> 0) / 4294967296);
    let same = 0;
    let worlds = 0;
    const N = 400;
    for (let k = 0; k < N; k++) {
      const pb = rnd();
      const pm = Math.max(0, Math.min(1, pb - 0.3 * rnd() + 0.1));
      const b: number[] = Array.from({ length: 32 }, () => (rnd() < pb ? 1 : 0));
      const m: number[] = Array.from({ length: 32 }, () => (rnd() < pm ? 1 : 0));
      const full = toEndVerdict({ worlds: 32, best: b.reduce((a, y) => a + y, 0), made: m.reduce((a, y) => a + y, 0), se: 0 });
      let v: ToEndVerdict | null = null;
      let n = 32;
      for (const look of [8, 16, 24]) {
        v = toEndSettled(b.slice(0, look), m.slice(0, look), 32, k + 1);
        if (v) {
          n = look;
          break;
        }
      }
      v ??= full;
      if (v === full) same++;
      worlds += n;
    }
    // these made-up pairs sit near the lines more often than real ones: on the 258 recorded checks of the review
    // (2026-12-03) this function gave the full verdict 99.0% of the time on 20.3 worlds, as the verifier's 98.8% on 20.4
    expect(same / N).toBeGreaterThan(0.94);
    expect(worlds / N).toBeLessThan(28);
  });
});

// ---------------------------------------------------------------------------------------------------- in the reviewer

function anyDeck(name: string, colors: string[]): DeckList {
  const legends = CARDS.filter((c) => c.type === 'Legend' && colors.includes(c.color)).slice(0, 3).map((c) => c.id);
  const pool = CARDS.filter((c) => c.type !== 'Legend' && colors.includes(c.color) && c.ram <= 2);
  const main: string[] = [];
  for (const c of pool) for (let i = 0; i < 3 && main.length < 40; i++) main.push(c.id);
  return { name, legends, main, sideboard: [] };
}
class Recorder implements Agent {
  name = 'rec';
  choices: number[][] = [];
  constructor(private inner: Agent) {}
  async decide(g: Game, d: Decision) {
    const r = await this.inner.decide(g, d);
    this.choices.push([...r]);
    return r;
  }
}

describe('the reviewer looks and stops as told, and a stop never moves another move’s worlds', () => {
  const decks: [DeckList, DeckList] = [anyDeck('A', ['Red', 'Yellow']), anyDeck('B', ['Blue', 'Green'])];
  let choices: number[][] = [];
  const spec = () => {
    const me = { name: 'you', decide: async (_g: Game, _d: Decision) => choices[at++]! } as Agent;
    let at = 0;
    return { decks, seed: 51, first: 0 as const, agents: [me, makeTierBot('medium', 9, 'Bot')] as [Agent, Agent] };
  };
  const run = (o: Partial<ReviewOptions>): Promise<GameReview> => reviewGame(spec(), { rollouts: 2, seats: [0, 1], ...o });
  const figures = (r: GameReview) => r.decisions.map((d) => ({ at: d.at, p: d.player, regret: d.regret, raw: d.raw, se: d.se, gameLosing: d.gameLosing, confirmed: d.confirmed, first: d.first }));

  it('the confirmation: looks that never settle give one confirmation on all the worlds; settled at once, the first look, and every other figure unchanged', async () => {
    const me = new Recorder(makeTierBot('easy', 5));
    await Game.create(decks, [me, makeTierBot('medium', 9, 'Bot')], { seed: 51, first: 0, log: false }).run();
    choices = me.choices;
    const flag = () => true;
    const whole = await run({ confirm: { worlds: 4, flag } });
    const seen: [number, number][] = [];
    const never = await run({ confirm: { worlds: 4, flag, looks: [2], settled: (raw, se) => (seen.push([raw, se]), false) } });
    expect(figures(never)).toEqual(figures(whole));
    const confirmed = whole.decisions.filter((d) => d.confirmed);
    expect(confirmed.length).toBeGreaterThan(3);
    expect(confirmed.every((d) => d.confirmed === 4)).toBe(true);
    // asked once a confirmed decision, at the look before the last, with figures as the reviewer keeps them (0.01 points)
    expect(seen.length).toBe(confirmed.length);
    for (const [raw, se] of seen) expect([Math.round(raw * 100) / 100, Math.round(se * 100) / 100]).toEqual([raw, se]);
    const asked: [number, number][] = [];
    const once = await run({ confirm: { worlds: 4, flag, looks: [2], settled: (raw, se) => (asked.push([raw, se]), true) } });
    expect(once.decisions.filter((d) => d.confirmed).map((d) => d.confirmed)).toEqual(confirmed.map(() => 2));
    // the screens are the same (the worlds drawn for a confirmation do not depend on where it stops)
    expect(once.decisions.map((d) => d.first ?? { regret: d.regret, raw: d.raw, se: d.se, gameLosing: d.gameLosing })).toEqual(whole.decisions.map((d) => d.first ?? { regret: d.regret, raw: d.raw, se: d.se, gameLosing: d.gameLosing }));
    // a stopped confirmation keeps the figures it stopped on (asked in the order played; the review lists by turn)
    const sorted = (xs: (number | undefined)[][]) => xs.map((x) => JSON.stringify(x)).sort();
    expect(sorted(once.decisions.filter((d) => d.confirmed).map((d) => [d.raw, d.se]))).toEqual(sorted(asked));
    // and again: the same review
    const again = await run({ confirm: { worlds: 4, flag, looks: [2], settled: () => true } });
    expect(figures(again)).toEqual(figures(once));
  }, 120_000);

  it('the check to the end: stopped when settled, with its verdict kept; never settled, the same as one check on all the worlds', async () => {
    const me = new Recorder(makeTierBot('easy', 5));
    await Game.create(decks, [me, makeTierBot('medium', 9, 'Bot')], { seed: 51, first: 0, log: false }).run();
    choices = me.choices;
    // two decisions of each seat (the first ones the oracle found a better move for), to keep the test short
    const base = await run({});
    const keys = new Set([0, 1].flatMap((p) => base.decisions.filter((d) => d.player === p && !d.top && !d.decided && d.regret > 0).slice(0, 2)).map((d) => `${d.player}:${d.at}`));
    expect(keys.size).toBeGreaterThan(1);
    const flag = (d: DecisionReview) => keys.has(`${d.player}:${d.at}`);
    const whole = await run({ toEnd: { worlds: 4, flag } });
    const calls: { b: number[]; m: number[]; worlds: number; seed: number }[] = [];
    const never = await run({ toEnd: { worlds: 4, flag, looks: [2], settle: (b, m, worlds, seed) => (calls.push({ b: [...b], m: [...m], worlds, seed }), null) } });
    const ends = (r: GameReview) => r.decisions.filter((d) => d.toEnd).map((d) => [d.player, d.at, d.toEnd]);
    expect(ends(never)).toEqual(ends(whole));
    expect(ends(whole).length).toBe(keys.size);
    expect(calls.every((c) => c.b.length === 2 && c.m.length === 2 && c.worlds === 4)).toBe(true);
    const settled = await run({ toEnd: { worlds: 4, flag, looks: [2], settle: () => 'nocost' } });
    for (const d of settled.decisions.filter((x) => x.toEnd)) expect(d.toEnd).toMatchObject({ worlds: 2, settled: 'nocost' });
    // the seeds the settling got are the same in another run (from the decision's own worlds)
    const calls2: number[] = [];
    await run({ toEnd: { worlds: 4, flag, looks: [2], settle: (_b, _m, _w, seed) => (calls2.push(seed), null) } });
    expect(calls2).toEqual(calls.map((c) => c.seed));
  }, 180_000);
});

describe('the record keeps what each stop used, and re-rating stays exact', () => {
  /** A fully measured oracle decision, in points. */
  const decision = (o: Partial<DecisionReview>): DecisionReview => ({ i: 0, seq: 0, at: 0, turn: 3, player: 0, category: 'unit', options: 4, chosen: 'A', best: 'B', regret: 0, raw: 0, se: 0, top: false, others: [], gameLosing: false, ...o });
  const review = (decisions: DecisionReview[]): GameReview => ({ version: 1, seed: 3, first: 0, winner: 1, reason: 'r', turns: 9, names: ['A', 'B'], rollouts: GAME_REVIEW_ROLLOUTS, seats: [], timeline: [], decisions, ms: 5, forced: [0, 0] });
  // screening a clear Mistake (60 ± 3 points); confirmed on `worlds` worlds at 50 points with SE `se`, and the seat's
  // one costly move checked with Hard alike
  const confirmed = (worlds: number, se: number, toEnd: DecisionReview['toEnd']) =>
    decision({ regret: 50, raw: 50, se, others: [[60, 3]], confirmed: worlds, first: { regret: 60, raw: 60, se: 3, gameLosing: false }, hard: { worlds: 16, regret: 50, raw: 50, se, gameLosing: false }, toEnd });

  it('the confirmation’s worlds and an early verdict are kept, read back and re-rated alike', () => {
    const early = { worlds: 8, best: 7, made: 1, se: 18.3, settled: 'kept' as const };
    const rec = buildReviewRecord(review([confirmed(8, 2, early)]), [], { id: 'x', made: 'm' });
    expect(rec.looks).toEqual([8, 16, 24, 32]);
    expect(measuredAsNow(rec)).toBe(true);
    expect(measuredAsNow({ ...rec, looks: [16, 32] })).toBe(false);
    const m = rec.moves[0]!;
    expect(m.r).toBe('mistake');
    expect(m.ms!.c).toEqual([50, 200, 8]);
    expect(m.ms!.e).toEqual([14, 2, 8, 1830, 0]);
    expect(moveToEnd(m)).toEqual({ worlds: 8, best: 7, made: 1, gap: 75, se: 18.3, decided: false, early: true });
    expect(explain(m)).toContain('Played on to the end of the game 8 times each (stopped once the verdict was clear)');
    expect(asReviewRecord(JSON.parse(JSON.stringify(rec)))).toEqual(rec);
    expect(rerateRecord(rec)).toEqual({ ok: true, rec });
    expect(rerateRecord({ ...rec, rules: 5 })).toMatchObject({ ok: true, rec: { moves: [{ r: 'mistake' }] } });
    // an early 'nocost' verdict is kept whatever the games played show
    const rec2 = buildReviewRecord(review([confirmed(8, 2, { ...early, settled: 'nocost' })]), [], { id: 'x', made: 'm' });
    expect(rec2.moves[0]!.r).toBe('nocost');
    expect(rerateRecord({ ...rec2, rules: 5 })).toMatchObject({ ok: true, rec: { moves: [{ r: 'nocost' }] } });
    // an unreadable verdict code drops the measurements (never trusted)
    expect(asReviewRecord({ ...rec, moves: [{ ...m, ms: { ...m.ms, e: [14, 2, 8, 1830, 7] } }] })!.moves[0]!.ms).toBeUndefined();
  });

  it('a confirmation that stopped at a look the current rules would not call settled is not re-rated: run again', () => {
    const full = { worlds: 32, best: 20, made: 10, se: 10 };
    // 1.25 ± 0.75 Gigs holds the Mistake line: not settled, so a stop at 8 is one other rules made
    expect(confirmSettled(50, 12)).toBe(false);
    const stopped = buildReviewRecord(review([confirmed(8, 12, full)]), [], { id: 'x', made: 'm' });
    expect(rerateRecord({ ...stopped, rules: 5 })).toMatchObject({ ok: false, why: 'unconfirmed', moves: [0] });
    // played to the most worlds, it is rated from them
    const allWorlds = buildReviewRecord(review([confirmed(32, 12, full)]), [], { id: 'x', made: 'm' });
    expect(rerateRecord({ ...allWorlds, rules: 5 }).ok).toBe(true);
    // a record of an older measurement (no worlds kept with the confirmation) reads as before
    const older = { ...allWorlds, moves: allWorlds.moves.map((x) => ({ ...x, ms: { ...x.ms!, c: x.ms!.c!.slice(0, 2) } })) };
    expect(asReviewRecord(JSON.parse(JSON.stringify(older)))).toEqual(older);
    expect(rerateRecord({ ...older, rules: 5 }).ok).toBe(true);
  });
});
