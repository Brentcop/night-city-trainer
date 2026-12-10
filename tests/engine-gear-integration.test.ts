// Round 2 integration (REVIEW_2026-12-09), opt-in: the engine credit scaled by the turns left (engineFade), counted only on
// hosts spent each turn (engineLive), and the sell comparison's credit for an engine still in hand (sellLeafEngine), with
// the merged round-2 arms (engineGear, payEngine, freeCallFirst, sellHorizon). Off in every tier; on, a game still
// replays identically from its seed.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { Game } from '../src/engine/engine';
import { parseDeck } from '../src/engine/deck';
import { HeuristicAgent } from '../src/ai/heuristic';
import { DEFAULT_WEIGHTS } from '../src/ai/eval';
import { TIER_SETTINGS } from '../src/ai/tiers';
import { fromSpec, HARD_SPEC } from '../scripts/agent-spec';
import { stateHash } from '../src/lib/stateHash';

const deck = (f: string) => parseDeck(readFileSync(`data/decks/${f}`, 'utf8'), f).deck;
const A = deck('meta-rrg-dexter-midrange.txt');
const B = deck('import-showdown-2026-11-29-dexter-jackie-padre-rgg.txt');

async function play(extra: Record<string, number | boolean>, seed: number) {
  const mk = (s: number) => new HeuristicAgent({ ...TIER_SETTINGS.hard, ...extra, seed: s, profiles: null });
  const g = Game.create([{ ...A, sideboard: [] }, { ...B, sideboard: [] }], [mk(seed), mk(seed + 7777)], { seed, first: 0, log: false });
  await g.run();
  return stateHash(g.s);
}

describe('the round-2 integration options', () => {
  it('are off in every tier, in Hard’s spec and in the default weights', () => {
    for (const t of Object.values(TIER_SETTINGS)) for (const k of ['engineFade', 'engineLive', 'sellLeafEngine', 'sellHorizonGate'] as const) expect((t as Record<string, unknown>)[k] ?? 0).toBeFalsy();
    const o = fromSpec(HARD_SPEC, 1).opts;
    expect([o.engineFade, o.engineLive, o.sellLeafEngine, o.sellHorizonGate]).toEqual([false, false, 0, false]);
    expect([DEFAULT_WEIGHTS.engineGearFade, DEFAULT_WEIGHTS.engineGearLive]).toEqual([0, 0]);
    const on = fromSpec({ ...HARD_SPEC, engineGear: 25, engineFade: true, engineLive: true, sellLeafEngine: 5 }, 1).opts;
    expect(on).toMatchObject({ engineFade: true, engineLive: true, sellLeafEngine: 5 });
    expect(on.weights).toMatchObject({ engineGear: 25, engineGearFade: 1, engineGearLive: 1 });
  });

  it('replay a game identically from its seed when on', async () => {
    const arm = { sellHorizon: 1, holdTrick: 4, holdEngine: 4, engineGear: 25, payEngine: true, freeCallFirst: true, engineFade: true, engineLive: true, sellLeafEngine: 5, sellHorizonGate: true };
    expect(await play(arm, 4243)).toBe(await play(arm, 4243));
  }, 90_000);
});
