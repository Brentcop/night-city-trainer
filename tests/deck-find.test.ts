// Which lists of a finder run join the library and under which names (src/lib/deckFind.ts), and adding them with the size
// budgets in mind (scripts/deck-import-add-run.ts): invented decks, a temporary folder, the size measurements handed in.
// Nothing here requests anything.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { CARDS } from '../src/engine/cards';
import { listFingerprint } from '../src/engine/deck';
import { BUILTIN } from '../src/lib/browserLibrary';
import { buildDeck, deckFileText, NOTE_MARKER, placeholderNote, readImport, type ImportedDeck, type RawDeck } from '../src/lib/deckImport';
import { eventDayOf, EVENT_NAME_MAX, legendShort, legendsShort, MAX_EVENT_AGE_DAYS, MAX_NEW_DECKS, MIN_EVENT_PLAYERS, PLACEHOLDER_LINE, placeOf, selectDecks, shortEvent, TOP_PLACES, type HeldDeck } from '../src/lib/deckFind';
import { deckFromText } from '../src/lib/library';
import { simCardRef } from '../src/lib/simLink';
import { deckImportAdd, heldDecks, md, RATED_DECK_KB, unplayedLists, workerRoom, type AddReport } from '../scripts/deck-import-add-run';
import { KB_FIRST_SEARCH_BUDGET_KB, WORKER_BUDGET_KB } from '../tools/size-budget';
import { isFirstImport } from './steadyLibrary';

const TODAY = '2026-12-02';
const CUP = 'https://cyberpunk-tcg-sim.online/meta/made-up-cup';
const CHOOM = 'https://choom.gg/events/tournaments/made-up-cup';

// distinct legal lists to stand for what players brought: one library deck a Legend trio
const LISTS = [...new Map(BUILTIN.map((d) => [listFingerprint(d.deck), d.deck])).values()].slice(0, 40);
const refs = (ids: readonly string[]) => [...new Set(ids)].map((id) => ({ ref: simCardRef(id), by: 'id' as const, count: ids.filter((x) => x === id).length }));

/** The kth invented find: its list, and where it was found. */
function raw(k: number, source: Partial<RawDeck['source']> = {}, over: Partial<RawDeck> = {}): RawDeck {
  const d = LISTS[k]!;
  const place = k + 1;
  return {
    name: `Player ${k} - Made Up Cup (${place}th)`,
    author: `Player ${k}`,
    source: { site: 'cyberpunk-tcg-sim.online', link: `https://cyberpunk-tcg-sim.online/deck-builder/?deck=${k}`, page: 'Made Up Cup Results', pageLink: CUP, placement: '', date: '2026-11-24T10:00:00.000Z', rank: place, players: 37, event: 'Made Up Cup', eventDay: '2026-11-23', ...source },
    legends: refs(d.legends),
    main: refs(d.main),
    sideboard: [],
    notes: [],
    ...over,
  };
}
const found = (k: number, source: Partial<RawDeck['source']> = {}, over: Partial<RawDeck> = {}): ImportedDeck => buildDeck(raw(k, source, over));
const names = (ds: ImportedDeck[], held: HeldDeck[] = []) => selectDecks(ds, held, TODAY).picked.map((p) => p.d.deck.name);

describe('which lists join (selectDecks)', () => {
  it('matched, legal, placed in the top 8 of a large enough, recent enough event: in the event order, best placed first', () => {
    const s = selectDecks([found(2), found(0), found(1)], [], TODAY);
    expect(s.picked.map((p) => p.rank)).toEqual([1, 2, 3]);
    expect(s.left).toEqual([]);
    for (const p of s.picked) {
      expect(p.file).toMatch(/^import-made-up-cup-\d-[a-z-]+\.txt$/);
      expect(p.d.deck.name).toMatch(/^Made Up Cup #\d: .+ \/ .+ \/ .+ \([RBGY]{3}\)$/);
    }
  });

  it('says why a list is left out', () => {
    const why = (d: ImportedDeck) => {
      const s = selectDecks([d], [], TODAY);
      return s.picked.length ? 'picked' : s.left[0]!.why;
    };
    expect(why(found(0, {}, { main: [{ ref: 'cb-no-such-card', by: 'id', count: 3 }] }))).toContain('not matched');
    expect(why(found(0, {}, { main: refs(LISTS[0]!.main.slice(0, 30)) }))).toContain('not legal');
    expect(why(found(0, { rank: undefined, placement: '' }))).toContain('place in the event is not known');
    expect(why(found(0, { rank: undefined, placement: 'Season-1 #2' }))).toContain('place in the event is not known');
    expect(why(found(0, { rank: undefined, placement: '3rd' }))).toBe('picked');
    expect(why(found(0, { rank: TOP_PLACES }))).toBe('picked');
    expect(why(found(0, { rank: TOP_PLACES + 1 }))).toContain('outside the top 8');
    expect(why(found(0, { players: undefined }))).toContain('how many played');
    expect(why(found(0, { players: MIN_EVENT_PLAYERS - 1 }))).toContain('15 players, under 16');
    expect(why(found(0, { players: 4 }))).toContain('4 players');
    expect(why(found(0, { players: MIN_EVENT_PLAYERS }))).toBe('picked');
    expect(why(found(0, { link: '' }))).toContain('not known');
    expect(why(found(0, { pageLink: '' }))).toContain('not known');
    // the event's own day decides, else the page's
    expect(why(found(0, { eventDay: '2026-10-03' }))).toBe('picked');
    expect(why(found(0, { eventDay: '2026-10-02' }))).toContain(`more than ${MAX_EVENT_AGE_DAYS} days ago`);
    expect(why(found(0, { eventDay: undefined, date: '2026-10-02' }))).toContain('days ago');
    expect(why(found(0, { eventDay: undefined, date: '' }))).toBe('picked');
  });

  it('a list any deck file holds, or an earlier list of the run, is left out: by its fingerprint, whatever its name', () => {
    const d = found(0);
    const held = [{ file: 'old-v9.txt', name: 'Old', listId: d.listId }];
    expect(selectDecks([d], held, TODAY)).toMatchObject({ picked: [], left: [{ why: 'the list is here already: Old (old-v9.txt)' }] });
    const twice = selectDecks([found(0, { rank: 3 }), found(0, { rank: 2 })], [], TODAY);
    expect(twice.picked.map((p) => p.rank)).toEqual([2]);
    expect(twice.left[0]!.why).toContain('Made Up Cup #2');
    // the whole library: nothing in it is ever found again
    const lib = BUILTIN.map((b) => ({ file: b.file, name: b.deck.name, listId: listFingerprint(b.deck) }));
    expect(selectDecks([0, 1, 2, 3].map((k) => found(k)), lib, TODAY).picked).toEqual([]);
  });

  it('newest events first, an event of no known day last, and at most 8 of an event and 16 a run (the rest wait)', () => {
    const ev = (n: number, day: string | undefined, k: number, rank: number) => found(k, { pageLink: `${CUP}-${n}`, event: `Cup ${n}`, eventDay: day, date: '', rank });
    const s = selectDecks([ev(1, '2026-11-01', 0, 1), ev(2, undefined, 1, 1), ev(3, '2026-11-30', 2, 2), ev(3, '2026-11-30', 3, 1)], [], TODAY);
    expect(s.picked.map((p) => p.event)).toEqual(['Cup 3', 'Cup 3', 'Cup 1', 'Cup 2']);
    expect(s.picked.map((p) => p.rank)).toEqual([1, 2, 1, 1]);
    // ten lists that all say "1st"
    const ten = selectDecks(Array.from({ length: 10 }, (_, k) => found(k, { rank: 1 })), [], TODAY);
    expect(ten.picked).toHaveLength(TOP_PLACES);
    expect(ten.left.every((l) => l.why.includes('8 lists already'))).toBe(true);
    const many = selectDecks(Array.from({ length: 24 }, (_, k) => ev(Math.floor(k / 8), '2026-11-20', k, (k % 8) + 1)), [], TODAY);
    expect([many.picked.length, many.waiting]).toEqual([MAX_NEW_DECKS, 8]);
    // the same lists in any order give the same decks, names and files
    const ds = Array.from({ length: 12 }, (_, k) => ev(k % 3, '2026-11-20', k, Math.floor(k / 3) + 1));
    const pick = (x: ImportedDeck[]) => selectDecks(x, [], TODAY).picked.map((p) => `${p.file} ${p.d.deck.name} ${p.d.listId}`);
    expect(pick([...ds].reverse())).toEqual(pick(ds));
  });

  it('the place and the day', () => {
    expect(placeOf({ placement: '2nd' })).toBe(2);
    expect(placeOf({ placement: '12th', rank: 3 })).toBe(3);
    for (const p of ['', 'Top 8', '2', '0th', '5th-8th', 'Season-1 #1']) expect(placeOf({ placement: p }), p).toBeNull();
    expect(eventDayOf({ date: '2026-11-24T10:00:00.000Z' })).toBe('2026-11-24');
    expect(eventDayOf({ date: '2026-11-24T10:00:00.000Z', eventDay: '2026-11-23' })).toBe('2026-11-23');
    expect(eventDayOf({ date: '' })).toBe('');
  });

  it('tools/find_decks.py holds the same two numbers', () => {
    const py = fs.readFileSync('tools/find_decks.py', 'utf8');
    expect(py).toContain(`MIN_EVENT_PLAYERS = ${MIN_EVENT_PLAYERS}\n`.trim());
    expect(py).toContain(`MAX_EVENT_AGE_DAYS = ${MAX_EVENT_AGE_DAYS}`);
    expect(py).toContain(`TOP = ${TOP_PLACES}`);
  });
});

describe('the names', () => {
  it('an event title becomes a short plain name', () => {
    expect(shortEvent('Discord 5k Celebration Tournament')).toBe('Discord 5k Celebration');
    expect(shortEvent('Discord 5k Celebration Tournament Results & Top 8 Decklists | Cyberpunk TCG')).toBe('Discord 5k Celebration');
    expect(shortEvent('Collector’s Campus Online Friendly Brawl')).toBe('Collectors Campus Friendly');
    expect(shortEvent('Événement d’été')).toBe('Evenement dete');
    expect(shortEvent('Online Tournament')).toBe('Online Tournament');
    expect(shortEvent('Afterlife <b>Cup</b>')).toBe('Afterlife Cup');
    for (const t of ['', '   ', 'オンライン大会', '!!!', 'x']) expect(shortEvent(t), t).toBe('');
    // hostile titles: no markup, no header line, no code, no control or direction-changing character, never too long
    const hostile = ['<script>alert(1)</script>', 'Author: me // Tier: S', "'); import('x'); //", 'Cup‮b\u0000c\nd', 'x'.repeat(900), `${'word '.repeat(60)}`, '__proto__ constructor', '${cup} `y`', '| table | [a](b)'];
    for (const t of hostile) {
      const s = shortEvent(t);
      expect(s, t).toMatch(/^[A-Za-z0-9][A-Za-z0-9.\- ]*$/);
      expect(s.length, t).toBeLessThanOrEqual(EVENT_NAME_MAX);
    }
  });

  it('Legends as the first imports wrote them', () => {
    for (const d of BUILTIN.filter(isFirstImport)) {
      // the same short names and pill (the order within a colour was chosen by hand that day)
      const [, tail] = d.deck.name.match(/^.+ #\d+: (.+)$/)!;
      const parts = (t: string) => [t.replace(/ \(.*$/, '').split(' / ').sort(), t.match(/\((.*)\)/)![1]];
      expect(parts(legendsShort(d.deck.legends)), d.deck.name).toEqual(parts(tail!));
    }
    for (const c of CARDS.filter((x) => x.type === 'Legend')) expect(legendShort(c.id)).toMatch(/^[A-Z][A-Za-z]*(?: [A-Z][a-z]+)?$/);
    expect(legendShort('constructor')).toBe('constructor');
  });

  it('unique among every deck file, whatever the case; one short name an event; never a player’s name', () => {
    const tail = legendsShort(LISTS[0]!.legends);
    expect(names([found(0)])).toEqual([`Made Up Cup #1: ${tail}`]);
    // the event's decks of an earlier week, under the name they were given (found by their page)
    const earlier = [{ file: 'import-cup-5.txt', name: 'The Cup #5: A / B / C (RRR)', listId: 'x', via: `Made Up Cup Results ${CUP} (collected 2026-11-25)` }];
    expect(names([found(0)], earlier)).toEqual([`The Cup #1: ${tail}`]);
    // another event of the same title: its day tells them apart, then a number
    const other = [{ file: 'import-a.txt', name: 'made up cup #1: A / B / C (RRR)', listId: 'x', via: 'X https://choom.gg/events/tournaments/another (collected 2026-11-25)' }];
    expect(names([found(0)], other)).toEqual([`Made Up Cup 11-23 #1: ${tail}`]);
    expect(names([found(0, { eventDay: undefined, date: '' })], other)).toEqual([`Made Up Cup 2 #1: ${tail}`]);
    const two = names([found(0), found(1, { pageLink: CHOOM, site: 'choom.gg', rank: 1 })]);
    expect(new Set(two.map((n) => n.split(' #')[0])).size).toBe(2);
    // two lists at one place, one trio: a letter after the place, and two files
    const same = { ...raw(0), main: refs(LISTS[0]!.main) };
    const b = { ...same, main: same.main.map((r, i) => (i === 0 ? { ...r, count: r.count - 1 } : r)).filter((r) => r.count > 0).concat({ ref: simCardRef(LISTS[0]!.main[0]!), by: 'id' as const, count: 1 }) };
    const alt = { ...buildDeck(b), listId: 'another' };
    const s = selectDecks([buildDeck(same), alt], [], TODAY);
    expect(s.picked.map((p) => p.d.deck.name).sort()).toEqual([`Made Up Cup #1: ${tail}`, `Made Up Cup #1b: ${tail}`].sort());
    expect(new Set(s.picked.map((p) => p.file)).size).toBe(2);
    // a title with nothing readable in it
    expect(names([found(0, { event: '大会' })])[0]).toBe(`Sim 2026-11-23 #1: ${tail}`);
    expect(names([found(0, { event: '大会', site: 'choom.gg', eventDay: undefined, date: '' })])[0]).toBe(`Choom event #1: ${tail}`);
    for (const n of names(Array.from({ length: 8 }, (_, k) => found(k, {}, { author: 'Zzyzx', name: 'Zzyzx - Made Up Cup (1st)' })))) expect(n).not.toContain('Zzyzx');
    // a name is never read as a copy of another ("X #2", src/lib/entrants.ts)
    for (const n of names([found(0), found(1)])) expect(n).not.toMatch(/ #\d+$/);
  });

  it('long names cut to one file name get two files, and a file here already is not written over', () => {
    const long = { event: 'An Extremely Long Event Name Of Two Parts' };
    const first = selectDecks([found(0, long)], [], TODAY).picked[0]!;
    expect(first.file.length).toBeLessThanOrEqual('import-'.length + 60 + 4);
    const again = selectDecks([found(0, long)], [{ file: first.file, name: 'Some other deck', listId: 'x' }], TODAY).picked[0]!;
    expect(again.file).toBe(first.file.replace('.txt', '-2.txt'));
    expect(PLACEHOLDER_LINE.exec(placeholderNote(again.file, again.d))?.[1]).toBe(again.file);
  });
});

describe('the finder’s fields in an import file', () => {
  const read = (source: unknown) => {
    const r = readImport(JSON.stringify({ kind: 'nct-deck-import', schema: 1, ran: '', links: [], decks: [{ ...raw(0), source }] }));
    return r.ok ? r.doc.decks[0]!.source : null;
  };
  it('the event is cleaned and capped, its day must be a day; neither is there when the file does not name it', () => {
    const s = raw(0).source;
    expect(read(s)).toMatchObject({ event: 'Made Up Cup', eventDay: '2026-11-23' });
    expect(read({ ...s, event: 'a‮\u0000 b'.padEnd(900, 'x') })!.event!.length).toBeLessThanOrEqual(160);
    for (const eventDay of ['2026-02-30', '2026-1-2', 'yesterday', 20261123, null]) expect(read({ ...s, eventDay }), String(eventDay)).not.toHaveProperty('eventDay');
    const bare = { ...s, event: undefined, eventDay: undefined };
    expect(Object.keys(read(bare)!)).not.toContain('event');
    expect(Object.keys(read(bare)!)).not.toContain('eventDay');
  });
});

// ---------------------------------------------------------------- adding them (scripts/deck-import-add-run.ts)

const dirs: string[] = [];
afterEach(() => {
  for (const d of dirs.splice(0)) fs.rmSync(d, { recursive: true, force: true });
});

const ROOMY = Object.fromEntries(Object.keys(WORKER_BUDGET_KB).map((w) => [w, 100]));

/** A small repository: two library decks with their rows in the card table, a retired one, and the note table. */
function repo() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'deck-import-add-'));
  dirs.push(root);
  const put = (f: string, t: string) => {
    fs.mkdirSync(path.dirname(path.join(root, f)), { recursive: true });
    fs.writeFileSync(path.join(root, f), t);
  };
  const text = (k: number, name: string) => deckFileText({ raw: raw(k), deck: { ...buildDeck(raw(k)).deck, name } }, '2026-11-16');
  put('data/decks/one.txt', text(38, 'One'));
  put('data/decks/custom/two.txt', text(39, 'Two'));
  put('data/decks/archive/old-v9.txt', text(37, 'Old'));
  put('src/content/deckObjectives/imported.ts', `export const T = {\n  'import-x.txt': importedPlaceholder('0123456789abcdef', ['v_streetkid']),\n${NOTE_MARKER}\n};\n`);
  put('src/data/impact.json', JSON.stringify({ decks: [38, 39].map((k) => ({ id: listFingerprint(LISTS[k]!), cards: [['x'.repeat(400), 1, 2]] })) }));
  const doc = (decks: RawDeck[], over: object = {}) => {
    const f = path.join(root, '..', `${path.basename(root)}.json`);
    fs.writeFileSync(f, JSON.stringify({ kind: 'nct-deck-import', schema: 1, ran: '2026-12-02T05:41:00Z', links: [], decks, ...over }));
    dirs.push(f);
    return f;
  };
  const tree = () => {
    const out: string[] = [];
    const walk = (d: string) => {
      for (const e of fs.readdirSync(path.join(root, d), { withFileTypes: true })) e.isDirectory() ? walk(`${d}${e.name}/`) : out.push(`${d}${e.name}`);
    };
    walk('');
    return out.sort();
  };
  const run = (argv: string[], o: { search?: (decks: number) => number; workers?: Record<string, number> } = {}) => {
    const lines: string[] = [];
    const appended: Record<string, string> = {};
    let measured = 0;
    const base = tree().length;
    const code = deckImportAdd([...argv, '--root', root], {
      out: (l) => lines.push(l),
      err: (l) => lines.push(l),
      append: (f, t) => (appended[f] = (appended[f] ?? '') + t),
      now: () => new Date('2026-12-02T06:00:00Z'),
      searchKb: () => {
        measured++;
        return (o.search ?? (() => 100))(tree().length - base);
      },
      workersKb: () => o.workers ?? ROOMY,
    });
    return { code, out: lines.join('\n'), appended, measured };
  };
  return { root, doc, tree, run, notes: () => fs.readFileSync(path.join(root, 'src/content/deckObjectives/imported.ts'), 'utf8') };
}

describe('adding the decks (scripts/deck-import-add.ts)', () => {
  it('writes each deck and its placeholder line, credited, and the report', () => {
    const r = repo();
    const report = path.join(r.root, 'added.json');
    const { code, out, appended } = r.run([r.doc([raw(0), raw(1), raw(37)]), '--report', report, '--summary', 's', '--github-output', 'g']);
    expect(code).toBe(0);
    const rep = JSON.parse(fs.readFileSync(report, 'utf8')) as AddReport;
    expect(rep).toMatchObject({ kind: 'nct-deck-import-added', day: '2026-12-02', noRoom: 0, waiting: 0 });
    expect(rep.added).toHaveLength(2);
    for (const a of rep.added) {
      const text = fs.readFileSync(path.join(r.root, 'data/decks', a.file), 'utf8');
      expect(text).not.toContain('\r');
      const back = deckFromText(a.file, text);
      expect(back).toMatchObject({ kind: 'shared', deck: { name: a.name }, prov: { added: '2026-12-02', author: expect.stringMatching(/^Player \d$/), via: expect.stringContaining(`${CUP} (published 2026-11-24, collected 2026-12-02)`) } });
      expect(listFingerprint(back.deck)).toBe(a.listId);
      expect(back.prov.source).toMatch(/^https:\/\/cyberpunk-tcg-sim\.online\/deck-builder\//);
      // one line of the note table, above the marker
      const line = r.notes().split('\n').find((l) => l.includes(a.file))!;
      expect(PLACEHOLDER_LINE.exec(line)?.[1]).toBe(a.file);
      expect(line).toContain(a.listId);
    }
    expect(r.notes().split('\n').indexOf(NOTE_MARKER)).toBe(r.notes().split('\n').length - 3);
    expect(out).toContain('left out: Player 37'); // the retired deck's list: never back
    expect(appended).toMatchObject({ g: 'new=2\n' });
    expect(appended.s).toContain('2 decks added');
    // again: everything is here already
    const again = r.run([r.doc([raw(0), raw(1)]), '--report', report]);
    expect(again.code).toBe(0);
    expect(JSON.parse(fs.readFileSync(report, 'utf8'))).toMatchObject({ added: [], noRoom: 0 });
  });

  it('--check writes, builds and measures nothing', () => {
    const r = repo();
    const before = r.tree();
    const { code, measured, appended, out } = r.run([r.doc([raw(0), raw(1)]), '--check', '--github-output', 'g'], { workers: {} });
    expect([code, measured, appended.g]).toEqual([0, 0, 'new=2\n']);
    expect(out).toContain('new: Made Up Cup #1');
    expect(r.tree()).toEqual(before);
  });

  it('stops adding, best first, where the next deck once rated would pass a budget, and says which', () => {
    const decks = Array.from({ length: 12 }, (_, k) => raw(k, { pageLink: `${CUP}-${k % 2}`, event: `Cup ${k % 2}`, rank: Math.floor(k / 2) + 1 }));
    // the search: room for five decks of 1 kB and their ratings
    const r = repo();
    const report = path.join(r.root, 'added.json');
    const from = KB_FIRST_SEARCH_BUDGET_KB - 5 * (1 + RATED_DECK_KB) - 0.1;
    const s = r.run([r.doc(decks), '--report', report], { search: (n) => from + n });
    const rep = JSON.parse(fs.readFileSync(report, 'utf8')) as AddReport;
    expect([rep.added.length, rep.noRoom]).toEqual([5, 7]);
    expect(s.measured).toBeLessThanOrEqual(5); // a halving search
    expect(s.out).toContain('Stopped at 5');
    expect(s.out).toContain(`${KB_FIRST_SEARCH_BUDGET_KB} kB budget`);
    expect(r.tree().filter((f) => f.startsWith('data/decks/import-'))).toHaveLength(5);
    expect(r.notes().split('\n').filter((l) => PLACEHOLDER_LINE.test(l))).toHaveLength(6);
    // the best placed of the newest events
    const all = repo();
    all.run([all.doc(decks), '--report', report]);
    const order = (JSON.parse(fs.readFileSync(report, 'utf8')) as AddReport).added.map((a) => a.file);
    expect(order).toHaveLength(12);
    expect(rep.added.map((a) => a.file)).toEqual(order.slice(0, 5));
    // no room at all: nothing is written
    const none = repo();
    const before = none.notes();
    const z = none.run([none.doc(decks), '--report', report], { search: () => KB_FIRST_SEARCH_BUDGET_KB });
    expect(z.code).toBe(0);
    expect(JSON.parse(fs.readFileSync(report, 'utf8'))).toMatchObject({ added: [], noRoom: 12 });
    expect(none.notes()).toBe(before);
    expect(none.tree().filter((f) => f.includes('import-'))).toEqual([]);
    // a worker: about 0.4 kB a deck in the card table, room for three
    const w = repo();
    const row = unplayedLists(w.root).rowKb;
    const t = w.run([w.doc(decks), '--report', report], { workers: { ...ROOMY, review: WORKER_BUDGET_KB.review! - 3.5 * row } });
    expect(JSON.parse(fs.readFileSync(report, 'utf8'))).toMatchObject({ noRoom: 9 });
    expect(t.out).toContain('the review worker');
  });

  it('a deck still waiting for its games keeps its room in both budgets', () => {
    const workers = { ...ROOMY, game: WORKER_BUDGET_KB.game! - 2 };
    expect(workerRoom(workers, { waiting: 0, rowKb: 0.5 })).toMatchObject({ decks: 4, worker: 'game' });
    expect(workerRoom(workers, { waiting: 3, rowKb: 0.5 }).decks).toBe(1);
    expect(workerRoom(workers, { waiting: 9, rowKb: 0.5 }).decks).toBe(0);
    expect(() => workerRoom({ game: 1 }, { waiting: 0, rowKb: 0.5 })).toThrow('was not built');
    const r = repo();
    expect(unplayedLists(r.root).waiting).toBe(0);
    r.run([r.doc([raw(0)])]);
    expect(unplayedLists(r.root).waiting).toBe(1);
  });

  it('refuses a file that is not a finder’s, one whose run was stopped, a broken note table, and a bad command line', () => {
    const r = repo();
    expect(r.run([r.doc([raw(0)], { stopped: 'choom.gg answered 429' })]).code).toBe(2);
    expect(r.run([r.doc([raw(0)], { kind: 'x' })]).code).toBe(2);
    expect(r.run(['no-such-file.json']).code).toBe(2);
    expect(r.run([r.doc([raw(0)]), '--wat']).code).toBe(2);
    expect(r.run([r.doc([raw(0)]), '--date', 'today']).code).toBe(2);
    fs.appendFileSync(path.join(r.root, 'src/content/deckObjectives/imported.ts'), `${NOTE_MARKER}\n`);
    expect(r.run([r.doc([raw(0)])]).out).toContain('exactly one');
    expect(r.tree().filter((f) => f.includes('import-'))).toEqual([]);
  });

  it('other people’s text reaches the summary without markup', () => {
    expect(md('<img src=x> [a](b) | `c` **d**\n## e @f #1 !g')).not.toMatch(/[<>`|*[\]#!@\n]/);
    expect(md('x'.repeat(500))).toHaveLength(160);
    const r = repo();
    const { appended } = r.run([r.doc([raw(0, { event: '<b>Cup</b> | x' }, { author: '[me](http://x) @everyone' })]), '--summary', 's']);
    expect(appended.s).not.toMatch(/<b>|\[me\]|@everyone/);
  });

  it('reads every deck file here: the library, the retired decks and the superseded lists', () => {
    const held = heldDecks('.');
    expect(held.length).toBeGreaterThan(BUILTIN.length);
    const ids = new Set(held.map((h) => h.listId));
    for (const b of BUILTIN) expect(ids.has(listFingerprint(b.deck)), b.file).toBe(true);
    expect(held.filter((h) => h.via?.includes('/meta/discord-5k-celebration-tournament')).length).toBeGreaterThanOrEqual(8);
  });
});
