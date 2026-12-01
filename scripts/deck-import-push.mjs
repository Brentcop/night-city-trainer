// Push a prepared deck-import commit to main (docs/DECK_IMPORT.md, "New tournament decks, weekly"). The workflow's push
// jobs run this with Node alone: no npm install, no repository dependency, a fresh repository of their own, git's global
// and system configuration ignored, no hooks. It never builds or checks anything itself; the finalize job did that on the
// main the commit sits on (scripts/deck-import-finalize.ts), and this refuses unless main is still exactly that commit's
// parent. A script of its own beside the rating series' (scripts/series-push.mjs, whose behaviour stays as it is): what a
// commit may hold differs; the rule on regular files is imported from it.
//
//   node scripts/deck-import-push.mjs --remote URL --bundle-dir DIR --work DIR [--branch main] [--push-url-env NAME]
//
//   --remote URL        where to read main from (the public https address, or a path in the tests)
//   --bundle-dir DIR    the finalize job's output: decks.bundle and commit.json
//   --work DIR          an empty or missing directory for the fresh repository
//   --push-url-env NAME the environment variable holding the address to push to (with the token in the workflow; never
//                       printed); without it, nothing is pushed (a check only)
//
// Exits 0 pushed (or checked, without --push-url-env); 5 main moved since the commit was prepared, or the push was
// refused (the workflow prepares it again on the new main); 7 the commit is not what a deck import may be (another path,
// another parent, a change in the note table other than placeholder lines, something other than plain files); 1 any other
// failure; 2 a bad command line.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { irregularEntries } from './series-push.mjs';

/** The paths a deck-import commit may touch (scripts/deck-import-finalize.ts holds the same list; tests/deck-import-job.test.ts compares them). */
export const DECK_COMMIT_PATHS = [/^data\/decks\/import-[a-z0-9-]{1,80}\.txt$/, /^src\/content\/deckObjectives\/imported\.ts$/, /^public\/data\/evidence\/[^/]+\.json$/];
export const MAX_COMMIT_DECKS = 16;
export const MAX_DECK_BYTES = 20_000;
export const NOTES_FILE = 'src/content/deckObjectives/imported.ts';
/** The same marker and line as src/lib/deckImport.ts NOTE_MARKER and src/lib/deckFind.ts PLACEHOLDER_LINE (compared by the tests). */
export const NOTE_MARKER = '  // new imported decks are added above this line (scripts/import-links.ts)';
export const PLACEHOLDER_LINE = /^ {2}'(import-[a-z0-9-]{1,80}\.txt)': importedPlaceholder\('[0-9a-f]{16}', \['[a-z0-9_]{1,80}'(?:, '[a-z0-9_]{1,80}'){0,2}\]\),$/;
export const PUSH_EXIT = { pushed: 0, error: 1, usage: 2, retry: 5, refused: 7 };

class Stop extends Error {
  constructor(code, message) {
    super(message);
    this.code = code;
  }
}

/** Why the note table's change is not placeholder lines added above the marker, one for each file ('' when it is). */
export function notesProblem(before, after, files) {
  const b = before.replace(/\r\n/g, '\n').split('\n');
  const a = after.replace(/\r\n/g, '\n').split('\n');
  const at = b.indexOf(NOTE_MARKER);
  if (at < 0 || b.lastIndexOf(NOTE_MARKER) !== at) return 'the note table has no single marker line';
  const added = a.slice(at, a.length - (b.length - at));
  if (a.slice(0, at).join('\n') !== b.slice(0, at).join('\n') || a.slice(a.length - (b.length - at)).join('\n') !== b.slice(at).join('\n')) return 'the note table changed outside the lines above its marker';
  const named = added.map((l) => PLACEHOLDER_LINE.exec(l)?.[1]);
  if (named.some((f) => f === undefined)) return 'the note table gained a line that is not a placeholder note';
  if ([...named].sort().join('\n') !== [...files].sort().join('\n')) return 'the placeholder notes are not one for each new deck';
  return '';
}

/** An empty file to stand for git's global configuration (os.devNull is not a path git reads on every system). */
let emptyConfig = null;
function emptyGitConfig() {
  if (!emptyConfig) {
    emptyConfig = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'deck-import-push-')), 'empty.gitconfig');
    fs.writeFileSync(emptyConfig, '');
  }
  return emptyConfig;
}

/** git with no global or system configuration (a planted url.insteadOf or helper cannot redirect the push) and no hooks. */
function git(cwd, args) {
  return execFileSync('git', ['-c', 'core.hooksPath=/dev/null', '-c', 'credential.helper=', ...args], {
    cwd,
    encoding: 'utf8',
    maxBuffer: 64_000_000,
    stdio: ['ignore', 'pipe', 'pipe'],
    env: { ...process.env, GIT_CONFIG_GLOBAL: emptyGitConfig(), GIT_CONFIG_NOSYSTEM: '1', GIT_TERMINAL_PROMPT: '0' },
  }).trim();
}

function parse(argv) {
  const v = { branch: 'main' };
  for (let i = 0; i < argv.length; i++) {
    const k = argv[i];
    const m = /^--(remote|bundle-dir|work|branch|push-url-env)$/.exec(k ?? '');
    if (!m || argv[i + 1] === undefined) throw new Stop(PUSH_EXIT.usage, `unknown or incomplete flag ${k}`);
    v[m[1]] = argv[++i];
  }
  for (const need of ['remote', 'bundle-dir', 'work']) if (!v[need]) throw new Stop(PUSH_EXIT.usage, `--${need} is required`);
  return v;
}

/** Check the prepared commit against main and push it. Returns the exit code; `log` gets every line to show. */
export function pushDeckCommit(argv, log = (l) => console.log(l)) {
  try {
    const v = parse(argv);
    const meta = JSON.parse(fs.readFileSync(path.join(v['bundle-dir'], 'commit.json'), 'utf8'));
    const bundle = path.resolve(v['bundle-dir'], 'decks.bundle');
    const files = Array.isArray(meta.files) ? meta.files : [];
    if (!/^[0-9a-f]{40}$/.test(meta.base ?? '') || !/^[0-9a-f]{40}$/.test(meta.commit ?? '') || !files.length || files.length > MAX_COMMIT_DECKS || new Set(files).size !== files.length || files.some((f) => typeof f !== 'string' || !DECK_COMMIT_PATHS[0].test(`data/decks/${f}`)))
      throw new Stop(PUSH_EXIT.refused, 'commit.json does not name a base, a commit and the new deck files');
    const work = path.resolve(v.work);
    if (fs.existsSync(work) && fs.readdirSync(work).length) throw new Stop(PUSH_EXIT.usage, `${work} is not empty`);
    fs.mkdirSync(work, { recursive: true });
    git(work, ['init', '-q']);
    git(work, ['fetch', '-q', '--no-tags', v.remote, `${v.branch}`]);
    const main = git(work, ['rev-parse', 'FETCH_HEAD']);
    if (main !== meta.base) throw new Stop(PUSH_EXIT.retry, `main moved from ${meta.base.slice(0, 7)} to ${main.slice(0, 7)} since the commit was prepared: it is prepared again on the new main`);
    git(work, ['bundle', 'verify', '-q', bundle]);
    git(work, ['fetch', '-q', bundle, 'HEAD']);
    const commit = git(work, ['rev-parse', 'FETCH_HEAD']);
    if (commit !== meta.commit) throw new Stop(PUSH_EXIT.refused, `the bundle holds ${commit.slice(0, 7)}, commit.json names ${meta.commit.slice(0, 7)}`);
    const parents = git(work, ['rev-list', '--parents', '-n', '1', commit]).split(' ').slice(1);
    if (parents.length !== 1 || parents[0] !== meta.base) throw new Stop(PUSH_EXIT.refused, `the commit's parent is not main (${parents.join(', ')})`);
    const changes = git(work, ['diff', '--name-status', '--no-renames', meta.base, commit])
      .split('\n')
      .filter(Boolean)
      .map((l) => {
        const [status, file] = l.split('\t');
        return { status, file };
      });
    const outside = changes.filter((c) => !DECK_COMMIT_PATHS.some((re) => re.test(c.file)) || c.status === 'D');
    if (outside.length) throw new Stop(PUSH_EXIT.refused, `the commit touches paths a deck import may not: ${outside.map((c) => `${c.status} ${c.file}`).join(', ')}`);
    const decks = changes.filter((c) => c.file.startsWith('data/decks/'));
    if (decks.some((c) => c.status !== 'A') || decks.map((c) => c.file).sort().join('\n') !== files.map((f) => `data/decks/${f}`).sort().join('\n'))
      throw new Stop(PUSH_EXIT.refused, `the commit must add the deck files commit.json names and no other (it has ${decks.map((c) => `${c.status} ${c.file}`).join(', ') || 'none'})`);
    const irregular = irregularEntries(git(work, ['diff', '--raw', '--no-renames', meta.base, commit]).split('\n').filter(Boolean));
    if (irregular.length) throw new Stop(PUSH_EXIT.refused, `the commit holds something other than regular files: ${irregular.map((l) => l.split('\t')[1] ?? l).join(', ')}`);
    for (const c of decks) if (Number(git(work, ['cat-file', '-s', `${commit}:${c.file}`])) > MAX_DECK_BYTES) throw new Stop(PUSH_EXIT.refused, `${c.file} is larger than a deck file`);
    if (!changes.some((c) => c.file === NOTES_FILE && c.status === 'M')) throw new Stop(PUSH_EXIT.refused, `the commit does not add the decks' notes to ${NOTES_FILE}`);
    const notes = notesProblem(git(work, ['show', `${meta.base}:${NOTES_FILE}`]), git(work, ['show', `${commit}:${NOTES_FILE}`]), files);
    if (notes) throw new Stop(PUSH_EXIT.refused, notes);
    log(`The commit ${commit.slice(0, 7)} adds ${files.length} deck file(s) and their placeholder notes, and changes ${changes.length - files.length - 1} evidence file(s), on main ${main.slice(0, 7)}.`);
    if (!v['push-url-env']) {
      log('No --push-url-env: checked only, nothing pushed.');
      return PUSH_EXIT.pushed;
    }
    const url = process.env[v['push-url-env']];
    if (!url) throw new Stop(PUSH_EXIT.usage, `${v['push-url-env']} is empty`);
    try {
      git(work, ['push', '-q', url, `${commit}:refs/heads/${v.branch}`]);
    } catch {
      // the message may hold the address; it is not shown
      throw new Stop(PUSH_EXIT.retry, 'the push was refused (main moved in the meantime, most likely): it is prepared again on the new main');
    }
    log(`Pushed ${commit.slice(0, 7)} to ${v.branch}.`);
    return PUSH_EXIT.pushed;
  } catch (e) {
    if (e instanceof Stop) {
      log(`${e.code === PUSH_EXIT.retry ? 'not pushed' : 'refused'}: ${e.message}`);
      return e.code;
    }
    log(`error: ${String(e?.message ?? e).replace(/https?:\/\/[^\s]*@/g, 'https://***@')}`);
    return PUSH_EXIT.error;
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) process.exit(pushDeckCommit(process.argv.slice(2)));
