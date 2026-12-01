// Add the new tournament decks of a finder run (tools/find_decks.py) to the library (docs/DECK_IMPORT.md, "New tournament
// decks, weekly"): the weekly workflow's step between finding and committing.
//
//   npx tsx scripts/deck-import-add.ts FILE [--check] [--root DIR] [--date YYYY-MM-DD] [--report FILE] [--summary FILE]
//       [--github-output FILE]
//
// It picks the lists by src/lib/deckFind.ts (fully matched, legal, top 8 of an event with at least 16 players, at most
// 60 days old, a list no deck file holds yet, newest events first, best placed first, at most 16 a run), names them
// ("<event> #<place>: <Legends> (<colours>)", never with a player's name), and writes data/decks/import-<name>.txt, each
// credited in its header, and its one-line placeholder note in src/content/deckObjectives/imported.ts. It never writes
// over a file. It stops adding, best first, when the next deck would not fit the site's size budgets
// (tools/size-budget.ts) once the rating series has rated it, and says so; it never edits code.
//
//   --check               pick and print only: nothing is built, measured or written
//   --root DIR            the repository's folder (default .)
//   --date DATE           the day the decks are dated by (default the day the finder ran)
//   --report FILE         write what was added as JSON (scripts/deck-import-finalize.ts reads it)
//   --summary FILE        append a Markdown account to FILE (GitHub's job summary)
//   --github-output FILE  append new=N to FILE: the decks added, or with --check those that could be
//
// Exits 0 (also when nothing is new or fits), 2 on a bad command line, a file that is not a finder's, or one whose run
// was stopped; 1 on any other failure (a measurement that failed).
import { execFileSync, execSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { workerName } from '../tools/size-budget';
import { deckImportAdd } from './deck-import-add-run';

/** The first-search weight tools/kb-site.ts prints for the tree (what the build's plugin checks). */
function searchKb(root: string): number {
  const out = execSync('npx tsx tools/kb-site.ts', { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] });
  const m = /^first search ([\d.]+) kB gzip/m.exec(out);
  if (!m) throw new Error('tools/kb-site.ts printed no first-search weight');
  return Number(m[1]);
}

/** The worker bundles' sizes from a real build of the tree, thrown away after. */
function workersKb(root: string): Record<string, number> {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'deck-import-build-'));
  try {
    execFileSync(process.execPath, [path.join('node_modules', 'vite', 'bin', 'vite.js'), 'build', '--outDir', dir, '--emptyOutDir'], { cwd: root, stdio: ['ignore', 'ignore', 'inherit'] });
    const assets = path.join(dir, 'assets');
    const out: Record<string, number> = {};
    for (const f of fs.readdirSync(assets)) {
      const w = workerName(f);
      if (w) out[w] = fs.statSync(path.join(assets, f)).size / 1000;
    }
    return out;
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

try {
  process.exit(
    deckImportAdd(process.argv.slice(2), {
      out: (l) => console.log(l),
      err: (l) => console.error(l),
      append: (f, t) => fs.appendFileSync(f, t),
      now: () => new Date(),
      searchKb,
      workersKb,
    }),
  );
} catch (e) {
  console.error(`error: ${(e as Error).message}`);
  process.exit(1);
}
