// src/lib/mixedField.ts: a field of the new decks, filled with the best-rated decks, with a share of its seats drawn at
// random by colour combination. On made-up decks with real Legends (a pill is read from the Legends' colours), and the
// record an event keeps (check-data's reader and the custom rule).
import { describe, expect, it } from 'vitest';
import { CARD_BY_ID } from '../src/engine/cards';
import type { DeckList } from '../src/engine/types';
import {
  drawField,
  drawnFieldCustom,
  FIELD_DRAW_MAX,
  FieldDrawError,
  fieldDrawCounts,
  fieldDrawLines,
  fieldDrawProblems,
  fieldDrawRecord,
  normalizePill,
  parsePillWeights,
  pillCounts,
  randomSeatsOf,
  showdownWeights,
  smallestFieldFor,
  type Drawable,
  type FieldDrawOptions,
} from '../src/lib/mixedField';
import { MAX_ENTRANTS } from '../src/lib/eventDraft';
import { checkData, type CheckEvent } from '../scripts/check-data';
import { runTournament, type GameJob, type GameRec } from '../src/lib/tournament';

const legends = (c: string) =>
  Object.values(CARD_BY_ID)
    .filter((x) => x.type === 'Legend' && x.color[0] === c)
    .map((x) => x.id);
const L: Record<string, string[]> = { R: legends('R'), B: legends('B'), G: legends('G'), Y: legends('Y') };
/** A deck of a pill ("RRG"): its Legends of those colours, its main deck its own (so every deck is its own list). */
function deck(name: string, pill: string, o: { origin?: string } = {}): Drawable {
  const used: Record<string, number> = {};
  const ls = pill.split('').map((c) => L[c]![(used[c] = (used[c] ?? -1) + 1)]!);
  const d: DeckList = { name, legends: ls, main: [`${name}-card`], sideboard: [] };
  return { file: `${name}.txt`, deck: d, prov: { origin: o.origin } };
}
const SHOWDOWN = 'Imported from melee.gg (won a Night City Showdown store event; read from its deck page by the owner)';
// the library: four new decks, eight older ones
const base = [deck('N1', 'RYY'), deck('N2', 'RRG'), deck('N3', 'BBG'), deck('N4', 'RYY')];
const older = [deck('O1', 'RRG'), deck('O2', 'RYY'), deck('O3', 'BBG'), deck('O4', 'RGG'), deck('O5', 'RRB'), deck('O6', 'GYY'), deck('O7', 'RBB'), deck('O8', 'BBB')];
const pool = [...base, ...older];
// ratings: best first is O4, O1, N1 (a new deck rated already), O2, O3, O5 …
const rated = [
  { name: 'O1', wrField: 0.6 },
  { name: 'O4', wrField: 0.7 },
  { name: 'N1', wrField: 0.58 },
  { name: 'O2', wrField: 0.55 },
  { name: 'O3', wrField: 0.5 },
  { name: 'O5', wrField: 0.45 },
  { name: 'O6', wrField: 0.4 },
  { name: 'O7', wrField: 0.35 },
  { name: 'Gone', wrField: 0.9 }, // not in the library any more
];
const opts = (o: Partial<FieldDrawOptions<Drawable>> = {}): FieldDrawOptions<Drawable> => ({ base, pool, rated, size: 10, share: 0.3, weights: { RYY: 2, RRG: 1 }, seed: 31, ...o });

describe('colour combinations', () => {
  it('are multisets of letters, written in the pill spelling', () => {
    expect(normalizePill('GRR')).toBe('RRG');
    expect(normalizePill('rgr')).toBe('RRG');
    expect(normalizePill('yyr')).toBe('RYY');
    expect(normalizePill('RRQ')).toBeNull();
    expect(normalizePill('RR')).toBeNull();
    expect(parsePillWeights('GRR:3, yyr:2,BBG:0')).toEqual({ RRG: 3, RYY: 2, BBG: 0 });
    expect(() => parsePillWeights('RRG:3,GRR:1')).toThrow(/given twice/);
    expect(() => parsePillWeights('RRG:-1')).toThrow(FieldDrawError);
    expect(() => parsePillWeights('RRG')).toThrow(/a weight/);
    expect(() => parsePillWeights('RRG:0')).toThrow(/every colour weight is 0/);
    expect(() => parsePillWeights('')).toThrow(/empty/);
    // a weight given as GRR draws the RRG decks
    const d = drawField(opts({ base: [], weights: { GRR: 1 }, share: 1 }));
    expect(new Set(d.seats.map((s) => s.pill))).toEqual(new Set(['RRG']));
  });
  it('the default weights count the Showdown winners’ pills', () => {
    const lib = [deck('S1', 'RYY', { origin: SHOWDOWN }), deck('S2', 'YRY', { origin: SHOWDOWN }), deck('S3', 'BBG', { origin: SHOWDOWN }), deck('X', 'RRG', { origin: 'Imported from choom.gg (placed 1st)' })];
    expect(showdownWeights(lib)).toEqual({ RYY: 2, BBG: 1 });
    expect(Object.keys(pillCounts(lib))).toEqual(['RYY', 'BBG', 'RRG']);
  });
});

describe('drawField', () => {
  it('is the base, then the fill by rating, then the random seats; the same seed draws the same field', () => {
    const a = drawField(opts());
    expect(a.randomSeats).toBe(3);
    expect(a.seats).toHaveLength(10);
    expect(a.seats.map((s) => s.how)).toEqual([...Array(4).fill('base'), ...Array(3).fill('fill'), ...Array(3).fill('random')]);
    expect(a.seats.slice(0, 4).map((s) => s.name)).toEqual(['N1', 'N2', 'N3', 'N4']);
    // the fill skips N1 (already entered) and a row with no deck
    expect(a.seats.slice(4, 7).map((s) => s.name)).toEqual(['O4', 'O1', 'O2']);
    expect(drawField(opts())).toEqual(a);
    // another seed may draw other random seats, never other fixed ones
    const seeds = Array.from({ length: 20 }, (_, i) => drawField(opts({ seed: 100 + i })));
    for (const d of seeds) expect(d.seats.slice(0, 7)).toEqual(a.seats.slice(0, 7));
    expect(new Set(seeds.map((d) => d.seats.slice(7).map((s) => s.name).join())).size).toBeGreaterThan(1);
  });
  it('draws round(share × size) seats at random', () => {
    for (const [size, share] of [[10, 0], [10, 0.25], [11, 0.5], [12, 1 / 3], [16, 0.75]] as const) {
      const d = drawField(opts({ size, share, weights: { RYY: 1, RRG: 1, BBG: 1 } }));
      expect(d.seats).toHaveLength(size);
      expect(d.seats.filter((s) => s.how === 'random')).toHaveLength(Math.round(share * size));
    }
    expect(randomSeatsOf(64, 0.25)).toBe(16);
    expect(randomSeatsOf(112, 0.25)).toBe(28);
  });
  it('respects the weights over many draws, and draws a list of the combination uniformly', () => {
    const counts: Record<string, number> = {};
    const decks: Record<string, number> = {};
    let n = 0;
    for (let seed = 1; seed <= 400; seed++) {
      const d = drawField(opts({ seed, size: 20, share: 0.5, weights: { RYY: 3, BBG: 1 } }));
      for (const s of d.seats.filter((x) => x.how === 'random')) {
        counts[s.pill] = (counts[s.pill] ?? 0) + 1;
        const of = s.copyOf ?? s.name;
        decks[of] = (decks[of] ?? 0) + 1;
        n++;
      }
    }
    expect(Object.keys(counts).sort()).toEqual(['BBG', 'RYY']);
    // 4,000 draws: the share of RYY is 0.75 ± about 0.007 (one SE); allow 4 SE
    expect(Math.abs(counts.RYY! / n - 0.75)).toBeLessThan(0.03);
    // RYY has three lists (N1, N4, O2): each about a third of the RYY draws
    for (const name of ['N1', 'N4', 'O2']) expect(Math.abs(decks[name]! / counts.RYY! - 1 / 3)).toBeLessThan(0.04);
  });
  it('names a second entry "X #2" and a third "X #3"', () => {
    // one RRB deck and three random RRB seats
    const d = drawField(opts({ size: 10, share: 0.3, weights: { RRB: 1 } }));
    expect(d.seats.slice(7).map((s) => [s.name, s.copyOf, s.how])).toEqual([
      ['O5', undefined, 'random'],
      ['O5 #2', 'O5', 'random'],
      ['O5 #3', 'O5', 'random'],
    ]);
    // a random seat that draws a base deck enters it again
    const e = drawField(opts({ size: 8, share: 0.5, weights: { BBG: 1 }, pool: [...base, deck('O1', 'RRG'), deck('O4', 'RGG')] }));
    expect(e.seats.slice(4).map((s) => s.name)).toEqual(['N3 #2', 'N3 #3', 'N3 #4', 'N3 #5']);
    expect(fieldDrawCounts(e).copies).toBe(4);
  });
  it('reports the weighted combinations with no deck, and draws only the others', () => {
    const d = drawField(opts({ weights: { RYY: 1, YYY: 5, BGY: 2 } }));
    expect(d.missing).toEqual(['YYY', 'BGY']);
    expect(d.seats.filter((s) => s.how === 'random').every((s) => s.pill === 'RYY')).toBe(true);
    expect(() => drawField(opts({ weights: { YYY: 1 } }))).toThrow(/no deck in the pool has any of the weighted colour combinations \(YYY\)/);
    // no random seats: weights are not needed
    expect(drawField(opts({ share: 0, weights: {} })).seats).toHaveLength(10);
  });
  it('fills skipping every list already entered, by its list (another name with the base list is skipped too)', () => {
    const twin = { ...deck('Twin', 'RYY'), deck: { ...base[0]!.deck, name: 'Twin' }, file: 'twin.txt' };
    const d = drawField(opts({ pool: [twin, ...pool], rated: [{ name: 'Twin', wrField: 0.99 }, ...rated], share: 0 }));
    expect(d.seats.map((s) => s.name)).not.toContain('Twin');
    expect(new Set(d.seats.map((s) => s.name)).size).toBe(10);
  });
  it('refuses a base longer than its seats and a fill that runs out, saying what would fit', () => {
    expect(() => drawField(opts({ size: 5, share: 0.4 }))).toThrow(/the base has 4 lists, and 5 seats with 2 drawn at random leave 3 for it: raise the field size to at least 6 or lower the random share/);
    expect(smallestFieldFor(43, 0.25)).toBe(57);
    expect(smallestFieldFor(43, 0)).toBe(43);
    // 12 lists in the pool, 11 of them rated or in the base (O8 is not rated)
    expect(() => drawField(opts({ size: 14, share: 0 }))).toThrow(/the fill ran out: .* make 11 of the 14 fixed seats, so this field can hold at most 11 entrants/);
    expect(() => drawField(opts({ size: 1 }))).toThrow(/from 2 to 256/);
    expect(() => drawField(opts({ share: 1.5 }))).toThrow(/from 0 to 1/);
    expect(FIELD_DRAW_MAX).toBe(MAX_ENTRANTS);
  });
  it('says the field in lines: totals, weights, combinations and every seat', () => {
    const d = drawField(opts({ weights: { RYY: 2, RRG: 1, YYY: 1 } }));
    const lines = fieldDrawLines(d, { base: 'showdown', share: 0.3, weightsFrom: 'showdown', showdownLists: 4 });
    expect(lines[0]).toMatch(/^10 seats: 4 new \(--field showdown\), 3 filled by power rating, 3 drawn at random \(share 0.3\); \d cop/);
    expect(lines[1]).toBe("Colour weights (the colour pills of the library's 4 Night City Showdown winning lists): RYY 2, RRG 1, YYY 1");
    expect(lines[2]).toBe('No deck in the library for: YYY (never drawn)');
    expect(lines[3]).toMatch(/^By colour combination: /);
    expect(lines.slice(4)).toHaveLength(10);
    expect(lines[4]).toBe('   1. N1 (RYY): new');
  });
});

describe('the record an event keeps', () => {
  const fake = async (j: GameJob): Promise<GameRec> => ({ seed: j.seed, first: j.first, winner: j.a.name < j.b.name ? 0 : 1, turns: 8, reason: 'test' });
  async function event(weights: Record<string, number>, share = 0.5) {
    const d = drawField(opts({ size: 8, share, weights, pool: [...base, deck('O1', 'RRG'), deck('O4', 'RGG'), deck('O5', 'RRB'), deck('O8', 'BBB')] }));
    const decks = d.seats.map((s) => ({ ...s.deck.deck, name: s.name, file: s.deck.file }));
    const copies = d.seats.some((s) => s.copyOf);
    const setup = copies ? { format: 'swiss' as const, entrants: d.seats.map((s) => ({ name: s.name, file: s.deck.file, ...(s.copyOf ? { copyOf: s.copyOf } : {}) })), bestOf: 3 as const, rounds: 3, top: 0 } : undefined;
    const fieldDraw = fieldDrawRecord(d, { size: 8, share, seed: 31, base: 'showdown', weightsFrom: 'given' });
    const ev = await runTournament(decks, { name: 'Event #31', rounds: 3, top: 0, bestOf: 3, bot: 'hard', seed: 31 }, fake, { id: 31, ...(setup ? { setup } : {}), fieldDraw });
    return JSON.parse(JSON.stringify(ev)) as CheckEvent & { fieldDraw: unknown };
  }
  const input = (e: CheckEvent) => ({ index: { events: [{ id: e.id, champion: e.champion, custom: e.custom }] }, events: [{ file: 'event-31.json', event: e }], h2h: null, ratings: null });
  const setupFailures = (e: CheckEvent) => checkData(input(e)).failures.filter((f) => f.startsWith('event-31.json'));

  it('a field with a copy is custom, and check-data accepts it', async () => {
    const e = await event({ BBG: 1 });
    expect(e.custom).toBe(true);
    expect(drawnFieldCustom(e)).toBe(true);
    expect(e.setup?.entrants.filter((x) => x.copyOf)).toHaveLength(4);
    expect(fieldDrawProblems(e)).toEqual([]);
    expect(setupFailures(e)).toEqual([]);
    expect(setupFailures({ ...e, custom: undefined })).toContain('event-31.json: its drawn field enters a deck twice but it is not flagged custom');
  });
  it('a field without a copy is a plain Swiss event that carries its record', async () => {
    // one random seat, and the one BBB deck is not in the field yet
    const e = await event({ BBB: 1 }, 0.125);
    expect((e.fieldDraw as { seats: { how: string }[] }).seats.map((s) => s.how)).toEqual(['base', 'base', 'base', 'base', 'fill', 'fill', 'fill', 'random']);
    expect(e.setup?.entrants.some((x) => x.copyOf) ?? false).toBe(false);
    expect(e.custom).toBeUndefined();
    expect(fieldDrawProblems(e)).toEqual([]);
    expect(setupFailures(e)).toEqual([]);
  });
  it('check-data names a record that does not fit its event', async () => {
    const e = await event({ BBG: 1 });
    const rec = e.fieldDraw as { seats: { name: string; how: string; pill: string }[]; share: number; weights: Record<string, number> };
    expect(fieldDrawProblems({ ...e, fieldDraw: { ...rec, seats: rec.seats.slice(1) } })).toContain('its field draw lists 7 seats for 8 entrants (size 8)');
    expect(fieldDrawProblems({ ...e, fieldDraw: { ...rec, share: 0.25 } })).toContain('its field draw has 4 random seats, 2 for a share of 0.25 of 8');
    expect(fieldDrawProblems({ ...e, fieldDraw: { ...rec, weights: { GBB: 1 } } }).join()).toMatch(/not pills/);
    expect(fieldDrawProblems({ ...e, fieldDraw: { ...rec, seats: rec.seats.map((s, i) => (i ? s : { ...s, pill: 'YYY' })) } }).join()).toMatch(/gives "N1" the pill YYY, its Legends are RYY/);
    expect(fieldDrawProblems({ ...e, fieldDraw: 'x' })).toEqual(['its field draw is not an object']);
    expect(setupFailures({ ...e, fieldDraw: { ...rec, share: 0.25 } }).length).toBeGreaterThan(0);
  });
});
