// Reading a replay file of cyberpunk-tcg-sim.online (docs/GAME_RECORD.md "A game from cyberpunk-tcg-sim.online"): a
// JSON file (`format` "cyberpunk-tcg-replay", `schemaVersion` 2) holding the board as its player saw it at the start
// (`timeline.initialSnapshot`) and one frame per action (`timeline.frames`: who acted, a label, and patches that turn
// the board before it into the board after it). This file reads it as untrusted input and gives the game as steps: per
// frame, who acted, the label, the new log lines in time order, and the public board after it (./simImport.ts turns
// that into a game record).
//
// Untrusted throughout: the size, the frames, the patch operations, the depth of every value and the length of every
// string are capped; a patch path may not name `__proto__`, `constructor` or `prototype`; a card id is kept only when
// it is one of ours; strings go through cleanText. The players' names are taken out at once: every log line has them
// replaced by `<p1>` / `<p2>` (the file's player1 and player2, our seats p1 and p2), and nothing else of the match
// (names, ids, times) is kept but the day it was played. Pure: no Node APIs, no network.
import { CARD_BY_ID, CARDS } from '../../engine/cards';
import type { PlayerId } from '../../engine/types';
import { cleanText } from '../cleanText';

export const SIM_FORMAT = 'cyberpunk-tcg-replay';
export const SIM_SCHEMA = 2;
export const SIM_SITE = 'cyberpunk-tcg-sim.online';

/** The caps on a file (a real game of 14 turns is about 0.8 MB, 110 frames and 1,300 patch operations). */
export const SIM_LIMITS = {
  /** characters of the file's text (the page and the command line check it before parsing) */
  chars: 20_000_000,
  frames: 4000,
  opsPerFrame: 4000,
  ops: 200_000,
  /** values copied out of the file, all together */
  nodes: 4_000_000,
  depth: 24,
  pathDepth: 16,
  arrayItems: 5000,
  message: 400,
  label: 120,
} as const;

/** One card in a public zone: our card id, or null when the file hides it (or names a card we do not know). */
export interface SimFieldCard {
  id: string | null;
  spent: boolean;
  gear: (string | null)[];
}
export interface SimLegend {
  /** its place in the row as the game began (kept when a Legend leaves the row) */
  slot: number;
  id: string | null;
  faceDown: boolean;
  spent: boolean;
  gear: (string | null)[];
}
export interface SimGig {
  sides: number;
  value: number;
  /** the seat that rolled it in */
  owner: PlayerId | null;
}
/** One side of the board as the file shows it after a frame. */
export interface SimSide {
  /** the hand, a card id where it is shown (the file's own player's hand) and null where it is hidden */
  hand: (string | null)[];
  handCount: number;
  deckCount: number;
  /** the deck's cards, when the file shows them (its own player's, in the last frame), else null */
  deck: (string | null)[] | null;
  field: SimFieldCard[];
  trash: (string | null)[];
  eddies: number;
  eddiesSpent: number;
  /** left to right */
  legends: SimLegend[];
  /** the Gigs this side controls */
  gigs: SimGig[];
  /** the sides of the dice still in the fixer area */
  fixer: number[];
}
export interface SimView {
  turn: number;
  active: PlayerId | null;
  first: PlayerId | null;
  winner: PlayerId | null;
  sides: [SimSide, SimSide];
  /** a prompt the file's own player sees: its kind and the cards it shows (a look at the deck), when any */
  pending: { seat: PlayerId | null; type: string; cards: (string | null)[] } | null;
}
export interface SimStep {
  seq: number;
  /** who acted (null: the game itself) */
  actor: PlayerId | null;
  /** the file's label for the action, with the players' names taken out ("Played Detonate", "Resolved an action") */
  label: string;
  turn: number | null;
  /** the log lines this action added, in time order, with the players' names replaced by <p1> and <p2> */
  msgs: string[];
  view: SimView;
}
export interface SimGame {
  /** the seat of the file's own player (whose hand and draws it shows) */
  me: PlayerId;
  /** the result the file gives (winner null: none given); `reason` with the names taken out */
  result: { winner: PlayerId | null; reason: string };
  /** the day the game was played (YYYY-MM-DD), when the file gives it */
  day: string | null;
  /** the name of the file's own player's deck, as that player wrote it (cleaned; empty when none) */
  deckName: string;
  initial: SimView;
  steps: SimStep[];
  /** card ids the file names that are not ours (kept out of everything else) */
  unknownCards: string[];
}

export type SimRead = { ok: true; game: SimGame } | { ok: false; error: string };

// ------------------------------------------------------------------ copying untrusted JSON

const BAD_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
class TooBig extends Error {}

/** A plain copy of a JSON value: depth, size and string length capped, dangerous keys left out. */
function copier(budget: { nodes: number }) {
  const copy = (v: unknown, depth: number): unknown => {
    if (--budget.nodes < 0) throw new TooBig('the file holds more than this reader takes');
    if (v === null || typeof v === 'boolean') return v;
    if (typeof v === 'number') return Number.isFinite(v) ? v : null;
    if (typeof v === 'string') return v.length > 2000 ? v.slice(0, 2000) : v;
    if (depth >= SIM_LIMITS.depth) throw new TooBig('the file nests its values deeper than this reader takes');
    if (Array.isArray(v)) {
      if (v.length > SIM_LIMITS.arrayItems) throw new TooBig('the file has a list longer than this reader takes');
      return v.map((x) => copy(x, depth + 1));
    }
    if (typeof v === 'object') {
      const out: Record<string, unknown> = {};
      for (const k of Object.keys(v as object)) {
        if (BAD_KEYS.has(k) || k.length > 200) continue;
        out[k] = copy((v as Record<string, unknown>)[k], depth + 1);
      }
      return out;
    }
    return null;
  };
  return copy;
}

const own = (o: object, k: string | number) => Object.prototype.hasOwnProperty.call(o, k);
const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

type Seg = string | number;
function readPath(v: unknown): Seg[] | null {
  if (!Array.isArray(v) || v.length === 0 || v.length > SIM_LIMITS.pathDepth) return null;
  const out: Seg[] = [];
  for (const x of v) {
    if (typeof x === 'number' && Number.isInteger(x) && x >= 0 && x <= 1_000_000) out.push(x);
    else if (typeof x === 'string' && x.length <= 200 && !BAD_KEYS.has(x)) out.push(/^\d+$/.test(x) && x.length < 8 ? Number(x) : x);
    else return null;
  }
  return out;
}

/** Apply one patch operation to the board; a sentence when it can't be applied. */
function applyOp(root: Record<string, unknown>, op: unknown, copy: (v: unknown, d: number) => unknown): string | null {
  if (!isObj(op)) return 'a patch operation is not an object';
  const path = readPath(op.path);
  if (!path) return 'a patch operation has a path this reader does not take';
  let cur: unknown = root;
  for (let i = 0; i < path.length - 1; i++) {
    const seg = path[i]!;
    if (!isObj(cur) && !Array.isArray(cur)) return 'a patch operation goes through a value that is not a list or an object';
    const holder = cur as Record<string | number, unknown>;
    let next = own(holder, seg) ? holder[seg] : undefined;
    if (next === undefined || next === null) {
      if (Array.isArray(holder) && (typeof seg !== 'number' || seg > holder.length)) return 'a patch operation goes past the end of a list';
      next = typeof path[i + 1] === 'number' ? [] : {};
      holder[seg] = next;
    }
    cur = next;
  }
  const last = path[path.length - 1]!;
  if (!isObj(cur) && !Array.isArray(cur)) return 'a patch operation changes a value that is not a list or an object';
  const holder = cur as Record<string | number, unknown>;
  switch (op.op) {
    case 'set':
      if (Array.isArray(holder) && (typeof last !== 'number' || last > holder.length)) return 'a patch operation sets past the end of a list';
      holder[last] = copy(op.value, 2);
      return null;
    case 'delete':
    case 'remove':
      if (Array.isArray(holder)) {
        if (typeof last !== 'number') return 'a patch operation deletes from a list without an index';
        if (last < holder.length) holder.splice(last, 1);
      } else if (own(holder, last)) delete holder[last];
      return null;
    case 'splice': {
      const arr = own(holder, last) ? holder[last] : undefined;
      if (!Array.isArray(arr)) return 'a splice does not name a list';
      const index = op.index;
      const count = op.deleteCount ?? 0;
      const values = op.values ?? [];
      if (typeof index !== 'number' || !Number.isInteger(index) || index < 0 || index > arr.length) return 'a splice has an index outside its list';
      if (typeof count !== 'number' || !Number.isInteger(count) || count < 0) return 'a splice has a count this reader does not take';
      if (!Array.isArray(values) || values.length > SIM_LIMITS.arrayItems) return 'a splice adds more than this reader takes';
      if (arr.length - Math.min(count, arr.length - index) + values.length > SIM_LIMITS.arrayItems) return 'a splice makes a list longer than this reader takes';
      arr.splice(index, count, ...values.map((x) => copy(x, 2)));
      return null;
    }
    default:
      return 'a patch operation is not one of set, splice or delete';
  }
}

// ------------------------------------------------------------------ the board after a frame

const SEATS: Record<string, PlayerId> = { player1: 0, player2: 1 };
const seatOf = (v: unknown): PlayerId | null => (typeof v === 'string' && own(SEATS, v) ? SEATS[v]! : null);

function cardIdOf(v: unknown, unknown: Set<string>): string | null {
  if (!isObj(v) || typeof v.cardId !== 'string') return null;
  const id = v.cardId;
  if (own(CARD_BY_ID, id)) return id;
  if (/^[\w-]{1,80}$/.test(id)) unknown.add(id);
  return null;
}
const list = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
const num = (v: unknown, d = 0): number => (typeof v === 'number' && Number.isFinite(v) ? v : d);
const gearOf = (c: unknown, unknown: Set<string>) => (isObj(c) ? list(c.attachments).map((a) => cardIdOf(a, unknown)) : []);

function sideOf(p: unknown, unknown: Set<string>): SimSide {
  const x = isObj(p) ? p : {};
  const hand = list(x.hand).map((c) => cardIdOf(c, unknown));
  const deckRaw = list(x.deck);
  const legends = list(x.legends)
    .filter(isObj)
    .map((c, i) => ({ c, slot: num(c.slotIndex, i) }))
    .sort((a, b) => a.slot - b.slot)
    .map(({ c, slot }) => ({ slot, id: cardIdOf(c, unknown), faceDown: c.faceDown === true, spent: c.exhausted === true, gear: gearOf(c, unknown) }));
  const eddies = list(x.eddies).filter(isObj);
  return {
    hand,
    handCount: num(x.handCount, hand.length),
    deckCount: num(x.deckCount, deckRaw.length),
    deck: deckRaw.length ? deckRaw.map((c) => cardIdOf(c, unknown)) : null,
    field: list(x.field)
      .filter(isObj)
      .map((c) => ({ id: cardIdOf(c, unknown), spent: c.exhausted === true, gear: gearOf(c, unknown) })),
    trash: list(x.trash).map((c) => cardIdOf(c, unknown)),
    eddies: eddies.length,
    eddiesSpent: eddies.filter((e) => e.exhausted === true).length,
    legends,
    gigs: list(x.gigDice)
      .filter(isObj)
      .map((g) => ({ sides: num(g.sides), value: num(g.value), owner: seatOf(g.originalOwnerId) })),
    fixer: list(x.dicePool)
      .filter((d) => isObj(d) && d.available === true)
      .map((d) => num((d as Record<string, unknown>).sides)),
  };
}

function viewOf(st: Record<string, unknown>, unknown: Set<string>): SimView {
  const game = isObj(st.game) ? st.game : {};
  const players = isObj(st.players) ? st.players : {};
  const controls = isObj(st.controls) ? st.controls : {};
  const pend = isObj(controls.pending) ? controls.pending : null;
  return {
    turn: num(game.turnNumber),
    active: seatOf(game.activePlayerId),
    first: seatOf(game.firstPlayerId),
    winner: seatOf(game.winnerId),
    sides: [sideOf(players.player1, unknown), sideOf(players.player2, unknown)],
    pending: pend ? { seat: seatOf(pend.actorId), type: cleanText(pend.type, 80), cards: list(pend.cards).map((c) => cardIdOf(c, unknown)) } : null,
  };
}

// ------------------------------------------------------------------ the players' names

const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Replaces each player's name in a text by <p1> / <p2> (longest name first, whole words). */
function scrubber(labels: [string, string]): (s: string) => string {
  const pairs = labels
    .map((l, i) => ({ l: l.trim(), tag: `<p${i + 1}>` }))
    .filter((x) => x.l.length > 0)
    .sort((a, b) => b.l.length - a.l.length)
    .map((x) => ({ re: new RegExp(`(^|[^\\p{L}\\p{N}_])${escapeRe(x.l)}(?=$|[^\\p{L}\\p{N}_])`, 'gu'), tag: x.tag }));
  return (s) => pairs.reduce((t, x) => t.replace(x.re, (_m, pre: string) => `${pre}${x.tag}`), s);
}

// ------------------------------------------------------------------ the file

const newer = (n: number) => `This file was written by a newer version of ${SIM_SITE}'s replay format (schema ${n}); this site reads schema ${SIM_SCHEMA}.`;

/** Read a replay file of cyberpunk-tcg-sim.online (already parsed from JSON). Never throws. */
export function readSimFile(input: unknown): SimRead {
  try {
    return readOrThrow(input);
  } catch (e) {
    if (e instanceof TooBig) return { ok: false, error: `This file can't be read: ${e.message}.` };
    return { ok: false, error: `This file can't be read: ${e instanceof Error ? cleanText(e.message, 200) : 'it is not a replay file'}.` };
  }
}

/** Parse a replay file's text and read it. Never throws. */
export function readSimText(text: string): SimRead {
  if (text.length > SIM_LIMITS.chars) return { ok: false, error: `This file is larger than this site reads (${Math.round(SIM_LIMITS.chars / 1e6)} MB).` };
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    return { ok: false, error: 'This file is not JSON, so it is not a replay file of cyberpunk-tcg-sim.online.' };
  }
  return readSimFile(json);
}

function readOrThrow(input: unknown): SimRead {
  if (!isObj(input)) return { ok: false, error: 'This file is not a replay file of cyberpunk-tcg-sim.online.' };
  if (input.format !== SIM_FORMAT) return { ok: false, error: `This file is not a replay file of ${SIM_SITE} (its format is not “${SIM_FORMAT}”).` };
  const schema = input.schemaVersion;
  if (typeof schema !== 'number' || !Number.isInteger(schema)) return { ok: false, error: 'This replay file does not say its schema version.' };
  if (schema > SIM_SCHEMA) return { ok: false, error: newer(schema) };
  if (schema !== SIM_SCHEMA) return { ok: false, error: `This replay file has schema ${schema}; this site reads schema ${SIM_SCHEMA} only.` };
  const match = isObj(input.match) ? input.match : {};
  const persp = isObj(match.perspective) ? match.perspective : {};
  const me = seatOf(persp.playerId);
  if (persp.kind !== 'player' || me === null) return { ok: false, error: "This replay file was not saved by one of the game's two players, so it shows no hand to review." };
  const labels: [string, string] = ['', ''];
  for (const p of list(match.players)) if (isObj(p) && seatOf(p.playerId) !== null && typeof p.label === 'string') labels[seatOf(p.playerId)!] = p.label.slice(0, 200);
  if (typeof persp.label === 'string' && !labels[me]) labels[me] = persp.label.slice(0, 200);
  const scrub = scrubber(labels);
  const result = isObj(match.result) ? match.result : {};
  const started = typeof match.startedAt === 'string' ? match.startedAt : typeof match.finishedAt === 'string' ? match.finishedAt : '';
  const day = /^\d{4}-\d{2}-\d{2}/.test(started) ? started.slice(0, 10) : null;

  const tl = isObj(input.timeline) ? input.timeline : null;
  if (!tl || !isObj(tl.initialSnapshot) || !Array.isArray(tl.frames)) return { ok: false, error: 'This replay file has no timeline of the game.' };
  if (tl.frames.length > SIM_LIMITS.frames) return { ok: false, error: `This replay file has more than ${SIM_LIMITS.frames} frames, more than this site reads.` };
  const budget = { nodes: SIM_LIMITS.nodes };
  const copy = copier(budget);
  const st = copy(tl.initialSnapshot, 0) as Record<string, unknown>;
  const unknown = new Set<string>();
  const seen = new Set<string>();
  const historyKey = (h: Record<string, unknown>) => (typeof h.id === 'string' ? `i:${h.id}` : `m:${String(h.timestamp)}:${String(h.message)}`);
  for (const h of list(st.history)) if (isObj(h)) seen.add(historyKey(h));
  const players = isObj(st.players) ? st.players : {};
  const mine = isObj(players[me === 0 ? 'player1' : 'player2']) ? (players[me === 0 ? 'player1' : 'player2'] as Record<string, unknown>) : {};
  const deckName = cleanText(mine.deckName, 80);
  const initial = viewOf(st, unknown);
  const steps: SimStep[] = [];
  let ops = 0;
  for (const f of tl.frames) {
    if (!isObj(f)) return { ok: false, error: 'A frame of this replay file is not an object.' };
    const patch = list(f.patch);
    if (patch.length > SIM_LIMITS.opsPerFrame || (ops += patch.length) > SIM_LIMITS.ops) return { ok: false, error: 'This replay file changes the board more often than this site reads.' };
    for (const op of patch) {
      const why = applyOp(st, op, copy);
      if (why) return { ok: false, error: `This replay file can't be followed: ${why} (frame ${steps.length + 1}).` };
    }
    const fresh: string[] = [];
    for (const h of list(st.history)) {
      if (!isObj(h)) continue;
      const k = historyKey(h);
      if (seen.has(k)) continue;
      seen.add(k);
      fresh.push(scrub(cleanText(h.message, SIM_LIMITS.message)));
    }
    const a = isObj(f.action) ? f.action : {};
    steps.push({
      seq: num(f.seq, steps.length + 1),
      actor: seatOf(a.actorPlayerId),
      label: scrub(cleanText(a.label, SIM_LIMITS.label)),
      turn: typeof a.turnNumber === 'number' ? a.turnNumber : null,
      msgs: fresh.reverse(),
      view: viewOf(st, unknown),
    });
  }
  return {
    ok: true,
    game: {
      me,
      result: { winner: seatOf(result.winnerId), reason: scrub(cleanText(result.reason, 200)) },
      day,
      deckName,
      initial,
      steps,
      unknownCards: [...unknown].sort(),
    },
  };
}

// ------------------------------------------------------------------ card names in the log

const fold = (s: string) =>
  s
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[’'`]/g, "'")
    .replace(/\s+/g, ' ')
    .trim();
const BY_NAME = new Map<string, string>();
const BY_SHORT = new Map<string, string[]>();
for (const c of CARDS) {
  BY_NAME.set(fold(c.displayName), c.id);
  const short = fold(c.name);
  BY_SHORT.set(short, [...(BY_SHORT.get(short) ?? []), c.id]);
}

/** The card a log line names in full (its display name, as the other site writes it), or null. */
export function cardByName(name: string): string | null {
  return BY_NAME.get(fold(name)) ?? null;
}

/** The cards a name may be: the full name's card, or every card of a short name ("Jackie Welles": three cards). */
export function cardsByName(name: string): string[] {
  const full = cardByName(name);
  if (full) return [full];
  return BY_SHORT.get(fold(name)) ?? [];
}

/** Every card a text names (full names, and short names of the part before the colon), in no order. */
export function cardsIn(text: string): Set<string> {
  const t = fold(text);
  const out = new Set<string>();
  for (const [n, id] of BY_NAME) if (n.length >= 3 && t.includes(n)) out.add(id);
  for (const [n, ids] of BY_SHORT) if (n.length >= 4 && t.includes(n)) for (const id of ids) out.add(id);
  return out;
}
