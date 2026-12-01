// Records with hidden cards (docs/GAME_RECORD.md "Hidden cards"), and records as people type them. A record with `?` is
// not one game but every game that fits what was seen, so it is sampled: the game is played once under the record, each
// `?` dealt from what its deck list has left, and the result written as a full-information record that the strict replay
// (./replay.ts) must accept. The same record and seed give the same sample.
//
// How a `?` is dealt. Every hidden card is a slot with a name that does not change from one try to the next ("the third
// card p1 drew"). A free slot is dealt at random by the sample's seed, leaving in the deck the copies later lines need.
// When the record later names a card that has to have been one of the hidden ones (a card played, sold or discarded from
// a hand that does not hold it, a Legend called, a card taken from a look), one of the slots it can have been is picked at
// random and pinned to that card, and the game starts again from the beginning: that is the first pass, which collects the
// later sightings, and it ends when the whole record plays through. A deal that cannot be repaired is thrown away and
// dealt again, up to a limit; then one sentence says how far the furthest got.
//
// What a record with hidden cards need not say, because it depends on them: `no reaction` (asked only when the hand holds
// something to react with), and that an effect found nothing. `loose` reads a record as people type it (readLoose in
// ./loose.ts): it also lets draws, opening hands, Legends, dice, keeps and ends of turn go unwritten, takes a draw or a die
// written after the play it enabled, and takes the first of copies that differ. Everything supplied is an assumption with
// its line. Pure: no Node APIs, and the randomness is its own (the seed), never Math.random.
import { CARD_BY_ID } from '../../engine/cards';
import { other, type Game } from '../../engine/engine';
import { nextRandom } from '../../engine/rng';
import type { Agent, Decision, DeckList, Gig, Opt, PlayerId } from '../../engine/types';
import { decisionWhat, describeDecision, isRollIn, lineFits, optionTexts, seatName, shortEvent, type DescribedDecision } from './describe';
import { exportGame } from './exporter';
import type { ReadKind } from './instrument';
import { blankRule, cardName, eventText, hasUnknown, type CardRef, type DeckRef, type GameRecord, type MaybeCard, type RecordEvent, type RecordLine } from './notation';
import { answerKinds, layBlankEddies, readWords, replayRecord, type ReplayOptions } from './replay';

/** Samples of a record by default, and the most. */
export const DEFAULT_SAMPLES = 5;
export const MAX_SAMPLES = 9;
/** Deals tried for one sample before it is given up, and fresh starts (pins) within one deal. */
export const MAX_DEALS = 25;
const MAX_STARTS = 400;
/** pins moved within one deal */
const MAX_MOVES = 12;

/** Cards a deck that is not known may hold: a named assumption. `main` may repeat a card, which makes it likelier. */
export interface LikelyPool {
  name: string;
  legends: readonly string[];
  main: readonly string[];
}

export interface SampleOptions {
  seed: number;
  resolveDeck: ReplayOptions['resolveDeck'];
  /** what a deck written `?` (or a list with `?` in it) may hold; without it such a record is refused */
  pool?(seat: PlayerId): LikelyPool | null;
  /** read the record as people type it (see the file header) */
  loose?: boolean;
  /** deals to try (default MAX_DEALS) */
  deals?: number;
}

/** Something the record does not say and the reader supplied; `line` is the written line it belongs to or follows. */
export interface Assumption {
  line: number | null;
  text: string;
}

/** What was known of the deciding player's own hand at a decision: cards in it, of which dealt freely, and placed from a later sighting. */
export interface OwnHand {
  hand: number;
  dealt: number;
  later: number;
}

export interface Sample {
  seed: number;
  /** the full-information record: every line keeps the number and time of the line it came from */
  record: GameRecord;
  /** the canonical record, with `?` where the cards stayed hidden (the loose reader's result) */
  open: GameRecord;
  decks: [DeckList, DeckList];
  assumptions: Assumption[];
  /** per decision of the game other than payments and effect order, in order */
  own: OwnHand[];
  /** the record stops in mid-game */
  partial: boolean;
  deals: number;
  starts: number;
}

export type SampleResult = { ok: true; sample: Sample } | { ok: false; line: number | null; message: string };

// ------------------------------------------------------------------ the sampler's own randomness

/** A number in [0, 1) from the sample's seed and a name: adding a pin never moves another slot's deal. */
export function keyed(seed: number, key: string): number {
  let h = (seed ^ 0x9e3779b9) >>> 0;
  for (let i = 0; i < key.length; i++) h = Math.imul(h ^ key.charCodeAt(i), 16777619) >>> 0;
  h ^= h >>> 15;
  h = Math.imul(h, 2246822519) >>> 0;
  h ^= h >>> 13;
  h = Math.imul(h, 3266489917) >>> 0;
  h ^= h >>> 16;
  return (h >>> 0) / 2 ** 32;
}

// ------------------------------------------------------------------ a deck that is not known

const COPIES = 3;
const isLegendId = (id: string) => CARD_BY_ID[id]?.type === 'Legend';

/** The cards a record shows of a seat's deck: each Legend once, and of each other card as many copies as it played or sold (at most 3). */
export function sightings(rec: GameRecord, p: PlayerId): { legends: string[]; main: string[] } {
  const legends: string[] = [];
  const left = new Map<string, number>(); // copies that left the hand for good
  const seen = new Set<string>();
  const see = (c: MaybeCard | undefined, gone = false) => {
    if (!c || (c.who !== undefined && c.who !== p)) return;
    if (isLegendId(c.id)) {
      if (!legends.includes(c.id)) legends.push(c.id);
      return;
    }
    seen.add(c.id);
    if (gone) left.set(c.id, (left.get(c.id) ?? 0) + 1);
  };
  for (const { ev } of rec.lines) {
    if (!('p' in ev)) continue;
    if (ev.k === 'attack') {
      if (ev.p === p) see(ev.card);
      else if (ev.target !== 'gigs') see(ev.target);
      continue;
    }
    if (ev.p !== p) continue;
    if (ev.k === 'play' || ev.k === 'sell') see(ev.card, true);
    else if (ev.k === 'call' || ev.k === 'solo' || ev.k === 'block' || ev.k === 'use') see(ev.card);
    else if (ev.k === 'choose' && ev.verb === 'discards' && ev.what.c === 'card') see(ev.what.card, true);
    else if ('cards' in ev) for (const c of ev.cards) see(c);
  }
  const main = [...seen].flatMap((id) => Array<string>(Math.min(COPIES, Math.max(1, left.get(id) ?? 1))).fill(id));
  return { legends, main };
}

/** A deck list for a seat whose deck (or part of it) is not known: what was seen, filled up from the pool. */
function guessDeck(rec: GameRecord, p: PlayerId, pool: LikelyPool, seed: number): DeckList {
  const ref = rec.header.decks[p];
  const known = ref.kind === 'list' ? { legends: [...ref.legends], main: [...ref.main] } : { legends: [] as string[], main: [] as string[] };
  const seen = sightings(rec, p);
  for (const id of seen.legends) if (!known.legends.includes(id)) known.legends.push(id);
  const count = (xs: readonly string[], id: string) => xs.reduce((n, x) => n + (x === id ? 1 : 0), 0);
  for (const id of new Set(seen.main)) for (let n = count(known.main, id); n < count(seen.main, id); n++) known.main.push(id);
  const line = rec.lines.find((l) => l.ev.k === 'legends' && l.ev.p === p)?.ev;
  const wanted = line && line.k === 'legends' ? line.cards.length : 3;
  let draws = 0;
  const pick = <T>(xs: readonly T[]): T | undefined => xs[Math.floor(keyed(seed, `deck:${p}:${draws++}`) * xs.length)];
  while (known.legends.length < wanted) {
    const id = pick(pool.legends.filter((x) => !known.legends.includes(x)));
    if (!id) break;
    known.legends.push(id);
  }
  const ram: Record<string, number> = {};
  for (const id of known.legends) {
    const c = CARD_BY_ID[id];
    if (c) ram[c.color] = (ram[c.color] ?? 0) + c.ram;
  }
  const sealed = rec.header.format !== undefined && rec.header.format !== 'chooms';
  const size = Math.max(known.main.length, ref.kind === 'list' ? ref.main.length + (ref.unknown ?? 0) : sealed ? 30 : 40);
  while (known.main.length < size) {
    const id = pick(pool.main.filter((x) => (ram[CARD_BY_ID[x]?.color ?? ''] ?? 0) >= (CARD_BY_ID[x]?.ram ?? 99) && count(known.main, x) < COPIES));
    if (!id) break;
    known.main.push(id);
  }
  return { name: ref.kind === 'list' ? ref.name : `assumed (${pool.name})`, legends: known.legends, main: known.main, sideboard: [] };
}

// ------------------------------------------------------------------ one deal

/** The game has to start again with what was just learnt (a pin, a copy kept back, a line taken early). */
class Again extends Error {}
/** This deal does not fit the record. `sure`: no other deal would. */
class NoFit extends Error {
  constructor(
    readonly line: number | null,
    message: string,
    readonly sure = false,
  ) {
    super(message);
  }
}
/** The record ran out in mid-game: the lines so far are the record of part of a game. */
class RanOut extends Error {}

interface Slot {
  key: string;
  p: PlayerId;
  pinned: boolean;
  /** pinned by a draw line written later: not hidden, only written late */
  late: boolean;
}

/** What is known about one line of the sample. */
interface Meta {
  line: RecordLine | null;
  implied: boolean;
  /** which of its cards (or its card, or its die) stayed hidden */
  hidden: boolean[];
}

/** What a deal has learnt, kept when the game starts again. */
interface Learnt {
  /** slot → card, because a later line names it (or needs one like it), and that line */
  pins: Map<string, { id: string; line: number }>;
  /** line with a `?` → the slot taken for it */
  took: Map<number, { key: string; p: PlayerId }>;
  /** "line:slot" that a `?` is not to take */
  avoid: Set<string>;
  /** slot → card and the line that says so, for a draw written late */
  late: Map<string, { id: string; line: number }>;
  /** "seat:card" → copies to leave in the deck */
  keep: Map<string, number>;
  /** slots to deal differently: how often */
  bump: Map<string, number>;
  /** lines taken before their place */
  early: Set<number>;
  /** pins moved to another line so far */
  again: number;
  /** "slot:card" that cannot be */
  ban: Set<string>;
  /** die number → what it has to show */
  dice: Map<number, { value: number; sides: number }>;
}

const quote = (l: RecordLine) => `“${eventText(l.ev)}”`;
const saysAt = (l: RecordLine) => `Line ${l.line} says ${quote(l)}`;
const list = (xs: string[], max = 10) => (xs.length > max ? `${xs.slice(0, max).join(', ')} and ${xs.length - max} more` : xs.join(', '));
const READS: readonly RecordEvent['k'][] = ['hand', 'draw', 'mill', 'reveal', 'look', 'blank'];
const optUid = (o: Opt): number | undefined => o.uid ?? (o.action && 'uid' in o.action ? o.action.uid : undefined);

/** Does a line with `?` in it fit this option (a `?` fits any card)? */
function openFits(ev: RecordEvent, opt: RecordEvent): boolean {
  if (!hasUnknown(ev) || ev.k === 'roll') return lineFits(ev, opt);
  const x = structuredClone(ev) as unknown as Record<string, unknown>;
  const o = opt as unknown as Record<string, unknown>;
  for (const f of ['card', 'host', 'target', 'source']) if (x[f] === null && o[f] && o[f] !== 'gigs' && o[f] !== 'eddie') x[f] = o[f];
  if (ev.k === 'choose' && ev.what.c === 'card' && opt.k === 'choose' && opt.what.c === 'card') x.what = opt.what;
  return lineFits(x as unknown as RecordEvent, opt);
}

interface DealOutcome {
  record: GameRecord;
  open: GameRecord;
  assumptions: Assumption[];
  own: OwnHand[];
  partial: boolean;
  /** was anything dealt at random? (if not, another deal is the same) */
  random: boolean;
}

/** Play the record once under one deal. Throws Again, NoFit. */
async function playDeal(rec: GameRecord, decks: [DeckList, DeckList], seed: number, known: Learnt, o: { loose: boolean; onRandom(): void }): Promise<DealOutcome> {
  const loose = o.loose;
  const L = rec.lines.filter((l) => l.ev.k !== 'note');
  const anyUnknown = L.some((l) => hasUnknown(l.ev)) || rec.header.decks.some((d) => d.kind === 'unknown');
  const taken = L.map((_, i) => known.early.has(i));
  const assumptions: Assumption[] = [];
  const assume = (line: number | null, text: string) => assumptions.push({ line, text });
  const own: OwnHand[] = [];
  const slots = new Map<number, Slot>();
  const meta = new Map<RecordEvent, Meta>();
  let random = false;
  const rnd = (key: string) => {
    random = true;
    o.onRandom();
    return keyed(seed, `${key}#${known.bump.get(key) ?? 0}`);
  };
  let g!: Game;

  // ---- the cursor
  let cur = 0;
  let cardsUsed = 0;
  let rollChosen = -1; // the roll line whose die was chosen and whose result is still to come
  const peek = (): RecordLine | undefined => {
    while (cur < L.length && taken[cur]) cur++;
    return L[cur];
  };
  const take = (i = cur) => {
    taken[i] = true;
    cardsUsed = 0;
  };
  const lastLine = () => {
    for (let i = Math.min(cur, L.length) - 1; i >= 0; i--) if (!known.early.has(i)) return L[i]!.line;
    return null;
  };
  /** the lines of the turn being read, from the cursor to the next turn or result */
  const restOfTurn = (): number[] => {
    const out: number[] = [];
    for (let i = cur; i < L.length; i++) {
      const ev = L[i]!.ev;
      if (ev.k === 'result' || ev.k === 'end' || (ev.k === 'turn' && ev.turn !== g.s.turn)) break;
      if (!taken[i]) out.push(i);
    }
    return out;
  };
  const passConsumed = new Set<number>();
  /** `no reaction` lines this sample had no question for, and the event they follow */
  const unasked: { after: RecordEvent | null; line: RecordLine }[] = [];
  let lastWritten: RecordEvent | null = null;
  let passWritten: RecordLine | null = null;
  const passLines: RecordLine[] = []; // ends of turn read from the trace and not yet written
  let traceSeen = 0;
  const settle = () => {
    const s = g.s;
    const trace = s.trace ?? [];
    for (; traceSeen < trace.length; traceSeen++) {
      const e = trace[traceSeen]!;
      if (e.k !== 'turnEnd' || passConsumed.has(e.t)) continue;
      passConsumed.add(e.t);
      dropUnasked();
      const l = peek();
      if (l && l.ev.k === 'pass' && l.ev.p === e.p) {
        if (passWritten !== l) passLines.push(l);
        take();
      }
    }
    for (;;) {
      const l = peek();
      if (!l || l.ev.k !== 'turn') break;
      if (s.turn === l.ev.turn) {
        if (l.ev.p !== undefined && l.ev.p !== s.active) throw new NoFit(l.line, `${saysAt(l)}, but turn ${s.turn} is ${seatName(s.active)}'s.`, true);
        take();
        continue;
      }
      if (s.turn > l.ev.turn) throw new NoFit(l.line, `${saysAt(l)}, but the game is already in turn ${s.turn} there.`);
      break;
    }
  };
  /** `no reaction` where this sample's hand gave nothing to ask about */
  const dropUnasked = (d?: Decision) => {
    for (;;) {
      const l = peek();
      if (!l || l.ev.k !== 'noReaction' || (d && d.kind === 'reaction' && d.player === l.ev.p)) return;
      unasked.push({ after: lastWritten, line: l });
      take();
    }
  };

  // ---- slots
  const card = (u: number) => g.s.cards[u]!;
  /** hidden and free to be another card */
  const free = (u: number) => {
    const sl = slots.get(u);
    if (!sl || sl.pinned || sl.late) return false;
    const c = card(u);
    if (c.zone === 'legends') return !c.faceUp;
    return c.zone === 'hand' || c.zone === 'deck' || c.zone === 'eddies' || (c.zone === 'trash' && c.faceUp);
  };
  const learnt = (what: () => void): never => {
    what();
    throw new Again();
  };
  /** named by a line: no longer hidden, and the same in every later start of this deal */
  const named = (u: number, line: number) => {
    const sl = slots.get(u);
    if (!sl) return;
    if (!sl.pinned && !sl.late) known.pins.set(sl.key, { id: card(u).defId, line });
    slots.delete(u);
  };
  const keepBack = (p: PlayerId, id: string, line: number | null, message: string): never => {
    const k = `${p}:${id}`;
    const n = known.keep.get(k) ?? 0;
    if (n >= COPIES) throw new NoFit(line, message);
    return learnt(() => known.keep.set(k, n + 1));
  };
  /** a pin that cannot hold: the line that asked for it asks again, and another card is it */
  const unpin = (key: string, ban = false): never =>
    learnt(() => {
      const id = known.pins.get(key)?.id;
      known.pins.delete(key);
      known.again++;
      if (ban && id) known.ban.add(`${key}:${id}`);
    });
  /** copies of each card later lines need from p's deck */
  const wanted = (p: PlayerId, dealt: ReadonlySet<string>): Map<string, number> => {
    const need = new Map<string, number>();
    const add = (id: string, n = 1) => need.set(id, (need.get(id) ?? 0) + n);
    for (const [k, x] of known.pins) if (k.startsWith(`${p}:`) && !dealt.has(k)) add(x.id);
    for (const [k, x] of known.late) if (k.startsWith(`${p}:`) && !dealt.has(k)) add(x.id);
    for (const [k, n] of known.keep) if (k.startsWith(`${p}:`)) add(k.slice(2), n);
    for (let i = cur; i < L.length; i++) {
      const ev = L[i]!.ev;
      if (taken[i] || !('cards' in ev) || ev.p !== p || ev.k === 'legends' || !READS.includes(ev.k)) continue;
      ev.cards.forEach((c, j) => {
        if (c && (i !== cur || j >= cardsUsed)) add(c.id);
      });
    }
    return need;
  };
  const dealtKeys = new Set<string>();
  /** the card for a `?` slot, out of `uids` */
  const deal = (p: PlayerId, key: string, uids: readonly number[], where: RecordLine | null): number => {
    dealtKeys.add(key);
    const pin = (known.pins.get(key) ?? known.late.get(key))?.id;
    let u: number | undefined;
    if (pin !== undefined) {
      u = uids.find((x) => card(x).defId === pin);
      if (u === undefined) {
        const held = Object.values(g.s.cards).some((c) => c.owner === p && c.defId === pin && free(c.uid));
        const message = `${where ? saysAt(where) : 'The record'} needs ${seatName(p)} to have ${cardName(pin)} there, but every copy is already somewhere else.`;
        if (held) return keepBack(p, pin, where?.line ?? null, message);
        if (known.pins.has(key) && known.again < MAX_MOVES) return unpin(key);
        throw new NoFit(where?.line ?? null, message);
      }
    } else {
      const need = wanted(p, dealtKeys);
      const byId = new Map<string, number[]>();
      for (const x of uids) byId.set(card(x).defId, [...(byId.get(card(x).defId) ?? []), x]);
      let choices = [...byId.entries()].map(([id, xs]) => ({ xs, n: Math.max(0, xs.length - (need.get(id) ?? 0)) }));
      if (!choices.some((c) => c.n > 0)) choices = choices.map((c) => ({ ...c, n: c.xs.length }));
      choices.sort((a, b) => (card(a.xs[0]!).defId < card(b.xs[0]!).defId ? -1 : 1));
      const total = choices.reduce((a, c) => a + c.n, 0);
      let at = rnd(key) * total;
      const hit = choices.find((c) => (at -= c.n) < 0) ?? choices[choices.length - 1];
      u = hit?.xs[0];
      if (u === undefined) throw new NoFit(where?.line ?? null, `${seatName(p)}'s deck has no card left for a “?”.`);
    }
    slots.set(u, { key, p, pinned: known.pins.has(key), late: known.late.has(key) });
    return u;
  };

  // ---- the setup
  const setupLine = (k: 'legends' | 'hand' | 'blank', p: PlayerId): RecordLine | null => {
    for (let i = 0; i < L.length; i++) {
      const ev = L[i]!.ev;
      if (ev.k !== 'legends' && ev.k !== 'hand' && ev.k !== 'blank') return null;
      if (ev.k === k && ev.p === p) {
        taken[i] = true;
        return L[i]!;
      }
    }
    return null;
  };
  const setupMeta = new Map<string, Meta>();
  const setup = (game: Game) => {
    g = game;
    const s = g.s;
    const rule = blankRule(rec.header);
    for (const p of [0, 1] as PlayerId[]) {
      const ps = s.players[p];
      const ll = setupLine('legends', p);
      const bl = setupLine('blank', p);
      const hl = setupLine('hand', p);
      const must = (l: RecordLine | null, what: string, example: string) => {
        if (!l && !loose) throw new NoFit(null, `The record must give ${seatName(p)}'s ${what} (“${seatName(p)} ${example}: …”, with ? for what was not seen) before the game starts.`, true);
        if (!l) assume(null, `${seatName(p)}'s ${what} not written: read as hidden.`);
      };
      must(ll, 'Legends', 'legends');
      must(hl, 'opening hand', 'hand');
      const cardsOf = (l: RecordLine | null, n: number): MaybeCard[] => (l && 'cards' in l.ev ? l.ev.cards : Array<MaybeCard>(n).fill(null));
      // Legends
      const lc = cardsOf(ll, ps.legends.length);
      if (lc.length !== ps.legends.length && ll) throw new NoFit(ll.line, `${saysAt(ll)}, but ${seatName(p)}'s deck list has ${ps.legends.length} Legend${ps.legends.length === 1 ? '' : 's'}: write each of them, left to right, or ? for one not seen.`, true);
      const left = [...ps.legends];
      const laid: (number | null)[] = lc.map((c) => {
        if (!c) return null;
        const i = left.findIndex((u) => card(u).defId === c.id);
        if (i < 0) throw new NoFit(ll!.line, `${saysAt(ll!)}, but ${seatName(p)}'s deck list has no Legend ${cardName(c.id)}.`, true);
        return left.splice(i, 1)[0]!;
      });
      // pinned places first, so that a free one never takes a pinned Legend
      const keys = laid.map((_, i) => `${p}:l${i}`);
      for (const first of [true, false])
        laid.forEach((u, i) => {
          if (u !== null || known.pins.has(keys[i]!) !== first) return;
          const x = left.length === 1 ? left[0]! : deal(p, keys[i]!, left, ll);
          if (left.length === 1) slots.set(x, { key: keys[i]!, p, pinned: known.pins.has(keys[i]!), late: false });
          dealtKeys.add(keys[i]!);
          left.splice(left.indexOf(x), 1);
          laid[i] = x;
        });
      ps.legends = laid as number[];
      ps.legends.forEach((u, i) => (card(u).spent = p === s.first && (rule ? i < laid.length - 1 : i < 2)));
      setupMeta.set(`legends:${p}`, { line: ll, implied: !ll, hidden: lc.map((c) => c === null) });
      // blank Eddies and the hand
      const down = ps.eddies.filter((u) => card(u).blank);
      const all = [...ps.hand, ...ps.deck, ...down];
      if (bl && !down.length) throw new NoFit(bl.line, `${saysAt(bl)}, but ${seatName(p)} has no blank Eddies before the game.`, true);
      const place = (cs: MaybeCard[], l: RecordLine | null, key: (i: number) => string): number[] => {
        const out: (number | null)[] = cs.map((c) => {
          if (!c) return null;
          const i = all.findIndex((u) => card(u).defId === c.id);
          if (i < 0) throw new NoFit(l!.line, `${saysAt(l!)}, but ${seatName(p)}'s deck list has no ${cardName(c.id)} left.`, true);
          return all.splice(i, 1)[0]!;
        });
        return out.map((u, i) => {
          if (u !== null) return u;
          const x = deal(p, key(i), all, l);
          all.splice(all.indexOf(x), 1);
          return x;
        });
      };
      const hc = cardsOf(hl, ps.hand.length);
      if (hc.length !== ps.hand.length) throw new NoFit(hl!.line, `${saysAt(hl!)}, but an opening hand has ${ps.hand.length} cards, not ${hc.length}.`, true);
      const hand = place(hc, hl, (i) => `${p}:h${i}`);
      const bc = cardsOf(bl, down.length);
      if (bc.length !== down.length) throw new NoFit(bl!.line, `${saysAt(bl!)}, but ${seatName(p)} has ${down.length} blank Eddies, one for each missing Legend.`, true);
      const blanks = place(bc, bl, (i) => `${p}:b${i}`);
      for (const u of all) card(u).zone = 'deck';
      for (const u of hand) card(u).zone = 'hand';
      ps.hand = hand;
      ps.deck = all;
      if (down.length) {
        layBlankEddies(g, p, blanks);
        for (const u of all) card(u).zone = 'deck';
        setupMeta.set(`blank:${p}`, { line: bl, implied: !bl, hidden: bc.map((c) => c === null) });
      }
      setupMeta.set(`hand:${p}`, { line: hl, implied: !hl, hidden: hc.map((c) => c === null) });
    }
    while (cur < L.length && taken[cur]) cur++;
  };

  // ---- reads of the top of a deck
  const reads: [number, number] = [0, 0];
  let readMeta: Meta | null = null;
  let lastLook: { p: PlayerId; uids: number[]; turn: number } = { p: 0, uids: [], turn: -1 };
  /** draws supplied in this turn that no line has claimed yet */
  let owed: { p: PlayerId; turn: number; key: string }[] = [];
  const fitsRead = (ev: RecordEvent, p: PlayerId, kind: ReadKind): boolean => {
    if (!('p' in ev) || ev.p !== p) return false;
    if (kind === 'draw') return ev.k === (g.s.turn === 0 ? 'hand' : 'draw');
    if (kind === 'top' && blankNow(p)) return ev.k === 'blank';
    return ev.k === 'mill' || ev.k === 'reveal' || ev.k === 'look';
  };
  const blankNow = (p: PlayerId) => {
    const s = g.s;
    if (!s.blankEddies || s.phase !== 'start' || s.active !== p || s.turn > 2) return false;
    const legends = Object.values(s.cards).filter((c) => c.owner === p && g.isLegend(c)).length;
    return s.players[p].eddies.filter((u) => card(u).blank).length < 3 - legends;
  };
  const beforeRead = (p: PlayerId, kind: ReadKind, n: number, deck: number[]) => {
    settle();
    dropUnasked();
    const count = Math.min(kind === 'look' ? n : 1, deck.length);
    readMeta = { line: null, implied: true, hidden: [] };
    for (let t = 0; t < count; t++) {
      const key = `${p}:r${reads[p]++}`;
      const l = peek();
      let want: MaybeCard = null;
      let from: RecordLine | null = null;
      if (l && 'cards' in l.ev && fitsRead(l.ev, p, kind)) {
        want = l.ev.cards[cardsUsed++] ?? null;
        from = l;
        if (cardsUsed >= l.ev.cards.length) take();
      } else if (!l) throw new RanOut();
      else if (kind === 'top' && blankNow(p)) {
        // a blank Eddie is seen by nobody: its line may always be left out
      } else if (!loose) {
        throw new NoFit(l.line, `${saysAt(l)}, but here the engine ${readWords(kind, p, count)}; the record should say so (“?” for a card not seen).`);
      } else {
        if (kind === 'draw' && g.s.turn > 0) owed.push({ p, turn: g.s.turn, key });
        const late = known.late.get(key);
        const written = late ? (L.find((x) => x.line === late.line && x.ev.k === 'draw') ?? null) : null;
        if (written) {
          from = written;
          assume(written.line, `${quote(written)} is read before the play it enabled.`);
        } else assume(lastLine(), kind === 'draw' ? `${seatName(p)} draws a card (turn ${g.s.turn}) that is not written: read as hidden.` : `${seatName(p)} ${kind === 'look' ? 'looks at cards' : 'turns over a card'} from the deck (turn ${g.s.turn}) that is not written: read as hidden.`);
      }
      if (from && !readMeta.line) readMeta = { ...readMeta, line: from, implied: false };
      const pool = deck.slice(t);
      let u: number | undefined;
      if (want) {
        u = pool.find((x) => card(x).defId === want.id);
        if (u === undefined) {
          const message = `${saysAt(from!)}, but ${seatName(p)}'s deck holds no ${cardName(want.id)} there${decks[p].main.includes(want.id) ? '' : ` (${seatName(p)}'s deck list has none)`}.`;
          if (Object.values(g.s.cards).some((c) => c.owner === p && c.defId === want.id && c.zone !== 'deck' && free(c.uid))) keepBack(p, want.id, from!.line, message);
          const pinned = [...slots].find(([x, sl]) => sl.p === p && sl.pinned && known.pins.has(sl.key) && card(x).defId === want.id && card(x).zone === 'hand');
          if (pinned && known.again < MAX_MOVES) unpin(pinned[1].key);
          throw new NoFit(from!.line, message, !decks[p].main.includes(want.id));
        }
        slots.delete(u);
      } else {
        for (const x of pool) slots.delete(x); // a card back in the deck is nobody's any more
        u = deal(p, key, pool, from);
      }
      readMeta.hidden.push(!want && !known.late.has(key));
      const j = deck.indexOf(u, t);
      [deck[t], deck[j]] = [deck[j]!, deck[t]!];
    }
    if (kind === 'look') lastLook = { p, uids: deck.slice(0, count), turn: g.s.turn };
  };

  // ---- dice
  let dice = 0;
  const dieSlot = new Map<number, number>(); // Gig id → the number of the hidden roll that gave its value
  let rollEv: RecordEvent | null = null; // the roll-in event waiting for its result
  let dieMeta: Meta | null = null;
  const rng = (state: number): number => {
    let i = rollChosen;
    if (i < 0) {
      i = cur;
      while (L[i] && (taken[i] || ['turn', 'pass', 'noReaction'].includes(L[i]!.ev.k))) i++;
    }
    const ev = L[i]?.ev;
    const pin = known.dice.get(dice);
    const want = pin?.value ?? (ev?.k === 'roll' ? ev.value : null);
    const sides = pin?.sides ?? (ev?.k === 'roll' ? ev.sides : 0);
    if (want === null || !sides) return state;
    let pre = state;
    for (let k = 0; k < 100_000; k++) {
      const probe = { rng: pre };
      if (Math.floor(nextRandom(probe) * sides) === want - 1) return pre;
      pre = probe.rng;
    }
    return state;
  };
  const die = (gig: Gig, how: 'in' | 're') => {
    settle();
    dropUnasked();
    const n = dice++;
    const who = how === 'in' ? gig.owner : (gig.controller ?? gig.owner);
    const fits = (ev: RecordEvent) => ev.k === 'roll' && !!ev.re === (how === 're') && ev.p === who && ev.sides === gig.sides;
    peek();
    let i = rollChosen >= 0 ? rollChosen : cur;
    rollChosen = -1;
    if (!L[i] && !known.dice.has(n) && !rollEv) throw new RanOut();
    let late = false;
    if (!L[i] || !fits(L[i]!.ev)) {
      const j = loose ? restOfTurn().find((x) => fits(L[x]!.ev)) : undefined;
      if (j !== undefined) {
        i = j;
        late = true;
      } else if (loose || known.dice.has(n) || rollEv) {
        i = -1;
      } else {
        const l = peek();
        throw new NoFit(l?.line ?? null, `${l ? saysAt(l) : 'The record ends'}, but here the engine ${how === 'in' ? 'rolls in' : 'rerolls'} ${seatName(who)}'s d${gig.sides}; the record should give its result (? when it was not seen).`);
      }
    }
    const l = i >= 0 ? L[i]! : null;
    const value = l && l.ev.k === 'roll' ? l.ev.value : null;
    if (value !== null && value !== gig.value) {
      if (known.dice.has(n)) throw new NoFit(l!.line, `${saysAt(l!)}, but the die could not be made to show it.`);
      learnt(() => known.dice.set(n, { value, sides: gig.sides }));
    }
    if (l) {
      if (late) assume(l.line, `${quote(l)} is read at the point the die is rolled, earlier in the turn.`);
      if (i === cur) take();
      else taken[i] = true;
    } else if (value === null && !known.dice.has(n)) assume(lastLine(), `${seatName(who)}'s d${gig.sides} result (turn ${g.s.turn}) is not written: a roll was made up.`);
    if (value === null) {
      dieSlot.set(gig.id, n);
      if (!known.dice.has(n)) random = true;
      o.onRandom();
    } else dieSlot.delete(gig.id);
    dieMeta = { line: l, implied: !l, hidden: [value === null] };
    if (rollEv) {
      const m = meta.get(rollEv);
      if (m) meta.set(rollEv, { line: m.line ?? l, implied: m.implied && !l, hidden: [value === null] });
      rollEv = null;
    }
  };

  // ---- the decisions
  let ctx: Meta | null = null;
  const textOf = (dd: DescribedDecision) => list(optionTexts(dd));

  /** The record names card `id` for this decision and no option is it: which hidden card can it have been? */
  const mustBe = (l: RecordLine, ref: CardRef, d: Decision, message: string): never => {
    const s = g.s;
    const p = d.player;
    const id = ref.id;
    const inZone = (u: number) => ref.zone === undefined || card(u).zone === ref.zone;
    const hand = (q: PlayerId) => s.players[q].hand;
    const groups: (readonly number[])[] =
      l.ev.k === 'sell' || l.ev.k === 'play'
        ? [hand(p)]
        : l.ev.k === 'call'
          ? [s.players[p].legends]
          : l.ev.k === 'choose'
            ? l.ev.verb === 'discards'
              ? [hand(p)]
              : [d.options.flatMap((o2) => optUid(o2) ?? []), lastLook.p === p ? lastLook.uids : [], hand(p), s.players[p].trash, hand(other(p))]
            : [];
    for (const group of groups) {
      const cand = group.filter((u) => free(u) && inZone(u) && !known.ban.has(`${slots.get(u)!.key}:${id}`) && (card(u).zone === 'legends') === isLegendId(id));
      const sl = cand.length ? slots.get(cand[Math.floor(rnd(`pin:${l.line}`) * cand.length)]!)! : null;
      if (!sl) continue;
      if (group.some((u) => card(u).defId === id && l.ev.k !== 'choose')) break; // it is there, and the engine does not allow it
      const owner = sl.p;
      const copies = Object.values(s.cards).filter((c) => c.owner === owner && c.defId === id && (c.zone === 'deck' || free(c.uid)));
      if (!copies.length) continue;
      // a Legend trades places with the one it is; another card must not be held back by a hidden card elsewhere
      return learnt(() => known.pins.set(sl.key, { id, line: l.line }));
    }
    // every hidden card it can have been is taken: an earlier `?` of the same player may have been another card
    const took = [...known.took.entries()].filter(([line, t]) => t.p === p && line <= l.line && !known.avoid.has(`${line}:${t.key}`)).sort((a, b) => b[0] - a[0])[0];
    if (took && groups.length && !groups[0]!.some((u) => card(u).defId === id) && known.avoid.size < 12)
      learnt(() => {
        known.avoid.add(`${took[0]}:${took[1].key}`);
        known.took.delete(took[0]);
      });
    // or is already meant for another line: one whose line has passed (it was not the one
    // after all), else one whose line is still to come and finds another card then
    for (const group of groups.slice(0, 1)) {
      if (group.some((u) => card(u).defId === id)) break;
      const cand = group.flatMap((u) => {
        const sl = slots.get(u);
        const pin = sl && !sl.late && sl.p === p && (card(u).zone === 'legends') === isLegendId(id) && !card(u).faceUp ? known.pins.get(sl.key) : undefined;
        return sl && pin ? [{ key: sl.key, passed: pin.line < l.line }] : [];
      });
      const from = cand.some((c) => c.passed) ? cand.filter((c) => c.passed) : cand;
      const hit = known.again >= MAX_MOVES ? undefined : from[Math.floor(rnd(`again:${l.line}:${known.again++}`) * from.length)];
      if (hit) return learnt(() => known.pins.set(hit.key, { id, line: l.line }));
    }
    // a card that has to be in the deck (or another place) and that a hidden slot holds
    for (const owner of [p, other(p)]) {
      const held = Object.values(s.cards).find((c) => c.owner === owner && c.defId === id && free(c.uid) && c.zone !== 'deck');
      if (held && l.ev.k === 'choose' && !isLegendId(id)) return keepBack(owner, id, l.line, message);
    }
    throw new NoFit(l.line, message);
  };
  const anyCopy = (ev: RecordEvent): RecordEvent => {
    const x = structuredClone(ev);
    const ref = namedRef(x);
    if (ref) delete ref.n;
    return x;
  };
  const namedRef = (ev: RecordEvent): CardRef | null => {
    if (ev.k === 'choose') return ev.what.c === 'card' ? ev.what.card : null;
    if ('card' in ev && ev.card) return ev.card;
    return null;
  };
  /** deal the last look differently (an effect that has to have found, or not found, something in it) */
  const otherLook = (line: number | null, message: string): never =>
    redeal(lastLook.turn !== g.s.turn ? [] : lastLook.uids.flatMap((u) => (slots.has(u) && !known.pins.has(slots.get(u)!.key) ? [slots.get(u)!.key] : [])), line, message);
  /** deal p's hidden hand differently (an effect found a card in it that the record does not know of) */
  const otherHand = (p: PlayerId, line: number | null, message: string): never => {
    // a card meant for a later line that left the hand before it
    const early = [...slots].find(([u, sl]) => sl.p === p && (known.pins.get(sl.key)?.line ?? 0) > (line ?? 0) && !['hand', 'deck', 'legends', 'eddies'].includes(card(u).zone));
    if (early && known.again < MAX_MOVES) return unpin(early[1].key, true);
    return redeal([...slots.entries()].flatMap(([u, sl]) => (sl.p === p && !sl.late && !known.pins.has(sl.key) && !['deck', 'legends', 'eddies'].includes(card(u).zone) ? [sl.key] : [])), line, message);
  };
  const redeal = (keys: string[], line: number | null, message: string): never => {
    if (!keys.length) throw new NoFit(line, message);
    const n = Math.max(...keys.map((k) => known.bump.get(k) ?? 0)) + 1;
    if (n > 60) throw new NoFit(line, message);
    return learnt(() => keys.forEach((k) => known.bump.set(k, n)));
  };

  const answer = (d: Decision, dd: DescribedDecision, k: number, l: RecordLine | null, hidden = false): number => {
    if (l) {
      if (l.ev.k === 'roll') rollChosen = L.indexOf(l);
      else take(L.indexOf(l));
      if (l.ev.k === 'pass') passConsumed.add(g.s.turn);
      const o2 = d.options[k]!;
      const u = optUid(o2);
      if (u !== undefined && !hidden && namedRef(l.ev)) named(u, l.line);
      const sl = u !== undefined && hidden ? slots.get(u) : undefined;
      if (sl) known.took.set(l.line, { key: sl.key, p: d.player });
    } else if (dd.full[k]?.k === 'pass') passConsumed.add(g.s.turn);
    ctx = { line: l, implied: !l, hidden: [hidden] };
    return k;
  };

  /** a decision the next line does not answer */
  const unwritten = (d: Decision, dd: DescribedDecision, l: RecordLine): number => {
    const p = d.player;
    const what = decisionWhat(g, d);
    const at = (pred: (ev: RecordEvent) => boolean) => dd.full.findIndex(pred);
    if (d.kind === 'reaction') {
      const k = at((e) => e.k === 'noReaction');
      if (k >= 0) {
        if (!anyUnknown) assume(lastLine(), `${seatName(p)} does not react (not written).`);
        return answer(d, dd, k, null);
      }
    }
    if (d.kind === 'action') {
      const k = at((e) => e.k === 'pass');
      const over = l.ev.k === 'turn' || l.ev.k === 'result' || (loose && 'p' in l.ev && l.ev.p !== p);
      if (k >= 0 && over) {
        assume(lastLine(), `${seatName(p)} ends turn ${g.s.turn} (not written).`);
        return answer(d, dd, k, null);
      }
    }
    if (loose && d.kind === 'yesno' && d.tag === 'mulligan') {
      const k = at((e) => e.k === 'mulligan' && !e.yes);
      assume(lastLine(), `${seatName(p)} keeps the opening hand (not written).`);
      return answer(d, dd, k, null);
    }
    if (loose && isRollIn(d)) {
      const rest = restOfTurn();
      const j = rest.find((i) => {
        const ev = L[i]!.ev;
        return ev.k === 'roll' && !ev.re && dd.full.some((e) => openFits(ev, e));
      });
      if (j !== undefined) {
        const k = at((e) => openFits(L[j]!.ev, e));
        assume(L[j]!.line, `${quote(L[j]!)} is read at the start of the turn.`);
        rollChosen = j;
        ctx = { line: L[j]!, implied: false, hidden: [false] };
        return k;
      }
      // a die of this size that a later line shows
      const later = L.slice(cur).flatMap((x) => (x.ev.k === 'choose' && x.ev.what.c === 'gig' && (x.ev.what.gig.owner ?? p) === p ? [x.ev.what.gig.sides] : []));
      const k = Math.max(0, at((e) => e.k === 'roll' && later.includes(e.sides)));
      assume(lastLine(), `Which die ${seatName(p)} rolls in (turn ${g.s.turn}) is not written: ${optionTexts(dd)[k] ?? 'the first'} assumed.`);
      return answer(d, dd, k, null);
    }
    // a choice: nothing found, nothing taken
    if (d.kind !== 'action' && d.kind !== 'reaction' && !isRollIn(d)) {
      const none = at((e) => e.k === 'choose' && (e.what.c === 'none' || e.what.c === 'no'));
      const hiddenHere =
        (d.kind === 'yesno' && g.s.players[p].hand.some((u) => slots.has(u))) ||
        d.options.some((o2) => {
          const u = optUid(o2);
          return u !== undefined && slots.has(u);
        });
      if (none >= 0 && (hiddenHere || loose)) {
        assume(lastLine(), `${seatName(p)} to ${what}: nothing written, read as ${optionTexts(dd)[none] ? 'none' : 'no'}.`);
        return answer(d, dd, none, null);
      }
      const uids = d.options.map(optUid);
      if (uids.length && uids.every((u) => u !== undefined && lastLook.uids.includes(u))) otherLook(l.line, `${saysAt(l)}, but here the engine asks ${seatName(p)} to ${what}.`);
      if (loose && hiddenHere) {
        const open = d.options.flatMap((o2, k) => {
          const u = optUid(o2);
          return u !== undefined && slots.has(u) && free(u) ? [k] : [];
        });
        if (open.length) {
          const k = open[Math.floor(rnd(`pick:${lastLine()}:${own.length}`) * open.length)]!;
          assume(lastLine(), `${seatName(p)} to ${what}: not written, a hidden card was picked.`);
          return answer(d, dd, k, null, true);
        }
      }
    }
    const message = `${saysAt(l)}, but here the engine asks ${seatName(p)} to ${what}; the options are: ${textOf(dd)}.`;
    if (d.kind === 'action' || d.kind === 'reaction' || isRollIn(d)) throw new NoFit(l.line, message);
    return lastLook.turn === g.s.turn && lastLook.p === p ? otherLook(l.line, message) : otherHand(p, l.line, message);
  };

  const decide = (d: Decision): number => {
    settle();
    const dd = describeDecision(g, d);
    dropUnasked(d);
    const p = d.player;
    if (d.kind !== 'pay' && d.kind !== 'order') {
      const hand = g.s.players[p].hand;
      const hid = hand.filter((u) => slots.has(u) && !slots.get(u)!.late);
      const later = hid.filter((u) => slots.get(u)!.pinned).length;
      own.push({ hand: hand.length, dealt: hid.length - later, later });
    }
    const kinds = answerKinds(d);
    const fitsHere = (x: RecordLine | undefined): x is RecordLine => !!x && kinds.includes(x.ev.k) && 'p' in x.ev && x.ev.p === p && !(x.ev.k === 'roll' && (x.ev.re || rollChosen >= 0));
    for (;;) {
      const l = peek();
      if (l && l.ev.k === 'end') {
        take();
        const ev = l.ev;
        if (ev.how === 'abandoned') g.endGame('tie', 'abandoned');
        const q = ev.p ?? p;
        g.endGame(other(q), ev.how === 'concedes' ? `${seatName(q)} conceded` : `${seatName(q)} ran out of time`);
      }
      let opts = fitsHere(l) ? dd.full.flatMap((e, k) => (openFits(l.ev, e) ? [k] : [])) : [];
      // which copy in a hand ([2], the order its cards came in) says nothing where the hand holds hidden cards
      if (!opts.length && fitsHere(l) && namedRef(l.ev)?.n !== undefined && g.s.players[p].hand.some((x) => slots.has(x))) opts = dd.full.flatMap((e, k) => (openFits(anyCopy(l.ev), e) ? [k] : []));
      // the one option is a hidden card that would be shown, and the record shows none
      const only = d.options.length === 1 && d.kind !== 'pay' && d.kind !== 'order' && !opts.length ? optUid(d.options[0]!) : undefined;
      if (only !== undefined && !loose && free(only) && card(only).zone === 'hand') otherHand(p, l?.line ?? null, `The engine asks ${seatName(p)} to ${decisionWhat(g, d)}, and the record does not show it.`);
      if (d.kind === 'pay' || d.kind === 'order' || d.options.length === 1) return answer(d, dd, opts[0] ?? 0, opts.length ? l! : null, opts.length > 0 && !!l && hasUnknown(l.ev) && l.ev.k !== 'roll');
      if (!l) throw new RanOut();
      if (fitsHere(l)) {
        if (opts.length) return answer(d, dd, pickOf(d, dd, l, opts), l, hasUnknown(l.ev) && l.ev.k !== 'roll');
        // a choice the record does not know of (an effect that found something in this sample only): the line is for later
        const ev = l.ev;
        const otherKind = ev.k === 'choose' && !dd.full.some((e) => e.k === 'choose' && e.what.c === ev.what.c && e.verb === ev.verb);
        if (!otherKind) noOption(d, dd, l);
      }
      // a draw written after the play it enabled: it was the draw supplied earlier in the turn
      if (loose && l.ev.k === 'draw') {
        const ev = l.ev;
        const turn = g.s.turn;
        const mine = owed.filter((x) => x.p === ev.p && x.turn === turn && !known.late.has(x.key));
        if (mine.length >= ev.cards.length) {
          const i = cur;
          learnt(() => {
            known.pins.clear();
            known.early.add(i);
            ev.cards.forEach((c, j) => {
              if (c) known.late.set(mine[j]!.key, { id: c.id, line: l.line });
            });
          });
        }
      }
      // a choice that comes up only when the hand (or the cards looked at) holds the card named: one of them has to be it
      if (l.ev.k === 'choose' && l.ev.what.c === 'card' && l.ev.what.card) {
        const id = l.ev.what.card.id;
        const shown = Object.values(g.s.cards).some((c) => c.defId === id && (c.zone === 'field' || c.zone === 'trash' || (c.zone === 'legends' && c.faceUp)));
        const there = [...g.s.players[l.ev.p].hand, ...(lastLook.p === l.ev.p ? lastLook.uids : [])];
        const fromHidden = l.ev.verb === 'discards' || (lastLook.p === l.ev.p && lastLook.turn === g.s.turn) || !shown;
        if (fromHidden && !there.some((x) => card(x).defId === id)) mustBe(l, l.ev.what.card, { ...d, player: l.ev.p, options: [] }, `${saysAt(l)}, but no such choice comes up there.`);
      }
      // “yes” to an effect that asks only when the hand holds what it costs: the discards that follow say what that was
      if (l.ev.k === 'choose' && l.ev.what.c === 'yes') {
        const q = l.ev.p;
        const left = g.s.players[q].hand.map((x) => card(x).defId);
        for (let i = cur + 1; i < L.length; i++) {
          const x = L[i]!;
          if (x.ev.k !== 'choose' || x.ev.p !== q || x.ev.verb !== 'discards' || x.ev.what.c !== 'card' || !x.ev.what.card) break;
          const j = left.indexOf(x.ev.what.card.id);
          if (j < 0) mustBe(x, x.ev.what.card, { ...d, player: q, options: [] }, `${saysAt(l)}, but no such choice comes up there.`);
          left.splice(j, 1);
        }
      }
      // a choice the engine made by itself
      if (l.ev.k === 'choose' && (l.ev.what.c === 'card' || l.ev.what.c === 'none' || l.ev.what.c === 'no')) {
        if (l.ev.what.c === 'card' && l.ev.what.card === null && lastLook.p === l.ev.p && lastLook.uids.some((u) => slots.has(u))) otherLook(l.line, `${saysAt(l)}, but no such choice comes up there.`);
        if (l.ev.what.c !== 'card' || loose) {
          if (loose) assume(l.line, `${quote(l)} answers nothing the game asks there: left out.`);
          take();
          continue;
        }
      }
      return unwritten(d, dd, l);
    }
  };
  const namedLater = (p: PlayerId, id: string) =>
    L.some((x, i) => {
      if (i <= cur || taken[i] || !('p' in x.ev) || x.ev.p !== p) return false;
      return (x.ev.k === 'play' || x.ev.k === 'sell' || (x.ev.k === 'choose' && x.ev.verb === 'discards')) && namedRef(x.ev)?.id === id;
    });
  /** several options fit: a card already known or placed, then one still hidden; copies that differ only when loose */
  const pickOf = (d: Decision, dd: DescribedDecision, l: RecordLine, opts: number[]): number => {
    const u = (k: number) => optUid(d.options[k]!);
    if (hasUnknown(l.ev)) {
      const may = (k: number) => !known.avoid.has(`${l.line}:${slots.get(u(k) ?? -1)?.key ?? ''}`);
      const hid = opts.filter((k) => {
        const x = u(k);
        return x !== undefined && free(x) && may(k);
      });
      // taken from a look: the card a later line names, when one of them is; sold: one that no later line names
      const placed = opts.filter((k) => slots.get(u(k) ?? -1)?.pinned);
      const before = known.took.get(l.line)?.key;
      const again = before === undefined ? undefined : opts.find((k) => slots.get(u(k) ?? -1)?.key === before && may(k));
      if (again !== undefined && (l.ev.k !== 'sell' || (known.pins.get(before!)?.line ?? l.line) <= l.line)) return again;
      // a card the record has shown in that hand is as likely, unless a later line of this player names it
      const seen = opts.filter((k) => {
        const x = u(k);
        return x !== undefined && !slots.has(x) && !namedLater(d.player, card(x).defId);
      });
      const from = l.ev.k === 'choose' && placed.length ? placed : hid.length + seen.length ? [...hid, ...seen] : opts;
      if (!hid.length && !seen.length && l.ev.k === 'sell') sellable(d, l);
      return from[Math.floor(rnd(`any:${l.line}`) * from.length)]!;
    }
    const sure = opts.filter((k) => {
      const x = u(k);
      return x === undefined || !free(x);
    });
    if (sure.length) opts = sure;
    const same = opts.every((k) => dd.sigs[k] === dd.sigs[opts[0]!]);
    if (!same) {
      if (!loose) {
        const texts = [...new Set(opts.map((k) => eventText(shortEvent(dd, k)).replace(/^p[12] /, '')))];
        throw new NoFit(l.line, `${saysAt(l)}, which fits more than one option that are not the same: ${list(texts)}; say whose it is (p1's, p2's), where it is (from hand, from trash...) or which copy ([n], counted in the order of its zone).`, !anyUnknown);
      }
      assume(l.line, `${quote(l)} fits more than one copy; the first in the order of its zone is taken.`);
      return opts[0]!;
    }
    return opts[0]!;
  };
  /** `sells ?` with no hidden card that can be sold: one of them is made a card that can */
  const sellable = (d: Decision, l: RecordLine): void => {
    const p = d.player;
    const cand = g.s.players[p].hand.filter(free);
    if (!cand.length) return;
    const ids = [...new Set(Object.values(g.s.cards).filter((c) => c.owner === p && CARD_BY_ID[c.defId]?.sellable && !isLegendId(c.defId) && (c.zone === 'deck' || free(c.uid))).map((c) => c.defId))].sort();
    if (!ids.length) return;
    const key = slots.get(cand[Math.floor(rnd(`sell:${l.line}`) * cand.length)]!)!.key;
    learnt(() => {
      known.pins.set(key, { id: ids[Math.floor(rnd(`sold:${l.line}`) * ids.length)]!, line: l.line });
      known.took.set(l.line, { key, p });
    });
  };
  const noOption = (d: Decision, dd: DescribedDecision, l: RecordLine): void => {
    const what = decisionWhat(g, d);
    const message = `${saysAt(l)}, but that is not one of the options here (turn ${g.s.turn}, ${seatName(d.player)} to ${what}): ${textOf(dd)}.`;
    const ev = l.ev;
    if (ev.k === 'sell' && ev.card === null) sellable(d, l);
    // a die whose result was hidden, named with its value
    if (ev.k === 'choose' && ev.what.c === 'gig' && ev.what.gig.value !== undefined) {
      const ref = ev.what.gig;
      for (const o2 of d.options) {
        const gig = o2.gig !== undefined ? g.s.gigs[o2.gig] : undefined;
        if (!gig || gig.sides !== ref.sides || (ref.owner !== undefined && gig.owner !== ref.owner)) continue;
        const n = dieSlot.get(gig.id);
        if (n === undefined || known.dice.has(n)) continue;
        learnt(() => known.dice.set(n, { value: ref.value!, sides: gig.sides }));
      }
    }
    const ref = namedRef(ev);
    if (ref) mustBe(l, ref, d, message);
    throw new NoFit(l.line, message, !random && !anyUnknown);
  };

  const choosesPayment = [false, false];
  const choosesOrder = [false, false];
  for (const l of L) {
    if (l.ev.k === 'pay') choosesPayment[l.ev.p] = true;
    if (l.ev.k === 'order') choosesOrder[l.ev.p] = true;
  }
  const agent = (seat: PlayerId): Agent => {
    const a: Agent = { name: `record ${seatName(seat)}`, decide: async (_g: Game, d: Decision) => [decide(d)] };
    if (choosesPayment[seat]) a.choosesPayment = true;
    if (choosesOrder[seat]) a.choosesOrder = true;
    return a;
  };

  // ---- where each written line came from
  const wrote = (ev: RecordEvent) => {
    let m: Meta | null = null;
    if ((ev.k === 'legends' || ev.k === 'hand' || ev.k === 'blank') && setupMeta.has(`${ev.k}:${ev.p}`)) {
      m = setupMeta.get(`${ev.k}:${ev.p}`)!;
      setupMeta.delete(`${ev.k}:${ev.p}`);
    } else if (ev.k === 'turn') {
      const l = L.find((x) => x.ev.k === 'turn' && x.ev.turn === ev.turn) ?? null;
      m = { line: l, implied: !l, hidden: [] };
    } else if (ev.k === 'pass' && !ctx) {
      if (!passLines.length) dropUnasked();
      const l = passLines.shift() ?? L.slice(cur).find((_, i) => !taken[cur + i]);
      if (l?.ev.k === 'pass') passWritten = l;
      m = l && l.ev.k === 'pass' && l.ev.p === ev.p ? { line: l, implied: false, hidden: [] } : { line: null, implied: true, hidden: [] };
    } else if (ev.k === 'result' || ev.k === 'end') {
      const l = L.find((x) => x.ev.k === ev.k) ?? null;
      m = { line: l, implied: !l, hidden: [] };
    } else if (READS.includes(ev.k)) m = readMeta;
    else if (ev.k === 'roll' && !ctx) m = dieMeta;
    else {
      m = ctx;
      ctx = null;
      if (ev.k === 'roll') rollEv = ev;
    }
    meta.set(ev, m ?? { line: null, implied: true, hidden: [] });
    lineAfter.set(ev, lastLine());
    lastWritten = ev;
  };
  const lineAfter = new Map<RecordEvent, number | null>();

  let ranOut = false;
  const ex = await exportGame({
    decks,
    agents: [agent(0), agent(1)],
    seed: Math.floor(keyed(seed, 'game') * 2 ** 31),
    first: rec.header.first!,
    ...(rec.header.maxTurns !== undefined ? { maxTurns: rec.header.maxTurns } : {}),
    ...(blankRule(rec.header) ? { blankEddies: blankRule(rec.header)! } : {}),
    steer: {
      setup,
      rng,
      beforeRead,
      die,
      wrote,
      ends: (e) => {
        ranOut = e instanceof RanOut;
        return ranOut;
      },
    },
  });
  if (ranOut && L.some((l) => l.ev.k === 'result')) throw new NoFit(null, 'The record gives a result, but its lines stop before the game is over.');
  if (!ranOut) {
    settle();
    dropUnasked();
    const l = peek();
    const s = ex.state;
    const end = `the game ended at turn ${s.turn} with ${s.winner === null || s.winner === 'tie' ? 'a draw' : `a win for ${seatName(s.winner)}`}`;
    if (l && l.ev.k === 'result') {
      if ((l.ev.winner === 'tie' ? 'tie' : l.ev.winner) !== (s.winner ?? 'tie')) throw new NoFit(l.line, `${saysAt(l)}, but ${end}.`);
    } else if (l) throw new NoFit(l.line, `The record goes on, but ${end}: line ${l.line} says ${quote(l)}.`);
  }

  // ---- the full record and the canonical one
  const toLine = (ev: RecordEvent, m: Meta): RecordLine => {
    const out: RecordLine = { line: m.line?.line ?? lineAfter.get(ev) ?? 0, ev };
    if (m.line?.time !== undefined) out.time = m.line.time;
    if (m.line?.comment !== undefined) out.comment = m.line.comment;
    if (m.implied) out.implied = true;
    return out;
  };
  const full: RecordLine[] = [];
  const open: RecordLine[] = [];
  let last: RecordEvent | null = null;
  const flush = () => open.push(...unasked.filter((x) => last && x.after === last).map((x) => x.line));
  const stillOpen = [...meta.values()].some((m) => m.hidden.some(Boolean));
  for (const { ev } of ex.record.lines) {
    flush();
    last = ev;
    const m = meta.get(ev) ?? { line: null, implied: true, hidden: [] };
    const fl = toLine(ev, m);
    full.push(fl);
    if (m.implied && (ev.k === 'noReaction' || ev.k === 'choose') && stillOpen) continue;
    const hid = m.hidden.some(Boolean) ? hideIn(ev, m.hidden) : ev;
    const prev = open[open.length - 1];
    // the cards of one written line, read one by one
    if (prev && m.line && prev.line === m.line.line && prev.ev.k === hid.k && 'cards' in hid && 'cards' in prev.ev) {
      prev.ev = { ...prev.ev, cards: [...prev.ev.cards, ...hid.cards] };
      continue;
    }
    const ol: RecordLine = { ...fl, ev: hid };
    if (m.implied && ol.comment === undefined) ol.comment = 'not written, assumed';
    open.push(ol);
  }
  flush();
  if (ranOut) while (open.length && open[open.length - 1]!.implied) open.pop();
  const deckRefs = rec.header.decks;
  const header = { ...rec.header };
  const fullDecks = deckRefs.map((r, p): DeckRef => (r.kind === 'unknown' || (r.kind === 'list' && r.unknown) ? { kind: 'list', name: decks[p]!.name, legends: [...decks[p]!.legends], main: [...decks[p]!.main] } : r)) as [DeckRef, DeckRef];
  return { record: { header: { ...header, decks: fullDecks }, lines: full }, open: { header, lines: open }, assumptions, own, partial: ranOut, random };
}

/** An event with its hidden cards (or die) as `?`. */
function hideIn(ev: RecordEvent, hidden: readonly boolean[]): RecordEvent {
  if ('cards' in ev) return { ...ev, cards: ev.cards.map((c, i) => (hidden[i] ? null : c)) };
  if (!hidden[0]) return ev;
  if (ev.k === 'roll') return { ...ev, value: null };
  if (ev.k === 'choose') return ev.what.c === 'card' ? { ...ev, what: { c: 'card', card: null } } : ev;
  if (ev.k === 'sell' || ev.k === 'call' || ev.k === 'play') return { ...ev, card: null };
  return ev;
}

// ------------------------------------------------------------------ samples

/** Lines that hide a card every player at the table saw: nothing to sample from. */
const PUBLIC_KINDS: readonly RecordEvent['k'][] = ['play', 'solo', 'block', 'use', 'attack'];

/** Why a record cannot be sampled at all, in one sentence, or null. */
export function sampleRefusal(rec: GameRecord, o: Pick<SampleOptions, 'pool'>): { line: number | null; message: string } | null {
  if (rec.header.first === null) return { line: null, message: 'The header does not say who goes first (“first: ?”); write it, it decides the whole game.' };
  for (const p of [0, 1] as PlayerId[]) {
    const d = rec.header.decks[p];
    if ((d.kind === 'unknown' || (d.kind === 'list' && d.unknown)) && !o.pool?.(p)) return { line: null, message: `The header does not say ${seatName(p)}'s whole deck, and no pool of likely cards was named for it.` };
  }
  for (const l of rec.lines)
    if (hasUnknown(l.ev) && PUBLIC_KINDS.includes(l.ev.k)) return { line: l.line, message: `${saysAt(l)}, but both players see that card: write its name (only hands, draws, looks, sold cards, Legends not yet called, discards and dice may be ?).` };
  return null;
}

/** One sample of a record (see the file header). */
export async function sampleRecord(rec: GameRecord, o: SampleOptions): Promise<SampleResult> {
  const no = sampleRefusal(rec, o);
  if (no) return { ok: false, ...no };
  const max = o.deals ?? MAX_DEALS;
  let furthest: { line: number | null; message: string } = { line: null, message: 'The record does not play.' };
  let starts = 0;
  for (let k = 0; k < max; k++) {
    const seed = Math.floor(keyed(o.seed, `deal:${k}`) * 2 ** 31);
    const decks: DeckList[] = [];
    for (const p of [0, 1] as PlayerId[]) {
      const ref = rec.header.decks[p];
      const d = ref.kind === 'unknown' || (ref.kind === 'list' && ref.unknown) ? guessDeck(rec, p, o.pool!(p)!, seed) : o.resolveDeck(ref, p);
      if (typeof d === 'string') return { ok: false, line: null, message: d };
      decks.push(d);
    }
    const guessed = rec.header.decks.some((d) => d.kind === 'unknown' || (d.kind === 'list' && d.unknown));
    const learnt: Learnt = { pins: new Map(), took: new Map(), avoid: new Set(), late: new Map(), keep: new Map(), bump: new Map(), early: new Set(), again: 0, ban: new Set(), dice: new Map() };
    let random = guessed;
    for (let n = 0; n < MAX_STARTS; n++) {
      starts++;
      try {
        const r = await playDeal(rec, decks as [DeckList, DeckList], seed, learnt, {
          loose: !!o.loose,
          onRandom: () => {
            random = true;
          },
        });
        // strict: the full record must replay by itself, from another seed
        const check = await replayRecord(r.record, { seed: seed ^ 0x5bd1e995, resolveDeck: o.resolveDeck });
        if (!check.ok && !(r.partial && check.stop?.ranOut)) throw new NoFit(check.stop?.line ?? null, check.stop?.message ?? 'The sample does not replay.');
        const assumptions = [...guessWords(rec, o), ...r.assumptions];
        return { ok: true, sample: { seed: o.seed, record: r.record, open: r.open, decks: decks as [DeckList, DeckList], assumptions, own: r.own, partial: r.partial, deals: k + 1, starts } };
      } catch (e) {
        if (e instanceof Again) continue;
        if (!(e instanceof NoFit)) throw e;
        if (e.sure) return { ok: false, line: e.line, message: e.message };
        if ((e.line ?? 0) >= (furthest.line ?? 0)) furthest = { line: e.line, message: e.message };
        break;
      }
    }
    if (!random) return { ok: false, ...furthest };
  }
  return { ok: false, line: furthest.line, message: `No deal of the hidden cards fits the record (${max} tried). The furthest one stopped: ${furthest.message}` };
}

function guessWords(rec: GameRecord, o: SampleOptions): Assumption[] {
  return ([0, 1] as PlayerId[]).flatMap((p) => {
    const d = rec.header.decks[p];
    if (d.kind !== 'unknown' && !(d.kind === 'list' && d.unknown)) return [];
    return [{ line: null, text: `${seatName(p)}'s deck is not ${d.kind === 'unknown' ? '' : 'wholly '}known: the cards the record shows, filled up from ${o.pool!(p)!.name}, differently in each sample.` }];
  });
}

/** Seeds of `n` samples from a base seed. */
export const sampleSeeds = (seed: number, n: number): number[] => Array.from({ length: n }, (_, k) => seed + k);

/** Several samples; stops at the first that cannot be dealt. */
export async function sampleRecords(rec: GameRecord, o: Omit<SampleOptions, 'seed'>, seeds: readonly number[]): Promise<{ samples: Sample[]; failed: { seed: number; line: number | null; message: string } | null }> {
  const samples: Sample[] = [];
  for (const seed of seeds) {
    const r = await sampleRecord(rec, { ...o, seed });
    if (!r.ok) return { samples, failed: { seed, line: r.line, message: r.message } };
    samples.push(r.sample);
  }
  return { samples, failed: null };
}

/** Does a record need sampling (a `?` in a line, or a deck that is not wholly known)? */
export const needsSampling = (rec: GameRecord): boolean => rec.lines.some((l) => hasUnknown(l.ev)) || rec.header.decks.some((d) => d.kind === 'unknown' || (d.kind === 'list' && !!d.unknown));
