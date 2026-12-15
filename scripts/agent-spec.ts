// A bot configuration as plain data (botcheck, package-scoring, the benchmark): HeuristicOptions without functions, so it
// can cross to a worker thread. Shared by scripts/worker.ts and scripts/benchmark-worker.ts.
import { HeuristicAgent } from '../src/ai/heuristic';
import { DEFAULT_WEIGHTS, type EvalWeights } from '../src/ai/eval';
import { weightSet } from '../src/ai/weightSets';
import { BEST_PROFILES, DEFAULT_PROFILES } from '../src/ai/archetype';
import type { MulliganRule } from '../src/ai/mulligan';
import type { MatchMemory } from '../src/ai/matchMemory';
import { TIER_SETTINGS, VARIANT_SETTINGS, type Tier, type TierSettings, type Variant } from '../src/ai/tiers';

export interface AgentSpec {
  lookahead?: boolean;
  /** evaluation weights over DEFAULT_WEIGHTS (after `weightSet`), or the name of a set in src/ai/weightSets.ts */
  weights?: Record<string, number> | string;
  /** a named weight set (src/ai/weightSets.ts) merged over DEFAULT_WEIGHTS; `weights` then overrides single values */
  weightSet?: string;
  noise?: number;
  deep?: number;
  impact?: number;
  /** INFO-3 (HeuristicOptions.impactSell / impactCards): the impact weight in the sell ranking / card choices only; default `impact` */
  impactSell?: number;
  impactCards?: number;
  deepAttacks?: number;
  sellLookahead?: number;
  /** REVIEW_2026-11-24 C.4 (HeuristicOptions.sellHoldCut): the sell comparison values the seller's hand at the cut by its hold credit; 0 = off */
  sellHoldCut?: number;
  /** REVIEW_2026-12-09 (HeuristicOptions.holdTrick / holdEngine): sell-ranking keep credit for a usable trick / a spend-trigger Gear with a host; 0 = off */
  holdTrick?: number;
  holdEngine?: number;
  /** REVIEW_2026-12-09 round 2 (HeuristicOptions.engineGear / payEngine / freeCallFirst): playing spend-trigger Gear; 0 / false = off */
  engineGear?: number;
  payEngine?: boolean;
  freeCallFirst?: boolean;
  comboTricks?: boolean;
  /** REVIEW_2026-12-09 round 2 (HeuristicOptions.sellHorizon / sellLeaf / sellIdle / sellIdleMin): the sell comparison's longer play-out, its hand value at the cut, and skipping a sell whose Eddie has no use; 0 = off */
  sellHorizon?: number;
  sellLeaf?: number;
  sellLeafSim?: number;
  sellIdle?: number;
  sellIdleMin?: number;
  /** round 2 integration (HeuristicOptions.engineFade / engineLive / sellLeafEngine); false / 0 = off */
  engineFade?: boolean;
  engineLive?: boolean;
  sellLeafEngine?: number;
  sellHorizonGate?: boolean;
  deepReactions?: number;
  /** BOT-1 (HeuristicOptions.rolloutWins): play-outs score the next start-of-turn win; main-phase rollouts clamped */
  rolloutWins?: boolean;
  /** BOT-2 (HeuristicOptions.deepWorlds): main-phase rollouts averaged over N shared worlds */
  deepWorlds?: number;
  /** BOT-4 (HeuristicOptions.sellSearch): "don't sell" and the two most sellable cards compared by the deep rollout */
  sellSearch?: boolean;
  /** HeuristicOptions.sellEddieByStage (sellSearch only): the sold Eddie's value early / mid / late, in evaluation points */
  sellEddieByStage?: [number, number, number];
  /** BOT-5 (HeuristicOptions.turnPlan / turnPlanNodes / turnPlanBeam): candidates valued by the best line of the turn */
  turnPlan?: number;
  turnPlanNodes?: number;
  turnPlanBeam?: number;
  /** BOT-6 (HeuristicOptions.mulligan): which opening-hand rule */
  mulligan?: MulliganRule;
  /** BOT-F (HeuristicOptions.easyGuard): the fast main phase skips Programs that would do nothing (Easy) */
  easyGuard?: boolean;
  /** C.2 (HeuristicOptions.readyTricks): the evaluation's readyTrick and readyCall weights, a ready source kept for a trick */
  readyTricks?: number;
  /** C.2 (HeuristicOptions.fastTricks): the fast agents of every projection play Quick Programs and quick abilities */
  fastTricks?: boolean;
  /** REVIEW_2026-12-06 (HeuristicOptions.equipSolo): equip a Gear to a face-up Go Solo Legend that can go Solo next turn */
  equipSolo?: boolean;
  /** bot audit 2026-12-13 (HeuristicOptions.modeFix): the effect-mode rule with its misfires fixed and Draw 1 on a Legend's Call outside an attack; false = off */
  modeFix?: boolean;
  /** HeuristicOptions.clampDeep: main-phase rollouts clamped to ±playOutClamp (the coach's setting) */
  clampDeep?: boolean;
  /** REVIEW_2026-12-03 B1 (HeuristicOptions.adaptWorlds / adaptMargin / adaptEqual): deepWorlds played only while the decision is close */
  adaptWorlds?: 'decision' | 'race';
  adaptMargin?: number;
  adaptEqual?: number;
  /** REVIEW_2026-12-03 B2 (HeuristicOptions.ownWorld): one rollout world from the bot's own random stream */
  ownWorld?: boolean;
  /** research 2026-12-09 (HeuristicOptions.memSeen / memCounter / memSold): the rival's hand re-dealt by the match memory the runner passes (fromSpec's `memory`); 0 = off */
  memSeen?: number;
  memCounter?: number;
  memSold?: number;
  /** research 2026-12-09 (HeuristicOptions.drawAhead / drawAheadMargin): the two best rollouts played one turn further over stratified draws; 0 = off */
  drawAhead?: number;
  drawAheadMargin?: number;
  drawAheadTurns?: number;
  /** 'default' = DEFAULT_PROFILES, 'best' = BEST_PROFILES (tuned), or an explicit profile table */
  profiles?: 'default' | 'best' | Record<string, Record<string, number>>;
}
/**
 * A tier's settings as a spec: the same settings, with a whole weight set written as its changes from DEFAULT_WEIGHTS
 * (so `hard` is exactly `hard+{"weights":{…HARD_WEIGHT_CHANGES}}` over the settings without weights, and a spec's
 * `weightSet` still applies under them: specWeights merges DEFAULT_WEIGHTS, the named set, then `weights`).
 */
function settingsSpec(s: Readonly<TierSettings>): AgentSpec {
  const { weights, ...rest } = s;
  if (!weights) return { ...rest };
  const changes: Record<string, number> = {};
  for (const [k, v] of Object.entries(weights)) if (v !== (DEFAULT_WEIGHTS as unknown as Record<string, number>)[k]) changes[k] = v;
  return Object.keys(changes).length ? { ...rest, weights: changes } : { ...rest };
}
const specsOf = <K extends string>(t: Readonly<Record<K, Readonly<TierSettings>>>) => Object.fromEntries(Object.entries<Readonly<TierSettings>>(t).map(([k, v]) => [k, settingsSpec(v)])) as Record<K, AgentSpec>;

/** Each tier's settings as a spec: TIER_SETTINGS (src/ai/tiers.ts), the one source makeTierBot builds from too. */
export const TIER_SPECS: Readonly<Record<Tier, AgentSpec>> = specsOf(TIER_SETTINGS);
/** Hard's settings as a spec (reaction rollouts 3, sell lookahead 3, the plain mulligan, no card impact; no matchup profiles since SIM_VERSION 12; the CPF weights, payEngine, freeCallFirst and drawAhead 2 since SIM_VERSION 14; modeFix since 15; D6W3 since 16: deep 6, deepWorlds 3, clampDeep, where v15 was deep 3 in one world, `hard+{"deep":3,"deepWorlds":0,"clampDeep":false}`). */
export const HARD_SPEC: AgentSpec = TIER_SPECS.hard;

/** The named bots that are not tiers as specs: VARIANT_SETTINGS (src/ai/tiers.ts), which makeTierBot builds from too. */
export const VARIANT_SPECS: Readonly<Record<Variant, AgentSpec>> = specsOf(VARIANT_SETTINGS);

/**
 * A named bot's spec with overrides (`hard+{json}`): the override's keys replace the base's, except `weights`, where two
 * objects merge (so `hard+{"weights":{"x":1}}` keeps Hard's own weight changes and adds x). A named set given as
 * `weights` (a string) replaces them.
 */
export function mergeSpec(base: AgentSpec, over: AgentSpec): AgentSpec {
  const both = typeof base.weights === 'object' && typeof over.weights === 'object';
  return both ? { ...base, ...over, weights: { ...(base.weights as Record<string, number>), ...(over.weights as Record<string, number>) } } : { ...base, ...over };
}
/** "Hard (main-phase rollouts only)": Hard's spec with no reaction rollouts and no sell lookahead (bot name `hard-main`). */
export const HARD_MAIN_SPEC: AgentSpec = VARIANT_SPECS['hard-main'];

/** The weights a spec names (undefined = the bot's default, DEFAULT_WEIGHTS). */
export function specWeights(spec: AgentSpec): EvalWeights | undefined {
  const named = typeof spec.weights === 'string' ? spec.weights : spec.weightSet;
  const over = typeof spec.weights === 'object' ? spec.weights : undefined;
  if (!named && !over) return undefined;
  return { ...DEFAULT_WEIGHTS, ...(named ? weightSet(named) : {}), ...(over ?? {}) } as EvalWeights;
}

export function fromSpec(spec: AgentSpec, seed: number, memory?: MatchMemory | null): HeuristicAgent {
  return new HeuristicAgent({ lookahead: spec.lookahead ?? true, weights: specWeights(spec), noise: spec.noise ?? 0.15, seed, deep: spec.deep ?? 0, impact: spec.impact ?? 0, impactSell: spec.impactSell, impactCards: spec.impactCards, deepAttacks: spec.deepAttacks ?? 0, sellLookahead: spec.sellLookahead ?? 0, sellHoldCut: spec.sellHoldCut ?? 0, holdTrick: spec.holdTrick ?? 0, holdEngine: spec.holdEngine ?? 0, engineGear: spec.engineGear ?? 0, payEngine: spec.payEngine ?? false, freeCallFirst: spec.freeCallFirst ?? false, comboTricks: spec.comboTricks ?? false, sellHorizon: spec.sellHorizon ?? 0, sellLeaf: spec.sellLeaf ?? 0, sellLeafSim: spec.sellLeafSim ?? 0, sellIdle: spec.sellIdle ?? 0, sellIdleMin: spec.sellIdleMin, engineFade: spec.engineFade ?? false, engineLive: spec.engineLive ?? false, sellLeafEngine: spec.sellLeafEngine ?? 0, sellHorizonGate: spec.sellHorizonGate ?? false, deepReactions: spec.deepReactions ?? 0, rolloutWins: spec.rolloutWins ?? false, deepWorlds: spec.deepWorlds ?? 0, sellSearch: spec.sellSearch ?? false, sellEddieByStage: spec.sellEddieByStage ?? null, turnPlan: spec.turnPlan ?? 0, turnPlanNodes: spec.turnPlanNodes, turnPlanBeam: spec.turnPlanBeam, mulligan: spec.mulligan, easyGuard: spec.easyGuard, readyTricks: spec.readyTricks, fastTricks: spec.fastTricks, equipSolo: spec.equipSolo, modeFix: spec.modeFix, clampDeep: spec.clampDeep, adaptWorlds: spec.adaptWorlds, adaptMargin: spec.adaptMargin, adaptEqual: spec.adaptEqual, ownWorld: spec.ownWorld, memSeen: spec.memSeen, memCounter: spec.memCounter, memSold: spec.memSold, matchMemory: memory ?? null, drawAhead: spec.drawAhead, drawAheadMargin: spec.drawAheadMargin, drawAheadTurns: spec.drawAheadTurns, profiles: spec.profiles === 'default' ? DEFAULT_PROFILES : spec.profiles === 'best' ? BEST_PROFILES : (spec.profiles as any) ?? null });
}

