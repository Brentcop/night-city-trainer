// INFO-3: each use of card impact can be switched on its own (HeuristicOptions.impactSell / impactCards; the mulligan
// use is `mulligan: 'plain'`). The defaults follow `impact`, so every existing bot is unchanged.
import { describe, expect, it } from 'vitest';
import { HeuristicAgent } from '../src/ai/heuristic';
import { HARD_WEIGHT_CHANGES, HARD_WEIGHTS, makeTierBot, tierLabel, TIERS } from '../src/ai/tiers';
import { DEFAULT_WEIGHTS } from '../src/ai/eval';
import { ledgerBot } from '../src/lib/changeLedger';
import { fromSpec, HARD_MAIN_SPEC, HARD_SPEC, mergeSpec, TIER_SPECS, VARIANT_SPECS } from '../scripts/agent-spec';
import { parseConfig } from '../scripts/deck-sensitivity-run';

describe('card impact uses', () => {
  it('default to the impact weight', () => {
    expect(new HeuristicAgent().opts).toMatchObject({ impact: 0, impactSell: 0, impactCards: 0 });
    // Hard reads no card impact and uses the plain mulligan since SIM_VERSION 6; the coach still uses impact 40
    expect(makeTierBot('hard', 1).opts).toMatchObject({ impact: 0, impactSell: 0, impactCards: 0, mulligan: 'plain' });
    // Hard picks the card it sells by rollout among its 3 most sellable since SIM_VERSION 7; Medium and Easy do not
    expect(makeTierBot('hard', 1).opts.sellLookahead).toBe(3);
    expect(makeTierBot('medium', 1).opts.sellLookahead).toBe(0);
    expect(makeTierBot('easy', 1).opts.sellLookahead).toBe(0);
    expect(fromSpec(HARD_SPEC, 1).opts).toMatchObject({ sellLookahead: 3, mulligan: 'plain', deep: 6, deepReactions: 3, impact: 0 });
    expect(makeTierBot('hard-v1', 1).opts).toMatchObject({ impact: 40, impactSell: 40, impactCards: 40, mulligan: 'rule' });
    expect(fromSpec({ impact: 40 }, 1).opts).toMatchObject({ impactSell: 40, impactCards: 40 });
  });
  it("a tier's spec builds exactly the tier's bot (one source: TIER_SETTINGS)", () => {
    for (const t of ['easy', 'medium', 'hard'] as const) {
      const { name: _a, seed: _b, ...spec } = fromSpec(TIER_SPECS[t], 1).opts;
      const { name: _c, seed: _d, ...tier } = makeTierBot(t, 1).opts;
      expect(spec, t).toEqual(tier);
    }
    expect(HARD_SPEC).toBe(TIER_SPECS.hard);
  });
  it('"Hard (main-phase rollouts only)" is Hard less its reaction rollouts and sell lookahead, and not a tier', () => {
    const { name: _a, seed: _b, ...spec } = fromSpec(HARD_MAIN_SPEC, 1).opts;
    const { name: _c, seed: _d, ...bot } = makeTierBot('hard-main', 1).opts;
    expect(spec).toEqual(bot);
    const { name: _e, seed: _f, ...hard } = makeTierBot('hard', 1).opts;
    expect(bot).toEqual({ ...hard, deepReactions: 0, sellLookahead: 0 });
    expect(bot).toMatchObject({ deep: 6, deepWorlds: 3, clampDeep: true, deepAttacks: 0, mulligan: 'plain', impact: 0, noise: 0.15 });
    expect(HARD_MAIN_SPEC).toBe(VARIANT_SPECS['hard-main']);
    // Hard itself is untouched, and the variant is never offered as a tier
    expect(TIER_SPECS.hard).toMatchObject({ deepReactions: 3, sellLookahead: 3 });
    expect(Object.keys(TIER_SPECS)).toEqual(['easy', 'medium', 'hard']);
    expect(TIERS).not.toHaveProperty('hard-main');
    expect(tierLabel('hard-main')).toBe('Hard (main-phase rollouts only)');
    expect(makeTierBot('hard-main', 1).tier).toBe('hard-main');
    expect(ledgerBot('hard-main')).toEqual({ bot: 'hard-main' });
  });
  it('Hard is the CPF arm with drawAhead 2 since SIM_VERSION 14, modeFix since 15 and D6W3 since 16: Hard v13 plus the spec strings the owner adopted', () => {
    const CPF = { weights: { engineGear: 10, engineCall: 20, heldTrick: 10, valueFix: 1, planFix: 1, sellState: 3 }, payEngine: true, freeCallFirst: true };
    const DA2 = { drawAhead: 2 };
    const MF = { modeFix: true };
    const D6W3 = { deep: 6, deepWorlds: 3, clampDeep: true };
    expect(HARD_WEIGHT_CHANGES).toEqual(CPF.weights);
    expect(HARD_WEIGHTS).toEqual({ ...DEFAULT_WEIGHTS, ...CPF.weights });
    const { weights: _w, payEngine: _p, freeCallFirst: _f, drawAhead: _d, modeFix: _m, deepWorlds: _dw, clampDeep: _c, ...v13d6 } = HARD_SPEC;
    const v13 = { ...v13d6, deep: 3 };
    expect(v13).toEqual({ noise: 0.15, deep: 3, deepAttacks: 0, deepReactions: 3, sellLookahead: 3, mulligan: 'plain' });
    const strip = (o: object) => {
      const { name: _a, seed: _b, ...rest } = o as { name?: unknown; seed?: unknown };
      return rest;
    };
    const v14 = mergeSpec(mergeSpec(v13, CPF), DA2);
    const v15 = mergeSpec(v14, MF);
    expect(strip(fromSpec(mergeSpec(v15, D6W3), 1).opts)).toEqual(strip(makeTierBot('hard', 1).opts));
    expect(HARD_SPEC).toEqual(mergeSpec(v15, D6W3));
    // the calibration arms of 2026-12-09: CPF is v14 with drawAhead off
    expect(mergeSpec(v14, { drawAhead: 0 })).toEqual({ ...mergeSpec(v13, CPF), drawAhead: 0 });
    // the arms measured 2026-12-13: `hard+{"modeFix":true}` on v14 is Hard v15, and Hard with modeFix off is v14
    expect(mergeSpec(v15, { modeFix: false })).toEqual({ ...v14, modeFix: false });
    // the arms measured 2026-12-14/15: `hard+{"deep":6,"deepWorlds":3,"clampDeep":true}` on v15 is Hard v16, and
    // `hard+{"deep":3,"deepWorlds":0,"clampDeep":false}` on v16 is v15 (the same bot: deepWorlds 0 and clampDeep false are the defaults)
    expect(strip(fromSpec(mergeSpec(HARD_SPEC, { deep: 3, deepWorlds: 0, clampDeep: false }), 1).opts)).toEqual(strip(fromSpec(v15, 1).opts));
    const v15Spec = parseConfig('hard+{"deep":3,"deepWorlds":0,"clampDeep":false}');
    expect('spec' in v15Spec && strip(fromSpec(v15Spec.spec, 1).opts)).toEqual(strip(fromSpec(v15, 1).opts));
    expect(makeTierBot('hard', 1).opts).toMatchObject(D6W3);
    expect(makeTierBot('hard-main', 1).opts).toMatchObject(D6W3);
    for (const t of ['easy', 'medium'] as const) expect(makeTierBot(t, 1).opts, t).toMatchObject({ deepWorlds: 0, clampDeep: false });
    expect(makeTierBot('hard', 1).opts.modeFix).toBe(true);
    expect(makeTierBot('hard-main', 1).opts.modeFix).toBe(true);
    expect(makeTierBot('medium', 1).opts.modeFix).toBe(false);
    expect(makeTierBot('easy', 1).opts.modeFix).toBe(false);
    expect(makeTierBot('hard', 1).opts).toMatchObject({ drawAhead: 2, drawAheadMargin: 0, drawAheadTurns: 1 });
    expect(makeTierBot('hard-main', 1).opts).toMatchObject({ drawAhead: 2, deepReactions: 0, sellLookahead: 0 });
    expect(makeTierBot('medium', 1).opts).toMatchObject({ drawAhead: 0 });
    // Medium and Easy are unchanged: no weights of their own, DEFAULT_WEIGHTS (or the fast weights) as before
    expect(TIER_SPECS.medium).not.toHaveProperty('weights');
    expect(makeTierBot('medium', 1).opts.weights).toEqual(DEFAULT_WEIGHTS);
    expect(makeTierBot('medium', 1).opts).toMatchObject({ payEngine: false, freeCallFirst: false });
    // `hard+{"weights":…}` adds to Hard's weight changes; a named set under them still applies
    const plus = parseConfig('hard+{"weights":{"blocker":-20}}');
    expect('spec' in plus && plus.spec.weights).toEqual({ ...CPF.weights, blocker: -20 });
    expect(fromSpec(mergeSpec(HARD_SPEC, { weights: { blocker: -20 } }), 1).opts.weights).toEqual({ ...HARD_WEIGHTS, blocker: -20 });
  });
  it('can be set one by one', () => {
    expect(new HeuristicAgent({ impact: 40, impactSell: 0 }).opts).toMatchObject({ impact: 40, impactSell: 0, impactCards: 40 });
    expect(fromSpec({ impact: 40, impactCards: 0 }, 1).opts).toMatchObject({ impact: 40, impactSell: 40, impactCards: 0 });
  });
});
