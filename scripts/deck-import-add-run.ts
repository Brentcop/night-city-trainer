// The logic of scripts/deck-import-add.ts (docs/DECK_IMPORT.md, "New tournament decks, weekly"): read the finder's file as
// untrusted input, pick the decks (src/lib/deckFind.ts), and add as many of them, best first, as the size budgets leave
// room for. The folder, the clock and the two size measurements are handed in, so the tests run it on a temporary folder.
import fs from 'node:fs';
import path from 'node:path';
import { buildDeck, collectedDay, deckFileProblem, deckFileText, hasNoteFor, NOTE_MARKER, placeholderNote, placementWords, readImport } from '../src/lib/deckImport';
import { MAX_NEW_DECKS, MIN_EVENT_PLAYERS, PLACEHOLDER_LINE, selectDecks, TOP_PLACES, type FoundDeck, type HeldDeck, type Selection } from '../src/lib/deckFind';
import { deckFromText } from '../src/lib/library';
import { listFingerprint } from '../src/engine/deck';
import { KB_FIRST_SEARCH_BUDGET_KB, WORKER_BUDGET_KB } from '../tools/size-budget';
import { ArgError, bool, parseArgs, str, usageOf } from './lib-node';

export interface AddIO {
  out: (line: string) => void;
  err: (line: string) => void;
  append: (file: string, text: string) => void;
  now: () => Date;
  /** the site search's first-search parts together, kB gzip, with the tree at `root` as it is now */
  searchKb: (root: string) => number;
  /** the built worker bundles, kB by name, with the tree at `root` */
  workersKb: (root: string) => Record<string, number>;
}

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const FLAGS = {
  root: str('.'),
  report: str(),
  summary: str(),
  'github-output': str(),
  date: str(undefined, (v) => (DATE.test(v) && !Number.isNaN(Date.parse(v)) ? undefined : 'must be a date as YYYY-MM-DD')),
  check: bool(),
};

export const DECK_DIR = 'data/decks';
export const NOTES_FILE = 'src/content/deckObjectives/imported.ts';
export const IMPACT_FILE = 'src/data/impact.json';

/**
 * Room kept in the site search's first-search budget for each deck without a rating yet. A new deck weighs 0.3 to 0.4 kB
 * when it is added, and more once the rating series has played it: its rating and the matchup records of the pairings it
 * meets. Measured 2026-12-01 on four new decks: 345.5 kB before, 347.1 with them, 354.8 after the series rated them (900
 * games, 225 a deck), 1.9 kB a deck; a little more is kept because a deck that reaches the top 16 gets the matchup block's
 * pairings too. Without it the weekly job would add decks that the next night's rating run could not commit.
 * Since 2026-12-03 the matchup records load late (src/lib/kb/site.ts), so a rated deck adds only its rating record (about
 * 0.16 kB) and a few words to the first search: 2.5 kB is now generous by about 2.3 kB a deck, which costs nothing while
 * the first search (239.7 kB that day) is far under its budget; kept as it was.
 */
export const RATED_DECK_KB = 2.5;

/** What one run adds, for the finalize step (scripts/deck-import-finalize.ts) and the summary. */
export interface AddReport {
  kind: 'nct-deck-import-added';
  day: string;
  added: { file: string; name: string; listId: string }[];
  /** picked decks that were not added because a size budget has no room for them */
  noRoom: number;
  /** lists that qualify but are over the most one run adds */
  waiting: number;
}

/** A string in a Markdown summary: no markup, one line, capped (other people's text). */
export const md = (s: string, size = 160): string => {
  const t = s
    .replace(/[\u0000-\u001f\u007f]/g, ' ')
    .replace(/[<>`|*_[\]\\#!@]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return t.length <= size ? t : `${t.slice(0, size - 1)}…`;
};

class Refusal extends Error {}

/** Every deck file under data/decks: the library, the retired decks and the superseded lists. */
export function heldDecks(root: string): HeldDeck[] {
  const out: HeldDeck[] = [];
  const walk = (dir: string) => {
    for (const e of fs.readdirSync(dir, { withFileTypes: true }).sort((a, b) => (a.name < b.name ? -1 : 1))) {
      const at = path.join(dir, e.name);
      if (e.isDirectory()) walk(at);
      else if (e.name.endsWith('.txt')) {
        const d = deckFromText(e.name, fs.readFileSync(at, 'utf8'));
        out.push({ file: e.name, name: d.deck.name, listId: listFingerprint(d.deck), ...(d.prov.via ? { via: d.prov.via } : {}) });
      }
    }
  };
  walk(path.join(root, DECK_DIR));
  return out;
}

/** The library's lists (data/decks and its custom/ folder) with no row in the card table: the decks the rating series has not played. */
export function unplayedLists(root: string): { waiting: number; rowKb: number } {
  const text = fs.readFileSync(path.join(root, IMPACT_FILE), 'utf8');
  const decks = (JSON.parse(text) as { decks?: { id?: unknown }[] }).decks ?? [];
  const rows = new Set(decks.map((d) => d.id));
  const lists = new Set<string>();
  for (const dir of [DECK_DIR, `${DECK_DIR}/custom`]) {
    const at = path.join(root, dir);
    if (!fs.existsSync(at)) continue;
    for (const f of fs.readdirSync(at).filter((x) => x.endsWith('.txt'))) lists.add(listFingerprint(deckFromText(f, fs.readFileSync(path.join(at, f), 'utf8')).deck));
  }
  // a row as the workers carry it (the table is JSON in the bundle too)
  const rowKb = decks.length ? Buffer.byteLength(JSON.stringify(JSON.parse(text))) / decks.length / 1000 : 0;
  return { waiting: [...lists].filter((l) => !rows.has(l)).length, rowKb };
}

export interface Room {
  /** how many of the picked decks fit */
  decks: number;
  /** why no more, '' when all fit */
  why: string;
}

/** How many more decks the worker budgets leave room for, once the decks still to be rated have their row in the card table. */
export function workerRoom(workers: Readonly<Record<string, number>>, unplayed: { waiting: number; rowKb: number }, budget: Readonly<Record<string, number>> = WORKER_BUDGET_KB): { decks: number; worker: string; kb: number; max: number } {
  let best = { decks: Infinity, worker: '', kb: 0, max: 0 };
  for (const [worker, max] of Object.entries(budget)) {
    const kb = workers[worker];
    if (kb === undefined) throw new Error(`the ${worker} worker was not built`);
    const decks = unplayed.rowKb > 0 ? Math.max(0, Math.floor((max - kb) / unplayed.rowKb + 1e-9) - unplayed.waiting) : Infinity;
    if (decks < best.decks) best = { decks, worker, kb, max };
  }
  return best;
}

/** Write decks into the tree (files and placeholder notes); returns a function that takes them out again. */
function place(root: string, decks: readonly FoundDeck[], date: string, notes: string): () => void {
  const notesAt = path.join(root, NOTES_FILE);
  let t = notes;
  for (const f of decks) {
    const line = placeholderNote(f.file, f.d);
    if (!PLACEHOLDER_LINE.test(line)) throw new Error(`the note line of ${f.file} is not a placeholder line`);
    t = t.replace(NOTE_MARKER, `${line}\n${NOTE_MARKER}`);
    fs.writeFileSync(path.join(root, DECK_DIR, f.file), deckFileText(f.d, date));
  }
  if (decks.length) fs.writeFileSync(notesAt, t);
  return () => {
    for (const f of decks) fs.rmSync(path.join(root, DECK_DIR, f.file), { force: true });
    if (decks.length) fs.writeFileSync(notesAt, notes);
  };
}

/** The decks of the selection that can be written: the text reads back as the deck and the note table has no entry for the file. */
function writable(sel: Selection, date: string, notes: string): { ok: FoundDeck[]; refused: { f: FoundDeck; why: string }[] } {
  const ok: FoundDeck[] = [];
  const refused: { f: FoundDeck; why: string }[] = [];
  for (const f of sel.picked) {
    const why = hasNoteFor(notes, f.file) ? `${NOTES_FILE} has a note for ${f.file} already` : deckFileProblem(f.file, deckFileText(f.d, date), f.d);
    if (why) refused.push({ f, why });
    else ok.push(f);
  }
  return { ok, refused };
}

export function deckImportAdd(argv: string[], io: AddIO): number {
  if (argv.includes('--help') || argv.includes('-h')) {
    io.out(usageOf(new URL('./deck-import-add.ts', import.meta.url).href));
    return 0;
  }
  try {
    return run(argv, io);
  } catch (e) {
    if (e instanceof Refusal || e instanceof ArgError) {
      io.err(`error: ${e.message.replace(/\.$/, '')}.`);
      if (e instanceof ArgError) io.err('Run with --help for usage.');
      return 2;
    }
    throw e;
  }
}

function run(argv: string[], io: AddIO): number {
  const { values: V, positionals } = parseArgs(FLAGS, argv, { minPositionals: 1, maxPositionals: 1 });
  let raw: string;
  try {
    raw = fs.readFileSync(positionals[0]!, 'utf8');
  } catch {
    throw new Refusal(`cannot read ${positionals[0]}`);
  }
  const read = readImport(raw);
  if (!read.ok) throw new Refusal(read.why);
  if ((JSON.parse(raw) as { stopped?: unknown }).stopped) throw new Refusal('the run that wrote this file was stopped (a 403, a 429, a bot check or a site’s robots rules): nothing in it is used');

  const root = V.root;
  const notes = fs.readFileSync(path.join(root, NOTES_FILE), 'utf8').replace(/\r\n/g, '\n');
  if (notes.split(NOTE_MARKER).length !== 2) throw new Refusal(`${NOTES_FILE} must have exactly one "${NOTE_MARKER.trim()}" line`);
  const now = io.now();
  const day = V.date ?? collectedDay(read.doc.ran, now).day;
  const sel = selectDecks(read.doc.decks.map(buildDeck), heldDecks(root), day);
  const { ok, refused } = writable(sel, day, notes);

  const S: string[] = ['### New tournament decks: which join the library', ''];
  const say = (l: string) => io.out(l);
  say(`${positionals[0]}: ${read.doc.decks.length} list${read.doc.decks.length === 1 ? '' : 's'} found; ${ok.length} new and fit to add (top ${TOP_PLACES} of events with at least ${MIN_EVENT_PLAYERS} players).`);
  for (const w of read.warnings) say(`  ${w}`);

  let added: FoundDeck[] = [];
  let noRoom = 0;
  let sizeWords = '';
  if (ok.length && !V.check) {
    const unplayed = unplayedLists(root);
    const w = workerRoom(io.workersKb(root), unplayed);
    const fits = (k: number): number => {
      const undo = place(root, ok.slice(0, k), day, notes);
      try {
        return io.searchKb(root) + RATED_DECK_KB * (unplayed.waiting + k);
      } finally {
        undo();
      }
    };
    // the most decks, best first, that fit both budgets: the search is measured (a halving search), the workers are counted
    let hi = Math.min(ok.length, w.decks);
    const byWorkers = hi;
    let lo = 0;
    if (hi > 0 && fits(hi) <= KB_FIRST_SEARCH_BUDGET_KB) lo = hi;
    while (lo < hi) {
      const mid = Math.floor((lo + hi) / 2);
      if (mid === lo) break;
      if (fits(mid) <= KB_FIRST_SEARCH_BUDGET_KB) lo = mid;
      else hi = mid;
    }
    added = ok.slice(0, lo);
    noRoom = ok.length - lo;
    if (noRoom)
      sizeWords =
        lo < byWorkers
          ? `Stopped at ${lo}: with one more, once rated, the site search’s first download would pass its ${KB_FIRST_SEARCH_BUDGET_KB} kB budget (RATED_DECK_KB in scripts/deck-import-add-run.ts is the room kept for a deck’s ratings).`
          : `Stopped at ${lo}: with one more, once rated, the ${w.worker} worker (${w.kb.toFixed(1)} kB now, about ${unplayed.rowKb.toFixed(2)} kB a deck in the card table) would pass its ${w.max} kB budget.`;
    if (noRoom) sizeWords += ' The budgets are in tools/size-budget.ts; raising one is the owner’s decision, and the job never edits code.';
    place(root, added, day, notes);
  }
  const shown = V.check ? ok : added;
  for (const f of shown) {
    const s = f.d.raw.source;
    say(`  ${V.check ? 'new' : 'added'}: ${f.d.deck.name} (${f.file}), by ${f.d.raw.author || 'a player the page does not name'}, ${placementWords(s) || `place ${f.rank}`}, ${f.event}${f.day ? `, ${f.day}` : ''}`);
  }
  for (const { f, why } of refused) say(`  left out: ${f.d.deck.name}: ${why}`);
  for (const l of sel.left) say(`  left out: ${l.d.raw.name || l.d.deck.name}: ${l.why}`);
  if (sel.waiting) say(`  ${sel.waiting} more wait for the next run (at most ${MAX_NEW_DECKS} a run).`);
  if (sizeWords) say(`  ${sizeWords}`);

  S.push(shown.length ? `${shown.length} deck${shown.length === 1 ? '' : 's'} ${V.check ? 'are new' : 'added'}:` : V.check ? 'Nothing new.' : 'Nothing added.', '');
  for (const f of shown) S.push(`- ${md(f.d.deck.name)}, by ${md(f.d.raw.author || 'a player the page does not name', 60)}, ${md(placementWords(f.d.raw.source) || `place ${f.rank}`, 60)}, ${md(f.event)}`);
  if (sizeWords) S.push('', `**${md(sizeWords, 400)}**`);
  if (sel.waiting) S.push('', `${sel.waiting} more wait for the next run (at most ${MAX_NEW_DECKS} a run).`);
  const leftAll = [...refused.map((r) => ({ name: r.f.d.deck.name, why: r.why })), ...sel.left.map((l) => ({ name: l.d.raw.name || l.d.deck.name, why: l.why }))];
  if (leftAll.length) {
    S.push('', `Left out (${leftAll.length}):`, '', ...leftAll.slice(0, 60).map((l) => `- ${md(l.name, 80)}: ${md(l.why, 200)}`));
    if (leftAll.length > 60) S.push(`- and ${leftAll.length - 60} more`);
  }
  if (V.summary) io.append(V.summary, `${S.join('\n')}\n\n`);
  if (V['github-output']) io.append(V['github-output'], `new=${shown.length}\n`);
  if (V.report) {
    const report: AddReport = { kind: 'nct-deck-import-added', day, added: added.map((f) => ({ file: f.file, name: f.d.deck.name, listId: f.d.listId })), noRoom, waiting: sel.waiting };
    fs.writeFileSync(V.report, `${JSON.stringify(report, null, 1)}\n`);
  }
  return 0;
}
