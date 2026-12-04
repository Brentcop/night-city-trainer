// The Node game workers run from an esbuild bundle without keepNames (scripts/worker-bundle.ts): the games they play
// must be the games the same jobs play in-process, result for result (with the per-player summaries and the decision
// telemetry, which read most of a game), constructed and sealed with blank Eddies.
import fs from 'node:fs';
import { describe, expect, it } from 'vitest';
import { workerPool } from '../scripts/lib-node';
import { bundleWorker, workerSource } from '../scripts/worker-bundle';
import { playJob, type MatchJob, type MatchResult } from '../scripts/worker';
import { CORPUS_FILE, type GameCorpus } from '../scripts/game-corpus-play';
import type { DeckList } from '../src/engine/types';

const corpus = JSON.parse(fs.readFileSync(CORPUS_FILE, 'utf8')) as GameCorpus;
const deck = (i: number, legends?: number): DeckList => {
  const l = corpus.lists[i % corpus.lists.length]!;
  return { name: l.name, legends: l.legends.slice(0, legends ?? l.legends.length), main: [...l.main], sideboard: [...l.sideboard] };
};

const JOBS: MatchJob[] = [
  { a: deck(0), b: deck(7), seed: 9_100_001, first: 0, bot: 'easy', trace: true, decisions: true },
  { a: deck(3), b: deck(11), seed: 9_100_002, first: 1, bot: 'medium', trace: true, decisions: true },
  { a: deck(5), b: deck(13), seed: 9_100_003, first: 0, bot: 'hard', trace: true },
  // sealed: one Legend against two, each missing one a blank Eddie
  { a: deck(2, 1), b: deck(9, 2), seed: 9_100_004, first: 1, bot: 'medium', blankEddies: 'firstTurn', trace: true, decisions: true },
  { a: deck(4, 2), b: deck(8), seed: 9_100_005, first: 0, bot: 'easy', blankEddies: 'beforeHands', trace: true },
];

describe('bundled game workers (scripts/worker-bundle.ts)', () => {
  it('bundle without esbuild keepNames: no __name helper', () => {
    const text = fs.readFileSync(bundleWorker('worker'), 'utf8');
    expect(text).not.toMatch(/\b__name\(/);
    expect(text).toMatch(/parentPort/);
  });

  it('a job played by the bundled worker pool is the job played in-process', async () => {
    const pool = workerPool<MatchJob, MatchResult>(workerSource('worker'), 2);
    try {
      const pooled = await Promise.all(JOBS.map((j) => pool.run(j)));
      for (let i = 0; i < JOBS.length; i++) {
        const here = await playJob(JOBS[i]!);
        expect(here.error).toBeUndefined();
        expect(pooled[i]).toEqual(here);
      }
    } finally {
      await pool.close();
    }
  }, 120_000);
});
