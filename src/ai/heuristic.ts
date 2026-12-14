// Lookahead bot. Main-phase actions: clone the game, play the action out (sub-choices by the
// fast policy), and score the result with evaluate(). Reactions: clone, apply the reaction, then
// play the attack out (no further reactions) and score the result. Sub-choices (targets, gigs, modes,
// discards) use knowledge-driven heuristics.
import { GameOverSignal, other, type Game } from '../engine/engine';
import type { Action, Agent, CardInst, Decision, Gig, Opt, PlayerId, Reaction } from '../engine/types';
import { DEFAULT_WEIGHTS, evaluate, planFor, seatArchetype, planScore, unitValue, usesPackages, withoutPackages, type EvalWeights } from './eval';
import { makeWorlds, playOut, playOutValue, playTurns, type World } from './playOut';
import { cardValue, fixedCardValue, isFreeCallGear, isSpendTriggerGear } from './knowledge';
import { CARDS } from '../engine/cards';
import { activeSteer, handHoldCredit, holdCredit, packageFacts, seatPackages, steerCredit, type SteerKind } from './packages';
import { nextRandom, shuffleInPlace } from '../engine/rng';
import { memoryPrior, type MatchMemory } from './matchMemory';
import { applyProfile, type Archetype, type Profiles } from './archetype';
import { cardImpact } from './impact';
import { planTurn } from './turnPlan';
import type { MulliganRule } from './mulligan';
import { HAND_2026_10 } from './weightSets';
import { MAX_SCORED_OPTIONS, type ScoreRecord } from '../engine/telemetry';

/**
 * The fast policy's weights: the hand-tuned set the evaluation used until SIM_VERSION 6. The fast policy (Easy, and the
 * sub-choices and reaction clones inside every lookahead) compares unit values with fixed thresholds written in those
 * units (a block worth making under 25, an attack worth 12 + the target), so it keeps them when DEFAULT_WEIGHTS moved to
 * the fitted set; the switch-on was measured with exactly this split (docs/IMPROVEMENT_BACKLOG.md WP-D1, 2026-11-12).
 */
export const FAST_WEIGHTS: EvalWeights = HAND_2026_10;


/**
 * How the bot treats each `chooseCard` tag used by the engine and the card scripts (read from the scripts, not from
 * prompt text):
 *   take     — the chosen card is gained or played (search, recursion, free plays, moving Gear): pick the best card.
 *   giveUp   — the chosen card is lost (discards, trashing or bottom-decking own cards): pick the least valuable card.
 *   blind    — the choice carries no information for the chooser (looking at an unknown face-down Legend): first option.
 *   target   — removal: on rival cards take the most valuable one, on own cards (paying a cost) the least valuable.
 * Unknown tags fall back to the intent: harm → target, otherwise take.
 */
export const CARD_TAG_POLICY: Record<string, 'take' | 'giveUp' | 'blind' | 'target'> = {
  search: 'take', // searchTop / millAndTake / Three Mouths / The Heist / Hacked Corpo / V Streetkid / Screw / Meredith Stout
  playFromTrash: 'take', // Alt Cunningham (Legend)
  freePlay: 'take', // Lizzy Wizzy
  playFree: 'take', // We Gotta Live Together, Yorinobu, River Ward, The Relic, Viktor Vektor
  moveGear: 'take', // Gear to move onto a friendly Unit
  discard: 'giveUp', // Game.discard (own or rival-forced) and Alt Cunningham's discard-to-prevent-a-steal
  trash: 'giveUp', // River Ward: trash 1 of the top 2 of your deck
  bottom: 'giveUp',
  bottomdeck: 'giveUp',
  look: 'blind', // Kiroshi Optics: look at a face-down Legend
  defeat: 'target', // Detonate
  defeatGear: 'target', // Heywood Ripperdoc (harm), Dum Dum / Gilded Maton (friendly Gear as a cost)
  discardForNothing: 'target', // Placide with no rival Unit: an optional discard that gains nothing (intent harm: declined)
};

export interface HeuristicOptions {
  name?: string;
  lookahead?: boolean; // false = fast rule-based policy (used inside clones)
  weights?: EvalWeights;
  /** randomness 0..1 added to scores to diversify play (0 = deterministic) */
  noise?: number;
  /** max candidate actions to simulate per decision */
  maxCandidates?: number;
  /** turn-rollout depth: re-score the top N candidates by playing out the rest of the turn and the rival's reply */
  deep?: number;
  /** matchup play-style profiles (weight multipliers by my/rival archetype); null disables */
  profiles?: Profiles | null;
  /** weight of statistical card impact (telemetry IWD) in sell/discard/search/mulligan decisions; 0 = off */
  impact?: number;
  /**
   * INFO-3 (measuring each use of card impact on its own): the impact weight in the sell ranking only. Default: `impact`,
   * exactly as before. (The mulligan use is switched off with `mulligan: 'plain'`.)
   */
  impactSell?: number;
  /** INFO-3: the impact weight in card choices (discard, search, take, target) only. Default: `impact`, exactly as before. */
  impactCards?: number;
  /** deep mode: also roll out the best N attack options, even if the 1-ply screen ranks them below the top `deep` */
  deepAttacks?: number;
  /** compare the N most sellable cards by rollout (or 1-ply) instead of always selling the lowest-scored one; 0 = off */
  sellLookahead?: number;
  /** deep mode: choose reactions (blocks, reaction calls/programs) by rolling the attack and both turns out, N rollouts each */
  deepReactions?: number;
  /**
   * sell lookahead only: a near-tie margin (eval points) within which the sell comparison keeps a scarce piece of the
   * player's own package (hold credit ¼ or more, src/ai/packages.ts) and sells another card instead. 0 = off: every bot
   * (results unchanged); the coach sets it (src/ai/coach.ts) so its advice breaks near-ties toward keeping the piece.
   */
  sellKeepScarce?: number;
  /**
   * REVIEW_2026-11-24 C.4 (B3, scarce package pieces sold). Sell lookahead only (sellLookahead > 1, one play-out or one
   * step per compared card, no shared worlds): each compared sell's value gets this weight (evaluation points per unit
   * of hold credit) × the hold credit of the seller's own hand where the play-out stops (`handHoldCredit` in
   * src/ai/packages.ts, which counts the trash for packages whose condition reads it). The cut's evaluation counts a card
   * in hand by number only, so without it a scarce piece kept is worth no more than any card. Only the deciding seat's
   * own packages; the play-out bots get nothing. 0 (default) = off, exactly as before.
   */
  sellHoldCut?: number;
  /**
   * REVIEW_2026-12-09 (sells of cards worth more kept). Keep credit, in the sell ranking's own units (the static keep score:
   * `cardValue` ± castability), for a trick the seat can still use on the rival's coming turn: a Quick Program whose own
   * play condition holds, whose cost the seat can pay after this sell, while the rival has a Unit (an attack, so a
   * reaction window, is likely). The rollouts that compare the most sellable cards stop after the rival's turn and count a
   * card in hand by number only, so they break most sells by this order. 0 (default) = off, exactly as before.
   */
  holdTrick?: number;
  /**
   * The same for a Gear that pays off each time its host is spent (`isSpendTriggerGear`: draw, Gig adjust, a free Call)
   * while the seat has a host for it and can pay for it by next turn; a Gear whose payoff is a free Call counts only while
   * the seat has a face-down Legend. 0 (default) = off, exactly as before.
   */
  holdEngine?: number;
  /**
   * REVIEW_2026-12-09 round 2 (playing spend-trigger Gear): the evaluation's `engineGear` weight (eval.ts engineGearTerm:
   * this many points per spend-trigger Gear equipped on a Unit or a face-up Legend, a free-Call Gear only while a Legend it
   * could Call is face-down), so the 1-ply screen, the rollouts' leaves and the play-out bots see an equipped engine. 0
   * (default) = the weights as given, exactly as before.
   */
  engineGear?: number;
  /**
   * REVIEW_2026-12-09 round 2: this bot chooses its payment sources (`choosesPayment`) and spends first a ready face-up
   * Legend carrying a spend-trigger Gear whose payoff is live (a free-Call Gear only while a Call is still possible this
   * turn, and never to pay for a Call), so the Gear triggers on every payment instead of only once the Eddies run out;
   * otherwise the automatic order. Passed to its play-out bots. false (default) = automatic payment, exactly as before.
   */
  payEngine?: boolean;
  /**
   * REVIEW_2026-12-09 round 2: main phase, no paid Call is a candidate while a free Call is coming this turn: a free-Call
   * Gear (Arasaka Emergency Radioport) on a Unit that can attack now, or (with payEngine) on a ready face-up Legend while
   * something can be paid for, with a face-down Legend it could Call. Passed to its play-out bots. false (default) = off.
   */
  freeCallFirst?: boolean;
  /**
   * REVIEW_2026-12-09 round 2 (tricks played before an attack: Synapse Burnout, Appetite for Destruction, ...): in the
   * 1-ply screen a Program played from hand while p has an attack also gets the gain it adds to p's best attack: the
   * best attack's one-step value after the Program, less the Program's own value, less the best attack's gain now (never
   * below 0). The screen otherwise sees a pump that counts only while fighting as a card spent for nothing, so it is never
   * rolled out. The deep rollouts still decide among the top candidates. false (default) = off.
   */
  comboTricks?: boolean;
  /**
   * REVIEW_2026-12-09 round 2 (the sell comparison ties). Sell lookahead by rollout only (sellLookahead > 1, deep > 0, one
   * world): each compared sell's play-out runs this many more turns of the seller's own (its next turn, 1-ply, as the
   * rival's) before it is scored, so a kept card has the chance to be played. 0 (default) = off, exactly as before.
   */
  sellHorizon?: number;
  /**
   * REVIEW_2026-12-09 round 2. Sell lookahead by rollout only: each compared sell's value gets this weight × the seller's
   * hand at the cut, each card valued by what it could still do (`handUseValue`: castable soon, a usable trick, a
   * spend-trigger Gear with a host), so a comparison the play-out ties is broken by the kept cards' use, not by the
   * static order. 0 (default) = off, exactly as before.
   */
  sellLeaf?: number;
  /**
   * REVIEW_2026-12-09 round 2. Sell lookahead by rollout only: each compared sell's value gets this weight × what the
   * seller's kept Programs and Gear would do on its coming turn where the play-out stops (`handPlayValue`: in a copy
   * started into that turn, each card's best one-step gain from playing it, at least 0, added up). 0 (default) = off.
   */
  sellLeafSim?: number;
  /**
   * REVIEW_2026-12-09 round 2 (whether to sell). When set, the bot does not sell while the Eddie it would gain has no use
   * this turn or next: it holds at least `sellIdleMin` Eddies and its ready Eddies already pay for every other card in
   * hand (costs added up) plus a Call while a face-down Legend is left, with this many to spare (for next turn's draw).
   * 0 (default) = off: the rule sells below 9 Eddies, as before.
   */
  sellIdle?: number;
  /** sellIdle only: the fewest Eddies at which a sell may be skipped. */
  sellIdleMin?: number;
  /**
   * Round 2 integration (with engineGear): the engine credit scaled by the turns left (EvalWeights.engineGearFade: full
   * through 3 Gigs of the leading seat, 0 at 7). false (default) = flat, as engineGear alone.
   */
  engineFade?: boolean;
  /**
   * Round 2 integration (with engineGear): the engine credit counts a Gear on a Unit only while that Unit could attack
   * next turn, a host spent every turn (EvalWeights.engineGearLive). false (default) = every host counts.
   */
  engineLive?: boolean;
  /**
   * Round 2 integration. Sell lookahead by rollout only: each compared sell's value gets this weight per spend-trigger Gear
   * still in the seller's hand at the cut that it could equip on its coming turn (cost within its Eddies + 1, a host on
   * the field or a face-up Legend; a free-Call Gear only with a face-down Legend left; `engineInHand`). 0 (default) = off.
   */
  sellLeafEngine?: number;
  /**
   * Round 2 integration (with sellHorizon): the longer play-out only in a sell comparison where one of the compared cards
   * is a Quick Program or a spend-trigger Gear (the cards the horizon is for); every other comparison as before. false
   * (default) = sellHorizon in every comparison.
   */
  sellHorizonGate?: boolean;
  /**
   * BOT-1. Deep rollouts and deep reactions score the start-of-turn win the play-out stops just before (the seat about
   * to begin its turn holding 7+ Gigs, `nextStartResult` in playOut.ts) as a won or lost game, and main-phase rollouts
   * are clamped to ±playOutClamp like reactions. false (default) = the play-out scoring before BOT-1, exactly.
   */
  rolloutWins?: boolean;
  /**
   * BOT-2. Deep mode: score every rolled-out main-phase candidate as the mean over this many worlds (hidden-information
   * deal, dice, play-out bots' seeds) shared by all candidates, as deep reactions do. 0 or 1 (default) = one rollout per
   * candidate in the game's own random state, exactly as before.
   */
  deepWorlds?: number;
  /**
   * BOT-4. Deep mode: when the sell rule would sell, roll out "don't sell this turn" against the two most sellable cards
   * (the same rollout as deep candidates, over shared worlds when deepWorlds > 1) and take the best; after choosing not
   * to sell, the bot doesn't sell again that turn. Takes precedence over sellLookahead. false (default) = the rule
   * decides whether to sell, exactly as before. Needs deep > 0 (ignored otherwise).
   */
  sellSearch?: boolean;
  /**
   * sellSearch only: the value of the Eddie a sell gains, by game stage (turn counter 1–4, 5–9, 10+, as `stageOf` in
   * src/analysis/evalCalibration.ts), in evaluation points. Each sell's rollout value gets (this value − the weights'
   * `eddie`) added, so the comparison with "don't sell" counts that Eddie at its stage value (INFO-4's stage fit: 177 /
   * 38 / −16). null (default) = the weights' `eddie` throughout, exactly as before.
   */
  sellEddieByStage?: readonly [number, number, number] | null;
  /** Internal (sellSearch's "don't sell" play-outs): never sell on this turn number. -1 (default) = off. */
  noSellTurn?: number;
  /**
   * BOT-5. Main phase: value each candidate by the best sequence of our own actions for the rest of this turn that starts
   * with it, searched up to this many actions deep (src/ai/turnPlan.ts), instead of by the position right after it. The
   * deep rollouts (deep > 0) then re-score the top candidates as before. 0 or 1 (default) = the 1-ply screen, exactly as before.
   */
  turnPlan?: number;
  /** turnPlan: most nodes (clone + action) searched per decision (default 120) */
  turnPlanNodes?: number;
  /** turnPlan: positions expanded per level from depth 3 on (default 3) */
  turnPlanBeam?: number;
  /**
   * BOT-6. The opening-hand rule (src/ai/mulligan.ts): 'rule' (default) = the rule every bot used before, exactly;
   * 'plain' drops the card-impact keep (2+ high-impact cards), which only bots with `impact` use.
   */
  mulligan?: MulliganRule;
  /**
   * BOT-F (Easy only, set by tierAgent('easy')): the fast main phase skips a Program that would do nothing (played in a
   * clone, the position is no better than losing the card and nothing new lasts). Never set on clone agents.
   */
  easyGuard?: boolean;
  seed?: number;
  /**
   * C.2 (docs/REVIEW_2026-11-24.md B1), part (a): the evaluation's `readyTrick` and `readyCall` weights, both set to this
   * (src/ai/eval.ts readyTrickTerm: a ready payment source kept for a Quick Program in hand or a reaction Call is worth
   * this much, only up to the cost of what could be cast on the rival's coming turn). The bot's rollout and reaction
   * play-out bots read the same weights. 0 or absent (default) = the weights as given, exactly as before; to measure the
   * Programs alone, leave this off and set `readyTrick` in the weights.
   */
  readyTricks?: number;
  /**
   * C.2 (docs/REVIEW_2026-11-24.md B1), part (b): the fast agents of every one-step projection (simulate(), the 1-ply
   * reaction's clones, turnPlan) and of this bot's rollout and reaction play-out bots also play a Quick Program or a
   * quick ability in a reaction window when the one-step resolve Medium uses (clone, play it, let the attack finish with
   * no further reactions, evaluate) values it 0.5 above the fast rule's own choice, so an attack into a trick is not
   * valued as if there were none. The bot's own reactions are unchanged (Medium and Hard already value tricks), and so
   * is live Easy: its tier does not set this (a fast bot with it set plays its own reactions that way too). false
   * (default) = exactly as before.
   */
  fastTricks?: boolean;
  /**
   * REVIEW_2026-12-06 (docs/REVIEW_2026-12-06-video-notes.md, idea 5): when a Gear is equipped and one of its targets is a
   * face-up Legend in the Legends area that has Go Solo and whose Go Solo this player could pay next turn (its Go Solo cost
   * at most the player's Eddies plus Legends), equip that Legend instead of the usual Unit. Sub-choice rule of the live bot
   * only. false (default) = exactly as before.
   */
  equipSolo?: boolean;
  /**
   * Bot audit 2026-12-13 (modefix-with-calls.patch; no tier sets it): the effect-mode rule (chooseModeOpt's label
   * scores) with its misfires fixed: "can't be defeated" is protection, not removal, and is worth nothing with no
   * friendly Unit; "+N power" needs a friendly Unit; a power-0 clause needs a rival Unit with power 0; the rival's pick
   * (Gunpoint Diplomacy) is scored from the card controller's side; "Draw N" with fewer than N cards left scores below
   * everything; and a Legend's Call outside an attack takes Draw 1 over its other mode (REVIEW_2026-11-26 K2, measured on
   * SIM_VERSION 13). This bot's own play-out bots (the deciding seat's fast agents and rollout bots) use the same rule;
   * the rival seat's do not. false (default) = exactly as before.
   */
  modeFix?: boolean;
  /** Internal (fastTricks): the weights a fast agent values a trick with; set by fastAgents() from its parent's weights. */
  trickWeights?: EvalWeights | null;
  /**
   * Skip the explanations of a main-phase or reaction decision (lastThought, lastAlternatives, lastScores), which only
   * readers outside play use: telemetry, the coach, the reviewer, the Play page. Set on the bots a deep rollout or deep
   * reaction makes for its play-out clones (rolloutMove, reactionWorld), which nothing reads; building the strings and
   * lists draws no random number and changes nothing, so the choices are the same. false (default) = build them.
   */
  quiet?: boolean;
  /**
   * Gain 9. A pool of Web Workers that runs rollout tasks in parallel (the coach in the browser).
   * When set, deep rollouts, sell comparison and deep reactions distribute their world evaluations
   * across the pool instead of running them one by one. Never set on Node or on clone agents.
   */
  rolloutPool?: import('./playoutPool').RolloutPool | undefined;
  /**
   * Observe-only (the coach, src/ai/coach.ts, REVIEW_2026-11-25 C4): also score every deep play-out (main-phase rollouts,
   * sells compared by rollout, deep reactions, valueMain / valueReaction) with these weights, clamped to ±playOutClamp,
   * with no 1-ply offset and no Call bonus: the Game review oracle's scale (src/ai/reviewer.ts), into ScoredOption.g. The
   * same play-out is scored twice, so it costs nothing and never changes a choice. null (default) = off.
   */
  gradeWeights?: EvalWeights | null;
  /**
   * The coach: main-phase rollouts clamped to ±playOutClamp, as reactions and the grades are, without the start-of-turn
   * wins `rolloutWins` adds (REVIEW_2026-11-25 C5: the pick was made on unclamped means and graded on clamped ones).
   * false (default) = as before; no bot sets it.
   */
  clampDeep?: boolean;
  /**
   * Adaptive worlds (REVIEW_2026-12-03 B1, a cheaper `deepWorlds`; no tier sets it). deepWorlds > 1 only, and not with a
   * rolloutPool: the deepWorlds worlds are drawn up front exactly as without it (so the bot's random stream does not
   * depend on where it stops), every rolled-out main-phase candidate is played in world 1, and the next world is played
   * only while the decision is close. After k worlds, a candidate is settled against the leader (the best mean so far,
   * offsets included) when it trails by more than adaptMargin / √k, or (adaptEqual > 0, from 2 worlds on) when the two
   * are the same within adaptEqual: |gap| + 2 × the paired SE of the gap < adaptEqual.
   *  - 'decision': stop once every other candidate is settled against the leader, and take the leader;
   *  - 'race': drop each settled candidate and play the rest on; stop when one is left; the best of those left is taken.
   * The sell comparison in shared worlds (sellLookahead with deepWorlds > 1) is raced the same way. Never stopping (an
   * infinite margin, no adaptEqual) chooses exactly as deepWorlds alone. null (default) = off, exactly as before.
   */
  adaptWorlds?: 'decision' | 'race' | null;
  /** adaptWorlds: the margin after one world, in evaluation points (after k worlds, this / √k). Default 80. */
  adaptMargin?: number;
  /** adaptWorlds: the equivalence zone from 2 worlds on, in evaluation points; 0 (default) = none. */
  adaptEqual?: number;
  /**
   * REVIEW_2026-12-03 §2 / B2 ("T2"; no tier sets it). With one rollout per candidate (deepWorlds 0 or 1), the main-phase
   * rollouts and the sell comparison by rollout take their one world from the bot's own random stream (one world per
   * decision, drawn as makeWorlds(1, …), shared by its candidates) instead of the game's live random state, so the
   * decisions of a turn do not all imagine the same rival hand. false (default) = the live random state, exactly as before.
   */
  ownWorld?: boolean;
  /**
   * Research (2026-12-09, match memory; off in every tier): what this seat has seen of its rival's cards in the earlier
   * games of this match (src/ai/matchMemory.ts), handed over by the match runner as plain data; the bot never reads a log
   * or a trace. Only read through memSeen / memCounter / memSold. null (default) = none, as in game 1 or a single game.
   */
  matchMemory?: MatchMemory | null;
  /** With matchMemory: the rival's hand is re-dealt with weight 1 + this × the share of earlier games a card was seen in (hideInfo's `prior`; src/ai/matchMemory.ts memoryPrior). 0 (default) = off. */
  memSeen?: number;
  /** With matchMemory: weight + this × the card's counter plays (from hand on this seat's turn) per earlier game. 0 (default) = off. */
  memCounter?: number;
  /** With matchMemory: weight + this × the card's sells per earlier game (memoryPrior; any weight may be negative). 0 (default) = off. */
  memSold?: number;
  /** Internal: the hand prior a play-out bot of the deciding seat inherits (set from the parent's memory). */
  handPrior?: Readonly<Record<string, number>> | null;
  /**
   * Research (2026-12-09, one turn ahead with draw odds; off in every tier). Deep main phase with one world (Hard): after
   * the rollouts, when the two best candidates are within drawAheadMargin, each of the two is played out in this many
   * more worlds that run on through this seat's own next turn (its draw, main phase and end phase), the draws set by
   * stratified sampling: in world k this seat's next draw and the rival's are the cards at the quantiles (k + U) / K of
   * each deck's card distribution (cards in proportion to their copies; U one number from the bot's stream, shared by
   * both candidates). The two are then ranked by that mean (+ 5% of the 1-ply value). 0 (default) = off.
   */
  drawAhead?: number;
  /** drawAhead: the largest gap (evaluation points) between the two best rollouts that is re-scored; 0 = every decision. */
  drawAheadMargin?: number;
  /**
   * drawAhead: the whole turns each draw-odds world plays after the rollout (1, default: this seat's next turn; 2 adds
   * the rival's turn after it; 0: no more turns, only the K worlds with the rival's draw set, to tell the longer
   * horizon from the extra worlds).
   */
  drawAheadTurns?: number;
}

/** One entry of HeuristicAgent.lastAlternatives. */
export interface Alternative {
  index: number;
  label: string;
  /** value relative to passing, on the scale the decision was made on */
  delta: number;
  /** deepWorlds > 1 only: the standard error of this candidate's mean over the worlds */
  se?: number;
  /** deepWorlds > 1 only: the paired standard error (same worlds) of this candidate's value minus the chosen one's; 0 for the chosen one */
  seDiff?: number;
}

/** One option the bot valued in its last decision (HeuristicAgent.lastScores). */
export interface ScoredOption {
  /** option index in the decision */
  i: number;
  /** the value the choice was made on (evaluation points; absolute, not relative to passing) */
  v: number;
  /** main phase: the 1-ply screen value (its noise and Call penalty included) */
  ply?: number;
  /** shared worlds only: the rollout value in each world, before `off` */
  w?: number[];
  /** shared worlds only: added to every world's value to give `v` (5% of the 1-ply value, or a reaction Call's bonus) */
  off?: number;
  /** gradeWeights only: the play-out's value in each world on the grade scale (clamped, no offset) */
  g?: number[];
}

/**
 * Every option the bot valued in its last decision, on the scale it chose on (observe-only: telemetry and the coach's
 * grading read it; nothing in play does). `worlds` are the shared worlds of the rollouts, when there were any.
 */
export interface DecisionScores {
  /** main-phase lookahead, the sell comparison (sellLookahead), or a reaction */
  kind: 'main' | 'sell' | 'reaction';
  /** 'deep': rollouts (main-phase deep, deep reactions, sells compared by rollout); '1ply': one step evaluated */
  scale: 'deep' | '1ply';
  opts: ScoredOption[];
  chosen: number;
  /** deep main phase: every candidate's 1-ply screen value (option index → value) */
  screen?: { i: number; v: number }[];
  worlds?: World[];
  /** the decision these scores belong to */
  d: Decision;
}

/** Value of option `o` in world k (its rollout plus the constant the decision added); `v` without worlds. */
export const worldValue = (o: ScoredOption, k: number): number => (o.w ? o.w[k] + (o.off ?? 0) : o.v);

/**
 * The near-tie rule of HeuristicOptions.sellKeepScarce: when `sell` has hold credit ¼ or more, the compared option within
 * `margin` of the best value with the least hold credit (then the best value) is sold instead; null to keep `sell`.
 */
export function sellTieBreak(sell: number, vals: readonly { uid: number; v: number }[], bestV: number, margin: number, credit: (uid: number) => number): { uid: number; v: number } | null {
  const mine = credit(sell);
  if (margin <= 0 || mine < 0.25) return null;
  const near = vals.filter((x) => x.uid !== sell && x.v >= bestV - margin && credit(x.uid) < mine).sort((a, b) => credit(a.uid) - credit(b.uid) || b.v - a.v);
  return near[0] ?? null;
}

type ResolvedOptions = Omit<Required<HeuristicOptions>, 'rolloutPool'> & { rolloutPool: import('./playoutPool').RolloutPool | undefined };

/** The grade-scale values of a group of play-outs (one world), averaged as the values are; null when not graded. */
const meanOrNull = (xs: number[]) => (xs.length ? xs.reduce((a, x) => a + x, 0) / xs.length : null);

/**
 * A pool batch's values split: one value per task, and each task's grade-scale value when the config asked for them
 * (PlayoutConfig.gradeWeights: the playout worker then answers value, grade value, … for each task in order).
 */
function splitBatch(raw: number[], graded: boolean): { v: number[]; g: number[] | null } {
  if (!graded) return { v: raw, g: null };
  const v: number[] = [];
  const g: number[] = [];
  for (let k = 0; k < raw.length; k += 2) {
    v.push(raw[k]);
    g.push(raw[k + 1]);
  }
  return { v, g };
}

export class HeuristicAgent implements Agent {
  name: string;
  opts: ResolvedOptions;
  private rng: number;
  /** last decision explanation (for UI "why did the bot do that") */
  lastThought = '';
  /** top alternatives of the last main-phase decision: value relative to passing (coach UI) */
  lastAlternatives: Alternative[] = [];
  /** the last sell decision broke a near-tie to keep a scarce package piece (sellKeepScarce): which card, sold instead, and the gap */
  lastSellKeep: { kept: string; sold: string; gap: number } | null = null;
  /** every option valued in the last decision (null when a rule decided it): read by telemetry and the coach, never in play */
  lastScores: DecisionScores | null = null;
  /** the tier this bot was made as (makeTierBot), for telemetry labels; never read in play */
  tier?: string;
  /** sellSearch chose not to sell on this turn of this game state: no further sell that turn */
  private noSellAt: { s: object; turn: number } | null = null;
  /** gradeWeights: the last play-out's value on the grade scale (read right after each awaited rollout; observe-only) */
  private graded = 0;

  /** The bot's random state: read and written by the practice bot worker to keep decisions deterministic across threads. */
  get botRng(): number {
    return this.rng;
  }
  set botRng(v: number) {
    this.rng = v;
  }

  constructor(opts: HeuristicOptions = {}) {
    this.opts = {
      name: opts.name ?? (opts.lookahead === false ? 'Fast bot' : opts.deep ? 'Deep bot' : 'Lookahead bot'),
      lookahead: opts.lookahead ?? true,
      // the fast policy (lookahead off: Easy, clone agents) keeps the hand weights; see FAST_WEIGHTS
      weights: withEngineGear(withReadyTricks(opts.weights ?? (opts.lookahead === false ? FAST_WEIGHTS : DEFAULT_WEIGHTS), opts.readyTricks ?? 0), opts.engineGear ?? 0, opts.engineFade ?? false, opts.engineLive ?? false),
      noise: opts.noise ?? 0,
      maxCandidates: opts.maxCandidates ?? 40,
      deep: opts.deep ?? 0,
      profiles: opts.profiles === undefined ? null : opts.profiles,
      impact: opts.impact ?? 0,
      impactSell: opts.impactSell ?? opts.impact ?? 0,
      impactCards: opts.impactCards ?? opts.impact ?? 0,
      deepAttacks: opts.deepAttacks ?? 0,
      sellLookahead: opts.sellLookahead ?? 0,
      deepReactions: opts.deepReactions ?? 0,
      sellKeepScarce: opts.sellKeepScarce ?? 0,
      sellHoldCut: opts.sellHoldCut ?? 0,
      holdTrick: opts.holdTrick ?? 0,
      holdEngine: opts.holdEngine ?? 0,
      engineGear: opts.engineGear ?? 0,
      payEngine: opts.payEngine ?? false,
      freeCallFirst: opts.freeCallFirst ?? false,
      comboTricks: opts.comboTricks ?? false,
      sellHorizon: opts.sellHorizon ?? 0,
      sellLeaf: opts.sellLeaf ?? 0,
      sellLeafSim: opts.sellLeafSim ?? 0,
      sellIdle: opts.sellIdle ?? 0,
      sellIdleMin: opts.sellIdleMin ?? 5,
      engineFade: opts.engineFade ?? false,
      engineLive: opts.engineLive ?? false,
      sellLeafEngine: opts.sellLeafEngine ?? 0,
      sellHorizonGate: opts.sellHorizonGate ?? false,
      rolloutWins: opts.rolloutWins ?? false,
      deepWorlds: opts.deepWorlds ?? 0,
      sellSearch: opts.sellSearch ?? false,
      sellEddieByStage: opts.sellEddieByStage ?? null,
      noSellTurn: opts.noSellTurn ?? -1,
      turnPlan: opts.turnPlan ?? 0,
      turnPlanNodes: opts.turnPlanNodes ?? 120,
      turnPlanBeam: opts.turnPlanBeam ?? 3,
      mulligan: opts.mulligan ?? 'rule',
      easyGuard: opts.easyGuard ?? false,
      seed: opts.seed ?? 7,
      readyTricks: opts.readyTricks ?? 0,
      fastTricks: opts.fastTricks ?? false,
      equipSolo: opts.equipSolo ?? false,
      modeFix: opts.modeFix ?? false,
      trickWeights: opts.trickWeights ?? null,
      quiet: opts.quiet ?? false,
      rolloutPool: opts.rolloutPool ?? undefined,
      gradeWeights: opts.gradeWeights ?? null,
      clampDeep: opts.clampDeep ?? false,
      adaptWorlds: opts.adaptWorlds ?? null,
      adaptMargin: opts.adaptMargin ?? 80,
      adaptEqual: opts.adaptEqual ?? 0,
      ownWorld: opts.ownWorld ?? false,
      matchMemory: opts.matchMemory ?? null,
      memSeen: opts.memSeen ?? 0,
      memCounter: opts.memCounter ?? 0,
      memSold: opts.memSold ?? 0,
      handPrior: opts.handPrior ?? null,
      drawAhead: opts.drawAhead ?? 0,
      drawAheadMargin: opts.drawAheadMargin ?? 0,
      drawAheadTurns: opts.drawAheadTurns ?? 1,
    };
    this.name = this.opts.name;
    this.rng = this.opts.seed;
    this.prior = memoryPrior(this.opts.matchMemory, this.opts.memSeen, this.opts.memCounter, this.opts.memSold) ?? this.opts.handPrior;
    if (this.opts.payEngine) this.choosesPayment = true;
  }

  /** payEngine: this agent answers 'pay' decisions (Agent.choosesPayment); unset otherwise. */
  choosesPayment?: boolean;

  /** The rival-hand prior of this bot's re-deals (matchMemory with memSeen / memCounter, or a parent's handPrior); null = uniform. */
  private readonly prior: Readonly<Record<string, number>> | null;

  /** hideInfo from p's view, with this bot's hand prior (none by default: exactly hideInfo). */
  private hide(cg: Game, p: PlayerId) {
    hideInfo(cg, p, this.prior);
  }

  /**
   * Read of the matchup: both archetypes from the whole lists (seatArchetype). The rival's is "scouted" from their whole
   * deck, as you would know it after game 1 of a Bo3 or from open decklists. Card-level hidden information is still
   * respected. The same for this agent, a fresh agent on a copy (rollouts), the coach and the reviewer.
   */
  matchupRead(g: Game, p: PlayerId): { me: Archetype; opp: Archetype } {
    return { me: seatArchetype(g, p), opp: seatArchetype(g, other(p)) };
  }
  /** Evaluation weights adjusted for the current matchup. */
  w(g: Game, p: PlayerId): EvalWeights {
    if (!this.opts.profiles) return this.opts.weights;
    const { me, opp } = this.matchupRead(g, p);
    return applyProfile(this.opts.weights, this.opts.profiles, me, opp);
  }

  /**
   * Telemetry (ScoreSource, src/engine/telemetry.ts): the last decision's scores in compact form, when they are for `d`.
   * Read only: it changes nothing and draws no random number.
   */
  decisionScores(d: Decision): ScoreRecord | null {
    return compactScores(this.lastScores, d);
  }

  /** Telemetry label: the tier this bot was made as, or the options that differ from a plain lookahead bot. */
  configLabel(): string {
    if (this.tier) return this.tier;
    const o = this.opts;
    if (!o.lookahead) return 'fast';
    const parts = [o.deep ? `deep${o.deep}` : '1ply'];
    if (o.deepWorlds > 1) parts.push(`w${o.deepWorlds}`);
    if (o.adaptWorlds && o.deepWorlds > 1) parts.push(`${o.adaptWorlds}${o.adaptMargin}${o.adaptEqual ? `eq${o.adaptEqual}` : ''}`);
    if (o.ownWorld && o.deepWorlds <= 1) parts.push('own');
    if (o.deepReactions) parts.push(`rx${o.deepReactions}`);
    if (o.sellLookahead > 1) parts.push(`sell${o.sellLookahead}`);
    if (o.sellHoldCut) parts.push(`hold${o.sellHoldCut}`);
    if (o.holdTrick) parts.push(`htrick${o.holdTrick}`);
    if (o.holdEngine) parts.push(`hengine${o.holdEngine}`);
    if (o.engineGear) parts.push(`egear${o.engineGear}`);
    if (o.payEngine) parts.push('payeng');
    if (o.freeCallFirst) parts.push('freecall');
    if (o.comboTricks) parts.push('combo');
    if (o.sellHorizon) parts.push(`shor${o.sellHorizon}`);
    if (o.engineFade) parts.push('efade');
    if (o.engineLive) parts.push('elive');
    if (o.sellLeafEngine) parts.push(`sleng${o.sellLeafEngine}`);
    if (o.sellHorizonGate) parts.push('shgate');
    if (o.impact) parts.push(`imp${o.impact}`);
    if (o.profiles) parts.push('prof');
    if (o.noise) parts.push(`noise${o.noise}`);
    if (o.readyTricks) parts.push(`ready${o.readyTricks}`);
    if (o.fastTricks) parts.push('ftricks');
    if (o.equipSolo) parts.push('esolo');
    if (o.modeFix) parts.push('modefix');
    if (o.memSeen) parts.push(`mseen${o.memSeen}`);
    if (o.memCounter) parts.push(`mctr${o.memCounter}`);
    if (o.memSold) parts.push(`msold${o.memSold}`);
    if (o.drawAhead) parts.push(`dahead${o.drawAhead}${o.drawAheadMargin ? `m${o.drawAheadMargin}` : ''}${o.drawAheadTurns !== 1 ? `t${o.drawAheadTurns}` : ''}`);
    return parts.join(' ');
  }

  private rand() {
    this.rng = (this.rng * 1664525 + 1013904223) >>> 0;
    return this.rng / 4294967296;
  }

  /**
   * Copy another agent's decision state (random stream, a planned Gig swap), so this agent decides the
   * next decision exactly as `o` would with this agent's options. Used to count the decisions a weight changes
   * (scripts/package-scoring.ts); never in play.
   */
  syncFrom(o: HeuristicAgent) {
    this.rng = o.rng;
    this.pendingSwapTake = o.pendingSwapTake;
    this.noSellAt = o.noSellAt;
  }

  /**
   * The agents of a lookahead clone. The deciding seat p keeps its own package weights (it knows its own list); the rival
   * seat gets none (p doesn't know the rival's list). With no package weight set this is exactly the old pair.
   */
  private cloneAgents(p: PlayerId, mk: (w: EvalWeights, seat: PlayerId) => Agent): [Agent, Agent] {
    const own = this.opts.weights;
    const rival = withoutPackages(own); // the same object when no package weight is set
    return [mk(p === 0 ? own : rival, 0), mk(p === 1 ? own : rival, 1)];
  }

  /**
   * The fast agents of simulate() / reaction clones: FAST_WEIGHTS, plus the deciding seat's package weights when set.
   * With fastTricks they also value tricks in reaction windows, with this bot's weights (the rival seat's without packages).
   * With modeFix the deciding seat's fast agent uses the same mode rule (the rival seat's keeps the old one).
   */
  private fastAgents(p: PlayerId): [Agent, Agent] {
    const pair = this.fastAgentsTricks(p);
    if (this.opts.modeFix) (pair[p] as HeuristicAgent).opts.modeFix = true;
    return pair;
  }

  private fastAgentsTricks(p: PlayerId): [Agent, Agent] {
    if (!this.opts.fastTricks) return this.fastAgentsPlain(p);
    const pair = this.fastAgentsPlain(p) as [HeuristicAgent, HeuristicAgent];
    const tw = this.opts.trickWeights ?? this.opts.weights;
    const mk = (seat: PlayerId) => new HeuristicAgent({ lookahead: false, weights: pair[seat].opts.weights, fastTricks: true, trickWeights: seat === p ? tw : withoutPackages(tw) });
    return [mk(0), mk(1)];
  }

  private fastAgentsPlain(p: PlayerId): [Agent, Agent] {
    if (!usesPackages(this.opts.weights) && !usesPackages(FAST_WEIGHTS)) return [new HeuristicAgent({ lookahead: false, weights: FAST_WEIGHTS }), new HeuristicAgent({ lookahead: false, weights: FAST_WEIGHTS })];
    const own: EvalWeights = { ...FAST_WEIGHTS, pkgHold: this.opts.weights.pkgHold, pkgAssembly: this.opts.weights.pkgAssembly, pkgSteer: this.opts.weights.pkgSteer, pkgProtect: this.opts.weights.pkgProtect };
    const rival = withoutPackages(FAST_WEIGHTS);
    return [new HeuristicAgent({ lookahead: false, weights: p === 0 ? own : rival }), new HeuristicAgent({ lookahead: false, weights: p === 1 ? own : rival })];
  }

  /**
   * The round-2 play options a play-out bot inherits (payEngine, freeCallFirst), the mode rule (modeFix), and the hand
   * prior (match memory), only for the deciding seat's own bot; none when off.
   */
  private playExtras(own: boolean): Pick<HeuristicOptions, 'payEngine' | 'freeCallFirst' | 'modeFix' | 'handPrior'> {
    if (!own) return {};
    const out: Pick<HeuristicOptions, 'payEngine' | 'freeCallFirst' | 'modeFix' | 'handPrior'> = {};
    if (this.opts.payEngine || this.opts.freeCallFirst) {
      out.payEngine = this.opts.payEngine;
      out.freeCallFirst = this.opts.freeCallFirst;
    }
    if (this.opts.modeFix) out.modeFix = true;
    if (this.prior) out.handPrior = this.prior;
    return out;
  }

  /** Package facts for seat p, or null when no package weight counts for this agent or p's list is built around none. */
  private pkgFacts(g: Game, p: PlayerId) {
    if (!usesPackages(this.opts.weights)) return null;
    const pkgs = seatPackages(g, p);
    return pkgs.length ? packageFacts(g, p, pkgs) : null;
  }

  /** The steering kinds that count for p now (pkgSteer set, a payoff available), or null. */
  private steerKinds(g: Game, p: PlayerId): SteerKind[] | null {
    if (this.opts.weights.pkgSteer === 0) return null;
    const f = this.pkgFacts(g, p);
    const k = f ? activeSteer(f) : [];
    return k.length ? k : null;
  }

  /** pkgSteer in the Gig plan's units (the Gig sub-choices compare plan scores). */
  private steerInPlanUnits(): number {
    return this.opts.weights.pkgSteer / (this.opts.weights.plan || 1);
  }

  async decide(g: Game, d: Decision): Promise<number[]> {
    this.lastScores = null;
    // explanations describe the latest main-phase action or reaction (sub-choices keep the move that caused them)
    if (d.kind === 'action' || d.kind === 'reaction') {
      this.lastThought = '';
      this.lastAlternatives = [];
    }
    switch (d.kind) {
      case 'action':
        return [await this.chooseMain(g, d)];
      case 'reaction':
        return [await this.chooseReaction(g, d)];
      case 'yesno':
        return [this.yesNo(g, d) ? 0 : 1];
      case 'unit':
        return [this.chooseUnitOpt(g, d)];
      case 'card':
        return [this.chooseCardOpt(g, d)];
      case 'gig':
        return [this.chooseGigOpt(g, d)];
      case 'gigValue':
        return [this.chooseGigValue(g, d)];
      case 'mode':
        return [this.chooseModeOpt(g, d)];
      case 'pay':
        return [this.opts.payEngine ? this.choosePay(g, d) : 0];
      default:
        if (d.max > 1) return d.options.map((_, i) => i).slice(0, d.max);
        return [0];
    }
  }

  // ------------------------------------------------------------------ main phase

  /** Which card to sell this turn (or null). Selling is the game's "land drop": do it every turn early. */
  private sellChoice(g: Game, p: PlayerId, actions: Action[]): number | null {
    return this.sellRanking(g, p, actions)[0] ?? null;
  }

  /**
   * sellKeepScarce (the coach only): when the card about to be sold is a scarce piece of p's own package and another
   * compared option is within the margin of the best, sell that one instead (the least scarce, then the best value).
   */
  private keepScarce(g: Game, p: PlayerId, sell: number, vals: { uid: number; v: number }[], bestV: number): number {
    const pkgs = seatPackages(g, p);
    if (!pkgs.length) return sell;
    const facts = packageFacts(g, p, pkgs);
    const alt = sellTieBreak(sell, vals, bestV, this.opts.sellKeepScarce, (uid) => holdCredit(facts, g.c(uid).defId));
    if (alt === null) return sell;
    this.lastSellKeep = { kept: g.c(sell).defId, sold: g.c(alt.uid).defId, gap: bestV - alt.v };
    return alt.uid;
  }

  /** The static card value this bot's sells and card choices read: cardValue, or with valueFix Hard's corrected values (fixedCardValue). */
  private cv(id: string): number {
    return this.opts.weights.valueFix ? fixedCardValue(id) : cardValue(id);
  }

  /**
   * sellState (REVIEW_2026-12-09 attempt C): what a card in hand is worth now, in the keep order's units: a Quick Program
   * the seat could cast on the rival's coming attacks (its play condition holds, its cost payable from Eddies and Legends,
   * the rival has a Unit) +1, a spend-trigger Gear with a host +1, a free-Call Gear with no face-down ARASAKA or {Go Solo}
   * Legend left to Call -1. Times the weight.
   */
  private stateKeep(g: Game, p: PlayerId, c: CardInst): number {
    const d = g.def(c);
    const P = g.P(p);
    if (d.type === 'Program' && d.keywords.includes('quick')) {
      if (!g.units(other(p)).length || g.playCost(c.uid, p) > P.eddies.length + P.legends.length) return 0;
      const sc = g.script(c);
      return !sc.canPlay || sc.canPlay(g, c, p) ? 1 : 0;
    }
    if (d.type === 'Gear' && isSpendTriggerGear(c.defId)) {
      if (isFreeCallGear(c.defId) && !g.faceDownLegends(p).some((x) => g.isTag(x, 'Arasaka') || g.def(x).keywords.includes('goSolo'))) return -1;
      return g.gearHosts(p).length > 0 ? 1 : 0;
    }
    return 0;
  }

  /** Sellable cards, least valuable to keep first (one per distinct card). Empty when the bot shouldn't sell now. */
  private sellRanking(g: Game, p: PlayerId, actions: Action[]): number[] {
    const sells = actions.filter((a) => a.type === 'sell') as { type: 'sell'; uid: number }[];
    if (!sells.length) return [];
    const P = g.P(p);
    const eddies = P.eddies.length;
    if (eddies >= 9) return [];
    if (P.hand.length <= 1 && eddies >= 5) return [];
    const avail = g.available(p);
    const counts = new Map<string, number>();
    for (const u of P.hand) counts.set(g.c(u).defId, (counts.get(g.c(u).defId) ?? 0) + 1);
    const scored: { uid: number; keep: number; def: string }[] = [];
    const facts = this.opts.weights.pkgHold !== 0 ? this.pkgFacts(g, p) : null;
    for (const s of sells) {
      const c = g.c(s.uid);
      const d = g.def(c);
      let keep = this.cv(c.defId) + this.opts.impactSell * cardImpact(P, c.defId);
      const cost = g.playCost(c.uid, p);
      if (cost <= avail + 1) keep += 3; // castable now / next turn
      if (cost > avail + 3) keep -= 3; // far off
      if ((counts.get(c.defId) ?? 0) > 1) keep -= 2;
      if (d.type === 'Gear' && g.gearHosts(p).length === 0) keep -= 2;
      // a package piece whose partner can still be had is worth keeping (pkgHold)
      if (facts) keep += this.opts.weights.pkgHold * holdCredit(facts, c.defId);
      // REVIEW_2026-12-09: what the card would still do if kept, past the rollouts' horizon (holdTrick, holdEngine)
      if (this.opts.holdTrick && d.type === 'Program' && d.keywords.includes('quick') && cost <= eddies + 1 && g.units(other(p)).length > 0) {
        const sc = g.script(c);
        if (!sc.canPlay || sc.canPlay(g, c, p)) keep += this.opts.holdTrick;
      }
      if (this.opts.holdEngine && d.type === 'Gear' && isSpendTriggerGear(c.defId) && cost <= avail + 1 && g.gearHosts(p).length > 0 && (!isFreeCallGear(c.defId) || g.faceDownLegends(p).length > 0)) keep += this.opts.holdEngine;
      if (this.opts.weights.sellState) keep += this.opts.weights.sellState * this.stateKeep(g, p, c);
      scored.push({ uid: s.uid, keep, def: c.defId });
    }
    scored.sort((a, b) => a.keep - b.keep);
    // round 2 (sellIdle): keep the card when the Eddie would have no use: everything else in hand (and a Call) can be paid
    // for now, with sellIdle Eddies to spare for next turn's draw
    if (this.opts.sellIdle > 0 && eddies >= this.opts.sellIdleMin) {
      let need = g.faceDownLegends(p).length > 0 ? 1 : 0;
      for (const u of P.hand) need += g.playCost(u, p);
      need -= g.playCost(scored[0].uid, p);
      if (need + this.opts.sellIdle <= avail) return [];
    }
    const seen = new Set<string>();
    return scored.filter((x) => !seen.has(x.def) && seen.add(x.def)).map((x) => x.uid);
  }

  /** comboTricks: the best one-step gain over `base` of an attack offered now; null when none is offered. */
  private async bestAttackGain(g: Game, p: PlayerId, actions: readonly Action[], base: number): Promise<number | null> {
    let best: number | null = null;
    for (const a of actions) {
      if (a.type !== 'attack') continue;
      const v = (await this.simulate(g, p, a)) - base;
      if (best === null || v > best) best = v;
    }
    return best;
  }

  /**
   * comboTricks: what Program play `a` (one-step value `v`) adds to p's best attack: in one copy, play it, then the best
   * attack offered after it, valued one step ahead; that value less `v`, less the best attack's gain now; never below 0.
   */
  private async comboGain(g: Game, p: PlayerId, a: Action, v: number, gainNow: number): Promise<number> {
    const w = this.w(g, p);
    const cg = g.clone(this.fastAgents(p));
    this.hide(cg, p);
    try {
      await cg.doAction(p, a);
      await cg.resolvePending();
      cg.checkState();
    } catch (e) {
      if (!(e instanceof GameOverSignal)) throw e;
      return 0;
    }
    if (cg.s.winner !== null) return 0;
    let best = -Infinity;
    for (const at of cg.legalActions(p)) {
      if (at.type !== 'attack') continue;
      const c2 = cg.clone(this.fastAgents(p));
      try {
        await c2.doAction(p, at);
        await c2.resolvePending();
        c2.checkState();
      } catch (e) {
        if (!(e instanceof GameOverSignal)) throw e;
      }
      best = Math.max(best, evaluate(c2, p, w));
    }
    return best === -Infinity ? 0 : Math.max(0, best - v - gainNow);
  }

  /** Is spend-trigger Gear `id` worth triggering for p now? A free-Call Gear only while p can still Call a Legend it could (and not when paying for a Call). */
  private liveEngine(g: Game, p: PlayerId, id: string, forCall: boolean): boolean {
    if (!isSpendTriggerGear(id)) return false;
    if (!isFreeCallGear(id)) return true;
    return !forCall && g.canCall(p) && g.faceDownLegends(p).some((l) => g.isTag(l, 'Arasaka') || g.def(l).keywords.includes('goSolo'));
  }

  /** payEngine: the first ready face-up Legend carrying a live spend-trigger Gear, else the automatic order's first source. */
  private choosePay(g: Game, d: Decision): number {
    const forCall = d.prompt.startsWith('Call ');
    for (let i = 0; i < d.options.length; i++) {
      const o = d.options[i];
      if (o.key !== 'legend' || o.uid === undefined) continue;
      const c = g.c(o.uid);
      if (c.faceUp && c.gear.some((x) => this.liveEngine(g, d.player, g.c(x).defId, forCall))) return i;
    }
    return 0;
  }

  /** freeCallFirst: will a free-Call Gear's host be spent this turn by an action now offered (see HeuristicOptions.freeCallFirst)? */
  private freeCallComing(g: Game, p: PlayerId, actions: readonly Action[]): boolean {
    const P = g.P(p);
    const paysSomething = actions.some((a) => (a.type === 'play' || a.type === 'goSolo' || a.type === 'playLegend') && g.playCost(a.uid, p, a.type === 'goSolo' ? 'goSolo' : undefined) > 0);
    for (const u of [...P.field, ...P.legends]) {
      const h = g.c(u);
      if (!h.gear.some((x) => isFreeCallGear(g.c(x).defId) && this.liveEngine(g, p, g.c(x).defId, false))) continue;
      if (h.zone === 'field' && actions.some((a) => a.type === 'attack' && a.uid === h.uid)) return true;
      if (h.zone === 'legends' && h.faceUp && !h.spent && this.opts.payEngine && paysSomething) return true;
    }
    return false;
  }

  private async chooseMain(g: Game, d: Decision): Promise<number> {
    const p = d.player;
    const actions = d.options.map((o) => o.action as Action);
    const passIdx = actions.findIndex((a) => a.type === 'pass');
    // 1) sell first
    let sell = this.sellChoice(g, p, actions);
    // sellSearch decided (or a "don't sell" play-out assumes) no sell this turn
    if (sell !== null && (g.s.turn === this.opts.noSellTurn || (this.noSellAt?.s === g.s && this.noSellAt.turn === g.s.turn))) sell = null;
    this.lastSellKeep = null;
    if (sell !== null && this.opts.sellSearch && this.opts.lookahead && this.opts.deep > 0) {
      // BOT-4: whether to sell, and which of the two most sellable, by the deep rollout
      sell = await this.searchSell(g, p, actions);
      if (sell === null) this.noSellAt = { s: g.s, turn: g.s.turn }; // its play-out kept every sell off for the turn
    } else if (sell !== null && this.opts.sellLookahead > 1 && this.opts.lookahead) {
      // which card to sell: compare the few most sellable by playing them out (the "whether" stays rule-based)
      const options = this.sellRanking(g, p, actions).slice(0, this.opts.sellLookahead);
      if (options.length > 1) {
        let bestV = -Infinity;
        const vals: { uid: number; v: number }[] = [];
        const scoredSells: ScoredOption[] = [];
        // deep with shared worlds (the coach): every sell in the same worlds, on the main-phase deep scale (rollout mean
        // + 5% of the 1-ply value), so a sell and any other move can be compared (src/ai/coach.ts). No tier sets both.
        const worlds = this.opts.deep > 0 && this.opts.deepWorlds > 1 ? makeWorlds(this.opts.deepWorlds, () => this.rand()) : null;
        // ownWorld: the one rollout world from the bot's own stream, shared by the compared sells
        const own = !worlds && this.opts.ownWorld && this.opts.deep > 0 ? makeWorlds(1, () => this.rand())[0] : undefined;
        // adaptWorlds: the sells raced in the shared worlds, on the same scale as valueMain
        const raced = worlds && this.opts.adaptWorlds && !this.opts.rolloutPool ? await this.raceSells(g, p, actions, options, worlds) : null;
        // sellHorizonGate: the longer play-out only when a compared card is a trick or an engine
        const horizon = this.opts.sellHorizon > 0 && this.opts.sellHorizonGate && !options.some((u) => horizonCard(g, u)) ? 0 : this.opts.sellHorizon;
        for (const uid of options) {
          const a: Action = { type: 'sell', uid };
          let v: number;
          const i = actions.findIndex((x) => x.type === 'sell' && x.uid === uid);
          if (raced) {
            const s = raced.opts.get(uid)!;
            scoredSells.push(s);
            if (!raced.live.has(uid)) continue;
            v = s.v;
          } else if (worlds) {
            const s = (await this.valueMain(g, p, actions, [i], worlds))[0];
            v = s.v;
            scoredSells.push(s);
          } else if (this.opts.sellHoldCut > 0) {
            // C.4: the seller's hand at the cut, valued by what it holds for the seller's own packages
            const leaf = (cg: Game) => (cg.s.winner === null ? this.opts.sellHoldCut * handHoldCredit(cg, p) : 0);
            v = this.opts.deep > 0 ? await this.rolloutMove(g, p, a, own, leaf) : await this.simulate(g, p, a, leaf);
            scoredSells.push({ i, v });
          } else if (horizon > 0 || this.opts.sellLeaf > 0 || this.opts.sellLeafSim > 0 || this.opts.sellLeafEngine > 0) {
            // round 2: the play-out through the seller's next turn, and the kept cards valued by their use at the cut
            const { sellLeaf, sellLeafSim, sellLeafEngine } = this.opts;
            const leaf =
              sellLeaf > 0 || sellLeafSim > 0 || sellLeafEngine > 0
                ? async (cg: Game) =>
                    cg.s.winner !== null
                      ? 0
                      : (sellLeaf > 0 ? sellLeaf * handUseValue(cg, p) : 0) + (sellLeafSim > 0 ? sellLeafSim * (await this.handPlayValue(cg, p)) : 0) + (sellLeafEngine > 0 ? sellLeafEngine * engineInHand(cg, p) : 0)
                : undefined;
            v = this.opts.deep > 0 ? await this.rolloutMove(g, p, a, own, leaf, horizon) : await this.simulate(g, p, a, leaf);
            scoredSells.push({ i, v });
          } else {
            v = this.opts.deep > 0 ? await this.rollout(g, p, a, own) : await this.simulate(g, p, a);
            scoredSells.push({ i, v });
          }
          vals.push({ uid, v });
          if (v > bestV + 0.01) {
            bestV = v;
            sell = uid;
          }
        }
        if (this.opts.sellKeepScarce > 0 && sell !== null) sell = this.keepScarce(g, p, sell, vals, bestV);
        const chosenI = actions.findIndex((x) => x.type === 'sell' && x.uid === sell);
        this.lastScores = { kind: 'sell', scale: this.opts.deep > 0 ? 'deep' : '1ply', opts: scoredSells, chosen: chosenI, ...(worlds ? { worlds } : {}), d };
      }
    }
    if (sell !== null) {
      this.lastThought = `Sell ${g.name(sell)} for an Eddie (economy first).`;
      this.lastAlternatives = [];
      return actions.findIndex((a) => a.type === 'sell' && a.uid === sell);
    }
    if (!this.opts.lookahead) return this.fastMain(g, p, actions);
    // 2) lookahead over the rest
    const base = evaluate(g, p, this.w(g, p));
    let bestI = passIdx;
    let bestV = passIdx >= 0 ? base : -Infinity;
    let all = actions.map((a, i) => ({ a, i })).filter(({ a }) => a.type !== 'pass' && a.type !== 'sell' && !dominatedLegendPlay(g, p, a, actions));
    // freeCallFirst: no paid Call while a free one is coming this turn
    if (this.opts.freeCallFirst && all.some(({ a }) => a.type === 'call') && this.freeCallComing(g, p, actions)) all = all.filter(({ a }) => a.type !== 'call');
    // Face-down Legends are unknown to their owner: all unknown Calls are one candidate, valued as their average.
    const unknownCalls = all.filter(({ a }) => isUnknownCall(g, a));
    const cands = this.capCandidates(g, unknownCalls.length ? [...all.filter((x) => !isUnknownCall(g, x.a)), unknownCalls[0]] : all);
    let unknownCallV: number | null = null;
    if (unknownCalls.length && cands.includes(unknownCalls[0])) {
      let sum = 0;
      for (const { a } of unknownCalls) sum += await this.simulate(g, p, a);
      unknownCallV = sum / unknownCalls.length;
    }
    // turnPlan (BOT-5): each candidate valued by the best line of the turn starting with it (its 1-ply value or better)
    const planned = this.opts.turnPlan > 1 ? await this.planValues(g, p, cands.filter((x) => !isUnknownCall(g, x.a))) : null;
    const scored: { i: number; v: number }[] = [];
    if (passIdx >= 0) scored.push({ i: passIdx, v: base });
    // comboTricks: the best attack's one-step gain now, once per decision (null: no attack, or off)
    const attackGainNow = this.opts.comboTricks ? await this.bestAttackGain(g, p, actions, base) : null;
    for (const { a, i } of cands) {
      let v = isUnknownCall(g, a) ? unknownCallV! : (planned?.get(i) ?? (await this.simulate(g, p, a)));
      if (attackGainNow !== null && a.type === 'play' && g.def(g.c(a.uid)).type === 'Program') v += await this.comboGain(g, p, a, v, attackGainNow);
      // calling with spare mana at end of turn is fine, but prefer doing it on rival's turn as a reaction
      if (a.type === 'call') v -= 1.5;
      if (this.opts.noise) v += (this.rand() - 0.5) * this.opts.noise * 10;
      scored.push({ i, v });
      if (v > bestV + 0.01) {
        bestV = v;
        bestI = i;
      }
    }
    let deepScored: { i: number; v: number }[] | null = null;
    /** deepWorlds > 1: each rolled-out candidate's value in each world */
    const perWorld = new Map<number, number[]>();
    /** gradeWeights: the same on the grade scale (observe-only) */
    const perWorldG = new Map<number, number[]>();
    const grading = !!this.opts.gradeWeights;
    /** deep: each rolled-out candidate's 1-ply value (observe-only, for lastScores) */
    const plyOf = new Map<number, number>();
    let deepWorldList: World[] | null = null;
    if (this.opts.deep > 0 && scored.length > 1) {
      // re-score the best few by rolling out the rest of this turn and the rival's whole reply
      scored.sort((x, y) => y.v - x.v);
      const top = scored.slice(0, this.opts.deep);
      if (passIdx >= 0 && !top.some((t) => t.i === passIdx)) top.push({ i: passIdx, v: base });
      // attacks are where the most value is lost: give the best few a full rollout even if the 1-ply screen ranks them lower
      if (this.opts.deepAttacks > 0)
        for (const t of scored.filter((x) => actions[x.i].type === 'attack').slice(0, this.opts.deepAttacks)) if (!top.some((y) => y.i === t.i)) top.push(t);
      let bestDeep = -Infinity;
      deepScored = [];
      // deepWorlds > 1: every candidate in the same worlds (common random numbers), as deepReaction does; ownWorld: one
      // world from the bot's own stream instead of the live random state
      const worlds = this.opts.deepWorlds > 1 ? makeWorlds(this.opts.deepWorlds, () => this.rand()) : this.opts.ownWorld ? makeWorlds(1, () => this.rand()) : null;
      deepWorldList = worlds;
      // build groups once
      const groups = top.map((t) => ({ i: t.i, ply: t.v, group: isUnknownCall(g, actions[t.i]) ? unknownCalls.map((x) => x.a) : [actions[t.i]] }));
      // Gain 9: when a pool is available and worlds are shared, batch ALL rollout tasks across workers
      if (worlds && this.opts.rolloutPool) {
        const tasks: import('./playoutPool').MainTask[] = [];
        for (const c of groups) for (const w of worlds) for (const a of c.group) tasks.push({ kind: 'main', action: a, world: w });
        const { v: values, g: gValues } = splitBatch(await this.opts.rolloutPool.runBatch(g.s, g.pending.map((x) => ({ player: x.player, label: x.label })), p, tasks, this.playoutConfig(g, p)), grading);
        let idx = 0;
        for (const c of groups) {
          const vals: number[] = [];
          const gv: number[] = [];
          for (const _w of worlds) {
            let sum = 0;
            let gs = 0;
            for (const _ of c.group) {
              if (gValues) gs += gValues[idx];
              sum += values[idx++];
            }
            vals.push(sum / c.group.length);
            if (gValues) gv.push(gs / c.group.length);
          }
          perWorld.set(c.i, vals);
          if (gValues) perWorldG.set(c.i, gv);
          const rv = vals.reduce((x, y) => x + y, 0) / vals.length;
          const dv = rv + c.ply * 0.05;
          deepScored.push({ i: c.i, v: dv });
          plyOf.set(c.i, c.ply);
          if (dv > bestDeep) { bestDeep = dv; bestI = c.i; bestV = dv; }
        }
      } else if (worlds && worlds.length > 1 && this.opts.adaptWorlds) {
        // adaptive worlds: world by world, only while the decision is close; the best candidate still in the running
        const raced = await this.adaptivePlay(
          groups.map((c) => c.ply * 0.05),
          worlds,
          async (ci, w) => {
            const c = groups[ci];
            let sum = 0;
            const gs: number[] = [];
            for (const a of c.group) {
              sum += await this.rollout(g, p, a, w);
              if (grading) gs.push(this.graded);
            }
            return [sum / c.group.length, meanOrNull(gs)];
          },
        );
        deepWorldList = worlds.slice(0, raced.used);
        groups.forEach((c, ci) => {
          const vals = raced.vals[ci];
          perWorld.set(c.i, vals);
          if (grading) perWorldG.set(c.i, raced.graded[ci]);
          const dv = vals.reduce((x, y) => x + y, 0) / vals.length + c.ply * 0.05;
          deepScored!.push({ i: c.i, v: dv });
          plyOf.set(c.i, c.ply);
          if (raced.live.includes(ci) && dv > bestDeep) { bestDeep = dv; bestI = c.i; bestV = dv; }
        });
      } else for (const c of groups) {
        let rv: number;
        if (worlds) {
          const vals: number[] = [];
          const gv: number[] = [];
          for (const w of worlds) {
            let sum = 0;
            const gs: number[] = [];
            for (const a of c.group) {
              sum += await this.rollout(g, p, a, w);
              if (grading) gs.push(this.graded);
            }
            vals.push(sum / c.group.length);
            const gm = meanOrNull(gs);
            if (gm !== null) gv.push(gm);
          }
          perWorld.set(c.i, vals);
          if (grading) perWorldG.set(c.i, gv);
          rv = vals.reduce((x, y) => x + y, 0) / vals.length;
        } else {
          let sum = 0;
          for (const a of c.group) sum += await this.rollout(g, p, a);
          rv = sum / c.group.length;
        }
        const dv = rv + c.ply * 0.05;
        deepScored.push({ i: c.i, v: dv });
        plyOf.set(c.i, c.ply);
        if (dv > bestDeep) { bestDeep = dv; bestI = c.i; bestV = dv; }
      }
      // drawAhead (research, off by default): the two best played one turn further, over stratified draws of both seats
      if (this.opts.drawAhead > 0 && !worlds && deepScored.length >= 2) {
        const two = [...deepScored].sort((x, y) => y.v - x.v).slice(0, 2);
        if (this.opts.drawAheadMargin <= 0 || two[0].v - two[1].v <= this.opts.drawAheadMargin) {
          const K = this.opts.drawAhead;
          const ws = makeWorlds(K, () => this.rand());
          const U = this.rand();
          let best2 = -Infinity;
          for (const t of two) {
            const c = groups.find((x) => x.i === t.i)!;
            let sum = 0;
            for (let k = 0; k < K; k++) {
              let s = 0;
              for (const a of c.group) s += await this.drawAheadRollout(g, p, a, ws[k], (k + U) / K, (((k + 1) % K) + U) / K);
              sum += s / c.group.length;
            }
            const v = sum / K + c.ply * 0.05;
            if (v > best2) {
              best2 = v;
              bestI = t.i;
              bestV = v;
            }
          }
        }
      }
    }
    if (bestI < 0) bestI = 0;
    if (this.opts.quiet) return bestI;
    // Alternatives on the scale the decision was actually made on (deep rollouts when used), relative to passing.
    const pool = deepScored ?? scored;
    const passV = pool.find((x) => x.i === passIdx)?.v ?? base;
    // both figures on that scale (a deep decision's chosen value is a rollout, so passing is too)
    this.lastThought = `${g.describeAction(actions[bestI])} (eval ${bestV.toFixed(1)} vs pass ${passV.toFixed(1)})`;
    const chosen = perWorld.get(bestI);
    this.lastAlternatives = [...pool]
      .sort((x, y) => y.v - x.v)
      .slice(0, 4)
      .map((x) => {
        const alt: Alternative = { index: x.i, label: g.describeAction(actions[x.i]), delta: x.v - passV };
        const vals = perWorld.get(x.i);
        if (vals && chosen) {
          alt.se = standardError(vals);
          alt.seDiff = standardError(vals.map((v, k) => v - chosen[k]));
        }
        return alt;
      });
    // every valued option, for telemetry and the coach's grading (observe-only)
    this.lastScores = deepScored
      ? {
          kind: 'main',
          scale: 'deep',
          opts: deepScored.map((x) => {
            const w = perWorld.get(x.i);
            const ply = plyOf.get(x.i)!;
            const gw = perWorldG.get(x.i);
            return w ? { i: x.i, v: x.v, ply, w, off: ply * 0.05, ...(gw ? { g: gw } : {}) } : { i: x.i, v: x.v, ply };
          }),
          chosen: bestI,
          screen: scored.map((x) => ({ i: x.i, v: x.v })),
          ...(deepWorldList ? { worlds: deepWorldList } : {}),
          d,
        }
      : { kind: 'main', scale: '1ply', opts: scored.map((x) => ({ i: x.i, v: x.v, ply: x.v })), chosen: bestI, d };
    return bestI;
  }

  /**
   * Value main-phase options `idx` of `actions` the way the deep decision values its candidates, in the given shared
   * worlds: per world the rollout (an unknown Call averaged over every unknown slot), plus 5% of the 1-ply value (a
   * Call's −1.5 included, no noise; passing is the position's own evaluation). Used by the coach to score a move it did
   * not roll out, in the worlds of its own decision (src/ai/coach.ts), and by the sell comparison with shared worlds.
   */
  private async raceSells(g: Game, p: PlayerId, actions: Action[], uids: number[], worlds: World[]): Promise<{ opts: Map<number, ScoredOption>; live: Set<number> }> {
    // adaptWorlds: the sells of the sell comparison valued as valueMain values them (rollout mean + 5% of the 1-ply value),
    // raced world by world (adaptivePlay)
    const plies: number[] = [];
    for (const uid of uids) plies.push(await this.simulate(g, p, { type: 'sell', uid }));
    const off = plies.map((x) => x * 0.05);
    const grading = !!this.opts.gradeWeights;
    const raced = await this.adaptivePlay(off, worlds, async (c, w) => {
      const v = await this.rollout(g, p, { type: 'sell', uid: uids[c] }, w);
      return [v, grading ? this.graded : null];
    });
    const opts = new Map<number, ScoredOption>();
    uids.forEach((uid, c) => {
      const w = raced.vals[c];
      const i = actions.findIndex((x) => x.type === 'sell' && x.uid === uid);
      opts.set(uid, { i, v: w.reduce((x, y) => x + y, 0) / w.length + off[c], ply: plies[c], w, off: off[c], ...(grading ? { g: raced.graded[c] } : {}) });
    });
    return { opts, live: new Set(raced.live.map((c) => uids[c])) };
  }

  async valueMain(g: Game, p: PlayerId, actions: Action[], idx: number[], worlds: World[]): Promise<ScoredOption[]> {
    const unknownCalls = actions.filter((a) => isUnknownCall(g, a));
    const out: ScoredOption[] = [];
    // 1-ply values and groups (always sequential)
    const entries: { i: number; group: Action[]; ply: number }[] = [];
    for (const i of idx) {
      const a = actions[i];
      const group = isUnknownCall(g, a) ? unknownCalls : [a];
      let ply: number;
      if (a.type === 'pass') ply = evaluate(g, p, this.w(g, p));
      else {
        let s = 0;
        for (const x of group) s += await this.simulate(g, p, x);
        ply = s / group.length;
        if (a.type === 'call') ply -= 1.5;
      }
      entries.push({ i, group, ply });
    }
    if (this.opts.rolloutPool) {
      const tasks: import('./playoutPool').MainTask[] = [];
      for (const e of entries) for (const world of worlds) for (const x of e.group) tasks.push({ kind: 'main', action: x, world });
      const { v: values, g: gValues } = splitBatch(await this.opts.rolloutPool.runBatch(g.s, g.pending.map((x) => ({ player: x.player, label: x.label })), p, tasks, this.playoutConfig(g, p)), !!this.opts.gradeWeights);
      let vi = 0;
      for (const e of entries) {
        const w: number[] = [];
        const gw: number[] = [];
        for (const _world of worlds) {
          let s = 0;
          let gs = 0;
          for (const _ of e.group) {
            if (gValues) gs += gValues[vi];
            s += values[vi++];
          }
          w.push(s / e.group.length);
          if (gValues) gw.push(gs / e.group.length);
        }
        const off = e.ply * 0.05;
        out.push({ i: e.i, v: w.reduce((x, y) => x + y, 0) / w.length + off, ply: e.ply, w, off, ...(gValues ? { g: gw } : {}) });
      }
    } else {
      for (const e of entries) {
        const w: number[] = [];
        const gw: number[] = [];
        for (const world of worlds) {
          let s = 0;
          const gs: number[] = [];
          for (const x of e.group) {
            s += await this.rollout(g, p, x, world);
            if (this.opts.gradeWeights) gs.push(this.graded);
          }
          w.push(s / e.group.length);
          const gm = meanOrNull(gs);
          if (gm !== null) gw.push(gm);
        }
        const off = e.ply * 0.05;
        out.push({ i: e.i, v: w.reduce((x, y) => x + y, 0) / w.length + off, ply: e.ply, w, off, ...(this.opts.gradeWeights ? { g: gw } : {}) });
      }
    }
    return out;
  }

  /**
   * Value reaction options `idx` the way deep reactions value them, in the given shared worlds: per world the attack and
   * both turns played out (clamped), plus 0.5 for a reaction-time Call; an unknown Call averaged over every unknown slot.
   */
  async valueReaction(g: Game, p: PlayerId, rx: Reaction[], idx: number[], worlds: World[]): Promise<ScoredOption[]> {
    const unknown = rx.filter((r) => isUnknownCall(g, r));
    const out: ScoredOption[] = [];
    if (this.opts.rolloutPool && g.s.attack) {
      const attacker = g.s.attack.attacker;
      const entries = idx.map((i) => ({ i, group: isUnknownCall(g, rx[i]) ? unknown : [rx[i]], off: rx[i].type === 'call' ? 0.5 : 0 }));
      const tasks: import('./playoutPool').ReactionTask[] = [];
      for (const e of entries) for (const world of worlds) for (const x of e.group) tasks.push({ kind: 'reaction', reaction: x, attacker, world });
      const { v: values, g: gValues } = splitBatch(await this.opts.rolloutPool.runBatch(g.s, g.pending.map((x) => ({ player: x.player, label: x.label })), p, tasks, this.playoutConfig(g, p)), !!this.opts.gradeWeights);
      let vi = 0;
      for (const e of entries) {
        const w: number[] = [];
        const gw: number[] = [];
        for (const _world of worlds) {
          let s = 0;
          let gs = 0;
          for (const _ of e.group) {
            if (gValues) gs += gValues[vi];
            s += values[vi++];
          }
          w.push(s / e.group.length);
          if (gValues) gw.push(gs / e.group.length);
        }
        out.push({ i: e.i, v: w.reduce((x, y) => x + y, 0) / w.length + e.off, w, off: e.off, ...(gValues ? { g: gw } : {}) });
      }
    } else {
      for (const i of idx) {
        const r = rx[i];
        const group = isUnknownCall(g, r) ? unknown : [r];
        const w: number[] = [];
        const gw: number[] = [];
        for (const world of worlds) {
          let s = 0;
          const gs: number[] = [];
          for (const x of group) {
            s += await this.reactionWorld(g, p, x, world);
            if (this.opts.gradeWeights) gs.push(this.graded);
          }
          w.push(s / group.length);
          const gm = meanOrNull(gs);
          if (gm !== null) gw.push(gm);
        }
        const off = r.type === 'call' ? 0.5 : 0;
        out.push({ i, v: w.reduce((x, y) => x + y, 0) / w.length + off, w, off, ...(this.opts.gradeWeights ? { g: gw } : {}) });
      }
    }
    return out;
  }

  /** One deep-reaction play-out: resume the attack with reaction r in world w, play p's turn, score it. */
  private async reactionWorld(g: Game, p: PlayerId, r: Reaction, w: World): Promise<number> {
    const attacker = g.s.attack!.attacker;
    const cg = g.clone(this.cloneAgents(p, (weights, seat) => new HeuristicAgent({ lookahead: true, deep: 0, maxCandidates: 14, quiet: true, weights, profiles: this.opts.profiles, seed: seat === 0 ? w.a : w.b, fastTricks: this.opts.fastTricks, ...this.playExtras(seat === p) })));
    cg.s.rng = w.rng;
    this.hide(cg, p);
    await playOut(cg, p, { reaction: r, attacker });
    if (this.opts.gradeWeights) this.graded = playOutValue(cg, p, this.opts.gradeWeights, { wins: this.opts.rolloutWins, clamp: true });
    return playOutValue(cg, p, this.w(g, p), { wins: this.opts.rolloutWins, clamp: true });
  }

  /** Clone, perform an action with fast policies, return evaluation (+ `leaf` of the clone, when given). */
  async simulate(g: Game, p: PlayerId, a: Action, leaf?: (cg: Game) => number | Promise<number>): Promise<number> {
    const cg = g.clone(this.fastAgents(p));
    this.hide(cg, p);
    try {
      await cg.doAction(p, a);
      await cg.resolvePending();
      cg.checkState();
    } catch (e) {
      if (!(e instanceof GameOverSignal)) throw e;
    }
    const v = evaluate(cg, p, this.w(g, p));
    return leaf ? v + (await leaf(cg)) : v;
  }

  /**
   * REVIEW_2026-12-09 round 2 (sellLeafSim): what p's Programs and Gear in hand would do on p's coming turn, read at the cut
   * of a sell comparison's play-out (p about to start). A copy of `cg` is started into p's turn (ready, draw, Gig roll)
   * with fast agents; each such card's best one-step gain from playing it there (simulate, at least 0) is added up.
   * 0 when the game is over or it is not p's turn next.
   */
  private async handPlayValue(cg: Game, p: PlayerId): Promise<number> {
    if (cg.s.winner !== null || cg.s.active !== p) return 0;
    const base = cg.clone(this.fastAgents(p));
    try {
      await base.startPhase();
    } catch (e) {
      if (!(e instanceof GameOverSignal)) throw e;
    }
    if (base.s.winner !== null) return 0;
    base.s.phase = 'main';
    base.update();
    const w = this.w(base, p);
    const v0 = evaluate(base, p, w);
    const best = new Map<number, number>();
    for (const a of base.legalActions(p)) {
      if (a.type !== 'play') continue;
      const t = base.def(base.c(a.uid)).type;
      if (t !== 'Program' && t !== 'Gear') continue;
      const gain = (await this.simulate(base, p, a)) - v0;
      if (gain > (best.get(a.uid) ?? 0)) best.set(a.uid, gain);
    }
    let sum = 0;
    for (const x of best.values()) sum += x;
    return sum;
  }

  /** turnPlan: the last plan's best line (descriptions, first action first) and its search size; null when not planned. */
  lastPlan: { line: string[]; v: number; nodes: number; merged: number; depth: number; changed: boolean } | null = null;

  /**
   * BOT-5 (turnPlan): each candidate's value as the best sequence of p's own actions this turn that starts with it,
   * searched in the 1-ply screen's world with its play-out agents and evaluation (src/ai/turnPlan.ts). Keyed by action index.
   */
  private async planValues(g: Game, p: PlayerId, cands: { a: Action; i: number }[]): Promise<Map<number, number>> {
    const w = this.w(g, p);
    const r = await planTurn(
      p,
      cands.map((x) => x.a),
      {
        root: () => {
          const cg = g.clone(this.fastAgents(p));
          this.hide(cg, p);
          return cg;
        },
        child: (cg) => cg.clone(this.fastAgents(p)),
        value: (cg) => evaluate(cg, p, w),
        // below the root: no sells (the rule sells first), no Calls (a face-down Legend's identity is unknown) and no pass
        expand: (cg) =>
          this.capCandidates(
            cg,
            cg
              .legalActions(p)
              .map((a, i) => ({ a, i }))
              .filter(({ a }) => a.type !== 'pass' && a.type !== 'sell' && a.type !== 'call'),
          ).map((x) => x.a),
      },
      { depth: this.opts.turnPlan, nodes: this.opts.turnPlanNodes, beam: this.opts.turnPlanBeam },
    );
    // later steps may name cards or abilities that exist only in the search position: described in the real game when they can be
    const describe = (a: Action) => {
      try {
        return g.describeAction(a);
      } catch {
        return a.type;
      }
    };
    this.lastPlan = r.best ? { line: r.best.line.map(describe), v: r.best.v, nodes: r.nodes, merged: r.merged, depth: r.depth, changed: r.changed } : null;
    // first actions that lead to the same best line tie on it (merged positions): 5% of the 1-ply value breaks the tie toward
    // the step that is best on its own; with no better line than the action itself this is exactly the 1-ply value
    return new Map(cands.map((x, k) => [x.i, 0.95 * r.values[k] + 0.05 * r.own[k]]));
  }

  /** Config for the playout pool: the serialisable subset of this agent's state a sub-worker needs. */
  private playoutConfig(g: Game, p: PlayerId): import('./playoutPool').PlayoutConfig {
    return {
      rawWeights: this.opts.weights,
      profiles: this.opts.profiles,
      evalWeights: this.w(g, p),
      rolloutWins: this.opts.rolloutWins,
      ...(this.opts.gradeWeights ? { gradeWeights: this.opts.gradeWeights } : {}),
      ...(this.opts.clampDeep ? { clampDeep: true } : {}),
      ...(this.opts.fastTricks ? { fastTricks: true } : {}),
    };
  }

  /**
   * adaptWorlds: value candidates 0..n−1 world by world in `worlds` (`play(c, w)` = candidate c's value in world w before
   * its offset `off[c]`, and its grade-scale value or null), playing the next world only for the candidates still in the
   * running, by the rule in HeuristicOptions.adaptWorlds. Returns each candidate's values (one per world it was played in),
   * their grade-scale values, the candidates still in the running (in order) and the worlds played.
   */
  private async adaptivePlay(
    off: readonly number[],
    worlds: readonly World[],
    play: (c: number, w: World) => Promise<[number, number | null]>,
  ): Promise<{ vals: number[][]; graded: number[][]; live: number[]; used: number }> {
    const vals: number[][] = off.map(() => []);
    const graded: number[][] = off.map(() => []);
    let live = off.map((_, c) => c);
    let used = 0;
    for (const w of worlds) {
      for (const c of live) {
        const [v, gv] = await play(c, w);
        vals[c].push(v);
        if (gv !== null) graded[c].push(gv);
      }
      used++;
      if (used === worlds.length) break;
      const settled = adaptSettled(vals, off, live, used, this.opts.adaptMargin, this.opts.adaptEqual);
      if (this.opts.adaptWorlds === 'decision') {
        if (settled.length === live.length - 1) live = live.filter((c) => !settled.includes(c));
      } else live = live.filter((c) => !settled.includes(c));
      if (live.length <= 1) break;
    }
    return { vals, graded, live, used };
  }

  /**
   * drawAhead: rolloutMove's play-out of `a` in world `w`, the rival's next draw set to the card at quantile `ur` of its
   * deck, then this seat's whole next turn with its draw at quantile `um` of its own deck (`stackDraw`); evaluated where
   * it stops.
   */
  private async drawAheadRollout(g: Game, p: PlayerId, a: Action, w: World, um: number, ur: number): Promise<number> {
    const cg = g.clone(this.cloneAgents(p, (weights, seat) => new HeuristicAgent({ lookahead: true, deep: 0, maxCandidates: 14, quiet: true, weights, profiles: this.opts.profiles, seed: seat === 0 ? w.a : w.b, fastTricks: this.opts.fastTricks, ...this.playExtras(seat === p) })));
    cg.s.rng = w.rng;
    this.hide(cg, p);
    const r = other(p);
    await playOut(cg, p, { action: a }, (step) => {
      if (step === 'nextStart') stackDraw(cg, r, ur);
    });
    if (cg.s.winner === null && this.opts.drawAheadTurns > 0) {
      stackDraw(cg, p, um);
      await playTurns(cg, this.opts.drawAheadTurns);
    }
    const wins = this.opts.rolloutWins;
    return playOutValue(cg, p, this.w(g, p), { wins, clamp: wins || this.opts.clampDeep });
  }

  /**
   * Play the action, finish our turn with a 1-ply bot, then let a 1-ply rival take its full turn; evaluate. Without a
   * world the clone keeps the game's random state and the play-out bots their default seed (as before deepWorlds).
   */
  async rollout(g: Game, p: PlayerId, a: Action, world?: World): Promise<number> {
    return this.rolloutMove(g, p, a, world);
  }

  /**
   * rollout(), or with `a` null (sellSearch's "don't sell"): p's clone bot plays the rest of the turn without selling.
   * `leaf` (the sell comparison's hold credit, sellHoldCut) adds a value read off the clone where the play-out stops.
   */
  private async rolloutMove(g: Game, p: PlayerId, a: Action | null, world?: World, leaf?: (cg: Game) => number | Promise<number>, extraTurns = 0): Promise<number> {
    // sellHorizon: the seller's clone doesn't sell on its extra turn (it would sell the other compared card, and the hands meet)
    const noSell = a === null ? g.s.turn : extraTurns > 0 ? g.s.turn + 2 : undefined;
    const cg = g.clone(
      this.cloneAgents(p, (weights, seat) => {
        const noSellTurn = seat === p ? noSell : undefined;
        return world
          ? new HeuristicAgent({ lookahead: true, deep: 0, maxCandidates: 14, quiet: true, weights, profiles: this.opts.profiles, seed: seat === 0 ? world.a : world.b, noSellTurn, fastTricks: this.opts.fastTricks, ...this.playExtras(seat === p) })
          : new HeuristicAgent({ lookahead: true, deep: 0, maxCandidates: 14, quiet: true, weights, profiles: this.opts.profiles, noSellTurn, fastTricks: this.opts.fastTricks, ...this.playExtras(seat === p) });
      }),
    );
    if (world) cg.s.rng = world.rng;
    this.hide(cg, p);
    await playOut(cg, p, a === null ? { rest: true } : { action: a });
    if (extraTurns > 0) await playTurns(cg, extraTurns);
    const wins = this.opts.rolloutWins;
    if (this.opts.gradeWeights) this.graded = playOutValue(cg, p, this.opts.gradeWeights, { wins, clamp: true });
    const v = playOutValue(cg, p, this.w(g, p), { wins, clamp: wins || this.opts.clampDeep });
    return leaf ? v + (await leaf(cg)) : v;
  }

  /**
   * BOT-4 (sellSearch): roll out "don't sell this turn" and the two most sellable cards, every option in the same worlds
   * (deepWorlds > 1) or each once in the game's own random state; the best is taken, a sell on ties. null = don't sell.
   */
  private async searchSell(g: Game, p: PlayerId, actions: Action[]): Promise<number | null> {
    const sells = this.sellRanking(g, p, actions).slice(0, 2);
    const worlds = this.opts.deepWorlds > 1 ? makeWorlds(this.opts.deepWorlds, () => this.rand()) : null;
    // the sold Eddie at its stage value instead of the weights' (sellEddieByStage); 0 when unset
    const st = this.opts.sellEddieByStage;
    const turn = g.s.turn;
    const eddieAdj = st ? st[turn <= 4 ? 0 : turn <= 9 ? 1 : 2] - this.w(g, p).eddie : 0;
    if (worlds && this.opts.rolloutPool) {
      const opts: (Action | null)[] = [...sells.map((uid) => ({ type: 'sell' as const, uid })), null];
      const tasks: import('./playoutPool').MainTask[] = [];
      for (const a of opts) for (const w of worlds) tasks.push({ kind: 'main', action: a, world: w });
      const vals = await this.opts.rolloutPool.runBatch(g.s, g.pending.map((x) => ({ player: x.player, label: x.label })), p, tasks, this.playoutConfig(g, p));
      let vi = 0;
      const scores: number[] = [];
      for (const _a of opts) {
        let sum = 0;
        for (const _w of worlds) sum += vals[vi++];
        scores.push(sum / worlds.length);
      }
      let best: number | null = sells[0] ?? null;
      let bestV = -Infinity;
      for (let i = 0; i < sells.length; i++) {
        const v = scores[i] + eddieAdj;
        if (v > bestV + 0.01) { bestV = v; best = sells[i]; }
      }
      return scores[scores.length - 1] > bestV + 0.01 ? null : best;
    }
    const value = async (a: Action | null) => {
      if (!worlds) return this.rolloutMove(g, p, a);
      let sum = 0;
      for (const w of worlds) sum += await this.rolloutMove(g, p, a, w);
      return sum / worlds.length;
    };
    let best: number | null = sells[0] ?? null;
    let bestV = -Infinity;
    for (const uid of sells) {
      const v = (await value({ type: 'sell', uid })) + eddieAdj;
      if (v > bestV + 0.01) {
        bestV = v;
        best = uid;
      }
    }
    return (await value(null)) > bestV + 0.01 ? null : best;
  }

  /**
   * Keep at most maxCandidates actions for lookahead without silently dropping attacks: the best attack of every
   * attacker is kept first, then the rest by the fast policy's score. Order of the survivors is unchanged.
   */
  capCandidates<T extends { a: Action; i: number }>(g: Game, pool: T[]): T[] {
    const max = this.opts.maxCandidates;
    if (pool.length <= max) return pool;
    const pr = pool.map((x) => ({ x, s: fastPrior(g, x.a) }));
    const keep = new Set<T>();
    const bestAtt = new Map<number, { x: T; s: number }>();
    for (const y of pr) {
      if (y.x.a.type !== 'attack') continue;
      const cur = bestAtt.get(y.x.a.uid);
      if (!cur || y.s > cur.s) bestAtt.set(y.x.a.uid, y);
    }
    for (const y of [...bestAtt.values()].sort((a, b) => b.s - a.s)) if (keep.size < max) keep.add(y.x);
    for (const y of [...pr].sort((a, b) => b.s - a.s || a.x.i - b.x.i)) {
      if (keep.size >= max) break;
      keep.add(y.x);
    }
    return pool.filter((x) => keep.has(x));
  }

  /** Cheap greedy policy used inside lookahead clones (and Easy, with easyGuard). */
  private async fastMain(g: Game, p: PlayerId, actions: Action[]): Promise<number> {
    const pass = actions.findIndex((a) => a.type === 'pass');
    const scored = actions
      .map((a, i) => ({ i, s: a.type === 'play' || a.type === 'attack' || a.type === 'goSolo' || a.type === 'playLegend' ? fastPrior(g, a) : 0 }))
      .filter((x) => x.s > 0);
    // the first best wins ties, as before
    scored.sort((x, y) => y.s - x.s || x.i - y.i);
    for (const { i } of scored) {
      const a = actions[i];
      if (this.opts.easyGuard && a.type === 'play' && g.def(g.c(a.uid)).type === 'Program' && (await this.isDud(g, p, a))) continue;
      return i;
    }
    return pass < 0 ? 0 : pass;
  }

  /**
   * BOT-F: would playing this Program do nothing? Played in a clone (hidden information re-dealt, sub-choices by the fast
   * policy): a dud leaves the position no better than losing the card from hand (this turn's power counted only where it
   * can still matter) and adds no lasting mod (a lock, a delayed trigger, a keyword...).
   */
  private async isDud(g: Game, p: PlayerId, a: Action): Promise<boolean> {
    const w = FAST_WEIGHTS;
    const P = g.P(p);
    const base = evaluate(g, p, w) - (P.hand.length <= w.handCap ? w.hand : 0);
    const modIds = new Set(g.s.mods.map((m) => m.id));
    const cg = g.clone(this.fastAgents(p));
    this.hide(cg, p);
    try {
      await cg.doAction(p, a);
      await cg.resolvePending();
      cg.checkState();
    } catch (e) {
      if (!(e instanceof GameOverSignal)) throw e;
      return false;
    }
    if (cg.s.winner !== null) return false;
    if (cg.s.mods.some((m) => !modIds.has(m.id) && m.kind !== 'power')) return false;
    return evaluate(cg, p, w) <= base + 0.01;
  }

  // ------------------------------------------------------------------ reactions

  private async chooseReaction(g: Game, d: Decision): Promise<number> {
    const p = d.player;
    const rx = d.options.map((o) => o.action as Reaction);
    const endIdx = rx.findIndex((r) => r.type === 'endReact');
    if (!this.opts.lookahead) return this.opts.fastTricks ? this.fastTrickReaction(g, p, rx) : this.fastReaction(g, rx);
    if (this.opts.deepReactions > 0 && g.s.attack) return this.deepReaction(g, d, rx, endIdx);
    // Play the attack out in a clone (no further reactions, sub-choices by the fast policy) and evaluate the result, so
    // fight and steal effects armed by the reaction count (Safety Override, "when this blocks" triggers, ...). Letting
    // the attack resolve is valued the same way.
    const seen = new Map<Reaction, number[]>();
    const resolved = async (r: Reaction | null) => {
      const v = await resolve1(r);
      if (r) seen.set(r, [v]);
      return v;
    };
    const resolve1 = async (r: Reaction | null) => {
      const cg = g.clone(this.fastAgents(p));
      this.hide(cg, p);
      try {
        if (r) {
          await cg.doReaction(p, r);
          await cg.resolvePending();
        }
        if (cg.s.attack) await cg.attackRest(cg.s.attack.attacker, true);
        cg.checkState();
      } catch (e) {
        if (!(e instanceof GameOverSignal)) throw e;
      }
      return evaluate(cg, p, this.w(g, p));
    };
    const baseV = await resolved(null);
    const { bestI, bestV } = await pickReaction(g, rx, endIdx, baseV, resolved);
    if (this.opts.quiet) return bestI;
    this.lastThought = `${g.describeAction(rx[bestI])} (projected ${bestV.toFixed(1)} vs ${baseV.toFixed(1)})`;
    // "no reaction" is valued as the attack resolving untouched (baseV)
    this.lastScores = { kind: 'reaction', scale: '1ply', opts: reactionScores(g, rx, (r) => (r.type === 'endReact' ? [baseV] : (seen.get(r) ?? null))).map(({ i, v }) => ({ i, v })), chosen: bestI, d };
    return bestI;
  }

  /** Reactions by rollout: resume the attack with each reaction, let the attacker finish, play our turn, evaluate. */
  private async deepReaction(g: Game, d: Decision, rx: Reaction[], endIdx: number): Promise<number> {
    const p = d.player;
    // one random world per rollout (hidden-information deal, dice), shared by every candidate: common random numbers
    const worlds = makeWorlds(this.opts.deepReactions, () => this.rand());
    /** each valued reaction's per-world values (observe-only, for lastScores) */
    const seen = new Map<Reaction, number[]>();
    /** gradeWeights: the same on the grade scale (observe-only) */
    const seenG = new Map<Reaction, number[]>();
    const grading = !!this.opts.gradeWeights;
    let value: (r: Reaction) => Promise<number>;
    if (this.opts.rolloutPool && g.s.attack) {
      const attacker = g.s.attack.attacker;
      const tasks: import('./playoutPool').ReactionTask[] = [];
      for (const r of rx) for (const w of worlds) tasks.push({ kind: 'reaction', reaction: r, attacker, world: w });
      const { v: vals, g: gVals } = splitBatch(await this.opts.rolloutPool.runBatch(g.s, g.pending.map((x) => ({ player: x.player, label: x.label })), p, tasks, this.playoutConfig(g, p)), grading);
      const precomputed = new Map<number, number[]>();
      const precomputedG = new Map<number, number[]>();
      let vi = 0;
      for (let i = 0; i < rx.length; i++) {
        const wv: number[] = [];
        const gv: number[] = [];
        for (const _w of worlds) {
          if (gVals) gv.push(gVals[vi]);
          wv.push(vals[vi++]);
        }
        precomputed.set(i, wv);
        if (gVals) precomputedG.set(i, gv);
      }
      value = async (r: Reaction) => {
        const i = rx.indexOf(r);
        const wv = precomputed.get(i)!;
        seen.set(r, wv);
        const gv = precomputedG.get(i);
        if (gv) seenG.set(r, gv);
        return wv.reduce((x, y) => x + y, 0) / wv.length;
      };
    } else {
      value = async (r: Reaction) => {
        let sum = 0;
        const vals: number[] = [];
        const gv: number[] = [];
        for (const w of worlds) {
          const v = await this.reactionWorld(g, p, r, w);
          if (grading) gv.push(this.graded);
          vals.push(v);
          sum += v;
        }
        seen.set(r, vals);
        if (grading) seenG.set(r, gv);
        return sum / worlds.length;
      };
    }
    const baseV = endIdx >= 0 ? await value(rx[endIdx]) : -Infinity;
    const { bestI, bestV } = await pickReaction(g, rx, endIdx, baseV, value);
    this.lastThought = `${g.describeAction(rx[bestI])} (projected ${bestV.toFixed(1)} vs ${baseV.toFixed(1)})`;
    this.lastScores = { kind: 'reaction', scale: 'deep', opts: reactionScores(g, rx, (r) => seen.get(r) ?? null, grading ? (r) => seenG.get(r) ?? null : undefined), chosen: bestI, worlds, d };
    return bestI;
  }

  /**
   * fastTricks: the fast rule's reaction, unless a Quick Program or a quick ability beats it by more than 0.5 on the
   * one-step resolve Medium's reactions use (a copy with hidden information re-dealt, the reaction, the attack finished
   * with no further reactions, evaluated with trickWeights). No copy is made when no trick is offered.
   */
  private async fastTrickReaction(g: Game, p: PlayerId, rx: Reaction[]): Promise<number> {
    const rule = this.fastReaction(g, rx);
    const tricks = rx.map((r, i) => ({ r, i })).filter(({ r }) => r.type === 'play' || r.type === 'activate');
    if (!tricks.length) return rule;
    const w = this.opts.trickWeights ?? this.opts.weights;
    const resolve = async (r: Reaction) => {
      const cg = g.clone(this.fastAgents(p));
      this.hide(cg, p);
      try {
        if (r.type !== 'endReact') {
          await cg.doReaction(p, r);
          await cg.resolvePending();
        }
        if (cg.s.attack) await cg.attackRest(cg.s.attack.attacker, true);
        cg.checkState();
      } catch (e) {
        if (!(e instanceof GameOverSignal)) throw e;
      }
      return evaluate(cg, p, w);
    };
    let bestI = rule;
    let bestV = await resolve(rx[rule]);
    for (const { r, i } of tricks) {
      const v = await resolve(r);
      if (v > bestV + 0.5) {
        bestV = v;
        bestI = i;
      }
    }
    return bestI;
  }

  private fastReaction(g: Game, rx: Reaction[]): number {
    const a = g.s.attack!;
    const att = g.c(a.attacker);
    const pa = g.power(att);
    let best = rx.findIndex((r) => r.type === 'endReact');
    let bestS = 0;
    rx.forEach((r, i) => {
      let s = 0;
      if (r.type === 'block') {
        const b = g.c(r.uid);
        const pb = g.power(b);
        if (pb > pa) s = 20;
        else if (a.targetGigs !== null && pb === pa) s = 10;
        else if (a.targetGigs !== null && unitValue(g, b, FAST_WEIGHTS) < 25) s = 6;
      } else if (r.type === 'call') s = 3;
      if (s > bestS) {
        bestS = s;
        best = i;
      }
    });
    return best < 0 ? 0 : best;
  }

  // ------------------------------------------------------------------ sub-choices

  /**
   * Yes/no prompts, by tag (every yes/no tag in the card scripts):
   *   mulligan · kerryReroll · replaceDefeat (Jackie) · trashTop (Tetratronic Rippler) · draw (Shattered Memories) ·
   *   discardFor (Maman Brigitte) · pay (El Sombrerón) · addToHand / freePlay / playFree / call (pure gains: yes).
   */
  yesNo(g: Game, d: Decision): boolean {
    const p = d.player;
    const w = this.w(g, p);
    switch (d.tag) {
      case 'mulligan':
        return this.wantsMulligan(g, p);
      case 'kerryReroll':
        return this.wantsReroll(g, p, d, w);
      case 'replaceDefeat':
        return this.wantsJackieSwap(g, p, d, w);
      case 'trashTop': {
        // trash the revealed top card when it is worse than an average card left in the deck (and the deck isn't short)
        const deck = g.P(p).deck;
        if (deck.length <= 8) return false;
        const avg = deck.slice(1).reduce((a, u) => a + this.cv(g.c(u).defId), 0) / (deck.length - 1);
        return this.cv(g.c(deck[0]).defId) < avg - 0.5;
      }
      case 'draw': {
        // Shattered Memories: drawing 5 from a deck of fewer than 5 loses the game; keep a few cards in reserve too
        const left = g.P(p).deck.length;
        if (left < 5) return false;
        if (left >= 8) return true;
        return g.P(p).hand.length === 0 || Math.max(g.P(p).gigs.length, g.P(other(p)).gigs.length) >= 5;
      }
      case 'discardFor': {
        // Maman Brigitte: two Programs from hand for bottom-decking the rival's best unequipped Unit
        const targets = g.units(other(p)).filter((c) => c.gear.length === 0);
        const best = Math.max(0, ...targets.map((c) => unitValue(g, c, w)));
        return best > 2 * w.hand + this.discardPackageCost(g, p, 2, (id) => g.def(id).type === 'Program');
      }
      case 'pay':
        return this.wantsSombreron(g, p, d);
      default:
        // addToHand, freePlay, playFree, call: free card advantage or a free play
        return true;
    }
  }

  /** pkgHold: what discarding the n cards in hand matching `which` that a give-up choice would pick costs p's packages (0 when off). */
  private discardPackageCost(g: Game, p: PlayerId, n: number, which: (uid: number) => boolean): number {
    const wt = this.opts.weights.pkgHold;
    if (wt === 0) return 0;
    const facts = this.pkgFacts(g, p);
    if (!facts) return 0;
    const cards = g.P(p).hand.filter(which).map((u) => {
      const h = wt * holdCredit(facts, g.c(u).defId);
      return { v: this.cv(g.c(u).defId) + h, h };
    });
    cards.sort((a, b) => a.v - b.v);
    return cards.slice(0, n).reduce((a, x) => a + x.h, 0);
  }

  /** Kerry Eurodyne: reroll a Fixer-rolled Gig when the expected roll (plan fit + min/max draws) beats the current one. */
  private wantsReroll(g: Game, p: PlayerId, d: Decision, w: EvalWeights): boolean {
    const plan = planFor(g, p, p, this.opts.weights.planFix);
    const gigs = g.gigsOf(p);
    // the Gig just rolled in from the Fixer is the newest friendly Gig (the engine appends it before the trigger)
    const gig = gigs[gigs.length - 1];
    if (!gig || d.source === undefined) return false;
    const steer = this.steerKinds(g, p);
    const theirs = steer ? g.gigsOf(other(p)) : [];
    const score = (v: number) => {
      const view = gigs.map((x) => (x.id === gig.id ? ({ ...x, value: v } as Gig) : x));
      const draws = v === 1 || v === gig.sides ? (gig.sides === 20 ? 3 : 1) : 0;
      const s = planScore(view, plan) * w.plan + draws * w.hand;
      return steer ? s + this.opts.weights.pkgSteer * steerCredit(steer, view, theirs) : s;
    };
    let mean = 0;
    for (let v = 1; v <= gig.sides; v++) mean += score(v);
    mean /= gig.sides;
    return mean > score(gig.value) + 0.25;
  }

  /** Jackie Welles: pay 1 €$ and lose Jackie instead of the Unit about to be defeated, when that Unit is worth more. */
  private wantsJackieSwap(g: Game, p: PlayerId, d: Decision, w: EvalWeights): boolean {
    if (d.source === undefined) return false;
    const jackie = g.c(d.source);
    const others = g.units(p).filter((c) => c.uid !== jackie.uid);
    // the victim: our Unit in the current fight, else the friendly Unit the prompt names
    const att = g.s.attack;
    const victim =
      others.find((c) => att && (att.attacker === c.uid || att.targetUnit === c.uid)) ?? others.find((c) => d.prompt.includes(`instead of ${g.name(c)}?`));
    if (!victim) return false;
    // a face-up Legend is worth more than its body: it stays useful (Go Solo, gear host) every turn
    const jackieV = unitValue(g, jackie, w) + (jackie.zone === 'legends' ? w.faceUpLegend + 6 : 0);
    return unitValue(g, victim, w) > jackieV + w.eddie;
  }

  /** El Sombrerón: pay 2 €$ for +max-Gig power only when the extra power changes the attack's outcome. */
  private wantsSombreron(g: Game, p: PlayerId, d: Decision): boolean {
    const att = g.s.attack;
    if (!att || d.source === undefined) return false;
    const host = g.c(att.attacker);
    const gain = Math.max(0, ...g.gigsOf(p).filter((x) => g.isMaxGig(x)).map((x) => x.value));
    const pa = g.power(host);
    const after = pa + gain;
    if (att.targetUnit !== null) {
      const pt = g.power(g.c(att.targetUnit));
      return pt >= pa && pt < after;
    }
    // Gig attack: reaching 10 steals a second Gig, or beating a ready rival blocker that could redirect the attack
    if (pa < 10 && after >= 10) return true;
    return g.units(other(p)).some((c) => !c.spent && g.hasKw(c, 'blocker') && g.power(c) >= pa && g.power(c) < after);
  }

  wantsMulligan(g: Game, p: PlayerId): boolean {
    const hand = g.P(p).hand.map((u) => g.def(u));
    if (this.opts.impact && this.opts.mulligan === 'rule') {
      // keep hands holding the deck's proven game-winners even if the curve is a bit off
      const winners = hand.filter((c) => cardImpact(g.P(p), c.id) >= 0.05).length;
      const cheapAny = hand.filter((c) => (c.cost ?? 9) <= 4).length;
      if (winners >= 2 && cheapAny >= 2) return false;
    }
    const cheapUnits = hand.filter((c) => c.type === 'Unit' && (c.cost ?? 9) <= 4).length;
    const cheap = hand.filter((c) => (c.cost ?? 9) <= 4).length;
    const sellable = hand.filter((c) => c.sellable).length;
    return !(cheapUnits >= 1 && cheap >= 3 && sellable >= 1);
  }

  /**
   * How much a Unit is worth to target or keep, for p's Unit sub-choices. By the hand weights (FAST_WEIGHTS), as always;
   * with the weights' `subChoiceEval` (REVIEW_2026-11-24 B7) by unitValue on p's own evaluation weights instead, so a
   * choice ranks Units as the evaluation that scores the result does. The +2 for a ready Unit is on the gig scale, which
   * both weight sets anchor at gig 20.
   */
  private threat(g: Game, c: CardInst, p: PlayerId): number {
    let v = unitValue(g, c, this.opts.weights.subChoiceEval ? this.w(g, p) : FAST_WEIGHTS);
    if (!c.spent) v += 2; // ready units can attack/block
    return v;
  }

  private chooseUnitOpt(g: Game, d: Decision): number {
    const p = d.player;
    const opts = d.options;
    const real = opts.map((o, i) => ({ o, i })).filter(({ o }) => o.uid !== undefined);
    const none = opts.findIndex((o) => o.key === 'none');
    if (!real.length) return Math.max(0, none);
    const units = real.map(({ o, i }) => ({ c: g.c(o.uid!), i }));
    if (d.tag === 'equip') {
      const gearId = d.source !== undefined ? g.c(d.source).defId : '';
      if (isSpendTriggerGear(gearId)) {
        const leg = units.find(({ c }) => c.zone === 'legends');
        if (leg) return leg.i;
      }
      if (this.opts.equipSolo) {
        const P = g.P(p);
        const next = P.eddies.length + P.legends.length;
        const solo = units.find(({ c }) => c.zone === 'legends' && c.faceUp && g.hasKw(c, 'goSolo') && g.playCost(c.uid, p, 'goSolo') <= next);
        if (solo) return solo.i;
      }
      const field = units.filter(({ c }) => c.zone === 'field');
      const pool = field.length ? field : units;
      pool.sort((a, b) => Number(a.c.lag) - Number(b.c.lag) || Number(a.c.spent) - Number(b.c.spent) || g.power(b.c) - g.power(a.c));
      return pool[0].i;
    }
    if (d.tag === 'call') {
      // only known face-down legends can be chosen on purpose; otherwise it's a blind pick
      const known = units.filter(({ c }) => c.known);
      if (known.length) {
        known.sort((a, b) => cardValue(b.c.defId) - cardValue(a.c.defId));
        return known[0].i;
      }
      return units[0].i;
    }
    // own vs rival units
    const mine = units.filter(({ c }) => c.controller === p);
    const theirs = units.filter(({ c }) => c.controller !== p);
    if (d.tag === 'adrenaline' || d.tag === 'lagAttack') {
      // "may attack this turn" only helps a ready Unit that is lagging and couldn't otherwise attack (what it may attack)
      const wants: ('units' | 'gigs' | null)[] = d.tag === 'adrenaline' ? ['units', 'gigs', null] : ['gigs', null];
      const lagging = mine.filter(({ c }) => {
        const perm = g.lagPermission(c);
        return c.lag && !c.spent && perm !== 'any' && wants.includes(perm);
      });
      if (lagging.length) {
        lagging.sort((a, b) => g.power(b.c) - g.power(a.c));
        return lagging[0].i;
      }
    }
    if (d.tag === 'bottomdeckOwn' && mine.length) {
      // BOT-E: a friendly Unit given up as the price of the effect (Unlikely Bond): the least valuable one
      mine.sort((a, b) => this.threat(g, a.c, p) - this.threat(g, b.c, p));
      return mine[0].i;
    }
    let intent = d.intent;
    if (!intent) intent = theirs.length && !mine.length ? 'harm' : 'help';
    if (intent === 'harm') {
      const pool = theirs.length ? theirs : units;
      if (theirs.length === 0 && none >= 0) return none; // don't hurt ourselves if optional
      // BOT-D: during an attack, the rival Unit in the fight (the attacker, or the Unit our attacker fights)
      const att = g.s.attack;
      if (att) {
        const inFight = theirs.find(({ c }) => (c.uid === att.attacker || c.uid === att.targetUnit) && !(d.tag === 'spend' && c.spent));
        if (inFight) return inFight.i;
      }
      pool.sort((a, b) => this.threat(g, b.c, p) - this.threat(g, a.c, p));
      // prefer harming the rival's unit; if forced to pick own, pick our weakest
      if (!theirs.length) {
        pool.sort((a, b) => this.threat(g, a.c, p) - this.threat(g, b.c, p));
      }
      return pool[0].i;
    }
    const pool = mine.length ? mine : units;
    // help: prefer the unit that's about to fight/attack, else biggest ready
    const att = g.s.attack;
    const inFight = pool.find(({ c }) => att && (att.attacker === c.uid || att.targetUnit === c.uid));
    if (inFight) return inFight.i;
    pool.sort((a, b) => Number(a.c.spent) - Number(b.c.spent) || g.power(b.c) - g.power(a.c));
    return pool[0].i;
  }

  /** Card choices, by tag (see CARD_TAG_POLICY), never by prompt text. */
  chooseCardOpt(g: Game, d: Decision): number {
    const real = d.options.map((o, i) => ({ o, i })).filter(({ o }) => o.uid !== undefined);
    const none = d.options.findIndex((o) => o.key === 'none');
    if (!real.length) return Math.max(0, none);
    const p = d.player;
    const policy = CARD_TAG_POLICY[d.tag ?? ''] ?? (d.intent === 'harm' ? 'target' : 'take');
    if (policy === 'blind') return real[0].i;
    const facts = this.opts.weights.pkgHold !== 0 ? this.pkgFacts(g, p) : null;
    const scored = real.map(({ o, i }) => {
      const c = g.c(o.uid!);
      const mine = c.controller === p;
      // impact telemetry is per deck: a rival card is valued for the rival's deck
      let v = this.cv(c.defId) + this.opts.impactCards * cardImpact(g.P(c.controller), c.defId);
      // prefer keeping / getting cards we can cast soon
      const cost = g.def(c).cost ?? 0;
      if (mine && cost <= g.P(p).eddies.length + 3) v += 1.5;
      // own package pieces whose partner can still be had: keep them, take them (pkgHold; never for rival cards)
      if (mine && facts) v += this.opts.weights.pkgHold * holdCredit(facts, c.defId);
      return { i, v, mine };
    });
    const best = (xs: typeof scored) => [...xs].sort((a, b) => b.v - a.v || a.i - b.i)[0].i;
    const worst = (xs: typeof scored) => [...xs].sort((a, b) => a.v - b.v || a.i - b.i)[0].i;
    if (policy === 'take') return best(scored);
    if (policy === 'giveUp') return worst(scored);
    // target: hit the rival's most valuable card; only pay with our own when there is nothing else (and it's forced)
    const theirs = scored.filter((x) => !x.mine);
    if (theirs.length) return best(theirs);
    if (d.intent === 'harm' && none >= 0) return none;
    return worst(scored);
  }

  chooseGigOpt(g: Game, d: Decision): number {
    const p = d.player;
    const real = d.options.map((o, i) => ({ o, i })).filter(({ o }) => o.gig !== undefined);
    const none = d.options.findIndex((o) => o.key === 'none');
    if (!real.length) return Math.max(0, none);
    const gigs = real.map(({ o, i }) => ({ x: g.gig(o.gig!), i }));
    const myPlan = planFor(g, p, p, this.opts.weights.planFix);
    // the package steering kinds that count now (pkgSteer set and a payoff to use them), in the plan's units
    const steer = this.steerKinds(g, p);
    const k = steer ? this.steerInPlanUnits() : 0;
    if (d.tag === 'rollIn') {
      // high plans roll big dice early; low plans roll small dice (better min odds); default: big dice
      const wantSmall = myPlan.low > myPlan.high + 0.2;
      gigs.sort((a, b) => (wantSmall ? a.x.sides - b.x.sides : b.x.sides - a.x.sides));
      if (steer) {
        // a package that steers Gigs: the die whose roll is expected to land closest to what the package wants
        // (ties keep the order above)
        const mine = g.gigsOf(p);
        const theirs = g.gigsOf(other(p));
        const expected = (x: Gig) => {
          let s = 0;
          for (let v = 1; v <= x.sides; v++) s += steerCredit(steer, [...mine, { value: v, sides: x.sides }], theirs);
          return s / x.sides;
        };
        let best = gigs[0];
        let bestV = expected(best.x);
        for (const y of gigs.slice(1)) {
          const v = expected(y.x);
          if (v > bestV + 1e-9) (best = y), (bestV = v);
        }
        return best.i;
      }
      return gigs[0].i;
    }
    const rPlan = planFor(g, other(p), p, this.opts.weights.planFix);
    /** our plan score minus the rival's, with `give` moved to the rival and `take` moved to us (plus package steering) */
    const swing = (give: Gig | null, take: Gig | null) => {
      const mineAfter = g.gigsOf(p).filter((y) => y.id !== give?.id);
      const theirsAfter = g.gigsOf(other(p)).filter((y) => y.id !== take?.id);
      if (take) mineAfter.push(take);
      if (give) theirsAfter.push(give);
      const s = planScore(mineAfter, myPlan) - planScore(theirsAfter, rPlan);
      return steer ? s + k * steerCredit(steer, mineAfter, theirsAfter) : s;
    };
    const argmax = <T>(xs: T[], f: (x: T) => number) => {
      let best = xs[0];
      let bestV = -Infinity;
      for (const x of xs) {
        const v = f(x);
        if (v > bestV) (bestV = v), (best = x);
      }
      return { best, v: bestV };
    };
    if (d.tag === 'steal') {
      // pick the gig that most improves our plan minus the rival's
      return argmax(gigs, ({ x }) => swing(null, x) + x.value * 0.05).best.i;
    }
    if (d.tag === 'swapGive') {
      // Hanako / MaxTac AV: choose the (give, take) pair with the best swing; decline an optional swap that doesn't gain
      const theirs = g.gigsOf(other(p));
      let best: { i: number; take: number; v: number } | null = null;
      for (const { x, i } of gigs) {
        if (x.controller !== p) continue;
        for (const y of theirs) {
          const v = swing(x, y);
          if (!best || v > best.v + 1e-9) best = { i, take: y.id, v };
        }
      }
      if (!best) return Math.max(0, none);
      if (none >= 0 && best.v <= swing(null, null) + 0.05) return none;
      this.pendingSwapTake = best.take;
      return best.i;
    }
    if (d.tag === 'swapTake') {
      const planned = gigs.find(({ x }) => x.id === this.pendingSwapTake);
      this.pendingSwapTake = null;
      if (planned) return planned.i;
      return argmax(gigs, ({ x }) => swing(null, x)).best.i;
    }
    // generic: intent harm -> the rival's Gig that matters most to them; help -> our best
    const mine = gigs.filter(({ x }) => x.controller === p);
    const rivals = gigs.filter(({ x }) => x.controller !== p);
    if (d.intent === 'harm' && rivals.length) {
      const theirs = g.gigsOf(other(p));
      const full = planScore(theirs, rPlan);
      return argmax(rivals, ({ x }) => full - planScore(theirs.filter((y) => y.id !== x.id), rPlan)).best.i;
    }
    const pool = mine.length ? mine : gigs;
    return argmax(pool, ({ x }) => x.value).best.i;
  }

  /** Rival Gig picked together with the friendly Gig given in a swap (the engine asks for the two separately). */
  private pendingSwapTake: number | null = null;

  /** Pick (gig, newValue) maximizing our plan score minus rival's. */
  private chooseGigValue(g: Game, d: Decision): number {
    const p = d.player;
    const myPlan = planFor(g, p, p, this.opts.weights.planFix);
    const rPlan = planFor(g, other(p), p, this.opts.weights.planFix);
    const steer = this.steerKinds(g, p);
    const k = steer ? this.steerInPlanUnits() : 0;
    const score = (override?: { gig: number; n: number }) => {
      const view = (pl: PlayerId) =>
        g.gigsOf(pl).map((x) => (override && x.id === override.gig ? ({ ...x, value: override.n } as Gig) : x));
      const s = planScore(view(p), myPlan) - planScore(view(other(p)), rPlan);
      return steer ? s + k * steerCredit(steer, view(p), view(other(p))) : s;
    };
    let bestI = d.options.findIndex((o) => o.key === 'none');
    let bestV = score();
    d.options.forEach((o: Opt, i) => {
      if (o.gig === undefined) return;
      const v = score({ gig: o.gig, n: o.n! });
      if (v > bestV + 1e-6) {
        bestV = v;
        bestI = i;
      }
    });
    return bestI < 0 ? 0 : bestI;
  }

  private chooseModeOpt(g: Game, d: Decision): number {
    const p = d.player;
    if (d.tag === 'cardType') {
      // Misty: name the card type most common among the cards left in our own deck (its make-up is known, its order not)
      const n = d.options.map((o) => g.P(p).deck.filter((u) => g.def(u).type === o.label).length);
      return n.indexOf(Math.max(...n));
    }
    if (d.tag === 'foolOnTheHill') {
      // the rival chooses for the Fool's player: trash the two revealed cards when they are worth more than two unknown
      // draws (an average card of the pool), else let them be added to hand
      const owner = other(p);
      const top = g.P(owner).deck.slice(0, 2);
      const revealed = top.reduce((a, u) => a + cardValue(g.c(u).defId), 0) / Math.max(1, top.length);
      const add = d.options.findIndex((o) => /^Add/.test(o.label));
      const trash = d.options.findIndex((o) => /^Trash/.test(o.label));
      if (add >= 0 && trash >= 0) return revealed > AVERAGE_CARD_VALUE ? trash : add;
    }
    if (this.opts.modeFix) return modeFixChoice(g, d);
    const rivalUnits = g.units(other(p));
    const myUnits = g.units(p);
    const rivalReady = rivalUnits.filter((c) => !c.spent);
    const scoreLabel = (label: string): number => {
      let s = 1;
      const m = label.match(/Draw (\d)/i);
      if (m) s = Math.max(s, 3.5 * +m[1]);
      if (/defeat|bottom-deck/i.test(label)) s = Math.max(s, rivalUnits.length ? 9 : 0);
      if (/can't attack/i.test(label)) s = Math.max(s, rivalReady.length ? 5 : 0.5);
      if (/spend a rival/i.test(label)) s = Math.max(s, rivalReady.length ? 6 : 0);
      if (/-\d power/i.test(label)) s = Math.max(s, rivalUnits.length ? 4 : 0);
      if (/\+\d power/i.test(label)) s = Math.max(s, myUnits.some((c) => !c.spent) || g.s.attack ? 4 : 1);
      if (/can't be defeated/i.test(label)) s = Math.max(s, g.s.attack ? 7 : 2);
      if (/attack ready/i.test(label)) s = Math.max(s, rivalReady.length ? 4 : 0);
      if (/Go Solo/i.test(label)) s = Math.max(s, g.P(p).legends.some((u) => g.c(u).faceUp && g.hasKw(u, 'goSolo')) ? 4 : 0);
      return s;
    };
    const scores = d.options.map((o) => scoreLabel(o.label));
    // when the rival chooses an effect for us, the rival picks the weaker one
    const harmful = d.tag === 'rivalChoice';
    let best = 0;
    scores.forEach((s, i) => {
      if (harmful ? s < scores[best] : s > scores[best]) best = i;
    });
    return best;
  }
}

/**
 * HeuristicOptions.modeFix: chooseModeOpt's label scores with the bot audit's fixes (modefix-with-calls.patch,
 * reports/private/chicago/audit-2026-12-13/BOT_AUDIT.md step 4, misfires M1-M6 and W1). The old rule above is untouched.
 */
function modeFixChoice(g: Game, d: Decision): number {
  // when the rival chooses an effect for us, the rival picks the weaker one, and the labels are read from the side of the
  // card's controller (Gunpoint Diplomacy: "attack ready Units" needs the chooser's ready Units, "+3 power" the
  // controller's Unit), not the chooser's (M5)
  const harmful = d.tag === 'rivalChoice';
  const me = harmful ? other(d.player) : d.player;
  const rivalUnits = g.units(other(me));
  const myUnits = g.units(me);
  const rivalReady = rivalUnits.filter((c) => !c.spent);
  const deckLeft = g.P(me).deck.length;
  // a Legend's Call outside an attack (Muamar, Wakako, Dexter, Padre): Draw 1 over its other mode (W1: REVIEW_2026-11-26
  // K2, Draw 1 played out better for all four Calls, with a Medium continuation, SIM_VERSION 13)
  const quietCall = !g.s.attack && d.source !== undefined && g.def(g.c(d.source)).type === 'Legend';
  const scoreLabel = (label: string): number => {
    let s = 1;
    const m = label.match(/Draw (\d)/i);
    // drawing from an empty deck loses the game (zones.ts draw) (M6)
    if (m) s = deckLeft >= +m[1] ? Math.max(s, 3.5 * +m[1]) : -1;
    // "can't be defeated" is protection, not removal (M1); a power-0 clause needs a rival Unit with power 0 (M4, Towerfall)
    if (/defeat|bottom-deck/i.test(label) && !/can't be defeated/i.test(label)) {
      const hit = /power 0/i.test(label) ? rivalUnits.some((c) => g.power(c) === 0) : rivalUnits.length > 0;
      s = Math.max(s, hit ? 9 : 0);
    }
    if (/can't attack/i.test(label)) s = Math.max(s, rivalReady.length ? 5 : 0.5);
    if (/spend a rival/i.test(label)) s = Math.max(s, rivalReady.length ? 6 : 0);
    if (/-\d power/i.test(label)) s = Math.max(s, rivalUnits.length ? 4 : 0);
    // "+N power" needs a friendly Unit (M3); protection with no friendly Unit does nothing (M2)
    if (/\+\d power/i.test(label)) s = Math.max(s, myUnits.length > 0 && (myUnits.some((c) => !c.spent) || g.s.attack) ? 4 : 1);
    if (/can't be defeated/i.test(label)) s = Math.max(s, !myUnits.length ? 0 : g.s.attack ? 7 : 2);
    if (/attack ready/i.test(label)) s = Math.max(s, rivalReady.length ? 4 : 0);
    if (/Go Solo/i.test(label)) s = Math.max(s, g.P(me).legends.some((u) => g.c(u).faceUp && g.hasKw(u, 'goSolo')) ? 4 : 0);
    return quietCall && !m ? Math.min(s, 3) : s;
  };
  const scores = d.options.map((o) => scoreLabel(o.label));
  let best = 0;
  scores.forEach((s, i) => {
    if (harmful ? s < scores[best] : s > scores[best]) best = i;
  });
  return best;
}

const r1 = (x: number) => Math.round(x * 10) / 10;

/** HeuristicOptions.engineGear (and engineFade, engineLive): the weights with engineGear set to `n`; the same object when n is 0. */
function withEngineGear(w: EvalWeights, n: number, fade: boolean, live: boolean): EvalWeights {
  return n ? { ...w, engineGear: n, ...(fade ? { engineGearFade: 1 } : {}), ...(live ? { engineGearLive: 1 } : {}) } : w;
}

/** HeuristicOptions.readyTricks: the weights with readyTrick and readyCall set to `n`; the same object when n is 0. */
function withReadyTricks(w: EvalWeights, n: number): EvalWeights {
  return n ? { ...w, readyTrick: n, readyCall: n } : w;
}

/** The mean cardValue over the card pool (a card the chooser can't see is valued at this). */
const AVERAGE_CARD_VALUE = (() => {
  const xs = CARDS.filter((c) => c.type !== 'Legend').map((c) => cardValue(c.id));
  return xs.reduce((a, x) => a + x, 0) / xs.length;
})();

/**
 * DecisionScores → the compact telemetry form (ScoreRecord): values relative to the chosen option, best first, at most
 * MAX_SCORED_OPTIONS; the claimed margin; for deep main-phase decisions the 1-ply rank of the chosen move and the deep
 * rank of the 1-ply screen's top. null when the scores are not for `d` or fewer than two options were valued.
 */
export function compactScores(s: DecisionScores | null, d: Decision): ScoreRecord | null {
  if (!s || s.d !== d || s.opts.length < 2) return null;
  const mine = s.opts.find((x) => x.i === s.chosen);
  if (!mine) return null;
  const sorted = [...s.opts].sort((a, b) => b.v - a.v);
  const other = Math.max(...s.opts.filter((x) => x !== mine).map((x) => x.v));
  const rec: ScoreRecord = {
    by: s.scale,
    o: sorted.slice(0, MAX_SCORED_OPTIONS).map((x) => [x.i, r1(x.v - mine.v)]),
    m: r1(mine.v - other),
  };
  if (s.kind === 'sell') rec.sell = true;
  if (s.screen && s.screen.length > 1) {
    const screen = [...s.screen].sort((a, b) => b.v - a.v);
    rec.r1 = screen.findIndex((x) => x.i === s.chosen);
    // the screen's top in the bot's final order: the chosen first, then the rest by value. Without drawAhead the chosen
    // is the rollouts' top (sorted[0]), so this is its rank in `sorted`; drawAhead can choose the rollouts' second
    // (m < 0), and the chosen still ranks 0 here
    const rest = sorted.filter((x) => x !== mine).findIndex((x) => x.i === screen[0].i);
    rec.rd = screen[0].i === s.chosen ? 0 : rest < 0 ? -1 : 1 + rest;
  }
  if (s.worlds && s.worlds.length > 1) rec.nw = s.worlds.length;
  return rec;
}

/**
 * adaptWorlds (HeuristicOptions): the candidates of `live` settled against the leader after k worlds. The leader is the
 * first with the best mean over its first k values plus its offset; another is settled when it trails the leader by more
 * than margin / √k, or (equal > 0, from 2 worlds on) when |gap| + 2 × the paired SE of the gap is under `equal`. Never
 * the leader; in the order of `live`.
 */
export function adaptSettled(vals: readonly (readonly number[])[], off: readonly number[], live: readonly number[], k: number, margin: number, equal: number): number[] {
  const mean = (c: number) => {
    let s = 0;
    for (let j = 0; j < k; j++) s += vals[c][j];
    return s / k + off[c];
  };
  let lead = live[0];
  let leadV = mean(lead);
  for (const c of live) {
    const v = mean(c);
    if (v > leadV) {
      leadV = v;
      lead = c;
    }
  }
  const thr = margin / Math.sqrt(k);
  return live.filter((c) => {
    if (c === lead) return false;
    const gap = leadV - mean(c);
    if (gap > thr) return true;
    if (equal > 0 && k >= 2) {
      const d: number[] = [];
      for (let j = 0; j < k; j++) d.push(vals[lead][j] - vals[c][j]);
      return Math.abs(gap) + 2 * standardError(d) < equal;
    }
    return false;
  });
}

/** Standard error of the mean of xs (sample SD / √n); 0 for fewer than 2 values. */
export function standardError(xs: readonly number[]): number {
  const n = xs.length;
  if (n < 2) return 0;
  const m = xs.reduce((a, x) => a + x, 0) / n;
  const v = xs.reduce((a, x) => a + (x - m) ** 2, 0) / (n - 1);
  return Math.sqrt(v / n);
}

/**
 * The ordinary play of a Legend (4.5) when Go Solo for the same Legend is offered at no higher cost: Go Solo makes the same
 * Unit, ready and free to attack this turn (11.29.1), so the ordinary play is never better. The 1-ply screen values the two
 * alike (it scores the position before any attack), so without this the noise chose between them.
 */
export function dominatedLegendPlay(g: Game, p: PlayerId, a: Action, actions: readonly Action[]): boolean {
  if (a.type !== 'playLegend') return false;
  return actions.some((x) => x.type === 'goSolo' && x.uid === a.uid) && g.playCost(a.uid, p, 'goSolo') <= g.playCost(a.uid, p);
}

/** A Call of a face-down Legend whose identity its controller doesn't know (every such Call looks the same). */
export function isUnknownCall(g: Game, a: Action | Reaction): boolean {
  return a.type === 'call' && !g.c(a.uid).known;
}

/** The fast policy's score of a main-phase action (also ranks candidates before the lookahead cap). */
function fastPrior(g: Game, a: Action): number {
  switch (a.type) {
    case 'play':
      return cardValue(g.c(a.uid).defId);
    case 'attack': {
      if (g.power(g.c(a.uid)) === 0) return -1;
      if (a.targetGigs !== null) return 30;
      if (a.targetUnit !== null) return g.fightOutcome(a.uid, a.targetUnit).a === 'win' ? 12 + unitValue(g, g.c(a.targetUnit), FAST_WEIGHTS) : -5;
      return 0;
    }
    case 'goSolo':
      return 8;
    case 'playLegend':
      // the same Legend as Go Solo, but it enters with Lag (can't attack this turn) and keeps its orientation: rank it
      // below Go Solo so it only wins when Go Solo isn't offered (e.g. taxed by Riot Shield)
      return 6;
    case 'activate':
      return 6;
    case 'call':
      return 5;
    default:
      return 0;
  }
}

/**
 * The reactions a decision valued, as lastScores options: per-world values from `vals` (an unknown Call is the mean over
 * every unknown slot, as pickReaction values it), plus pickReaction's 0.5 for a Call. Options never valued are left out.
 */
function reactionScores(g: Game, rx: Reaction[], vals: (r: Reaction) => number[] | null, gradeVals?: (r: Reaction) => number[] | null): ScoredOption[] {
  const unknown = rx.filter((r) => isUnknownCall(g, r));
  // an unknown Call: the mean over every unknown slot, world by world
  const valuesOf = (r: Reaction, f: (r: Reaction) => number[] | null): number[] | null => {
    if (!isUnknownCall(g, r)) return f(r);
    const all = unknown.map(f);
    return all.every((x): x is number[] => x !== null) && all.length ? all[0].map((_, k) => all.reduce((a, x) => a + x[k], 0) / all.length) : null;
  };
  const out: ScoredOption[] = [];
  for (let i = 0; i < rx.length; i++) {
    const r = rx[i];
    const w = valuesOf(r, vals);
    if (!w || !w.length) continue;
    const off = r.type === 'call' ? 0.5 : 0;
    const gw = gradeVals ? valuesOf(r, gradeVals) : null;
    out.push({ i, v: w.reduce((a, x) => a + x, 0) / w.length + off, w, off, ...(gw && gw.length === w.length ? { g: gw } : {}) });
  }
  return out;
}

/**
 * Best reaction by `value`, keeping "no reaction" unless an option beats it by 0.5. Unknown Calls (face-down Legends
 * the defender can't tell apart) are one option valued as their average, so the choice never depends on which
 * face-down Legend is which; the first unknown slot is played.
 */
async function pickReaction(g: Game, rx: Reaction[], endIdx: number, baseV: number, value: (r: Reaction) => Promise<number>) {
  let bestI = endIdx >= 0 ? endIdx : 0;
  let bestV = baseV;
  const unknown = rx.map((_r, i) => i).filter((i) => isUnknownCall(g, rx[i]));
  for (let i = 0; i < rx.length; i++) {
    if (i === endIdx) continue;
    let v: number;
    if (unknown.includes(i)) {
      if (i !== unknown[0]) continue;
      let sum = 0;
      for (const k of unknown) sum += await value(rx[k]);
      v = sum / unknown.length;
    } else v = await value(rx[i]);
    if (rx[i].type === 'call') v += 0.5; // using a reaction-time call is efficient
    if (v > bestV + 0.5) {
      bestV = v;
      bestI = i;
    }
  }
  return { bestI, bestV };
}

/**
 * In lookahead clones the deciding player must not peek at hidden information. Re-deals everything `viewer` can't see:
 * both decks are shuffled, the rival's hand is re-dealt from the rival's unseen cards (hand + deck), and the identities
 * of face-down Legends are permuted among the slots the viewer can't tell apart (own face-down Legends not looked at,
 * every rival face-down Legend). The viewer's own hand and every public zone are untouched.
 *
 * Since SIM_VERSION 13 (REVIEW_2026-11-25 C5) the cards both players know are in the rival's hand (`PlayerState.shown`:
 * revealed into it, or taken into it from a public zone) stay where they are, and only the other cards are re-dealt,
 * into the same places in the hand. With none known every random number is drawn as before, so the deal is the same.
 *
 * Blank Eddies (sealed play with fewer than 3 Legends, game/zones.ts addBlankEddies) are re-dealt with their owner's unseen
 * cards: by identity, so the Eddies keep their uids. Only a game with blank Eddies draws random numbers for it.
 *
 * `prior` (research, 2026-12-09; HeuristicOptions.memSeen / memCounter, from a match memory, src/ai/matchMemory.ts): a
 * weight per rival card id (absent = 1). The re-dealt part of the rival's hand is then drawn without replacement with
 * chance proportional to the weight (one key per unseen card, Efraimidis–Spirakis), the rest of the rival's deck keeping
 * its shuffled order. null or absent (every bot by default) = the uniform deal, every random number drawn as before.
 */
export function hideInfo(g: Game, viewer: PlayerId, prior?: Readonly<Record<string, number>> | null) {
  // deck order is unknown to everyone
  for (const pl of [0, 1] as PlayerId[]) shuffleInPlace(g.s, g.P(pl).deck);
  // the rival's hand is unknown, but for the cards both know: re-deal the rest from the rival's unseen cards (hand + deck)
  const r = other(viewer);
  const R = g.P(r);
  const shown = R.shown ?? null;
  const kept = shown ? R.hand.filter((u) => shown.includes(u)) : [];
  const hand = R.hand;
  const unseen = kept.length ? hand.filter((u) => !kept.includes(u)) : hand;
  const n = unseen.length;
  for (const u of unseen) g.c(u).zone = 'deck';
  R.deck.push(...unseen);
  R.hand = [];
  shuffleInPlace(g.s, R.deck);
  if (prior && n > 0) {
    // the largest keys ln(u) / w are a weighted draw without replacement; they go to the top of the deck, in deck order
    const key = new Map<number, number>();
    for (const u of R.deck) key.set(u, Math.log(nextRandom(g.s) || Number.MIN_VALUE) / (prior[g.c(u).defId] ?? 1));
    const pick = new Set([...R.deck].sort((x, y) => key.get(y)! - key.get(x)! || x - y).slice(0, n));
    R.deck = [...R.deck.filter((u) => pick.has(u)), ...R.deck.filter((u) => !pick.has(u))];
  }
  for (let i = 0; i < n; i++) g.drawRaw(r);
  if (kept.length) {
    // the known cards keep their places; the re-dealt ones fill the others in the order they were drawn
    const dealt = R.hand;
    let k = 0;
    R.hand = hand.map((u) => (kept.includes(u) ? u : dealt[k++]));
  }
  // blank Eddies (sealed play): nobody has seen them, so each may be any card of its owner's the viewer has not seen
  for (const pl of [0, 1] as PlayerId[]) {
    const P = g.P(pl);
    const blanks = P.eddies.filter((u) => g.c(u).blank);
    if (!blanks.length) continue;
    const pool = [...blanks, ...P.deck, ...(pl === r ? P.hand.filter((u) => !kept.includes(u)) : [])];
    const ids = shuffleInPlace(g.s, pool.map((u) => g.c(u).defId).sort());
    pool.forEach((u, k) => (g.c(u).defId = ids[k]));
  }
  // face-down Legends: the viewer knows which Legends are in each pool, not which slot holds which
  const permute = (uids: number[]) => {
    if (uids.length < 2) return;
    // sorted first, so the deal never depends on the true order
    const ids = shuffleInPlace(
      g.s,
      uids.map((u) => g.c(u).defId).sort(),
    );
    uids.forEach((u, k) => (g.c(u).defId = ids[k]));
  };
  permute(g.P(viewer).legends.filter((u) => !g.c(u).faceUp && !g.c(u).known));
  permute(R.legends.filter((u) => !g.c(u).faceUp));
}

/**
 * drawAhead: put on top of `pl`'s deck the card at quantile `u` (0 ≤ u < 1) of the deck's card distribution (the deck
 * sorted by card id, then uid; each card id in proportion to its copies), so `pl`'s next draw is that card. Stratified
 * quantiles (k + U) / K give each of K worlds an exact 1/K of the draw's probability. An empty deck is left alone.
 */
function stackDraw(g: Game, pl: PlayerId, u: number) {
  const deck = g.P(pl).deck;
  if (!deck.length) return;
  const sorted = [...deck].sort((x, y) => {
    const a = g.c(x).defId;
    const b = g.c(y).defId;
    return a < b ? -1 : a > b ? 1 : x - y;
  });
  const pick = sorted[Math.min(sorted.length - 1, Math.floor(u * sorted.length))];
  deck.splice(deck.indexOf(pick), 1);
  deck.unshift(pick);
}

/**
 * REVIEW_2026-12-09 round 2 (HeuristicOptions.sellLeaf): p's hand at the cut of a sell comparison's play-out, each
 * Program and Gear valued by what it could still do, in tenths of `cardValue`: castable on p's coming turn (cost within
 * p's Eddies + 1) at full value, else 0.4 of it; a Quick Program whose own play condition holds while the rival has a
 * Unit (a trick for the rival's attacks), or a spend-trigger Gear while p has a host (a free-Call Gear only with a
 * face-down Legend left), at 1.5 times. Units count 0 (never sold). Plain reads of the state; no log, no cache.
 */
function handUseValue(g: Game, p: PlayerId): number {
  const P = g.P(p);
  const eddies = P.eddies.length;
  const rivalUnits = g.units(other(p)).length > 0;
  let hosts = -1;
  let v = 0;
  for (const u of P.hand) {
    const c = g.c(u);
    const d = g.def(c);
    if (d.type !== 'Program' && d.type !== 'Gear') continue;
    const cost = g.playCost(u, p);
    let x = cardValue(c.defId) * (cost <= eddies + 1 ? 1 : 0.4);
    if (d.type === 'Program' && rivalUnits && d.keywords.includes('quick') && cost <= eddies + 1) {
      const sc = g.script(c);
      if (!sc.canPlay || sc.canPlay(g, c, p)) x *= 1.5;
    } else if (d.type === 'Gear' && isSpendTriggerGear(c.defId)) {
      if (hosts < 0) hosts = g.gearHosts(p).length;
      if (hosts > 0 && (!isFreeCallGear(c.defId) || g.faceDownLegends(p).length > 0)) x *= 1.5;
    }
    v += x / 10;
  }
  return v;
}

/**
 * Round 2 integration (HeuristicOptions.sellLeafEngine): the spend-trigger Gear in p's hand that p could equip on its
 * coming turn: cost within p's Eddies + 1 and a host (a Unit or a face-up Legend); a free-Call Gear only while p has a
 * face-down Legend left. A count; plain reads of the state.
 */
function engineInHand(g: Game, p: PlayerId): number {
  const P = g.P(p);
  let hosts = -1;
  let n = 0;
  for (const u of P.hand) {
    const c = g.c(u);
    if (!isSpendTriggerGear(c.defId) || g.def(c).type !== 'Gear') continue;
    if (g.playCost(u, p) > P.eddies.length + 1) continue;
    if (hosts < 0) hosts = g.gearHosts(p).length;
    if (hosts === 0) return 0;
    if (isFreeCallGear(c.defId) && g.faceDownLegends(p).length === 0) continue;
    n++;
  }
  return n;
}

/** sellHorizonGate: is card `uid` one the longer sell play-out is for (a Quick Program, or a spend-trigger Gear)? */
function horizonCard(g: Game, uid: number): boolean {
  const c = g.c(uid);
  const d = g.def(c);
  return (d.type === 'Program' && d.keywords.includes('quick')) || (d.type === 'Gear' && isSpendTriggerGear(c.defId));
}
