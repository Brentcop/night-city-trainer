// A game from cyberpunk-tcg-sim.online as a game record (docs/GAME_RECORD.md "A game from cyberpunk-tcg-sim.online").
// The other site's replay file (./simFile.ts) gives, for each action, a label, its log lines and the public board after
// it; this file plays the same game in our engine alongside it and writes what our engine did as a record (./notation.ts),
// with `?` wherever the file hides something (the rival's hand and draws, their Legends never called). Pure: no Node
// APIs, no network; the page and `npm run record -- import-sim` share it.
//
// How a decision is answered:
//  - a main-phase action, the mulligan, the die to roll in: from the file's label and log ("Played X", "sold X into
//    Eddies", "declared X against Y", "rolled d8 for 3"); an ability ("Resolved an action" where a main action would be)
//    is any ability of the card the log says was used;
//  - every choice inside an effect (a target, a mode, a Gig, yes or no, which of two of a player's own effects first,
//    a reaction): by the board. At the main-phase action the game is copied and the action played out in the copy with
//    each answer in turn (depth first, the answers the log hints at first: a card or a Gig it names), up to the player's
//    next main-phase action; the answers whose board (zones by card, spent cards, Gigs by size, value and owner, the
//    counts of hands and decks, and the file's own player's hand by card) equals the file's board after one of the
//    frames of that action are the ones taken, the latest such frame first. Our engine asks some things the other site
//    does not show (an ability's optional part, an order of effects); they are answered the same way, so the board stays
//    the file's;
//  - payments: the sources that leave the same Eddies and Legends spent as the file shows;
//  - dice: our engine's die is made to show the file's result.
// The rival's hidden cards: their hand and draws are dealt from a deck of the cards the file shows them using, filled up
// with a card that does nothing; when they use a card their hand in our engine does not hold, that card is put into one
// of their hidden cards and the game is played again from the start (a few times a game). The record then writes `?`
// for every one of them, so a reader deals them again (./sample.ts). A board that matches no frame is noted, and at the
// end our engine's board is compared with the file's last one: the first turn where they differ is said in one sentence.
import { CARD_BY_ID, CARDS } from '../../engine/cards';
import { Game, GameOverSignal, other } from '../../engine/engine';
import { nextRandom } from '../../engine/rng';
import type { Action, Agent, Decision, DeckList, GameState, Gig, PlayerId } from '../../engine/types';
import { describeDecision, isRollIn, seatName } from './describe';
import { exportGame } from './exporter';
import { instrument, type InstrumentHooks, type ReadKind } from './instrument';
import { cardName, writeRecord, type DeckRef, type GameRecord, type MaybeCard, type RecordEvent } from './notation';
import type { LikelyPool } from './sample';
import { cardByName, cardsByName, cardsIn, SIM_SITE, type SimGame, type SimSide, type SimStep, type SimView } from './simFile';

/** The card dealt where the rival's hidden cards are not known: a Unit with no text, so it changes nothing. */
export const SIM_FILLER = 'psycho_squad';
/** Cards of a rival's deck that are always the filler, so their hidden draws need no card from the pool. */
const FILLER_KEEP = 14;
/** Fresh starts of one conversion (each learns one hidden card of the rival) before it gives up. */
const MAX_STARTS = 80;
/** Copies of the game played out for one main-phase action before the best so far is taken. */
const MAX_RUNS = 600;
/**
 * The same once a board has matched none of the file's frames: from there the copies rarely match again, and every one
 * of up to 600 copies of every later action, played again at each fresh start, made a game that parts early take
 * seconds instead of half of one.
 */
const MAX_RUNS_ADRIFT = 40;

export interface SimConvertOptions {
  /** what the rival's deck may hold, from the Legends the file shows them with (legendPool) */
  pool(legends: readonly string[]): LikelyPool;
  /** called before each main-phase action: the page yields to the browser here */
  breathe?: () => Promise<void>;
  /** told about each main-phase action played out (for working on the converter) */
  debug?: (msg: string) => void;
}

export interface SimConversion {
  ok: boolean;
  /** the record, with `?` where the file hides something (null when the game could not be followed at all) */
  record: GameRecord | null;
  text: string;
  /** the file's own player's seat */
  me: PlayerId;
  /** that player's deck, as the file shows it */
  myDeck: DeckList;
  /** the Legends the file shows the rival with, left to right (null: never shown) */
  rivalLegends: (string | null)[];
  /** what was assumed or could not be matched, one plain sentence each */
  assumptions: string[];
  /** choices inside effects answered by the board (`byState`), main-phase actions answered from the log (`byLog`), actions whose board matched no frame */
  matched: { byState: number; byLog: number; unmatched: number };
  /** the first difference between our engine's game and the file's, in one sentence (null: none found) */
  difference: string | null;
  /** how our engine's game ended */
  result: { winner: PlayerId | 'tie' | null; reason: string; turns: number };
  /** fresh starts it took */
  starts: number;
  /** a sentence when the conversion gave up (then `record` is the part it got through, or null) */
  stop: string | null;
}

// ------------------------------------------------------------------ the pool for a deck that is not known

/**
 * What a deck that is not known may hold: the cards of every list whose Legends include all those seen (pooled), else
 * of every list. `name` says which, for the assumptions.
 */
export function legendPool(decks: readonly Pick<DeckList, 'legends' | 'main'>[], seen: readonly string[]): LikelyPool {
  const want = [...new Set(seen)].filter((id) => CARD_BY_ID[id]?.type === 'Legend');
  const hits = want.length ? decks.filter((d) => want.every((id) => d.legends.includes(id))) : [];
  const use = hits.length ? hits : decks;
  const names = want.map((id) => CARD_BY_ID[id]?.name ?? id);
  const name = hits.length
    ? `the ${hits.length === 1 ? 'library list' : `${hits.length} library lists`} with ${names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}` : names[0]}`
    : want.length
      ? 'the cards of every library list (none has all the Legends seen)'
      : 'the cards of every library list';
  return { name, legends: use.flatMap((d) => d.legends), main: use.flatMap((d) => d.main) };
}

/** A record's deck when its header writes the list itself (an imported record's header does: the file's own player's deck). */
export function resolveInline(ref: DeckRef, seat: PlayerId): DeckList | string {
  if (ref.kind === 'list') return { name: ref.name, legends: [...ref.legends], main: [...ref.main], sideboard: [] };
  return `The header does not give ${seatName(seat)}'s deck as a list.`;
}

// ------------------------------------------------------------------ the log, read

type Intent =
  | { k: 'sell' | 'play' | 'call' | 'solo'; id: string | null }
  | { k: 'attack'; id: string | null; target: 'gigs' | string | null }
  | { k: 'pass' | 'roll' | 'keep' | 'mulligan' | 'order' | 'other' };
const ANCHORS = new Set(['sell', 'play', 'call', 'solo', 'attack', 'pass', 'keep', 'mulligan']);

interface Facts {
  intent: Intent;
  /** cards the lines name (full names, and the cards a short name may be) */
  named: Set<string>;
  /** Gigs the lines name, as "sides:value" */
  gigs: Set<string>;
  /** "sides:from:to" of a Gig's value changed */
  changes: Set<string>;
  /** per seat: Eddies and Legends a payment spent (`by spending 1 Eddie and 3 Legends`) */
  pays: boolean[];
  rolls: { seat: PlayerId; sides: number; value: number }[];
  /** draws in order: a card, or null for a hidden one */
  draws: { seat: PlayerId; id: string | null }[];
  /** cards a line says were revealed or milled from a deck, in order */
  shows: { seat: PlayerId; ids: string[] }[];
  sells: { seat: PlayerId; id: string }[];
  discards: { seat: PlayerId; id: string }[];
  /** cards a line says were played ("<p2> played Synapse Burnout by spending 1 Legend."), a reaction's too */
  plays: { seat: PlayerId; id: string }[];
  used: { seat: PlayerId; ids: string[] }[];
  /** the cards a "declared … attack" line names */
  attack: { seat: PlayerId; id: string | null; target: 'gigs' | string | null } | null;
}

const SEAT_RE = '<p([12])>';
const seatOf = (s: string): PlayerId => (s === '1' ? 0 : 1);

/** The cards a list names ("A, B and C"), a name with a comma or "and" in it kept whole; null when a part is not a card of ours. */
export function nameList(text: string): string[] | null {
  const one = cardByName(text);
  if (one) return [one];
  // split at every ", " and " and ", then take the longest run of pieces that is a card's name, with its own separators
  const pieces: { word: string; sep: string }[] = [];
  let rest = text;
  for (;;) {
    const m = rest.match(/, | and /);
    if (!m) {
      pieces.push({ word: rest, sep: '' });
      break;
    }
    pieces.push({ word: rest.slice(0, m.index), sep: m[0] });
    rest = rest.slice(m.index! + m[0].length);
  }
  const out: string[] = [];
  for (let i = 0; i < pieces.length; ) {
    let hit = -1;
    for (let j = pieces.length; j > i && hit < 0; j--) {
      const name = pieces
        .slice(i, j)
        .map((x, k) => x.word + (i + k < j - 1 ? x.sep : ''))
        .join('');
      const id = cardByName(name);
      if (id) {
        out.push(id);
        hit = j;
      }
    }
    if (hit < 0) return null;
    i = hit;
  }
  return out.length ? out : null;
}

/** The cards a phrase names, a trailing clause cut off when needed ("X with Dexter DeShawn", "X from their deck"). */
function namedObject(text: string): string[] | null {
  const t = text.trim();
  const whole = nameList(t);
  if (whole) return whole;
  const cuts = [...t.matchAll(/ (?:with|for|from|to|into|on|and) /g)].map((x) => x.index!).sort((a, b) => b - a);
  for (const at of cuts) {
    const ids = nameList(t.slice(0, at));
    if (ids) return ids;
  }
  return null;
}

/** A draw, reveal or mill a log line says. */
export interface NamedRead {
  seat: PlayerId;
  verb: 'drew' | 'revealed' | 'milled';
  /** the cards named, in order (null: not named) */
  ids: string[] | null;
  /** cards drawn without a name ("drew a card", "drew 2 cards for 2 friendly face-up Legends") */
  hidden: number;
  /** the opening hand ("drew 6 opening cards"): read from the board */
  opening?: true;
}

/**
 * Every draw, reveal and mill a log line says, wherever in the line it stands ("… won the fight with Satori equipped and
 * <p1> drew Bonnie and Clyde."), each the seat named last before its verb ("<p2> discarded … and drew 2 cards"). A
 * Legend "was revealed" by a Call is not a read of the deck.
 */
export function namedReads(msg: string): NamedRead[] {
  const out: NamedRead[] = [];
  for (const m of msg.matchAll(/\b(drew|revealed|milled)\b ?/g)) {
    const before = msg.slice(0, m.index);
    if (/\bwas $/.test(before)) continue;
    const seats = [...before.matchAll(/<p([12])>/g)];
    const last = seats[seats.length - 1];
    if (!last) continue;
    const seat = seatOf(last[1]!);
    const rest = msg.slice(m.index! + m[0].length);
    const stop = rest.search(/\.(?:\s|$)|; /);
    const obj = (stop < 0 ? rest : rest.slice(0, stop)).trim();
    const verb = m[1] as NamedRead['verb'];
    if (verb === 'drew') {
      if (/^\d+ opening cards/.test(obj)) {
        out.push({ seat, verb, ids: null, hidden: 0, opening: true });
        continue;
      }
      const n = obj.match(/^(a|\d+) cards?\b/);
      if (n) {
        out.push({ seat, verb, ids: null, hidden: n[1] === 'a' ? 1 : Number(n[1]) });
        continue;
      }
    }
    const ids = namedObject(obj);
    if (ids) out.push({ seat, verb, ids, hidden: 0 });
    else if (verb === 'drew') out.push({ seat, verb, ids: null, hidden: 1 });
  }
  return out;
}

function factsOf(step: SimStep): Facts {
  const f: Facts = { intent: { k: 'other' }, named: new Set(), gigs: new Set(), changes: new Set(), pays: [false, false], rolls: [], draws: [], shows: [], sells: [], discards: [], plays: [], used: [], attack: null };
  const L = step.label;
  let m: RegExpMatchArray | null;
  if ((m = L.match(/^Played (.+)$/))) f.intent = { k: 'play', id: cardByName(m[1]!) };
  else if ((m = L.match(/^Called (.+)$/))) f.intent = { k: 'call', id: cardByName(m[1]!) };
  else if (/^Sold /.test(L)) f.intent = { k: 'sell', id: null };
  else if (/^Declared an attack/.test(L)) f.intent = { k: 'attack', id: null, target: null };
  else if (/^Ended the turn/.test(L)) f.intent = { k: 'pass' };
  else if (/^Rolled /.test(L)) f.intent = { k: 'roll' };
  else if (/^Kept /.test(L)) f.intent = { k: 'keep' };
  else if (/mulligan/i.test(L)) f.intent = { k: 'mulligan' };
  else if (/^Chose turn order/.test(L)) f.intent = { k: 'order' };
  else if ((m = L.match(/solo(?: with)? (.+)$/i))) f.intent = { k: 'solo', id: cardByName(m[1]!) };
  for (const msg of step.msgs) {
    for (const id of cardsIn(msg)) f.named.add(id);
    for (const g of msg.matchAll(/\bd(\d+) \((\d+)\)/g)) f.gigs.add(`${g[1]}:${g[2]}`);
    for (const g of msg.matchAll(/\bd(\d+) from (\d+) to (\d+)/g)) {
      f.changes.add(`${g[1]}:${g[2]}:${g[3]}`);
      f.gigs.add(`${g[1]}:${g[2]}`);
    }
    if ((m = msg.match(new RegExp(`^${SEAT_RE} sold (.+?) into Eddies`)))) {
      const id = cardByName(m[2]!);
      if (id) f.sells.push({ seat: seatOf(m[1]!), id });
      if (f.intent.k === 'sell') f.intent = { k: 'sell', id };
    }
    if ((m = msg.match(new RegExp(`^${SEAT_RE} rolled d(\\d+) for (\\d+)`)))) f.rolls.push({ seat: seatOf(m[1]!), sides: Number(m[2]), value: Number(m[3]) });
    for (const r of namedReads(msg)) {
      if (r.opening) continue; // the opening hand: read from the board
      if (r.verb === 'drew') {
        if (r.ids) for (const id of r.ids) f.draws.push({ seat: r.seat, id });
        else for (let i = 0; i < r.hidden; i++) f.draws.push({ seat: r.seat, id: null });
      } else if (r.ids) f.shows.push({ seat: r.seat, ids: r.ids });
    }
    if ((m = msg.match(new RegExp(`^${SEAT_RE} (?:played|called) .*by spending`)))) f.pays[seatOf(m[1]!)] = true;
    if ((m = msg.match(new RegExp(`^${SEAT_RE} discarded (.+?)\\.`)))) {
      const id = cardByName(m[2]!);
      if (id) f.discards.push({ seat: seatOf(m[1]!), id });
    }
    if ((m = msg.match(new RegExp(`^${SEAT_RE} played (.+?)(?: by spending| for free|\\.|$)`)))) {
      const id = cardByName(m[2]!);
      if (id) f.plays.push({ seat: seatOf(m[1]!), id });
    }
    if ((m = msg.match(new RegExp(`^${SEAT_RE} used (.+?) to `)))) f.used.push({ seat: seatOf(m[1]!), ids: cardsByName(m[2]!) });
    if ((m = msg.match(new RegExp(`^${SEAT_RE} declared a Gig attack with (.+?)\\.`)))) f.attack = { seat: seatOf(m[1]!), id: cardByName(m[2]!), target: 'gigs' };
    else if ((m = msg.match(new RegExp(`^${SEAT_RE} declared (.+?) against (.+?)\\.`)))) f.attack = { seat: seatOf(m[1]!), id: cardByName(m[2]!), target: cardByName(m[3]!) };
    else if ((m = msg.match(new RegExp(`^${SEAT_RE} chose (.+?) to attack`))) && f.intent.k === 'attack') f.intent = { k: 'attack', id: cardByName(m[2]!), target: null };
  }
  return f;
}

// ------------------------------------------------------------------ boards compared

interface BoardSide {
  field: string;
  legends: string;
  trash: string;
  eddies: string;
  hand: string;
  deck: number;
  gigs: string;
  fixer: string;
}
type Board = [BoardSide, BoardSide];

const sorted = (xs: string[], by = ',') => [...xs].sort().join(by);
const idOr = (id: string | null) => id ?? '?';

function simBoard(v: SimView, me: PlayerId): Board {
  const side = (s: SimSide, p: PlayerId): BoardSide => ({
    field: sorted(s.field.map((c) => `${idOr(c.id)}${c.spent ? '*' : ''}[${sorted(c.gear.map(idOr), '+')}]`)),
    legends: s.legends.map((c) => `${c.faceDown ? 'down' : idOr(c.id)}${c.spent ? '*' : ''}[${sorted(c.gear.map(idOr), '+')}]`).join(','),
    trash: sorted(s.trash.map(idOr)),
    eddies: `${s.eddies}/${s.eddiesSpent}`,
    hand: p === me ? sorted(s.hand.map(idOr)) : String(s.handCount),
    deck: s.deckCount,
    gigs: sorted(s.gigs.map((g) => `d${g.sides}=${g.value}:${g.owner ?? '?'}`)),
    fixer: sorted(s.fixer.map(String)),
  });
  return [side(v.sides[0], 0), side(v.sides[1], 1)];
}

function engineBoard(s: GameState, me: PlayerId): Board {
  const c = (u: number) => s.cards[u]!;
  const gear = (u: number) => sorted(c(u).gear.map((x) => c(x).defId), '+');
  const side = (p: PlayerId): BoardSide => {
    const ps = s.players[p];
    return {
      field: sorted(ps.field.map((u) => `${c(u).defId}${c(u).spent ? '*' : ''}[${gear(u)}]`)),
      legends: ps.legends.map((u) => `${c(u).faceUp ? c(u).defId : 'down'}${c(u).spent ? '*' : ''}[${gear(u)}]`).join(','),
      trash: sorted(ps.trash.map((u) => c(u).defId)),
      eddies: `${ps.eddies.length}/${ps.eddies.filter((u) => c(u).spent).length}`,
      hand: p === me ? sorted(ps.hand.map((u) => c(u).defId)) : String(ps.hand.length),
      deck: ps.deck.length,
      gigs: sorted(ps.gigs.map((id) => `d${s.gigs[id]!.sides}=${s.gigs[id]!.value}:${s.gigs[id]!.owner}`)),
      fixer: sorted(ps.fixer.map((id) => String(s.gigs[id]!.sides))),
    };
  };
  return [side(0), side(1)];
}

const PARTS: (keyof BoardSide)[] = ['field', 'legends', 'gigs', 'trash', 'hand', 'eddies', 'deck', 'fixer'];
const sameBoard = (a: Board, b: Board) => [0, 1].every((p) => PARTS.every((k) => a[p]![k] === b[p]![k]));
const likeness = (a: Board, b: Board) => [0, 1].reduce((n, p) => n + PARTS.filter((k) => a[p]![k] === b[p]![k]).length, 0);

const PART_WORDS: Record<keyof BoardSide, string> = {
  field: 'field',
  legends: 'Legends',
  gigs: 'Gigs',
  trash: 'trash',
  hand: 'hand',
  eddies: 'Eddies (all / spent)',
  deck: 'deck size',
  fixer: 'dice left in the fixer area',
};
const readable = (k: keyof BoardSide, v: string | number) => {
  if (typeof v === 'number') return String(v);
  if (!v) return 'none';
  if (k === 'eddies' || k === 'fixer') return v;
  return v
    .split(',')
    .map((x) => {
      const m = x.match(/^([a-z0-9_]+)(\*?)(?:\[(.*)\])?(?::(.))?$/);
      if (!m) return x.replace(/^d(\d+)=(\d+):(\d)$/, (_a, d, v2, o) => `d${d}=${v2} (${seatName(Number(o) as PlayerId)}'s)`);
      const name = m[1] === 'down' ? 'a face-down Legend' : CARD_BY_ID[m[1]!] ? cardName(m[1]!) : m[1]!;
      return `${name}${m[2] ? ' (spent)' : ''}${m[3] ? ` with ${m[3].split('+').map((x) => (CARD_BY_ID[x] ? cardName(x) : x)).join(' and ')}` : ''}`;
    })
    .join(', ');
};

/** The first part where two boards differ, in words ("p2's Gigs: ours …; the file's …"). */
function boardDiff(ours: Board, theirs: Board): string {
  for (const p of [0, 1] as PlayerId[])
    for (const k of PARTS)
      if (ours[p]![k] !== theirs[p]![k]) return `${seatName(p)}'s ${PART_WORDS[k]}: ours ${readable(k, ours[p]![k])}; the file's ${readable(k, theirs[p]![k])}`;
  return 'none';
}

// ------------------------------------------------------------------ playing alongside

class Restart extends Error {
  constructor(
    readonly slot: number,
    readonly id: string,
  ) {
    super('restart');
  }
}
/** The file's game is over (or can't be followed): the record ends here. */
class Halt extends Error {
  constructor(readonly why: string) {
    super(why);
  }
}
class Done extends Error {}
class Branch extends Error {
  constructor(readonly cands: number[]) {
    super('branch');
  }
}

interface Cursor {
  /** named draws taken, per seat */
  draws: [number, number];
  /** the rival's hidden cards dealt so far */
  hidden: number;
  /** dice rolled so far (of all the file's rolls) */
  roll: number;
  /** the frames whose named reveals and mills are being placed (their first), and how many are placed */
  showWin: number;
  showUsed: number;
}

interface Ctx {
  sim: SimGame;
  me: PlayerId;
  rival: PlayerId;
  facts: Facts[];
  boards: Board[];
  /** each seat's named draws in order (the rival's are all hidden: empty) */
  drawQ: [string[], string[]];
  rolls: { seat: PlayerId; sides: number; value: number; step: number }[];
  decks: [DeckList, DeckList];
  legends: [string[], string[]];
  pins: Map<number, string>;
  /** each Legend's uid → its place in the row as the game began (laid out by arrange) */
  legendSlot: Map<number, number>;
}

/** One play of the game alongside the file (a fresh start after each Restart). */
interface Run {
  cur: Cursor;
  /** the rival's card uid → its hidden slot */
  slotOf: Map<number, number>;
  ptr: number;
  /** the frames the current main-phase action may reach: [windowStart, windowEnd) */
  windowStart: number;
  windowEnd: number;
  queue: number[];
  byState: number;
  byLog: number;
  unmatched: number;
  difference: string | null;
  notes: string[];
  /** events to write as `?` */
  hide: Set<RecordEvent>;
  hideNext: boolean;
}

const copyCursor = (c: Cursor): Cursor => ({ draws: [c.draws[0], c.draws[1]], hidden: c.hidden, roll: c.roll, showWin: c.showWin, showUsed: c.showUsed });

/** The steering hooks of one game (the real one or a copy): known draws on top, the file's dice, the rival's hidden cards. */
function hooksFor(ctx: Ctx, getGame: () => Game, cur: Cursor, slotOf: Map<number, number>, win: () => [number, number]): InstrumentHooks {
  const windowEnd = () => win()[1];
  const due = () => {
    const r = ctx.rolls[cur.roll];
    if (!r) return null;
    const g = getGame();
    return r.step < windowEnd() || (g.s.phase === 'start' && g.s.active === r.seat) ? r : null;
  };
  const reservedFor = (p: PlayerId): Map<string, number> => {
    const out = new Map<string, number>();
    if (p === ctx.me) for (const id of ctx.drawQ[p].slice(cur.draws[p])) out.set(id, (out.get(id) ?? 0) + 1);
    else for (const [slot, id] of ctx.pins) if (slot >= cur.hidden) out.set(id, (out.get(id) ?? 0) + 1);
    return out;
  };
  return {
    rng(state) {
      const r = due();
      if (!r) return state;
      let pre = state;
      for (let k = 0; k < 1_000_000; k++) {
        const probe = { rng: pre };
        if (Math.floor(nextRandom(probe) * r.sides) === r.value - 1) return pre;
        pre = probe.rng;
      }
      return state;
    },
    beforeRead(p: PlayerId, kind: ReadKind, n: number, deck: number[]) {
      const g = getGame();
      const card = (u: number) => g.s.cards[u]!;
      const count = Math.min(kind === 'look' ? n : 1, deck.length);
      const bring = (t: number, ok: (id: string) => boolean): boolean => {
        for (let j = t; j < deck.length; j++)
          if (ok(card(deck[j]!).defId)) {
            [deck[t], deck[j]] = [deck[j]!, deck[t]!];
            return true;
          }
        return false;
      };
      // a mill, a reveal or a look puts cards where both players see them: the cards the file's board shows there at the
      // end of these frames and ours does not hold yet (its trash and field, and its hand for the file's own player)
      const shown = new Map<string, number>();
      if (kind !== 'draw' && windowEnd() > 0) {
        const sim = ctx.sim.steps[Math.min(windowEnd(), ctx.sim.steps.length) - 1]?.view.sides[p];
        const add = (id: string | null, n: number) => id && shown.set(id, (shown.get(id) ?? 0) + n);
        if (sim) {
          for (const id of [...sim.trash, ...sim.field.flatMap((c) => [c.id, ...c.gear]), ...(p === ctx.me ? sim.hand : [])]) add(id, 1);
          // ours: every card of p's out of the deck that the file's board would show there (a Program resolving included)
          for (const c of Object.values(g.s.cards)) if (c.owner === p && !['deck', 'eddies', 'legends', 'removed'].includes(c.zone) && (p === ctx.me || c.zone !== 'hand')) add(c.defId, -1);
        }
      }
      // the cards the log names as revealed or milled in these frames, in order
      const [from, end] = win();
      if (cur.showWin !== from) {
        cur.showWin = from;
        cur.showUsed = 0;
      }
      const named = kind === 'draw' ? [] : ctx.facts.slice(from, end).flatMap((f) => f.shows.filter((x) => x.seat === p).flatMap((x) => x.ids));
      for (let t = 0; t < count; t++) {
        let want: string | null = null;
        let slot = -1;
        if (kind !== 'draw' && cur.showUsed < named.length) {
          const id = named[cur.showUsed]!;
          if (bring(t, (x) => x === id)) {
            cur.showUsed++;
            shown.set(id, (shown.get(id) ?? 0) - 1);
            continue;
          }
        }
        if (kind !== 'draw') {
          const id = [...shown.entries()].find(([x, k]) => k > 0 && deck.slice(t).some((u) => card(u).defId === x))?.[0];
          if (id && bring(t, (x) => x === id)) {
            shown.set(id, shown.get(id)! - 1);
            continue;
          }
        }
        if (kind === 'draw' && p === ctx.me) want = ctx.drawQ[p][cur.draws[p]++] ?? null;
        if (kind === 'draw' && p === ctx.rival) {
          slot = cur.hidden++;
          want = ctx.pins.get(slot) ?? null;
        }
        if (want !== null && bring(t, (id) => id === want)) {
          if (slot >= 0) slotOf.set(deck[t]!, slot);
          continue;
        }
        // a card nobody named: one no later line needs (the rival: the filler first)
        const reserved = reservedFor(p);
        const left = new Map<string, number>();
        for (let j = t; j < deck.length; j++) left.set(card(deck[j]!).defId, (left.get(card(deck[j]!).defId) ?? 0) + 1);
        const spare = (id: string) => (left.get(id) ?? 0) > (reserved.get(id) ?? 0);
        if (!(p === ctx.rival && kind === 'draw' && bring(t, (id) => id === SIM_FILLER))) bring(t, spare);
        if (slot >= 0) slotOf.set(deck[t]!, slot);
      }
    },
    die(gig: Gig) {
      const r = ctx.rolls[cur.roll];
      if (r && r.sides === gig.sides) cur.roll++;
    },
  };
}

/** Which source to pay with: the one that leaves the Eddies and Legends spent as the file shows them. */
function payPick(ctx: Ctx, g: Game, d: Decision, target: SimSide | null): number {
  if (!target) return 0;
  const ps = g.P(d.player);
  const spentEddies = ps.eddies.filter((u) => g.s.cards[u]!.spent).length;
  const e = d.options.findIndex((o) => o.key === 'eddie');
  if (e >= 0 && spentEddies < target.eddiesSpent) return e;
  for (let i = 0; i < d.options.length; i++) {
    const u = d.options[i]!.uid;
    if (u === undefined) continue;
    // a Legend by its place in the row as the game began (one gone solo leaves the row, and the places stay)
    const slot = ctx.legendSlot.get(u);
    if (slot !== undefined && target.legends.find((l) => l.slot === slot)?.spent && !g.s.cards[u]!.spent) return i;
  }
  return e >= 0 && spentEddies < ps.eddies.length ? e : 0;
}

/** The options of an inner decision, the ones the log hints at first (a card or a Gig it names, the die it rolled). */
function innerCands(ctx: Ctx, g: Game, d: Decision, from: number, end: number): number[] {
  const dd = describeDecision(g, d);
  const named = new Set<string>();
  const gigs = new Set<string>();
  const changes = new Set<string>();
  const discards = new Set<string>();
  const hinted = new Set<string>();
  for (let i = from; i < end; i++) {
    const f = ctx.facts[i]!;
    f.named.forEach((x) => named.add(x));
    f.gigs.forEach((x) => gigs.add(x));
    f.changes.forEach((x) => changes.add(x));
    f.discards.forEach((x) => discards.add(x.id));
    if ((f.intent.k === 'call' || f.intent.k === 'play') && ctx.sim.steps[i]!.actor === d.player && f.intent.id) hinted.add(`${f.intent.k}:${f.intent.id}`);
    for (const x of f.plays) if (x.seat === d.player) hinted.add(`play:${x.id}`);
  }
  const roll = isRollIn(d) ? ctx.rolls.find((r, k) => k >= 0 && r.seat === d.player && r.step >= from && r.step < end) : undefined;
  const score = (k: number): number => {
    const ev = dd.full[k]!;
    let s = 0;
    if (ev.k === 'roll' && roll && ev.sides === roll.sides) s += 10;
    if (ev.k === 'noReaction') s += 1;
    if ((ev.k === 'call' || ev.k === 'play') && ev.card && hinted.has(`${ev.k}:${ev.card.id}`)) s += 10;
    if (ev.k === 'choose') {
      const w = ev.what;
      if (w.c === 'card' && w.card) s += (ev.verb === 'discards' && discards.has(w.card.id) ? 10 : 0) + (named.has(w.card.id) ? 3 : 0);
      if (w.c === 'gig') {
        if (w.to !== undefined && changes.has(`${w.gig.sides}:${w.gig.value}:${w.to}`)) s += 10;
        if (gigs.has(`${w.gig.sides}:${w.gig.value}`)) s += 3;
      }
    }
    return s;
  };
  // one option of each kind of the same (interchangeable copies are one answer)
  const seen = new Set<string>();
  const ks: number[] = [];
  dd.sigs.forEach((sig, k) => {
    if (seen.has(sig)) return;
    seen.add(sig);
    ks.push(k);
  });
  return ks.map((k) => ({ k, s: score(k) })).sort((a, b) => b.s - a.s || a.k - b.k).map((x) => x.k);
}

/** The next frame (after `i`) that starts another main-phase action: of `p`, or of anyone after an end of turn. */
function nextAnchor(ctx: Ctx, i: number, p: PlayerId): number {
  const passing = ctx.facts[i]?.intent.k === 'pass';
  for (let j = i + 1; j < ctx.facts.length; j++) if (ANCHORS.has(ctx.facts[j]!.intent.k) && (passing || ctx.sim.steps[j]!.actor === p)) return j;
  return ctx.facts.length;
}

/** The file's board where a payment in frames [from, end) left the payer's sources (the last frame that paid, else the last frame). */
function payTarget(ctx: Ctx, p: PlayerId, from: number, end: number): SimSide | null {
  let at = -1;
  for (let i = from; i < end; i++) if (ctx.facts[i]!.pays[p]) at = i;
  if (at < 0) at = end - 1;
  return ctx.sim.steps[at]?.view.sides[p] ?? null;
}

/** The rival's card in hand to make `id` (a hidden one not yet pinned), as a fresh start; null when there is none. */
function pinFor(ctx: Ctx, run: Run, g: Game, id: string): Restart | null {
  const slots = g.P(ctx.rival)
    .hand.map((u) => run.slotOf.get(u))
    .filter((x): x is number => x !== undefined && !ctx.pins.has(x))
    .sort((a, b) => a - b);
  return slots.length ? new Restart(slots[0]!, id) : null;
}

/** The main-phase options the file's frame names, one of each kind; `need`: a rival's card their hand lacks. */
function mainCands(ctx: Ctx, g: Game, d: Decision, at: number): { cands: number[]; need: string | null; byLog: boolean } {
  const dd = describeDecision(g, d);
  const f = ctx.facts[at]!;
  const it = f.intent;
  const distinct = (ks: number[]) => {
    const seen = new Set<string>();
    return ks.filter((k) => !seen.has(dd.sigs[k]!) && !!seen.add(dd.sigs[k]!));
  };
  const all = distinct(dd.full.map((_, k) => k));
  const cardOf = (ev: RecordEvent): string | null => ('card' in ev && ev.card ? ev.card.id : null);
  let fit: number[] = [];
  if (it.k === 'sell' || it.k === 'play' || it.k === 'call' || it.k === 'solo') {
    const kind = it.k;
    fit = all.filter((k) => dd.full[k]!.k === kind && (it.id === null || cardOf(dd.full[k]!) === it.id));
    if (!fit.length && it.id && d.player === ctx.rival && (kind === 'sell' || kind === 'play') && !g.P(d.player).hand.some((u) => g.s.cards[u]!.defId === it.id)) return { cands: [], need: it.id, byLog: true };
  } else if (it.k === 'attack') {
    const a = f.attack ?? ctx.facts[at + 1]?.attack ?? ctx.facts[at + 2]?.attack ?? null;
    const id = a?.id ?? it.id;
    const target = a?.target ?? null;
    fit = all.filter((k) => {
      const ev = dd.full[k]!;
      return ev.k === 'attack' && (id === null || ev.card?.id === id) && (target === null || (target === 'gigs' ? ev.target === 'gigs' : ev.target !== 'gigs' && ev.target?.id === target));
    });
  } else if (it.k === 'pass') fit = all.filter((k) => dd.full[k]!.k === 'pass');
  else {
    // "Resolved an action" where a main-phase action is asked: an ability, of the card the log says was used
    const used = new Set<string>();
    for (let i = at; i < ctx.facts.length && i < at + 6; i++) for (const u of ctx.facts[i]!.used) if (u.seat === d.player) u.ids.forEach((x) => used.add(x));
    const uses = all.filter((k) => dd.full[k]!.k === 'use');
    fit = uses.filter((k) => used.has(cardOf(dd.full[k]!) ?? ''));
    if (!fit.length) fit = uses;
  }
  return fit.length ? { cands: fit, need: null, byLog: true } : { cands: all, need: null, byLog: false };
}

// ------------------------------------------------------------------ the deck lists

/**
 * A seat's Legends by their place in the row as the game began: each the card any frame shows there (a Legend called, or
 * gone solo to the field), null for one never shown.
 */
function legendRow(sim: SimGame, p: PlayerId): (string | null)[] {
  const row: (string | null)[] = [];
  const views = [sim.initial, ...sim.steps.map((s) => s.view)];
  const size = Math.max(0, ...views.map((v) => Math.max(v.sides[p].legends.length, ...v.sides[p].legends.map((l) => l.slot + 1))));
  for (let i = 0; i < size; i++) row.push(null);
  for (const v of views) for (const l of v.sides[p].legends) if (l.id && l.slot < size && row[l.slot] === null) row[l.slot] = l.id;
  // a Legend gone solo leaves the row: when the field shows a Legend no slot holds, it is the one slot never shown
  const fieldLegends = new Set(views.flatMap((v) => v.sides[p].field.map((c) => c.id)).filter((id): id is string => !!id && CARD_BY_ID[id]?.type === 'Legend'));
  for (const id of fieldLegends) {
    if (row.includes(id)) continue;
    const open = row.flatMap((x, i) => (x === null ? [i] : []));
    if (open.length === 1) row[open[0]!] = id;
  }
  return row;
}

/** A seat's main deck size: its deck and opening hand in the first frame (the file's first board may be before the deal). */
const deckSize = (sim: SimGame, p: PlayerId) => {
  const v = (sim.steps[0]?.view ?? sim.initial).sides[p];
  return v.deckCount + v.handCount;
};

function myDeckOf(sim: SimGame, facts: Facts[]): { deck: DeckList; unknown: number } {
  const me = sim.me;
  const last = sim.steps[sim.steps.length - 1]?.view ?? sim.initial;
  const s = last.sides[me];
  const ids: (string | null)[] = [...(s.deck ?? []), ...s.hand, ...s.trash, ...s.field.flatMap((c) => [c.id, ...c.gear]), ...s.legends.flatMap((c) => c.gear)];
  for (const f of facts) for (const x of f.sells) if (x.seat === me) ids.push(x.id);
  // the other side's field and Legends may hold this player's Gear (never seen in a game so far): not counted
  const main = ids.filter((x): x is string => x !== null && CARD_BY_ID[x]?.type !== 'Legend');
  const size = Math.max(deckSize(sim, me), main.length);
  const legends = legendRow(sim, me).filter((x): x is string => x !== null);
  // the name goes into a record's header, where `# ` would start a comment
  const name = sim.deckName.replace(/#/g, '').replace(/\s+/g, ' ').trim().slice(0, 60) || 'Your deck';
  return { deck: { name, legends, main: main.sort(), sideboard: [] }, unknown: size - main.length };
}

function rivalDeckOf(sim: SimGame, facts: Facts[], rival: PlayerId, pool: LikelyPool): { deck: DeckList; legends: (string | null)[] } {
  const steps = sim.steps;
  const legends = legendRow(sim, rival);
  const need = new Map<string, number>();
  const sold = new Map<string, number>();
  const played = new Map<string, number>();
  for (let i = 0; i < steps.length; i++) {
    const f = facts[i]!;
    for (const x of f.sells) if (x.seat === rival) sold.set(x.id, (sold.get(x.id) ?? 0) + 1);
    for (const x of f.discards) if (x.seat === rival) played.set(x.id, (played.get(x.id) ?? 0) + 1);
    if (f.intent.k === 'play' && f.intent.id && steps[i]!.actor === rival) played.set(f.intent.id, (played.get(f.intent.id) ?? 0) + 1);
    const s = steps[i]!.view.sides[rival];
    const here = new Map<string, number>();
    for (const id of [...s.trash, ...s.field.flatMap((c) => [c.id, ...c.gear]), ...s.legends.flatMap((c) => c.gear)]) if (id) here.set(id, (here.get(id) ?? 0) + 1);
    for (const [id, n] of here) need.set(id, Math.max(need.get(id) ?? 0, n));
  }
  const main: string[] = [];
  const ids = new Set([...need.keys(), ...sold.keys(), ...played.keys()].filter((id) => CARD_BY_ID[id] && CARD_BY_ID[id]!.type !== 'Legend'));
  for (const id of [...ids].sort()) {
    const n = Math.min(3, Math.max(1, (sold.get(id) ?? 0) + Math.max(need.get(id) ?? 0, played.get(id) ?? 0)));
    for (let k = 0; k < n; k++) main.push(id);
  }
  // then the pool's likeliest cards (an effect that searches the deck finds one), and the filler for the rest: a hidden
  // draw takes the filler first, so the pool's cards come into play only where an effect looks for them
  const size = Math.max(deckSize(sim, rival), main.length);
  const freq = new Map<string, number>();
  for (const id of pool.main) if (CARD_BY_ID[id] && CARD_BY_ID[id]!.type !== 'Legend') freq.set(id, (freq.get(id) ?? 0) + 1);
  const likely = [...freq.entries()].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1));
  for (const [id, n] of likely) {
    const have = main.filter((x) => x === id).length;
    for (let k = have; k < Math.min(3, n) && main.length < size - FILLER_KEEP; k++) main.push(id);
  }
  while (main.length < size) main.push(SIM_FILLER);
  const known = legends.filter((x): x is string => x !== null);
  const laid = legends.map((id) => {
    if (id) return id;
    const pick = [...pool.legends, ...CARDS.filter((c) => c.type === 'Legend').map((c) => c.id)].find((x) => !known.includes(x));
    known.push(pick!);
    return pick!;
  });
  return { deck: { name: 'rival', legends: laid, main, sideboard: [] }, legends };
}

// ------------------------------------------------------------------ one play

async function attempt(ctx: Ctx, o: SimConvertOptions): Promise<{ run: Run; ex: Awaited<ReturnType<typeof exportGame>>; partial: string | null }> {
  const { sim, me, rival, facts } = ctx;
  const run: Run = { cur: { draws: [0, 0], hidden: 0, roll: 0, showWin: -1, showUsed: 0 }, slotOf: new Map(), ptr: 0, windowStart: 0, windowEnd: 0, queue: [], byState: 0, byLog: 0, unmatched: 0, difference: null, notes: [], hide: new Set(), hideNext: false };
  let game!: Game;
  let halted: string | null = null;
  const firstStep = facts.findIndex((f) => f.intent.k !== 'order');
  run.ptr = Math.max(0, firstStep);

  const note = (at: number, why: string) => {
    if (run.difference === null) run.difference = `From turn ${sim.steps[at]?.turn ?? '?'} our engine's board differs from the file's: ${why}.`;
  };

  /** Play main-phase option `path[0]` and the inner answers `path[1..]` in a copy, up to the next main-phase action. */
  const playOut = async (g: Game, d: Decision, path: number[], from: number, end: number): Promise<{ done: Game } | { branch: number[] }> => {
    const cur = copyCursor(run.cur);
    const slotOf = new Map(run.slotOf);
    let i = 1;
    let cg!: Game;
    const agent = (seat: PlayerId): Agent => ({
      name: seatName(seat),
      choosesPayment: true,
      choosesOrder: true,
      confirmsEndTurn: true,
      async decide(x: Game, q: Decision) {
        if (q.kind === 'action' || (q.kind === 'yesno' && q.tag === 'mulligan')) throw new Done();
        if (q.kind === 'pay') return [payPick(ctx, x, q, payTarget(ctx, q.player, from, end))];
        if (q.options.length <= 1) return q.min > 0 || q.options.length ? [0] : [];
        if (i < path.length) return [path[i++]!];
        const need = rivalNeed(x, q, from, end);
        if (need) {
          const r = pinFor(ctx, { ...run, slotOf }, x, need);
          if (r) throw r;
        }
        throw new Branch(innerCands(ctx, x, q, from, end));
      },
    });
    cg = g.clone([agent(0), agent(1)]);
    const inst = instrument(cg, hooksFor(ctx, () => cg, cur, slotOf, () => [from, end]));
    try {
      const a = d.options[path[0]!]!.action as Action;
      if (a.type === 'pass') {
        await cg.endPhase();
        await cg.startPhase();
      } else {
        await cg.doAction(d.player, a);
        await cg.resolvePending();
        cg.checkState();
      }
      await cg.mainLoop();
    } catch (e) {
      if (e instanceof Branch) return (inst.uninstall(), { branch: e.cands });
      if (!(e instanceof Done) && !(e instanceof GameOverSignal)) {
        inst.uninstall();
        throw e;
      }
    }
    inst.uninstall();
    return { done: cg };
  };

  /** A discard (or other card choice) the log names that the rival's hand in our engine lacks. */
  const rivalNeed = (x: Game, q: Decision, from: number, end: number): string | null => {
    if (q.player !== rival || q.tag !== 'discard') return null;
    for (let k = from; k < end; k++)
      for (const dsc of facts[k]!.discards)
        if (dsc.seat === rival && !x.P(rival).hand.some((u) => x.s.cards[u]!.defId === dsc.id) && !q.options.some((op) => op.uid !== undefined && x.s.cards[op.uid]?.defId === dsc.id)) return dsc.id;
    return null;
  };

  /** Find the answers to a main-phase action whose board is the file's: depth first, best frame kept. */
  const plan = async (g: Game, d: Decision): Promise<number> => {
    await o.breathe?.();
    while (run.ptr < facts.length && ['keep', 'mulligan', 'roll', 'order'].includes(facts[run.ptr]!.intent.k)) run.ptr++;
    const at = run.ptr;
    if (at >= facts.length) throw new Halt(`The file's game is over, but our engine's goes on at turn ${g.s.turn} (${seatName(d.player)} to act).`);
    const step = sim.steps[at]!;
    if (step.actor !== d.player) {
      note(at, `our engine asks ${seatName(d.player)} for a main-phase action where the file's next action is ${seatName(step.actor ?? other(d.player))}'s (“${step.label}”)`);
      throw new Halt(`Our engine and the file part at turn ${g.s.turn}: our engine asks ${seatName(d.player)} to act, the file has ${seatName(step.actor ?? other(d.player))} act next.`);
    }
    const end = nextAnchor(ctx, at, d.player);
    // a card the log says the rival discards in these frames, which their hand in our engine lacks: dealt to them first
    const fromTrash = (id: string) => g.P(rival).trash.some((u) => g.s.cards[u]!.defId === id);
    for (let k = at; k < end; k++)
      for (const x of [...facts[k]!.discards, ...facts[k]!.plays.filter((y) => !fromTrash(y.id))])
        if (x.seat === rival && !g.P(rival).hand.some((u) => g.s.cards[u]!.defId === x.id)) {
          const r = pinFor(ctx, run, g, x.id);
          if (r) throw r;
        }
    const { cands, need, byLog } = mainCands(ctx, g, d, at);
    if (need) {
      const r = pinFor(ctx, run, g, need);
      if (r) throw r;
      note(at, `${seatName(d.player)} uses ${cardName(need)}, which their hand in our engine can't hold`);
    }
    let best: { path: number[]; k: number; like: number; board: Board } | null = null;
    let runs = 0;
    const explore = async (path: number[]): Promise<boolean> => {
      if (runs++ >= (run.unmatched ? MAX_RUNS_ADRIFT : MAX_RUNS)) return true;
      const r = await playOut(g, d, path, at, end);
      if ('branch' in r) {
        for (const c of r.branch) if (await explore([...path, c])) return true;
        return false;
      }
      const board = engineBoard(r.done.s, me);
      let k = -1;
      for (let j = end - 1; j >= at; j--)
        if (sameBoard(board, ctx.boards[j]!)) {
          k = j;
          break;
        }
      const like = likeness(board, ctx.boards[end - 1]!);
      o.debug?.(`  leaf ${path.join(',')}: k=${k} like=${like} ${k < 0 ? boardDiff(board, ctx.boards[end - 1]!) : ''}`);
      if (!best || k > best.k || (k === best.k && k < 0 && like > best.like)) best = { path, k, like, board };
      return k === end - 1;
    };
    for (const c of cands) if (await explore([c])) break;
    const b = best as { path: number[]; k: number; like: number; board: Board } | null;
    o.debug?.(`turn ${g.s.turn} ${seatName(d.player)} frames ${at}..${end - 1} (${sim.steps[at]!.label}): ${runs} runs, best ${b ? `${b.path.join(',')} k=${b.k}` : 'none'}`);
    if (!b) throw new Halt(`Our engine offers ${seatName(d.player)} nothing at turn ${g.s.turn} that fits the file.`);
    if (byLog) run.byLog++;
    if (b.k >= 0) {
      run.byState += b.path.length - 1;
      run.ptr = b.k + 1;
    } else {
      run.unmatched++;
      note(end - 1, boardDiff(b.board, ctx.boards[end - 1]!));
      run.ptr = end;
    }
    run.windowStart = at;
    run.windowEnd = end;
    run.queue = b.path.slice(1);
    return b.path[0]!;
  };

  const decide = async (g: Game, d: Decision): Promise<number[]> => {
    if (d.kind === 'yesno' && d.tag === 'mulligan') {
      const i = facts.findIndex((f, k) => (f.intent.k === 'keep' || f.intent.k === 'mulligan') && sim.steps[k]!.actor === d.player);
      const yes = i >= 0 && facts[i]!.intent.k === 'mulligan';
      return [Math.max(0, d.options.findIndex((op) => op.key === (yes ? 'yes' : 'no')))];
    }
    if (d.kind === 'action') return [await plan(g, d)];
    run.hideNext = false;
    if (d.kind === 'pay') return [payPick(ctx, g, d, payTarget(ctx, d.player, run.windowStart, Math.max(run.windowStart + 1, run.windowEnd)))];
    if (d.options.length <= 1) return d.min > 0 || d.options.length ? [0] : [];
    let k: number;
    if (run.queue.length) k = run.queue.shift()!;
    else {
      // asked outside an action we played out (the first turn's start): the log's hint, else the first option
      k = innerCands(ctx, g, d, run.ptr, Math.max(run.ptr + 1, nextAnchor(ctx, run.ptr, d.player)))[0] ?? 0;
    }
    // a rival's card chosen from their hidden hand or deck, which the file never names: written `?`
    if (d.player === rival) {
      const u = d.options[k]?.uid;
      const c = u !== undefined ? g.s.cards[u] : undefined;
      if (c && c.owner === rival && (c.zone === 'hand' || c.zone === 'deck')) {
        let named = false;
        for (let j = run.windowStart; j < Math.min(facts.length, run.windowEnd); j++) if (facts[j]!.named.has(c.defId)) named = true;
        run.hideNext = !named;
      }
    }
    return [k];
  };

  const agent = (seat: PlayerId): Agent => ({ name: seatName(seat), choosesPayment: true, choosesOrder: true, confirmsEndTurn: true, decide });

  const ex = await exportGame({
    decks: ctx.decks,
    agents: [agent(0), agent(1)],
    seed: 1,
    first: (sim.steps.find((s) => s.view.first !== null)?.view.first ?? sim.initial.first ?? 0) as PlayerId,
    steer: {
      setup(g) {
        game = g;
        arrange(ctx, run, g);
      },
      wrote(ev) {
        if ((ev.k === 'hand' || ev.k === 'draw' || ev.k === 'look') && ev.p === rival) run.hide.add(ev);
        if (ev.k === 'choose' && run.hideNext) {
          run.hide.add(ev);
          run.hideNext = false;
        }
      },
      ends(e) {
        if (e instanceof Halt) {
          halted = e.why;
          return true;
        }
        return false;
      },
      ...hooksFor(ctx, () => game, run.cur, run.slotOf, () => [run.windowStart, run.windowEnd]),
    },
  });
  return { run, ex, partial: halted };
}

/** Lay out both Legend rows and opening hands as the file has them (the rival's hidden cards: pinned, else the filler). */
function arrange(ctx: Ctx, run: Run, g: Game) {
  const s = g.s;
  for (const p of [0, 1] as PlayerId[]) {
    const ps = s.players[p];
    const pool = [...ps.legends];
    const laid: number[] = [];
    for (const id of ctx.legends[p]) {
      const i = pool.findIndex((u) => s.cards[u]!.defId === id);
      if (i >= 0) laid.push(pool.splice(i, 1)[0]!);
    }
    laid.push(...pool);
    ps.legends = laid;
    laid.forEach((u, i) => ctx.legendSlot.set(u, i));
    laid.forEach((u, i) => (s.cards[u]!.spent = p === s.first && i < 2));
    const all = [...ps.hand, ...ps.deck];
    const hand: number[] = [];
    const take = (ok: (id: string) => boolean) => {
      const i = all.findIndex((u) => ok(s.cards[u]!.defId));
      return i >= 0 ? all.splice(i, 1)[0]! : undefined;
    };
    const opening = ctx.sim.steps[0]?.view.sides[p].hand ?? [];
    for (let k = 0; k < ps.hand.length; k++) {
      let u: number | undefined;
      if (p === ctx.me) {
        const id = opening[k];
        u = (id ? take((x) => x === id) : undefined) ?? take(() => true);
      } else {
        const id = ctx.pins.get(k);
        u = (id ? take((x) => x === id) : undefined) ?? take((x) => x === SIM_FILLER) ?? take(() => true);
        if (u !== undefined) run.slotOf.set(u, k);
      }
      if (u !== undefined) hand.push(u);
    }
    for (const u of hand) s.cards[u]!.zone = 'hand';
    for (const u of all) s.cards[u]!.zone = 'deck';
    ps.hand = hand;
    ps.deck.length = 0;
    ps.deck.push(...all);
    if (p === ctx.rival) run.cur.hidden = hand.length;
  }
}

// ------------------------------------------------------------------ the conversion

/** Convert a replay file's game (./simFile.ts) to a game record. Never throws for a file that doesn't fit. */
export async function convertSimGame(sim: SimGame, o: SimConvertOptions): Promise<SimConversion> {
  const me = sim.me;
  const rival = other(me);
  const facts = sim.steps.map(factsOf);
  const boards = sim.steps.map((s) => simBoard(s.view, me));
  const drawQ: [string[], string[]] = [[], []];
  const rolls: Ctx['rolls'] = [];
  facts.forEach((f, i) => {
    const step = sim.steps[i]!;
    if (f.intent.k === 'mulligan' && step.actor === me) drawQ[me].push(...step.view.sides[me].hand.filter((x): x is string => x !== null));
    for (const d of f.draws) if (d.seat === me && d.id) drawQ[me].push(d.id);
    for (const r of f.rolls) rolls.push({ ...r, step: i });
  });
  const mine = myDeckOf(sim, facts);
  const seenRival = legendRow(sim, rival).filter((x): x is string => x !== null);
  const pool = o.pool(seenRival);
  const theirs = rivalDeckOf(sim, facts, rival, pool);
  const myLegends = legendRow(sim, me);
  // three Legends for the file's own player: the ones never called are not in the file (assumed from the library lists
  // that have the others, said in the assumptions); and a whole deck for the driver (cards not shown: the filler)
  const myKnown = mine.deck.legends.length;
  const myPool = o.pool(mine.deck.legends);
  for (const id of [...myPool.legends, ...CARDS.filter((c) => c.type === 'Legend').map((c) => c.id)]) if (mine.deck.legends.length < 3 && !mine.deck.legends.includes(id)) mine.deck.legends.push(id);
  const myDriver: DeckList = { ...mine.deck, legends: [...mine.deck.legends], main: [...mine.deck.main] };
  for (let k = 0; k < mine.unknown; k++) myDriver.main.push(SIM_FILLER);
  const ctx: Ctx = {
    sim,
    me,
    rival,
    facts,
    boards,
    drawQ,
    rolls,
    decks: me === 0 ? [myDriver, theirs.deck] : [theirs.deck, myDriver],
    legends: me === 0 ? [myDriver.legends, theirs.deck.legends] : [theirs.deck.legends, myDriver.legends],
    pins: new Map(),
    legendSlot: new Map(),
  };
  const empty: SimConversion = {
    ok: false,
    record: null,
    text: '',
    me,
    myDeck: mine.deck,
    rivalLegends: theirs.legends,
    assumptions: [],
    matched: { byState: 0, byLog: 0, unmatched: 0 },
    difference: null,
    result: { winner: null, reason: '', turns: 0 },
    starts: 0,
    stop: null,
  };
  if (sim.steps.length === 0) return { ...empty, stop: 'This replay file holds no actions.' };
  if (sim.unknownCards.length) empty.assumptions.push(`The file names ${sim.unknownCards.length === 1 ? 'a card' : `${sim.unknownCards.length} cards`} this site does not know (${sim.unknownCards.slice(0, 5).join(', ')}); ${sim.unknownCards.length === 1 ? 'it is' : 'they are'} left out.`);

  let starts = 0;
  let out: Awaited<ReturnType<typeof attempt>> | null = null;
  for (;;) {
    starts++;
    o.debug?.(`--- start ${starts}`);
    try {
      out = await attempt(ctx, o);
      break;
    } catch (e) {
      if (e instanceof Restart && starts < MAX_STARTS) {
        ctx.pins.set(e.slot, e.id);
        continue;
      }
      if (e instanceof Restart) return { ...empty, starts, stop: `The rival's hidden cards could not be dealt to fit the file after ${starts} tries.` };
      return { ...empty, starts, stop: `The game could not be followed: ${e instanceof Error ? e.message : String(e)}` };
    }
  }
  const { run, ex, partial } = out;
  const s = ex.state;
  // the record, with ? where the file hides something
  const rec = ex.record;
  const hideCards = (ev: RecordEvent & { cards: MaybeCard[] }): RecordEvent => ({ ...ev, cards: ev.cards.map(() => null) }) as RecordEvent;
  const lines = rec.lines.map((l) => {
    const ev = l.ev;
    if (ev.k === 'legends') {
      const known = ev.p === me ? myLegends : theirs.legends;
      return { ...l, ev: { ...ev, cards: ev.cards.map((c, i) => (c && known[i] === c.id ? c : null)) } };
    }
    if (!run.hide.has(ev)) return l;
    if (ev.k === 'hand' || ev.k === 'draw' || ev.k === 'look') return { ...l, ev: hideCards(ev) };
    if (ev.k === 'choose' && ev.what.c === 'card') return { ...l, ev: { ...ev, what: { c: 'card' as const, card: null } } };
    return l;
  });
  const players: [string, string] = me === 0 ? ['you', 'rival'] : ['rival', 'you'];
  const myRef = { kind: 'list' as const, name: mine.deck.name, legends: [...mine.deck.legends], main: [...mine.deck.main], ...(mine.unknown > 0 ? { unknown: mine.unknown } : {}) };
  const record: GameRecord = {
    header: {
      ...rec.header,
      players,
      decks: me === 0 ? [myRef, { kind: 'unknown' }] : [{ kind: 'unknown' }, myRef],
      ...(sim.day ? { date: sim.day } : {}),
      source: `a game on ${SIM_SITE}, from its replay file`,
    },
    lines,
  };
  if (!sim.day) delete record.header.date;
  // the end: our engine's last board against the file's
  const assumptions = [...empty.assumptions];
  assumptions.push(`The rival's deck is not known: the record writes it “?”, and a reader fills it from ${pool.name}, with the cards the record shows them use.`);
  if (theirs.legends.some((x) => x === null)) assumptions.push(`The rival's Legends that were never called are not known (“?”).`);
  if (myKnown < 3) assumptions.push(`The file never shows ${3 - myKnown === 1 ? 'one of your Legends' : `${3 - myKnown} of your Legends`} (never called): the record's list assumes ${mine.deck.legends.slice(myKnown).map((id) => cardName(id)).join(' and ')}, from ${myPool.name}, and their places are “?”.`);
  if (mine.unknown > 0) assumptions.push(`The file shows ${mine.deck.main.length} cards of your deck; the other ${mine.unknown} are “?”.`);
  assumptions.push('Payment sources were matched to the Eddies and Legends the file shows spent; choices inside effects to the board the file shows after them.');
  let difference = run.difference;
  const lastBoard = boards[boards.length - 1]!;
  const endBoard = engineBoard(s, me);
  const fileWinner = sim.result.winner;
  if (!partial && difference === null && !sameBoard(endBoard, lastBoard)) difference = `At the end our engine's board differs from the file's: ${boardDiff(endBoard, lastBoard)}.`;
  if (!partial && difference === null && fileWinner !== null && s.winner !== fileWinner) difference = `Our engine's game ends with ${s.winner === null || s.winner === 'tie' ? 'a draw' : `a win for ${seatName(s.winner)}`}, the file's with a win for ${seatName(fileWinner)}.`;
  if (partial && difference === null) difference = partial;
  return {
    ok: !partial,
    record,
    text: writeRecord(record),
    me,
    myDeck: mine.deck,
    rivalLegends: theirs.legends,
    assumptions,
    matched: { byState: run.byState, byLog: run.byLog, unmatched: run.unmatched },
    difference,
    result: { winner: s.winner, reason: s.winReason, turns: s.turn },
    starts,
    stop: partial,
  };
}
