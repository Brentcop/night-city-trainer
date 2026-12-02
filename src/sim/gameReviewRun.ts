// The Game review of a recorded practice game: re-simulate it (your seat replays your answers, the bot plays itself),
// grade both seats with the match reviewer's oracle in the same way (since 2026-11-25: your moves too, with the coach's
// grade from play kept beside each for reference; a seat's rare costly ratings, CHECK_GIGS or more behind, checked again with Hard play-outs;
// since 2026-12-01 every Mistake and Blunder of both seats played on to the end of the game, docs/REVIEW_2026-12-01.md R1),
// and turn the result into the stored record (src/lib/gameReview.ts). One function for the browser's review worker and
// the CLI (scripts/review.ts), so both rate a game the same way. The replay is strict (src/sim/practiceReview.ts): a
// record from another simulator version that does not keep both seats' answers and its position, or one that no longer
// replays as the game that was played (or no longer reaches the position recorded with it), is a ReplayDiverged. The
// record names the simulator version that measured it and, when another, the game's own (gameSimVersion). The
// win-chance line (runWinChance, since 2026-12-01) is worked out after the ratings, so they can be shown and kept first.
import { ReplayDiverged, reviewGame, winChanceLine } from '../ai/reviewer';
import type { Agent, DeckList, PlayerId } from '../engine/types';
import { parseRecord, type GameRecord } from '../lib/gameRecord/notation';
import { recordReviewSpec } from '../lib/gameRecord/recordReview';
import { buildReviewRecord, chanceOfLine, confirmFlag, GAME_REVIEW_CHANCE, GAME_REVIEW_CONFIRM, GAME_REVIEW_HARD, GAME_REVIEW_ROLLOUTS, GAME_REVIEW_TO_END, HARD_CHECK_MAX_FLAGS, hardFlag, toEndFlag, type CoachRating, type GameReviewRecord } from '../lib/gameReview';
import { checkReplayed, practiceAgents, refuseOtherVersion, replayedEnd, type PracticeReviewSpec, type ReplayedEnd } from './practiceReview';

// The play-outs and confirmation worlds are part of how a review is measured: they live beside REVIEW_MEASURE in
// src/lib/gameReview.ts (the store checks a stored review against them without loading the oracle).
export { GAME_REVIEW_CHANCE, GAME_REVIEW_CONFIRM, GAME_REVIEW_HARD, GAME_REVIEW_ROLLOUTS, GAME_REVIEW_TO_END };

export interface GameReviewJob {
  /** the practice replay's id */
  id: string;
  spec: PracticeReviewSpec;
  /** your moves the coach graded during play (src/lib/gameReview.ts coachRatingOf): kept beside the review's ratings, for reference */
  coach: CoachRating[];
  rollouts?: number;
  /** fresh worlds a flagged move (Slip or worse, a wide close call) is confirmed on (default GAME_REVIEW_CONFIRM; 0: not confirmed) */
  confirm?: number;
  /** fresh worlds a rating CHECK_GIGS or more behind is checked on with Hard play-outs, in a seat with at most HARD_CHECK_MAX_FLAGS of them (default GAME_REVIEW_HARD; 0: not checked) */
  hard?: number;
  /** fresh worlds every Mistake and Blunder is played on to the end of the game in (default GAME_REVIEW_TO_END; 0: not checked) */
  toEnd?: number;
  /** worlds each point of the win-chance line is played on in (runWinChance; default GAME_REVIEW_CHANCE; 0: no line) */
  chance?: number;
  /** the oracle's seed (default: the game seed) */
  oracleSeed?: number;
  /** when the review is made (ISO; stored with it) */
  made: string;
}

/**
 * The progress of a review: decisions rated and the turn reached; then, while Mistakes and Blunders are played on to the
 * end of the game, `check` = [moves checked, moves to check].
 */
export type ReviewProgress = (decisions: number, turn: number, check?: [number, number]) => void;

/**
 * The win-chance line of a rated game (src/ai/reviewer.ts winChanceLine), added to its record: replayed from the answers
 * the record keeps, every turn end played on to the end in `job.chance` worlds (GAME_REVIEW_CHANCE) from the record's
 * oracle seed. The record as it was when the line is off, the record keeps no answers, or `shouldStop` stops it.
 */
export async function runWinChance(job: Pick<GameReviewJob, 'spec' | 'chance'>, rec: GameReviewRecord, onProgress?: (done: number, total: number) => void, shouldStop?: () => boolean): Promise<GameReviewRecord> {
  const worlds = job.chance ?? GAME_REVIEW_CHANCE;
  if (worlds <= 0 || !rec.answers) return rec;
  const line = await winChanceLine({ decks: job.spec.decks, seed: job.spec.seed, first: rec.first }, rec.answers, { worlds, seed: rec.oracleSeed, onProgress, shouldStop });
  return line ? { ...rec, chance: chanceOfLine(line) } : rec;
}

export async function runGameReview(job: GameReviewJob, onProgress?: ReviewProgress): Promise<GameReviewRecord> {
  const q = job.spec;
  refuseOtherVersion(q);
  let turn = 0;
  const agents = practiceAgents(q);
  const tracked = agents.map((a) => ({
    name: a.name,
    choosesPayment: a.choosesPayment,
    choosesOrder: a.choosesOrder,
    confirmsEndTurn: a.confirmsEndTurn,
    decide: (g: Parameters<typeof a.decide>[0], d: Parameters<typeof a.decide>[1]) => ((turn = g.s.turn), a.decide(g, d)),
  }));
  const me = q.pvp?.seat ?? 0;
  const names: [string, string] = q.pvp ? (me === 0 ? ['you', 'rival'] : ['rival', 'you']) : ['you', q.botLevel];
  const confirm = job.confirm ?? GAME_REVIEW_CONFIRM;
  const hard = job.hard ?? GAME_REVIEW_HARD;
  const toEnd = job.toEnd ?? GAME_REVIEW_TO_END;
  let end = null as ReplayedEnd | null;
  let rated = 0;
  const review = await reviewGame(
    { decks: q.decks, seed: q.seed, first: q.first, agents: [tracked[0]!, tracked[1]!], agentNames: names },
    {
      rollouts: job.rollouts ?? GAME_REVIEW_ROLLOUTS,
      seats: [0, 1],
      keepAnswers: true,
      ...(confirm > 0 ? { confirm: { worlds: confirm, flag: confirmFlag } } : {}),
      ...(hard > 0 ? { hardCheck: { worlds: hard, maxFlags: HARD_CHECK_MAX_FLAGS, flag: hardFlag } } : {}),
      ...(toEnd > 0 ? { toEnd: { worlds: toEnd, flag: toEndFlag } } : {}),
      ...(job.oracleSeed !== undefined ? { oracleSeed: job.oracleSeed } : {}),
      onProgress: (n) => onProgress?.((rated = n), turn),
      onCheck: (done, total) => onProgress?.(rated, turn, [done, total]),
      onEnd: (s) => (end = replayedEnd(s)),
    },
  );
  checkReplayed(q, agents, end!);
  return buildReviewRecord(review, job.coach, { id: job.id, made: job.made, me, confirm, hard, toEnd, ...(q.simVersion !== undefined ? { gameSimVersion: q.simVersion } : {}) });
}

// ---------------------------------------------------------------------------------------------------- a game record

/**
 * The Game review of a game imported as a record (src/lib/gameRecord/simImport.ts: a game played on
 * cyberpunk-tcg-sim.online), replayed through the record's own replay (src/lib/gameRecord/recordReview.ts) and rated
 * with the same oracle, confirmation, Hard check, check to the end and win-chance line as a practice game. Only `me` is
 * rated: the other seat's hand was never seen (the record holds one sample of it), so its moves are not.
 */
export interface RecordReviewJob {
  /** the imported game's id */
  id: string;
  /** the full-information record (one sample of the hidden cards), as text */
  record: string;
  /** the record's two decks (its header may write a deck `?`) */
  decks: [DeckList, DeckList];
  /** the seat rated */
  me: PlayerId;
  /** the replay's seed (any seed replays the same game), and the oracle's */
  seed: number;
  made: string;
  rollouts?: number;
  confirm?: number;
  hard?: number;
  toEnd?: number;
  chance?: number;
}

function readJobRecord(job: Pick<RecordReviewJob, 'record'>): GameRecord {
  const r = parseRecord(job.record);
  if (!r.record) throw new ReplayDiverged(`This game can't be reviewed: its record does not read (line ${r.errors[0]?.line ?? '?'}: ${r.errors[0]?.message ?? 'not a record'}).`);
  return r.record;
}
const recordNames = (me: PlayerId): [string, string] => (me === 0 ? ['You', 'Rival'] : ['Rival', 'You']);

export async function runRecordReview(job: RecordReviewJob, onProgress?: ReviewProgress): Promise<GameReviewRecord> {
  const spec = recordReviewSpec(readJobRecord(job), job.decks, job.seed, recordNames(job.me));
  const confirm = job.confirm ?? GAME_REVIEW_CONFIRM;
  const hard = job.hard ?? GAME_REVIEW_HARD;
  const toEnd = job.toEnd ?? GAME_REVIEW_TO_END;
  let rated = 0;
  let turn = 0;
  const tracked = spec.agents.map((a): Agent => ({ name: a.name, decide: (g, d) => ((turn = g.s.turn), a.decide(g, d)) })) as [Agent, Agent];
  const review = await reviewGame(
    { ...spec, agents: tracked },
    {
      rollouts: job.rollouts ?? GAME_REVIEW_ROLLOUTS,
      seats: [job.me],
      keepAnswers: true,
      ...(confirm > 0 ? { confirm: { worlds: confirm, flag: confirmFlag } } : {}),
      ...(hard > 0 ? { hardCheck: { worlds: hard, maxFlags: HARD_CHECK_MAX_FLAGS, flag: hardFlag } } : {}),
      ...(toEnd > 0 ? { toEnd: { worlds: toEnd, flag: toEndFlag } } : {}),
      onProgress: (n) => onProgress?.((rated = n), turn),
      onCheck: (done, total) => onProgress?.(rated, turn, [done, total]),
    },
  );
  return buildReviewRecord(review, [], { id: job.id, made: job.made, me: job.me, confirm, hard, toEnd });
}

/** The win-chance line of a rated record (runWinChance for a game record). */
export async function runRecordChance(job: RecordReviewJob, rec: GameReviewRecord, onProgress?: (done: number, total: number) => void, shouldStop?: () => boolean): Promise<GameReviewRecord> {
  const worlds = job.chance ?? GAME_REVIEW_CHANCE;
  if (worlds <= 0 || !rec.answers) return rec;
  const spec = recordReviewSpec(readJobRecord(job), job.decks, job.seed, recordNames(job.me));
  const line = await winChanceLine(spec, rec.answers, { worlds, seed: rec.oracleSeed, onProgress, shouldStop });
  return line ? { ...rec, chance: chanceOfLine(line) } : rec;
}
