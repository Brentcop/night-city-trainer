// The recorded games a deck played, pooled as the ratings pool them, and the length thirds.
// Part of the findings builder (scripts/evidence-build.ts, docs/EVIDENCE.md), split from that one file by kind of
// finding on 2026-12-07; the code is as it was there.
import { listFingerprint } from '../../src/engine/deck';
import type { MatchRec } from '../../src/lib/tournament';
import { ratedGamesOf, type ListGate } from '../../src/lib/ratingGames';
import type { RatedGame } from '../../src/lib/ratingModel';
import { selectEvents } from '../event-pool';
import { forEachGameOf, isRun, type RecordedEvent } from '../lib-node';

// ---------------------------------------------------------------- the recorded games

export interface DeckGame {
  opp: string;
  first: boolean;
  /** the deck's score: 1, ½, 0 */
  s: number;
  turns: number;
  reason: string;
  winner: 0 | 1 | 'tie';
}

export interface EventPool {
  /** the pooled events (not the rating runs) */
  events: RecordedEvent[];
  /** the pooled rating runs */
  runs: RecordedEvent[];
  simVersion: number;
  bot: string;
  games: RatedGame[];
  /** per deck name: its games from its own side */
  byDeck: Map<string, DeckGame[]>;
  /** every game's turns and how it ended */
  all: { turns: number; reason: string; winner: 0 | 1 | 'tie' }[];
  /** per deck name: the list fingerprints it played under */
  lists: Map<string, Set<string>>;
}

export function eventPool(events: RecordedEvent[], runs: readonly RecordedEvent[], gate: ListGate): EventPool {
  const sel = selectEvents([...events, ...runs]);
  const kept = sel.kept;
  const byDeck = new Map<string, DeckGame[]>();
  const all: EventPool['all'] = [];
  const push = (d: string, g: DeckGame) => {
    const xs = byDeck.get(d) ?? [];
    xs.push(g);
    byDeck.set(d, xs);
  };
  // the pooled-records iteration (forEachGameOf, as scripts/build-h2h.ts): copies play as their deck, mirrors skipped,
  // and a game counts only on the library's current lists (the gate, as ratings.ts and build-h2h.ts pool them)
  forEachGameOf(kept, ({ game: g, decks: [a, b] }) => {
    if (a === b) return;
    const reason = g.reason ?? '';
    all.push({ turns: g.turns, reason, winner: g.winner });
    const sa = g.winner === 'tie' ? 0.5 : g.winner === 0 ? 1 : 0;
    push(a, { opp: b, first: g.first === 0, s: sa, turns: g.turns, reason, winner: g.winner === 'tie' ? 'tie' : g.winner === 0 ? 0 : 1 });
    push(b, { opp: a, first: g.first === 1, s: 1 - sa, turns: g.turns, reason, winner: g.winner === 'tie' ? 'tie' : g.winner === 1 ? 0 : 1 });
  }, gate);
  const games = ratedGamesOf(kept, gate);
  if (games.length !== all.length) throw new Error(`the rated games (${games.length}) and the pooled games (${all.length}) disagree`);
  // the lists each deck name was recorded with, games counted or not (a list that differs from the current one is a gap)
  const lists = new Map<string, Set<string>>();
  for (const e of kept)
    for (const [name, d] of Object.entries(e.decks)) {
      const s = lists.get(name) ?? new Set<string>();
      s.add(listFingerprint(d));
      lists.set(name, s);
    }
  const newest = kept[kept.length - 1];
  return { events: kept.filter((e) => !isRun(e)), runs: kept.filter(isRun), simVersion: typeof sel.simVersion === 'number' ? sel.simVersion : (newest?.simVersion as number | undefined) ?? 0, bot: sel.bot === 'all' ? 'all' : sel.bot, games, byDeck, all, lists };
}

/** A deck's games as one-game matches with the deck as seat A, for eventFacts' tallies. */
export const asMatches = (gs: readonly DeckGame[], deck: string): MatchRec[] => gs.map((g, i) => ({ a: deck, b: g.opp, winner: '', score: [0, 0], games: [{ seed: i, first: g.first ? 0 : 1, winner: g.winner, turns: g.turns, reason: g.reason }] }));

// ---------------------------------------------------------------- length thirds

/**
 * The cut points of game length "thirds": turn counts are whole numbers and bunch up, so the short group is turns ≤ a and
 * the long group turns ≥ b (a < b), with (a, b) the pair whose three groups come closest to a third each (least squares
 * of the shares; ties to the smaller cut points).
 */
export function lengthCuts(turns: readonly number[]): { shortMax: number; longMin: number; shares: [number, number, number] } {
  const n = turns.length;
  const values = [...new Set(turns)].sort((x, y) => x - y);
  let best = { shortMax: values[0] ?? 0, longMin: values[values.length - 1] ?? 0, shares: [0, 0, 0] as [number, number, number], err: Infinity };
  for (let i = 0; i < values.length; i++)
    for (let j = i + 1; j < values.length; j++) {
      const a = values[i]!;
      const b = values[j]!;
      const s = turns.filter((t) => t <= a).length / n;
      const l = turns.filter((t) => t >= b).length / n;
      const m = 1 - s - l;
      const err = (s - 1 / 3) ** 2 + (m - 1 / 3) ** 2 + (l - 1 / 3) ** 2;
      if (err < best.err - 1e-12) best = { shortMax: a, longMin: b, shares: [s, m, l], err };
    }
  return { shortMax: best.shortMax, longMin: best.longMin, shares: best.shares };
}
