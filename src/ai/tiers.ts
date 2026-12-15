// Bot difficulty tiers, shared by Play, the Matchup Lab, tournaments (browser + CLI) and replays.
// Chosen by head-to-head testing (docs/BOT_TOOLKIT.md §6, docs/IMPROVEMENT_BACKLOG.md WP-D1 / WP-D2):
//   Easy   — the Fast bot: plays by simple rules, no lookahead (it never reads the evaluation weights); since SIM_VERSION 8
//            it skips a Program that would do nothing (easyGuard).
//   Medium — the Lookahead bot: scores every action one step ahead (with the tuned matchup profiles until SIM_VERSION 12).
//   Hard   — the Deep bot: rolls out the rest of its turn and the rival's whole reply for its best 3 options and plays
//            out each block / reaction; the plain mulligan rule and no card impact since SIM_VERSION 6; picks the card
//            to sell by rollout among its 3 most sellable (sellLookahead 3) since SIM_VERSION 7; since SIM_VERSION 14 the
//            "CPF" settings (HARD_WEIGHT_CHANGES, payEngine, freeCallFirst): it keeps and plays the tricks and spend-trigger
//            Gear it used to sell (the owner's decision of 2026-12-09, not a measured gain; docs/BOT_TOOLKIT.md §6);
//            and, in the same unreleased version, drawAhead 2: its two best main-phase rollouts re-checked in 2 worlds
//            through its own next turn (held out 54.8% [51.9, 57.7] of Bo3 matches against CPF; not measurably farther
//            from human results, ΔMSE −1.3 pp² [−8.2, 5.5]; about twice CPF's time; adopted 2026-12-10 on the owner's
//            "test it first"). Since SIM_VERSION 15 it also plays modeFix: a Legend's Call outside an attack takes the
//            draw, inside one the fight effect, and the effect-mode misfires M1-M6 are fixed (bot audit 2026-12-13; held
//            out against Hard v14, 52.4% [51.8, 53.1] on the Muamar lists and 51.8% [51.1, 52.5] on the RRG/RRB lists;
//            adopted on the owner's "Yes, adopt v15", 2026-12-14). Since SIM_VERSION 16 it plays D6W3: its best 6 main-phase
//            options rolled out (was 3), each in 3 shared worlds, the play-outs clamped as reactions are (deep 6, deepWorlds
//            3, clampDeep; drawAhead needs one world, so it no longer runs). Held out against Hard v15 on the meta field,
//            52.9% [50.8, 54.9] (714 pairs, SIM_VERSION 15 code); about 1.45 times its time; adopted on the owner's "Yes,
//            adopt v16", 2026-12-15.
// Medium and Hard (and the coach) evaluate with DEFAULT_WEIGHTS, the fitted set since SIM_VERSION 6 (goSolo 0 since 8),
// the same for every matchup since SIM_VERSION 12 (no matchup profiles; the legacy `deep` and `hard-v1` bots keep them);
// since SIM_VERSION 14 Hard (and hard-main) add HARD_WEIGHT_CHANGES to it (HARD_WEIGHTS); Medium and the coach do not.
// Paired botcheck on SIM_VERSION 9 (2026-11-18, reports/remeasure-2026-11-18.md): on all 71 library decks Hard vs Medium
// 61.8% [61.1, 62.5] and Medium vs Easy 72.2% [71.7, 72.8]; on the 7 meta decks (--per 10) 68.0% and 77.4%, so the
// meta-deck figures overstate the gaps for the library (on SIM_VERSION 8, 2026-11-13, meta: 67.0% and 79.8%).
// Bot time per game (one thread, meta decks, SIM_VERSION 8, 2026-11-13): Easy 0.004 s, Medium 0.04 s, Hard 1.0 s; the
// speed-ups of 2026-11-16 (no decision changed) made Hard about 35% faster, Medium a third and Easy a quarter. A Hard game
// took about as long as 25 to 30 Medium games (docs/REVIEW_2026-11-24.md §3 and §7); on SIM_VERSION 14 (CPF + drawAhead 2) about
// 70 (1.6 s a game on one thread, 2026-12-10); on SIM_VERSION 16 (D6W3) about 115 [100, 131], 1.6 times v15 (3.7 s a game
// against 2.3 s on 100 deals over the library, one thread, 2026-12-15; HARD_TIME_RATIO in src/lib/deckSearch.ts).
// Tournaments can also mix Hard and Medium: each seat of each game is Hard or Medium, decided by the game seed,
// so a replay rebuilds exactly the same bots.
// Bot fixes change play for every tier and the legacy names alike (the owner chose to fix forward, 2026-11-10): events
// recorded before a fix replay identically only with the code they were recorded with. Same code + same seed = same game.
import { HeuristicAgent, type HeuristicOptions } from './heuristic';
import { BEST_PROFILES } from './archetype';
import { DEFAULT_WEIGHTS, type EvalWeights } from './eval';

export type Tier = 'easy' | 'medium' | 'hard';

/** A tier's settings as plain data (the HeuristicOptions a tier sets; `profiles: 'best'` = BEST_PROFILES). */
export type TierSettings = Pick<HeuristicOptions, 'lookahead' | 'noise' | 'deep' | 'deepAttacks' | 'deepReactions' | 'sellLookahead' | 'holdTrick' | 'holdEngine' | 'engineGear' | 'payEngine' | 'freeCallFirst' | 'comboTricks' | 'sellHorizon' | 'sellLeaf' | 'sellLeafSim' | 'sellIdle' | 'sellIdleMin' | 'engineFade' | 'engineLive' | 'sellLeafEngine' | 'sellHorizonGate' | 'drawAhead' | 'modeFix' | 'deepWorlds' | 'clampDeep' | 'mulligan' | 'easyGuard' | 'weights'> & { profiles?: 'best' };

/**
 * Hard's evaluation weights over DEFAULT_WEIGHTS since SIM_VERSION 14 (2026-12-09), with `payEngine` and
 * `freeCallFirst`: the "CPF" arm of REVIEW_2026-12-09 round 2 (docs/BOT_TOOLKIT.md §6). The latent terms credit a
 * spend-trigger Gear equipped (engineGear), a free-Call Gear that can still Call (engineCall) and a castable Quick Program
 * kept in hand (heldTrick); valueFix and planFix read the corrected card values and Gig plan; sellState is the keep order's
 * state credit. The owner adopted it to teach Hard to play the cards it used to sell, not on a measured gain: held out
 * against Hard v13 it scored 50.5% [49.0, 52.0] (target set) and 52.3% [50.3, 54.3] (top set), about 13% slower.
 */
export const HARD_WEIGHT_CHANGES = { engineGear: 10, engineCall: 20, heldTrick: 10, valueFix: 1, planFix: 1, sellState: 3 } as const satisfies Partial<EvalWeights>;
/** Hard's whole weight set: DEFAULT_WEIGHTS with HARD_WEIGHT_CHANGES (a spec gives only the changes: scripts/agent-spec.ts). */
export const HARD_WEIGHTS: Readonly<EvalWeights> = { ...DEFAULT_WEIGHTS, ...HARD_WEIGHT_CHANGES };

/**
 * Each tier's settings: the one source for makeTierBot and for the scripts' worker specs (TIER_SPECS and HARD_SPEC in
 * scripts/agent-spec.ts: botcheck, tune, the benchmark, package-scoring). tests/impact-uses.test.ts checks that a spec
 * builds exactly the tier's bot.
 *  - Hard: card impact (impact 0 vs 40: 49.7% [49.1, 50.3] on all decks) and its mulligan keep dropped in SIM_VERSION 6;
 *    the sold card chosen by rollout among the 3 most sellable since SIM_VERSION 7 (sellLookahead 3 vs 0: 51.7%
 *    [50.2, 53.1] meta); attack rollouts (deepAttacks) measured no gain (reports/refine-results.md).
 *  - Easy: skips Programs that would do nothing since SIM_VERSION 8 (easyGuard, BOT-F).
 *  - Medium and Hard: no matchup profiles since SIM_VERSION 12 (REVIEW_2026-11-24 C.6; docs/BOT_TOOLKIT.md §6). Off
 *    against on, all decks: Hard 50.4% [50.0, 50.8] (version 9) and 50.2% [49.8, 50.6] (version 11), Medium 50.2%
 *    [50.0, 50.4] (version 11); no more decks moved than chance in Hard's per-deck report. `profiles: 'best'` stays
 *    available to a setting.
 *  - Hard: the CPF settings since SIM_VERSION 14 (HARD_WEIGHT_CHANGES above, payEngine, freeCallFirst), on the owner's
 *    decision of 2026-12-09; drawAhead 2 in the same version, adopted 2026-12-10 after the calibration against human
 *    results the owner asked for (docs/BOT_TOOLKIT.md §6 "SIM_VERSION 14, continued").
 *  - Hard: modeFix since SIM_VERSION 15 (2026-12-14, the owner's "Yes, adopt v15"; docs/BOT_TOOLKIT.md §6 "SIM_VERSION 15").
 *    Easy, Medium and the coach keep the old effect-mode rule (only Hard was measured).
 *  - Hard: D6W3 since SIM_VERSION 16 (2026-12-15, the owner's "Yes, adopt v16"; docs/BOT_TOOLKIT.md §6 "SIM_VERSION 16"):
 *    deep 6, deepWorlds 3, clampDeep, over v15's settings as measured (drawAhead stays set and is inert with shared worlds).
 *    hard-main inherits it; Easy, Medium and the coach (which already plays shared worlds and clampDeep) do not change.
 */
export const TIER_SETTINGS: Readonly<Record<Tier, Readonly<TierSettings>>> = {
  easy: { lookahead: false, noise: 0, easyGuard: true },
  medium: { noise: 0.15 },
  hard: { noise: 0.15, deep: 6, deepAttacks: 0, deepReactions: 3, sellLookahead: 3, mulligan: 'plain', weights: HARD_WEIGHTS, payEngine: true, freeCallFirst: true, drawAhead: 2, modeFix: true, deepWorlds: 3, clampDeep: true },
};

/**
 * Named bots that are not tiers: never offered in Play or the runner, built by makeTierBot by name and by the scripts
 * (`--bot hard-main`, or the spec in scripts/agent-spec.ts). Plain settings like TIER_SETTINGS.
 *  - hard-main, "Hard (main-phase rollouts only)": Hard without its reaction rollouts and its sell lookahead (reactions
 *    one step ahead and the sold card by rule, as Medium; the same weights, noise and plain mulligan). A
 *    candidate screening bot (docs/REVIEW_2026-11-24.md row 14, §10 B.7): main-phase rollouts are nearly all of Hard's
 *    edge over Medium, the other two cost about 40% of Hard's time each for about 2.5 points each.
 */
export const VARIANT_SETTINGS = {
  'hard-main': { ...TIER_SETTINGS.hard, deepReactions: 0, sellLookahead: 0 },
} as const satisfies Readonly<Record<string, Readonly<TierSettings>>>;
export type Variant = keyof typeof VARIANT_SETTINGS;
export const VARIANT_LABELS: Readonly<Record<Variant, string>> = { 'hard-main': 'Hard (main-phase rollouts only)' };
const isVariant = (level: string): level is Variant => Object.prototype.hasOwnProperty.call(VARIANT_SETTINGS, level);

export type BotChoice = Tier | 'mixed';

export const TIERS: Record<Tier, { label: string; blurb: string; speed: string }> = {
  easy: { label: 'Easy', blurb: 'Plays by simple rules. Good for learning the game.', speed: 'instant' },
  medium: { label: 'Medium', blurb: 'Looks one move ahead before each action.', speed: 'fast' },
  hard: { label: 'Hard', blurb: 'Plays out your whole reply, and its own blocks, before it acts. The strongest bot.', speed: '~0.4 s a move' },
};
export const TOURNEY_BOTS: { key: BotChoice; label: string; blurb: string }[] = [
  { key: 'hard', label: 'All Hard', blurb: 'Most accurate results, slowest' },
  { key: 'mixed', label: 'Hard + Medium mix', blurb: 'Each seat is Hard or Medium at random: adds human-like variance' },
  { key: 'medium', label: 'All Medium', blurb: 'Good results, ~100× quicker than Hard' },
  { key: 'easy', label: 'All Easy', blurb: 'Quick sanity checks only' },
];

/** Older names, still used by recorded events and CLI flags. Labels map to tiers; `deep` and `hard-v1` keep their original
 *  settings (search depth, impact, reactions), but share every later fix to the bot's choices. */
const LEGACY: Record<string, Tier> = { fast: 'easy', lookahead: 'medium', deep: 'hard', 'hard-v1': 'hard' };
export const tierOf = (level: string): Tier | 'mixed' => (level in LEGACY ? LEGACY[level] : (level as Tier | 'mixed'));
export const tierLabel = (level: string) => {
  if (isVariant(level)) return VARIANT_LABELS[level];
  const t = tierOf(level);
  return t === 'mixed' ? 'Hard + Medium' : (TIERS[t as Tier]?.label ?? level);
};

function tierAgent(t: Tier | Variant, seed: number, name?: string) {
  const { profiles, ...rest }: Readonly<TierSettings> = isVariant(t) ? VARIANT_SETTINGS[t] : TIER_SETTINGS[t];
  return new HeuristicAgent({ ...rest, name, seed, profiles: profiles === 'best' ? BEST_PROFILES : null });
}

/** The bot for a game seat. `seed` is the seat's seed (game seed for seat A, +7777 for seat B). */
export function makeTierBot(level: string, seed: number, name?: string) {
  const bot = tierBot(level, seed, name);
  // a label for telemetry only (HeuristicAgent.configLabel); play never reads it
  const t = tierOf(level);
  bot.tier = t === 'mixed' ? `mixed:${bot.opts.deep ? 'hard' : 'medium'}` : level;
  return bot;
}

function tierBot(level: string, seed: number, name?: string) {
  // the pre-tier Deep bot (no card impact), kept for older recorded events and comparisons
  if (level === 'deep') return new HeuristicAgent({ name, seed, noise: 0.15, deep: 3, profiles: BEST_PROFILES });
  // Hard as first released (before attack rollouts), kept for comparisons and for the label on older recorded events
  if (level === 'hard-v1') return new HeuristicAgent({ name, seed, noise: 0.15, deep: 3, impact: 40, profiles: BEST_PROFILES });
  if (isVariant(level)) return tierAgent(level, seed, name);
  const t = tierOf(level);
  if (t === 'mixed') return tierAgent((Math.imul(seed, 2654435761) >>> 15) & 1 ? 'hard' : 'medium', seed, name);
  return tierAgent(t, seed, name);
}
