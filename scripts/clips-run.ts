// `npm run clips` (scripts/clips.ts, docs/CLIPS.md): takes the page clips the browser extension saved, reads them as
// untrusted input (src/lib/clips/), keeps them under data/raw/clips/ (gitignored) and writes what they hold there. The
// file system is real; the output, the library and the folders are handed in, so the tests run it on a temporary folder.
// It reads and writes files only: no network.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { cleanUrl, denied, inAddress, kindOf, pageKey, siteOf, slugOf } from '../tools/clipper/core.js';
import type { LibraryDeck } from '../src/lib/library';
import { CLIP_LIMITS, clipDay, contentOf, heldBy, readClip, type Clip, type ClipSites } from '../src/lib/clips/clip';
import { clipWords, compileClips, readOne, reportWords, type StoredClip } from '../src/lib/clips/compile';
import { ArgError, bool, parseArgs, str, usageOf, writeIfChanged } from './lib-node';

/** The extension's site table (tools/clipper/sites.js), as the importer reads it. */
export const CLIP_SITES: ClipSites = {
  siteOf: (url) => siteOf(url),
  denied: (url) => {
    const s = siteOf(url);
    return !s || denied(s, url);
  },
  kindOf: (url) => {
    const s = siteOf(url);
    return s ? kindOf(s, url) : 'other';
  },
  inAddress: (url) => {
    const s = siteOf(url);
    return !!s && inAddress(s, url);
  },
  pageKey,
  cleanUrl,
};

export const DEFAULT_FROM = path.join(os.homedir(), 'Downloads', 'nct-clips');
export const DEFAULT_STORE = 'data/raw/clips';
/** Where a clip that adds nothing to a fuller one of the same page and day goes. Nothing in it is read. */
export const SUPERSEDED = 'superseded';
const OUTPUTS = { index: 'index.json', decks: 'decks.json', field: 'field.json', results: 'results.json', imports: 'deck-import.json' } as const;

export interface ClipsIO {
  out: (line: string) => void;
  err: (line: string) => void;
  library: () => readonly Pick<LibraryDeck, 'file' | 'deck'>[];
  /** --watch: called once the folder is being watched, with the function that stops it (the script stops it on Ctrl+C) */
  watching?: (stop: () => void) => void;
  debounceMs?: number;
}

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;
const slashes = (p: string) => p.split(path.sep).join('/');

/** The .json files of a folder and its folders one level down, sorted; links and anything that is not a plain file left out. */
function jsonFiles(dir: string, depth = 1): string[] {
  let entries: fs.Dirent[];
  try {
    entries = fs.readdirSync(dir, { withFileTypes: true });
  } catch {
    return [];
  }
  return entries
    .sort((a, b) => (a.name < b.name ? -1 : 1))
    .flatMap((e) => (e.isDirectory() && depth > 0 ? jsonFiles(path.join(dir, e.name), depth - 1) : e.isFile() && e.name.toLowerCase().endsWith('.json') ? [path.join(dir, e.name)] : []));
}

function readFile(file: string, practice = false): { ok: true; clip: Clip } | { ok: false; why: string } {
  let raw: string;
  try {
    // judged by its size before it is read
    if (fs.statSync(file).size > CLIP_LIMITS.bytes) return { ok: false, why: `it is too large to be a clip (over ${CLIP_LIMITS.bytes / 1_000_000} MB)` };
    raw = fs.readFileSync(file, 'utf8');
  } catch {
    return { ok: false, why: 'it cannot be read' };
  }
  return readClip(raw, CLIP_SITES, { practice });
}

/** The clips already kept, by site folder; a file there that does not read as a clip is named, not used. */
export function loadStore(store: string, io: Pick<ClipsIO, 'out'>): StoredClip[] {
  const out: StoredClip[] = [];
  let dirs: fs.Dirent[] = [];
  try {
    dirs = fs.readdirSync(store, { withFileTypes: true });
  } catch {
    return [];
  }
  for (const d of dirs.filter((x) => x.isDirectory() && x.name !== SUPERSEDED).sort((a, b) => (a.name < b.name ? -1 : 1))) {
    for (const f of jsonFiles(path.join(store, d.name), 0)) {
      const r = readFile(f);
      const rel = `${d.name}/${path.basename(f)}`;
      if (!r.ok) io.out(`Not read: ${rel}: ${r.why}.`);
      else if (r.clip.site !== d.name) io.out(`Not read: ${rel}: it is a clip of another site.`);
      else out.push({ file: rel, clip: r.clip });
    }
  }
  return out;
}

/** A file name of our own for a clip (the incoming name is kept when it is a plain one). */
function nameFor(file: string, clip: Clip): string {
  const base = path.basename(file).toLowerCase();
  return /^\d{8}-\d{6}-[a-z0-9-]{1,80}\.json$/.test(base) ? base : `${clip.savedAt.slice(0, 19).replace(/[-:]/g, '').replace('T', '-')}-${slugOf(clip.url)}.json`;
}

/** The first free name in a folder: never over a file. */
function freeName(dir: string, name: string, taken: ReadonlySet<string>): string {
  const stem = name.replace(/\.json$/, '');
  for (let k = 1; ; k++) {
    const n = k === 1 ? name : `${stem}-${k}.json`;
    if (!taken.has(n) && !fs.existsSync(path.join(dir, n))) return n;
  }
}

/** Copied, then removed (Downloads may be on another drive); never over a file. */
function move(from: string, dir: string, name: string): void {
  fs.mkdirSync(dir, { recursive: true });
  fs.copyFileSync(from, path.join(dir, name), fs.constants.COPYFILE_EXCL);
  fs.unlinkSync(from);
}

export interface Ingested {
  stored: StoredClip[];
  added: StoredClip[];
  duplicates: number;
  lesser: number;
  refused: { file: string; why: string }[];
}

const size = (c: Clip) => c.lines.length + c.rows.length + c.tables.reduce((s, t) => s + t.rows.length, 0);

/**
 * Take in every clip of `from`. An exact copy of a clip that is kept already is deleted; of two clips of one page and
 * day, one that adds nothing to the other (heldBy) goes to superseded/; everything else is kept, so two pages of a paged
 * table, saved from one address, both stay. A file that is not a clip stays where it is.
 */
export function ingest(from: string, store: string, io: Pick<ClipsIO, 'out'>, dry = false): Ingested {
  const stored = loadStore(store, io);
  const r: Ingested = { stored, added: [], duplicates: 0, lesser: 0, refused: [] };
  const taken = new Map<string, Set<string>>();
  for (const file of jsonFiles(from)) {
    const got = readFile(file);
    if (!got.ok) {
      r.refused.push({ file, why: got.why });
      continue;
    }
    const { clip } = got;
    const same = stored.filter((s) => s.clip.key === clip.key && s.clip.site === clip.site);
    const content = contentOf(clip);
    if (same.some((s) => contentOf(s.clip) === content)) {
      r.duplicates++;
      if (!dry) fs.unlinkSync(file);
      continue;
    }
    const today = same.filter((s) => clipDay(s.clip) === clipDay(clip));
    const aside = (src: string, site: string) => {
      r.lesser++;
      if (dry) return;
      const dir = path.join(store, SUPERSEDED, site);
      fs.mkdirSync(dir, { recursive: true });
      move(src, dir, freeName(dir, path.basename(src), new Set()));
    };
    // of two that hold each other (a counter moved on), the one with more on it is kept, else the one that was there
    if (today.some((s) => heldBy(clip, s.clip) && !(heldBy(s.clip, clip) && size(clip) > size(s.clip)))) {
      aside(file, clip.site);
      continue;
    }
    for (const s of today) {
      if (!heldBy(s.clip, clip)) continue;
      aside(path.join(store, s.file), s.clip.site);
      stored.splice(stored.indexOf(s), 1);
      const was = r.added.indexOf(s);
      if (was >= 0) r.added.splice(was, 1);
    }
    const dir = path.join(store, clip.site);
    const names = taken.get(clip.site) ?? new Set<string>();
    taken.set(clip.site, names);
    const name = freeName(dir, nameFor(file, clip), names);
    names.add(name);
    if (!dry) move(file, dir, name);
    const s = { file: `${clip.site}/${name}`, clip };
    stored.push(s);
    r.added.push(s);
  }
  return r;
}

function once(from: string, store: string, io: ClipsIO, dry: boolean): void {
  if (!fs.existsSync(from)) io.out(`${from} does not exist yet: nothing new (the clipper makes it with its first save).`);
  const r = ingest(from, store, io, dry);
  const verb = dry ? 'Would keep' : 'Kept';
  io.out(
    r.added.length || r.duplicates || r.lesser
      ? `${verb} ${plural(r.added.length, 'new clip')}${r.duplicates ? `; ${plural(r.duplicates, 'exact copy').replace('copys', 'copies')} ${dry ? 'would be dropped' : 'dropped'}` : ''}${r.lesser ? `; ${r.lesser} ${dry ? 'would be set' : 'set'} aside (a fuller clip of the same page and day is kept)` : ''}.`
      : 'No new clips.',
  );
  for (const x of r.added) for (const l of clipWords(readOne(x))) io.out(`  ${l}`);
  for (const x of r.refused) io.out(`Left where it is: ${path.basename(x.file)}: ${x.why}.`);
  const c = compileClips(r.stored, io.library(), CLIP_SITES);
  if (!dry) {
    fs.mkdirSync(store, { recursive: true });
    const write = (name: string, v: unknown) => writeIfChanged(path.join(store, name), JSON.stringify(v, null, 1) + '\n');
    write(OUTPUTS.index, c.index);
    write(OUTPUTS.decks, c.decks);
    write(OUTPUTS.field, c.field);
    write(OUTPUTS.results, c.results);
    write(OUTPUTS.imports, c.imports);
  }
  for (const l of reportWords(c)) io.out(l);
}

/** Follow a folder: `onChange` after it has been quiet for a moment. Returns the function that stops. */
export function watchFolder(dir: string, onChange: () => void, debounceMs: number): () => void {
  let wait: ReturnType<typeof setTimeout> | null = null;
  const w = fs.watch(dir, { recursive: true }, () => {
    if (wait) clearTimeout(wait);
    wait = setTimeout(onChange, debounceMs);
  });
  w.on('error', () => w.close());
  return () => {
    if (wait) clearTimeout(wait);
    w.close();
  };
}

const FLAGS = { from: str(DEFAULT_FROM), store: str(DEFAULT_STORE), watch: bool(), 'dry-run': bool(), list: bool(), show: str() };

export function clipsCommand(argv: string[], io: ClipsIO): number {
  if (argv.includes('--help') || argv.includes('-h')) {
    io.out(usageOf(new URL('./clips.ts', import.meta.url).href));
    return 0;
  }
  let V;
  try {
    V = parseArgs(FLAGS, argv).values;
    if (V.watch && (V['dry-run'] || V.list || V.show)) throw new ArgError('--watch takes none of --dry-run, --list and --show');
  } catch (e) {
    if (!(e instanceof ArgError)) throw e;
    io.err(`error: ${e.message}`);
    io.err('Run with --help for usage.');
    return 2;
  }
  if (V.show) {
    const asFile = fs.existsSync(V.show) && fs.statSync(V.show).isFile();
    const hits: StoredClip[] = [];
    if (asFile) {
      const r = readFile(V.show, true);
      if (!r.ok) {
        io.err(`error: ${path.basename(V.show)}: ${r.why}.`);
        return 1;
      }
      hits.push({ file: slashes(path.basename(V.show)), clip: r.clip });
    } else hits.push(...loadStore(V.store, io).filter((s) => s.file.includes(V.show!)));
    if (!hits.length) {
      io.err(`error: no clip matches "${V.show}" (npm run clips -- --list names them).`);
      return 1;
    }
    for (const h of hits) {
      const r = readOne(h);
      for (const l of clipWords(r)) io.out(l);
      for (const d of r.decks) {
        const line = (xs: readonly { id: string; n: number }[]) => xs.map((x) => `${x.n} ${x.id}`).join(', ');
        io.out(`  main: ${line(d.found.main)}`);
        if (d.found.sideboard.length) io.out(`  sideboard: ${line(d.found.sideboard)}`);
      }
      io.out(`  on the page: ${plural(h.clip.lines.length, 'line')}, ${plural(h.clip.tables.length, 'table')}, ${plural(h.clip.rows.length, 'row')}, ${plural(h.clip.links.length, 'link')}, ${plural(h.clip.images.length, 'image text')}`);
    }
    return 0;
  }
  if (V.list) {
    const c = compileClips(loadStore(V.store, io), io.library(), CLIP_SITES);
    for (const x of c.index) io.out(`${x.file}  ${x.kind}${x.event ? `  ${x.event}` : ''}  lists ${x.decks} (${x.completeDecks} complete), line-up rows ${x.lineups}`);
    io.out(`${plural(c.index.length, 'clip')}.`);
    return 0;
  }
  once(V.from, V.store, io, V['dry-run']);
  if (V.watch) {
    fs.mkdirSync(V.from, { recursive: true });
    const stop = watchFolder(V.from, () => once(V.from, V.store, io, false), io.debounceMs ?? 1500);
    io.out(`Watching ${V.from}: new clips are taken in as they arrive. Ctrl+C stops.`);
    io.watching?.(stop);
  }
  return 0;
}
