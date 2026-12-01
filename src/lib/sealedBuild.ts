// The sealed deck builder (docs/SEALED.md "The deck builder"; ROADMAP3 MOD-5): a legal deck out of an opened pool, for every
// sealed format, Chroming Up's rebuilds, and three decks out of one Chooms pool. Pure, deterministic and fast (no game is
// played); Node and browser.
//
// A deck's score is what the weights (src/content/sealed/buildWeights.ts, measured from games) say of it, in hundredths of
// log-odds of winning a game: a value per card and Legend, a parabola around the best number of sellable cards, one on the
// average cost, and a cost for each Legend short of three. RAM is ignored, as the rules do; colors are only the limit of
// three. The main deck is 30 cards: a 31st is always worse than the average of the 30 best, and a deck of the weights' best
// cards gains nothing by size.
import { CARD_BY_ID } from '../engine/cards';
import { validateDeck } from '../engine/deck';
import type { CardDef, CardType, Color, DeckList } from '../engine/types';
import { BUILD_WEIGHTS } from '../content/sealed/buildWeights';
import type { SealedFormat } from '../content/sealed/packContents';
import { chromingUpPool, type ChromingUpOpening, type PoolCard, type SealedPool } from './sealedPools';
import { hash64 } from './stateHash';

export interface SealedWeights {
  /** the games the weights were fitted to */
  from: { bot: string; simVersion: number; games: number; contents: number };
  /** sellable cards of 30 (Gear and Programs): the best number, and the cost of each one off it, squared */
  sellBest: number;
  sellCurve: number;
  /** average cost: the cost of each Eddie off `costFrom`, squared (the cards' own values carry the rest) */
  costFrom: number;
  costCurve: number;
  /** 0, 1, 2 and 3 Legends, against three of value 0 (the missing ones are blank Eddies) */
  missingLegend: readonly number[];
  /** per card: the value of a copy among 30, around the average of its group (Units; Gear and Programs; Legends) */
  cards: Readonly<Record<string, number>>;
}

export const MAIN_SIZE = 30;
/** Raised when the builder's rules (this file) change so that a pool can give another deck; the weights are hashed. */
export const BUILD_RULES = 1;
const COLORS: readonly Color[] = ['Red', 'Blue', 'Green', 'Yellow'];
const MAX_LEGENDS = 3;
const TYPE_ORDER: Readonly<Record<CardType, number>> = { Legend: 0, Unit: 1, Gear: 2, Program: 3 };

export interface BuildOptions {
  weights?: SealedWeights;
  name?: string;
  /** cards in the main deck (default 30) */
  size?: number;
  /** Legends at most (default 3; a Pre-Release deck needs 3) */
  maxLegends?: number;
  /** leave out a Legend the weights rate below a blank Eddie (default false: measured, no difference) */
  dropLegends?: boolean;
}

/** A set of three colors looked at: its best main deck's score, or null when it has too few cards. */
export interface ColorsConsidered {
  colors: Color[];
  cards: number;
  score: number | null;
}

/** Why a deck is what it is: numbers for a page, and a few plain sentences. */
export interface BuildReasons {
  /** the score of the whole deck (main deck and Legends), hundredths of log-odds; only differences mean anything */
  score: number;
  mainScore: number;
  legendScore: number;
  /** the color sets looked at, best first (one deck of a Chooms split: its own colors only) */
  considered: ColorsConsidered[];
  units: number;
  gear: number;
  programs: number;
  sellable: number;
  averageCost: number;
  legends: { id: string; value: number }[];
  /** Legends opened and not played (each name's best, best first) */
  legendsLeftOut: { id: string; value: number; why: 'same name' | 'not among the best' }[];
  words: string[];
}

export interface SealedBuild {
  deck: DeckList;
  /** colors of the main deck */
  colors: Color[];
  reasons: BuildReasons;
  /** what validateDeck says with the pool; empty unless no legal deck can be built from it */
  problems: string[];
}

type Counts = ReadonlyMap<string, number>;

const round1 = (x: number) => Math.round(x * 10) / 10;
const byText = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);
const cardOf = (id: string): CardDef | undefined => (Object.hasOwn(CARD_BY_ID, id) ? CARD_BY_ID[id] : undefined);

/** The builder's version: its rules and its weights. A recorded event names it; another one can build other decks. */
export const buildVersion = (w: SealedWeights = BUILD_WEIGHTS): string => `${BUILD_RULES}-${hash64(JSON.stringify(w))}`;

/** The value of a card; one the weights do not know (a newer set's) is judged by its type, a Unit by its power for its cost. */
export function sealedValue(id: string, w: SealedWeights = BUILD_WEIGHTS): number {
  const v = Object.hasOwn(w.cards, id) ? w.cards[id] : undefined;
  if (v !== undefined) return v;
  const c = cardOf(id);
  if (!c || c.type !== 'Unit') return 0;
  return Math.max(-12, Math.min(20, 4 * ((c.power ?? 0) - 1.3 * (c.cost ?? 0)) + 2));
}

/** One copy of a card that may go into a main deck. */
interface Copy {
  id: string;
  value: number;
  cost: number;
  sell: 0 | 1;
  color: Color;
}

/** A main deck's totals, from which its score follows. */
interface Totals {
  value: number;
  sell: number;
  cost: number;
}

function scoreOf(t: Totals, size: number, w: SealedWeights): number {
  const sell = (t.sell * MAIN_SIZE) / size - w.sellBest;
  const cost = t.cost / size - w.costFrom;
  return (t.value * MAIN_SIZE) / size - w.sellCurve * sell * sell - w.costCurve * cost * cost;
}

const totalsOf = (cards: readonly Copy[]): Totals => cards.reduce((t, c) => ({ value: t.value + c.value, sell: t.sell + c.sell, cost: t.cost + c.cost }), { value: 0, sell: 0, cost: 0 });

/** The pool's main-deck cards, one entry per copy, best first (ties by id, so the order of the pool does not matter). */
function copiesOf(pool: Counts, w: SealedWeights): Copy[] {
  const out: Copy[] = [];
  for (const [id, n] of pool) {
    const c = cardOf(id);
    if (!c || c.type === 'Legend') continue;
    const copy: Copy = { id, value: sealedValue(id, w), cost: c.cost ?? 0, sell: c.sellable ? 1 : 0, color: c.color };
    for (let i = 0; i < n; i++) out.push(copy);
  }
  return out.sort((a, b) => b.value - a.value || byText(a.id, b.id));
}

/** The best main deck of `size` among the copies (best first): every split by sellable cards, then swaps while one helps. */
function bestMain(copies: readonly Copy[], size: number, w: SealedWeights): { cards: Copy[]; score: number } | null {
  if (copies.length < size) return null;
  const sell = copies.filter((c) => c.sell);
  const units = copies.filter((c) => !c.sell);
  let best: { cards: Copy[]; score: number } | null = null;
  for (let k = Math.max(0, size - units.length); k <= Math.min(size, sell.length); k++) {
    const cards = [...sell.slice(0, k), ...units.slice(0, size - k)];
    const score = scoreOf(totalsOf(cards), size, w);
    if (!best || score > best.score + 1e-9) best = { cards, score };
  }
  if (!best) return null;
  const cards = [...best.cards];
  const left = copies.slice();
  for (const c of cards) left.splice(left.indexOf(c), 1);
  let t = totalsOf(cards);
  let score = best.score;
  for (let pass = 0; pass < 100; pass++) {
    let swap: { i: number; j: number; score: number; t: Totals } | null = null;
    cards.forEach((out, i) =>
      left.forEach((inn, j) => {
        if (inn.id === out.id) return;
        const nt = { value: t.value - out.value + inn.value, sell: t.sell - out.sell + inn.sell, cost: t.cost - out.cost + inn.cost };
        const s = scoreOf(nt, size, w);
        if (s > (swap?.score ?? score) + 1e-9) swap = { i, j, score: s, t: nt };
      }),
    );
    const s = swap as { i: number; j: number; score: number; t: Totals } | null;
    if (!s) break;
    const out = cards[s.i]!;
    cards[s.i] = left[s.j]!;
    left[s.j] = out;
    t = s.t;
    score = s.score;
  }
  return { cards, score };
}

interface LegendPick {
  ids: string[];
  score: number;
  leftOut: BuildReasons['legendsLeftOut'];
}

/** The Legends to play: the best of each name, three of them when there are three (a blank Eddie stands for a missing one). */
function pickLegends(pool: Counts, format: SealedFormat, o: BuildOptions): LegendPick {
  const w = o.weights ?? BUILD_WEIGHTS;
  const legends = [...pool]
    .filter(([id, n]) => n > 0 && cardOf(id)?.type === 'Legend')
    .map(([id]) => ({ id, value: sealedValue(id, w), name: cardOf(id)!.name }))
    .sort((a, b) => b.value - a.value || byText(a.id, b.id));
  const names = new Set<string>();
  const best = legends.filter((l) => !names.has(l.name) && !!names.add(l.name));
  const scoreAt = (k: number) => best.slice(0, k).reduce((a, l) => a + l.value, 0) + (w.missingLegend[k] ?? 0);
  let n = Math.min(MAX_LEGENDS, best.length, o.maxLegends ?? MAX_LEGENDS);
  if (o.dropLegends && format !== 'prerelease') while (n > 0 && scoreAt(n - 1) > scoreAt(n) + 1e-9) n--;
  const score = scoreAt(n);
  const played = new Set(best.slice(0, n));
  return {
    ids: best.slice(0, n).map((l) => l.id),
    score,
    leftOut: legends
      .filter((l) => !played.has(l))
      .map((l) => ({ id: l.id, value: l.value, why: best.includes(l) ? ('not among the best' as const) : ('same name' as const) })),
  };
}

/** A deck's cards in a fixed order: type, cost, id (the order of a list changes the games a seed deals). */
const inOrder = (ids: readonly string[]): string[] =>
  [...ids].sort((a, b) => {
    const [x, y] = [cardOf(a), cardOf(b)];
    return TYPE_ORDER[x?.type ?? 'Program'] - TYPE_ORDER[y?.type ?? 'Program'] || (x?.cost ?? 0) - (y?.cost ?? 0) || byText(a, b);
  });

const list = (xs: readonly string[]) => (xs.length < 2 ? (xs[0] ?? 'none') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`);
const label = (id: string) => cardOf(id)?.displayName ?? id;
const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

function finish(pool: Counts, format: SealedFormat, main: readonly Copy[], mainScore: number, legends: LegendPick, considered: ColorsConsidered[], size: number, o: BuildOptions): SealedBuild {
  const w = o.weights ?? BUILD_WEIGHTS;
  const used = new Map<string, number>();
  for (const c of main) used.set(c.id, (used.get(c.id) ?? 0) + 1);
  // the rest of the cards opened is the sideboard (D.2); Legends are never in it
  const side: string[] = [];
  for (const [id, n] of pool) {
    const c = cardOf(id);
    if (c && c.type !== 'Legend') for (let i = used.get(id) ?? 0; i < n; i++) side.push(id);
  }
  const deck: DeckList = { name: o.name ?? 'Sealed deck', legends: legends.ids, main: inOrder(main.map((c) => c.id)), sideboard: inOrder(side) };
  const colors = COLORS.filter((k) => main.some((c) => c.color === k));
  const type = (t: CardType) => main.filter((c) => cardOf(c.id)?.type === t).length;
  const sellable = main.filter((c) => c.sell).length;
  const averageCost = main.length ? round1(totalsOf(main).cost / main.length) : 0;
  const next = considered.find((x) => x.score !== null && x !== considered[0]);
  const words = [
    `${list(colors)}${considered.length > 1 && considered[0] && considered[0].score !== null ? `: the best of ${plural(considered.length, 'set')} of three colors${next && next.score !== null ? ` (${list(next.colors)} scores ${round1(considered[0].score - next.score)} less)` : ''}` : ''}.`,
    `${plural(main.length, 'card')}: ${plural(type('Unit'), 'Unit')}, ${type('Gear')} Gear and ${plural(type('Program'), 'Program')} (${sellable} to sell); average cost ${averageCost}.`,
    legends.ids.length ? `${plural(legends.ids.length, 'Legend')}: ${list(legends.ids.map(label))}${legends.ids.length < MAX_LEGENDS ? ' (a blank Eddie for each one missing)' : ''}.` : 'No Legend: blank Eddies in their place.',
  ];
  return {
    deck,
    colors,
    reasons: {
      score: round1(mainScore + legends.score),
      mainScore: round1(mainScore),
      legendScore: round1(legends.score),
      considered,
      units: type('Unit'),
      gear: type('Gear'),
      programs: type('Program'),
      sellable,
      averageCost,
      legends: legends.ids.map((id) => ({ id, value: sealedValue(id, w) })),
      legendsLeftOut: legends.leftOut,
      words,
    },
    problems: validateDeck(deck, format, [...pool].flatMap(([id, n]) => Array<string>(n).fill(id))).concat(main.length < size ? [`Only ${main.length} cards of three colors were opened.`] : []),
  };
}

const countsOf = (cards: readonly Pick<PoolCard, 'id' | 'n'>[]): Map<string, number> => {
  const m = new Map<string, number>();
  for (const c of cards) m.set(c.id, (m.get(c.id) ?? 0) + c.n);
  return m;
};

/** Every set of three colors; a deck of fewer colors is in one of them. */
const TRIPLES: readonly Color[][] = [...COLORS].reverse().map((drop) => COLORS.filter((c) => c !== drop));

/** The builder's deck for one player's pool (Chooms: for one player who may use the whole pool; see splitTeam). */
export function buildSealed(cards: readonly Pick<PoolCard, 'id' | 'n'>[], format: SealedFormat, o: BuildOptions = {}): SealedBuild {
  const w = o.weights ?? BUILD_WEIGHTS;
  const size = Math.max(MAIN_SIZE, o.size ?? MAIN_SIZE);
  const pool = countsOf(cards);
  const copies = copiesOf(pool, w);
  const looked = TRIPLES.map((colors) => {
    const mine = copies.filter((c) => colors.includes(c.color));
    return { colors, mine, best: bestMain(mine, size, w) };
  }).sort((a, b) => (b.best?.score ?? -Infinity) - (a.best?.score ?? -Infinity) || b.mine.length - a.mine.length);
  const top = looked[0]!;
  const main = top.best ?? { cards: top.mine, score: scoreOf(totalsOf(top.mine), Math.max(1, top.mine.length), w) };
  const considered = looked.map((x) => ({ colors: x.colors, cards: x.mine.length, score: x.best ? round1(x.best.score) : null }));
  return finish(pool, format, main.cards, main.score, pickLegends(pool, format, o), considered, size, o);
}

/** `buildSealed` of an opened pool. */
export const buildPool = (pool: Pick<SealedPool, 'cards' | 'format'>, o: BuildOptions = {}): SealedBuild => buildSealed(pool.cards, pool.format, o);

// ---------------------------------------------------------------- Chroming Up

/** What a rebuild changed: copies in and out, Legends and main deck alike. */
export interface DeckChange {
  in: { id: string; n: number }[];
  out: { id: string; n: number }[];
  /** main-deck colors before and after */
  colors: [Color[], Color[]];
  words: string;
}

/** What `deckChange` reads of a build (a recorded event has the list and its colors, not the reasons). */
export type BuiltList = { deck: Pick<DeckList, 'legends' | 'main'>; colors: Color[] };

export function deckChange(before: BuiltList, after: BuiltList): DeckChange {
  const diff = new Map<string, number>();
  const add = (b: BuiltList, sign: number) => [...b.deck.legends, ...b.deck.main].forEach((id) => diff.set(id, (diff.get(id) ?? 0) + sign));
  add(after, 1);
  add(before, -1);
  const ids = inOrder([...diff.keys()]);
  const side = (sign: number) => ids.flatMap((id) => (diff.get(id)! * sign > 0 ? [{ id, n: Math.abs(diff.get(id)!) }] : []));
  const [inn, out] = [side(1), side(-1)];
  const say = (xs: { id: string; n: number }[]) => list(xs.map((x) => (x.n > 1 ? `${x.n} ${label(x.id)}` : label(x.id))));
  const words = !inn.length && !out.length ? 'No change.' : `In: ${say(inn)}. Out: ${say(out)}.${before.colors.join() === after.colors.join() ? '' : ` Colors: ${list(before.colors)} to ${list(after.colors)}.`}`;
  return { in: inn, out, colors: [before.colors, after.colors], words };
}

/** Chroming Up: the deck before round 1 and the rebuilds after the rounds that open packs, each from everything opened by then. */
export function buildChromingUp(opening: ChromingUpOpening, o: BuildOptions = {}): { afterRound: number; build: SealedBuild; change: DeckChange | null }[] {
  const out: { afterRound: number; build: SealedBuild; change: DeckChange | null }[] = [{ afterRound: 0, build: buildPool(opening.base, o), change: null }];
  for (const { afterRound } of opening.later) {
    const build = buildPool(chromingUpPool(opening, afterRound), o);
    out.push({ afterRound, build, change: deckChange(out[out.length - 1]!.build, build) });
  }
  return out;
}

// ---------------------------------------------------------------- Chooms sealed

export const TEAM_SIZE = 3;

/**
 * How a team's cards are shared. `total`: the best sum of the three decks' scores (the default). `in-turn`: the best deck,
 * then the best of what is left, then the third (two strong decks and a weak one).
 */
export type TeamPlan = 'total' | 'in-turn';

export interface TeamBuild {
  plan: TeamPlan;
  decks: [SealedBuild, SealedBuild, SealedBuild];
  /** the sum of the decks' scores */
  score: number;
  /** the best color sets looked at, best first (at most 5; `total` only) */
  considered: { colors: Color[][]; score: number }[];
  words: string[];
  problems: string[];
}

interface TeamDeck {
  colors: readonly Color[];
  cards: Copy[];
  t: Totals;
}

const swapT = (t: Totals, out: Copy, inn: Copy): Totals => ({ value: t.value - out.value + inn.value, sell: t.sell - out.sell + inn.sell, cost: t.cost - out.cost + inn.cost });

/** Three main decks with these colors out of the copies (best first), or null: dealt in turn, then swaps while one helps the sum. */
function teamMains(copies: readonly Copy[], colors: readonly (readonly Color[])[], w: SealedWeights): { decks: TeamDeck[]; left: Copy[]; score: number } | null {
  const left = copies.slice();
  const wantSell = Math.round(w.sellBest);
  const decks: TeamDeck[] = colors.map((c) => ({ colors: c, cards: [], t: { value: 0, sell: 0, cost: 0 } }));
  // the deck with the fewest cards to choose from (its colors) picks first when counts tie
  const take = (d: TeamDeck, ok: (c: Copy) => boolean): boolean => {
    const j = left.findIndex((c) => d.colors.includes(c.color) && ok(c));
    if (j < 0) return false;
    const [c] = left.splice(j, 1);
    d.cards.push(c!);
    d.t = { value: d.t.value + c!.value, sell: d.t.sell + c!.sell, cost: d.t.cost + c!.cost };
    return true;
  };
  for (let i = 0; i < MAIN_SIZE; i++)
    for (let k = 0; k < decks.length; k++) {
      const d = decks[i % 2 ? decks.length - 1 - k : k]!;
      const sellNow = d.t.sell * MAIN_SIZE < wantSell * (d.cards.length + 1);
      if (!take(d, (c) => !!c.sell === sellNow) && !take(d, () => true)) return null;
    }
  let scores = decks.map((d) => scoreOf(d.t, MAIN_SIZE, w));
  for (let pass = 0; pass < 40; pass++) {
    let moved = false;
    for (let a = 0; a < decks.length; a++) {
      const d = decks[a]!;
      for (let i = 0; i < MAIN_SIZE; i++) {
        // with a card nobody plays
        let best = { gain: 1e-9, j: -1, b: -1 };
        const out = d.cards[i]!;
        for (let j = 0; j < left.length; j++) {
          const inn = left[j]!;
          if (inn.id === out.id || !d.colors.includes(inn.color)) continue;
          const gain = scoreOf(swapT(d.t, out, inn), MAIN_SIZE, w) - scores[a]!;
          if (gain > best.gain) best = { gain, j, b: -1 };
        }
        // with a card of another deck
        for (let b = 0; b < decks.length; b++) {
          const e = decks[b]!;
          if (b === a || !e.colors.includes(out.color)) continue;
          for (let j = 0; j < MAIN_SIZE; j++) {
            const inn = e.cards[j]!;
            if (inn.id === out.id || !d.colors.includes(inn.color)) continue;
            const gain = scoreOf(swapT(d.t, out, inn), MAIN_SIZE, w) - scores[a]! + scoreOf(swapT(e.t, inn, out), MAIN_SIZE, w) - scores[b]!;
            if (gain > best.gain) best = { gain, j, b };
          }
        }
        if (best.j < 0) continue;
        moved = true;
        const from = best.b < 0 ? left : decks[best.b]!.cards;
        const inn = from[best.j]!;
        from[best.j] = out;
        d.cards[i] = inn;
        d.t = swapT(d.t, out, inn);
        if (best.b >= 0) decks[best.b]!.t = swapT(decks[best.b]!.t, inn, out);
        scores = decks.map((x) => scoreOf(x.t, MAIN_SIZE, w));
      }
    }
    if (!moved) break;
  }
  return { decks, left, score: scores.reduce((a, b) => a + b, 0) };
}

/** The team's Legends: each goes, best first, to the deck it helps most, three to a deck (a deck never has one name twice). */
function teamLegends(pool: Counts, w: SealedWeights): { ids: string[]; score: number }[] {
  const decks = Array.from({ length: TEAM_SIZE }, () => ({ ids: [] as string[], value: 0 }));
  const copies = [...pool]
    .filter(([id]) => cardOf(id)?.type === 'Legend')
    .flatMap(([id, n]) => Array<string>(n).fill(id))
    .sort((a, b) => sealedValue(b, w) - sealedValue(a, w) || byText(a, b));
  for (const id of copies) {
    const name = cardOf(id)!.name;
    let best: { d: (typeof decks)[number]; gain: number } | null = null;
    for (const d of decks) {
      const n = d.ids.length;
      if (n >= MAX_LEGENDS || d.ids.some((x) => cardOf(x)!.name === name)) continue;
      const gain = sealedValue(id, w) + (w.missingLegend[n + 1] ?? 0) - (w.missingLegend[n] ?? 0);
      // the same gain: the deck whose Legends are worth less
      if (!best || gain > best.gain + 1e-9 || (gain > best.gain - 1e-9 && d.value < best.d.value - 1e-9)) best = { d, gain };
    }
    if (!best) continue;
    best.d.ids.push(id);
    best.d.value += sealedValue(id, w);
  }
  return decks.map((d) => ({ ids: d.ids, score: d.value + (w.missingLegend[d.ids.length] ?? 0) }));
}

/** Three legal decks out of one Chooms pool, every copy used once (the unused cards are in no deck's sideboard: the team shares them). */
export function splitTeam(cards: readonly Pick<PoolCard, 'id' | 'n'>[], o: BuildOptions & { plan?: TeamPlan } = {}): TeamBuild {
  const w = o.weights ?? BUILD_WEIGHTS;
  const plan = o.plan ?? 'total';
  const pool = countsOf(cards);
  const name = (i: number) => ({ ...o, name: `${o.name ?? 'Sealed deck'} ${i + 1}` });
  const share = (main: readonly Copy[], legends: readonly string[]): Map<string, number> => countsOf([...main.map((c) => c.id), ...legends].map((id) => ({ id, n: 1 })));
  const used = (builds: readonly SealedBuild[]): string[] => {
    const all = countsOf(builds.flatMap((b) => [...b.deck.legends, ...b.deck.main]).map((id) => ({ id, n: 1 })));
    return [...all].flatMap(([id, n]) => (n > (pool.get(id) ?? 0) ? [`${label(id)}: ${n} used by the team, ${pool.get(id) ?? 0} opened.`] : []));
  };
  const wrap = (decks: SealedBuild[], considered: TeamBuild['considered']): TeamBuild => {
    const [a, b, c] = decks as [SealedBuild, SealedBuild, SealedBuild];
    return {
      plan,
      decks: [a, b, c],
      score: round1(a.reasons.score + b.reasons.score + c.reasons.score),
      considered,
      words: decks.map((d, i) => `Deck ${i + 1}: ${d.reasons.words.join(' ')}`),
      problems: [...decks.flatMap((d, i) => d.problems.map((p) => `Deck ${i + 1}: ${p}`)), ...used(decks)],
    };
  };
  const copies = copiesOf(pool, w);
  if (plan === 'total') {
    const tried: { colors: Color[][]; mains: NonNullable<ReturnType<typeof teamMains>> }[] = [];
    for (let i = 0; i < TRIPLES.length; i++)
      for (let j = i; j < TRIPLES.length; j++)
        for (let k = j; k < TRIPLES.length; k++) {
          const colors = [TRIPLES[i]!, TRIPLES[j]!, TRIPLES[k]!];
          const mains = teamMains(copies, colors, w);
          if (mains) tried.push({ colors, mains });
        }
    tried.sort((a, b) => b.mains.score - a.mains.score);
    const top = tried[0];
    if (top) {
      const legends = teamLegends(pool, w);
      // the strongest main deck with the weakest Legends and so on: the decks end up alike
      const order = top.mains.decks.map((d) => ({ d, s: scoreOf(d.t, MAIN_SIZE, w) })).sort((a, b) => b.s - a.s);
      const weakFirst = [...legends].sort((a, b) => a.score - b.score);
      const decks = order.map(({ d, s }, i) => {
        const l = weakFirst[i]!;
        const mine = share(d.cards, l.ids);
        return finish(mine, 'chooms-sealed', d.cards, s, { ids: l.ids, score: l.score, leftOut: [] }, [], MAIN_SIZE, name(i));
      });
      return wrap(decks, tried.slice(0, 5).map((x) => ({ colors: x.colors, score: round1(x.mains.score) })));
    }
  }
  // in turn (and the fallback for a pool no split of which has three decks)
  const rest = new Map(pool);
  const decks: SealedBuild[] = [];
  for (let i = 0; i < TEAM_SIZE; i++) {
    const b = buildSealed([...rest].map(([id, n]) => ({ id, n })), 'chooms-sealed', name(i));
    for (const id of [...b.deck.legends, ...b.deck.main]) rest.set(id, (rest.get(id) ?? 0) - 1);
    b.deck.sideboard = [];
    decks.push(b);
  }
  return wrap(decks, []);
}
