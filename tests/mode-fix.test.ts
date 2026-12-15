// Bot audit 2026-12-13, step 4 (modefix-with-calls.patch): HeuristicOptions.modeFix. Hard plays it since SIM_VERSION 15
// (the owner's "Yes, adopt v15", 2026-12-14). Off (the option's default; Easy, Medium and the coach) the effect-mode rule
// chooses exactly as before, misfires included; on, "can't be defeated" is no longer scored as removal (Muamar Reyes's
// Call), the other misfires are fixed and a Legend's Call outside an attack draws.
import { describe, expect, it } from 'vitest';
import type { Game } from '../src/engine/engine';
import type { Decision, PlayerId } from '../src/engine/types';
import { HeuristicAgent } from '../src/ai/heuristic';
import { makeTierBot, TIER_SETTINGS } from '../src/ai/tiers';
import { COACH_CONFIG } from '../src/ai/coach';
import { fromSpec, HARD_SPEC, mergeSpec } from '../scripts/agent-spec';
import { parseConfig } from '../scripts/deck-sensitivity-run';
import { FILLER, setup, spawn } from './engine-helpers';

const MUAMAR = ["A friendly Unit can't be defeated in a fight this turn", 'Draw 1'];
const WAKAKO = ['Give a rival Unit -2 power this turn', 'Draw 1'];
const DEXTER = ['Give a friendly Unit +2 power this turn', 'Draw 1'];
const PADRE = ['Spend a rival Unit', 'Draw 1'];
const GUNPOINT = ['It may attack ready Units the next time it attacks this turn', 'Give it +3 power this turn'];
const TOWERFALL = ['Give all rival Units -5 power this turn', 'Bottom-deck all rival Units with power 0'];
const NOCTURNE = ['Draw 2', "A Unit can't attack until your next turn", 'A friendly Legend may Go Solo for -2 €$ this turn'];

/** A mode decision as g.chooseMode asks it (src/engine/game/choices.ts). */
function mode(player: PlayerId, labels: string[], source: number | undefined, tag = 'mode'): Decision {
  return { player, kind: 'mode', prompt: 'choose one', options: labels.map((label, k) => ({ label, key: String(k) })), min: 1, max: 1, source, tag };
}
/** Seat p's own source card for the decision (a Legend in the Legends area, or a Program in the trash). */
const source = (g: Game, p: PlayerId, defId: string, zone: 'legends' | 'trash' = 'legends') => spawn(g, p, defId, zone).uid;
const unit = (g: Game, p: PlayerId, spent = false) => spawn(g, p, FILLER, 'field', { spent });
function inAttack(g: Game, attacker: number, attackerPlayer: PlayerId) {
  g.s.attack = { attacker, attackerPlayer, targetUnit: null, targetGigs: (1 - attackerPlayer) as PlayerId, step: 'react', ended: false };
}

const on = () => new HeuristicAgent({ modeFix: true, seed: 1 });
/** Hard v15: Hard's spec without the D6W3 search of SIM_VERSION 16 (botcheck's 'hard+{"deep":3,"deepWorlds":0,"clampDeep":false}'). */
const HARD_V15 = mergeSpec(HARD_SPEC, { deep: 3, deepWorlds: 0, clampDeep: false });
/** Hard v14: Hard v15 with the option off (the arm it was measured against). */
const HARD_V14 = mergeSpec(HARD_V15, { modeFix: false });
const offBots = () => [new HeuristicAgent({ seed: 1 }), makeTierBot('easy', 1), makeTierBot('medium', 1), fromSpec(HARD_V14, 1)];
const onBots = () => [on(), makeTierBot('hard', 1), makeTierBot('hard-main', 1), fromSpec(HARD_SPEC, 1)];
const pick = async (bot: HeuristicAgent, g: Game, d: Decision) => (await bot.decide(g, d))[0];

/** Each position, its decision, and the option the old rule takes (off) and the fixed rule takes (on). */
interface Case {
  name: string;
  build: () => { g: Game; d: Decision };
  off: number;
  on: number;
}
const CASES: Case[] = [
  {
    name: "M1 Muamar, rival has a Unit, outside an attack: off protects (scored as removal), on draws",
    build: () => {
      const { g } = setup();
      unit(g, 0);
      unit(g, 1);
      return { g, d: mode(0, MUAMAR, source(g, 0, 'muamar_reyes_el_capitan'), 'muamarCall') };
    },
    off: 0,
    on: 1,
  },
  {
    name: 'M1 Muamar during the rival attack on our Gigs, with a friendly Unit: both protect',
    build: () => {
      const { g } = setup();
      unit(g, 0);
      inAttack(g, unit(g, 1).uid, 1);
      return { g, d: mode(0, MUAMAR, source(g, 0, 'muamar_reyes_el_capitan'), 'muamarCall') };
    },
    off: 0,
    on: 0,
  },
  {
    name: 'M2 Muamar in an attack with no friendly Unit: off protects nothing, on draws',
    build: () => {
      const { g } = setup();
      inAttack(g, unit(g, 1).uid, 1);
      return { g, d: mode(0, MUAMAR, source(g, 0, 'muamar_reyes_el_capitan'), 'muamarCall') };
    },
    off: 0,
    on: 1,
  },
  {
    name: 'Muamar with no rival Unit, outside an attack: both draw',
    build: () => {
      const { g } = setup();
      unit(g, 0);
      return { g, d: mode(0, MUAMAR, source(g, 0, 'muamar_reyes_el_capitan'), 'muamarCall') };
    },
    off: 1,
    on: 1,
  },
  {
    name: 'M3 Dexter in an attack with no friendly Unit: off pumps nothing, on draws',
    build: () => {
      const { g } = setup();
      inAttack(g, unit(g, 1).uid, 1);
      return { g, d: mode(0, DEXTER, source(g, 0, 'dexter_deshawn_off_the_grid')) };
    },
    off: 0,
    on: 1,
  },
  {
    name: 'W1 Dexter outside an attack with a ready Unit: off pumps, on draws',
    build: () => {
      const { g } = setup();
      unit(g, 0);
      return { g, d: mode(0, DEXTER, source(g, 0, 'dexter_deshawn_off_the_grid')) };
    },
    off: 0,
    on: 1,
  },
  {
    name: 'W1 Wakako outside an attack with a rival Unit: off gives -2, on draws',
    build: () => {
      const { g } = setup();
      unit(g, 1);
      return { g, d: mode(0, WAKAKO, source(g, 0, 'wakako_okada_peace_and_harmony')) };
    },
    off: 0,
    on: 1,
  },
  {
    name: 'Wakako in our attack on a rival Unit: both give -2',
    build: () => {
      const { g } = setup();
      unit(g, 1);
      inAttack(g, unit(g, 0).uid, 0);
      return { g, d: mode(0, WAKAKO, source(g, 0, 'wakako_okada_peace_and_harmony')) };
    },
    off: 0,
    on: 0,
  },
  {
    name: 'W1 Padre outside an attack with a ready rival Unit: off spends it, on draws',
    build: () => {
      const { g } = setup();
      unit(g, 1);
      return { g, d: mode(0, PADRE, source(g, 0, 'padre_man_of_the_cross')) };
    },
    off: 0,
    on: 1,
  },
  {
    name: "M5 Gunpoint, the rival's pick, the chooser has no Unit: off gives +3, on the attack mode that does nothing",
    build: () => {
      const { g } = setup();
      unit(g, 0); // Gunpoint's target, the controller's ready Unit
      return { g, d: mode(1, GUNPOINT, source(g, 0, 'gunpoint_diplomacy', 'trash'), 'rivalChoice') };
    },
    off: 1,
    on: 0,
  },
  {
    name: 'M4 Towerfall with no power-0 rival Unit: off bottom-decks nothing, on gives -5',
    build: () => {
      const { g } = setup();
      unit(g, 1); // power 6
      return { g, d: mode(0, TOWERFALL, source(g, 0, 'towerfall', 'trash')) };
    },
    off: 1,
    on: 0,
  },
  {
    name: 'M6 Nocturne with one card left in the deck: off draws 2 (and loses), on locks a Unit',
    build: () => {
      const { g } = setup();
      unit(g, 1);
      for (const u of g.P(0).deck.slice(1)) g.move(u, 'trash');
      return { g, d: mode(0, NOCTURNE, source(g, 0, 'nocturne_op55_n1', 'trash')) };
    },
    off: 0,
    on: 1,
  },
];

describe('modeFix off: Easy, Medium, the plain bot, the coach and Hard v14 choose modes exactly as before', () => {
  it('is off by default and in Easy, Medium and the coach; Hard (and hard-main) play it since SIM_VERSION 15', () => {
    expect(new HeuristicAgent().opts.modeFix).toBe(false);
    for (const t of ['easy', 'medium'] as const) expect(makeTierBot(t, 3).opts.modeFix, t).toBe(false);
    for (const t of ['hard', 'hard-main'] as const) expect(makeTierBot(t, 3).opts.modeFix, t).toBe(true);
    expect('modeFix' in TIER_SETTINGS.easy).toBe(false);
    expect('modeFix' in TIER_SETTINGS.medium).toBe(false);
    expect(TIER_SETTINGS.hard.modeFix).toBe(true);
    expect('modeFix' in COACH_CONFIG).toBe(false);
    expect(fromSpec(HARD_SPEC, 1).opts.modeFix).toBe(true);
    expect(fromSpec(HARD_V14, 1).opts.modeFix).toBe(false);
  });
  for (const c of CASES)
    it(c.name, async () => {
      for (const bot of offBots()) {
        const { g, d } = c.build();
        expect(await pick(bot, g, d), bot.configLabel()).toBe(c.off);
      }
    });
});

describe('modeFix on: the fixed rule (Hard since SIM_VERSION 15)', () => {
  for (const c of CASES)
    it(c.name, async () => {
      for (const bot of onBots()) {
        const { g, d } = c.build();
        expect(await pick(bot, g, d), bot.configLabel()).toBe(c.on);
      }
    });

  it("Hard draws with Muamar outside an attack, Hard v14 (botcheck's 'hard+{\"deep\":3,\"deepWorlds\":0,\"clampDeep\":false,\"modeFix\":false}') protects", async () => {
    const parsed = parseConfig('hard+{"deep":3,"deepWorlds":0,"clampDeep":false,"modeFix":false}');
    if (!('spec' in parsed)) throw new Error('expected a spec');
    expect(parsed.spec).toEqual(HARD_V14);
    const old = fromSpec(parsed.spec, 1);
    const { name: _a, ...a } = old.opts;
    const { name: _b, ...b } = fromSpec(HARD_V15, 1).opts;
    expect(a).toEqual({ ...b, modeFix: false }); // nothing else of Hard v15 changes
    const { g, d } = CASES[0].build();
    expect(await pick(makeTierBot('hard', 1), g, d)).toBe(1);
    expect(await pick(old, g, d)).toBe(0);
  });

  it("the deciding seat's play-out bots share the rule, the rival seat's do not; off, none has it", () => {
    type Inner = { fastAgents(p: PlayerId): [HeuristicAgent, HeuristicAgent]; playExtras(own: boolean): { modeFix?: boolean } };
    const fixed = fromSpec(HARD_SPEC, 1) as unknown as Inner;
    const plain = fromSpec(HARD_V14, 1) as unknown as Inner;
    for (const p of [0, 1] as PlayerId[]) {
      expect(fixed.fastAgents(p).map((a) => a.opts.modeFix)).toEqual(p === 0 ? [true, false] : [false, true]);
      expect(plain.fastAgents(p).map((a) => a.opts.modeFix)).toEqual([false, false]);
    }
    expect(fixed.playExtras(true).modeFix).toBe(true);
    expect('modeFix' in fixed.playExtras(false)).toBe(false);
    expect('modeFix' in plain.playExtras(true)).toBe(false);
    expect(new HeuristicAgent({ modeFix: true }).configLabel()).toContain('modefix');
  });
});
