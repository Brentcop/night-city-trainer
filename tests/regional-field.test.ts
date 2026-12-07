// The regional field and named lists (src/lib/tuningField.ts regionalField / namedField, scripts/field-flags.ts;
// docs/SYNERGIES.md "The regional field"): the written rule on a made-up library (weights, order, the best-rated list of
// each trio, what is passed over), named lists and their refusals, the field on the repository's data, and the tools
// that take --field: npm run remeasure (a stub runner, no game played), the forge (refusals before anything is played)
// and the row's optional field.
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { listFingerprint } from '../src/engine/deck';
import type { DeckList } from '../src/engine/types';
import { fieldFingerprint, parseBatchLine } from '../src/lib/changeLedger';
import { legendsKey } from '../src/lib/outsideMeta';
import { parseRemeasureFile, remeasureProblems } from '../src/lib/remeasure';
import { namedField, outsideSources, presetField, regionalField, regionalFieldLines, REGIONAL_FIELD_SIZE, showdownSource, tuningFieldWords, type TrioSource } from '../src/lib/tuningField';
import { chooseField, parseFieldSpec } from '../scripts/field-flags';
import { loadLibrary } from '../scripts/lib-node';
import { remeasure, type RemeasureIO } from '../scripts/remeasure-run';
import { gateCommand, type GateIO } from '../scripts/gate-run';
import type { MatchJob } from '../scripts/worker';

// real Legend ids, so the colour pill reads
const L = {
  smasher: 'adam_smasher_ender_of_legends',
  river: 'river_ward_detective_on_the_hunt',
  viktor: 'viktor_vektor_sit_down_and_relax',
  alt: 'alt_cunningham_soulkiller_architect',
  hanako: 'hanako_arasaka_daughter_of_the_emperor',
  jackie: 'jackie_welles_pour_one_out_for_me',
  v: 'v_streetkid',
  saburo: 'saburo_arasaka_stubborn_patriarch',
};
const RYY = [L.smasher, L.river, L.viktor];
const BBG = [L.alt, L.hanako, L.jackie];
const RRG = [L.smasher, L.v, L.saburo];
type D = { file: string; kind: string; deck: DeckList; prov?: { origin?: string } };
const d = (file: string, legends: string[], main = ['c1'], origin?: string): D => ({ file, kind: 'shared', deck: { name: file.replace(/\.txt$/, ''), legends, main, sideboard: [] }, ...(origin ? { prov: { origin } } : {}) });
const src = (id: string, shares: [string[], number][]): TrioSource => ({ id, words: id, shares: new Map(shares.map(([l, s]) => [legendsKey(l)!, s])) });
const rated = (name: string, wrField: number, games = 200) => ({ name, wrField, games });

describe('the regional field, on a made-up library', () => {
  const lib = [d('ryy-a.txt', RYY, ['a']), d('ryy-b.txt', RYY, ['b']), d('bbg-a.txt', BBG), d('rrg-a.txt', RRG), d('rrg-a-eor.txt', RRG, ['e']), d('ryy-few.txt', RYY, ['f'])];
  const ratings = [rated('ryy-a', 0.55), rated('ryy-b', 0.6), rated('bbg-a', 0.5), rated('rrg-a-eor', 0.9), rated('ryy-few', 0.99, 99)];

  it('weighs each trio by its mean share over the sources (one vote each), and takes the best-rated list of each', () => {
    const r = regionalField(lib, ratings, [src('a', [[RYY, 0.2], [BBG, 0.3]]), src('b', [[RYY, 0.2], [RRG, 0.1]])]);
    expect(r.trios.map((t) => [t.pill, +t.weight.toFixed(3), t.bySource])).toEqual([
      ['RYY', 0.2, [0.2, 0.2]],
      ['BBG', 0.15, [0.3, 0]],
      ['RRG', 0.05, [0, 0.1]],
    ]);
    // the best rated list of the trio, not one under 100 games; never a tournament build; a trio with no rated list passed over
    expect(r.field.map((x) => x.file)).toEqual(['ryy-b.txt', 'bbg-a.txt']);
    expect(r.trios[0]).toMatchObject({ wr: 0.6, rated: 2 });
    expect(r.trios[2]).toMatchObject({ deck: null, rated: 0 });
    const lines = regionalFieldLines(r);
    expect(lines[2]).toBe('  RYY 20.0% (20.0%, 20.0%): ryy-b, power rating 60.0%, the best of 2 rated lists of the trio');
    expect(lines[4]).toMatch(/^ {2}RRG 5\.0% \(0\.0%, 10\.0%\): passed over, no library list of .* has 100 or more games$/);
    expect(lines.at(-1)).toBe('Each list plays the same number of games: the weights choose the lists, they do not weight the games.');
  });

  it('stops at its size; ties go by the trio key; the same inputs give the same field', () => {
    const s = [src('a', [[RYY, 0.1], [BBG, 0.1], [RRG, 0.1]])];
    const two = regionalField(lib, [...ratings, rated('rrg-a', 0.5)], s, 2);
    expect(two.field).toHaveLength(2);
    const keys = [RYY, BBG, RRG].map((x) => legendsKey(x)!).sort();
    expect(two.trios.map((t) => t.key)).toEqual(keys.slice(0, 2));
    expect(regionalField(lib, ratings, s)).toEqual(regionalField(lib, ratings, s));
    expect(REGIONAL_FIELD_SIZE).toBe(7);
  });

  it('reads its sources: the Showdown winners (one list one win) and the outside reports (percent)', () => {
    const sd = showdownSource([d('w1.txt', RYY, ['a'], 'Imported from melee.gg (Night City Showdown, 1st)'), d('w2.txt', BBG, ['a'], 'Imported from melee.gg (Night City Showdown, 1st)'), d('w3.txt', RYY, ['b'], 'Imported from melee.gg (Night City Showdown, 1st)'), d('x.txt', RRG)])!;
    expect(sd.words).toBe("the library's 3 Night City Showdown winning lists (one list one win)");
    expect(sd.shares.get(legendsKey(RYY)!)).toBeCloseTo(2 / 3);
    expect(showdownSource([d('x.txt', RRG)])).toBeNull();
    const o = outsideSources({ sources: [{ id: 's', title: 'A report', collected: '2026-11-23', field: [{ trio: { names: ['a', 'b', 'c'], ids: RYY }, share: 17.4 } as never] }] });
    expect(o[0]!.words).toBe('A report (collected 2026-11-23)');
    expect(o[0]!.shares.get(legendsKey(RYY)!)).toBeCloseTo(0.174);
    expect(outsideSources(null)).toEqual([]);
  });

  it('says what it is', () => {
    expect(tuningFieldWords(presetField([1, 2, 3, 4, 5, 6, 7], 'regional'))).toBe('the regional field (7 lists, one per common Legend trio)');
    expect(tuningFieldWords(presetField([1, 2], 'named'))).toBe('the 2 named lists');
  });
});

describe('named lists', () => {
  const lib = [d('a.txt', RYY, ['a']), d('b.txt', BBG), d('twin.txt', RYY, ['a'])];
  it('takes library files in the order named (".txt" may be left off)', () => {
    expect(namedField(lib, ['b', 'a.txt']).field.map((x) => x.file)).toEqual(['b.txt', 'a.txt']);
  });
  it('refuses an unknown file, a file named twice and two files with the same list', () => {
    expect(namedField(lib, ['nope.txt']).problems).toEqual(['nope.txt is not a library deck file (data/decks or data/decks/custom)']);
    expect(namedField(lib, ['a.txt', 'a']).problems).toEqual(['a.txt is named twice']);
    expect(namedField(lib, ['a.txt', 'twin.txt']).problems).toEqual(['twin.txt has the same list as a.txt (one entry per list)']);
    expect(namedField(lib, []).problems).toEqual(['name at least one deck file']);
  });
  it('--field reads a word or a comma list', () => {
    expect(parseFieldSpec('regional')).toEqual({ kind: 'regional' });
    expect(parseFieldSpec('meta')).toEqual({ kind: 'meta' });
    expect(parseFieldSpec(' a.txt , b.txt ')).toEqual({ kind: 'named', files: ['a.txt', 'b.txt'] });
  });
});

const LIB = loadLibrary();

describe('the regional field on the repository’s data', () => {
  const c = chooseField({ kind: 'regional' }, LIB);
  it('is 7 lists, one per trio, holds a Smasher / River / Viktor list, and prints why each', () => {
    expect(c && !('problems' in c)).toBe(true);
    if (!c || 'problems' in c) return;
    expect(c.field).toHaveLength(REGIONAL_FIELD_SIZE);
    expect(new Set(c.field.map((x) => legendsKey(x.deck.legends))).size).toBe(c.field.length);
    expect(c.field.some((x) => legendsKey(x.deck.legends) === legendsKey(RYY))).toBe(true);
    expect(c.field.every((x) => !/-eor\.txt$/.test(x.file))).toBe(true);
    expect(c.lines.some((l) => l.startsWith('Regional field: '))).toBe(true);
    // its ledger key is not the meta decks'
    const meta = LIB.filter((x) => x.kind === 'meta');
    expect(fieldFingerprint(c.field.map((x) => listFingerprint(x.deck)))).not.toBe(fieldFingerprint(meta.map((x) => listFingerprint(x.deck))));
  });
});

describe('npm run remeasure --field', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'nct-regional-'));
  afterAll(() => fs.rmSync(tmp, { recursive: true, force: true }));
  async function cmd(args: string[]) {
    const out: string[] = [];
    const err: string[] = [];
    const jobs: MatchJob[] = [];
    const io: RemeasureIO = {
      out: (l) => out.push(l),
      err: (l) => err.push(l),
      play: async (js) => {
        jobs.push(...js);
        return js.map((j, i) => ({ winner: (i * 7 + j.seed) % 3 === 0 ? (1 as const) : (0 as const) }));
      },
      now: () => new Date('2026-12-07T12:00:00Z'),
      library: () => LIB,
    };
    return { code: await remeasure(args, io), out, err, jobs };
  }
  const change = ['s2-05-counter-rrg', '--cut', 'mantis_blades', '--add', 'nadia_fighting_through_grief'];

  it('plays the regional field in the forge layout, says so, and writes a row with field "regional" and its opponents', async () => {
    const file = path.join(tmp, 'r.json');
    const r = await cmd([...change, '--field', 'regional', '--games', '14', '--out', file]);
    expect(r.code, r.err.join('\n')).toBe(0);
    const c = chooseField({ kind: 'regional' }, LIB) as { field: { deck: DeckList }[]; words: string };
    r.jobs.slice(0, 14).forEach((j, k) => expect(j.b).toBe(c.field[k % 7]!.deck));
    expect(r.out.join('\n')).toContain(`paired games against ${c.words} (seeds`);
    expect(r.out.join('\n')).toContain('Regional field: ');
    const row = parseRemeasureFile(JSON.parse(fs.readFileSync(file, 'utf8')), file).file!.measurements[0]!;
    expect(row.field).toBe('regional');
    expect(row.opponents).toEqual(c.field.map((x) => listFingerprint(x.deck)));
    // the same measurement on the meta decks is another measurement, not a repeat
    expect((await cmd([...change, '--games', '14', '--out', file])).code).toBe(0);
  });

  it('takes named lists, and refuses an unknown file, twins and a games count that does not divide', async () => {
    const r = await cmd([...change, '--field', 'meta-rrg-dexter-midrange.txt,ladder-bbg-jackie-alt-hanako.txt', '--games', '4', '--dry-run']);
    expect(r.code, r.err.join('\n')).toBe(0);
    expect(r.out.join('\n')).toContain('paired games against the 2 named lists');
    expect((await cmd([...change, '--field', 'nope.txt', '--dry-run'])).err.join('')).toMatch(/--field: nope\.txt is not a library deck file/);
    expect((await cmd([...change, '--field', 'meta-rrg-dexter-midrange.txt,meta-rrg-dexter-midrange', '--dry-run'])).err.join('')).toMatch(/is named twice/);
    expect((await cmd([...change, '--field', 'meta-rrg-dexter-midrange.txt', '--games', '3', '--dry-run'])).err.join('')).toMatch(/--games must be a multiple of 2 \(1 field lists × 2 seats\)/);
  });

  it('a row reads only "regional" or "named" as its field', () => {
    const row = { id: 'x', deck: 'a.txt', label: 'x', baseListId: '0123456789abcdef', candListId: '0123456789abcdee', cuts: ['a'], adds: ['b'], bot: 'hard', simVersion: 13, games: 14, mean: 0, se: 0.01, date: '2026-12-07', script: 'scripts/remeasure.ts' };
    expect(remeasureProblems({ ...row, field: 'regional' }, 'r')).toEqual([]);
    expect(remeasureProblems({ ...row, field: 'meta' }, 'r')).toEqual(['r.field must be "regional" or "named" when present']);
  });
});

describe('npm run gate --field', () => {
  it('plays the regional field less the deck and its reference, and records field "regional" in its settings', async () => {
    const jobs: MatchJob[] = [];
    const out: string[] = [];
    const io: GateIO = {
      out: (l) => out.push(l),
      err: () => {},
      play: async (js) => {
        jobs.push(...js);
        return js.map((j, i) => ({ winner: (i + j.seed) % 2 === 0 ? (0 as const) : (1 as const) }));
      },
      library: () => LIB,
      now: () => new Date('2026-12-07T12:00:00Z'),
    };
    const c = chooseField({ kind: 'regional' }, LIB) as { field: { file: string; deck: DeckList }[] };
    const ref = c.field[0]!;
    const code = await gateCommand(['s2-08-explorer-ggy', '--ref', ref.file, '--field', 'regional', '--bot', 'easy', '--confirm-bot', 'none', '--rounds', '1', '--stages', '1', '--json'], io);
    expect(code).toBe(0);
    const opps = new Set(jobs.map((j) => j.b.name));
    expect([...opps].sort()).toEqual(c.field.slice(1).map((x) => x.deck.name).sort());
    expect(JSON.parse(out.at(-1)!).settings.field).toBe('regional');
  });
});

describe('the forge and the season refuse --field-top with another field, before anything is played', () => {
  const run = (script: string, args: string[]) => spawnSync(process.execPath, ['--import', 'tsx', script, ...args], { encoding: 'utf8' });
  it('the forge', () => {
    const r = run('scripts/forge.ts', ['s2-08-explorer-ggy', '--field', 'regional', '--field-top', '2', '--bot', 'easy']);
    expect(r.status).toBe(2);
    expect(r.stderr).toMatch(/--field-top adds the library's top lists to the meta field; it does not go with --field regional/);
    const u = run('scripts/forge.ts', ['s2-08-explorer-ggy', '--field', 'nope.txt', '--bot', 'easy']);
    expect(u.status).toBe(2);
    expect(u.stderr).toMatch(/--field: nope\.txt is not a library deck file/);
  });
  it('the season', () => {
    const r = run('scripts/season.ts', ['--gate-only', '--field', 'regional', '--field-top', '3', '--out', path.join(os.tmpdir(), 'nct-never-written')]);
    expect(r.status).toBe(2);
    expect(r.stderr).toMatch(/--field-top adds the library's top lists to the meta field; it does not go with --field regional/);
  });
  it('the optimizer with --vs', () => {
    const r = run('scripts/optimize.ts', ['s2-08-explorer-ggy', '--vs', 'meta-rrg-dexter-midrange', '--field', 'regional']);
    expect(r.status).toBe(2);
    expect(r.stderr).toMatch(/--vs names the one opponent; it does not go with --field/);
  });
});

describe('the forge with --field naming lists', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'nct-forge-named-'));
  afterAll(() => fs.rmSync(tmp, { recursive: true, force: true }));
  it('plays those lists, names the field mode in its manifest, and keys its ledger entries on them (a new field: new entries)', { timeout: 180_000 }, () => {
    const files = ['meta-rrg-dexter-midrange.txt', 'ladder-bbg-jackie-alt-hanako.txt'];
    const out = path.join(tmp, 'named');
    const r = spawnSync(process.execPath, ['--import', 'tsx', 'scripts/forge.ts', 's2-08-explorer-ggy', '--gens', '1', '--games', '8', '--cands', '1', '--bot', 'easy', '--adopt', 'any-gain', '--seed', '2', '--threads', '2', '--field', files.join(','), '--ledger', '--out', out], { encoding: 'utf8' });
    expect(r.status, r.stderr).toBe(0);
    const json = JSON.parse(fs.readFileSync(path.join(out, 'forge', 's2-08-explorer-ggy.json'), 'utf8'));
    const decks = files.map((f) => LIB.find((x) => x.file === f)!);
    expect(json.field).toBe(`${decks.map((x) => x.deck.name).join(', ')} · bot easy · 8 games per test`);
    expect(json.manifest.field.mode).toBe('named');
    const fields = new Set(
      fs
        .readdirSync(path.join(out, 'ledger'))
        .flatMap((f) => fs.readFileSync(path.join(out, 'ledger', f), 'utf8').split('\n').filter(Boolean))
        .map((l) => parseBatchLine(l).batch!.entry.field),
    );
    expect([...fields]).toEqual([fieldFingerprint(decks.map((x) => listFingerprint(x.deck)))]);
  });
});
