// The weekly deck import's commit (docs/DECK_IMPORT.md "New tournament decks, weekly"): scripts/deck-import-finalize.ts
// prepares it on the main it will be pushed onto, scripts/deck-import-push.mjs pushes it; the workflow alternates them up
// to three times. Here both run against a LOCAL BARE REPOSITORY in a temporary folder, with cheap stand-ins for adding the
// decks, the rebuild and the checks, through every path: a clean success, nothing new, a push race, three refused pushes, a
// failed check, a path outside the list, a note table changed otherwise, a file changed instead of added, a commit
// tampered with between the jobs, a link. Nothing touches the network or this repository.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { MAX_NEW_DECKS, PLACEHOLDER_LINE } from '../src/lib/deckFind';
import { NOTE_MARKER, noteString, PLACEHOLDER_CALL } from '../src/lib/deckImport';
import { DEFAULT_CHECKS } from '../scripts/series-finalize';
import { DECK_COMMIT_PATHS as PREPARE_PATHS, DECK_FINALIZE_EXIT, DEFAULT_DECK_REBUILD, MAX_COMMIT_DECKS, MAX_DECK_BYTES, notesProblem as prepareNotes, prepareDeckCommit } from '../scripts/deck-import-finalize';
// @ts-expect-error: a plain Node module with no types (it runs with Node alone in the workflow's push jobs)
import * as push from '../scripts/deck-import-push.mjs';

const { DECK_COMMIT_PATHS: PUSH_PATHS, PUSH_EXIT, pushDeckCommit } = push as { DECK_COMMIT_PATHS: RegExp[]; PUSH_EXIT: Record<'pushed' | 'error' | 'usage' | 'retry' | 'refused', number>; pushDeckCommit: (argv: string[], log?: (l: string) => void) => number };
const pushNotes = (push as { notesProblem: typeof prepareNotes }).notesProblem;

// Every test here starts many git processes (a bare repository, clones, bundles, pushes): see tests/series-finalize.test.ts.
vi.setConfig({ testTimeout: 120_000 });

const ID = ['-c', 'user.name=Someone', '-c', 'user.email=someone@example.com', '-c', 'core.hooksPath=/dev/null', '-c', 'init.defaultBranch=main', '-c', 'core.autocrlf=false'];
const git = (cwd: string, ...args: string[]) => execFileSync('git', [...ID, ...args], { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
const roots: string[] = [];
afterEach(() => {
  for (const r of roots.splice(0)) fs.rmSync(r, { recursive: true, force: true });
});

const NOTES = 'src/content/deckObjectives/imported.ts';
const line = (file: string) => `  ${noteString(file)}: ${PLACEHOLDER_CALL}('0123456789abcdef', ['v_streetkid', 'padre_man_of_the_cross', 'dum_dum_maelstrom_triggerman']),`;
const TABLE = `export const IMPORTED = {\n${line('import-old.txt')}\n${NOTE_MARKER}\n};\n`;

/** A toy repository on a bare remote: a deck, the note table, evidence, and the stand-ins. */
function toy() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'deck-import-job-'));
  roots.push(root);
  const remote = path.join(root, 'remote.git');
  git(root, 'init', '-q', '--bare', remote);
  const seed = path.join(root, 'seed');
  git(root, 'init', '-q', seed);
  const put = (dir: string, f: string, t: string) => {
    fs.mkdirSync(path.dirname(path.join(dir, f)), { recursive: true });
    fs.writeFileSync(path.join(dir, f), t);
  };
  put(seed, '.gitattributes', '* text=auto eol=lf\n');
  put(seed, 'README.md', 'toy\n');
  put(seed, 'data/decks/import-old.txt', '// Old\n');
  put(seed, 'data/decks/meta-a.txt', '// A\n');
  put(seed, NOTES, TABLE);
  put(seed, 'public/data/evidence/index.json', '{"decks":2}\n');
  // the stand-in for scripts/deck-import-add.ts: adds the raw file's decks that are not here yet, with their note lines; the
  // raw file may ask for a fault
  put(
    seed,
    'add.cjs',
    `const fs = require('fs');
const raw = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const report = process.argv[process.argv.indexOf('--report') + 1];
if (raw.refuse) process.exit(raw.refuse);
const MARK = ${JSON.stringify(NOTE_MARKER)};
let notes = fs.readFileSync('${NOTES}', 'utf8');
const added = [];
for (const f of raw.files) {
  if (fs.existsSync('data/decks/' + f)) continue;
  fs.writeFileSync('data/decks/' + f, '// ' + f + '\\n' + 'x'.repeat(raw.bytes || 10) + '\\n');
  notes = notes.replace(MARK, "  '" + f + "': importedPlaceholder('0123456789abcdef', ['v_streetkid', 'padre_man_of_the_cross', 'dum_dum_maelstrom_triggerman']),\\n" + MARK);
  added.push({ file: f, name: f, listId: 'x' });
}
if (raw.notes === 'code') notes = notes.replace(MARK, "  'import-a.txt': (globalThis.x = 1) as never,\\n" + MARK);
if (raw.notes === 'top') notes = '// changed\\n' + notes;
if (raw.notes === 'none') notes = null;
if (notes !== null) fs.writeFileSync('${NOTES}', notes);
if (raw.over) fs.writeFileSync(raw.over, 'changed\\n');
fs.writeFileSync(report, JSON.stringify({ kind: 'nct-deck-import-added', day: '2026-12-02', added, noRoom: raw.noRoom || 0, waiting: 0 }));
`,
  );
  put(seed, 'rebuild.cjs', "const fs = require('fs');\nconst n = fs.readdirSync('data/decks').length;\nfs.writeFileSync('public/data/evidence/index.json', JSON.stringify({ decks: n }) + '\\n');\nfs.writeFileSync('public/data/evidence/abcdef0123456789.json', '{}\\n');\nif (process.env.EXTRA) fs.writeFileSync(process.env.EXTRA, 'x');\n");
  git(seed, 'add', '-A');
  git(seed, 'commit', '-q', '-m', 'toy');
  git(seed, 'push', '-q', remote, 'HEAD:refs/heads/main');
  const work = path.join(root, 'work');
  git(root, 'clone', '-q', remote, work);
  /** another session's commit landing on main */
  let other = 0;
  const race = (f = 'README.md', t?: string) => {
    other++;
    put(seed, f, t ?? `toy, edited by someone else ${other}\n`);
    git(seed, 'add', '-A');
    git(seed, 'commit', '-q', '-m', `someone else ${other}`);
    git(seed, 'pull', '-q', '--rebase', remote, 'main');
    git(seed, 'push', '-q', remote, 'HEAD:refs/heads/main');
  };
  const raw = (o: Record<string, unknown> = {}) => {
    put(root, 'raw/deck-import.json', JSON.stringify({ files: ['import-cup-1-v-padre-dum-dum-rgy.txt', 'import-cup-2-v-padre-dum-dum-rgy.txt'], ...o }));
    return path.join(root, 'raw/deck-import.json');
  };
  const main = () => git(root, 'ls-remote', remote, 'refs/heads/main').split(/\s+/)[0]!;
  const log = () => git(root, '--git-dir', remote, 'log', '--format=%an|%s', 'main').split('\n');
  return { root, remote, work, race, raw, main, log };
}

const STAND_INS = { add: 'node add.cjs', rebuild: 'node rebuild.cjs', checks: 'node -e "process.exit(0)"' };
type Toy = ReturnType<typeof toy>;
const prepare = (t: Toy, raw: string, out: string, o: Partial<typeof STAND_INS> & { log?: (l: string) => void; summary?: string } = {}) => prepareDeckCommit({ remote: t.remote, raw, out, work: t.work, ...STAND_INS, log: () => {}, ...o });
const PUSH_URL = 'DECK_TEST_PUSH_URL';
const pushIt = (t: Toy, out: string, name: string, log: (l: string) => void = () => {}) => {
  process.env[PUSH_URL] = t.remote;
  try {
    return pushDeckCommit(['--remote', t.remote, '--bundle-dir', out, '--work', path.join(t.root, name), '--push-url-env', PUSH_URL], log);
  } finally {
    delete process.env[PUSH_URL];
  }
};

/** The workflow's alternation: prepare on the fresh main, push; exit 5 starts the next attempt; exit 8 (nothing) ends it green. */
function job(t: Toy, raw: string, o: { checks?: string; beforePush?: (attempt: number) => void; env?: Record<string, string> } = {}) {
  const lines: string[] = [];
  const saved = { ...process.env };
  Object.assign(process.env, o.env ?? {});
  try {
    for (let attempt = 1; attempt <= 3; attempt++) {
      const out = path.join(t.root, `commit-${attempt}-${lines.length}`);
      const p = prepare(t, raw, out, { ...(o.checks ? { checks: o.checks } : {}), log: (l) => lines.push(l) });
      if (p !== DECK_FINALIZE_EXIT.prepared) return { stage: 'prepare', code: p as number, attempt, lines };
      o.beforePush?.(attempt);
      const q = pushIt(t, out, `push-${attempt}-${lines.length}`, (l) => lines.push(l));
      if (q === PUSH_EXIT.pushed) return { stage: 'pushed', code: 0, attempt, lines };
      if (q !== PUSH_EXIT.retry) return { stage: 'push', code: q, attempt, lines };
    }
    return { stage: 'push', code: PUSH_EXIT.retry, attempt: 3, lines };
  } finally {
    process.env = saved;
  }
}

/** The prepared commit changed after it was prepared (in the work tree's index), with a fresh bundle and commit.json. */
function tamper(t: Toy, out: string, base: string, change: () => void, meta: Record<string, unknown> = {}) {
  change();
  git(t.work, 'commit', '-q', '--amend', '--no-edit', '--allow-empty');
  const commit = git(t.work, 'rev-parse', 'HEAD');
  git(t.work, 'bundle', 'create', path.join(out, 'decks.bundle'), 'HEAD', `^${base}`);
  const was = JSON.parse(fs.readFileSync(path.join(out, 'commit.json'), 'utf8'));
  fs.writeFileSync(path.join(out, 'commit.json'), JSON.stringify({ ...was, commit, ...meta }));
}

describe('the commit of a deck import (local bare repository)', () => {
  it('a clean run: the new deck files, their note lines and the evidence only, as github-actions[bot]', () => {
    const t = toy();
    const before = t.main();
    const r = job(t, t.raw());
    expect(r, r.lines.join('\n')).toMatchObject({ stage: 'pushed', attempt: 1 });
    expect(t.log()).toEqual(['github-actions[bot]|Deck import: 2 new tournament decks, collected 2026-12-02', 'Someone|toy']);
    const files = git(t.root, '--git-dir', t.remote, 'diff', '--name-status', before, 'main').split('\n').sort();
    expect(files).toEqual(['A\tdata/decks/import-cup-1-v-padre-dum-dum-rgy.txt', 'A\tdata/decks/import-cup-2-v-padre-dum-dum-rgy.txt', 'A\tpublic/data/evidence/abcdef0123456789.json', 'M\tpublic/data/evidence/index.json', `M\t${NOTES}`].sort());
    // a second run finds nothing new: green, no commit
    expect(job(t, t.raw())).toMatchObject({ stage: 'prepare', code: DECK_FINALIZE_EXIT.nothing });
    expect(t.log()).toHaveLength(2);
  });

  it('nothing new, or no room for the next deck: exit 8 and no bundle', () => {
    const t = toy();
    const out = path.join(t.root, 'none');
    const lines: string[] = [];
    expect(prepare(t, t.raw({ files: [] }), out, { log: (l) => lines.push(l) })).toBe(DECK_FINALIZE_EXIT.nothing);
    expect(lines.join('\n')).toContain('Nothing new');
    expect(prepare(t, t.raw({ files: [], noRoom: 3 }), out, { log: (l) => lines.push(l) })).toBe(DECK_FINALIZE_EXIT.nothing);
    expect(lines.join('\n')).toContain('No new deck fits the size budgets');
    expect(fs.existsSync(out)).toBe(false);
  });

  it('a push race: another commit lands between the checks and the push; the second attempt succeeds on the fresh main', () => {
    const t = toy();
    const r = job(t, t.raw(), { beforePush: (k) => k === 1 && t.race() });
    expect(r).toMatchObject({ stage: 'pushed', attempt: 2 });
    expect(r.lines.join('\n')).toContain('main moved');
    expect(t.log().slice(0, 2)).toEqual(['github-actions[bot]|Deck import: 2 new tournament decks, collected 2026-12-02', 'Someone|someone else 1']);
  });

  it('a race in which someone else adds the same decks: nothing left to add, green', () => {
    const t = toy();
    const r = job(t, t.raw({ files: ['import-cup-1-v-padre-dum-dum-rgy.txt'] }), { beforePush: (k) => k === 1 && t.race('data/decks/import-cup-1-v-padre-dum-dum-rgy.txt') });
    expect(r).toMatchObject({ stage: 'prepare', code: DECK_FINALIZE_EXIT.nothing, attempt: 2 });
  });

  it('three refused pushes: red, and nothing of the run reaches main', () => {
    const t = toy();
    expect(job(t, t.raw(), { beforePush: () => t.race() })).toMatchObject({ stage: 'push', code: PUSH_EXIT.retry, attempt: 3 });
    expect(t.log().every((l) => !l.startsWith('github-actions'))).toBe(true);
  });

  it('a failed check, rebuild or add (exit 1), or a raw file that cannot be used (exit 2): nothing committed, nothing pushed', () => {
    const t = toy();
    const before = t.main();
    expect(job(t, t.raw(), { checks: 'node -e "process.exit(3)"' })).toMatchObject({ stage: 'prepare', code: DECK_FINALIZE_EXIT.failed });
    expect(prepare(t, t.raw(), path.join(t.root, 'x'), { rebuild: 'node -e "process.exit(1)"' })).toBe(DECK_FINALIZE_EXIT.failed);
    expect(job(t, t.raw({ refuse: 1 }))).toMatchObject({ stage: 'prepare', code: DECK_FINALIZE_EXIT.failed });
    expect(job(t, t.raw({ refuse: 2 }))).toMatchObject({ stage: 'prepare', code: DECK_FINALIZE_EXIT.usage });
    expect(prepare(t, path.join(t.root, 'no-such.json'), path.join(t.root, 'x'))).toBe(DECK_FINALIZE_EXIT.usage);
    expect(job(t, t.raw({ files: Array.from({ length: MAX_COMMIT_DECKS + 1 }, (_, k) => `import-x-${k}.txt`) }))).toMatchObject({ code: DECK_FINALIZE_EXIT.failed });
    expect(t.main()).toBe(before);
  });

  it('a path outside the list, a deck file that is not new, or one too large (exit 7): nothing pushed', () => {
    const t = toy();
    const before = t.main();
    for (const EXTRA of ['src/planted.ts', 'data/decks/meta-b.txt', 'public/data/h2h.json']) {
      const r = job(t, t.raw(), { env: { EXTRA } });
      expect(r, EXTRA).toMatchObject({ stage: 'prepare', code: DECK_FINALIZE_EXIT.outside });
      expect(r.lines.join('\n')).toContain(EXTRA);
    }
    // a deck file nobody reported, and a change to a deck that was here
    expect(job(t, t.raw(), { env: { EXTRA: 'data/decks/import-unreported.txt' } })).toMatchObject({ code: DECK_FINALIZE_EXIT.outside });
    expect(job(t, t.raw({ over: 'data/decks/import-old.txt' }))).toMatchObject({ code: DECK_FINALIZE_EXIT.outside });
    expect(job(t, t.raw({ bytes: MAX_DECK_BYTES }))).toMatchObject({ code: DECK_FINALIZE_EXIT.outside });
    expect(t.main()).toBe(before);
  });

  it('a note table changed any other way (exit 7): nothing pushed', () => {
    const t = toy();
    const before = t.main();
    for (const notes of ['code', 'top', 'none']) expect(job(t, t.raw({ notes })), notes).toMatchObject({ stage: 'prepare', code: DECK_FINALIZE_EXIT.outside });
    expect(t.main()).toBe(before);
  });

  it('the push job refuses a commit tampered with between the jobs (exit 7)', () => {
    const changes: [string, (t: Toy) => void, string][] = [
      ['a planted file', (t) => (fs.writeFileSync(path.join(t.work, 'src/planted.ts'), 'x'), git(t.work, 'add', 'src/planted.ts')), 'src/planted.ts'],
      ['code in the note table', (t) => (fs.writeFileSync(path.join(t.work, NOTES), fs.readFileSync(path.join(t.work, NOTES), 'utf8').replace(NOTE_MARKER, `  'import-z.txt': evil(),\n${NOTE_MARKER}`)), git(t.work, 'add', NOTES)), 'not a placeholder note'],
      ['a deck removed', (t) => git(t.work, 'rm', '-q', 'data/decks/import-old.txt'), 'D data/decks/import-old.txt'],
      ['a deck changed', (t) => (fs.writeFileSync(path.join(t.work, 'data/decks/import-old.txt'), 'x\n'), git(t.work, 'add', 'data/decks/import-old.txt')), 'M data/decks/import-old.txt'],
      ['a deck more', (t) => (fs.writeFileSync(path.join(t.work, 'data/decks/import-more.txt'), 'x\n'), git(t.work, 'add', 'data/decks/import-more.txt')), 'import-more.txt'],
      ['a link', (t) => git(t.work, 'update-index', '--add', '--cacheinfo', `120000,${execFileSync('git', [...ID, 'hash-object', '-w', '--stdin'], { cwd: t.work, input: '/etc/hosts', encoding: 'utf8' }).trim()},public/data/evidence/link.json`), 'other than regular files: public/data/evidence/link.json'],
      ['a huge deck', (t) => (fs.writeFileSync(path.join(t.work, 'data/decks/import-cup-1-v-padre-dum-dum-rgy.txt'), 'x'.repeat(MAX_DECK_BYTES + 1)), git(t.work, 'add', 'data/decks')), 'larger than a deck file'],
    ];
    const t = toy();
    const before = t.main();
    for (const [what, change, words] of changes) {
      const out = path.join(t.root, `commit-${what}`);
      expect(prepare(t, t.raw(), out)).toBe(DECK_FINALIZE_EXIT.prepared);
      fs.mkdirSync(path.join(t.work, 'src'), { recursive: true });
      tamper(t, out, before, () => change(t));
      const lines: string[] = [];
      expect(pushIt(t, out, `tampered-${what}`, (l) => lines.push(l)), what).toBe(PUSH_EXIT.refused);
      expect(lines.join('\n'), what).toContain(words);
      expect(t.main(), what).toBe(before);
    }
  });

  it('the push job refuses a commit.json that names other files or nothing, another commit, and checks only without a push address', () => {
    const t = toy();
    const before = t.main();
    const out = path.join(t.root, 'commit');
    const summary = path.join(t.root, 'summary.md');
    expect(prepare(t, t.raw(), out, { summary })).toBe(DECK_FINALIZE_EXIT.prepared);
    expect(fs.readFileSync(summary, 'utf8')).toContain('Deck import: 2 new tournament decks');
    const lines: string[] = [];
    expect(pushDeckCommit(['--remote', t.remote, '--bundle-dir', out, '--work', path.join(t.root, 'check')], (l) => lines.push(l))).toBe(PUSH_EXIT.pushed);
    expect(lines.join('\n')).toContain('checked only, nothing pushed');
    const was = JSON.parse(fs.readFileSync(path.join(out, 'commit.json'), 'utf8'));
    let n = 0;
    for (const meta of [{ files: [] }, { files: ['../x.txt'] }, { files: 'x' }, { files: [was.files[0]] }, { files: [was.files[0], was.files[0]] }, { base: 'main' }, { commit: 'f'.repeat(40) }]) {
      fs.writeFileSync(path.join(out, 'commit.json'), JSON.stringify({ ...was, ...meta }));
      expect(pushIt(t, out, `meta-${n++}`), JSON.stringify(meta)).toBe(PUSH_EXIT.refused);
    }
    fs.writeFileSync(path.join(out, 'commit.json'), JSON.stringify(was));
    expect(pushDeckCommit(['--remote', t.remote], () => {})).toBe(PUSH_EXIT.usage);
    expect(t.main()).toBe(before);
  });
});

describe('what a deck-import commit may hold', () => {
  it('both scripts hold the same list of paths, the same limits, and the same note line and marker as the code that writes them', () => {
    expect(PREPARE_PATHS.map(String)).toEqual(PUSH_PATHS.map(String));
    const p = push as unknown as Record<string, unknown>;
    expect([p.MAX_COMMIT_DECKS, p.MAX_DECK_BYTES, p.NOTE_MARKER, String(p.PLACEHOLDER_LINE), p.NOTES_FILE]).toEqual([MAX_COMMIT_DECKS, MAX_DECK_BYTES, NOTE_MARKER, String(PLACEHOLDER_LINE), NOTES]);
    expect(MAX_COMMIT_DECKS).toBe(MAX_NEW_DECKS);
    const ok = ['data/decks/import-a-1.txt', NOTES, 'public/data/evidence/0123456789abcdef.json'];
    const no = ['data/decks/meta-a.txt', 'data/decks/archive/import-a.txt', 'data/decks/import-a.txt/x', 'data/decks/import-A.txt', 'src/content/deckObjectives/index.ts', 'public/data/evidence/a/b.json', 'public/data/h2h.json', 'src/data/ratings.json', '.github/workflows/x.yml'];
    for (const f of ok) expect(PREPARE_PATHS.some((re) => re.test(f)), f).toBe(true);
    for (const f of no) expect(PREPARE_PATHS.some((re) => re.test(f)), f).toBe(false);
  });

  it('the note table gains placeholder lines above the marker, one a new deck, and nothing else', () => {
    const with_ = (...lines: string[]) => TABLE.replace(NOTE_MARKER, [...lines, NOTE_MARKER].join('\n'));
    const a = 'import-a.txt';
    for (const fn of [prepareNotes, pushNotes]) {
      expect(fn(TABLE, with_(line(a)), [a])).toBe('');
      expect(fn(TABLE, with_(line(a), line('import-b.txt')), ['import-b.txt', a])).toBe('');
      expect(fn(TABLE, with_(line(a)).replace(/\n/g, '\r\n'), [a])).toBe('');
      const bad: [string, string[]][] = [
        [TABLE, [a]], // no line
        [with_(line(a)), []], // a line nobody asked for
        [with_(line(a), line(a)), [a]],
        [with_(line('import-b.txt')), [a]],
        [with_(`${line(a)} // x`), [a]],
        [with_(line(a).replace('v_streetkid', "x'), evil(['")), [a]],
        [with_(line(a).replace('0123456789abcdef', 'xyz')), [a]],
        [with_(line('../evil.txt')), ['../evil.txt']],
        [with_('', line(a)), [a]],
        [with_(line(a)).replace('export const', 'const'), [a]],
        [with_(line(a)).replace('};', '}; evil();'), [a]],
        [with_(line(a)).replace(line('import-old.txt'), line('import-new.txt')), [a]],
        [`${line(a)}\n${TABLE}`, [a]],
        [TABLE.replace(`${NOTE_MARKER}\n`, `${NOTE_MARKER}\n${line(a)}\n`), [a]], // below the marker
        ['', [a]],
      ];
      for (const [after, files] of bad) expect(fn(TABLE, after, files), after).not.toBe('');
      expect(fn('no marker', with_(line(a)), [a])).not.toBe('');
      expect(fn(`${TABLE}${NOTE_MARKER}\n`, with_(line(a)), [a])).not.toBe('');
    }
  });

  it('rebuilds the evidence and runs the deploy\u2019s own checks', () => {
    expect(DEFAULT_DECK_REBUILD).toContain('build-evidence.ts');
    const pages = fs.readFileSync('.github/workflows/pages.yml', 'utf8');
    const check = pages.slice(pages.indexOf('  check:'), pages.indexOf('  deploy:'));
    for (const m of check.matchAll(/- run: (.+)$/gm)) if (m[1] !== 'npm ci') expect(DEFAULT_CHECKS, m[1]).toContain(m[1]!);
  });
});
