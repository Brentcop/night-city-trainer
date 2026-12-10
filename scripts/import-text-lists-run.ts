// The command-line step for community decks the owner exported from cyberpunktcg.com as text lists
// (scripts/import-text-lists.ts, docs/DECK_IMPORT.md "Community decks from cyberpunktcg.com"): read the files, turn each
// deck into the import's raw deck (src/lib/textExport.ts), say each deck's colours beside how many library decks have
// them, then check and write exactly as scripts/import-links.ts does (writeImport). The file system is real; the output,
// the library and the clock are handed in, so the tests run it on a temporary folder.
import fs from 'node:fs';
import path from 'node:path';
import { deckColors } from '../src/engine/deck';
import { buildDeck, importDocument, type RawDeck } from '../src/lib/deckImport';
import { legendsShort } from '../src/lib/deckFind';
import { readTextExport, TEXT_EXPORT_LIMITS } from '../src/lib/textExport';
import { Refusal, writeImport, type ImportLinksIO } from './import-links-run';
import { ArgError, bool, parseArgs, str, usageOf } from './lib-node';

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const FLAGS = {
  dir: str('data/decks'),
  prefix: str('import-', (v) => (/^[a-z0-9][a-z0-9-]{0,30}$/.test(v) ? undefined : 'use lower-case letters, digits and dashes (at most 31)')),
  notes: str('src/content/deckObjectives/imported.ts'),
  date: str(undefined, (v) => (DATE.test(v) && !Number.isNaN(Date.parse(v)) ? undefined : 'must be a date as YYYY-MM-DD')),
  write: bool(),
  force: bool(),
};

/** The most files one run reads. */
export const MAX_FILES = 400;

export function importTextListsCommand(argv: string[], io: ImportLinksIO): number {
  if (argv.includes('--help') || argv.includes('-h')) {
    io.out(usageOf(new URL('./import-text-lists.ts', import.meta.url).href));
    return 0;
  }
  try {
    return run(argv, io);
  } catch (e) {
    if (e instanceof Refusal || e instanceof ArgError) {
      io.err(`error: ${e.message.replace(/\.$/, '')}.`);
      io.err('Run with --help for usage.');
      return 2;
    }
    throw e;
  }
}

/** The text files the arguments name: each file as given, and every .txt file directly inside each folder, by name. */
function filesOf(args: readonly string[]): string[] {
  const out: string[] = [];
  for (const a of args) {
    let st: fs.Stats;
    try {
      st = fs.statSync(a);
    } catch {
      throw new Refusal(`cannot read ${a}`);
    }
    if (st.isDirectory()) {
      const inside = fs
        .readdirSync(a, { withFileTypes: true })
        .filter((e) => e.isFile() && /\.txt$/i.test(e.name))
        .map((e) => e.name)
        .sort((x, y) => x.localeCompare(y));
      if (!inside.length) throw new Refusal(`${a} has no .txt files`);
      out.push(...inside.map((n) => path.join(a, n)));
    } else out.push(a);
  }
  if (out.length > MAX_FILES) throw new Refusal(`${out.length} files: at most ${MAX_FILES} a run`);
  return out;
}

function run(argv: string[], io: ImportLinksIO): number {
  const { values: V, positionals } = parseArgs(FLAGS, argv, { minPositionals: 1, maxPositionals: 50 });
  const files = filesOf(positionals);
  const decks: RawDeck[] = [];
  const refused: string[] = [];
  for (const f of files) {
    const size = fs.statSync(f).size;
    if (size > TEXT_EXPORT_LIMITS.chars * 4) {
      refused.push(`${path.basename(f)}: the file is too large to be a deck list`);
      continue;
    }
    for (const d of readTextExport(fs.readFileSync(f, 'utf8'), path.basename(f))) {
      if (d.ok) decks.push(d.deck);
      else refused.push(`${path.basename(f)}: ${d.name}: ${d.why}`);
    }
  }
  io.out(`Read ${files.length} file${files.length === 1 ? '' : 's'}: ${decks.length} deck${decks.length === 1 ? '' : 's'}${refused.length ? `, ${refused.length} refused` : ''}.`);
  for (const r of refused) io.out(`  refused: ${r}`);

  // each deck's colours beside the library's count of them, to steer what to export next
  const have = new Map<string, number>();
  for (const d of io.library()) have.set(deckColors(d.deck), (have.get(deckColors(d.deck)) ?? 0) + 1);
  const pills = new Map<string, number>();
  for (const d of decks) {
    const b = buildDeck(d);
    if (b.unmatched.length || b.deck.legends.length !== 3) continue;
    pills.set(deckColors(b.deck), (pills.get(deckColors(b.deck)) ?? 0) + 1);
  }
  if (pills.size) {
    io.out('Colours read (and how many library decks have them):');
    for (const [p, n] of [...pills].sort((a, b) => (have.get(a[0]) ?? 0) - (have.get(b[0]) ?? 0) || a[0].localeCompare(b[0]))) io.out(`  ${p}: ${n} (library ${have.get(p) ?? 0})`);
  }
  // ratings, tournaments and the gallery know a deck by its name: a name another deck has (the library's, or an earlier
  // or later deck of this run: players call many lists "New Deck") gets its Legends and colours, then a number
  const named = uniqueNames(decks, io.library());
  if (named) io.out(`Renamed ${named} deck${named === 1 ? '' : 's'} whose name another deck has (the Legends and colours added).`);
  io.out('');
  if (!decks.length) {
    io.out('No deck to write.');
    return 1;
  }
  // collected on the owner's own day (the exports are made in their evening as often as not)
  const now = io.now?.() ?? new Date();
  const day = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  return writeImport(files.length === 1 ? files[0]! : `${files.length} files`, importDocument(decks, day), [], V, io);
}

/**
 * Give every deck of the run a name no library deck and no other deck of the run has, whatever the case of the letters:
 * a repeated name gets ": <Legends> (<pill>)" (legendsShort, the imports' style), then " #2", " #3" while it still
 * repeats. Changes the decks in place; returns how many were renamed. A deck whose Legends do not all match keeps its name
 * (the import step refuses it anyway).
 */
export function uniqueNames(decks: RawDeck[], library: readonly { deck: { name: string } }[]): number {
  const key = (n: string) => n.toLowerCase();
  const taken = new Set(library.map((d) => key(d.deck.name)));
  const count = new Map<string, number>();
  for (const d of decks) count.set(key(d.name), (count.get(key(d.name)) ?? 0) + 1);
  let renamed = 0;
  for (const d of decks) {
    if (!taken.has(key(d.name)) && count.get(key(d.name)) === 1) {
      taken.add(key(d.name));
      continue;
    }
    const b = buildDeck(d);
    const base = b.unmatched.length || b.deck.legends.length !== 3 ? d.name : `${d.name}: ${legendsShort(b.deck.legends)}`;
    let name = base;
    for (let k = 2; taken.has(key(name)); k++) name = `${base} #${k}`;
    taken.add(key(name));
    if (name !== d.name) renamed++;
    d.name = name;
  }
  return renamed;
}
