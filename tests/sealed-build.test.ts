// MOD-5 (docs/ROADMAP3.md wave 5): the sealed deck builder (src/lib/sealedBuild.ts) and the decks it is measured against.
import { spawnSync } from 'node:child_process';
import { describe, expect, it } from 'vitest';
import { makeTierBot } from '../src/ai/tiers';
import { BUILD_WEIGHTS } from '../src/content/sealed/buildWeights';
import { PACK_CONTENTS, type SealedFormat } from '../src/content/sealed/packContents';
import { CARD_BY_ID, CARDS } from '../src/engine/cards';
import { deckFingerprint, validateDeck } from '../src/engine/deck';
import { Game } from '../src/engine/engine';
import type { DeckList, PlayerId } from '../src/engine/types';
import { buildChromingUp, buildPool, buildSealed, deckChange, MAIN_SIZE, sealedValue, splitTeam, type SealedBuild } from '../src/lib/sealedBuild';
import { chromingUpPool, openChromingUp, openKit, openSixPack, openTeamPool, poolIds, type SealedPool } from '../src/lib/sealedPools';
import { ARMS, blankEddiesOf } from '../scripts/sealed-baselines';

/** Seed 2026, entrant Alice: the kit, 6-Pack, Chroming Up before round 1 and after round 2, the three Chooms decks. */
const PINS: string[] = ['6cae3171479289e5', '00e6c8fb0b19e837', '51f79bec0972aa26', '6d8dd62b2c4b96ba', 'fc1d1351f438b5dc', '27ba0aea72539528', '9569085931bea677'];

const FORMATS: SealedFormat[] = ['prerelease', 'six-pack', 'chroming-up', 'chooms-sealed'];
const open = (f: SealedFormat, seed: number): SealedPool => (f === 'prerelease' ? openKit(seed) : f === 'six-pack' ? openSixPack(seed) : f === 'chroming-up' ? chromingUpPool(openChromingUp(seed), seed % 3) : openTeamPool(seed));
const tally = (ids: readonly string[]) => ids.reduce((m, id) => m.set(id, (m.get(id) ?? 0) + 1), new Map<string, number>());
const pool = (n: Record<string, number>) => Object.entries(n).map(([id, k]) => ({ id, n: k }));
const ids = (type: string, color?: string) => CARDS.filter((c) => c.set === PACK_CONTENTS.set.value && c.type === type && (!color || c.color === color)).map((c) => c.id);

/** What the explanation says, against the deck itself. */
function checkReasons(b: SealedBuild) {
  const of = (t: string) => b.deck.main.filter((id) => CARD_BY_ID[id]!.type === t).length;
  expect([b.reasons.units, b.reasons.gear, b.reasons.programs]).toEqual([of('Unit'), of('Gear'), of('Program')]);
  expect(b.reasons.sellable).toBe(b.deck.main.filter((id) => CARD_BY_ID[id]!.sellable).length);
  expect(b.reasons.averageCost).toBeCloseTo(b.deck.main.reduce((a, id) => a + (CARD_BY_ID[id]!.cost ?? 0), 0) / b.deck.main.length, 1);
  expect(b.reasons.legends.map((l) => l.id)).toEqual(b.deck.legends);
  expect(b.reasons.score).toBeCloseTo(b.reasons.mainScore + b.reasons.legendScore, 0);
  expect(b.colors).toEqual(['Red', 'Blue', 'Green', 'Yellow'].filter((c) => b.deck.main.some((id) => CARD_BY_ID[id]!.color === c)));
  expect(b.reasons.words.length).toBeGreaterThanOrEqual(3);
  expect(b.reasons.words.join(' ')).not.toMatch(/undefined|NaN/);
}

describe('legal decks', () => {
  for (const f of FORMATS)
    it(`${f}: 300 pools, one legal 30-card deck each, from the opened cards only`, () => {
      for (let seed = 0; seed < 300; seed++) {
        const p = open(f, seed);
        const b = buildPool(p);
        expect(b.problems).toEqual([]);
        expect(validateDeck(b.deck, f, poolIds(p))).toEqual([]);
        expect(b.deck.main).toHaveLength(MAIN_SIZE);
        // every non-Legend card opened is in the deck or the sideboard, once
        const rest = poolIds(p).filter((id) => CARD_BY_ID[id]!.type !== 'Legend');
        expect([...b.deck.main, ...b.deck.sideboard].sort()).toEqual(rest.sort());
        if (f === 'prerelease') expect(b.deck.legends).toHaveLength(3);
        checkReasons(b);
        expect(b.reasons.considered).toHaveLength(4);
        const scores = b.reasons.considered.flatMap((x) => (x.score === null ? [] : [x.score]));
        expect(scores).toEqual([...scores].sort((x, y) => y - x));
        expect(b.reasons.considered[0]!.score).toBeCloseTo(b.reasons.mainScore, 1);
      }
    });
  it('the decks it is measured against are legal too', () => {
    for (const f of FORMATS)
      for (let seed = 0; seed < 25; seed++) {
        const p = open(f, seed);
        for (const [arm, { build }] of Object.entries(ARMS)) {
          const d = build(p, seed);
          const legal = validateDeck(d, f, poolIds(p));
          // a Pre-Release deck needs three Legends, which these leave out on purpose
          expect(f === 'prerelease' && /^(two|one|no)-legend/.test(arm) ? [] : legal, `${arm} ${f} ${seed}`).toEqual([]);
        }
      }
  });
});

describe('the same pool, the same deck', () => {
  it('pinned (taken again when the weights or the pack contents change)', () => {
    const up = buildChromingUp(openChromingUp(2026, 'Alice'));
    const team = splitTeam(openTeamPool(2026, 'Alice').cards);
    const builds = [buildPool(openKit(2026, 'Alice')), buildPool(openSixPack(2026, 'Alice')), up[0]!.build, up[2]!.build, ...team.decks];
    expect(builds.map((b) => deckFingerprint({ ...b.deck, sideboard: [] }))).toEqual(PINS);
  });
  it('whatever the order the cards are listed in', () => {
    for (let s = 0; s < 20; s++) {
      const p = openSixPack(s);
      const t = openTeamPool(s);
      expect(buildSealed([...p.cards].reverse(), 'six-pack')).toEqual(buildPool(p));
      if (s < 3) expect(splitTeam([...t.cards].reverse())).toEqual(splitTeam(t.cards));
    }
  });
});

describe('weights', () => {
  it('cover every card of the packs, and judge a card they do not know', () => {
    expect(Object.keys(BUILD_WEIGHTS.cards).sort()).toEqual(CARDS.filter((c) => c.set === PACK_CONTENTS.set.value).map((c) => c.id).sort());
    expect(Object.values(BUILD_WEIGHTS.cards).every((v) => Number.isFinite(v) && Math.abs(v) < 60)).toBe(true);
    expect(BUILD_WEIGHTS.missingLegend).toHaveLength(4);
    expect(BUILD_WEIGHTS.sellCurve).toBeGreaterThan(0);
    expect(BUILD_WEIGHTS.from.contents).toBe(PACK_CONTENTS.version);
    const bare = { ...BUILD_WEIGHTS, cards: {} };
    expect(sealedValue('animals_wrecker', bare)).toBeGreaterThan(sealedValue('modded_muramasa', bare));
    expect(sealedValue('floor_it', bare)).toBe(0);
    expect(sealedValue('nobody', bare)).toBe(0);
    expect(buildPool(openSixPack(1), { weights: bare }).problems).toEqual([]);
  });
});

describe('odd pools', () => {
  const bulk = (n: number, list: string[], copies = 1) => Object.fromEntries(list.slice(0, n).map((id) => [id, copies]));
  it('few Units, one heavy color, no Legends', () => {
    const b = buildSealed(pool({ ...bulk(3, ids('Unit')), ...bulk(40, ids('Program')) }), 'six-pack');
    expect(b.problems).toEqual([]);
    expect(b.deck.legends).toEqual([]);
    expect(b.reasons.units).toBeLessThanOrEqual(3);
    expect(b.reasons.words.join(' ')).toMatch(/blank Eddies/);
    const red = buildSealed(pool({ ...bulk(40, ids('Unit', 'Red'), 2), ...bulk(1, ids('Unit', 'Blue')) }), 'six-pack');
    expect(red.problems).toEqual([]);
    checkReasons(red);
  });
  it('all Legends of one name: one is played, and a Pre-Release deck says what is missing', () => {
    const vs = CARDS.filter((c) => c.type === 'Legend' && c.name === 'V').map((c) => c.id);
    expect(vs.length).toBeGreaterThan(1);
    const p = pool({ ...bulk(40, ids('Unit')), ...Object.fromEntries(vs.map((id) => [id, 2])) });
    const b = buildSealed(p, 'six-pack');
    expect(b.problems).toEqual([]);
    expect(b.deck.legends).toHaveLength(1);
    expect(b.reasons.legendsLeftOut.map((l) => l.why)).toContain('same name');
    expect(buildSealed(p, 'prerelease').problems).toEqual(['Needs exactly 3 Legends (has 1).']);
  });
  it('three Legends when three names were opened; fewer only when asked', () => {
    const legends = ids('Legend').sort((a, b) => sealedValue(b) - sealedValue(a));
    const worst = legends[legends.length - 1]!;
    const p = pool({ ...bulk(40, ids('Unit')), [worst]: 1, [legends[0]!]: 1, [legends[1]!]: 1 });
    expect(buildSealed(p, 'six-pack').deck.legends).toEqual([legends[0], legends[1], worst]);
    const dropped = buildSealed(p, 'six-pack', { dropLegends: true });
    expect(dropped.deck.legends).toEqual([legends[0], legends[1]]);
    expect(dropped.reasons.legendsLeftOut).toEqual([{ id: worst, value: sealedValue(worst), why: 'not among the best' }]);
    expect(dropped.reasons.words.join(' ')).toMatch(/a blank Eddie for each one missing/);
    expect(buildSealed(p, 'prerelease', { dropLegends: true }).deck.legends).toHaveLength(3);
    expect(buildSealed(p, 'six-pack', { maxLegends: 0 }).deck.legends).toEqual([]);
  });
  it('too few cards: says so and does not throw', () => {
    const b = buildSealed(pool(bulk(10, ids('Unit'))), 'six-pack');
    expect(b.problems.join(' ')).toMatch(/at least 30 cards/);
    expect(splitTeam(pool(bulk(40, ids('Unit')))).problems.length).toBeGreaterThan(0);
    expect(buildSealed([], 'six-pack').problems.length).toBeGreaterThan(0);
  });
});

describe('Chroming Up', () => {
  it('rebuilds from everything opened so far, and says what changed', () => {
    let changed = 0;
    for (let s = 0; s < 60; s++) {
      const up = openChromingUp(s);
      const builds = buildChromingUp(up);
      expect(builds.map((b) => b.afterRound)).toEqual([0, 1, 2]);
      expect(builds[0]!.change).toBeNull();
      builds.forEach((b, i) => {
        const p = chromingUpPool(up, b.afterRound);
        expect(b.build).toEqual(buildPool(p));
        expect(validateDeck(b.build.deck, 'chroming-up', poolIds(p))).toEqual([]);
        if (!b.change) return;
        // the change turns the deck before into the deck after
        const m = tally([...builds[i - 1]!.build.deck.legends, ...builds[i - 1]!.build.deck.main]);
        for (const x of b.change.in) m.set(x.id, (m.get(x.id) ?? 0) + x.n);
        for (const x of b.change.out) m.set(x.id, (m.get(x.id) ?? 0) - x.n);
        expect([...m].filter(([, n]) => n).sort()).toEqual([...tally([...b.build.deck.legends, ...b.build.deck.main])].sort());
        if (b.change.in.length) changed++;
        expect(b.change.words).toMatch(b.change.in.length ? /^In: .*Out: / : /No change/);
        // more cards never make the best deck worse (a later Legend may only help)
        expect(b.build.reasons.score).toBeGreaterThanOrEqual(builds[i - 1]!.build.reasons.score - 0.5);
      });
      expect(deckChange(builds[0]!.build, builds[0]!.build).words).toBe('No change.');
    }
    expect(changed).toBeGreaterThan(60);
  });
});

describe('Chooms: one pool, three decks', () => {
  it('every copy once, three legal decks, either plan', () => {
    let total = 0;
    let inTurn = 0;
    for (let s = 0; s < 25; s++) {
      const p = openTeamPool(s);
      const have = tally(poolIds(p));
      for (const plan of ['total', 'in-turn'] as const) {
        const t = splitTeam(p.cards, { plan });
        expect(t.problems).toEqual([]);
        for (const d of t.decks) {
          expect(validateDeck(d.deck, 'chooms-sealed', poolIds(p))).toEqual([]);
          expect(d.deck.main).toHaveLength(MAIN_SIZE);
          expect(d.deck.sideboard).toEqual([]);
          checkReasons(d);
        }
        for (const [id, n] of tally(t.decks.flatMap((d) => [...d.deck.legends, ...d.deck.main]))) expect(n).toBeLessThanOrEqual(have.get(id) ?? 0);
        expect(t.score).toBeCloseTo(t.decks.reduce((a, d) => a + d.reasons.score, 0), 0);
        expect(t.words).toHaveLength(3);
        if (plan === 'total') total += t.score;
        else inTurn += t.score;
      }
    }
    expect(total).toBeGreaterThan(inTurn);
  });
});

describe('games', () => {
  const play = async (decks: [DeckList, DeckList], f: SealedFormat, seed: number, bot = 'easy') => {
    const g = Game.create(decks, [makeTierBot(bot, seed), makeTierBot(bot, seed + 7777)], { seed, first: (seed % 2) as PlayerId, log: false, blankEddies: blankEddiesOf(f) });
    return (await g.run()).winner;
  };
  it('the decks of every format play to an end, and beat random ones', async () => {
    for (const f of FORMATS) for (let s = 0; s < 4; s++) expect(await play([buildPool(open(f, s)).deck, buildPool(open(f, s + 50)).deck], f, s)).not.toBeNull();
    for (let s = 0; s < 2; s++) expect(await play([splitTeam(openTeamPool(s).cards).decks[s]!.deck, splitTeam(openTeamPool(s + 9).cards).decks[2]!.deck], 'chooms-sealed', s, 'medium')).not.toBeNull();
    let won = 0;
    for (let s = 0; s < 40; s++) won += (await play([buildPool(openSixPack(s)).deck, ARMS.random!.build(openSixPack(s + 500), s)], 'six-pack', s, 'medium')) === 0 ? 1 : 0;
    expect(won).toBeGreaterThan(24);
  });
});

describe('command lines', () => {
  const run = (...args: string[]) => spawnSync(process.execPath, ['--import', 'tsx', ...args], { encoding: 'utf8' });
  it('sealed-pool --build prints the decks', () => {
    const six = run('scripts/sealed-pool.ts', '--format', 'six-pack', '--seed', '2026', '--entrant', 'Alice', '--build');
    expect(six.status).toBe(0);
    expect(six.stdout).toContain(buildPool(openSixPack(2026, 'Alice')).reasons.words[1]!);
    const up = run('scripts/sealed-pool.ts', '--format', 'chroming-up', '--seed', '2026', '--entrant', 'Alice', '--build', '--json');
    expect(JSON.parse(up.stdout).builds).toHaveLength(3);
    const team = run('scripts/sealed-pool.ts', '--format', 'chooms-sealed', '--seed', '2026', '--entrant', 'Alice', '--build');
    expect(team.stdout).toMatch(/Deck 3/);
  });
  it('the check script refuses bad flags', () => {
    expect(run('scripts/sealed-build-check.ts', '--versus', 'nobody').status).toBe(2);
    expect(run('scripts/sealed-build-check.ts', '--bot', 'best').status).toBe(2);
    expect(run('scripts/sealed-fit.ts', '--games', '5').status).toBe(2);
  });
});
