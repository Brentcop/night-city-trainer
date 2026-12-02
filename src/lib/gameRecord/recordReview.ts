// The Game review of a game record (docs/GAME_RECORD.md "A game from cyberpunk-tcg-sim.online"): a full-information
// record replays through ./replay.ts, whose hooks (./instrument.ts) put the recorded cards on top of a deck and make each
// die show its recorded result, so it cannot be played from a seed and answers the way a practice game is. Instead the
// review's agents are handed every decision of the record's replay (with the hooks off, the state plain data), and the
// answer they give must be the record's: the reviewer (src/ai/reviewer.ts, ReviewSpec.driver) rates the moves, confirms
// them, checks them with Hard and to the end, and works out the win-chance line exactly as it does for a practice game,
// on this replay. The board at each move is captured from the same replay (recordFrames). Pure: no Node APIs.
import { divergedText, ReplayDiverged, type GameDriver, type ReviewSpec, type SeatAnswers } from '../../ai/reviewer';
import type { Game } from '../../engine/engine';
import type { Agent, DeckList, PlayerId } from '../../engine/types';
import type { ReviewFrames } from '../reviewFrames';
import { captureFrames, type ReplayData } from '../replayFrames';
import type { GameRecord } from './notation';
import { replayRecord } from './replay';

/** The record's replay as the reviewer's driver; `decks` are the record's decks (its header may hold `?`). */
export function recordDriver(rec: GameRecord, decks: [DeckList, DeckList], seed: number, onAnswer?: (answer: number) => void, onCreate?: (g: Game, hooks: { pause(): void; resume(): void }) => void): GameDriver {
  return {
    async play(agents: [Agent, Agent], o = {}) {
      let thrown: unknown = undefined;
      const r = await replayRecord(rec, {
        seed,
        resolveDeck: (_ref, p) => decks[p],
        onCreate(g, hooks) {
          onCreate?.(g, hooks);
          const before = o.beforeTurn;
          if (!before) return;
          // the start of every turn: the position after the mulligans or after the turn before's end phase
          const start = g.startPhase.bind(g);
          (g as unknown as { startPhase: () => Promise<void> }).startPhase = async () => {
            hooks.pause();
            try {
              before(g);
            } finally {
              hooks.resume();
            }
            return start();
          };
        },
        async onDecision({ game, decision, answer }) {
          try {
            onAnswer?.(answer);
            const got = await agents[decision.player].decide(game, decision);
            if (got.length !== 1 || got[0] !== answer) throw new ReplayDiverged(divergedText(`at turn ${game.s.turn}, an answer is not the record's`));
          } catch (e) {
            // the replay turns an error into a stop with a message: keep the error itself, to throw it as it was
            if (thrown === undefined) thrown = e;
            throw e;
          }
        },
      });
      if (thrown !== undefined) throw thrown;
      if (!r.ok || !r.state) throw new ReplayDiverged(`This game can't be reviewed: its record does not replay (${r.stop?.message ?? 'it stops'}).`);
      return r.state;
    },
  };
}

/**
 * A ReviewSpec for a full-information record: both seats answer what the record says (the reviewer grades the seats it
 * is asked to). `names` name the two seats' agents ("You", "Rival").
 */
export function recordReviewSpec(rec: GameRecord, decks: [DeckList, DeckList], seed: number, names: [string, string]): ReviewSpec {
  const now = { answer: 0 };
  const seat = (p: PlayerId): Agent => ({ name: names[p], decide: async () => [now.answer] });
  return { decks, seed, ...(rec.header.first !== null ? { first: rec.header.first } : {}), agents: [seat(0), seat(1)], agentNames: names, driver: recordDriver(rec, decks, seed, (a) => (now.answer = a)) };
}

/** The board at each decision of a reviewed record (as src/lib/reviewFrames.ts gives it for a practice game). */
export async function recordFrames(rec: GameRecord, decks: [DeckList, DeckList], seed: number, answers: [SeatAnswers, SeatAnswers]): Promise<ReviewFrames> {
  let captured: ReplayData['frames'] = [];
  const marks: [number[], number[]] = [[], []];
  const k: [number, number] = [0, 0];
  const seat = (p: PlayerId): Agent => ({
    name: `seat ${p}`,
    decide: async () => {
      marks[p].push(captured.length - 1);
      const c = answers[p].choices[k[p]++];
      if (!c) throw new ReplayDiverged(divergedText('the review keeps fewer answers than the record has'));
      return c;
    },
  });
  const driver = recordDriver(rec, decks, seed, undefined, (g, hooks) => {
    captured = captureFrames(g);
    const capture = g.onLog;
    g.onLog = () => {
      hooks.pause();
      try {
        capture?.();
      } finally {
        hooks.resume();
      }
    };
  });
  const final = await driver.play([seat(0), seat(1)]);
  return { data: { final, frames: captured }, at: marks };
}
