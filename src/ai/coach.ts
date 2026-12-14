// Coach: turns the advisor bot's decision into human advice (why, alternatives, matchup plan, deck tips, warnings).
import { Game, other } from '../engine/engine';
import { CARD_BY_ID } from '../engine/cards';
import type { Action, Agent, Decision, GameState, Gig, Opt, PlayerId, Reaction } from '../engine/types';
import { activeSteer, holdCredit, obtainableOf, packageFacts, partnerName, seatPackages, steerValue, steerWants, type PackageFacts, type SteerKind } from './packages';
import { HeuristicAgent, standardError, worldValue, type DecisionScores, type ScoredOption } from './heuristic';
import { makeWorlds, type World } from './playOut';
import { BEST_PROFILES, PLAN_TEXT, type ProfileKey } from './archetype';
import { clampPlayOut, DEFAULT_WEIGHTS, GIG_SWING, planFor, seatArchetype } from './eval';
import { handFeatures } from './mulligan';
import { behindText, coachTablesOf, gapFigure, gapSize, optionName, tablesSourceWords, type CoachTables } from '../lib/coachWords';
import type { GigPlan } from './knowledge';
import { CARD_TAG_POLICY } from './heuristic';
import { BEST_GIGS, CHECK_GIGS, fixedTerms, MISTAKE_GIGS, withinNoise } from '../lib/gameReview';
import type { SynergyRole } from '../content/synergies/index';
import { impactBasis, impactDeckName, topImpactCards } from './impact';
import { liftGate, liftLabel, type SeatLift } from './packageLift';
import { effectGate, effectLabel, type SeatEffects } from './packageEffect';
import analysisSummary from '../data/analysis/summary.json';
import type { AnalysisSummary } from '../lib/telemetrySlices';
// the card table's bot and simulator version by name, so the workers bundle those two keys only
import { bot as impactBot, simVersion as impactSimVersion } from '../data/impact.json';

/**
 * Shared worlds the coach scores every candidate in (HeuristicOptions.deepWorlds; also the worlds of its sell comparison,
 * of its reactions and of an on-demand score of your move), so every gap it reports has a paired standard error.
 * Chosen 2026-11-12 by response time (docs/IMPROVEMENT_BACKLOG.md INFO-1): one thread in Node, 171 main-phase and
 * reaction decisions of Medium-vs-Hard games, the previous coach (12 candidates, one world each, reactions over 3) took
 * 29 ms mean (p90 70, max 181); 6 candidates over 6 worlds 126 ms mean (p90 287, max 610); 8 over 6, 146 ms (p90 347).
 */
export const COACH_WORLDS = 6;
/**
 * Coach configuration — chosen by scripts/coach-eval.ts (see reports/coach-eval-latest.md), then shared worlds (INFO-1).
 * `mulligan: 'plain'`: the keep rule Hard uses since SIM_VERSION 6, without the card-impact keep (measured 48.9% against
 * no impact, docs/BOT_TOOLKIT.md §5), so the coach does not teach a keep that measured worse.
 * No matchup profiles since SIM_VERSION 12, as Medium and Hard (src/ai/tiers.ts): the coach chooses with DEFAULT_WEIGHTS
 * for every matchup, and its play-out bots (which inherit its profiles) play as the oracle's do. Its matchup plan text
 * (PLAN_TEXT, read by archetype) is advice, not a weight, and stays.
 */
export const COACH_CONFIG = {
  impact: 40,
  deep: 6,
  deepWorlds: COACH_WORLDS,
  sellLookahead: 3,
  deepReactions: COACH_WORLDS,
  mulligan: 'plain' as const,
  /**
   * The grade scale (REVIEW_2026-11-25 C4): every play-out the coach makes is also scored as the Game review's oracle
   * scores it (src/ai/reviewer.ts: `DEFAULT_WEIGHTS`, no matchup profile, no 1-ply offset or Call bonus, clamped to
   * ±playOutClamp), and its grades, gaps and alternatives read those values, so a coach Gig is the review's Gig exactly
   * (the play-out bots are the oracle's). Until SIM_VERSION 12 the coach chose with matchup-profiled weights, so dividing
   * by the profiled `gig` would have equalled only the Gig term. It still chooses with its 1-ply offset and Call bonus
   * (`w`, `v`), which the grade scale leaves out.
   */
  gradeWeights: DEFAULT_WEIGHTS,
  /** its main-phase rollouts clamped as its reactions and grades are, so the pick and its grade read clamped means (C5) */
  clampDeep: true,
};
/**
 * The coach's sell advice breaks near-ties (within 0.05 Gigs, well inside what the alternatives call a "close call") toward
 * keeping a scarce piece of the player's own package (HeuristicOptions.sellKeepScarce). Bots never set it.
 */
export const COACH_SELL_KEEP_GIGS = 0.05;
/** The coach before the review-driven refinement (kept for comparisons). */
export const COACH_CONFIG_V1 = { profiles: BEST_PROFILES, impact: 40, deep: 12 };

export function makeCoach(rolloutPool?: import('./playoutPool').RolloutPool) {
  return new HeuristicAgent({ name: 'Coach', ...COACH_CONFIG, sellKeepScarce: COACH_SELL_KEEP_GIGS * GIG_SWING, rolloutPool });
}

/** Evaluation points → "Gig swing". */
const gigs = (delta: number) => delta / GIG_SWING;

/**
 * Decisions the coach advises on. Not 'pay' (which Eddie or Legend pays a cost) or 'order' (which of your pending
 * effects resolves next): bots never get them, so the coach has no view.
 */
export function coachAdvises(d: Decision): boolean {
  return d.kind !== 'pay' && d.kind !== 'order';
}

/** Decisions worth asking the coach about: one it advises on, with a choice to make (a one-option decision is forced). */
export function coachWorthAsking(d: Decision): boolean {
  return coachAdvises(d) && d.options.length >= 2;
}

/** One option the coach valued, as plain data: its value, and its value in each shared world when there were several. */
export interface GradedOption {
  /** option index */
  i: number;
  /** evaluation points, on the scale the coach chose on */
  v: number;
  /** the value in each of `GradeBasis.worlds` (constant terms included) */
  w?: number[];
}

/**
 * What the coach valued in this spot, so any move you make can be graded on the same scale and in the same worlds
 * (gradeMove; a move it did not value is scored afterwards by scoreMoveRequest). Absent when a rule decided (a target,
 * a mode, the mulligan, a sell with nothing to compare).
 */
export interface GradeBasis {
  kind: 'main' | 'sell' | 'reaction';
  opts: GradedOption[];
  worlds?: World[];
}

export interface Advice {
  index: number;
  why: string;
  /**
   * Other options the coach weighed, best first: `gap` in words ("close call", "−0.4 Gigs"), `gapGigs` the value given up
   * (≥ 0), `close` when it is within the noise of the coach's pick (see isClose), `se` the paired standard error in Gigs.
   */
  alternatives: { index: number; label: string; gap: string; gapGigs: number; close?: boolean; se?: number }[];
  grade?: GradeBasis;
}

/**
 * A scored option as plain data on the grade scale: each world's value as the Game review's oracle scores it
 * (ScoredOption.g, COACH_CONFIG.gradeWeights), else (an agent without gradeWeights) its value with its constant terms,
 * clamped; without worlds, its value.
 */
function gradedOf(o: ScoredOption): GradedOption {
  if (o.g?.length) return { i: o.i, v: o.g.reduce((a, x) => a + x, 0) / o.g.length, w: [...o.g] };
  if (!o.w) return { i: o.i, v: o.v };
  const w = o.w.map((_, k) => clampPlayOut(worldValue(o, k)));
  return { i: o.i, v: w.reduce((a, x) => a + x, 0) / w.length, w };
}

/** The coach's scores as plain data, on the grade scale (gradedOf), so grades, gaps and alternatives use one scale. */
function basisOf(s: DecisionScores | null): GradeBasis | undefined {
  if (!s || !s.opts.length) return undefined;
  return { kind: s.kind, opts: s.opts.map(gradedOf), ...(s.worlds ? { worlds: s.worlds } : {}) };
}

/** Gap (Gigs) between the coach's pick `best` and option `o`, with the paired standard error when both have the same worlds. */
function gapOf(best: GradedOption, o: GradedOption): { gap: number; se?: number } {
  const gap = gigs(best.v - o.v);
  if (!best.w || !o.w || best.w.length !== o.w.length || best.w.length < 2) return { gap };
  return { gap, se: gigs(standardError(o.w.map((x, k) => x - best.w![k]))) };
}

/**
 * A gap is a close call when it is under CLOSE_GIGS, or within 2 paired standard errors of the coach's pick; a gap that
 * is about the same in every world (paired SE under 1 point: fixed evaluation terms, not measured, COACH-14) is given a typical SE, so it
 * is a close call up to 0.5 Gigs. The Game review's own noise test (src/lib/gameReview.ts withinNoise), so the coach
 * and the review always agree.
 */
export function isClose(gap: number, se?: number): boolean {
  return withinNoise(gap, se);
}

/**
 * The run the coach's card tables come from: src/data/impact.json is cut from the breeder's card table for one simulator
 * version and bot (scripts/build-impact.ts, since 2026-11-24, REVIEW_2026-11-24 B.2) and names both, so the coach says
 * whose games its card values are (REVIEW_2026-11-24 A.11).
 */
export const COACH_TABLES: CoachTables | undefined = coachTablesOf(impactBot, impactSimVersion);

/**
 * The coach's reason for a sell it chose by rule. The card values include bot-match card impact: say where it comes from
 * (this list's own games, or pooled from other decks when the list has none, and which bot's games under which simulator
 * version), and claim no data when there is none.
 */
export function sellWhy(picked: string, basis: 'own' | 'pooled' | 'none', tables: CoachTables | null | undefined = COACH_TABLES): string {
  const base = `${picked}: one sell a turn is your mana growth, and this is the least valuable card in hand for your deck`;
  return `${base}${valueSource(basis, tables)}.`;
}

/** Where the card values come from, as a parenthesis (empty when there is no bot-match data). */
function valueSource(basis: 'own' | 'pooled' | 'none', tables: CoachTables | null | undefined): string {
  const src = tablesSourceWords(tables);
  if (basis === 'own') return src ? ` (by bot-match telemetry on this list: ${src})` : ' (by bot-match telemetry on this list)';
  if (basis === 'pooled') return ` (card values pooled from bot matches of other decks${src ? `, ${src}` : ''}; this list has none of its own)`;
  return '';
}

/**
 * The reason for a sell the coach chose by playing out the few cards it can best spare (sellLookahead): how it was
 * actually chosen, not "the least valuable card".
 */
export function sellPlayedOutWhy(picked: string, basis: 'own' | 'pooled' | 'none', compared: number, tables: CoachTables | null | undefined = COACH_TABLES): string {
  return `${picked}: one sell a turn is your mana growth. Of the ${compared} cards in hand you can best spare by card value${valueSource(basis, tables)}, selling this one came out best when the coach played each out.`;
}

/**
 * An alternative's tag: "as good" (within BEST_GIGS of the pick, or valued higher on the grade scale: the coach chooses
 * with its 1-ply offset and card impact, so that can happen), "close call", or "−0.4 ± 0.1 Gigs" / "more than 3 Gigs behind". Grades are
 * clamped play-outs (±playOutClamp, at most 30 Gigs apart), so no gap reaches the decided line (DECIDED_GIGS, 125): the
 * "wins or loses the game in the play-outs" wording that used to sit here could never show and is gone (C5).
 */
function altTag(gap: number, se: number | undefined, close: boolean): string {
  if (gap <= BEST_GIGS) return 'as good';
  if (close) return 'close call';
  return behindText(gap, se);
}

/**
 * The best other options the coach valued (main phase, the sells it compared, or reactions), best first, one per name:
 * a move with the same name as the pick (another copy of the same card) or as one already listed is left out.
 */
function alternativesOf(d: Decision, index: number, grade: GradeBasis | undefined, max = 3): Advice['alternatives'] {
  const out: Advice['alternatives'] = [];
  const mine = grade?.opts.find((o) => o.i === index);
  if (!grade || !mine) return out;
  const seen = new Set([d.options[index]?.label]);
  for (const o of [...grade.opts].sort((a, b) => b.v - a.v)) {
    if (out.length >= max) break;
    const raw = d.options[o.i]?.label;
    if (o.i === index || seen.has(raw)) continue;
    seen.add(raw);
    const { gap, se } = gapOf(mine, o);
    const close = isClose(gap, se);
    out.push({ index: o.i, label: optionName(d, o.i), gap: altTag(gap, se, close), gapGigs: Math.max(0, gap), close, ...(se !== undefined ? { se } : {}) });
  }
  return out;
}

/**
 * Why the coach picked `index` over the "do nothing" option `none` (End turn, or No reaction): what it is worth over
 * doing nothing, or, when doing nothing is the pick, what the best other move would cost. `nothing` is how the reason
 * names doing nothing ("ending the turn", "no reaction"). Null when the scores needed are missing.
 */
function vsNothingWhy(d: Decision, index: number, none: number, grade: GradeBasis | undefined, nothing: string): string | null {
  const pick = grade?.opts.find((o) => o.i === index);
  if (!grade || !pick) return null;
  const name = optionName(d, index);
  const pickLabel = d.options[index]?.label;
  if (index === none) {
    const other = [...grade.opts].sort((a, b) => b.v - a.v).find((o) => o.i !== index && d.options[o.i]?.label !== pickLabel);
    if (!other) return `${name}: nothing else here is worth doing.`;
    const otherName = optionName(d, other.i);
    const { gap, se } = gapOf(pick, other);
    if (isClose(gap, se)) {
      if (gap < CLOSE_GIGS) return `${name}: about as good as the best other move, ${otherName}; either is fine.`;
      if (fixedTerms(se)) return `${name}: the coach leans this way over ${otherName} (${behindText(gap)}), but the play-outs all give about the same difference, so it comes from fixed terms of its evaluation, not from the play-outs: too little to call.`;
      return `${name}: the coach leans this way, but against ${otherName} it is too noisy to call (${behindText(gap, se)}; its play-outs disagree).`;
    }
    return `${name}: nothing else scores better. The best other move, ${otherName}, comes out ${gapSize(gap) === 'figure' ? 'about ' : ''}${gapFigure(gap)} behind.`;
  }
  const base = grade.opts.find((o) => o.i === none);
  if (!base) {
    const next = alternativesOf(d, index, grade, 1)[0];
    return next ? `${name} — the best of the moves the coach weighed (next: ${next.label}, ${next.gap}).` : `${name} — the best of the moves the coach weighed.`;
  }
  const delta = gigs(pick.v - base.v);
  if (delta >= 0.05) return `${name} — worth ${gapSize(delta) === 'figure' ? 'about ' : ''}${gapFigure(delta)} more than ${nothing}.`;
  const next = alternativesOf(d, index, grade, 3).find((a) => a.index !== none);
  return `${name} — about as good as ${nothing}${next ? `, and ahead of ${next.label} (${next.gap})` : ''}; the coach leans this way.`;
}

/**
 * The mulligan in words: what the coach's keep rule (the plain rule the bots use, src/ai/mulligan.ts) looks at, and what
 * this hand has. `mulligan`: the coach's pick.
 */
export function mulliganWhy(g: Game, p: PlayerId, mulligan: boolean): string {
  const f = handFeatures(g, p);
  const rule = 'The coach keeps a hand with at least one Unit costing 4 or less, three cards costing 4 or less and a card it can sell, so it can play on curve and sell for Eddies.';
  if (!mulligan) {
    const n = (k: number, one: string, many: string) => `${k} ${k === 1 ? one : many}`;
    return `Keep: this hand has ${n(f.cheapUnits, 'Unit', 'Units')} costing 4 or less, ${n(f.cheap, 'card', 'cards')} costing 4 or less and ${n(f.sellable, 'card', 'cards')} it can sell. ${rule}`;
  }
  const missing: string[] = [];
  if (f.cheapUnits < 1) missing.push('no Unit costing 4 or less');
  if (f.cheap < 3) missing.push(`only ${f.cheap} card${f.cheap === 1 ? '' : 's'} costing 4 or less`);
  if (f.sellable < 1) missing.push('nothing it can sell');
  return `Mulligan: this hand has ${missing.join(', ')}. ${rule}`;
}

/** The dominant Gig plan trait in plain words, for a reason sentence. */
function planWant(plan: GigPlan): string {
  const entries: [string, number][] = [
    ['high Gig values', plan.high],
    ['low Gig values', plan.low],
    ['Gig value pairs', plan.pairs],
    ['diverse Gig values', plan.diverse],
    ['an even and an odd Gig', plan.parity],
    ['an even Street Cred', plan.credEven],
    ['an odd Street Cred', plan.credOdd],
    ['a d20', plan.d20],
  ];
  entries.sort((a, b) => b[1] - a[1]);
  if (entries[0][1] < 0.1) return 'a balanced Gig spread';
  return entries[0][0];
}

function gigWhy(g: Game, d: Decision, index: number): string {
  const p = d.player;
  const opt = d.options[index];
  if (!opt || opt.gig === undefined) return '';
  const name = opt.label;
  const myPlan = planFor(g, p, p);
  if (d.tag === 'rollIn') {
    const x = g.gig(opt.gig);
    const wantSmall = myPlan.low > myPlan.high + 0.2;
    return `Roll in the d${x.sides}: your deck wants ${wantSmall ? 'low Gig values, so a smaller die gives better odds' : 'high Gig values, so a bigger die reaches higher'}.`;
  }
  if (d.tag === 'steal') {
    const x = g.gig(opt.gig);
    return `Steal the d${x.sides} (value ${x.value}): taking it improves your Gig plan the most.`;
  }
  if (d.tag === 'swapGive') return `Give up ${name}: swapping this Gig produces the best plan improvement.`;
  if (d.tag === 'swapTake') return `Take ${name}: this is the best Gig to receive in the swap.`;
  if (d.intent === 'harm') return `${name}: disrupts the rival's Gig plan the most.`;
  return `${name}: best fit for your deck's Gig plan (wants ${planWant(myPlan)}).`;
}

function gigValueWhy(g: Game, d: Decision, index: number): string {
  const p = d.player;
  const opt = d.options[index];
  if (!opt) return '';
  if (opt.gig !== undefined && opt.n !== undefined) {
    const myPlan = planFor(g, p, p);
    return `Set the Gig to ${opt.n}: best fit for your deck's plan (wants ${planWant(myPlan)}).`;
  }
  if (opt.key === 'none') return 'Leave the Gig as it is: changing it would not improve the plan.';
  return '';
}

function unitWhy(g: Game, d: Decision, index: number): string {
  const p = d.player;
  const opt = d.options[index];
  if (!opt) return '';
  if (opt.uid === undefined) {
    if (opt.key === 'none') return 'Skip: no good target here.';
    return '';
  }
  const c = g.c(opt.uid);
  const name = g.name(opt.uid);
  const mine = c.controller === p;
  if (d.tag === 'equip') return `Equip ${name}: ${c.lag ? 'it just entered and can use the boost' : c.spent ? 'it is spent and least at risk' : 'it is ready and can use the boost in combat'}.`;
  if (d.tag === 'call') return c.known ? `Call ${name}: it is the most valuable face-down Legend you know.` : `Call ${name}: a blind pick among your face-down Legends.`;
  if (d.tag === 'adrenaline' || d.tag === 'lagAttack') return `Choose ${name}: a lagging Unit with ${g.power(c)} power that could not otherwise attack this turn.`;
  if (d.tag === 'bottomdeckOwn') return `Give up ${name}: it is the least valuable of your Units.`;
  if (d.intent === 'harm' || (!mine && d.intent !== 'help')) return `Target ${name}: ${!mine ? `the rival's most threatening Unit (${g.power(c)} power${!c.spent ? ', ready' : ''})` : 'the least valuable of your own Units'}.`;
  const att = g.s.attack;
  if (att && (att.attacker === opt.uid || att.targetUnit === opt.uid)) return `Choose ${name}: it is in the current fight.`;
  return `Choose ${name}: your ${c.spent ? 'spent' : 'ready'} Unit with ${g.power(c)} power.`;
}

function cardWhy(g: Game, d: Decision, index: number): string {
  const opt = d.options[index];
  if (!opt) return '';
  if (opt.uid === undefined) {
    if (opt.key === 'none') return 'Skip: none of the choices are worth it.';
    return '';
  }
  const c = g.c(opt.uid);
  const name = g.name(opt.uid);
  const policy = CARD_TAG_POLICY[d.tag ?? ''] ?? (d.intent === 'harm' ? 'target' : 'take');
  if (policy === 'blind') return `${name}: a blind pick.`;
  if (policy === 'take') return `Take ${name}: it is the highest-value card among the choices.`;
  if (policy === 'giveUp') return `Give up ${name}: it is the lowest-value card you can spare.`;
  const mine = c.controller === d.player;
  if (!mine) return `Target ${name}: the rival's most valuable card among the choices.`;
  return `${name}: the best available choice by card value.`;
}

/** `modeFix`: the coach's bot uses HeuristicOptions.modeFix, so "can't be defeated" is never explained as removal (audit M7). */
function modeWhy(g: Game, d: Decision, index: number, modeFix = false): string {
  const p = d.player;
  const opt = d.options[index];
  if (!opt) return '';
  const label = opt.label;
  if (d.tag === 'cardType') return `Name "${label}": it is the most common card type left in your deck.`;
  if (d.tag === 'foolOnTheHill') {
    return /^Trash/.test(label)
      ? `Trash: the revealed cards are worth more than average draws, so denying them hurts the rival.`
      : `Add to hand: the revealed cards are not worth more than average draws.`;
  }
  if (d.tag === 'rivalChoice') return `${label}: the weakest effect for the rival's purposes.`;
  const rivalUnits = g.units(other(p));
  if (/defeat|bottom-deck/i.test(label) && !(modeFix && /can't be defeated/i.test(label)) && rivalUnits.length) return `${label}: removes a rival Unit from the board.`;
  if (/Draw \d/i.test(label)) return `${label}: card advantage is the priority here.`;
  if (/can't attack/i.test(label) && rivalUnits.some((u) => !u.spent)) return `${label}: shuts down ready rival Units.`;
  if (/can't be defeated/i.test(label) && g.s.attack) return `${label}: protects your Unit in the current fight.`;
  return `${label}: the strongest effect for the board right now.`;
}

/**
 * `lift`: the measured lift of the deciding seat's packages (packageLift.ts seatLift; undefined or null = no synergy
 * report, so package notes are worded as unmeasured ideas). `effects`: the seat's paired package measurements
 * (packageEffect.ts seatEffects); when given (null = no file), they gate the package notes instead of the lift.
 */
export async function advise(g: Game, d: Decision, lift?: SeatLift, rolloutPool?: import('./playoutPool').RolloutPool, effects?: SeatEffects): Promise<Advice> {
  const coach = makeCoach(rolloutPool);
  const [index] = await coach.decide(g, d);
  const grade = basisOf(coach.lastScores);
  let why = coach.lastThought;
  const picked = d.options[index]?.action;
  if (d.kind === 'action' && picked?.type === 'sell') {
    // a sell: chosen by playing out the few most sellable cards when there were several, else by card value
    const hand = d.options.map((o) => o.action as Action).flatMap((a) => (a?.type === 'sell' ? [g.c(a.uid).defId] : []));
    const basis = impactBasis(g.P(d.player), hand);
    const name = optionName(d, index);
    why = grade?.kind === 'sell' && grade.opts.length > 1 ? sellPlayedOutWhy(name, basis, grade.opts.length) : sellWhy(name, basis);
  } else if (d.kind === 'action' || d.kind === 'reaction') {
    const none = d.options.findIndex((o) => o.action?.type === (d.kind === 'action' ? 'pass' : 'endReact'));
    const said = vsNothingWhy(d, index, none, grade, d.kind === 'action' ? 'ending the turn' : 'no reaction');
    if (said) why = said;
  } else if (d.kind === 'yesno' && d.tag === 'mulligan') {
    why = mulliganWhy(g, d.player, d.options[index]?.key === 'yes');
  } else if (d.kind === 'gig') {
    why = gigWhy(g, d, index);
  } else if (d.kind === 'gigValue') {
    why = gigValueWhy(g, d, index);
  } else if (d.kind === 'unit') {
    why = unitWhy(g, d, index);
  } else if (d.kind === 'card') {
    why = cardWhy(g, d, index);
  } else if (d.kind === 'mode') {
    why = modeWhy(g, d, index, coach.opts.modeFix);
  }
  // anything still in the bot's raw form (scored without the values above): plain words
  const m = why.match(/^(.*?) \((?:eval|projected) (-?[\d.]+) vs (?:pass )?(-?[\d.]+)\)$/);
  if (m) {
    const diff = gigs(+m[2] - +m[3]);
    const label = optionName({ kind: d.kind, options: [{ label: m[1] }] }, 0);
    why = `${label} — ${Math.abs(diff) < 0.05 ? 'about as good as doing nothing' : diff > 0 ? `saves ${gapSize(diff) === 'figure' ? 'about ' : ''}${gapFigure(diff)} compared with doing nothing` : 'the least bad option here'}.`;
  }
  const alternatives = alternativesOf(d, index, grade);
  const notes = packageNotes(g, d, index, lift, effects);
  const tie = coach.lastSellKeep;
  if (tie) notes.unshift(sellTieNote(g, d.player, tie));
  if (notes.length) why = [why, ...notes].filter(Boolean).join(' ');
  return { index, why, alternatives, ...(grade ? { grade } : {}) };
}

/** "Sell A or B: about as good (within 0.05 Gigs); keep B, your only payoff for X left." */
function sellTieNote(g: Game, p: PlayerId, t: { kept: string; sold: string }): string {
  const facts = packageFacts(g, p, seatPackages(g, p));
  const f = facts.find((x) => x.pkg.roles.has(t.kept) && holdCredit([x], t.kept) >= 0.25);
  const why = f ? scarcityText(f, t.kept) : 'a scarce piece of your deck’s package';
  return `Selling ${cardName(t.sold)} or ${cardName(t.kept)} comes out about the same (within ${COACH_SELL_KEEP_GIGS} Gigs), so keep ${cardName(t.kept)}: it is ${why}.`;
}

const roleWord = (r: SynergyRole) => (r === 'enabler' ? 'enabler' : r === 'payoff' ? 'payoff' : 'piece');
/** The roles that do the same job as a piece of `role` (a `both` card stands in for either half). */
const sameJob = (r: SynergyRole): SynergyRole[] => (r === 'enabler' ? ['enabler', 'both'] : r === 'payoff' ? ['payoff', 'both'] : r === 'both' ? ['enabler', 'payoff', 'both'] : ['piece', 'enabler', 'payoff', 'both']);

/**
 * How scarce a piece is, from the player's own view (hand, play, Legends and deck; the partner-aware view the deck
 * builders use, src/lib/cutRanking.ts): "your only enabler for Low Gigs left", "one of your last two payoffs for …".
 */
export function scarcityText(f: PackageFacts, id: string): string {
  const r = f.pkg.roles.get(id) ?? 'piece';
  const pool = obtainableOf(f);
  const n = sameJob(r).reduce((a, k) => a + pool[k], 0);
  const w = roleWord(r);
  if (n <= 1) return `your only ${w} for ${f.pkg.name} left`;
  if (n === 2) return `one of your last two ${w}s for ${f.pkg.name}`;
  return `one of only ${n} ${w}s for ${f.pkg.name} you can still draw or play`;
}

const cardName = (id: string) => CARD_BY_ID[id]?.displayName ?? id;

/** What an option of a Gig decision leaves as each player's Gigs, when that is known before it resolves (adjust, set, steal). */
function gigsAfter(g: Game, p: PlayerId, d: Decision, o: Opt): { mine: Gig[]; theirs: Gig[] } | null {
  if (o.gig === undefined) return null;
  const mine = g.gigsOf(p);
  const theirs = g.gigsOf(other(p));
  if (d.kind === 'gigValue' && o.n !== undefined) {
    const set = (xs: Gig[]) => xs.map((x) => (x.id === o.gig ? { ...x, value: o.n! } : x));
    return { mine: set(mine), theirs: set(theirs) };
  }
  if (d.kind === 'gig' && d.tag === 'steal') {
    const x = g.gig(o.gig);
    if (x.controller !== other(p)) return null;
    return { mine: [...mine, x], theirs: theirs.filter((y) => y.id !== x.id) };
  }
  return null;
}

/** How an alternative moves away from a steerable quantity, in plain words (only when it is true of that alternative). */
function awayText(k: SteerKind, after: { mine: Gig[]; theirs: Gig[] }): string {
  const cred = (xs: Gig[]) => xs.reduce((a, x) => a + x.value, 0);
  if (k === 'cred-low' && cred(after.mine) >= cred(after.theirs)) return 'would put your Street Cred at or above the rival’s';
  if (k === 'cred-high' && cred(after.mine) <= cred(after.theirs)) return 'would leave your Street Cred at or below the rival’s';
  if (k === 'cred-20' && cred(after.mine) < 20) return 'would leave your Street Cred below 20';
  if (k === 'cred-even' && cred(after.mine) % 2 === 1) return 'would make your Street Cred odd';
  return 'would move away from that';
}

/**
 * How the coach may speak of the player's packages: by the paired measurement of each package in this list when the
 * request carries one (`effects`, packageEffect.ts; REVIEW_2026-11-24 S1), else by the synergy report's lift (INFO-8,
 * packageLift.ts). Either way: 'measured' (named, with what was measured), 'unmeasured' (named as an idea), 'hidden'.
 */
function packageGate(lift: SeatLift | undefined, effects: SeatEffects | undefined) {
  if (effects !== undefined) return { gate: (id: string) => effectGate(effects, id), label: (pkgs: readonly { id: string; name: string }[]) => effectLabel(effects, pkgs) };
  return { gate: (id: string) => liftGate(lift, id), label: (pkgs: readonly { id: string; name: string }[]) => liftLabel(lift, pkgs) };
}

/**
 * The player's own packages the coach may name: those the gate does not hide (with a paired measurement, those whose
 * corrected interval is above 0 and those this list has no row for; with the lift, those whose lift interval is above
 * 0, or all of them without a report).
 */
function speakablePackages(g: Game, p: PlayerId, lift: SeatLift | undefined, effects?: SeatEffects) {
  const { gate } = packageGate(lift, effects);
  return seatPackages(g, p).filter((x) => gate(x.id) !== 'hidden');
}

/** Labels for the packages a note names, each package's label once per advice. */
function labeller(lift: SeatLift | undefined, effects?: SeatEffects) {
  const done = new Set<string>();
  const { label } = packageGate(lift, effects);
  return (pkgs: readonly { id: string; name: string }[]) => label(pkgs.filter((x) => !done.has(x.id) && done.add(x.id)));
}
const withLabel = (note: string, label: string) => (label ? `${note} ${label}` : note);

/**
 * Plain-words notes when a synergy package the player's own list is built around is the reason for the advice
 * (package names come from the catalogue, src/content/synergies): which cards to keep when selling, and what a Gig
 * choice does for a Street Cred or Gig-value package. Empty when the list is built around none. Gated by `lift`
 * (INFO-8): only packages with a measured lift above 0, labelled as an association; with no report, every package,
 * labelled as unmeasured.
 */
export function packageNotes(g: Game, d: Decision, index: number, lift?: SeatLift, effects?: SeatEffects): string[] {
  const p = d.player;
  const pkgs = speakablePackages(g, p, lift, effects);
  if (!pkgs.length) return [];
  const facts = packageFacts(g, p, pkgs);
  const label = labeller(lift, effects);
  const out: string[] = [];
  const opt = d.options[index];
  if (!opt) return out;
  if (d.kind === 'action' && opt.action?.type === 'sell') {
    // selling a scarce piece itself: say what it gives up (the coach rated everything else in hand worse to lose)
    const sold = g.c(opt.action.uid).defId;
    const fs = facts.find((x) => x.pkg.roles.has(sold) && holdCredit([x], sold) >= 0.25);
    const soldPartner = fs && partnerName(g, p, fs, sold);
    if (fs && soldPartner) out.push(withLabel(`Selling ${cardName(sold)} gives up ${scarcityText(fs, sold)} (it pairs with ${soldPartner}); the coach still rates it the card in hand you can best spare right now.`, label([fs.pkg])));
    // name up to two scarce pieces kept in hand (not the card sold), with a partner the player can still get
    const seen = new Set([sold]);
    for (const u of g.P(p).hand) {
      const id = g.c(u).defId;
      if (seen.has(id)) continue;
      seen.add(id);
      const f = facts.find((x) => x.pkg.roles.has(id) && holdCredit([x], id) >= 0.25);
      const partner = f && partnerName(g, p, f, id);
      if (!f || !partner) continue;
      out.push(withLabel(`Keep ${cardName(id)}: it is ${scarcityText(f, id)}, and it pairs with ${partner} in your deck.`, label([f.pkg])));
      if (out.length >= 2) break;
    }
    return out;
  }
  if (d.kind !== 'gig' && d.kind !== 'gigValue') return out;
  const kinds = activeSteer(facts);
  const chosen = gigsAfter(g, p, d, opt);
  if (!kinds.length || !chosen) return out;
  for (const k of kinds) {
    // the coach picks Gigs by its rule (pkgSteer is 0 for bots and coach), so this is a side note, not its reason: it
    // says when another option suits the package better than the pick, and only otherwise names one that moves away
    const v = steerValue(k, chosen.mine, chosen.theirs);
    type Scored = { label: string; v: number; after: { mine: Gig[]; theirs: Gig[] } };
    const others: Scored[] = [];
    d.options.forEach((o, i) => {
      if (i === index) return;
      const after = gigsAfter(g, p, d, o);
      if (after) others.push({ label: o.label, v: steerValue(k, after.mine, after.theirs), after });
    });
    if (!others.length) continue;
    const named = pkgs.filter((x) => x.steer.includes(k));
    const head = `Side note for your deck's package (${named.map((x) => x.name).join(', ')}), which wants ${steerWants(k)}:`;
    const better = others.reduce((a, b) => (b.v > a.v ? b : a));
    const worse = others.reduce((a, b) => (b.v < a.v ? b : a));
    if (better.v > v + 1e-9) out.push(withLabel(`${head} ${better.label} would suit it better than the coach's pick (the coach picks Gigs by its own rule, not by the package).`, label(named)));
    else if (worse.v < v - 1e-9) out.push(withLabel(`${head} the coach's pick suits it as well as any option; ${worse.label} ${awayText(k, worse.after)}.`, label(named)));
  }
  return out;
}

/**
 * Live warnings for a Street Cred package the player's list is built around, while a payoff is in hand or in play.
 * Gated and labelled by `lift` as packageNotes are (INFO-8).
 */
export function packageWarnings(g: Game, p: PlayerId, lift?: SeatLift, effects?: SeatEffects): string[] {
  const pkgs = speakablePackages(g, p, lift, effects);
  if (!pkgs.length) return [];
  const facts = packageFacts(g, p, pkgs);
  const kinds = activeSteer(facts);
  const mine = g.streetCred(p) ?? 0;
  const theirs = g.streetCred(other(p)) ?? 0;
  const label = labeller(lift, effects);
  const named = (k: SteerKind) => pkgs.filter((x) => x.steer.includes(k));
  const names = (k: SteerKind) => named(k).map((x) => x.name).join(', ');
  const out: string[] = [];
  if (kinds.includes('cred-low') && g.P(p).gigs.length && mine >= theirs) out.push(withLabel(`Your Street Cred (${mine}) is not below the rival’s (${theirs}); your deck wants it lower (${names('cred-low')}).`, label(named('cred-low'))));
  if (kinds.includes('cred-high') && mine <= theirs) out.push(withLabel(`Your Street Cred (${mine}) is not above the rival’s (${theirs}); your deck wants it higher (${names('cred-high')}).`, label(named('cred-high'))));
  if (kinds.includes('cred-20') && mine < 20) out.push(withLabel(`Your Street Cred (${mine}) is below 20; your deck wants 20 or more (${names('cred-20')}).`, label(named('cred-20'))));
  return out;
}

/**
 * Everything advise() reads, as plain data, so it can run in a worker (src/sim/coach.worker.ts). The coach depends only
 * on the game state (deck names, cards, Gigs, rng), the decision, and whether engine effects are still pending (with
 * effects pending, lookahead clones refuse, exactly as on the live game). The log and trace are left out: the coach
 * never reads them.
 */
export interface CoachRequest {
  state: GameState;
  decision: Decision;
  pending: { player: PlayerId; label: string }[];
  /** the deciding seat's package lift (INFO-8; packageLift.ts), absent when no synergy report is loaded */
  lift?: SeatLift;
  /** the deciding seat's paired package measurements (packageEffect.ts seatEffects); present, they gate instead of `lift` */
  effects?: SeatEffects;
}

export function coachRequest(g: Game, d: Decision, lift?: SeatLift, effects?: SeatEffects): CoachRequest {
  const { log, trace } = g.s;
  g.s.log = [];
  g.s.trace = undefined;
  try {
    // a snapshot: the live game moves on after the human answers
    const state = structuredClone(g.s);
    if (trace) state.trace = [];
    return { state, decision: structuredClone(d), pending: g.pending.map((x) => ({ player: x.player, label: x.label })), ...(lift ? { lift } : {}), ...(effects !== undefined ? { effects } : {}) };
  } finally {
    g.s.log = log;
    g.s.trace = trace;
  }
}

const noAgent: Agent = {
  name: 'none',
  decide: () => Promise.reject(new Error('the coach position has no agents')),
};

/** The game of a serialised position (its own copy of the state: the request can be reused). */
function rebuild(q: CoachRequest): Game {
  const g = new Game(structuredClone(q.state), [noAgent, noAgent]);
  g.pending = q.pending.map((x) => ({ ...x, run: async () => undefined }));
  return g;
}

/** advise() for a serialised position: rebuilds the game and asks the same coach. */
export function adviseRequest(q: CoachRequest, rolloutPool?: import('./playoutPool').RolloutPool): Promise<Advice> {
  return advise(rebuild(q), q.decision, q.lift, rolloutPool, q.effects);
}

/** A gap under this many Gigs is a close call whatever its spread (the scorecard's threshold before INFO-1). */
export const CLOSE_GIGS = 0.15;
/**
 * A gap of this many Gigs or more (outside the noise) is a Mistake: the Game review's line (src/lib/gameReview.ts, one
 * definition for both; raised from 0.375 to 1 on 2026-11-25 so that a Mistake marks a measurable cost in win chance).
 */
export { MISTAKE_GIGS };
/**
 * Fresh worlds a costly or wide-close grade is measured again on before it settles (REVIEW_2026-11-25 C1, C2): 16, the
 * Game review's confirmation until 2026-12-03 (since then the review confirms sequentially on up to 32,
 * src/lib/gameReview.ts GAME_REVIEW_CONFIRM; the coach's stays as it was measured and pinned). The coach's six worlds pick its move as the best
 * of several noisy means on the same worlds, so a gap read off them is biased upward (the winner's curse: +0.19 Gigs on
 * average for its Mistakes) and, with every option truly equal, called Slip or worse 10–20% of the time; judged on worlds
 * of its own, the move made against the pick, it is neither.
 */
export const COACH_CONFIRM_WORLDS = 16;
/** The confirmation worlds' fixed seed: the same position and move always get the same confirmation (the coach's cache). */
const CONFIRM_SEED = 0xc0f1;
/**
 * The game was already decided in the coach's play-outs when every option it scored is within this of a won game, or
 * the best is within it of a lost one (grade scale, clamped to ±playOutClamp): the review oracle's line (reviewer.ts
 * DECIDED = 0.75 × playOutClamp), so the decision is "No clear difference" in both.
 */
export const DECIDED_GRADE = 0.75 * DEFAULT_WEIGHTS.playOutClamp;

/**
 * How a move compares with the coach's pick, by value on the grade scale (the Game review oracle's, COACH_CONFIG.gradeWeights):
 *   agree       the coach's own pick (or a move with the same name: another copy of the same card), in a decision the
 *               coach scored (main phase, reactions, or a sell it compared)
 *   best        another move within BEST_GIGS (0.1) of the coach's pick, or valued at least as high
 *   close       a close call: under CLOSE_GIGS behind, or within 2 paired standard errors (counts as handled well)
 *   inaccuracy  behind by more than the noise, under MISTAKE_GIGS (1; shown as Slip)
 *   mistake     behind by MISTAKE_GIGS or more, outside the noise (Mistake, or Blunder from BLUNDER_GIGS, 3)
 *   unclear     no clear difference: every option the coach scored, the move made included, is within the noise of its
 *               pick, or the game was already decided in its play-outs (`decided`): as the review's "No clear difference",
 *               not counted in the scorecard (REVIEW_2026-11-25 C3)
 *   pending     being scored (a move the coach did not value: scoreMoveRequest), or being confirmed (confirmMoveRequest)
 *   unscored    a choice the coach decides by rule and can't value (a target, a mode, a Gig pick, the mulligan),
 *               whether or not it matches the coach's pick ("Same as the coach's pick (not measured)"), or scoring or
 *               its confirmation failed
 * Slip or worse, and a close call of CHECK_GIGS (0.375) or more, are judged on COACH_CONFIRM_WORLDS fresh worlds before they
 * settle (needsConfirm, confirmMoveRequest, gradeConfirmed), so every costly verdict shown is a confirmed one.
 */
export type MoveVerdict = 'agree' | 'best' | 'close' | 'inaccuracy' | 'mistake' | 'unclear' | 'pending' | 'unscored';

export interface MoveGrade {
  turn: number;
  chose: string;
  coach: string;
  /** Gigs given up vs the coach's pick (< 0: the move was valued higher); null when it can't be measured (yet) */
  gap: number | null;
  /** the paired standard error of the gap in Gigs, when both moves were scored in the same worlds */
  se?: number;
  verdict: MoveVerdict;
  /** the verdict was judged on this many fresh worlds (a costly or wide close screen, confirmed) */
  confirmed?: number;
  /** a confirmed grade's screen in the advice's own worlds, before the confirmation replaced it */
  screen?: { verdict: MoveVerdict; gap: number; se?: number };
  /** an `unclear` decision because the game was already decided in the play-outs (not because every option was close) */
  decided?: boolean;
  /**
   * An `unclear` decision's verdict by the gap alone (agree, best, close; a screen when `decided`): what the coach's
   * record keeps as its verdict (with `unclear`), so older readers read the grade as before; the Game review shows it
   * beside your move as "No clear difference" (src/lib/gameReview.ts CoachSaid, src/lib/reviewWords.ts saidText)
   */
  band?: MoveVerdict;
  /**
   * Why a choice is not measured: a mulligan (graded by neither the coach nor, soon, the Game review: its play-outs can't
   * tell keeping from mulliganing apart, REVIEW_2026-11-25 R3), a Gig value the coach decides by rule but the Game review
   * grades, or a confirmation that did not finish
   */
  notMeasured?: 'mulligan' | 'gig' | 'check';
}

/** Verdicts that cost something (Slip, Mistake, Blunder): always confirmed on fresh worlds before they show. */
export const COSTLY_VERDICTS: readonly MoveVerdict[] = ['inaccuracy', 'mistake'];

/** The verdict of a gap below the coach's pick (Gigs) with its paired SE: best, close, inaccuracy or mistake. */
function bandOf(gap: number, se: number | undefined): MoveVerdict {
  return gap <= BEST_GIGS ? 'best' : isClose(gap, se) ? 'close' : gap >= MISTAKE_GIGS ? 'mistake' : 'inaccuracy';
}

/** The scored options of a decision: the advice's, and those scored after the move (`extra`) that the advice lacked. */
function scoredOptions(a: Advice, extra?: readonly GradedOption[]): GradedOption[] {
  const out = new Map<number, GradedOption>();
  for (const o of extra ?? []) out.set(o.i, o);
  for (const o of a.grade?.opts ?? []) if (!out.has(o.i)) out.set(o.i, o);
  return [...out.values()];
}

/** Every option scored is within DECIDED_GRADE of a won game, or the best is within it of a lost one. */
function decidedIn(opts: readonly GradedOption[]): boolean {
  const vs = opts.map((o) => o.v);
  return Math.max(...vs) <= -DECIDED_GRADE || Math.min(...vs) >= DECIDED_GRADE;
}

/**
 * No clear difference (the review's noDifference and its decided check, src/lib/gameReview.ts rateMeasured): the game
 * was already decided in every play-out ('decided'), or every option scored besides the pick is within the noise of it
 * ('noise'). `mine`: the move made's own gap and SE when they come from elsewhere (a confirmation). Null otherwise, or
 * with nothing to compare.
 */
function noClearDifference(a: Advice, opts: readonly GradedOption[], chosen: number, mine?: { gap: number; se?: number }): 'decided' | 'noise' | null {
  const pick = opts.find((o) => o.i === a.index);
  const others = opts.filter((o) => o.i !== a.index);
  if (!pick || !others.length) return null;
  if (decidedIn(opts)) return 'decided';
  const quiet = others.every((o) => {
    const { gap, se } = o.i === chosen && mine ? mine : gapOf(pick, o);
    return isClose(Math.max(0, gap), se);
  });
  return quiet ? 'noise' : null;
}

/** Why a choice the coach decides by rule is not measured, when the words say more than "not measured". */
function ruleWhy(d: Decision): Pick<MoveGrade, 'notMeasured'> {
  if (d.kind === 'yesno' && d.tag === 'mulligan') return { notMeasured: 'mulligan' };
  if (d.kind === 'gigValue') return { notMeasured: 'gig' };
  return {};
}

/**
 * Grade a human decision against the coach's advice for the same spot, by value on the grade scale: the move's own score
 * in the coach's worlds (from the advice, or `extra` from scoreMoveRequest), not its place in the shortlist. A move the
 * coach did not value in a decision it can score is 'pending' until scored (`extra` undefined); once scoring has run
 * (`extra` given, empty if it failed) a move still without a value is 'unscored'. Agreeing with a choice the coach had no
 * scores for measures nothing, so it is 'unscored' too, never 'agree'. A decision with no clear difference is 'unclear'
 * (noClearDifference), the move made the pick or not; a grade needsConfirm flags is returned as its screen, never as
 * 'unclear' (the confirmation decides: gradeConfirmed), unless the game was already decided in every play-out. `chose` and `coach` are the names the board shows
 * (src/lib/coachWords.ts optionName: End turn, No reaction, Keep hand / Mulligan).
 */
export function gradeMove(d: Decision, chosen: number, a: Advice, turn: number, extra?: readonly GradedOption[]): MoveGrade {
  const chose = optionName(d, chosen);
  const coach = optionName(d, a.index);
  const same = chosen === a.index || (d.options[chosen] !== undefined && d.options[chosen].label === d.options[a.index]?.label);
  if (same && !a.grade) return { turn, chose, coach, gap: null, verdict: 'unscored', ...ruleWhy(d) };
  const opts = scoredOptions(a, extra);
  const best = opts.find((o) => o.i === a.index);
  const mine = same ? best : opts.find((o) => o.i === chosen);
  if (same && !best) return { turn, chose, coach, gap: 0, verdict: 'agree' };
  if (!best || !mine) return { turn, chose, coach, gap: null, verdict: scorable(d) && extra === undefined ? 'pending' : 'unscored', ...(scorable(d) ? {} : ruleWhy(d)) };
  const { gap, se } = same ? { gap: 0, se: undefined } : gapOf(best, mine);
  const out: MoveGrade = { turn, chose, coach, gap, ...(se !== undefined ? { se } : {}), verdict: same ? 'agree' : bandOf(gap, se) };
  // a game already decided in every play-out: nothing to confirm (the review neither confirms nor counts it)
  if (opts.length > 1 && decidedIn(opts)) return { ...out, verdict: 'unclear', decided: true, band: out.verdict };
  if (needsConfirm(out)) return out;
  const nothing = noClearDifference(a, opts, same ? a.index : chosen);
  return nothing ? { ...out, verdict: 'unclear', band: out.verdict, ...(nothing === 'decided' ? { decided: true } : {}) } : out;
}

/**
 * A screened grade that is confirmed on fresh worlds before it settles, as the Game review confirms (src/lib/gameReview.ts
 * confirmFlag): Slip or worse, or a close call of CHECK_GIGS (0.375 Gigs) or more (54% of those were 0.375-Gig "Mistakes"
 * on 48 worlds). Kept at the old Mistake line when that was raised (2026-11-25): the six-world Slips are what the
 * confirmation keeps honest, and it costs 0.1–0.2 s a move.
 */
export function needsConfirm(gr: MoveGrade): boolean {
  if (gr.confirmed || gr.gap === null) return false;
  return COSTLY_VERDICTS.includes(gr.verdict) || (gr.verdict === 'close' && gr.gap >= CHECK_GIGS);
}

/**
 * The grade of a flagged move from its confirmation (`fresh`: the coach's pick and the move made on COACH_CONFIRM_WORLDS
 * fresh worlds, confirmMoveRequest): the gap, its paired SE and the verdict come from those worlds alone, so the pick's
 * winner's curse is gone; `screen` keeps what the advice's worlds said. A confirmed move inside the noise is then 'unclear'
 * when every other option scored was too. Without both values (the check failed) the move is not measured.
 */
export function gradeConfirmed(chosen: number, a: Advice, screen: MoveGrade, fresh: readonly GradedOption[], extra?: readonly GradedOption[]): MoveGrade {
  const best = fresh.find((o) => o.i === a.index);
  const mine = fresh.find((o) => o.i === chosen);
  const base = { turn: screen.turn, chose: screen.chose, coach: screen.coach };
  if (!best || !mine || !best.w || !mine.w) return { ...base, gap: null, verdict: 'unscored', notMeasured: 'check' };
  const { gap, se } = gapOf(best, mine);
  const out: MoveGrade = {
    ...base,
    gap,
    ...(se !== undefined ? { se } : {}),
    verdict: bandOf(gap, se),
    confirmed: best.w.length,
    screen: { verdict: screen.verdict, gap: screen.gap ?? 0, ...(screen.se !== undefined ? { se: screen.se } : {}) },
  };
  if (COSTLY_VERDICTS.includes(out.verdict)) return out;
  const nothing = noClearDifference(a, scoredOptions(a, extra), chosen, { gap, se });
  return nothing ? { ...out, verdict: 'unclear', band: out.verdict, ...(nothing === 'decided' ? { decided: true } : {}) } : out;
}

/** Decisions whose every option the coach can value by rollout: main-phase actions and reactions. */
export const scorable = (d: Decision) => d.kind === 'action' || d.kind === 'reaction';

/** Everything scoreMoveRequest needs: the snapshot the advice was made from, the move made, and the coach's own scores. */
export interface ScoreRequest {
  req: CoachRequest;
  chosen: number;
  coach: number;
  grade?: GradeBasis;
}

/** Options `idx` of a scorable decision valued by the coach in `worlds`, on the grade scale. */
async function valueIn(q: CoachRequest, idx: number[], worlds: World[], rolloutPool?: import('./playoutPool').RolloutPool): Promise<GradedOption[]> {
  const g = rebuild(q);
  const d = q.decision;
  const coach = makeCoach(rolloutPool);
  const vals =
    d.kind === 'reaction'
      ? await coach.valueReaction(g, d.player, d.options.map((o) => o.action as Reaction), idx, worlds)
      : await coach.valueMain(g, d.player, d.options.map((o) => o.action as Action), idx, worlds);
  return vals.map(gradedOf);
}

/** Shared worlds from a fixed seed (a linear congruential stream, as the bots' own). */
function seededWorlds(n: number, seed: number): World[] {
  let s = seed;
  return makeWorlds(n, () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296));
}

/**
 * Score your move in the worlds the coach's advice used, after you made it (the advice is computed before you move, so
 * a move it did not roll out is valued on demand, off the board's thread). When the advice has no worlds for its own
 * pick (it sold by rule, or had one option to roll out), both moves are scored in COACH_WORLDS fresh shared worlds.
 * Returns the scored options (yours, and the coach's when it was rescored), on the grade scale.
 */
export async function scoreMoveRequest(q: ScoreRequest, rolloutPool?: import('./playoutPool').RolloutPool): Promise<GradedOption[]> {
  if (!scorable(q.req.decision)) return [];
  const pick = q.grade?.opts.find((o) => o.i === q.coach);
  const reuse = q.grade?.worlds && pick?.w && pick.w.length === q.grade.worlds.length;
  const worlds = reuse ? q.grade!.worlds! : seededWorlds(COACH_WORLDS, 0x5eed);
  return valueIn(q.req, reuse ? [q.chosen] : [q.coach, q.chosen], worlds, rolloutPool);
}

/** What confirmMoveRequest needs: the snapshot the advice was made from, the move made and the coach's pick. */
export interface ConfirmRequest {
  req: CoachRequest;
  chosen: number;
  coach: number;
}

/**
 * The confirmation of a flagged grade (needsConfirm): the coach's pick and the move made played out on
 * COACH_CONFIRM_WORLDS fresh shared worlds (a fixed seed of their own, so the same position and move always get the same
 * answer), on the grade scale. About 32 play-outs, 0.1–0.2 s in the coach worker. gradeConfirmed reads them.
 */
export async function confirmMoveRequest(q: ConfirmRequest, rolloutPool?: import('./playoutPool').RolloutPool): Promise<GradedOption[]> {
  if (!scorable(q.req.decision)) return [];
  return valueIn(q.req, [q.coach, q.chosen], seededWorlds(COACH_CONFIRM_WORLDS, CONFIRM_SEED), rolloutPool);
}

/**
 * A move graded to the end, as the Play page does it step by step (src/lib/coachGrading.ts): the screen (gradeMove), the
 * move scored when the advice did not value it, and a flagged grade confirmed. For the command line and scripts
 * (src/lib/gameRecord/coachCompare.ts); `score` and `confirm` default to the functions above, on this thread.
 */
export async function gradeFully(
  q: CoachRequest,
  chosen: number,
  a: Advice,
  turn: number,
  run: { score?: (s: ScoreRequest) => Promise<GradedOption[]>; confirm?: (c: ConfirmRequest) => Promise<GradedOption[]> } = {},
): Promise<{ grade: MoveGrade; extra?: GradedOption[]; fresh?: GradedOption[] }> {
  const d = q.decision;
  let grade = gradeMove(d, chosen, a, turn);
  let extra: GradedOption[] | undefined;
  if (grade.verdict === 'pending') {
    extra = await (run.score ?? scoreMoveRequest)({ req: q, chosen, coach: a.index, ...(a.grade ? { grade: a.grade } : {}) }).catch(() => []);
    grade = gradeMove(d, chosen, a, turn, extra);
  }
  if (!needsConfirm(grade)) return { grade, ...(extra ? { extra } : {}) };
  const fresh = await (run.confirm ?? confirmMoveRequest)({ req: q, chosen, coach: a.index }).catch(() => []);
  return { grade: gradeConfirmed(chosen, a, grade, fresh, extra), ...(extra ? { extra } : {}), fresh };
}

/** Static matchup plan + deck tips for the human player (p = 0). */
export function matchupTips(g: Game, p: PlayerId = 0): string[] {
  const me = seatArchetype(g, p);
  const opp = seatArchetype(g, other(p));
  const tips: string[] = [`**Plan (${me} vs ${opp}):** ${PLAN_TEXT[`${me}>${opp}` as ProfileKey]}`];
  const top = topImpactCards(g.P(p), 3).filter((c) => c.iwd > 0.02);
  // an association from pooled bot games (confounded: docs/BOT_TOOLKIT.md §5), so no instruction to keep them
  if (top.length) tips.push(`**Cards most associated with wins** (bot games with this list; an association, not proof that they win): ${top.map((c) => `${CARD_BY_ID[c.id]?.displayName} (+${Math.round(c.iwd * 100)} win-rate points when drawn)`).join(', ')}.`);
  // analysis reports describe one list each: only use the one measured on this list (and on the rival's list)
  const name = impactDeckName(g.P(p));
  const rep = name === null ? undefined : (analysisSummary as unknown as AnalysisSummary).decks.find((r) => r.deck === name);
  const t4 = rep?.tempo4;
  if (t4 && t4.leadN >= 20 && t4.behindN >= 20 && Number.isFinite(t4.leadWr) && Number.isFinite(t4.behindWr))
    tips.push(`**Tempo:** this deck wins ${Math.round(t4.leadWr * 100)}% when ahead on Gigs after its 4th turn and ${Math.round(t4.behindWr * 100)}% when behind.`);
  const oppName = impactDeckName(g.P(other(p)));
  const mu = oppName === null ? undefined : rep?.matchups.find((m) => m.opp === oppName);
  if (mu && mu.games >= 10) tips.push(`**This matchup in bot testing:** ${Math.round(mu.wr * 100)}% over ${mu.games} games (on the play ${Math.round(mu.wrFirst * 100)}%, on the draw ${Math.round(mu.wrSecond * 100)}%).`);
  return tips;
}

/** Live warnings about the board (cheap; recomputed each decision). `lift` or `effects` gates the package warnings. */
export function boardWarnings(g: Game, p: PlayerId = 0, lift?: SeatLift, effects?: SeatEffects): string[] {
  const r = other(p);
  const out: string[] = [];
  const rivalUnits = g.units(r);
  const threat = rivalUnits.reduce((a, c) => a + g.stealCount(c), 0);
  const myBlockers = g.units(p).filter((c) => !c.spent && g.hasKw(c, 'blocker')).length;
  if (threat > 0) out.push(`Rival can steal up to ${threat} Gig${threat > 1 ? 's' : ''} next turn${myBlockers ? ` (you have ${myBlockers} ready blocker${myBlockers > 1 ? 's' : ''})` : ''}.`);
  const rivalBlockers = rivalUnits.filter((c) => !c.spent && g.hasKw(c, 'blocker')).length;
  if (rivalBlockers) out.push(`Rival has ${rivalBlockers} ready blocker${rivalBlockers > 1 ? 's' : ''} — Gig attacks can be redirected.`);
  const mine = g.P(p).gigs.length;
  const theirs = g.P(r).gigs.length;
  if (theirs >= 6) out.push(`Rival is at ${theirs} Gigs — one steal from winning at the start of their turn.`);
  else if (mine >= 6) out.push(`You are at ${mine} Gigs — keep them safe to win at the start of your turn.`);
  if (g.s.overtime) out.push('Overtime: 7 Gigs wins immediately.');
  out.push(...packageWarnings(g, p, lift, effects));
  return out;
}
