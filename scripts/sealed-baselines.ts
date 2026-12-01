// The decks the sealed builder is measured against (scripts/sealed-build-check.ts; docs/SEALED.md "The deck builder").
// Every one is legal for its format whenever the pool allows a legal deck of three colors.
import { cardValue } from '../src/ai/knowledge';
import { CARD_BY_ID, CARDS } from '../src/engine/cards';
import { randInt, shuffleInPlace } from '../src/engine/rng';
import type { Color, DeckList } from '../src/engine/types';
import type { SealedFormat } from '../src/content/sealed/packContents';
import { BUILD_WEIGHTS } from '../src/content/sealed/buildWeights';
import { buildSealed, MAIN_SIZE, type SealedWeights } from '../src/lib/sealedBuild';
import { poolIds, type SealedPool } from '../src/lib/sealedPools';

const COLORS: readonly Color[] = ['Red', 'Blue', 'Green', 'Yellow'];
const card = (id: string) => CARD_BY_ID[id]!;
const isMain = (id: string) => card(id).type !== 'Legend';

/** The first `max` Legends in this order with different names. */
function legendsOf(ids: readonly string[], max = 3): string[] {
  const names = new Set<string>();
  return ids.filter((id) => card(id).type === 'Legend' && !names.has(card(id).name) && names.size < max && !!names.add(card(id).name));
}

const deck = (legends: string[], main: string[]): DeckList => ({ name: 'Baseline', legends, main, sideboard: [] });
const byCardValue = (ids: readonly string[]) => [...ids].sort((a, b) => cardValue(b) - cardValue(a) || (a < b ? -1 : 1));

/** `random`: three of the four colors (among those with 30 cards), 30 of their cards, up to three Legends, all uniform. */
export function randomLegal(pool: Pick<SealedPool, 'cards'>, seed: number): DeckList {
  const rng = { rng: seed };
  const ids = poolIds(pool);
  const sets = COLORS.map((drop) => ids.filter((id) => isMain(id) && card(id).color !== drop)).filter((x) => x.length >= MAIN_SIZE);
  const cards = sets[randInt(rng, sets.length)]!;
  return deck(legendsOf(shuffleInPlace(rng, [...ids])), shuffleInPlace(rng, [...cards]).slice(0, MAIN_SIZE));
}

/** `first`: the cards in the order they were opened, of the first three colors seen, until there are 30. */
export function firstThirty(pool: Pick<SealedPool, 'packs'>): DeckList {
  const ids = pool.packs.flatMap((p) => p.cards.map((c) => c.id));
  const colors: Color[] = [];
  const main: string[] = [];
  for (const id of ids.filter(isMain)) {
    if (!colors.includes(card(id).color) && colors.length < 3) colors.push(card(id).color);
    if (colors.includes(card(id).color) && main.length < MAIN_SIZE) main.push(id);
  }
  return deck(legendsOf(ids), main);
}

/** `value`: the three colors whose 30 best cards are worth most by the bots' `cardValue`, and those 30; no curve. */
export function bestValue(pool: Pick<SealedPool, 'cards'>): DeckList {
  const ids = byCardValue(poolIds(pool));
  return best(ids, (cards) => cards.slice(0, MAIN_SIZE));
}

/** `primer`: the official primer's proportions: 14 Units and 16 cards to sell, each the best by `cardValue`, of the best three colors. */
export function primerDeck(pool: Pick<SealedPool, 'cards'>): DeckList {
  const ids = byCardValue(poolIds(pool));
  return best(ids, (cards) => {
    const units = cards.filter((id) => !card(id).sellable);
    const sell = cards.filter((id) => card(id).sellable);
    const n = Math.max(MAIN_SIZE - units.length, Math.min(16, sell.length));
    return [...sell.slice(0, n), ...units.slice(0, MAIN_SIZE - n)];
  });
}

function best(ids: readonly string[], take: (cards: string[]) => string[]): DeckList {
  let top: { main: string[]; score: number } | null = null;
  for (const drop of COLORS) {
    const main = take(ids.filter((id) => isMain(id) && card(id).color !== drop));
    const score = main.reduce((a, id) => a + cardValue(id), 0);
    if (main.length === MAIN_SIZE && (!top || score > top.score)) top = { main, score };
  }
  return deck(legendsOf(ids), top!.main);
}

/** The weights without the measured card values: Units by power and cost, every other card alike. */
export const FORMULA_WEIGHTS: SealedWeights = { ...BUILD_WEIGHTS, cards: Object.fromEntries(CARDS.filter((c) => c.type === 'Legend').map((c) => [c.id, 0])) };
/** Every way of building a deck the check knows, by name. */
export const ARMS: Readonly<Record<string, { line: string; build: (pool: SealedPool, seed: number) => DeckList }>> = {
  builder: { line: 'the builder', build: (p) => buildSealed(p.cards, p.format).deck },
  random: { line: 'a random legal deck', build: randomLegal },
  first: { line: 'the first 30 cards opened', build: firstThirty },
  value: { line: 'the best 30 by cardValue', build: bestValue },
  primer: { line: '14 Units and 16 to sell, the best by cardValue', build: primerDeck },
  formula: { line: 'the builder without the measured card values', build: (p) => buildSealed(p.cards, p.format, { weights: FORMULA_WEIGHTS }).deck },
  'drop-legends': { line: 'the builder, without Legends it rates below a blank', build: (p) => buildSealed(p.cards, p.format, { dropLegends: true }).deck },
  'two-legends': { line: 'the builder, at most two Legends', build: (p) => buildSealed(p.cards, p.format, { maxLegends: 2 }).deck },
  'one-legend': { line: 'the builder, at most one Legend', build: (p) => buildSealed(p.cards, p.format, { maxLegends: 1 }).deck },
  'no-legends': { line: 'the builder, no Legend', build: (p) => buildSealed(p.cards, p.format, { maxLegends: 0 }).deck },
  'size-32': { line: 'the builder, 32 cards', build: (p) => buildSealed(p.cards, p.format, { size: 32 }).deck },
  'size-35': { line: 'the builder, 35 cards', build: (p) => buildSealed(p.cards, p.format, { size: 35 }).deck },
};

/** The option the engine plays a format's games with (tournament rules D.2.2 to D.2.4). */
export const blankEddiesOf = (f: SealedFormat): 'firstTurn' | 'beforeHands' | undefined => (f === 'prerelease' ? undefined : f === 'chooms-sealed' ? 'beforeHands' : 'firstTurn');
