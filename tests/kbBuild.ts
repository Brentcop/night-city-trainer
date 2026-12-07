// One public build of the knowledge pack (buildFromSources(ROOT, { raw: false })) shared by the kb test files, which each
// built it from scratch: about 20 s a build, and it grows with every deck, event and rating run (REVIEW_2026-12-07-code
// finding 1). The build is kept in .cache/kb-test/ under a key that hashes every input file of the pack and every source
// file under src/, scripts/ and tools/, so any change to the data or to the builder's code (or anything it imports) builds
// again; a test never reads a build made by other code. Test files run in parallel processes: the first to need a key
// takes a lock and builds, the others wait for its file (or build themselves if it does not come). A build read back is
// deep-equal to the one written (a JSON round trip of plain data, checked when this was added).
// Tests that are about building itself (the same bytes twice, data/raw left out) still call buildFromSources directly.
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { buildFromSources, inputFiles, type SourceBuild } from '../scripts/kb-sources';

const ROOT = path.resolve(__dirname, '..');
const DIR = path.join(ROOT, '.cache', 'kb-test');
const CODE_DIRS = ['src', 'scripts', 'tools'];
const WAIT_MS = 4 * 60_000;
const STALE_LOCK_MS = 10 * 60_000;

function walk(dir: string, out: string[]) {
  for (const e of fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true })) {
    const rel = `${dir}/${e.name}`;
    if (e.isDirectory()) walk(rel, out);
    else if (/\.(ts|tsx|mts|mjs|js|json)$/.test(e.name)) out.push(rel);
  }
}

/** The key of the build the current sources and code would make. */
export function publicBuildKey(): string {
  const files: string[] = [...inputFiles(ROOT, { raw: false })];
  for (const d of CODE_DIRS) walk(d, files);
  const h = createHash('sha256');
  for (const f of [...new Set(files)].sort()) h.update(f).update('\0').update(fs.readFileSync(path.join(ROOT, f))).update('\0');
  return h.digest('hex').slice(0, 24);
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const read = (file: string): SourceBuild | null => {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8')) as SourceBuild;
  } catch {
    return null;
  }
};

let memo: Promise<SourceBuild> | null = null;

/** The public pack build of the current sources: built once, shared within this process and across test files. */
export function publicBuild(): Promise<SourceBuild> {
  return (memo ??= load());
}

async function load(): Promise<SourceBuild> {
  const key = publicBuildKey();
  const file = path.join(DIR, `build-${key}.json`);
  const lock = path.join(DIR, `build-${key}.lock`);
  fs.mkdirSync(DIR, { recursive: true });
  const ready = read(file);
  if (ready) return ready;
  let mine = false;
  try {
    if (fs.existsSync(lock) && Date.now() - fs.statSync(lock).mtimeMs > STALE_LOCK_MS) fs.rmSync(lock, { force: true });
    fs.closeSync(fs.openSync(lock, 'wx'));
    mine = true;
  } catch {
    // another test file is building this key: wait for its file
    for (const t0 = Date.now(); Date.now() - t0 < WAIT_MS && fs.existsSync(lock); ) await sleep(250);
    const theirs = read(file);
    if (theirs) return theirs;
  }
  try {
    const text = JSON.stringify(await buildFromSources(ROOT, { raw: false }));
    const tmp = `${file}.${process.pid}.tmp`;
    fs.writeFileSync(tmp, text);
    fs.renameSync(tmp, file);
    for (const f of fs.readdirSync(DIR)) if (f.startsWith('build-') && f.endsWith('.json') && f !== path.basename(file)) fs.rmSync(path.join(DIR, f), { force: true });
    return JSON.parse(text) as SourceBuild;
  } finally {
    if (mine) fs.rmSync(lock, { force: true });
  }
}
