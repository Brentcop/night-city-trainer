// The Game review of a game imported as a game record (a game played on cyberpunk-tcg-sim.online, src/lib/gameRecord/
// simImport.ts), apart from src/sim/gameReviewRun.ts so the practice review worker does not carry the record's parser and
// replay: it runs in its own worker (src/sim/recordReview.worker.ts), loaded only when an imported game is reviewed.
import { ReplayDiverged, reviewGame, winChanceLine } from '../ai/reviewer';
import type { Agent, DeckList, PlayerId } from '../engine/types';
import { parseRecord, type GameRecord } from '../lib/gameRecord/notation';
import { recordReviewSpec } from '../lib/gameRecord/recordReview';
import { buildReviewRecord, chanceOfLine, confirmFlag, GAME_REVIEW_CHANCE, GAME_REVIEW_CONFIRM, GAME_REVIEW_HARD, GAME_REVIEW_ROLLOUTS, GAME_REVIEW_TO_END, HARD_CHECK_MAX_FLAGS, hardFlag, toEndFlag, type GameReviewRecord } from '../lib/gameReview';
import type { ReviewProgress } from './gameReviewRun';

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
