// scripts/tournament.ts's drawn fields (--field-size, --mix, --pill-weights, --show-field; src/lib/mixedField.ts) and the
// --field presets that name the new decks (added:YYYY-MM-DD, and comma lists of presets). The command runs as a child
// process for --show-field (nothing is played or written) and for the flags it refuses with exit 2. The base in the
// command runs is the meta decks, which the weekly deck import never adds to, so a new library deck never turns this red.
import { execFile } from 'node:child_process';
import { describe, expect, it } from 'vitest';
import { ArgError, loadLibrary } from '../scripts/lib-node';
import { addedDay, buildEvent, fieldPool, pickField, type SetupFlags } from '../scripts/tournament-setup';
import { isShowdownWinner } from '../src/lib/importedOrigin';
import { randomSeatsOf, showdownWeights } from '../src/lib/mixedField';
import type { LibraryDeck } from '../src/lib/library';

const LIB = loadLibrary();
const POOL = fieldPool(LIB);
const find = (x: string) => {
  const d = POOL.find((y) => y.file === x || y.file === `${x}.txt` || y.deck.name === x);
  if (!d) throw new Error(`No deck matches "${x}"`);
  return d;
};
const flags = (o: Partial<SetupFlags> = {}): SetupFlags => ({ bo: 3, rounds: 'auto', top: 8, pair: [], times: 1, mirror: false, groups: 1, advance: 0, game1: 'coin', next: 'loser', ...o });
const rated = (POOL as LibraryDeck[]).map((d, i) => ({ name: d.deck.name, wrField: 0.9 - i / 1000 }));
const draw = (o: Partial<NonNullable<SetupFlags['draw']>> = {}): NonNullable<SetupFlags['draw']> => ({ size: 16, share: 0.25, weights: { RRG: 1, RYY: 1, BBG: 1 }, weightsFrom: 'given', seed: 31, base: 'meta', pool: POOL, rated, ...o });
const meta = () => pickField('meta', POOL, find, []);

describe('--field presets for the new decks', () => {
  it('added:DAY is every deck whose Added line is that day or later', () => {
    const day = '2026-12-01';
    const got = pickField(`added:${day}`, POOL, find, []);
    expect(got.map((d) => d.file)).toEqual(POOL.filter((d) => addedDay(d) >= day).map((d) => d.file));
    for (const d of got) expect(d.prov.added! >= day).toBe(true);
    expect(pickField('added:2999-01-01', POOL, find, [])).toEqual([]);
    expect(() => pickField('added:2026-13-01', POOL, find, [])).toThrow(/added:YYYY-MM-DD/);
    expect(() => pickField('added:yesterday', POOL, find, [])).toThrow(/added:YYYY-MM-DD/);
  });
  it('a comma list naming presets is their union in order, each deck once; a plain comma list is as before', () => {
    const union = pickField('showdown,added:2026-12-03', POOL, find, []);
    const showdown = POOL.filter((d) => isShowdownWinner(d.prov.origin));
    const later = POOL.filter((d) => addedDay(d) >= '2026-12-03' && !showdown.includes(d));
    expect(union.map((d) => d.file)).toEqual([...showdown, ...later].map((d) => d.file));
    const two = meta().slice(0, 2).map((d) => d.file);
    expect(pickField(`${two[0]},${two[1]},${two[0]}`, POOL, find, []).map((d) => d.file)).toEqual([two[0], two[1], two[0]]);
    expect(pickField(`meta,${two[0]}`, POOL, find, []).map((d) => d.file)).toEqual(meta().map((d) => d.file));
  });
});

describe('buildEvent with a drawn field', () => {
  it('enters the drawn seats under their names and records the draw', () => {
    const b = buildEvent(flags({ draw: draw() }), meta, find);
    expect(b.decks).toHaveLength(16);
    expect(b.decks.map((d) => d.name)).toEqual(b.drawn!.seats.map((s) => s.name));
    expect(b.fieldDraw).toMatchObject({ size: 16, share: 0.25, seed: 31, base: 'meta', fill: 'top', weightsFrom: 'given' });
    expect(b.fieldDraw!.seats.filter((s) => s.how === 'base').length).toBe(meta().length);
    expect(b.fieldDraw!.seats.filter((s) => s.how === 'random').length).toBe(randomSeatsOf(16, 0.25));
    const copies = b.drawn!.seats.filter((s) => s.copyOf);
    if (copies.length) expect(b.setup?.entrants.filter((e) => e.copyOf).map((e) => e.name)).toEqual(copies.map((s) => s.name));
    else expect(b.setup).toBeUndefined();
    // the same seed, the same field; the fixed seats never depend on it
    expect(buildEvent(flags({ draw: draw() }), meta, find).decks).toEqual(b.decks);
    const other = buildEvent(flags({ draw: draw({ seed: 32 }) }), meta, find);
    expect(other.decks.slice(0, 12)).toEqual(b.decks.slice(0, 12));
  });
  it('a copy in the field records the setup with copyOf (the event will be custom)', () => {
    // one pill, few decks of it, many random seats: a copy is certain
    const b = buildEvent(flags({ draw: draw({ size: 16, share: 0.75, weights: { RRG: 1 } }) }), () => meta().slice(0, 4), find);
    expect(b.drawn!.seats.some((s) => s.copyOf)).toBe(true);
    expect(b.setup?.entrants.some((e) => e.copyOf)).toBe(true);
    expect(b.setup?.format).toBe('swiss');
  });
  it('refuses what it cannot draw, as a usage error', () => {
    expect(() => buildEvent(flags({ draw: draw(), entrants: 'a,b' }), meta, find)).toThrow(ArgError);
    expect(() => buildEvent(flags({ draw: draw(), format: 'round-robin' }), meta, find)).toThrow(/Swiss/);
    expect(() => buildEvent(flags({ draw: draw(), allowSameLists: true }), meta, find)).toThrow(/allow-same-lists/);
    expect(() => buildEvent(flags({ draw: draw({ size: 4, share: 0 }) }), meta, find)).toThrow(/--field-size 4: the base has \d+ lists/);
  });
  it('the default weights are the Showdown winners’ pills', () => {
    const w = showdownWeights(LIB);
    expect(Object.values(w).reduce((a, b) => a + b, 0)).toBe(LIB.filter((d) => isShowdownWinner(d.prov.origin)).length);
  });
});

/** Run the command; resolves with its exit code and output. */
const run = (args: string[]) =>
  new Promise<{ code: number; out: string; err: string }>((resolve) => {
    execFile(process.execPath, ['--import', 'tsx', 'scripts/tournament.ts', ...args], { encoding: 'utf8', maxBuffer: 1 << 24 }, (e, out, err) => resolve({ code: e ? ((e as { code?: number }).code ?? 1) : 0, out, err }));
  });

describe('the command line', () => {
  it('--show-field prints each of the four types and plays nothing', async () => {
    const types = [
      { name: 'Showdown, fixed', size: 32, args: ['--field-size', '32', '--top', '0'] },
      { name: 'Showdown, mixed', size: 32, args: ['--field-size', '32', '--mix', '0.25', '--top', '0'] },
      { name: 'Chicago, fixed', size: 64, args: ['--field-size', '64', '--preset', 'chicago'] },
      { name: 'Chicago, mixed', size: 64, args: ['--field-size', '64', '--mix', '0.25', '--preset', 'chicago', '--pill-weights', 'RYY:24,GRR:19,BBG:19'] },
    ];
    const runs = await Promise.all(types.map((t) => run(['--field', 'meta', ...t.args, '--start', '31', '--events', '2', '--show-field'])));
    const nMeta = meta().length;
    types.forEach((t, i) => {
      const { code, out, err } = runs[i]!;
      expect(code, `${t.name}: ${err}`).toBe(0);
      const lines = out.trim().split('\n');
      const heads = lines.filter((l) => /^Event \d+ \(seed \d+\)/.test(l));
      expect(heads.map((l) => l.match(/^Event (\d+)/)![1]), t.name).toEqual(['31', '32']);
      expect(heads[0], t.name).toMatch(new RegExp(`^Event 31 \\(seed 31\\): ${t.size} entrants, ${t.name.startsWith('Chicago') ? 'Two days: Swiss 8 \\+ 3 rounds, 18 points for day 2 \\(Bo3\\)' : 'Swiss \\d+ rounds Bo3$|Swiss \\d+ rounds Bo3 \\(custom'}`));
      const random = t.args.includes('--mix') ? randomSeatsOf(t.size, 0.25) : 0;
      const totals = lines.filter((l) => / seats: /.test(l));
      expect(totals, t.name).toHaveLength(2);
      expect(totals[0], t.name).toMatch(new RegExp(`^${t.size} seats: ${nMeta} new \\(--field meta\\), ${t.size - nMeta - random} filled by power rating, ${random} drawn at random \\(share ${random ? 0.25 : 0}\\); \\d+ cop`));
      expect(lines.filter((l) => /^ +\d+\. /.test(l)), t.name).toHaveLength(2 * t.size);
      if (random) expect(lines.some((l) => l.startsWith('Colour weights (')), t.name).toBe(true);
    });
    expect(runs[1]!.out).toMatch(/Colour weights \(the colour pills of the library's \d+ Night City Showdown winning lists\)/);
    expect(runs[3]!.out).toContain('Colour weights (given): RYY 24, BBG 19, RRG 19');
    // the fixed fields are the same in every event
    const fixed = runs[0]!.out.split(/^Event 32/m);
    expect(fixed[1]!.split('\n').slice(1).join('\n').trim()).toBe(fixed[0]!.split('\n').slice(1).join('\n').trim());
  }, 120_000);
  it('refuses bad drawn-field flags with exit 2 before anything is played', async () => {
    const cases: [string[], RegExp][] = [
      [['--mix', '0.3'], /give its size with --field-size N/],
      [['--fill', 'top'], /give its size with --field-size N/],
      [['--field-size', '16', '--pill-weights', 'RRG:1'], /--pill-weights weights the random seats/],
      [['--field-size', '16', '--mix', '1.5'], /--mix/],
      [['--field-size', '1'], /--field-size/],
      [['--field-size', '16', '--fill', 'random'], /--fill/],
      [['--field-size', '16', '--mix', '0.3', '--pill-weights', 'RRQ:1'], /"RRQ" is not a colour combination/],
      [['--field-size', '16', '--mix', '0.3', '--pill-weights', 'RRG:1,GRR:2'], /given twice/],
      [['--field-size', '4'], /--field-size 4: the base has \d+ lists/],
      [['--field', 'added:2026-02-30x', '--field-size', '16'], /added:YYYY-MM-DD/],
      [['--sealed', 'six-pack', '--field-size', '16'], /--sealed takes no --field-size/],
    ];
    const runs = await Promise.all(cases.map(([args]) => run([...(args.includes('--field') || args.includes('--sealed') ? [] : ['--field', 'meta']), ...args, '--show-field'])));
    cases.forEach(([args, re], i) => {
      expect(runs[i]!.code, args.join(' ')).toBe(2);
      expect(runs[i]!.err, args.join(' ')).toMatch(re);
    });
  }, 120_000);
});
