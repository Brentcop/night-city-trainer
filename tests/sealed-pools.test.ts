// MOD-4 (docs/ROADMAP3.md wave 5): the pack contents table and the seeded sealed pools (src/lib/sealedPools.ts).
import { spawnSync } from 'node:child_process';
import { describe, expect, it } from 'vitest';
import { factsOf, PACK_CONTENTS, SEALED_FORMATS, SOURCES, type PackContents } from '../src/content/sealed/packContents';
import { CARD_BY_ID, CARDS } from '../src/engine/cards';
import { validateDeck } from '../src/engine/deck';
import {
  cardsOf,
  chromingUpPool,
  contentsProblems,
  openBooster,
  openChromingUp,
  openKit,
  openSixPack,
  openTeamPool,
  packSeed,
  poolFingerprint,
  poolIds,
  rarePlusOdds,
  sheetsOf,
  type SealedPool,
} from '../src/lib/sealedPools';

/** Seed 2026, entrant Alice: the kit, 6-Pack, Chroming Up before round 1 and after round 2, Chooms sealed. */
const PINS: (string | number)[] = [1, 'e401792b960312f6', 'd3c316cc48d4e87c', '1acf26c4ef23be1f', '9a32f9f22fe748a6', 'b9f6048a02fea483'];

const total = (p: SealedPool) => p.cards.reduce((a, c) => a + c.n, 0);
const STARTERS = new Set(CARDS.filter((c) => c.set !== PACK_CONTENTS.set.value).map((c) => c.id));

describe('the table of contents', () => {
  it('agrees with the cards, and every fact names a source or is labelled an assumption', () => {
    expect(contentsProblems()).toEqual([]);
    const facts = factsOf();
    for (const { path, fact } of facts) expect('assumption' in fact ? fact.why.length > 0 : Object.hasOwn(SOURCES, fact.source), path).toBe(true);
    expect(facts.map((f) => f.path)).toEqual(expect.arrayContaining(['set', 'setCounts', 'booster.onePackIn', 'iconic', 'boosters.chooms-sealed', 'later', 'kit.promo']));
    expect(facts.filter((f) => 'assumption' in f.fact).map((f) => f.path)).toEqual([
      'booster.rarePlusDraw',
      'booster.cardDraw',
      'booster.repeats',
      'booster.legends',
      'booster.packs',
      'iconicDraw',
      'kit.legendDraw',
    ]);
  });
  it('cards.json has the published 60 / 32 / 32 / 12 / 4, its Legends among Rare and above, and ten starter-only cards', () => {
    const s = sheetsOf();
    expect(Object.values(s).map((x) => x.length)).toEqual([60, 32, 32, 12, 4]);
    expect(Object.values(s).map((x) => x.filter((id) => CARD_BY_ID[id]!.type === 'Legend').length)).toEqual([0, 0, 15, 3, 2]);
    expect(STARTERS.size).toBe(10);
    const iconic = PACK_CONTENTS.iconic.value.map((id) => CARD_BY_ID[id]!);
    expect(iconic).toHaveLength(31);
    expect(['Rare', 'Epic', 'Secret'].map((r) => iconic.filter((c) => c.rarity === r).length)).toEqual([18, 9, 4]);
    expect(['Legend', 'Unit', 'Gear', 'Program'].map((t) => iconic.filter((c) => c.type === t).length)).toEqual([20, 8, 2, 1]);
  });
  it('a wrong edit is found', () => {
    const found = (edit: (c: any) => void) => {
      const c = structuredClone(PACK_CONTENTS) as PackContents;
      edit(c);
      return contentsProblems(c).join('\n');
    };
    expect(found(() => {})).toBe('');
    expect(found((c) => (c.setCounts.value.Common = 61))).toMatch(/60 Common cards .* the table says 61/);
    expect(found((c) => (c.booster.slots.value.rarePlus = 3))).toMatch(/13 slots for 12 cards/);
    expect(found((c) => (c.booster.onePackIn.value.Epic = 1))).toMatch(/no chances for a Rare\+ slot/);
    expect(found((c) => (c.iconic.value[0] = 'nobody'))).toMatch(/unknown card id "nobody"/);
    expect(found((c) => (c.iconic.value[0] = 'gorilla_arms'))).toMatch(/must be a Rare, Epic or Secret/);
    expect(found((c) => (c.kit.legendPool.value[0] = 'gorilla_arms'))).toMatch(/must be a Legend of the set/);
    expect(found((c) => (c.kit.legendPool.value[0] = 'v_corporate_exile'))).toMatch(/must be a Legend of the set/);
    expect(found((c) => (c.kit.legends.value = 11))).toMatch(/11 Legends out of 10/);
    expect(found((c) => (c.kit.promo.source = 'hearsay'))).toMatch(/unknown source "hearsay"/);
    expect(found((c) => (c.booster.repeats.why = ' '))).toMatch(/without its reason/);
    expect(found((c) => (c.later.value[1].afterRound = 1))).toMatch(/rounds must rise/);
    // a card whose rarity changed
    const cards = CARDS.map((c) => (c.id === 'gorilla_arms' ? { ...c, rarity: 'Nova' } : c));
    expect(contentsProblems(PACK_CONTENTS, cards).join('\n')).toMatch(/59 Common .*\ngorilla_arms: its rarity "Nova" is in no booster/);
  });
});

describe('a booster pack', () => {
  it('holds 7 Commons, 3 Uncommons and 2 Rare+ cards, none twice as an ordinary card, all of the set', () => {
    for (let s = 0; s < 2000; s++) {
      const pack = openBooster({ rng: packSeed('six-pack', s, '', 'booster:1') });
      expect(pack.map((c) => (c.as === 'Common' || c.as === 'Uncommon' ? c.as : 'Rare+'))).toEqual([...Array(7).fill('Common'), ...Array(3).fill('Uncommon'), 'Rare+', 'Rare+']);
      const plain = pack.filter((c) => c.as !== 'Iconic');
      expect(new Set(plain.map((c) => c.id)).size).toBe(plain.length);
      for (const c of pack) {
        expect(STARTERS.has(c.id)).toBe(false);
        if (c.as === 'Iconic') expect(PACK_CONTENTS.iconic.value).toContain(c.id);
        else expect(CARD_BY_ID[c.id]!.rarity).toBe(c.as);
      }
    }
  });
  it('gives the published rates over 100,000 packs', () => {
    const N = 100_000;
    const packs = { Epic: 0, Secret: 0, Iconic: 0 };
    const seen = new Map<string, number>();
    let legends = 0;
    for (let s = 0; s < N; s++) {
      const pack = openBooster({ rng: packSeed('six-pack', s, 'rates', 'booster:1') });
      const as = new Set<string>();
      for (const c of pack) {
        as.add(c.as);
        seen.set(`${c.as}/${c.id}`, (seen.get(`${c.as}/${c.id}`) ?? 0) + 1);
        if (CARD_BY_ID[c.id]!.type === 'Legend') legends++;
      }
      for (const r of ['Epic', 'Secret', 'Iconic'] as const) if (as.has(r)) packs[r]++;
    }
    const near = (got: number, p: number) => expect(Math.abs(got / N - p)).toBeLessThan(4 * Math.sqrt((p * (1 - p)) / N));
    near(packs.Epic, 1 / 4);
    near(packs.Secret, 1 / 24);
    near(packs.Iconic, 1 / 18);
    // every card of a rarity about equally often
    const even = (as: string, ids: readonly string[]) => {
      const n = ids.map((id) => seen.get(`${as}/${id}`) ?? 0);
      const mean = n.reduce((a, b) => a + b, 0) / n.length;
      const df = ids.length - 1;
      expect(n.reduce((a, b) => a + (b - mean) ** 2 / mean, 0), as).toBeLessThan(df + 4.5 * Math.sqrt(2 * df) + 4);
    };
    for (const [as, ids] of Object.entries(sheetsOf())) even(as, ids);
    even('Iconic', PACK_CONTENTS.iconic.value);
    // Legends come by rarity: 15 of 32 Rares, 3 of 12 Epics, 2 of 4 Secrets, 20 of 31 Iconics
    const o = rarePlusOdds();
    expect(o.Rare + o.Epic + o.Secret + o.Iconic).toBeCloseTo(1, 12);
    expect(Math.abs(legends / N - 2 * (o.Rare * (15 / 32) + o.Epic / 4 + o.Secret / 2 + o.Iconic * (20 / 31)))).toBeLessThan(0.01);
  });
});

describe('pools', () => {
  it('the same seed and entrant open the same cards (pinned; taken again only when the contents version is raised)', () => {
    const up = openChromingUp(2026, 'Alice');
    const pools = [openKit(2026, 'Alice'), openSixPack(2026, 'Alice'), up.base, chromingUpPool(up, 2), openTeamPool(2026, 'Alice')];
    expect([PACK_CONTENTS.version, ...pools.map(poolFingerprint)]).toEqual(PINS);
    expect(pools.map((p) => p.contents)).toEqual(Array(5).fill(PACK_CONTENTS.version));
    expect(openKit(2026, 'Alice')).toEqual(pools[0]);
    expect(openChromingUp(2026, 'Alice')).toEqual(up);
    // plain data
    expect(JSON.parse(JSON.stringify(up))).toEqual(up);
  });
  it('another seed, entrant or format opens other cards', () => {
    const all = [...Array.from({ length: 200 }, (_, s) => openSixPack(s)), ...Array.from({ length: 200 }, (_, e) => openSixPack(1, `P${e}`)), openChromingUp(1).base, openTeamPool(1), openKit(1)];
    expect(new Set(all.map(poolFingerprint)).size).toBe(all.length);
    const firsts = [openSixPack(1), openChromingUp(1).base, openTeamPool(1), openKit(1)].map((p) => JSON.stringify(p.packs[0]!.cards));
    expect(new Set(firsts).size).toBe(4);
  });
  it('an entrant’s pool depends on its own key alone, whatever the field and its order', () => {
    const open = (names: string[]) => Object.fromEntries(names.map((n) => [n, poolFingerprint(openKit(7, n))]));
    const a = open(['Ann', 'Bo', 'Cy', 'Cy #2']);
    const b = open(['Cy #2', 'Dee', 'Ann', 'Cy', 'Bo']);
    for (const n of Object.keys(a)) expect(b[n]).toBe(a[n]);
    expect(new Set(Object.values(b)).size).toBe(5);
    // parts of a key never run together
    expect(packSeed('six-pack', 1, '1', 'booster:1')).not.toBe(packSeed('six-pack', 11, '', 'booster:1'));
    expect(() => openSixPack(Number.NaN)).toThrow(/whole number/);
  });
  it('pack seeds differ, are spread out, and lie above every fixed block of game seeds', () => {
    const seeds: number[] = [];
    for (let s = 1; s <= 10; s++) for (let e = 0; e < 64; e++) for (let k = 1; k <= 8; k++) seeds.push(packSeed('chroming-up', s, `P${e}`, `booster:${k}`));
    expect(new Set(seeds).size).toBe(seeds.length);
    expect(seeds.every((x) => Number.isInteger(x) && x >= 2 ** 31 && x < 2 ** 32)).toBe(true);
    const bins = Array<number>(16).fill(0);
    for (const x of seeds) bins[Math.floor((x - 2 ** 31) / 2 ** 27)]!++;
    const mean = seeds.length / 16;
    expect(bins.reduce((a, n) => a + (n - mean) ** 2 / mean, 0)).toBeLessThan(40);
  });
  it('the cards listed are the packs’ cards, with the pack of each copy', () => {
    const team = openTeamPool(3, 'T');
    expect(team.packs.map((p) => p.n)).toEqual(Array.from({ length: 18 }, (_, i) => i + 1));
    expect(total(team)).toBe(216);
    for (const c of team.cards) {
      expect(c.packs).toHaveLength(c.n);
      for (const p of team.packs) expect(c.packs.filter((n) => n === p.n)).toHaveLength(p.cards.filter((x) => x.id === c.id).length);
    }
    expect(poolIds(team)).toHaveLength(216);
    expect(team.cards.map((c) => c.id)).toEqual(team.cards.map((c) => c.id).sort());
    expect(team.cards).toEqual(cardsOf(team.packs));
  });
  it('a kit: six boosters, three different Legends of the ten, and the Gorilla Arms promo', () => {
    const ten = new Set(PACK_CONTENTS.kit.legendPool.value);
    expect(ten.size).toBe(10);
    const seen = new Set<string>();
    let decks = 0;
    for (let s = 0; s < 300; s++) {
      const kit = openKit(s, 'k');
      expect(kit.packs.map((p) => p.kind)).toEqual([...Array(6).fill('booster'), 'kit-legends', 'promo']);
      expect(total(kit)).toBe(76);
      const legends = kit.packs[6]!.cards.map((c) => c.id);
      expect(new Set(legends.map((id) => CARD_BY_ID[id]!.name)).size).toBe(3);
      for (const id of legends) {
        expect(ten.has(id)).toBe(true);
        seen.add(id);
      }
      expect(kit.packs[7]!.cards).toEqual([{ id: 'gorilla_arms', as: 'Promo' }]);
      expect(kit.cards.some((c) => STARTERS.has(c.id))).toBe(false);
      // a kit alone fields three Legends, and its ids are the pool validateDeck takes
      const main = poolIds(kit).filter((id) => CARD_BY_ID[id]!.type !== 'Legend' && CARD_BY_ID[id]!.color !== 'Red');
      if (main.length < 30) continue;
      decks++;
      expect(validateDeck({ name: 'x', legends, main: main.slice(0, 30), sideboard: main.slice(30) }, 'prerelease', poolIds(kit))).toEqual([]);
    }
    expect(seen.size).toBe(10);
    expect(decks).toBeGreaterThan(250);
  });
  it('Chroming Up: six packs, then one after round 1 and one after round 2, each an opening of its own', () => {
    const up = openChromingUp(4, 'c');
    expect(up.base.packs.map((p) => p.n)).toEqual([1, 2, 3, 4, 5, 6]);
    expect(up.later.map((l) => [l.afterRound, l.packs.map((p) => [p.n, p.afterRound, p.cards.length])])).toEqual([
      [1, [[7, 1, 12]]],
      [2, [[8, 2, 12]]],
    ]);
    expect([0, 1, 2, 3].map((r) => total(chromingUpPool(up, r)))).toEqual([72, 84, 96, 96]);
    expect(chromingUpPool(up, 0)).toEqual(up.base);
  });
  it('pack counts of the formats', () => {
    expect(SEALED_FORMATS.map((f) => PACK_CONTENTS.boosters[f].value)).toEqual([6, 6, 6, 18]);
    expect(total(openSixPack(1))).toBe(72);
  });
});

describe('scripts/sealed-pool.ts', () => {
  const run = (...args: string[]) => spawnSync(process.execPath, ['--import', 'tsx', 'scripts/sealed-pool.ts', ...args], { encoding: 'utf8' });
  it('prints a pool', () => {
    const json = run('--format', 'chroming-up', '--seed', '2026', '--entrant', 'Alice', '--json');
    expect(json.status).toBe(0);
    expect(JSON.parse(json.stdout)).toEqual(openChromingUp(2026, 'Alice'));
    const text = run('--format', 'prerelease', '--seed', '2026', '--entrant', 'Alice');
    expect(text.status).toBe(0);
    expect(text.stdout).toContain(poolFingerprint(openKit(2026, 'Alice')));
    expect(text.stdout).toMatch(/Gorilla Arms +Common +.*promo/);
  });
  it('exits 2 on a bad or missing flag', () => {
    for (const bad of [['--seed', '1'], ['--format', 'six-pack'], ['--format', 'chooms', '--seed', '1'], ['--format', 'six-pack', '--seed', 'x']]) expect(run(...bad).status, bad.join(' ')).toBe(2);
  });
});
