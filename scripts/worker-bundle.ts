// The Node worker threads that play games run from an esbuild bundle of their sources, not through tsx: tsx compiles
// with esbuild's `keepNames`, whose `__name` helper wraps closures in the engine's and bots' hot functions and cost about
// 6% of a Hard game (docs/REVIEW_2026-12-03.md §4, §8 A2). The browser's Vite workers never had it.
//
// Each process bundles an entry once, from the sources as they are when its first pool starts (esbuild, about 0.1 s),
// and writes the bundle under the gitignored `.cache/worker-bundles/<entry>-<hash of the bundle>.mjs`, so a bundle is
// never stale: a file is only ever the bundle of the sources this process read. The game cache (scripts/game-cache.ts)
// keys games on the hash of those same sources (and the Node version and SIM_VERSION); the bundle is a function of the
// sources alone (with this file's fixed esbuild options), so a cached game stays the game the bundle plays.
// tests/worker-bundle.test.ts plays jobs through the bundled pool and in-process and compares them.
//
// NCT_WORKER_TSX=1 runs the workers through tsx as before (scripts/*-boot.mjs), e.g. for stack traces in the
// TypeScript sources. Bundles of one entry unused for a day are deleted when another is written.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Worker } from 'node:worker_threads';
import { buildSync, type BuildOptions } from 'esbuild';

/** Worker entries (scripts/<entry>.ts) and their tsx boot files. */
const ENTRIES = {
  worker: 'worker-boot.mjs',
  'sealed-worker': 'sealed-boot.mjs',
  'benchmark-worker': 'benchmark-boot.mjs',
  'review-worker': 'review-boot.mjs',
  'review-validity-worker': 'review-validity-boot.mjs',
} as const;
export type WorkerEntry = keyof typeof ENTRIES;

const SCRIPTS_DIR = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.dirname(SCRIPTS_DIR);
export const BUNDLE_DIR = path.join(ROOT, '.cache', 'worker-bundles');
const PRUNE_AFTER_MS = 24 * 3600 * 1000;

/** keepNames off is the point; the rest says what Node runs (npm packages stay imports: the game code uses none). */
const OPTIONS: BuildOptions = {
  bundle: true,
  platform: 'node',
  format: 'esm',
  target: 'node22',
  keepNames: false,
  packages: 'external',
  legalComments: 'none',
  write: false,
  logLevel: 'silent',
  absWorkingDir: ROOT,
};

const built = new Map<WorkerEntry, { file: string; text: string }>();

/** Bundle an entry (once per process) and make sure its file is on disk; returns the file's path. */
export function bundleWorker(entry: WorkerEntry): string {
  let b = built.get(entry);
  if (!b) {
    let text: string;
    try {
      const r = buildSync({ ...OPTIONS, entryPoints: [path.join(SCRIPTS_DIR, `${entry}.ts`)] });
      text = r.outputFiles![0]!.text;
    } catch (e: any) {
      const first = e?.errors?.[0];
      const why = first ? `${first.text}${first.location ? ` (${first.location.file}:${first.location.line})` : ''}` : String(e?.message ?? e);
      throw new Error(`Could not bundle the worker scripts/${entry}.ts with esbuild (${why}); set NCT_WORKER_TSX=1 to run it through tsx instead.`);
    }
    const hash = crypto.createHash('sha256').update(text).digest('hex').slice(0, 16);
    b = { file: path.join(BUNDLE_DIR, `${entry}-${hash}.mjs`), text };
    built.set(entry, b);
    write(entry, b.file, b.text);
  } else if (!fs.existsSync(b.file)) write(entry, b.file, b.text); // pruned by another process meanwhile
  return b.file;
}

function write(entry: WorkerEntry, file: string, text: string): void {
  fs.mkdirSync(BUNDLE_DIR, { recursive: true });
  const now = new Date();
  if (fs.existsSync(file)) {
    fs.utimesSync(file, now, now); // in use: not pruned
    return;
  }
  const tmp = `${file}.${process.pid}-${crypto.randomBytes(4).toString('hex')}.tmp`;
  fs.writeFileSync(tmp, text);
  try {
    fs.renameSync(tmp, file);
  } catch (e) {
    fs.rmSync(tmp, { force: true });
    if (!fs.existsSync(file)) throw e; // another process wrote the same bundle first: fine
  }
  for (const f of fs.readdirSync(BUNDLE_DIR)) {
    if (!f.startsWith(`${entry}-`) || !/^[0-9a-f]{16}\.mjs$/.test(f.slice(entry.length + 1))) continue;
    const p = path.join(BUNDLE_DIR, f);
    try {
      if (p !== file && now.getTime() - fs.statSync(p).mtimeMs > PRUNE_AFTER_MS) fs.rmSync(p, { force: true });
    } catch {
      // another process pruned it
    }
  }
}

/** Run workers through tsx (the boot files) instead of the bundle. */
export const viaTsx = (): boolean => process.env.NCT_WORKER_TSX === '1';

/**
 * A factory for workerPool (scripts/lib-node.ts): each call starts one worker of this entry, from its bundle (built at
 * the first call), or through tsx with NCT_WORKER_TSX=1.
 */
export function workerSource(entry: WorkerEntry): () => Worker {
  if (viaTsx()) {
    const boot = new URL(`./${ENTRIES[entry]}`, import.meta.url);
    return () => new Worker(boot);
  }
  bundleWorker(entry); // fail at once, before any job is queued
  return () => new Worker(bundleWorker(entry));
}
