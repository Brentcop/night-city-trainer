// Opening sealed packs (docs/SEALED.md; ROADMAP3 MOD-4): seeded card pools for the Pre-Release kit, 6-Pack, Chroming Up and
// Chooms sealed, by the one table of contents in src/content/sealed/packContents.ts. Pure (Node and browser alike); no
// engine rule and no bot. Pools are plain data.
//
// Seeds. Every pack has a stream of its own (src/engine/rng.ts), started by packSeed: a hash of the event's seed, the
// format, the entrant's own key and the pack's key. So the same seed opens the same cards, and a pack depends on nothing
// else: not on the other packs, the number of entrants or their order (an entrant's key is its name in the event, or the
// team's). Pack seeds are 2^31 and more, where no fixed block of game seeds is (docs/RANDOMNESS.md section 3: the rating
// series, the highest, stops at 2^31), so no such game starts from a pack's seed.
import { CARDS } from '../engine/cards';
import { nextRandom, randInt } from '../engine/rng';
import type { CardDef } from '../engine/types';
import { factsOf, PACK_CONTENTS, SEALED_FORMATS, SOURCES, type BoosterRarity, type PackContents, type RarePlus, type SealedFormat } from '../content/sealed/packContents';
import { hash64 } from './stateHash';

export type { SealedFormat };

/** A random stream's state (src/engine/rng.ts). */
export interface RngState {
  rng: number;
}

/** What a card came as: a booster slot's rarity (an Iconic is another art of a card of the set), a kit Legend or the promo. */
export type Printing = BoosterRarity | 'Iconic' | 'Kit Legend' | 'Promo';

/** One card out of a pack. */
export interface Pull {
  id: string;
  as: Printing;
}

export interface OpenedPack {
  /** 1 and up, in the order they are opened; Chroming Up's later packs number on */
  n: number;
  kind: 'booster' | 'kit-legends' | 'promo';
  /** Chroming Up: opened after this round */
  afterRound?: number;
  cards: Pull[];
}

/** A card of a pool: how many copies, and the pack each came from (a pack with two copies is listed twice). */
export interface PoolCard {
  id: string;
  n: number;
  packs: number[];
}

/** What one player (or one Chooms team) opened. */
export interface SealedPool {
  format: SealedFormat;
  /** PACK_CONTENTS.version it was opened by */
  contents: number;
  /** the event's seed and the entrant's (or team's) key */
  seed: number;
  entrant: string;
  packs: OpenedPack[];
  /** every card opened, by card id */
  cards: PoolCard[];
}

/** Chroming Up: the pool before round 1, and the packs opened later, one opening per round. */
export interface ChromingUpOpening {
  base: SealedPool;
  later: { afterRound: number; packs: OpenedPack[] }[];
}

// ---------------------------------------------------------------- seeds

/** Murmur3's finalizer: neighbouring hashes give unrelated seeds. */
function mix32(x: number): number {
  let h = x;
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return (h ^ (h >>> 16)) >>> 0;
}

/** The seed of one pack's stream, 2^31 to 2^32 - 1 (see the header). */
export function packSeed(format: SealedFormat, seed: number, entrant: string, pack: string): number {
  if (!Number.isSafeInteger(seed)) throw new RangeError(`a pool's seed must be a whole number, got ${seed}`);
  // JSON keeps the parts apart whatever an entrant is called
  const h = hash64(JSON.stringify(['sealed', format, seed, entrant, pack]));
  return (mix32(parseInt(h.slice(0, 8), 16) ^ mix32(parseInt(h.slice(8), 16))) | 0x80000000) >>> 0;
}

const stream = (format: SealedFormat, seed: number, entrant: string, pack: string): RngState => ({ rng: packSeed(format, seed, entrant, pack) });

// ---------------------------------------------------------------- boosters

const BOOSTER_RARITIES: readonly BoosterRarity[] = ['Common', 'Uncommon', 'Rare', 'Epic', 'Secret'];
const isBoosterRarity = (r: string): r is BoosterRarity => (BOOSTER_RARITIES as readonly string[]).includes(r);
const byId = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);

/** The set's cards by rarity, each list in id order (so the order of cards.json moves no pool). */
export type Sheets = Record<BoosterRarity, string[]>;

export function sheetsOf(contents: PackContents = PACK_CONTENTS, cards: readonly CardDef[] = CARDS): Sheets {
  const out: Sheets = { Common: [], Uncommon: [], Rare: [], Epic: [], Secret: [] };
  for (const c of cards) if (c.set === contents.set.value && isBoosterRarity(c.rarity)) out[c.rarity].push(c.id);
  for (const r of BOOSTER_RARITIES) out[r].sort(byId);
  return out;
}

const sheetCache = new WeakMap<PackContents, Sheets>();
function sheetsFor(contents: PackContents): Sheets {
  let s = sheetCache.get(contents);
  if (!s) sheetCache.set(contents, (s = sheetsOf(contents)));
  return s;
}

/** What one Rare+ slot shows, as chances that sum to 1: the odds with which a pack's slots reproduce the published rates. */
export function rarePlusOdds(contents: PackContents = PACK_CONTENTS): Record<RarePlus | 'Rare', number> {
  const slots = contents.booster.slots.value.rarePlus;
  const perSlot = (r: RarePlus) => 1 - (1 - 1 / contents.booster.onePackIn.value[r]) ** (1 / slots);
  const odds = { Epic: perSlot('Epic'), Secret: perSlot('Secret'), Iconic: perSlot('Iconic') };
  return { Rare: 1 - odds.Epic - odds.Secret - odds.Iconic, ...odds };
}

/** Draws cards of one pack: the cards of a rarity that are still to come, each equally likely. */
function drawer(rng: RngState, contents: PackContents): (as: BoosterRarity | 'Iconic') => Pull {
  const sheets = sheetsFor(contents);
  const left = new Map<BoosterRarity | 'Iconic', string[]>();
  return (as) => {
    let sheet = left.get(as);
    if (!sheet) left.set(as, (sheet = [...(as === 'Iconic' ? contents.iconic.value : sheets[as])]));
    const k = randInt(rng, sheet.length);
    const id = sheet[k];
    if (id === undefined) throw new Error(`no ${as} card left for a pack (see contentsProblems)`);
    if (!contents.booster.repeats.value) sheet.splice(k, 1);
    return { id, as };
  };
}

/** One booster pack, off the stream: the Commons, the Uncommons, then the Rare+ slots. */
export function openBooster(rng: RngState, contents: PackContents = PACK_CONTENTS): Pull[] {
  const { Common, Uncommon, rarePlus } = contents.booster.slots.value;
  const odds = rarePlusOdds(contents);
  const draw = drawer(rng, contents);
  const out: Pull[] = [];
  for (let i = 0; i < Common; i++) out.push(draw('Common'));
  for (let i = 0; i < Uncommon; i++) out.push(draw('Uncommon'));
  for (let i = 0; i < rarePlus; i++) {
    const u = nextRandom(rng);
    out.push(draw(u < odds.Iconic ? 'Iconic' : u < odds.Iconic + odds.Secret ? 'Secret' : u < odds.Iconic + odds.Secret + odds.Epic ? 'Epic' : 'Rare'));
  }
  return out;
}

function boosters(format: SealedFormat, seed: number, entrant: string, from: number, count: number, contents: PackContents): OpenedPack[] {
  return Array.from({ length: count }, (_, i) => {
    const n = from + i;
    return { n, kind: 'booster', cards: openBooster(stream(format, seed, entrant, `booster:${n}`), contents) };
  });
}

// ---------------------------------------------------------------- pools

/** The cards of some packs, by id. */
export function cardsOf(packs: readonly OpenedPack[]): PoolCard[] {
  const m = new Map<string, number[]>();
  for (const p of packs)
    for (const c of p.cards) {
      const at = m.get(c.id);
      if (at) at.push(p.n);
      else m.set(c.id, [p.n]);
    }
  return [...m].sort(([a], [b]) => byId(a, b)).map(([id, packs]) => ({ id, n: packs.length, packs }));
}

const poolOf = (format: SealedFormat, seed: number, entrant: string, packs: OpenedPack[], contents: PackContents): SealedPool => ({ format, contents: contents.version, seed, entrant, packs, cards: cardsOf(packs) });

const basePool = (format: SealedFormat, seed: number, entrant: string, contents: PackContents) => poolOf(format, seed, entrant, boosters(format, seed, entrant, 1, contents.boosters[format].value, contents), contents);

/** A Pre-Release kit (D.2.1): its boosters, then the pack of kit Legends and the promo, which number on. */
export function openKit(seed: number, entrant = '', contents: PackContents = PACK_CONTENTS): SealedPool {
  const f: SealedFormat = 'prerelease';
  const packs = boosters(f, seed, entrant, 1, contents.boosters[f].value, contents);
  const rng = stream(f, seed, entrant, 'kit-legends');
  const left = [...contents.kit.legendPool.value];
  const legends: Pull[] = [];
  for (let i = 0; i < contents.kit.legends.value; i++) {
    const [id] = left.splice(randInt(rng, left.length), 1);
    if (id === undefined) throw new Error('the kit has fewer Legends to draw from than it holds (see contentsProblems)');
    legends.push({ id, as: 'Kit Legend' });
  }
  packs.push({ n: packs.length + 1, kind: 'kit-legends', cards: legends });
  packs.push({ n: packs.length + 1, kind: 'promo', cards: [{ id: contents.kit.promo.value, as: 'Promo' }] });
  return poolOf(f, seed, entrant, packs, contents);
}

/** 6-Pack (D.2.2). */
export const openSixPack = (seed: number, entrant = '', contents: PackContents = PACK_CONTENTS): SealedPool => basePool('six-pack', seed, entrant, contents);

/** Chroming Up (D.2.3): the packs opened before round 1, and the later ones as openings of their own. */
export function openChromingUp(seed: number, entrant = '', contents: PackContents = PACK_CONTENTS): ChromingUpOpening {
  const f: SealedFormat = 'chroming-up';
  const base = basePool(f, seed, entrant, contents);
  let n = base.packs.length + 1;
  const later = contents.later.value.map(({ afterRound, boosters: count }) => {
    const packs = boosters(f, seed, entrant, n, count, contents).map((p) => ({ ...p, afterRound }));
    n += count;
    return { afterRound, packs };
  });
  return { base, later };
}

/** The Chroming Up pool a player has once `round` rounds are over (0 = before round 1). */
export function chromingUpPool(o: ChromingUpOpening, round: number): SealedPool {
  const packs = [...o.base.packs, ...o.later.filter((l) => l.afterRound <= round).flatMap((l) => l.packs)];
  return { ...o.base, packs, cards: cardsOf(packs) };
}

/** Chooms sealed (D.2.4): the one pool a team of three builds from; `team` is the team's key. */
export const openTeamPool = (seed: number, team = '', contents: PackContents = PACK_CONTENTS): SealedPool => basePool('chooms-sealed', seed, team, contents);

/** The card ids of a pool, one per copy: the pool `validateDeck(deck, format, pool)` takes. */
export const poolIds = (pool: Pick<SealedPool, 'cards'>): string[] => pool.cards.flatMap((c) => Array<string>(c.n).fill(c.id));

/** A pool's identity: what came out of which pack (the seed is not in it). */
export const poolFingerprint = (pool: Pick<SealedPool, 'packs'>): string => hash64(pool.packs.map((p) => `${p.n}:${p.kind}:${p.cards.map((c) => `${c.id}/${c.as}`).join(',')}`).join('|'));

// ---------------------------------------------------------------- checks

const isDay = (s: unknown) => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s));
const isCount = (n: unknown) => Number.isInteger(n) && (n as number) > 0;

/** What is wrong with a table of contents, against the card data (check:data); empty when nothing is. */
export function contentsProblems(contents: PackContents = PACK_CONTENTS, cards: readonly CardDef[] = CARDS): string[] {
  const out: string[] = [];
  const card = new Map(cards.map((c) => [c.id, c]));
  const sheets = sheetsOf(contents, cards);
  if (!isCount(contents.version)) out.push('version must be a whole number above 0');

  // every fact names its source, or says that it is assumed and why
  for (const [key, s] of Object.entries(SOURCES)) {
    if (!/^https:\/\//.test(s.url)) out.push(`source ${key}: no https link`);
    if (!isDay(s.read) || ('published' in s && !isDay(s.published))) out.push(`source ${key}: its days must be YYYY-MM-DD`);
  }
  for (const { path, fact } of factsOf(contents)) {
    if ('assumption' in fact) {
      if (!fact.why.trim()) out.push(`${path}: an assumption without its reason`);
      if ('source' in fact) out.push(`${path}: both a source and an assumption`);
    } else for (const s of [fact.source, ...(fact.also ?? [])]) if (!Object.hasOwn(SOURCES, s)) out.push(`${path}: unknown source ${JSON.stringify(s)}`);
  }

  // the set: the published counts, and no card of a rarity a booster does not hold
  for (const r of BOOSTER_RARITIES) if (sheets[r].length !== contents.setCounts.value[r]) out.push(`cards.json has ${sheets[r].length} ${r} cards of ${contents.set.value}, the table says ${contents.setCounts.value[r]}`);
  for (const c of cards) if (c.set === contents.set.value && !isBoosterRarity(c.rarity)) out.push(`${c.id}: its rarity ${JSON.stringify(c.rarity)} is in no booster`);

  // a pack: its slots, enough cards for them, and chances that sum to 1
  const { Common, Uncommon, rarePlus } = contents.booster.slots.value;
  if (![Common, Uncommon, rarePlus].every(isCount)) out.push('booster.slots: every slot count must be a whole number above 0');
  if (Common + Uncommon + rarePlus !== contents.booster.cards.value) out.push(`booster: ${Common + Uncommon + rarePlus} slots for ${contents.booster.cards.value} cards`);
  const enough: [string, number, number][] = [
    ['Common', sheets.Common.length, Common],
    ['Uncommon', sheets.Uncommon.length, Uncommon],
    ...(['Rare', 'Epic', 'Secret'] as const).map((r): [string, number, number] => [r, sheets[r].length, rarePlus]),
    ['Iconic', contents.iconic.value.length, rarePlus],
  ];
  for (const [r, have, need] of enough) if (have < need) out.push(`booster: ${have} ${r} card(s) for ${need} slot(s)`);
  const odds = rarePlusOdds(contents);
  const sum = odds.Rare + odds.Epic + odds.Secret + odds.Iconic;
  if (Object.values(odds).some((p) => !(p > 0 && p < 1)) || Math.abs(sum - 1) > 1e-12) out.push(`booster.onePackIn gives no chances for a Rare+ slot (${Object.entries(odds).map(([k, p]) => `${k} ${p.toFixed(3)}`).join(', ')})`);

  // the card lists
  const list = (what: string, ids: readonly string[], ok: (c: CardDef) => boolean, must: string) => {
    if (new Set(ids).size !== ids.length) out.push(`${what}: a card is listed twice`);
    for (const id of ids) {
      const c = card.get(id);
      if (!c) out.push(`${what}: unknown card id ${JSON.stringify(id)}`);
      else if (!ok(c)) out.push(`${what}: ${id} ${must}`);
    }
  };
  const inSet = (c: CardDef) => c.set === contents.set.value;
  list('iconic', contents.iconic.value, (c) => inSet(c) && ['Rare', 'Epic', 'Secret'].includes(c.rarity), 'must be a Rare, Epic or Secret card of the set');
  list('kit.legendPool', contents.kit.legendPool.value, (c) => c.type === 'Legend' && inSet(c), 'must be a Legend of the set');
  list('kit.promo', [contents.kit.promo.value], (c) => c.type !== 'Legend', 'must not be a Legend');
  const names = contents.kit.legendPool.value.map((id) => card.get(id)?.name);
  if (new Set(names).size !== names.length) out.push('kit.legendPool: two of its Legends share a name');
  if (!isCount(contents.kit.legends.value) || contents.kit.legends.value > contents.kit.legendPool.value.length) out.push(`kit: ${contents.kit.legends.value} Legends out of ${contents.kit.legendPool.value.length}`);

  // the formats
  for (const f of SEALED_FORMATS) if (!isCount(contents.boosters[f]?.value)) out.push(`boosters.${f} must be a whole number above 0`);
  const rounds = contents.later.value.map((l) => l.afterRound);
  if (!contents.later.value.every((l) => isCount(l.afterRound) && isCount(l.boosters)) || rounds.some((r, i) => i > 0 && r <= (rounds[i - 1] ?? 0))) out.push('later: rounds must rise, each with its boosters');
  return out;
}
