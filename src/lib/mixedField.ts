// A drawn tournament field (the regional test fields of 2026-12-03): a base list of decks (the new decks), filled up to
// a field size with the best-rated decks, and, for a mixed field, a share of the seats drawn at random: first a colour
// combination by weight, then a list of that combination from the library. Pure (Node and browser: no Node API, no
// Math.random), so the command line (scripts/tournament.ts --field-size) and, later, the runner share it.
//
// The rules, stated once here:
//   - Seats: `size` of them. round(share × size) are random seats; the others are fixed: the base in its order, then
//     the fill, the decks with the best expected win rate against the library (`wrField` in src/data/ratings.json),
//     each list once, skipping lists already entered, until the fixed seats are full. The fixed seats do not depend on
//     the seed, so a fixed and a mixed field of one base differ only in their random seats.
//   - A random seat draws a colour combination (a deck's colour pill, `comboOf` in src/lib/colorSplit.ts) with
//     probability proportional to its weight, among the weighted combinations the pool has a deck of (the others are
//     reported as `missing`), then a deck of that combination uniformly from the pool (each list once).
//   - A random seat that draws a list already in the field is another entry of that deck: "X #2" (`copyName`,
//     src/lib/entrants.ts). Such an event is custom (`drawnFieldCustom`; scripts/check-data.ts holds the flag to it), but
//     its places count for titles, top 8s, finishes and Swiss records, the copy's for its deck (src/lib/eventPlaces.ts,
//     the owner's rule of 2026-12-04).
//   - Colour combinations are compared as multisets of letters ("GRR" is "RRG") and written in the project's pill
//     spelling (`normalizePill`).
//   - The random stream is the seed's own (a keyed hash of "field-draw" and the seed): the same seed draws the same field.
//   - A field that cannot be drawn (the base longer than the fixed seats, the fill running out, no weighted combination
//     with a deck) is a FieldDrawError with the reason in words; nothing is cut short silently.
import { comboOf } from './colorSplit';
import { copyName } from './entrants';
import { isShowdownWinner } from './importedOrigin';
import { listOf } from './listTwin';
import { hash64 } from './stateHash';
import { nextRandom, randInt } from '../engine/rng';
import type { DeckList } from '../engine/types';

/** The most entrants an event may have (the runner's MAX_ENTRANTS in src/lib/eventDraft.ts; tests hold them equal). */
export const FIELD_DRAW_MAX = 256;

/** How a seat was filled. */
export type SeatHow = 'base' | 'fill' | 'random';

/** A deck a field can hold: a library deck, or anything with a file and a list. */
export interface Drawable {
  file: string;
  deck: DeckList;
  prov?: { origin?: string };
}

/** A row of the ratings table the fill reads. */
export interface RatedRow {
  name: string;
  file?: string;
  wrField?: number;
}

/** Colour combination (pill) → weight. */
export type PillWeights = Record<string, number>;

export class FieldDrawError extends Error {}

const ORDER = 'RBGY';

/** The project's spelling of a colour combination ("grr" → "RRG"), or null when it is not three letters of R, B, G and Y. */
export function normalizePill(s: string): string | null {
  const letters = s.trim().toUpperCase().split('');
  if (letters.length !== 3 || letters.some((x) => !ORDER.includes(x))) return null;
  return letters.sort((a, b) => ORDER.indexOf(a) - ORDER.indexOf(b)).join('');
}

/** A deck's colour pill. */
export const pillOf = (d: Pick<DeckList, 'legends'>): string => comboOf(d.legends);

/** The weights in a fixed order: most weight first, then by pill. */
export function sortedWeights(w: Readonly<PillWeights>): [string, number][] {
  return Object.entries(w).sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0));
}

/** How many of these decks have each colour pill (most first). */
export function pillCounts(decks: readonly Pick<Drawable, 'deck'>[]): PillWeights {
  const out: PillWeights = {};
  for (const d of decks) {
    const p = pillOf(d.deck);
    out[p] = (out[p] ?? 0) + 1;
  }
  return Object.fromEntries(sortedWeights(out));
}

/** The default weights: the colour pills of the library's Night City Showdown winning lists (isShowdownWinner), counted. */
export const showdownWeights = (decks: readonly Drawable[]): PillWeights => pillCounts(decks.filter((d) => isShowdownWinner(d.prov?.origin)));

/**
 * "RYY:24,RRG:19,BBG:19" as weights. A pill is three of R, B, G, Y in any order ("GRR" is "RRG"); a weight is a number
 * of 0 or more; a pill given twice (in any spelling) and a total of 0 are refused.
 */
export function parsePillWeights(text: string): PillWeights {
  const out: PillWeights = {};
  const parts = text.split(',').map((x) => x.trim()).filter(Boolean);
  if (!parts.length) throw new FieldDrawError('the colour weights are empty: give them as "RYY:24,RRG:19,BBG:19"');
  for (const part of parts) {
    const m = /^([A-Za-z]+)\s*[:=]\s*(\S+)$/.exec(part);
    if (!m) throw new FieldDrawError(`"${part}" is not a colour combination and a weight, like "RYY:24"`);
    const pill = normalizePill(m[1]!);
    if (!pill) throw new FieldDrawError(`"${m[1]}" is not a colour combination: three letters of R, B, G and Y, like RYY`);
    const w = Number(m[2]);
    if (!/^\d+(\.\d+)?$/.test(m[2]!) || !Number.isFinite(w)) throw new FieldDrawError(`the weight of ${pill} must be a number of 0 or more, got "${m[2]}"`);
    if (pill in out) throw new FieldDrawError(`${pill} is given twice ("${m[1]}" is the same combination)`);
    out[pill] = w;
  }
  if (!Object.values(out).some((w) => w > 0)) throw new FieldDrawError('every colour weight is 0: at least one must be more');
  return out;
}

/** "RYY 10, BBG 9" */
export const weightsText = (w: Readonly<PillWeights>): string =>
  sortedWeights(w)
    .map(([p, n]) => `${p} ${n}`)
    .join(', ');

export interface FieldDrawOptions<T extends Drawable> {
  /** the decks that must play (the new decks), in seat order, each list once */
  base: readonly T[];
  /** the decks the fill and the random seats come from (the library), in library order; a second deck of a list is ignored */
  pool: readonly T[];
  /** the ratings table's rows: the fill is the pool's decks by `wrField`, best first */
  rated: readonly RatedRow[];
  /** seats in all */
  size: number;
  /** the share of the seats drawn at random, 0 to 1 */
  share: number;
  /** colour combination → weight for the random seats (any spelling; normalised here) */
  weights: Readonly<PillWeights>;
  /** the draw's seed (the command line passes the event id) */
  seed: number;
}

export interface DrawnSeat<T> {
  deck: T;
  how: SeatHow;
  /** the deck's colour pill */
  pill: string;
  /** the entrant's name: the deck's name, or "X #k" for its k-th entry */
  name: string;
  /** for a second or later entry: the name of the deck it is an entry of */
  copyOf?: string;
}

export interface DrawnField<T> {
  /** in entrant order: the base, the fill, then the random seats */
  seats: DrawnSeat<T>[];
  /** seats drawn at random: round(share × size) */
  randomSeats: number;
  /** weighted combinations the pool has no deck of (never drawn) */
  missing: string[];
  /** the weights as used, normalised */
  weights: PillWeights;
}

/** Random seats in a field of `size` with this share. */
export const randomSeatsOf = (size: number, share: number) => Math.round(share * size);

/** The smallest field in which `base` decks fit beside the random seats of this share (null when none up to the maximum does). */
export function smallestFieldFor(base: number, share: number): number | null {
  for (let n = Math.max(2, base); n <= FIELD_DRAW_MAX; n++) if (n - randomSeatsOf(n, share) >= base) return n;
  return null;
}

/** Problems with the numbers of a draw, before any deck is looked at (empty when they are fine). */
export function drawNumberProblems(size: number, share: number): string[] {
  const out: string[] = [];
  if (!Number.isInteger(size) || size < 2 || size > FIELD_DRAW_MAX) out.push(`the field size must be a whole number from 2 to ${FIELD_DRAW_MAX}, got ${size}`);
  if (!(share >= 0 && share <= 1)) out.push(`the random share must be from 0 to 1, got ${share}`);
  return out;
}

/** The ordered entrants of a drawn field. Deterministic for a seed; throws FieldDrawError when the field cannot be drawn. */
export function drawField<T extends Drawable>(o: FieldDrawOptions<T>): DrawnField<T> {
  const problems = drawNumberProblems(o.size, o.share);
  if (problems.length) throw new FieldDrawError(problems.join('; '));
  const weights: PillWeights = {};
  for (const [k, w] of Object.entries(o.weights)) {
    const p = normalizePill(k);
    if (!p) throw new FieldDrawError(`"${k}" is not a colour combination: three letters of R, B, G and Y`);
    if (!(w >= 0) || !Number.isFinite(w)) throw new FieldDrawError(`the weight of ${p} must be a number of 0 or more`);
    weights[p] = (weights[p] ?? 0) + w;
  }
  const randomSeats = randomSeatsOf(o.size, o.share);
  const fixed = o.size - randomSeats;
  if (o.base.length > fixed) {
    const need = smallestFieldFor(o.base.length, o.share);
    throw new FieldDrawError(
      `the base has ${o.base.length} lists, and ${o.size} seats with ${randomSeats} drawn at random leave ${fixed} for it: ` +
        (need ? `raise the field size to at least ${need}${o.share > 0 ? ' or lower the random share' : ''}` : 'lower the random share or use a shorter base'),
    );
  }

  const seats: DrawnSeat<T>[] = [];
  /** the deck entered first for each list, and how many entries it has */
  const entered = new Map<string, { deck: T; n: number }>();
  const enter = (d: T, how: SeatHow) => {
    const fp = listOf(d.deck);
    const e = entered.get(fp);
    if (!e) {
      entered.set(fp, { deck: d, n: 1 });
      seats.push({ deck: d, how, pill: pillOf(d.deck), name: d.deck.name });
      return;
    }
    e.n++;
    seats.push({ deck: e.deck, how, pill: pillOf(e.deck.deck), name: copyName(e.deck.deck.name, e.n), copyOf: e.deck.deck.name });
  };

  // the base, each list once
  for (const d of o.base) {
    if (entered.has(listOf(d.deck))) throw new FieldDrawError(`the base holds the list of "${d.deck.name}" twice; a field holds each list once`);
    enter(d, 'base');
  }

  // the pool, each list once (the first in its order)
  const lists = new Set<string>();
  const pool = o.pool.filter((d) => {
    const fp = listOf(d.deck);
    if (lists.has(fp)) return false;
    lists.add(fp);
    return true;
  });

  // the fill: the best-rated pool decks, each list once, skipping lists already entered
  const ranked = o.rated
    .filter((r): r is RatedRow & { wrField: number } => typeof r.wrField === 'number' && Number.isFinite(r.wrField))
    .slice()
    .sort((a, b) => b.wrField - a.wrField || (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
  for (const r of ranked) {
    if (seats.length >= fixed) break;
    const d = pool.find((x) => (r.file !== undefined && x.file === r.file) || x.deck.name === r.name);
    if (!d || entered.has(listOf(d.deck))) continue;
    enter(d, 'fill');
  }
  if (seats.length < fixed) {
    const most = seats.length + randomSeats;
    throw new FieldDrawError(
      `the fill ran out: the base and every rated list not already in it make ${seats.length} of the ${fixed} fixed seats, so this field can hold at most ${most} entrants without entering a list twice (lower the field size to ${most}${randomSeats < o.size ? ', or draw more seats at random' : ''})`,
    );
  }

  // the random seats
  const byPill = new Map<string, T[]>();
  for (const d of pool) {
    const p = pillOf(d.deck);
    if (!byPill.has(p)) byPill.set(p, []);
    byPill.get(p)!.push(d);
  }
  const weighted = sortedWeights(weights).filter(([, w]) => w > 0);
  const missing = weighted.filter(([p]) => !byPill.has(p)).map(([p]) => p);
  const live = weighted.filter(([p]) => byPill.has(p));
  if (randomSeats > 0) {
    if (!live.length) throw new FieldDrawError(weighted.length ? `no deck in the pool has any of the weighted colour combinations (${missing.join(', ')})` : 'the random seats need colour weights above 0');
    const total = live.reduce((a, [, w]) => a + w, 0);
    const state = { rng: parseInt(hash64(JSON.stringify(['field-draw', o.seed])).slice(0, 8), 16) };
    for (let k = 0; k < randomSeats; k++) {
      let u = nextRandom(state) * total;
      let pill = live[live.length - 1]![0];
      for (const [p, w] of live) {
        if (u < w) {
          pill = p;
          break;
        }
        u -= w;
      }
      const cands = byPill.get(pill)!;
      enter(cands[randInt(state, cands.length)]!, 'random');
    }
  }
  return { seats, randomSeats, missing, weights };
}

// ---------------------------------------------------------------- the record an event keeps

/** What a drawn field records on its event (TourneyEvent.fieldDraw), so the field can be explained and the event replayed. */
export interface FieldDrawRecord {
  /** seats in all */
  size: number;
  /** the share of the seats drawn at random */
  share: number;
  /** the draw's seed (the event id) */
  seed: number;
  /** what named the base (the command line's --field) */
  base: string;
  /** how the fixed seats after the base are filled: the best-rated lists */
  fill: 'top';
  /** the colour weights as used (normalised pills) */
  weights: PillWeights;
  /** where the weights came from: the library's Showdown winners, or given */
  weightsFrom: 'showdown' | 'given';
  /** weighted combinations with no deck in the pool */
  missing: string[];
  /** the ratings table that ranked the fill: its `updated` stamp, when it has one */
  ratings?: string;
  /** every seat in entrant order: its entrant name, how it was filled and its pill */
  seats: { name: string; how: SeatHow; pill: string }[];
}

export function fieldDrawRecord(d: DrawnField<Drawable>, o: { size: number; share: number; seed: number; base: string; weightsFrom: 'showdown' | 'given'; ratings?: string }): FieldDrawRecord {
  return {
    size: o.size,
    share: o.share,
    seed: o.seed,
    base: o.base,
    fill: 'top',
    weights: d.weights,
    weightsFrom: o.weightsFrom,
    missing: d.missing,
    ...(o.ratings ? { ratings: o.ratings } : {}),
    seats: d.seats.map((s) => ({ name: s.name, how: s.how, pill: s.pill })),
  };
}

/** Whether an event's drawn field makes it custom: it has a field draw and enters a deck more than once. */
export function drawnFieldCustom(ev: { fieldDraw?: unknown; setup?: { entrants?: readonly { copyOf?: string }[] } }): boolean {
  return ev.fieldDraw !== undefined && !!ev.setup?.entrants?.some((e) => e.copyOf);
}

const isObj = (x: unknown): x is Record<string, unknown> => !!x && typeof x === 'object' && !Array.isArray(x);
const HOWS: readonly SeatHow[] = ['base', 'fill', 'random'];

/** Problems with a recorded field draw (scripts/check-data.ts; untrusted input; empty when it is fine or absent). */
export function fieldDrawProblems(ev: { fieldDraw?: unknown; decks: Readonly<Record<string, { legends: readonly string[] }>> }): string[] {
  const r = ev.fieldDraw;
  if (r === undefined) return [];
  if (!isObj(r)) return ['its field draw is not an object'];
  const out: string[] = [];
  const { size, share, seed, base, fill, weights, weightsFrom, missing, seats, ratings } = r;
  if (!Number.isInteger(size) || (size as number) < 2 || (size as number) > FIELD_DRAW_MAX) out.push('its field draw has no valid size');
  if (typeof share !== 'number' || !(share >= 0 && share <= 1)) out.push('its field draw has no valid random share');
  if (!Number.isInteger(seed)) out.push('its field draw has no whole-number seed');
  if (typeof base !== 'string' || !base) out.push('its field draw does not say what named the base');
  if (fill !== 'top') out.push('its field draw has an unknown fill rule');
  if (weightsFrom !== 'showdown' && weightsFrom !== 'given') out.push('its field draw does not say where its weights came from');
  if (ratings !== undefined && typeof ratings !== 'string') out.push('its field draw names its ratings table wrongly');
  if (!isObj(weights) || Object.entries(weights).some(([p, w]) => normalizePill(p) !== p || typeof w !== 'number' || !(w >= 0))) out.push('its field draw has colour weights that are not pills with numbers of 0 or more');
  if (!Array.isArray(missing) || missing.some((p) => typeof p !== 'string' || !isObj(weights) || !(p in weights))) out.push('its field draw lists missing combinations that are not weighted');
  if (!Array.isArray(seats)) return [...out, 'its field draw lists no seats'];
  const names = Object.keys(ev.decks);
  if (seats.length !== size || seats.length !== names.length) out.push(`its field draw lists ${seats.length} seats for ${names.length} entrants (size ${String(size)})`);
  const seen = new Set<string>();
  let random = 0;
  seats.forEach((s, i) => {
    if (!isObj(s) || typeof s.name !== 'string' || !HOWS.includes(s.how as SeatHow) || typeof s.pill !== 'string') return void out.push(`its field draw's seat ${i + 1} is malformed`);
    if (seen.has(s.name)) out.push(`its field draw lists "${s.name}" twice`);
    seen.add(s.name);
    const d = ev.decks[s.name];
    if (!d) return void out.push(`its field draw's seat "${s.name}" is not an entrant`);
    if (comboOf(d.legends) !== s.pill) out.push(`its field draw gives "${s.name}" the pill ${s.pill}, its Legends are ${comboOf(d.legends)}`);
    if (s.how === 'random') {
      random++;
      if (isObj(weights) && !((weights[s.pill] as number) > 0)) out.push(`its field draw drew "${s.name}" (${s.pill}), a combination with no weight`);
    }
  });
  if (typeof size === 'number' && typeof share === 'number' && random !== randomSeatsOf(size, share)) out.push(`its field draw has ${random} random seats, ${randomSeatsOf(size, share)} for a share of ${share} of ${size}`);
  return out;
}

// ---------------------------------------------------------------- in words

export interface FieldDrawCounts {
  byHow: Record<SeatHow, number>;
  /** seats that are a second or later entry of a deck */
  copies: number;
  /** per colour pill: seats in all and by how they were filled, most first */
  byPill: { pill: string; seats: number; base: number; fill: number; random: number }[];
}

export function fieldDrawCounts(d: Pick<DrawnField<Drawable>, 'seats'>): FieldDrawCounts {
  const byHow: Record<SeatHow, number> = { base: 0, fill: 0, random: 0 };
  const pills = new Map<string, { pill: string; seats: number; base: number; fill: number; random: number }>();
  let copies = 0;
  for (const s of d.seats) {
    byHow[s.how]++;
    if (s.copyOf) copies++;
    const p = pills.get(s.pill) ?? { pill: s.pill, seats: 0, base: 0, fill: 0, random: 0 };
    p.seats++;
    p[s.how]++;
    pills.set(s.pill, p);
  }
  const byPill = [...pills.values()].sort((a, b) => b.seats - a.seats || (a.pill < b.pill ? -1 : 1));
  return { byHow, copies, byPill };
}

const HOW_WORDS: Record<SeatHow, string> = { base: 'new', fill: 'filled by power rating', random: 'drawn at random' };

/** The lines --show-field prints for one drawn field: the totals, the weights, the combinations and every seat. */
export function fieldDrawLines(d: DrawnField<Drawable>, o: { base: string; share: number; weightsFrom: 'showdown' | 'given'; showdownLists?: number }): string[] {
  const c = fieldDrawCounts(d);
  const out = [
    `${d.seats.length} seats: ${c.byHow.base} new (--field ${o.base}), ${c.byHow.fill} ${HOW_WORDS.fill}, ${c.byHow.random} ${HOW_WORDS.random} (share ${o.share}); ${c.copies} cop${c.copies === 1 ? 'y' : 'ies'} (a second or later entry of a deck)${c.copies ? ': a custom event, its games count for ratings and head-to-heads, never for titles' : ''}`,
  ];
  if (d.randomSeats > 0) {
    out.push(`Colour weights (${o.weightsFrom === 'showdown' ? `the colour pills of the library's ${o.showdownLists ?? '?'} Night City Showdown winning lists` : 'given'}): ${weightsText(d.weights)}`);
    if (d.missing.length) out.push(`No deck in the library for: ${d.missing.join(', ')} (never drawn)`);
  }
  out.push(`By colour combination: ${c.byPill.map((p) => `${p.pill} ${p.seats} (${(['base', 'fill', 'random'] as const).filter((h) => p[h]).map((h) => `${h === 'base' ? 'new' : h} ${p[h]}`).join(', ')})`).join('; ')}`);
  const w = String(d.seats.length).length;
  // a library name that already ends in its pill ("… (RRG)") is not given it twice
  d.seats.forEach((s, i) => out.push(`  ${String(i + 1).padStart(w)}. ${s.name}${(s.copyOf ?? s.name).endsWith(`(${s.pill})`) ? '' : ` (${s.pill})`}: ${HOW_WORDS[s.how]}${s.copyOf ? `, another entry of ${s.copyOf}` : ''}`));
  return out;
}
