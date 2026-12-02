// The board at each decision of a reviewed game record (an imported game: ./recordReview.ts), as src/lib/reviewFrames.ts
// gives it for a practice game: the record replayed (./replay.ts) with the visual replay's frames captured after every
// log line (with the replay's hooks off while a frame is copied), and each of a seat's answers tied to the frame before
// it. The answers are the review's own (GameReviewRecord.answers), which must be the record's. Light: no bot is loaded.
import type { DeckList, PlayerId } from '../../engine/types';
import type { ReviewFrames } from '../reviewFrames';
import { captureFrames, type ReplayData } from '../replayFrames';
import type { GameRecord } from './notation';
import { replayRecord } from './replay';

export async function recordFrames(rec: GameRecord, decks: [DeckList, DeckList], seed: number, answers: [{ choices: number[][] }, { choices: number[][] }]): Promise<ReviewFrames> {
  let captured: ReplayData['frames'] = [];
  const marks: [number[], number[]] = [[], []];
  const k: [number, number] = [0, 0];
  let mismatch = false;
  const r = await replayRecord(rec, {
    seed,
    resolveDeck: (_ref, p: PlayerId) => decks[p],
    onCreate(g, hooks) {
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
    },
    onDecision({ decision, answer }) {
      const p = decision.player;
      marks[p].push(captured.length - 1);
      const c = answers[p].choices[k[p]++];
      if (!c || c[0] !== answer) mismatch = true;
    },
  });
  if (!r.ok || !r.state) throw new Error(`the record does not replay (${r.stop?.message ?? 'it stops'})`);
  if (mismatch) throw new Error("the review's answers are not the record's");
  return { data: { final: r.state, frames: captured }, at: marks };
}
