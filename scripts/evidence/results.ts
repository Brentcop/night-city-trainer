// The build's context, and the result findings: strength, matchups, seat, length and endings.
// Part of the findings builder (scripts/evidence-build.ts, docs/EVIDENCE.md), split from that one file by kind of
// finding on 2026-12-07; the code is as it was there.
import type { DeckList } from '../../src/engine/types';
import { type RatingsInput, endReasons, firstPlayerSplit } from '../../src/lib/eventFacts';
import { predictPair, type RatingFit } from '../../src/lib/ratingModel';
import { h2hFileLookup, pairSpreadVar } from '../../src/lib/h2hModel';
import { gapOf, winRateOf } from '../../src/lib/cardFacts';
import { wilson } from '../../src/analysis/decisions';
import { Z95, type FlagCode, type Source } from '../../src/lib/findings';
import { sigmoid } from '../../src/lib/sigmoid';
import { type Draft, EVENTS_FIELD, PAIRING_FIELD, clamp01, finite, logit } from './common';
import { type DeckGame, type EventPool, asMatches, lengthCuts } from './games';
import type { EvidenceDeck, EvidenceInputs } from './inputs';
import { type MatchupCheck, type PairSpread, logitInterval, matchupVariance, predictionVariance } from './matchupInterval';
/** A local binding, so a hot loop calls it directly (through the import it was 30% slower under the test runner). */
const σ = sigmoid;

// ---------------------------------------------------------------- the build

export interface Ctx {
  inputs: EvidenceInputs;
  current: number;
  pool: EventPool;
  ratingRow: Map<string, { i: number; row: RatingsInput['decks'][number] }>;
  /** every list of every library deck known (current and history), by fingerprint */
  lists: Map<string, Pick<DeckList, 'legends' | 'main'>>;
  lengthCut: ReturnType<typeof lengthCuts>;
  check: MatchupCheck;
  spread: PairSpread;
  fit: RatingFit | null;
  fitOk: boolean;
}

const eventsSource = (ctx: Ctx, path: string): Source => ({
  file: ctx.inputs.paths.events,
  path: `event-${ctx.pool.events[0]?.id ?? 1}.json … event-${ctx.pool.events[ctx.pool.events.length - 1]?.id ?? 1}.json${ctx.pool.runs.length ? ` and ${ctx.inputs.paths.series ?? 'data/series'}/${ctx.pool.runs[0]!.id}.json … ${ctx.pool.runs[ctx.pool.runs.length - 1]!.id}.json` : ''}: ${path}`,
});

export function deckStrength(ctx: Ctx, d: EvidenceDeck, listId: string, flags: FlagCode[]): Draft | null {
  const r = ctx.inputs.ratings;
  const hit = ctx.ratingRow.get(d.deck.name);
  if (!r || !hit) return null;
  const { i, row } = hit;
  const L = logit(clamp01(row.wrField));
  const widen = (b: number) => σ(L + (logit(clamp01(b)) - L) * (Z95 / 1.645));
  const p = ctx.inputs.paths.ratings;
  return {
    test: 'bh',
    kind: 'deck-strength',
    subject: { listId, deck: d.deck.name, file: d.file },
    estimate: row.wrField,
    lower: row.wrFieldLo,
    upper: row.wrFieldHi,
    level: 0.9,
    p95: [widen(row.wrFieldLo), widen(row.wrFieldHi)],
    baseline: 0.5,
    games: row.games,
    n: row.games,
    method: 'rating-model',
    simVersion: r.manifest?.simVersion ?? 0,
    bot: r.manifest?.bot?.level ?? '?',
    field: EVENTS_FIELD,
    sources: [
      { file: p, path: `decks[${i}].wrField` },
      { file: p, path: `decks[${i}].wrFieldLo` },
      { file: p, path: `decks[${i}].wrFieldHi` },
      { file: p, path: `decks[${i}].games` },
    ],
    family: { key: 'all:deck-strength', size: 0, correction: 'bh' },
    flags,
  };
}

export function matchups(ctx: Ctx, d: EvidenceDeck, listId: string, idOf: ReadonlyMap<string, string>, flags: FlagCode[]): Draft[] {
  const h = ctx.inputs.h2h;
  if (!h?.model) return [];
  const lookup = h2hFileLookup(h);
  const idx = new Map(h.decks.map((x, k) => [x, k]));
  const fitIdx = new Map((ctx.fit?.names ?? []).map((x, k) => [x, k]));
  const pairIndex = new Map<string, number>();
  h.pairs.forEach(([i, j], q) => {
    pairIndex.set(`${i}|${j}`, q);
    pairIndex.set(`${j}|${i}`, q);
  });
  const m = h.model.priorGames;
  const out: Draft[] = [];
  const a = d.deck.name;
  const ia = idx.get(a);
  if (ia === undefined) return [];
  for (const b of h.decks) {
    if (b === a) continue;
    const oppList = idOf.get(b);
    if (!oppList) continue;
    const ib = idx.get(b)!;
    const rec = lookup(a, b);
    if (rec.p === undefined) continue;
    const pred = predictPair({ r: h.model.ratings, h: h.model.firstPlayer }, ia, ib);
    const fa = fitIdx.get(a);
    const fb = fitIdx.get(b);
    const haveVar = ctx.fitOk && ctx.fit !== null && fa !== undefined && fb !== undefined;
    const varPred = haveVar ? predictionVariance(ctx.fit!, fa!, fb!) : 0;
    // the pair spread the stored estimate assumes (one estimate: h2hModel.ts fitShrinkage), at this pairing's rate
    const tau2 = pairSpreadVar(rec.p, m);
    const [lo, hi] = logitInterval(rec.p, matchupVariance(rec.p, rec.g, m, varPred, tau2));
    const q = pairIndex.get(`${ia}|${ib}`);
    const p = ctx.inputs.paths.h2h;
    const ra = ctx.ratingRow.get(a)?.row.games ?? 0;
    const rb = ctx.ratingRow.get(b)?.row.games ?? 0;
    const f: FlagCode[] = [...flags];
    if (rec.g === 0) f.push('prediction-only');
    else if (rec.g < 6) f.push('few-direct-games');
    if (!haveVar) f.push('model-uncertainty-missing');
    if (!ctx.spread.measured) f.push('spread-default');
    out.push({
      test: 'bh',
      kind: 'matchup',
      subject: { listId, deck: a, file: d.file, opponent: { listId: oppList, deck: b } },
      estimate: rec.p,
      lower: lo,
      upper: hi,
      level: 0.95,
      baseline: 0.5,
      games: rec.g,
      n: Math.min(ra, rb),
      method: 'shrunk',
      simVersion: h.manifest?.simVersion ?? 0,
      bot: h.manifest?.bot?.level ?? '?',
      field: PAIRING_FIELD,
      // the shrunk figure and its record (pairs[q]) for a pairing that met; the ratings' prediction for one that never did
      sources: [{ file: p, path: q !== undefined ? `shrunk[${q}]` : `model.ratings[${ib}]` }],
      family: { key: `${listId}:matchups`, size: 0, correction: 'bh' },
      flags: f,
      detail: { raw: { wins: rec.w, games: rec.g }, prediction: pred, priorGames: m, pairSd: Math.sqrt(tau2) },
    });
  }
  return out;
}

/**
 * A deck's direct matchups from the per-deck analysis' pairing table (the meta decks): the recorded win rate (ties half)
 * over the pairing's games with a Wilson 95% interval. Same subject and field as the head-to-head finding of the pairing,
 * so the two share a question.
 */
export function directMatchups(ctx: Ctx, d: EvidenceDeck, listId: string, idOf: ReadonlyMap<string, string>): Draft[] {
  const an = ctx.inputs.analysis;
  const di = an ? an.decks.findIndex((x) => x.id === listId) : -1;
  const deck = an?.decks[di];
  if (!an || !deck) return [];
  const p = ctx.inputs.paths.analysis;
  return (deck.matchups ?? []).flatMap((m, j): Draft[] => {
    const opp = idOf.get(m.opp);
    if (!opp || !(m.games > 0) || !finite(m.wr)) return [];
    const wins = m.wr * m.games;
    const w = wilson(wins, m.games);
    return [
      {
        test: 'bh',
        kind: 'matchup',
        subject: { listId, deck: d.deck.name, file: d.file, opponent: { listId: opp, deck: m.opp } },
        estimate: m.wr,
        lower: w.low,
        upper: w.high,
        level: 0.95,
        baseline: 0.5,
        games: m.games,
        n: m.games,
        method: 'direct-games',
        simVersion: an.manifest?.simVersion ?? 0,
        bot: an.manifest?.bot?.level ?? '?',
        field: PAIRING_FIELD,
        sources: [{ file: p, path: `decks[${di}].matchups[${j}].wr` }],
        family: { key: `${listId}:direct-matchups`, size: 0, correction: 'bh' },
        flags: [],
        detail: { raw: { wins, games: m.games } },
      },
    ];
  });
}

/** P(the deck scores | its seat) from the ratings, through predictPair with the seat's edge folded into the rating. */
const seatProb = (rd: number, ro: number, h: number, first: boolean) => predictPair({ r: [rd + (first ? h : -h), ro], h: 0 }, 0, 1);

export function seat(ctx: Ctx, d: EvidenceDeck, listId: string, flags: FlagCode[]): Draft | null {
  const r = ctx.inputs.ratings;
  const me = ctx.ratingRow.get(d.deck.name);
  const games = ctx.pool.byDeck.get(d.deck.name) ?? [];
  if (!r || !me || typeof r.firstPlayerEdge !== 'number' || !games.length) return null;
  const h = logit(0.5 + r.firstPlayerEdge);
  const res = { first: [] as number[], second: [] as number[] };
  for (const g of games) {
    const o = ctx.ratingRow.get(g.opp);
    if (!o) continue;
    (g.first ? res.first : res.second).push(g.s - seatProb(me.row.rating, o.row.rating, h, g.first));
  }
  const stat = (xs: number[]) => {
    const n = xs.length;
    const m = n ? xs.reduce((a, x) => a + x, 0) / n : 0;
    const v = n > 1 ? xs.reduce((a, x) => a + (x - m) ** 2, 0) / (n - 1) : 0;
    return { n, m, v };
  };
  const f = stat(res.first);
  const s = stat(res.second);
  if (f.n < 2 || s.n < 2) return null;
  const se = Math.sqrt(f.v / f.n + s.v / s.n);
  const est = f.m - s.m;
  const mine = asMatches(games, d.deck.name);
  const firstSplit = firstPlayerSplit(mine.filter((m) => m.games[0]!.first === 0));
  const opp = firstPlayerSplit(mine.filter((m) => m.games[0]!.first === 1));
  return {
    test: 'bh',
    kind: 'seat',
    subject: { listId, deck: d.deck.name, file: d.file },
    estimate: est,
    lower: est - Z95 * se,
    upper: est + Z95 * se,
    level: 0.95,
    baseline: 0,
    games: f.n + s.n,
    n: Math.min(f.n, s.n),
    method: 'model-residual',
    simVersion: ctx.pool.simVersion,
    bot: ctx.pool.bot,
    field: EVENTS_FIELD,
    sources: [eventsSource(ctx, 'rounds[].matches[].games[].first, winner'), { file: ctx.inputs.paths.ratings, path: `decks[${me.i}].rating` }, { file: ctx.inputs.paths.ratings, path: 'firstPlayerEdge' }],
    family: { key: 'all:seat', size: 0, correction: 'bh' },
    flags,
    detail: {
      first: firstSplit,
      // the opponent went first in these: the deck's wins are the decided games the first player lost
      second: { won: opp.decided - opp.won, decided: opp.decided, ties: opp.ties },
      residual: { first: f.m, second: s.m, firstGames: f.n, secondGames: s.n },
    },
  };
}

export function length(ctx: Ctx, d: EvidenceDeck, listId: string, flags: FlagCode[]): Draft | null {
  const games = ctx.pool.byDeck.get(d.deck.name) ?? [];
  const { shortMax, longMin } = ctx.lengthCut;
  const groups = {
    short: games.filter((g) => g.turns <= shortMax),
    middle: games.filter((g) => g.turns > shortMax && g.turns < longMin),
    long: games.filter((g) => g.turns >= longMin),
  };
  const rate = (gs: DeckGame[]) => winRateOf(gs.reduce((a, g) => a + g.s, 0), gs.length, 1);
  const rs = { short: rate(groups.short), middle: rate(groups.middle), long: rate(groups.long) };
  const gap = gapOf(rs.short, rs.long);
  if (!gap) return null;
  const thirds = (['short', 'middle', 'long'] as const).flatMap((label) => {
    const r = rs[label];
    if (r.rate === null || r.low95 === null || r.high95 === null) return [];
    return [{ label, maxTurns: label === 'short' ? shortMax : label === 'middle' ? longMin - 1 : null, minTurns: label === 'long' ? longMin : label === 'middle' ? shortMax + 1 : null, games: r.games, rate: r.rate, lower: r.low95, upper: r.high95 }];
  });
  return {
    test: 'bh',
    kind: 'length',
    subject: { listId, deck: d.deck.name, file: d.file },
    estimate: gap.gap,
    lower: gap.low95,
    upper: gap.high95,
    level: 0.95,
    baseline: 0,
    games: games.length,
    n: Math.min(groups.short.length, groups.long.length),
    method: 'result-split',
    simVersion: ctx.pool.simVersion,
    bot: ctx.pool.bot,
    field: EVENTS_FIELD,
    sources: [eventsSource(ctx, 'rounds[].matches[].games[].turns, winner')],
    family: { key: 'all:length', size: 0, correction: 'bh' },
    flags,
    detail: { thirds },
  };
}

export function endings(ctx: Ctx, d: EvidenceDeck, listId: string, flags: FlagCode[]): Draft[] {
  const games = ctx.pool.byDeck.get(d.deck.name) ?? [];
  const wins = asMatches(
    games.filter((g) => g.winner === 0),
    d.deck.name,
  );
  // the field: every decided pooled game, by how it ended (endReasons over one-game matches)
  const decided = ctx.pool.all.filter((g) => g.winner !== 'tie');
  const field = endReasons(decided.map((g, i) => ({ a: 'x', b: 'y', winner: '', score: [0, 0], games: [{ seed: i, first: 0, winner: g.winner, turns: g.turns, reason: g.reason }] })));
  const mine = new Map(endReasons(wins).map((r) => [r.reason, r.games]));
  const W = wins.length;
  if (!W) return [];
  return field.map(({ reason, games: fn }): Draft => {
    const n = mine.get(reason) ?? 0;
    const w = wilson(n, W);
    return {
      test: 'bh',
      kind: 'ending',
      subject: { listId, deck: d.deck.name, file: d.file, ending: reason },
      estimate: n / W,
      lower: w.low,
      upper: w.high,
      level: 0.95,
      baseline: fn / decided.length,
      games: W,
      n: W,
      method: 'result-split',
      simVersion: ctx.pool.simVersion,
      bot: ctx.pool.bot,
      field: EVENTS_FIELD,
      sources: [eventsSource(ctx, 'rounds[].matches[].games[].reason, winner')],
      family: { key: `${listId}:endings`, size: 0, correction: 'bh' },
      flags,
      detail: { share: { n, of: W, field: fn / decided.length, fieldN: fn, fieldOf: decided.length } },
    };
  });
}
