// Worker thread of scripts/sealed-build-check.ts and scripts/sealed-fit.ts: plays one sealed game per message. Apart from
// scripts/worker.ts because a sealed game may need GameOptions.blankEddies, and constructed games never do.
import { parentPort } from 'node:worker_threads';
import { Game, type GameOptions } from '../src/engine/engine';
import { makeTierBot } from '../src/ai/tiers';
import type { DeckList, GameState } from '../src/engine/types';

export interface SealedJob {
  a: DeckList;
  b: DeckList;
  seed: number;
  first: 0 | 1;
  bot: string;
  blankEddies: GameOptions['blankEddies'];
}
export interface SealedResult {
  /** the winning seat; a tie or none otherwise */
  winner: GameState['winner'];
  turns: number;
  reason: string;
  error?: string;
}

parentPort?.on('message', async (job: SealedJob) => {
  let r: SealedResult;
  try {
    const g = Game.create([job.a, job.b], [makeTierBot(job.bot, job.seed), makeTierBot(job.bot, job.seed + 7777)], {
      seed: job.seed,
      first: job.first,
      log: false,
      blankEddies: job.blankEddies,
    });
    const s = await g.run();
    r = { winner: s.winner, turns: s.turn, reason: s.winReason };
  } catch (e) {
    r = { winner: null, turns: 0, reason: '', error: String((e as Error).stack ?? e) };
  }
  parentPort!.postMessage(r);
});
