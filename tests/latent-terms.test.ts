// REVIEW_2026-12-09 attempt C: Hard's corrected card values and roles (valueFix), the Gig plan's corrections (planFix), the
// sell keep order's state credit (sellState) and the latent-value terms of the evaluation (heldTrick, engineGear,
// engineCall). All opt-in switches carried with the weights, 0 by default, so every recorded game is unchanged.
import { describe, expect, it } from 'vitest';
import { DEFAULT_WEIGHTS, LATENT_WEIGHTS, evaluate, evaluateTerms, latentTerm, planFor, planScore } from '../src/ai/eval';
import { HAND_2026_10 } from '../src/ai/weightSets';
import { cardValue, fixedCardValue, fixedRoles, gigPlanOf, gigPlanOfFixed, ROLES } from '../src/ai/knowledge';
import { eddies, equip, setup, spawn } from './engine-helpers';

const OFF_KEYS = [...LATENT_WEIGHTS, 'valueFix', 'sellState', 'planFix'] as const;

describe('defaults: every switch off', () => {
  it('DEFAULT_WEIGHTS and the fast weights', () => {
    for (const k of OFF_KEYS) {
      expect(DEFAULT_WEIGHTS[k]).toBe(0);
      expect(HAND_2026_10[k]).toBe(0);
    }
  });
  it('the shared role table and cardValue are unchanged', () => {
    expect(ROLES.valentino_guerrera).toContain('blocker');
    expect(ROLES.live_with_the_aftermath).toContain('sweeper');
    expect(cardValue('arasaka_emergency_radioport')).toBeCloseTo(5.4);
  });
});

describe('valueFix: corrected roles and values', () => {
  it('drops the misread tags', () => {
    expect(fixedRoles('valentino_guerrera')).not.toContain('blocker');
    expect(fixedRoles('bonnie_and_clyde')).not.toContain('protection');
    expect(fixedRoles('royce_don_t_call_me_simon')).not.toContain('protection');
    expect(fixedRoles('live_with_the_aftermath')).not.toContain('sweeper');
    expect(fixedRoles('don_t_fear_the_reaper')).not.toContain('sweeper');
    expect(fixedRoles('carnage_at_the_colosseum')).not.toContain('ramp');
    expect(fixedRoles('bonnie_and_clyde')).toContain('removal');
  });
  it('values: tricks +2, spend-trigger Gear +3, a dropped sweeper -5, a dropped blocker -1', () => {
    expect(fixedCardValue('synapse_burnout') - cardValue('synapse_burnout')).toBeCloseTo(2);
    expect(fixedCardValue('arasaka_emergency_radioport') - cardValue('arasaka_emergency_radioport')).toBeCloseTo(3);
    expect(fixedCardValue('live_with_the_aftermath') - cardValue('live_with_the_aftermath')).toBeCloseTo(-5);
    expect(fixedCardValue('valentino_guerrera') - cardValue('valentino_guerrera')).toBeCloseTo(-1);
    expect(fixedCardValue('mantis_blades')).toBe(cardValue('mantis_blades'));
  });
});

describe('planFix: the Gig plan read right', () => {
  it('Gorilla Arms no longer counts for diverse; Towerfall counts for credLow', () => {
    expect(gigPlanOf(['gorilla_arms']).diverse).toBeGreaterThan(0);
    expect(gigPlanOfFixed(['gorilla_arms']).diverse).toBe(0);
    expect(gigPlanOfFixed(['towerfall']).credLow).toBeGreaterThan(0);
    expect(gigPlanOfFixed(['gunpoint_diplomacy']).credLow).toBe(0);
  });
  it('a list that wants less Street Cred scores more Street Cred lower', () => {
    const plan = gigPlanOfFixed(Array(10).fill('towerfall'));
    const low = planScore([{ value: 2, sides: 6 } as never], plan);
    const high = planScore([{ value: 6, sides: 6 } as never], plan);
    expect(low).toBeGreaterThan(high);
    const { g } = setup();
    expect(planFor(g, 0, 0, 1)).toEqual(gigPlanOfFixed(Object.values(g.s.cards).filter((c) => c.owner === 0).map((c) => c.defId)));
  });
});

describe('latentTerm', () => {
  const W = { ...DEFAULT_WEIGHTS, heldTrick: 10, engineGear: 7, engineCall: 20 };
  it('is 0 with the weights off, and evaluate() unchanged', () => {
    const { g } = setup();
    spawn(g, 1, 'psycho_squad', 'field');
    spawn(g, 0, 'floor_it', 'hand');
    eddies(g, 0, 2);
    expect(latentTerm(g, 0, DEFAULT_WEIGHTS)).toBe(0);
    expect(evaluateTerms(g, 0).latent).toBe(0);
    expect(evaluate(g, 0, W) - evaluate(g, 0)).toBeCloseTo(latentTerm(g, 0, W));
  });
  it('heldTrick: a castable Quick Program in the own hand while the rival has a Unit', () => {
    const { g } = setup();
    spawn(g, 0, 'floor_it', 'hand');
    eddies(g, 0, 1);
    expect(latentTerm(g, 0, W)).toBe(0); // no rival Unit
    spawn(g, 1, 'psycho_squad', 'field');
    expect(latentTerm(g, 0, W)).toBe(10);
    expect(latentTerm(g, 1, W)).toBe(0); // the rival's hand is not read
  });
  it('engineGear and engineCall: a spend-trigger Gear on a host; the free-Call Gear only with a Legend left to Call', () => {
    // since the round-2 merge engineGear is one weight read by eval.ts engineGearTerm (not latentTerm), so it counts once
    const { g } = setup(); // p0 main phase; p0's Legends face-down (Royce has Go Solo)
    for (const u of g.P(0).legends) g.c(u).faceUp = false;
    const gearPart = () => evaluate(g, 0, W) - evaluate(g, 0, { ...W, engineGear: 0 });
    const host = spawn(g, 0, 'psycho_squad', 'field');
    equip(g, 0, 'netwatch_netdriver', host);
    expect(latentTerm(g, 0, W)).toBe(0);
    expect(gearPart()).toBeCloseTo(7);
    equip(g, 0, 'arasaka_emergency_radioport', host);
    expect(latentTerm(g, 0, W)).toBe(20); // ready host, no Call yet this turn
    expect(gearPart()).toBeCloseTo(7 + 7);
    host.spent = true;
    expect(latentTerm(g, 0, W)).toBe(0); // its trigger is gone for this turn
    expect(gearPart()).toBeCloseTo(7 + 7);
    for (const u of g.P(0).legends) g.c(u).faceUp = true;
    expect(latentTerm(g, 0, W)).toBe(0); // nothing left to Call
    expect(gearPart()).toBeCloseTo(7);
  });
});
