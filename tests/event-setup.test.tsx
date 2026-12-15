// The runner's "Set up the event" flow (#/run): the draft model (src/lib/eventDraft.ts: entrants and copies, quick
// sets, the setup it builds, the plan line, resuming) and the setup parts and pages, server-rendered (no DOM here:
// the interactions are the pure functions tested above them).
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { BUILTIN, CUSTOM_KEY } from '../src/lib/browserLibrary';
import type { LibraryDeck } from '../src/lib/library';
import { HIDDEN_KEY } from '../src/lib/hiddenDecks';
import { isTournamentBuild } from '../src/lib/deckSource';
import {
  addEntrant,
  copyCount,
  DEFAULT_DRAFT,
  draftSetup,
  duplicateAll,
  duplicateDecks,
  duplicateEntrant,
  entrantChanges,
  entrantKey,
  handSetNames,
  initialSeed,
  MAX_COPIES,
  MAX_ENTRANTS,
  oneCopyEach,
  randomSeed,
  removeKeys,
  SEED_MAX,
  SEED_MIN,
  seedAfterStart,
  setCopies,
  durationText,
  entrantName,
  entrantsFromList,
  entrantsToList,
  estimateSeconds,
  moveEntrant,
  planText,
  quickSets,
  reachedBefore,
  removeEntrant,
  seasonOf,
  addChecked,
  COPIES_OFF_NOTE,
  entrantsShareLists,
  initialOneList,
  pickEntrants,
  runnerPool,
  sameListMarks,
  setOneList,
  type EventDraft,
} from '../src/lib/eventDraft';
import { BracketBoEditor, BracketSlotsEditor, EntrantPicker, MatchListEditor, PairingEditor, SeedOrderEditor } from '../src/ui/components/EventSetup';
import { RoundList, StandingsTable, TwoDayLine } from '../src/ui/components/TourneyViews';
import { TwoDayPicker } from '../src/ui/components/tourney/TwoDayPicker';
import { twoDayFacts } from '../src/lib/eventFacts';
import { scaledTwoDay } from '../src/lib/twoDay';
import { TournamentRunnerPage } from '../src/ui/pages/TournamentRunner';
import { COLOR_NAMES, fieldColorSplit } from '../src/lib/colorSplit';
import { setArtEnabled } from '../src/ui/art';

function memoryStorage() {
  const m = new Map<string, string>();
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, String(v)), removeItem: (k: string) => void m.delete(k), clear: () => m.clear() };
}
beforeEach(() => {
  vi.stubGlobal('localStorage', memoryStorage());
  setArtEnabled(false);
});
afterEach(() => vi.unstubAllGlobals());

const byFile = new Map(BUILTIN.map((d) => [d.file, d]));
const meta = BUILTIN.filter((d) => d.kind === 'meta');
const draft = (o: Partial<EventDraft> = {}): EventDraft => ({ ...DEFAULT_DRAFT, entrants: meta.map((d) => ({ file: d.file, copy: 1 })), ...o });
const nameOf = (d: LibraryDeck) => d.deck.name;

describe('entrants', () => {
  const [a, b] = meta.map((d) => d.file);
  it('adds once, duplicates explicitly as #2, #3, removes and reorders', () => {
    let list = addEntrant([], a!);
    list = addEntrant(list, a!);
    expect(list).toEqual([{ file: a, copy: 1 }]);
    list = addEntrant(list, b!);
    list = duplicateEntrant(list, a!);
    list = duplicateEntrant(list, a!);
    expect(list).toEqual([
      { file: a, copy: 1 },
      { file: a, copy: 2 },
      { file: a, copy: 3 },
      { file: b, copy: 1 },
    ]);
    expect(entrantName(byFile.get(a!), { file: a!, copy: 3 })).toBe(`${byFile.get(a!)!.deck.name} #3`);
    expect(moveEntrant(list, 3, -1).map((e) => e.copy)).toEqual([1, 2, 1, 3]);
    expect(moveEntrant(list, 0, -1)).toEqual(list);
    expect(removeEntrant(list, 1).map((e) => e.copy)).toEqual([1, 3, 1]);
  });
  it('every deck again: each distinct deck gets its next copy after its last one; one of each undoes it', () => {
    const [, , c] = meta.map((d) => d.file);
    const start = [{ file: a!, copy: 1 }, { file: a!, copy: 2 }, { file: b!, copy: 1 }, { file: c!, copy: 1 }];
    const r = duplicateAll(start);
    expect(r.problem).toBeNull();
    expect(r.list).toEqual([
      { file: a, copy: 1 },
      { file: a, copy: 2 },
      { file: a, copy: 3 },
      { file: b, copy: 1 },
      { file: b, copy: 2 },
      { file: c, copy: 1 },
      { file: c, copy: 2 },
    ]);
    expect(oneCopyEach(r.list)).toEqual([{ file: a, copy: 1 }, { file: b, copy: 1 }, { file: c, copy: 1 }]);
    // the lowest copy left stays where it stands (no renumbering: hand-set names are never rewritten)
    expect(oneCopyEach([{ file: b!, copy: 1 }, { file: a!, copy: 3 }, { file: a!, copy: 2 }])).toEqual([{ file: b, copy: 1 }, { file: a, copy: 2 }]);
    expect(duplicateAll([]).list).toEqual([]);
  });
  it('copies per deck in one step: up adds after the last copy, down drops the highest numbers', () => {
    const start = [{ file: a!, copy: 1 }, { file: b!, copy: 1 }];
    const up = setCopies(start, a!, 4);
    expect(up.list.map((e) => `${e.file === a ? 'a' : 'b'}${e.copy}`)).toEqual(['a1', 'a2', 'a3', 'a4', 'b1']);
    expect(copyCount(up.list, a!)).toBe(4);
    const down = setCopies([{ file: a!, copy: 1 }, { file: b!, copy: 1 }, { file: a!, copy: 3 }, { file: a!, copy: 2 }], a!, 2);
    expect(down.list).toEqual([{ file: a, copy: 1 }, { file: b, copy: 1 }, { file: a, copy: 2 }]);
    expect(setCopies(start, b!, 1).list).toEqual(start);
    expect(setCopies(start, a!, 0)).toEqual({ list: start, problem: expect.stringMatching(/^Nothing changed: a deck is entered at least once/) });
  });
  it('bulk actions past a limit change nothing and say why', () => {
    const full = setCopies([{ file: a!, copy: 1 }, { file: b!, copy: 1 }], a!, MAX_COPIES).list;
    const name = (f: string) => (f === a ? 'Deck A' : 'Deck B');
    const r = duplicateAll(full, name);
    expect(r.list).toEqual(full); // not half done: b did not get its copy either
    expect(r.problem).toBe(`Nothing changed: Deck A would be entered more than ${MAX_COPIES} times (×${MAX_COPIES} is the most).`);
    expect(setCopies(full, a!, MAX_COPIES + 1, name).problem).toMatch(/at most 16 times/);
    const many = Array.from({ length: MAX_ENTRANTS - 1 }, (_, i) => ({ file: `f${i}.txt`, copy: 1 }));
    expect(duplicateAll(many).problem).toBe(`Nothing changed: that would make ${2 * (MAX_ENTRANTS - 1)} entrants; the most is ${MAX_ENTRANTS}.`);
    expect(duplicateDecks(many, ['f0.txt']).list).toHaveLength(MAX_ENTRANTS);
  });
  it('several at once: the selected decks once more each, the selected rows removed', () => {
    const start = [{ file: a!, copy: 1 }, { file: a!, copy: 2 }, { file: b!, copy: 1 }];
    // both copies of a ticked: a is entered once more (by deck, like "every deck again"), not twice
    expect(duplicateDecks(start, [a!, a!, 'not-entered.txt']).list).toEqual([...start.slice(0, 2), { file: a, copy: 3 }, start[2]]);
    const keys = new Set([entrantKey(start[1]!), entrantKey(start[2]!)]);
    expect(removeKeys(start, keys)).toEqual([start[0]]);
    expect(entrantChanges(start, removeKeys(start, keys))).toEqual({ added: [], removed: [start[1], start[2]] });
  });
  it('hand-set names: only the current format’s parts, never rewritten by bulk changes', () => {
    const d = draft({ pairings: [{ a: 'A', b: 'B' }], cutSeeding: 'manual', cutSeeds: ['C'], slots: ['X', null], matches: [{ a: 'M', b: 'N' }] });
    expect(handSetNames(d)).toEqual(['A', 'B', 'C']);
    expect(handSetNames({ ...d, format: 'single-elim' })).toEqual(['X']);
    expect(handSetNames({ ...d, format: 'matches' })).toEqual(['M', 'N']);
    expect(handSetNames({ ...d, format: 'round-robin' })).toEqual([]);
    // removing a copy a pairing names leaves the pairing alone; the setup reports it
    const n = meta.map(nameOf);
    const two = draft({ entrants: [...draft().entrants, { file: meta[0]!.file, copy: 2 }], pairings: [{ a: `${n[0]} #2`, b: n[1]! }] });
    const cut = { ...two, entrants: oneCopyEach(two.entrants) };
    expect(cut.pairings).toEqual(two.pairings);
    expect(draftSetup(cut, byFile).problems.join(' ')).toMatch(new RegExp(`${n[0]} #2 is not an entrant`));
  });
  it('setup links carry copies and read them back', () => {
    const list = [{ file: a!, copy: 1 }, { file: a!, copy: 2 }, { file: b!, copy: 1 }];
    expect(entrantsToList(list)).toEqual([a, `${a}*2`, b]);
    expect(entrantsFromList(entrantsToList(list))).toEqual(list);
  });
  it('quick sets: meta, guides, player lists, ladder, originals, each bred season, top rated, everything', () => {
    const sets = quickSets(BUILTIN, BUILTIN.map((d) => ({ name: d.deck.name })));
    const keys = sets.map((s) => s.key);
    expect(keys).toEqual(expect.arrayContaining(['meta', 'guide', 'shared', 'ladder', 'nc', 'top8', 'top16', 'all']));
    expect(sets.find((s) => s.key === 'meta')!.files.sort()).toEqual(meta.map((d) => d.file).sort());
    // the player lists are their own set, never among the guides
    const shared = BUILTIN.filter((d) => d.kind === 'shared').map((d) => d.file);
    expect(sets.find((s) => s.key === 'shared')!.files.sort()).toEqual(shared.sort());
    expect(sets.find((s) => s.key === 'guide')!.files.some((f) => shared.includes(f))).toBe(false);
    // the Night City Showdown winners: player lists, the ones whose Origin names the Showdown
    const showdown = sets.find((s) => s.key === 'showdown')!.files;
    expect(showdown.sort()).toEqual(BUILTIN.filter((d) => d.file.startsWith('import-showdown-')).map((d) => d.file).sort());
    expect(showdown.every((f) => shared.includes(f))).toBe(true);
    // the Chicago EOR's top 64: its own imports, and the Showdown list four of the 64 played (one entry per list)
    const eor = sets.find((s) => s.key === 'eor-chicago')!.files;
    expect(eor.sort()).toEqual([...BUILTIN.filter((d) => d.file.startsWith('import-eor-chicago-')).map((d) => d.file), 'import-showdown-week-dec-3-19-alt-jackie-hanako-bbg.txt'].sort());
    expect(eor).toHaveLength(58);
    const seasons = [...new Set(BUILTIN.map(seasonOf).filter((s): s is number => s !== null))];
    for (const s of seasons) expect(sets.find((x) => x.key === `season-${s}`)!.files.length).toBeGreaterThan(0);
    expect(sets.find((s) => s.key === 'top8')!.files).toHaveLength(8);
    expect(quickSets(BUILTIN, []).some((s) => s.key.startsWith('top'))).toBe(false);
    expect(seasonOf({ prov: { origin: 'Night City Trainer bred deck (season 2, mutant)' } })).toBe(2);
    expect(seasonOf({ prov: { origin: 'choom.gg' } })).toBeNull();
  });
});

describe('one entry per list', () => {
  // a deck saved in this browser that is a copy of the first meta deck under another name
  const twin: LibraryDeck = { file: 'custom:My Copy', deck: { ...meta[0]!.deck, name: 'My Copy', main: [...meta[0]!.deck.main].reverse() }, kind: 'custom', prov: {} };
  const pool = runnerPool([...BUILTIN, twin]);
  const by = new Map(pool.map((d) => [d.file, d]));
  const [a, b] = meta.map((d) => d.file);
  it('the pool offers decks with the same list under different names (not a second deck of one name)', () => {
    expect(pool.some((d) => d.file === twin.file)).toBe(true);
    // the pool leaves out the tournament builds (data/decks/custom/<deck>-eor.txt, their parents' lists) and a second deck of one name
    expect(runnerPool([...BUILTIN, { ...twin, deck: { ...twin.deck, name: meta[0]!.deck.name } }])).toHaveLength(BUILTIN.filter((d) => !isTournamentBuild(d.file)).length);
    expect(DEFAULT_DRAFT.oneList).toBe(true);
  });
  it('a bulk pick enters one deck per list and says which it left out; off, it enters them all', () => {
    const files = [twin.file, a!, b!];
    const on = pickEntrants(files, true, by);
    expect(on.list).toEqual([{ file: a, copy: 1 }, { file: b, copy: 1 }]);
    expect(on.note).toBe(`Left out one deck whose list is already in the field: My Copy (same list as ${meta[0]!.deck.name}).`);
    expect(pickEntrants(files, false, by)).toEqual({ list: files.map((file) => ({ file, copy: 1 })), note: '' });
    // the whole library and every quick set: nothing shares a list today, so nothing is left out
    for (const s of quickSets(runnerPool(BUILTIN), [])) expect(pickEntrants(s.files, true, byFile).note, s.key).toBe('');
  });
  it('adding a deck whose list is already entered is refused with the reason', () => {
    const list = [{ file: a!, copy: 1 }];
    expect(addChecked(list, twin.file, true, by)).toEqual({ list, problem: `Nothing changed: My Copy has the same list as ${meta[0]!.deck.name}, which is already entered (to enter both, turn off “One entry per list”).` });
    expect(addChecked(list, b!, true, by)).toEqual({ list: [...list, { file: b, copy: 1 }], problem: null });
    expect(addChecked(list, twin.file, false, by)).toEqual({ list: [...list, { file: twin.file, copy: 1 }], problem: null });
  });
  it('switching it on takes out copies and twins and names them; off changes nothing; off marks them', () => {
    const list = [{ file: twin.file, copy: 1 }, { file: a!, copy: 1 }, { file: b!, copy: 1 }, { file: b!, copy: 2 }];
    const n0 = meta[0]!.deck.name;
    const n1 = meta[1]!.deck.name;
    expect(setOneList(list, false, by)).toEqual({ list, note: '' });
    const on = setOneList(list, true, by);
    expect(on.list).toEqual([{ file: a, copy: 1 }, { file: b, copy: 1 }]);
    expect(on.note).toBe(`Left out 2 decks whose list is already in the field: My Copy (same list as ${n0}), ${n1} #2 (same list as ${n1}).`);
    expect([...sameListMarks(list, by)]).toEqual([
      [`${twin.file}#1`, `same list as ${n0}`],
      [`${b}#2`, `copy of ${n1}`],
    ]);
    expect(entrantsShareLists(list, by)).toBe(true);
    expect(entrantsShareLists(on.list, by)).toBe(false);
  });
  it('a draft or link from before the setting that already has copies or twins starts with it off', () => {
    expect(initialOneList([{ file: a!, copy: 1 }, { file: b!, copy: 1 }], true, by)).toBe(true);
    expect(initialOneList([{ file: a!, copy: 1 }, { file: a!, copy: 2 }], true, by)).toBe(false);
    expect(initialOneList([{ file: a!, copy: 1 }, { file: twin.file, copy: 1 }], true, by)).toBe(false);
    expect(initialOneList([{ file: a!, copy: 1 }], false, by)).toBe(false);
  });
  it('the picker: on, the copy actions are unavailable with a note; off, same-list entrants are marked', () => {
    const on = renderToStaticMarkup(<EntrantPicker pool={pool} entrants={[{ file: a!, copy: 1 }, { file: b!, copy: 1 }]} onChange={() => undefined} oneList onOneList={() => undefined} initialNote="Left out one deck." />);
    expect(on).toMatch(/<input type="checkbox" checked=""\/> <b>One entry per list<\/b>/);
    expect(on).toContain(COPIES_OFF_NOTE);
    expect(on).toMatch(/<button[^>]*disabled=""[^>]*>⧉ Every deck again<\/button>/);
    expect(on).toContain(`aria-label="Times ${meta[0]!.deck.name} is entered" title="${COPIES_OFF_NOTE}"`);
    expect(on).toContain('Left out one deck.');
    expect(on).toContain(`same list as ${meta[0]!.deck.name}`); // the twin in the add list
    const off = renderToStaticMarkup(<EntrantPicker pool={pool} entrants={[{ file: a!, copy: 1 }, { file: twin.file, copy: 1 }]} onChange={() => undefined} oneList={false} onOneList={() => undefined} />);
    expect(off).toMatch(/<input type="checkbox"\/> <b>One entry per list<\/b>/);
    expect(off).not.toContain(COPIES_OFF_NOTE);
    expect(off).toContain(`<span class="tag">same list as ${meta[0]!.deck.name}</span>`);
  });
});

describe('the setup a draft builds', () => {
  it('a default Swiss draft is plain (no hand-set parts)', () => {
    const r = draftSetup(draft(), byFile);
    expect(r.problems).toEqual([]);
    expect(r.setup).toEqual({ format: 'swiss', entrants: meta.map((d) => ({ name: nameOf(d), file: d.file })), bestOf: 3, rounds: 4, top: 8 });
    expect(r.decks.map((d) => d.name)).toEqual(meta.map(nameOf));
  });
  it('Swiss with round-1 pairings, a fixed top-cut order and Bo5 final', () => {
    const n = meta.map(nameOf);
    const r = draftSetup(draft({ top: 4, pairings: [{ a: n[0]!, b: n[1]! }], cutSeeding: 'manual', cutSeeds: n.slice(0, 4), bracketBo: [3, 5] }), byFile);
    expect(r.problems).toEqual([]);
    expect(r.setup).toMatchObject({ pairings: { 1: [{ a: n[0], b: n[1] }] }, cutSeeds: n.slice(0, 4), bracketBestOf: [3, 5] });
    // round by round: the seeds are set at the pause instead
    expect(draftSetup(draft({ top: 4, cutSeeding: 'manual', cutSeeds: [] }), byFile, { roundByRound: true }).setup.cutSeeds).toBeUndefined();
    expect(draftSetup(draft({ top: 4, cutSeeding: 'manual', cutSeeds: n.slice(0, 3) }), byFile).problems.join(' ')).toMatch(/exactly 4 seeds/);
  });
  it('problems: a deck paired twice, a bracket with two byes, an empty match list', () => {
    const n = meta.map(nameOf);
    expect(draftSetup(draft({ pairings: [{ a: n[0]!, b: n[1]! }, { a: n[0]!, b: n[2]! }] }), byFile).problems.join(' ')).toMatch(/paired twice/);
    expect(draftSetup(draft({ format: 'single-elim', slots: [null, null, ...n.slice(0, 6)] }), byFile).problems.join(' ')).toMatch(/two byes/);
    expect(draftSetup(draft({ format: 'matches' }), byFile).problems).toContain('the match list is empty');
  });
  it('a match list plays only the decks it names; copies play as themselves', () => {
    const [x, y] = meta;
    const r = draftSetup(
      draft({ entrants: [{ file: x!.file, copy: 1 }, { file: x!.file, copy: 2 }, { file: y!.file, copy: 1 }], format: 'matches', matches: [{ a: nameOf(x!), b: `${nameOf(x!)} #2`, bestOf: 5 }] }),
      byFile,
    );
    expect(r.problems).toEqual([]);
    expect(r.unused).toEqual([nameOf(y!)]);
    expect(r.setup.entrants).toEqual([
      { name: nameOf(x!), file: x!.file },
      { name: `${nameOf(x!)} #2`, file: x!.file, copyOf: nameOf(x!) },
    ]);
  });
  it('round robin with groups sets best-of only for the bracket rounds it has', () => {
    const r = draftSetup(draft({ format: 'round-robin', groups: 2, advance: 2, bracketBo: [1, 5, 5, 5] }), byFile);
    expect(r.setup).toMatchObject({ format: 'round-robin', times: 1, groups: 2, advance: 2, bracketBestOf: [1, 5] });
  });
  it('the plan line: matches, games and time', () => {
    const r = draftSetup(draft({ rounds: 3, top: 4 }), byFile);
    expect(planText(r.setup, 'medium', 4)).toMatch(/^This event plays 12 matches: about 30 games \(24–36\), under a minute on 4 threads\.$/);
    expect(planText(r.setup, 'hard', 1, 0.01)).toMatch(/about 50 minutes on 1 thread at the pace of your last run/);
    expect(estimateSeconds(100, 'hard', 2)).toBeCloseTo(110);
    expect(durationText(30)).toBe('under a minute');
    expect(durationText(3600 + 20 * 60)).toBe('about 1 h 20 min');
  });
  it('the seed rule: a new visit and each new event get a fresh seed; a link’s seed is kept on purpose', () => {
    const seq = (...xs: number[]) => {
      let i = 0;
      return () => xs[i++ % xs.length]!;
    };
    // a new visit (no s= in the address): random, six digits, not kept
    const visit = initialSeed(null, seq(0.5));
    expect(visit).toEqual({ seed: 550000, keep: false });
    expect(initialSeed(null, seq(0)).seed).toBe(SEED_MIN);
    expect(initialSeed(null, seq(0.9999999)).seed).toBe(SEED_MAX);
    // after an event starts: a new seed, never the one just used (even if the generator repeats itself)
    expect(seedAfterStart(visit, seq(0.25))).toEqual({ seed: 325000, keep: false });
    expect(seedAfterStart(visit, seq(0.5)).seed).not.toBe(visit.seed);
    expect(randomSeed(seq(0.9999999), SEED_MAX)).toBe(SEED_MIN);
    // kept on purpose: the next event uses it again
    expect(seedAfterStart({ seed: 4242, keep: true }, seq(0.25))).toEqual({ seed: 4242, keep: true });
    // a shared setup link (s=77) reproduces that event: its seed, kept
    expect(initialSeed(77, seq(0.5))).toEqual({ seed: 77, keep: true });
  });
  it('a resumed run passes the points the saved run had reached', () => {
    const saved = { rounds: [{ matches: [{ games: [1] }] }, { matches: [{ games: [] }] }], bracket: [{}], seeds: ['A', 'B'] };
    expect(reachedBefore(saved, { stage: 'swiss', round: 2 })).toBe(true);
    expect(reachedBefore(saved, { stage: 'swiss', round: 3 })).toBe(false);
    expect(reachedBefore(saved, { stage: 'rounds', round: 1 })).toBe(true);
    expect(reachedBefore(saved, { stage: 'rounds', round: 2 })).toBe(false);
    expect(reachedBefore(saved, { stage: 'cut', round: 0 })).toBe(true);
    expect(reachedBefore({ ...saved, seeds: undefined }, { stage: 'cut', round: 0 })).toBe(false);
    expect(reachedBefore(saved, { stage: 'bracket', round: 2 })).toBe(false);
  });
});

describe('setup parts (rendered)', () => {
  const n = meta.map(nameOf);
  it('entrant picker: seed order, copies, tier badges and hidden decks marked but pickable', () => {
    localStorage.setItem(HIDDEN_KEY, JSON.stringify([meta[1]!.file]));
    const html = renderToStaticMarkup(<EntrantPicker pool={BUILTIN} entrants={[{ file: meta[0]!.file, copy: 1 }, { file: meta[0]!.file, copy: 2 }, { file: meta[1]!.file, copy: 1 }]} onChange={() => undefined} />);
    expect(html).toContain('Entrants in seed order (3)');
    expect(html).toContain(`${n[0]} #2`);
    expect(html).toContain(`aria-label="Move ${n[0]} #2 up"`);
    expect(html).toContain(`aria-label="Enter ${n[0]} again"`);
    expect(html).toContain('class="is-hidden"');
    expect(html).toMatch(/tierb tierb-sim/);
    expect(html).toContain('All meta');
    expect(html).toContain('aria-live="polite"');
    // copies in bulk: select all, the selected rows, the whole field, and ×N on each deck's first row only
    expect(html).toContain('aria-label="Several entrants at once"');
    expect(html).toContain('Select all');
    expect(html).toContain(`aria-label="Select ${n[0]} #2"`);
    expect(html).toMatch(/<button[^>]*disabled=""[^>]*>⧉ Selected again<\/button>/);
    expect(html).toContain('⧉ Every deck again');
    expect(html).toMatch(/<button[^>]*>One of each<\/button>/);
    expect(html).toContain(`aria-label="Times ${n[0]} is entered"`);
    expect(html.split(`aria-label="Times ${n[0]} is entered"`)).toHaveLength(2);
    expect(html).toMatch(/<option value="2" selected="">×2<\/option>/);
    expect(html).toContain(`<option value="${MAX_COPIES}">×${MAX_COPIES}</option>`);
  });
  it('pairing editor: keyboard pairing controls, set-by-you marks, the rematch tick', () => {
    const html = renderToStaticMarkup(<PairingEditor names={n} pairs={[{ a: n[0]!, b: n[1]! }]} met={() => true} onChange={() => undefined} />);
    expect(html).toContain('set by you');
    expect(html).toContain('allow rematch');
    expect(html).toContain('aria-pressed="false"');
    expect(html).toContain('draggable="true"');
    expect(html).toMatch(/<button[^>]*disabled=""[^>]*>Pair<\/button>/);
    expect(html).not.toContain(`>${n[0]}</button>`); // paired decks leave the free list
  });
  it('seed order, bracket slots, best-of per round and the match list', () => {
    expect(renderToStaticMarkup(<SeedOrderEditor candidates={n} seeds={n.slice(0, 3)} size={4} onChange={() => undefined} />)).toContain('3 of 4 seats');
    const slots = renderToStaticMarkup(<BracketSlotsEditor names={n.slice(0, 3)} slots={[n[0]!, null, n[1]!, n[2]!]} onChange={() => undefined} />);
    expect(slots).toContain('aria-label="Match 1, second slot"');
    expect(slots).toContain('— bye —');
    expect(renderToStaticMarkup(<BracketBoEditor slots={8} values={[1, 3, 5]} bestOf={3} onChange={() => undefined} />)).toMatch(/Quarterfinals[\s\S]*Semifinals[\s\S]*Final/);
    const ml = renderToStaticMarkup(<MatchListEditor names={n} matches={[{ a: n[0]!, b: n[1]!, bestOf: 5, times: 2, mirror: true, round: 2 }]} bestOf={3} onChange={() => undefined} />);
    expect(ml).toContain('aria-label="Match 1 mirror the seats"');
    expect(ml).toContain('vs every other entrant');
  });
  it('round list marks hand-set matches and planned rounds', () => {
    const html = renderToStaticMarkup(<RoundList rounds={[{ round: 1, matches: [{ a: 'A', b: 'B', score: [0, 0], winner: '', set: true, bestOf: 5 }, { a: 'C', b: null, score: [0, 0], winner: 'C' }] }]} onOpen={() => undefined} openFirst />);
    expect(html).toContain('2 matches planned · 1 set by you');
    expect(html).toContain('set by you');
    expect(html).toContain('Bo5');
    expect(html).toContain('<details open=""');
  });
});

describe('a two-day event on screen (src/lib/twoDay.ts)', () => {
  const setup = { format: 'swiss' as const, entrants: ['A', 'B', 'C', 'D'].map((name) => ({ name })), bestOf: 1 as const, rounds: 2, top: 2, day2: { minPoints: 3, rounds: 1 } };
  const m = (a: string, b: string, winner: string) => ({ a, b, games: [], winner, score: (winner === a ? [1, 0] : [0, 1]) as [number, number] });
  const ev = {
    id: 1,
    date: '2026-12-01T00:00:00Z',
    bot: 'easy',
    format: 'x',
    decks: { A: {}, B: {}, C: {}, D: {} },
    rounds: [
      { round: 1, matches: [m('A', 'B', 'A'), m('C', 'D', 'C')] },
      { round: 2, matches: [m('A', 'C', 'A'), m('B', 'D', 'B')] },
      { round: 3, matches: [m('A', 'B', 'A'), { a: 'C', b: null, games: [], winner: 'C', score: [2, 0] as [number, number] }] },
    ],
    bracket: [{ name: 'Final', matches: [m('A', 'C', 'A')] }],
    standings: [],
    seeds: ['A', 'C'],
    champion: 'A',
    setup,
  };
  const lib = { deck: () => undefined, base: (n: string) => n, copyText: () => null, hasCopies: false } as never;
  it('the line says who made day 2 (how it runs in its title) and where the cuts fell; nothing for another event', () => {
    const facts = twoDayFacts(ev)!;
    const html = renderToStaticMarkup(<TwoDayLine setup={setup} facts={facts} />);
    expect(html).toContain('Day 1: 2 Swiss rounds. Players with 3 or more match points (3 a win) play 1 more on day 2');
    expect(html).toContain('3 of 4 made day 2');
    expect(html).toContain('nearest miss 0 points (1 deck)');
    expect(html).toContain('Top 2 cut at 6 points');
    expect(renderToStaticMarkup(<TwoDayLine setup={{ ...setup, day2: undefined }} facts={null} />)).toBe('');
    // one through: no day 2
    const line6 = { ...setup, day2: { minPoints: 6, rounds: 1 } };
    const one = twoDayFacts({ ...ev, rounds: ev.rounds.slice(0, 2), bracket: [], seeds: undefined, setup: line6 })!;
    expect(renderToStaticMarkup(<TwoDayLine setup={line6} facts={one} />)).toContain('1 of 4 made day 2</b>: no day 2 or top cut');
  });
  it('rounds show under Day 1 and Day 2, and the standings mark who went on', () => {
    const html = renderToStaticMarkup(<RoundList rounds={ev.rounds} onOpen={() => undefined} day1={2} />);
    expect(html.match(/Day [12]</g)).toEqual(['Day 1<', 'Day 2<']);
    expect(html.indexOf('Day 2<')).toBeGreaterThan(html.indexOf('Round 2'));
    expect(html.indexOf('Day 2<')).toBeLessThan(html.indexOf('Round 3'));
    expect(renderToStaticMarkup(<RoundList rounds={ev.rounds} onOpen={() => undefined} />)).not.toContain('Day 1');
    const rows = ['A', 'C', 'B', 'D'].map((deck) => ({ deck, mp: 0, record: '0-0', games: '0-0', omw: 0 }));
    const table = renderToStaticMarkup(<StandingsTable rows={rows} cut={2} lib={lib} day2={new Set(['A', 'B', 'C'])} />);
    expect(table.match(/>day 2</g)).toHaveLength(3);
    expect(renderToStaticMarkup(<StandingsTable rows={rows} cut={2} lib={lib} />)).not.toContain('day 2');
  });
  it('the runner opens a two-day setup link: the numbers, the presets, what is assumed and what is not modelled', () => {
    const files = meta.slice(0, 6).map((d) => d.file);
    const page = (q: string) => renderToStaticMarkup(<TournamentRunnerPage q={new URLSearchParams(`f=custom&d=${files.join(',')}&r=3&t=4&s=5${q}`)} />);
    const html = page('&day2=6x1');
    for (const t of [
      'Two days (regional)',
      'Day 1 rounds',
      'Points to reach day 2',
      'Day 2 rounds',
      'Chicago (2,048 players): 8 + 3 rounds, 18 points, top 16',
      'Warsaw (1,536 players): 8 + 2',
      `Scaled to ${files.length} players (our assumption)`,
      'Not modelled: intentional draws',
      'not a published event’s',
    ])
      expect(html).toContain(t);
    expect(html).toContain('the players with 6 or more points play 1 more on day 2, then the top 4 play a bracket.');
    expect(html).not.toContain('Top-cut seeds');
    expect(page('&day2=12x1')).toContain('12 points can&#x27;t be reached in 3 day-1 rounds');
    const one = page('');
    expect(one).toContain('Swiss rounds');
    expect(one).toContain('Top-cut seeds');
    expect(one).not.toContain('Points to reach day 2');
    expect(one).toContain('Rounds 2–3 are paired by record as results come in, then the top 4 play a bracket.');
  });
  it('the scaled preset and the published ones are named for what they are', () => {
    const show = (v: Parameters<typeof TwoDayPicker>[0]['value'], n: number) => renderToStaticMarkup(<TwoDayPicker value={v} n={n} onChange={() => undefined} />);
    expect(show(scaledTwoDay(71), 71)).toContain('Our own assumption, not an official format');
    expect(show({ rounds: 8, day2: { minPoints: 18, rounds: 3 }, top: 16, bestOf: 3 }, 71)).toContain('Published for Chicago');
    expect(show({ rounds: 8, day2: null, top: 16, bestOf: 3 }, 71)).not.toContain('Points to reach day 2');
  });
});

describe('the runner page', () => {
  it('opens on the setup flow from a link: entrants, format, series, plan', () => {
    const files = meta.slice(0, 4).map((d) => d.file);
    const html = renderToStaticMarkup(<TournamentRunnerPage q={new URLSearchParams(`f=custom&d=${files[0]},${files[0]}*2,${files[1]},${files[2]}&fmt=round-robin&bo=1&s=77`)} />);
    for (const t of ['Set up the event', '1 · Entrants', '2 · Format', '3 · Series and bots', '4 · The plan', 'Round robin', 'Match list', 'Round by round', 'Game 1 on the play']) expect(html).toContain(t);
    expect(html).toContain(`${meta[0]!.deck.name} #2`);
    expect(html).toMatch(/This event plays 6 matches/);
    expect(html).toContain('aria-pressed="true" title="Everyone plays everyone');
    // the link's seed reproduces its event: used and kept
    expect(html).toMatch(/<input type="number" min="1" max="2147483647"[^>]*value="77"/);
    expect(html).toMatch(/<input type="checkbox" checked=""\/> Keep this seed/);
    expect(html).toContain('Seed 77 is kept');
    expect(html).toContain('New seed');
    // a link from before "One entry per list" with a copy in it: the setting starts off and the copy is marked
    expect(html).toMatch(/<input type="checkbox"\/> <b>One entry per list<\/b>/);
    expect(html).toContain(`<span class="tag">copy of ${meta[0]!.deck.name}</span>`);
  });
  it('the entrants step shows the field’s colours: each colour in words and each pill, a copy counted as an entrant', () => {
    const files = meta.slice(0, 3).map((d) => d.file);
    const html = renderToStaticMarkup(<TournamentRunnerPage q={new URLSearchParams(`f=custom&d=${files[0]},${files[0]}*2,${files[1]},${files[2]}&fmt=round-robin&bo=1&s=77`)} />);
    const field = fieldColorSplit([meta[0]!.deck, meta[0]!.deck, meta[1]!.deck, meta[2]!.deck]);
    const step = html.slice(html.indexOf('1 · Entrants'), html.indexOf('2 · Format'));
    expect(step).toContain('aria-label="Colours of the entrants"');
    for (const c of field.byColor.filter((x) => x.decks > 0)) expect(step).toContain(`${COLOR_NAMES[c.color]}</span> ${c.decks}`);
    for (const c of field.byCombo) expect(step).toContain(`<span class="tag">${c.combo}</span> ${c.decks}`);
  });
  it('one entry per list from a link: a preset field leaves a saved copy out and says so; one=0 enters it, marked', () => {
    const m = meta[0]!.deck;
    localStorage.setItem(CUSTOM_KEY, JSON.stringify([{ name: 'My Copy', legends: m.legends, main: m.main, sideboard: [] }]));
    const on = renderToStaticMarkup(<TournamentRunnerPage q={new URLSearchParams('f=all&s=5')} />);
    expect(on).toMatch(/<input type="checkbox" checked=""\/> <b>One entry per list<\/b>/);
    expect(on).toContain(`Entrants in seed order (${runnerPool(BUILTIN).length})`);
    expect(on).toContain(`Left out one deck whose list is already in the field: My Copy (same list as ${m.name}).`);
    const off = renderToStaticMarkup(<TournamentRunnerPage q={new URLSearchParams('f=all&s=5&one=0')} />);
    expect(off).toMatch(/<input type="checkbox"\/> <b>One entry per list<\/b>/);
    expect(off).toContain(`Entrants in seed order (${runnerPool(BUILTIN).length + 1})`);
    expect(off).toContain(`<span class="tag">same list as ${m.name}</span>`);
  });
  it('a plain visit starts with a new random seed, not kept, every time', () => {
    const seedIn = (html: string) => Number(html.match(/<input type="number" min="1" max="2147483647"[^>]*value="(\d+)"/)?.[1]);
    vi.spyOn(Math, 'random').mockReturnValueOnce(0.1).mockReturnValueOnce(0.7);
    const first = renderToStaticMarkup(<TournamentRunnerPage q={new URLSearchParams()} />);
    const second = renderToStaticMarkup(<TournamentRunnerPage q={new URLSearchParams()} />);
    vi.restoreAllMocks();
    expect(seedIn(first)).toBe(190000);
    expect(seedIn(second)).toBe(730000);
    expect(first).toMatch(/<input type="checkbox"\/> Keep this seed/);
    expect(first).toContain('Every new event gets a new random seed');
  });
  it('a stopped saved run offers Resume and Forget', () => {
    const run = { id: 'r1', name: 'Run 1', date: '2026-11-12T00:00:00Z', bot: 'easy', format: 'Swiss', config: { name: 'x', rounds: 2, top: 0, bestOf: 1, bot: 'easy', seed: 3 }, decks: {}, rounds: [], bracket: [], standings: [], champion: null, phase: 'stopped', custom: true };
    localStorage.setItem('nct.runs.v1', JSON.stringify([run]));
    const html = renderToStaticMarkup(<TournamentRunnerPage q={new URLSearchParams()} />);
    expect(html).toContain('⏸ unfinished');
    expect(html).toContain('▶ Resume');
    expect(html).toContain('aria-label="Forget the run Run 1"');
    expect(html).toContain('· custom');
  });
});
