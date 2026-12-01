// Prepare the weekly deck import's commit on the main it will be pushed onto (docs/DECK_IMPORT.md, "New tournament decks,
// weekly"): the workflow's finalize jobs run this after the find job's file is downloaded. It runs no network push and
// holds no write token; the push is scripts/deck-import-push.mjs, in a job of its own that runs no repository dependency.
// The same shape as the rating series' (scripts/series-finalize.ts), with the checks shared.
//
//   npx tsx scripts/deck-import-finalize.ts --remote REMOTE --raw FILE --out DIR [--branch main] [--work DIR]
//       [--summary FILE] [--add CMD] [--rebuild CMD] [--checks CMD]
//
//   1. fetch REMOTE's branch and reset the work tree to it (git clean keeps ignored files such as node_modules);
//   2. --add (default: npx tsx scripts/deck-import-add.ts, run on that tree with the raw file): which lists join, the deck
//      files and their placeholder notes, and a report of what was added; none is exit 8, green, nothing to commit;
//   3. --rebuild (default: the evidence, where every library deck has its file) and --checks (default: what pages.yml's
//      check job runs, and the evidence check); a failure is exit 1, and nothing is committed;
//   4. only these may differ from main: the report's deck files, data/decks/import-*.txt, each one new; placeholder lines
//      added above the marker in src/content/deckObjectives/imported.ts, one a new deck, and nothing else in that file;
//      public/data/evidence/*.json, which the rebuild writes. Anything else is exit 7;
//   5. commit as github-actions[bot], hooks off, with the message "Deck import: N new tournament decks, collected DAY"
//      (no text from another site), and write DIR/decks.bundle (main..commit) and DIR/commit.json (base, commit, files).
//
// The commands are shell strings run in the work tree (the tests hand in cheap stand-ins). Exits 0 prepared, 1 a check
// failed, 2 a bad command line or a raw file that cannot be used, 7 a path outside the list changed, 8 nothing to commit.
import { execFileSync, execSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { PLACEHOLDER_LINE } from '../src/lib/deckFind';
import { NOTE_MARKER } from '../src/lib/deckImport';
import { DECK_DIR, NOTES_FILE, type AddReport } from './deck-import-add-run';
import { DEFAULT_CHECKS, irregularEntries } from './series-finalize';

/** The paths a deck-import commit may touch (scripts/deck-import-push.mjs holds the same list; the tests compare them). */
export const DECK_COMMIT_PATHS = [/^data\/decks\/import-[a-z0-9-]{1,80}\.txt$/, /^src\/content\/deckObjectives\/imported\.ts$/, /^public\/data\/evidence\/[^/]+\.json$/];
/** The most decks a commit may add, and the largest deck file (bytes): the same numbers in the push script. */
export const MAX_COMMIT_DECKS = 16;
export const MAX_DECK_BYTES = 20_000;
export const DECK_FINALIZE_EXIT = { prepared: 0, failed: 1, usage: 2, outside: 7, nothing: 8 } as const;

export const DEFAULT_ADD = 'npx tsx scripts/deck-import-add.ts';
export const DEFAULT_DECK_REBUILD = 'npx tsx scripts/build-evidence.ts';

const BOT_NAME = 'github-actions[bot]';
const BOT_EMAIL = '41898282+github-actions[bot]@users.noreply.github.com';

export interface DeckFinalizeOptions {
  remote: string;
  branch?: string;
  raw: string;
  out: string;
  work?: string;
  summary?: string;
  add?: string;
  rebuild?: string;
  checks?: string;
  log?: (line: string) => void;
}

class Stop extends Error {
  constructor(
    readonly code: number,
    message: string,
  ) {
    super(message);
  }
}

const gitRaw = (cwd: string, args: string[]) => execFileSync('git', ['-c', 'core.hooksPath=/dev/null', ...args], { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 64_000_000 }).replace(/\s+$/, '');
const git = (cwd: string, args: string[]) => gitRaw(cwd, args).trim();

/** Run a shell command in the work tree; its output goes to ours. True when it exits 0; the exit code otherwise. */
function sh(cwd: string, cmd: string): true | number {
  try {
    execSync(cmd, { cwd, stdio: 'inherit' });
    return true;
  } catch (e) {
    return (e as { status?: number }).status ?? 1;
  }
}

/**
 * Why the note table's change is not "placeholder lines added above the marker, one for each of these files", or '' when
 * it is exactly that. Fetched text never reaches code any other way: a line holds a file name of lower-case letters,
 * digits and dashes, a list fingerprint and card ids. (scripts/deck-import-push.mjs holds the same rule; the tests compare
 * them.)
 */
export function notesProblem(before: string, after: string, files: readonly string[]): string {
  const b = before.replace(/\r\n/g, '\n').split('\n');
  const a = after.replace(/\r\n/g, '\n').split('\n');
  const at = b.indexOf(NOTE_MARKER);
  if (at < 0 || b.lastIndexOf(NOTE_MARKER) !== at) return 'the note table has no single marker line';
  const added = a.slice(at, a.length - (b.length - at));
  if (a.slice(0, at).join('\n') !== b.slice(0, at).join('\n') || a.slice(a.length - (b.length - at)).join('\n') !== b.slice(at).join('\n')) return 'the note table changed outside the lines above its marker';
  const named = added.map((l) => PLACEHOLDER_LINE.exec(l)?.[1]);
  if (named.some((f) => f === undefined)) return 'the note table gained a line that is not a placeholder note';
  if ([...(named as string[])].sort().join('\n') !== [...files].sort().join('\n')) return 'the placeholder notes are not one for each new deck';
  return '';
}

/** Prepare the commit (see the header). Returns the exit code. */
export function prepareDeckCommit(o: DeckFinalizeOptions): number {
  const lines: string[] = [];
  const log = (l: string) => {
    lines.push(l);
    (o.log ?? ((x: string) => console.log(x)))(l);
  };
  const work = path.resolve(o.work ?? '.');
  const branch = o.branch ?? 'main';
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'deck-import-finalize-'));
  try {
    const raw = path.resolve(o.raw);
    if (!fs.existsSync(raw)) throw new Stop(DECK_FINALIZE_EXIT.usage, 'the raw file does not exist');

    // 1. the main it will be pushed onto
    git(work, ['fetch', '-q', '--no-tags', o.remote, branch]);
    const base = git(work, ['rev-parse', 'FETCH_HEAD']);
    git(work, ['reset', '-q', '--hard', base]);
    git(work, ['clean', '-q', '-fd']);
    log(`On ${branch} at ${base.slice(0, 7)}.`);

    // 2. which lists join, on this main
    const reportFile = path.join(tmp, 'added.json');
    const add = sh(work, `${o.add ?? DEFAULT_ADD} ${JSON.stringify(raw)} --report ${JSON.stringify(reportFile)}${o.summary ? ` --summary ${JSON.stringify(path.resolve(o.summary))}` : ''}`);
    if (add === 2) throw new Stop(DECK_FINALIZE_EXIT.usage, 'the raw file cannot be used (the lines above say why); nothing is committed');
    if (add !== true) throw new Stop(DECK_FINALIZE_EXIT.failed, `adding the decks failed (exit ${add}); nothing is committed`);
    const report = JSON.parse(fs.readFileSync(reportFile, 'utf8')) as AddReport;
    const files = report.added.map((d) => d.file);
    if (!files.length) {
      log(report.noRoom ? 'No new deck fits the size budgets; nothing to commit.' : 'Nothing new on this main; nothing to commit.');
      return DECK_FINALIZE_EXIT.nothing;
    }
    if (files.length > MAX_COMMIT_DECKS || !/^\d{4}-\d{2}-\d{2}$/.test(report.day)) throw new Stop(DECK_FINALIZE_EXIT.failed, 'the report of the added decks is not one this step understands; nothing is committed');

    // 3. rebuild and check, on this main
    const rebuilt = sh(work, o.rebuild ?? DEFAULT_DECK_REBUILD);
    if (rebuilt !== true) throw new Stop(DECK_FINALIZE_EXIT.failed, `the rebuild failed (exit ${rebuilt}); nothing is committed`);
    const checked = sh(work, o.checks ?? DEFAULT_CHECKS);
    if (checked !== true) throw new Stop(DECK_FINALIZE_EXIT.failed, `a check failed (exit ${checked}); nothing is committed`);

    // 4. only the new decks, their note lines and the evidence changed
    const status = gitRaw(work, ['status', '--porcelain', '--untracked-files=all', '--no-renames'])
      .split('\n')
      .filter(Boolean)
      .map((l) => ({ code: l.slice(0, 2), file: l.slice(3).replace(/^"|"$/g, '') }));
    const outside = status.filter((s) => !DECK_COMMIT_PATHS.some((re) => re.test(s.file)) || s.code.includes('D'));
    if (outside.length) throw new Stop(DECK_FINALIZE_EXIT.outside, `paths a deck-import commit may not touch changed: ${outside.map((s) => s.file).join(', ')}; nothing is committed`);
    const decks = status.filter((s) => s.file.startsWith(`${DECK_DIR}/`));
    if (decks.some((s) => s.code !== '??') || decks.map((s) => s.file).sort().join('\n') !== files.map((f) => `${DECK_DIR}/${f}`).sort().join('\n'))
      throw new Stop(DECK_FINALIZE_EXIT.outside, `the commit must add the report's deck files and no other (it has ${decks.map((s) => `${s.code.trim()} ${s.file}`).join(', ') || 'none'})`);
    for (const s of decks) if (fs.statSync(path.join(work, s.file)).size > MAX_DECK_BYTES) throw new Stop(DECK_FINALIZE_EXIT.outside, `${s.file} is larger than a deck file`);
    if (!status.some((s) => s.file === NOTES_FILE)) throw new Stop(DECK_FINALIZE_EXIT.outside, `${NOTES_FILE} did not change, so the new decks have no notes`);
    git(work, ['add', '-A', '--', ...status.map((s) => s.file)]);
    const notes = notesProblem(git(work, ['show', `${base}:${NOTES_FILE}`]), git(work, ['show', `:${NOTES_FILE}`]), files);
    if (notes) throw new Stop(DECK_FINALIZE_EXIT.outside, `${notes}; nothing is committed`);
    const irregular = irregularEntries(git(work, ['diff', '--cached', '--raw', '--no-renames']).split('\n').filter(Boolean));
    if (irregular.length) throw new Stop(DECK_FINALIZE_EXIT.outside, `the commit would hold something other than regular files: ${irregular.map((l) => l.split('\t')[1] ?? l).join(', ')}; nothing is committed`);

    // 5. commit, and hand the commit over
    const message = `Deck import: ${files.length} new tournament deck${files.length === 1 ? '' : 's'}, collected ${report.day}`;
    git(work, ['-c', `user.name=${BOT_NAME}`, '-c', `user.email=${BOT_EMAIL}`, 'commit', '-q', '--no-verify', '-m', message]);
    const commit = git(work, ['rev-parse', 'HEAD']);
    fs.mkdirSync(o.out, { recursive: true });
    git(work, ['bundle', 'create', path.resolve(o.out, 'decks.bundle'), 'HEAD', `^${base}`]);
    fs.writeFileSync(path.join(o.out, 'commit.json'), `${JSON.stringify({ base, commit, files, message }, null, 1)}\n`);
    log(`Prepared ${commit.slice(0, 7)} on ${base.slice(0, 7)}: ${message} (${status.length} files).`);
    return DECK_FINALIZE_EXIT.prepared;
  } catch (e) {
    if (e instanceof Stop) {
      log(`refused: ${e.message}`);
      return e.code;
    }
    log(`error: ${(e as Error).message}`);
    return DECK_FINALIZE_EXIT.failed;
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
    if (o.summary) fs.appendFileSync(o.summary, `${lines.map((l) => `- ${l.replace(/[<>`|*_[\]\\#!]/g, ' ').replace(/\s+/g, ' ')}`).join('\n')}\n`);
  }
}

if (process.argv[1]?.endsWith('deck-import-finalize.ts')) {
  const argv = process.argv.slice(2);
  if (argv.includes('--help')) {
    console.log(fs.readFileSync(new URL(import.meta.url), 'utf8').split('\n').filter((l) => l.startsWith('//')).map((l) => l.slice(3)).join('\n'));
    process.exit(0);
  }
  const v: Record<string, string> = {};
  const known = ['remote', 'raw', 'out', 'branch', 'work', 'summary', 'add', 'rebuild', 'checks'];
  for (let i = 0; i < argv.length; i += 2) {
    const k = argv[i]!.replace(/^--/, '');
    if (!argv[i]!.startsWith('--') || !known.includes(k) || argv[i + 1] === undefined) {
      console.error(`error: unknown or incomplete flag ${argv[i]}\nRun with --help for usage.`);
      process.exit(DECK_FINALIZE_EXIT.usage);
    }
    v[k] = argv[i + 1]!;
  }
  for (const need of ['remote', 'raw', 'out'])
    if (!v[need]) {
      console.error(`error: --${need} is required\nRun with --help for usage.`);
      process.exit(DECK_FINALIZE_EXIT.usage);
    }
  process.exit(prepareDeckCommit({ remote: v.remote!, raw: v.raw!, out: v.out!, branch: v.branch, work: v.work, summary: v.summary, add: v.add, rebuild: v.rebuild, checks: v.checks }));
}
