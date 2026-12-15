// REVIEW_2026-12-09 round 2 (the sell comparison ties), opt-in: the sell comparison's play-out through the seller's next
// turn (HeuristicOptions.sellHorizon), its hand value at the cut (sellLeaf, sellLeafSim) and skipping a sell whose Eddie
// has no use (sellIdle). Off (the default) in every tier; on, a game still replays identically from its seed.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { Game } from '../src/engine/engine';
import { parseDeck } from '../src/engine/deck';
import { HeuristicAgent } from '../src/ai/heuristic';
import { TIER_SETTINGS } from '../src/ai/tiers';
import { fromSpec, HARD_SPEC } from '../scripts/agent-spec';
import { stateHash } from '../src/lib/stateHash';

const deck = (f: string) => parseDeck(readFileSync(`data/decks/${f}`, 'utf8'), f).deck;
const A = deck('meta-rrg-dexter-midrange.txt');
const B = deck('import-showdown-2026-11-29-dexter-jackie-padre-rgg.txt');

async function play(extra: Record<string, number>, seed: number) {
  const mk = (s: number) => new HeuristicAgent({ ...TIER_SETTINGS.hard, ...extra, seed: s, profiles: null });
  const g = Game.create([{ ...A, sideboard: [] }, { ...B, sideboard: [] }], [mk(seed), mk(seed + 7777)], { seed, first: 0, log: false });
  await g.run();
  return stateHash(g.s);
}

describe('the sell comparison options', () => {
  it('are off in every tier and in Hard’s spec', () => {
    for (const t of Object.values(TIER_SETTINGS)) for (const k of ['sellHorizon', 'sellLeaf', 'sellLeafSim', 'sellIdle'] as const) expect((t as Record<string, unknown>)[k] ?? 0).toBe(0);
    const o = fromSpec(HARD_SPEC, 1).opts;
    expect([o.sellHorizon, o.sellLeaf, o.sellLeafSim, o.sellIdle]).toEqual([0, 0, 0, 0]);
    expect(fromSpec({ ...HARD_SPEC, sellHorizon: 1, sellLeaf: 5, sellLeafSim: 1, sellIdle: 2, sellIdleMin: 6 }, 1).opts).toMatchObject({ sellHorizon: 1, sellLeaf: 5, sellLeafSim: 1, sellIdle: 2, sellIdleMin: 6 });
  });

  it('replay a game identically from its seed when on', async () => {
    for (const extra of [{ sellHorizon: 1 }, { sellLeaf: 5, sellLeafSim: 1 }] as Record<string, number>[]) expect(await play(extra, 4242)).toBe(await play(extra, 4242));
    // four Hard games: 59 s of 60 in a full run on a busy machine once Hard played D6W3 (SIM_VERSION 16), so 180 s
  }, 180_000);
});
