// Web Worker: the Game review of a game imported as a game record (a game played on cyberpunk-tcg-sim.online, Profile →
// Game history). Apart from review.worker.ts so a practice game's review does not load the record's parser and replay;
// the same messages (ReviewRequest kinds 'record' and 'recordChance', ReviewReply), driven by the same host
// (src/ui/reviewWorkerHost.ts makeRecordReviewWorker).
import { ReplayDiverged } from '../ai/reviewer';
import { runRecordChance, runRecordReview } from './recordReviewRun';
import type { ReviewReply, ReviewRequest } from './review.worker';

self.onmessage = async (e: MessageEvent<ReviewRequest>) => {
  const q = e.data;
  const post = (m: ReviewReply) => (self as unknown as Worker).postMessage(m);
  try {
    if (q.kind === 'record') {
      const rated = await runRecordReview(q.job, (n, turn, check) => post({ progress: n, turn, ...(check ? { check } : {}) }));
      // moves whose grading threw are shown as not counted; the console keeps their errors
      for (const f of rated.failed ?? []) console.warn(`Game review: turn ${f.turn}, seat ${f.p}, "${f.chosen}" not measured: ${f.why}`);
      // the ratings first, then the win-chance line (the screen shows and keeps them at once)
      post({ rated });
      post({ game: await runRecordChance(q.job, rated, (k, n) => post({ progress: rated.moves.length, chance: [k, n] })) });
      return;
    }
    if (q.kind === 'recordChance') {
      post({ game: await runRecordChance(q.job, q.rec, (k, n) => post({ progress: q.rec.moves.length, chance: [k, n] })) });
      return;
    }
    post({ error: `This worker reviews imported game records only, not a "${q.kind}" request.` });
  } catch (err) {
    if (err instanceof ReplayDiverged) post({ refused: err.message });
    else {
      // a bug, not a refusal: the screen shows the message, the console keeps the stack
      console.error(err);
      post({ error: err instanceof Error ? `${err.name}: ${err.message}` : String(err) });
    }
  }
};
