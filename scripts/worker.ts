// Worker thread: plays one game per message.
import { parentPort } from 'node:worker_threads';
import { Game, type GameOptions } from '../src/engine/engine';
import { HeuristicAgent } from '../src/ai/heuristic';
import { RandomAgent } from '../src/ai/random';
import { makeTierBot } from '../src/ai/tiers';
import { summarize, type PlayerSummary } from '../src/analysis/summarize';
import { aggregateGame, type DecisionAggregate } from '../src/analysis/decisions';
import { sellChoicesOf } from '../src/analysis/impactAdjusted';
import { aggregateSynergyGame, type SynergyAggregate } from '../src/analysis/synergies';
import { DecisionRecorder, type DecisionRecord } from '../src/engine/telemetry';
import type { Agent, Decision, DeckList } from '../src/engine/types';
import { holdCredit, packageFacts, seatPackages } from '../src/ai/packages';
import { handFeatures, plainRuleMulligan, type HandFeatures } from '../src/ai/mulligan';
import type { EvalLeaf } from '../src/analysis/evalCalibration';
import { watchLeaves } from '../src/analysis/evalRefit';
import type { EvalWeights } from '../src/ai/eval';
import { emptyCredEnds, traceCred, type CredEnds } from './cred-trace';
import { fromSpec, type AgentSpec } from './agent-spec';
export type { AgentSpec } from './agent-spec';

export interface MatchJob {
  a: DeckList;
  b: DeckList;
  seed: number;
  first: 0 | 1;
  bot: string;
  /** sealed play with fewer than 3 Legends (GameOptions.blankEddies); absent on every constructed job */
  blankEddies?: GameOptions['blankEddies'];
  /** optional per-seat agent specs (override bot) */
  agentA?: AgentSpec;
  agentB?: AgentSpec;
  /** record telemetry and return per-player summaries */
  trace?: boolean;
  /** record decision telemetry (src/engine/telemetry.ts) and return this game's aggregate (src/analysis/decisions.ts) */
  decisions?: boolean;
  /** with `decisions`: also return the raw records (for a sample dump) */
  rawDecisions?: boolean;
  /** observe the synergy packages (board snapshots on the recorder) and return this game's aggregate (src/analysis/synergies.ts) */
  synergies?: boolean;
  /**
   * with `trace`: record decisions (observe-only) to add each player's sell choices to its summary (`sellChoice`, for the
   * kept-vs-sold column of `sim analyze --impact-adjusted`)
   */
  sellSplit?: boolean;
  /**
   * scripts/package-scoring.ts: before every decision of seat A (seat 0), ask a shadow bot built from this spec, in the
   * same state with the same random stream, and count where it would choose differently (by decision kind/tag). The
   * game is the one seat A plays; the shadow only observes.
   */
  shadowA?: AgentSpec;
  /** scripts/package-scoring.ts: count seat A's sells and give-up choices of package pieces whose partner it could still get */
  piecesA?: boolean;
  /**
   * scripts/mulligan-check.ts: force seat A's (seat 0's) opening-hand decision ('keep' or 'mulligan'; omitted = its bot
   * decides) and return the hand's features with the bot's own verdict (`opening`). Nothing else in the game changes.
   */
  mulliganA?: 'keep' | 'mulligan';
  /** with or without mulliganA: return seat A's opening-hand features (`opening`) */
  openingA?: boolean;
  /**
   * scripts/eval-calibrate.ts (INFO-4): after every end phase, record evaluate()'s value and features from both seats'
   * view (`evalLeaves`, src/analysis/evalCalibration.ts). Evaluated on a copy: the game is the same with or without it.
   */
  evalLeaves?: boolean;
  /**
   * The refit (scripts/eval-refit.ts, REVIEW_2026-11-24 C.3), with `evalLeaves`: also a mid leaf at this share of the
   * live game's main-phase decisions (the position before the active seat chooses), sampled by a hash of the seed and
   * the decision's number (no random number drawn). Evaluated on a copy: the game is the same with or without it.
   */
  midLeaves?: number;
  /** with `evalLeaves`: measure the leaves' features with these weights (the value `v` stays DEFAULT_WEIGHTS') */
  leafMeasure?: EvalWeights;
  /** with `evalLeaves`: also record each leaf's value with these weights (`vc`) */
  leafCompare?: EvalWeights;
  /** with `evalLeaves`: append the refit's extra features (REFIT_EXTRA in src/analysis/evalRefit.ts) */
  leafExtra?: boolean;
  /**
   * C.1's intended-effect metric (scripts/cred-trace.ts, botcheck --cred-trace): at every end phase, each seat's Street
   * Cred parity and Gig parity (`credEnds`). Observed on the real game only: the game is the same with or without it.
   */
  credTrace?: boolean;
}
export interface MatchResult {
  a: string;
  b: string;
  seed: number;
  first: 0 | 1;
  /** null only together with `error` */
  winner: 0 | 1 | 'tie' | null;
  reason: string;
  turns: number;
  overtime: boolean;
  gigs: [number, number];
  error?: string;
  summaries?: [PlayerSummary, PlayerSummary];
  /** decision telemetry for this game, aggregated in the worker so only counts cross to the main thread */
  decisions?: DecisionAggregate;
  /** records in this game and their size as JSON, raw vs aggregated (bytes) */
  decisionSize?: { records: number; rawBytes: number; aggregateBytes: number };
  /** the raw records, only when the job asked for them */
  decisionRecords?: DecisionRecord[];
  /** synergy observation for this game, aggregated in the worker */
  synergies?: SynergyAggregate;
  /** board snapshots and card sightings this game recorded, and their size as JSON (bytes) */
  synergySize?: { boards: number; sightings: number; rawBytes: number; aggregateBytes: number };
  /** with `shadowA`: per decision kind/tag, [decisions, decisions where the shadow chose differently] */
  shadow?: Record<string, [number, number]>;
  /** with `piecesA`: seat A's package-piece sells and give-ups (see PieceCounts) */
  pieces?: PieceCounts;
  /** with `openingA` / `mulliganA`: seat A's opening hand and what was done with it */
  opening?: OpeningHand;
  /** with `evalLeaves`: one leaf per completed end phase */
  evalLeaves?: EvalLeaf[];
  /** with `credTrace`: each seat's Street Cred and Gig parity at its own and the rival's turn ends */
  credEnds?: [CredEnds, CredEnds];
}

/** Seat A's opening hand (before any mulligan), the bot's own verdict and the decision played (scripts/mulligan-check.ts). */
export interface OpeningHand extends HandFeatures {
  /** the bot's own mulligan verdict on this hand (its `mulligan` option, card impact included) */
  rule: boolean;
  /** the plain rule's verdict (`mulligan: 'plain'`: no card-impact keep) */
  plain: boolean;
  /** what was played: the forced choice, or the rule's */
  mulligan: boolean;
}

/** Seat A's agent with its opening-hand decision recorded and optionally forced. Plays exactly as `inner` otherwise. */
class MulliganProbe implements Agent {
  name: string;
  opening: OpeningHand | null = null;
  constructor(
    private inner: Agent,
    private bot: HeuristicAgent,
    private force: 'keep' | 'mulligan' | undefined,
  ) {
    this.name = inner.name;
  }
  async decide(g: Game, d: Decision): Promise<number[]> {
    if (d.kind === 'yesno' && d.tag === 'mulligan' && this.opening === null) {
      const rule = this.bot.wantsMulligan(g, d.player);
      const mulligan = this.force ? this.force === 'mulligan' : rule;
      this.opening = { ...handFeatures(g, d.player), rule, plain: plainRuleMulligan(g, d.player), mulligan };
      if (this.force) return [mulligan ? 0 : 1];
    }
    return this.inner.decide(g, d);
  }
}

/** Seat A's sells and give-up choices (discard, trash, bottom-deck from hand), and how many were package pieces with a partner still obtainable. */
export interface PieceCounts {
  sells: number;
  /** sells where at least one sellable card was such a piece */
  sellsWithPieceOption: number;
  pieceSells: number;
  giveUps: number;
  giveUpsWithPieceOption: number;
  pieceGiveUps: number;
}

const GIVE_UP_TAGS = new Set(['discard', 'trash', 'bottom', 'bottomdeck']);

/** Seat A's agent, observed: shadow decisions and package-piece counts (scripts/package-scoring.ts). Plays exactly as `inner`. */
class ObservedAgent implements Agent {
  name: string;
  shadow: Record<string, [number, number]> = {};
  pieces: PieceCounts = { sells: 0, sellsWithPieceOption: 0, pieceSells: 0, giveUps: 0, giveUpsWithPieceOption: 0, pieceGiveUps: 0 };
  constructor(
    private inner: HeuristicAgent,
    private shadowAgent: HeuristicAgent | null,
    private countPieces: boolean,
  ) {
    this.name = inner.name;
  }
  async decide(g: Game, d: Decision): Promise<number[]> {
    let alt: number[] | null = null;
    if (this.shadowAgent) {
      this.shadowAgent.syncFrom(this.inner);
      alt = await this.shadowAgent.decide(g, d);
    }
    const piece = this.countPieces ? this.pieceTest(g, d.player) : null;
    const r = await this.inner.decide(g, d);
    if (alt) {
      const key = `${d.kind}/${d.tag ?? ''}`;
      const c = (this.shadow[key] ??= [0, 0]);
      c[0]++;
      if (alt.join(',') !== r.join(',')) c[1]++;
    }
    if (piece) {
      const pick = (i: number) => d.options[i];
      if (d.kind === 'action') {
        const a = pick(r[0])?.action;
        if (a && a.type === 'sell') {
          this.pieces.sells++;
          if (d.options.some((o) => o.action?.type === 'sell' && piece(g.c(o.action.uid).defId))) this.pieces.sellsWithPieceOption++;
          if (piece(g.c(a.uid).defId)) this.pieces.pieceSells++;
        }
      } else if (d.kind === 'card' && GIVE_UP_TAGS.has(d.tag ?? '')) {
        const own = (u: number | undefined) => u !== undefined && g.c(u).controller === d.player && g.c(u).zone === 'hand';
        const chosen = r.map((i) => pick(i)?.uid).filter(own);
        if (chosen.length) {
          this.pieces.giveUps++;
          if (d.options.some((o) => own(o.uid) && piece(g.c(o.uid!).defId))) this.pieces.giveUpsWithPieceOption++;
          if (chosen.some((u) => piece(g.c(u!).defId))) this.pieces.pieceGiveUps++;
        }
      }
    }
    return r;
  }
  /**
   * A card of p's is a scarce package piece whose partner p can still get (judged before the decision): its hold credit
   * is at least ¼, i.e. at most 4 obtainable copies do its job in a `requires` package, at most 2 in a `helps` one.
   */
  private pieceTest(g: Game, p: 0 | 1): ((defId: string) => boolean) | null {
    const pkgs = seatPackages(g, p);
    if (!pkgs.length) return () => false;
    const facts = packageFacts(g, p, pkgs);
    return (id) => holdCredit(facts, id) >= 0.25;
  }
}

function mkAgent(kind: string, seed: number): Agent {
  if (kind === 'random') return new RandomAgent(seed);
  if (['easy', 'medium', 'hard', 'hard-v1', 'hard-main', 'mixed', 'fast', 'deep', 'lookahead'].includes(kind)) return makeTierBot(kind, seed);
  if (kind === 'plain') return new HeuristicAgent({ seed, noise: 0.15 });
  // 'best': Medium's agent (src/lib/changeLedger.ts maps it to medium); with the matchup profiles until SIM_VERSION 12
  return makeTierBot('medium', seed);
}

/** Play one job; a game that throws is a result with `error` (never a tie). The worker thread plays each message with it. */
export async function playJob(job: MatchJob): Promise<MatchResult> {
  let r: MatchResult;
  try {
    const A0 = job.agentA ? fromSpec(job.agentA, job.seed) : mkAgent(job.bot, job.seed);
    const observed =
      (job.shadowA || job.piecesA) && A0 instanceof HeuristicAgent ? new ObservedAgent(A0, job.shadowA ? fromSpec(job.shadowA, job.seed) : null, !!job.piecesA) : null;
    const probe = (job.mulliganA || job.openingA) && A0 instanceof HeuristicAgent ? new MulliganProbe(observed ?? A0, A0, job.mulliganA) : null;
    const A = probe ?? observed ?? A0;
    const B = job.agentB ? fromSpec(job.agentB, job.seed + 7777) : mkAgent(job.bot, job.seed + 7777);
    const g = Game.create([job.a, job.b], [A, B], {
      seed: job.seed,
      first: job.first,
      log: false,
      trace: job.trace,
      blankEddies: job.blankEddies,
    });
    // the recorder only observes (tests/decision-telemetry.test.ts): with or without it the game is the same
    // with decisions, also the bots' own option scores (INFO-6): read after each answer, aggregated here like the rest
    const rec = job.decisions || job.synergies || (job.sellSplit && job.trace) ? new DecisionRecorder({ boards: !!job.synergies, scores: !!job.decisions }) : null;
    g.telemetry = rec;
    // observe after every end phase of this game, and at sampled main-phase decisions (clones are separate objects, so
    // lookahead is not observed)
    const leaves: EvalLeaf[] | null = job.evalLeaves ? watchLeaves(g, job.seed, { mid: job.midLeaves, measure: job.leafMeasure, compare: job.leafCompare, extra: job.leafExtra }) : null;
    const credEnds = job.credTrace ? emptyCredEnds() : null;
    if (credEnds) traceCred(g, credEnds);
    const s = await g.run();
    let decisions: Pick<MatchResult, 'decisions' | 'decisionSize' | 'decisionRecords' | 'synergies' | 'synergySize'> = {};
    const summaries = job.trace ? summarize(s) : undefined;
    if (rec) {
      const records = rec.finish(g);
      if (job.sellSplit && summaries) for (const p of [0, 1] as const) summaries[p].sellChoice = sellChoicesOf(records, p);
      if (job.decisions) {
        const agg = aggregateGame({ records, players: [s.players[0], s.players[1]], winner: s.winner, bots: rec.bots });
        decisions = {
          decisions: agg,
          decisionSize: { records: records.length, rawBytes: JSON.stringify(records).length, aggregateBytes: JSON.stringify(agg).length },
          ...(job.rawDecisions ? { decisionRecords: records } : {}),
        };
      }
      if (job.synergies) {
        const lists = [job.a, job.b] as const;
        const player = (p: 0 | 1) => ({ listId: s.players[p].listId, name: s.players[p].name, legends: lists[p].legends, main: lists[p].main });
        const agg = aggregateSynergyGame({
          records,
          boards: rec.boards,
          sightings: rec.sightings,
          players: [player(0), player(1)],
          winner: s.winner,
          first: s.first,
          turns: s.turn,
        });
        decisions.synergies = agg;
        decisions.synergySize = { boards: rec.boards.length, sightings: rec.sightings.length, rawBytes: JSON.stringify(rec.boards).length + JSON.stringify(rec.sightings).length, aggregateBytes: JSON.stringify(agg).length };
      }
    }
    r = {
      a: job.a.name,
      b: job.b.name,
      seed: job.seed,
      first: job.first,
      winner: s.winner,
      reason: s.winReason,
      turns: s.turn,
      overtime: s.overtime,
      gigs: [s.players[0].gigs.length, s.players[1].gigs.length],
      summaries,
      ...decisions,
      ...(observed && job.shadowA ? { shadow: observed.shadow } : {}),
      ...(observed && job.piecesA ? { pieces: observed.pieces } : {}),
      ...(probe?.opening ? { opening: probe.opening } : {}),
      ...(leaves ? { evalLeaves: leaves } : {}),
      ...(credEnds ? { credEnds } : {}),
    };
  } catch (e: any) {
    // an exception is an error, never a result: callers report it and leave the game out of every tally
    r = { a: job.a.name, b: job.b.name, seed: job.seed, first: job.first, winner: null, reason: 'error', turns: 0, overtime: false, gigs: [0, 0], error: String(e?.stack ?? e) };
  }
  return r;
}

parentPort?.on('message', async (job: MatchJob) => {
  parentPort!.postMessage(await playJob(job));
});
