// Web Worker: reviews one game (bot game from a tournament, or a recorded practice game) off the main thread.
import { ReplayDiverged, reviewGame, type GameReview } from '../ai/reviewer';
import { makeTierBot } from '../ai/tiers';
import { makeCoach } from '../ai/coach';
import { checkReplayed, practiceAgents, refuseOtherVersion, replayedEnd, type ReplayedEnd, type ReviewRequest } from './practiceReview';
import { runGameReview } from './gameReviewRun';
import { confirmFlag, GAME_REVIEW_CONFIRM, GAME_REVIEW_HARD, GAME_REVIEW_TO_END, HARD_CHECK_MAX_FLAGS, hardFlag, toEndFlag, type GameReviewRecord } from '../lib/gameReview';

export type { ReviewRequest };

/**
 * The match reviewer's view (a tournament game, the Game review's Play-out details tab) confirms flagged moves on fresh
 * worlds, and checks a seat's rare costly ratings (CHECK_GIGS or more behind) with Hard play-outs, exactly as the Game review does (since
 * 2026-11-25), so the two tabs do not contradict each other on a move both rate: the confirmation adds about a tenth to
 * the play-outs, the Hard check about half the review's time (docs/BOT_TOOLKIT.md §8). Since 2026-12-01 both also play
 * every Mistake and Blunder on to the end of the game (docs/REVIEW_2026-12-01.md R1), so both tabs show the same verdict.
 */
const CONFIRM = { worlds: GAME_REVIEW_CONFIRM, flag: confirmFlag };
const HARD_CHECK = { worlds: GAME_REVIEW_HARD, maxFlags: HARD_CHECK_MAX_FLAGS, flag: hardFlag };
const TO_END = { worlds: GAME_REVIEW_TO_END, flag: toEndFlag };
/**
 * `refused`: the recorded game can't be replayed as it was played (a plain sentence to show as it is). `check`: while
 * Mistakes and Blunders are played on to the end, [moves checked, moves to check].
 */
export type ReviewReply = { progress: number; turn?: number; check?: [number, number] } | { review: GameReview } | { game: GameReviewRecord } | { refused: string } | { error: string };

self.onmessage = async (e: MessageEvent<ReviewRequest>) => {
  const q = e.data;
  const post = (m: ReviewReply) => (self as unknown as Worker).postMessage(m);
  try {
    if (q.kind === 'game') {
      const game = await runGameReview(q.job, (n, turn, check) => post({ progress: n, turn, ...(check ? { check } : {}) }));
      // moves whose grading threw are shown as not counted; the console keeps their errors
      for (const f of game.failed ?? []) console.warn(`Game review: turn ${f.turn}, seat ${f.p}, "${f.chosen}" not measured: ${f.why}`);
      post({ game });
      return;
    }
    if (q.kind === 'practice') refuseOtherVersion(q);
    const agents = q.kind === 'bots' ? ([makeTierBot(q.bot, q.seed), makeTierBot(q.bot, q.seed + 7777)] as const) : practiceAgents(q);
    // a practice game: only the seat you played (the guest of an online game is seat 1)
    const me = q.kind === 'practice' ? (q.pvp?.seat ?? 0) : 0;
    const names: [string, string] = q.kind === 'bots' ? [q.bot, q.bot] : q.pvp ? (me === 0 ? ['you', 'rival'] : ['rival', 'you']) : ['you', q.botLevel];
    let end = null as ReplayedEnd | null;
    let rated = 0;
    const review = await reviewGame(
      { decks: q.decks, seed: q.seed, first: q.first, blankEddies: q.kind === 'bots' ? q.blankEddies : undefined, agents: [agents[0], agents[1]], agentNames: names },
      { rollouts: q.rollouts, withCoach: q.withCoach, coach: makeCoach, seats: q.kind === 'practice' ? [me] : [0, 1], confirm: CONFIRM, hardCheck: HARD_CHECK, toEnd: TO_END, onProgress: (n) => post({ progress: (rated = n) }), onCheck: (done, total) => post({ progress: rated, check: [done, total] }), onEnd: (s) => (end = replayedEnd(s)) },
    );
    if (q.kind === 'practice') checkReplayed(q, agents, end!);
    for (const f of review.failed ?? []) console.warn(`Review: turn ${f.turn}, seat ${f.player}, "${f.chosen}" not measured: ${f.reason}`);
    post({ review });
  } catch (err) {
    if (err instanceof ReplayDiverged) post({ refused: err.message });
    else {
      // a bug, not a refusal: the screen shows the message, the console keeps the stack
      console.error(err);
      post({ error: err instanceof Error ? `${err.name}: ${err.message}` : String(err) });
    }
  }
};
