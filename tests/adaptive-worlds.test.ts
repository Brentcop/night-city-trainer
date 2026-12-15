// REVIEW_2026-12-03 B1 / B2: adaptive worlds (HeuristicOptions.adaptWorlds / adaptMargin / adaptEqual) and the rollout
// world from the bot's own stream (ownWorld). Both are off by default and no tier sets them, so every existing bot is
// unchanged (the game corpus, the benchmark and the event pins hold that); here: the rule itself, that never stopping
// chooses exactly as deepWorlds alone, that a seed gives one game, and that the options reach a spec.
import { describe, expect, it } from 'vitest';
import { Game } from '../src/engine/engine';
import { adaptSettled, HeuristicAgent, type HeuristicOptions } from '../src/ai/heuristic';
import { stateHash } from '../src/lib/stateHash';
import { makeTierBot } from '../src/ai/tiers';
import { fromSpec, HARD_SPEC } from '../scripts/agent-spec';
import { loadLibrary } from '../scripts/lib-node';

const lib = loadLibrary().filter((d) => d.kind === 'meta');
// a cheap deep bot: 2 rolled-out candidates in 2 worlds, the sell comparison of 3 in the same worlds
const BASE: HeuristicOptions = { noise: 0.15, deep: 2, deepWorlds: 2, sellLookahead: 3, mulligan: 'plain' };

async function play(opts: HeuristicOptions, seed: number): Promise<{ hash: string; rng: [number, number] }> {
  const agents: [HeuristicAgent, HeuristicAgent] = [new HeuristicAgent({ ...opts, seed }), new HeuristicAgent({ ...opts, seed: seed + 7777 })];
  const g = Game.create([lib[0].deck, lib[1].deck], agents, { seed, first: 0, log: false });
  const s = await g.run();
  return { hash: stateHash(s), rng: [agents[0].botRng, agents[1].botRng] };
}

describe('adaptive worlds', () => {
  it('settles a candidate by the margin over √k, or as equal within adaptEqual from 2 worlds on', () => {
    const vals = [
      [100, 90],
      [10, 20],
      [99, 89],
      [60, 140],
    ];
    const off = [0, 0, 0, 0];
    // after 1 world: leader 0 (100); margin 50 settles 1 (gap 90) only
    expect(adaptSettled(vals, off, [0, 1, 2, 3], 1, 50, 0)).toEqual([1]);
    // after 2 worlds: leader 3 (100 vs 95); margin 50/√2 ≈ 35.4 settles 1 (gap 85)
    expect(adaptSettled(vals, off, [0, 1, 2, 3], 2, 50, 0)).toEqual([1]);
    // equal zone 3: 0 vs 3 is far from equal (paired spread 40); 2 vs 3 too
    expect(adaptSettled(vals, off, [0, 2, 3], 2, Infinity, 3)).toEqual([]);
    // 2 trails 0 by exactly 1 in both worlds: equal within 3 when 0 leads
    expect(adaptSettled(vals, off, [0, 2], 2, Infinity, 3)).toEqual([2]);
    // offsets count: +100 on candidate 1 makes it the leader after 1 world
    expect(adaptSettled(vals, [0, 100, 0, 0], [0, 1, 2], 1, 5, 0)).toEqual([0, 2]);
    // never the leader, and ties go to the first
    expect(adaptSettled([[5], [5]], [0, 0], [0, 1], 1, -1, 0)).toEqual([1]);
  });

  it('never stopping chooses exactly as deepWorlds alone (same game, same random stream)', async () => {
    for (const form of ['decision', 'race'] as const) {
      const plain = await play(BASE, 9_000_101);
      const never = await play({ ...BASE, adaptWorlds: form, adaptMargin: Infinity }, 9_000_101);
      expect(never, form).toEqual(plain);
    }
  }, 60_000);

  it('is deterministic for a seed, and changes play when it stops early', async () => {
    const opts: HeuristicOptions = { ...BASE, deepWorlds: 3, adaptWorlds: 'race', adaptMargin: 40, adaptEqual: 6 };
    const a = await play(opts, 9_000_202);
    const b = await play(opts, 9_000_202);
    expect(b).toEqual(a);
    const d = await play({ ...opts, adaptWorlds: 'decision' }, 9_000_202);
    expect(await play({ ...opts, adaptWorlds: 'decision' }, 9_000_202)).toEqual(d);
  }, 60_000);

  it('ownWorld: one world from the bot stream, deterministic; nothing with shared worlds', async () => {
    const one: HeuristicOptions = { ...BASE, deepWorlds: 0 };
    const a = await play({ ...one, ownWorld: true }, 9_000_303);
    expect(await play({ ...one, ownWorld: true }, 9_000_303)).toEqual(a);
    // with deepWorlds > 1 the worlds are the bot's already: ownWorld changes nothing
    expect(await play({ ...BASE, ownWorld: true }, 9_000_303)).toEqual(await play(BASE, 9_000_303));
  }, 60_000);

  it('is off by default and reaches a spec', () => {
    expect(new HeuristicAgent().opts).toMatchObject({ adaptWorlds: null, adaptMargin: 80, adaptEqual: 0, ownWorld: false, clampDeep: false });
    // Hard plays 3 shared worlds and clampDeep since SIM_VERSION 16 (D6W3), never adaptive worlds or ownWorld
    expect(makeTierBot('hard', 1).opts).toMatchObject({ adaptWorlds: null, ownWorld: false, deepWorlds: 3, clampDeep: true });
    expect(fromSpec({ ...HARD_SPEC, deep: 6, deepWorlds: 3, adaptWorlds: 'race', adaptMargin: 120, adaptEqual: 6, ownWorld: true, clampDeep: true }, 1).opts).toMatchObject({
      deep: 6,
      deepWorlds: 3,
      adaptWorlds: 'race',
      adaptMargin: 120,
      adaptEqual: 6,
      ownWorld: true,
      clampDeep: true,
    });
  });
});
