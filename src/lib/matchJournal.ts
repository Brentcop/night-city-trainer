// The match journal (feature `matchJournal`, page #/journal): the player's own log of the in-person events they play,
// kept in this browser only. An event has rounds; a round is one match: my deck, the opponent's deck as far as it was
// seen (up to three Legends, an optional name, the cards seen), each game (result, who went first, the final Gigs) and
// notes. Plain data, one versioned document (`kind: 'nct-match-journal'`, schema 1), the same in storage and in an
// export file, so a later page (a sideboard guide) can read the opponents as they are.
//
// Pure apart from loadJournal / saveJournal. Everything read from storage or a file goes through `readJournal`, which is
// strict: caps on every list and string, every string through `cleanText`, card ids checked against the card data (an
// id the data does not know is kept apart in `unknown`, shown as text only and counted nowhere). Opponents' names are
// optional, stay in this browser, and an export leaves them out unless asked (`exportJournal`).
//
// The final score of a game is the Gigs each player controlled when it ended: a player who starts a turn with 7 or more
// Gigs wins (src/engine/engine.ts, playTurn; in overtime 7 Gigs wins at once).
import { CARD_BY_ID } from '../engine/cards';
import { cleanText } from './cleanText';
import { comboOf } from './colorSplit';

export const JOURNAL_KEY = 'nct.matchJournal.v1';
export const JOURNAL_KIND = 'nct-match-journal';
export const JOURNAL_SCHEMA = 1;

/** Caps: what the reader keeps at most (and what the page lets a player type). */
export const JOURNAL_LIMITS = {
  /** a file's text, in characters */
  text: 2_000_000,
  events: 200,
  rounds: 30,
  games: 7,
  seen: 80,
  unknown: 20,
  eventName: 80,
  format: 40,
  deckName: 80,
  opponentName: 40,
  notes: 2000,
  /** Gigs a player can hold at the end of a game, at most (7 wins; a few more can be reached in one turn) */
  gigs: 20,
  /** a stored card id (the card data's ids are shorter) */
  cardId: 80,
  file: 200,
} as const;

export const RESULTS = ['win', 'loss', 'draw'] as const;
export type GameResult = (typeof RESULTS)[number];
export const RESULT_LABEL: Record<GameResult, string> = { win: 'Won', loss: 'Lost', draw: 'Draw' };

/** Who went first in a game; null = not noted. */
export type FirstPlayer = 'me' | 'them' | null;

/** How a game ended, when noted. */
export const GAME_ENDS = ['gigs', 'deck', 'time', 'concede'] as const;
export type GameEnd = (typeof GAME_ENDS)[number];
export const GAME_END_LABEL: Record<GameEnd, string> = { gigs: '7 Gigs', deck: 'Deck ran out', time: 'Time called', concede: 'Concession' };

/** A round that is not played out: a bye (counted as a match win, apart from the matchups) or an intentional draw. */
export const ROUND_KINDS = ['bye', 'intentionalDraw'] as const;
export type RoundKind = (typeof ROUND_KINDS)[number];

/** The formats offered on the page (free text is kept too, capped). */
export const FORMAT_CHOICES = ['Constructed', 'Pre-Release', '6-Pack', 'Chroming Up', 'Chooms', 'Other'] as const;

export interface JournalGame {
  result: GameResult;
  first: FirstPlayer;
  /** the Gigs I controlled when the game ended, or null */
  myGigs: number | null;
  /** the Gigs the opponent controlled when the game ended, or null */
  theirGigs: number | null;
  end: GameEnd | null;
}

export interface MyDeck {
  /** the library file (`custom:<name>` for a deck saved here) when picked, else null (typed by name) */
  file: string | null;
  name: string;
  /** the deck's Legends when picked (card ids), so the journal reads the same after the deck is gone */
  legends: string[];
}

export interface Opponent {
  /** Legend card ids seen, at most three, in the order picked */
  legends: string[];
  /** a deck name or archetype, as the player typed it */
  deckName: string;
  /** card ids seen during the match, each once */
  seen: string[];
  /** ids an imported file carried that the card data does not know: kept apart, shown as text only, never counted */
  unknown: string[];
}

export interface JournalRound {
  id: string;
  round: number;
  myDeck: MyDeck;
  opponent: Opponent;
  /** the opponent's name: optional, kept in this browser, left out of an export unless asked */
  opponentName?: string;
  kind: RoundKind | null;
  games: JournalGame[];
  notes: string;
}

export interface JournalEvent {
  id: string;
  name: string;
  /** YYYY-MM-DD, or '' */
  date: string;
  format: string;
  notes: string;
  rounds: JournalRound[];
  /** when it was created (ISO) */
  created: string;
}

export interface JournalDoc {
  kind: typeof JOURNAL_KIND;
  schema: typeof JOURNAL_SCHEMA;
  events: JournalEvent[];
  /** when it was last changed (ISO), '' if never */
  updatedAt: string;
}

export const emptyJournal = (): JournalDoc => ({ kind: JOURNAL_KIND, schema: JOURNAL_SCHEMA, events: [], updatedAt: '' });

// ---------------------------------------------------------------- card data

/** A card the data knows (any type). */
export const isCardId = (id: string): boolean => Object.prototype.hasOwnProperty.call(CARD_BY_ID, id);
/** A Legend the data knows. */
export const isLegendId = (id: string): boolean => isCardId(id) && CARD_BY_ID[id]!.type === 'Legend';

/** The opponent's colour pill from the Legends seen: one letter per Legend, a '?' for each one not seen ("RR?"). */
export function opponentPill(legends: readonly string[]): string {
  const known = legends.filter(isLegendId).slice(0, 3);
  return comboOf(known) + '?'.repeat(3 - known.length);
}

// ---------------------------------------------------------------- ids

const ID = /^[a-z0-9]{1,24}$/;
let seq = 0;
/** A new id for an event or a round (base 36 time and a counter). */
export const newJournalId = (prefix: 'e' | 'r', now = Date.now()) => `${prefix}${now.toString(36)}${(seq++ % 1296).toString(36)}`;

// ---------------------------------------------------------------- the strict reader

export type ReadResult = { ok: true; doc: JournalDoc; problems: string[] } | { ok: false; why: string };

const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const ISO_OK = (v: unknown): string => (typeof v === 'string' && v.length <= 40 && !Number.isNaN(Date.parse(v)) ? v : '');
const validDate = (v: unknown): string => {
  if (typeof v !== 'string' || !DATE.test(v)) return '';
  const d = new Date(`${v}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === v ? v : '';
};
const gigsOf = (v: unknown): number | null => (typeof v === 'number' && Number.isInteger(v) && v >= 0 && v <= JOURNAL_LIMITS.gigs ? v : null);
const pick = <T extends string>(v: unknown, list: readonly T[]): T | null => (typeof v === 'string' && (list as readonly string[]).includes(v) ? (v as T) : null);
/** A list from an untrusted value: an array cut to `max`, else empty. */
const listOf = (v: unknown, max: number): unknown[] => (Array.isArray(v) ? v.slice(0, max) : []);

/** Card ids from an untrusted list: known ones that pass `ok` kept once each, the rest (cleaned) apart. */
function readIds(v: unknown, max: number, ok: (id: string) => boolean, unknown: string[]): string[] {
  const out: string[] = [];
  for (const x of listOf(v, max * 2)) {
    if (typeof x !== 'string') continue;
    const id = x.length <= JOURNAL_LIMITS.cardId ? x : '';
    if (id && ok(id)) {
      if (!out.includes(id) && out.length < max) out.push(id);
    } else {
      const t = cleanText(x, JOURNAL_LIMITS.cardId);
      if (t && !unknown.includes(t) && unknown.length < JOURNAL_LIMITS.unknown) unknown.push(t);
    }
  }
  return out;
}

function readGame(v: unknown): JournalGame | null {
  if (!isObj(v)) return null;
  const result = pick(v.result, RESULTS);
  if (!result) return null;
  return { result, first: v.first === 'me' || v.first === 'them' ? v.first : null, myGigs: gigsOf(v.myGigs), theirGigs: gigsOf(v.theirGigs), end: pick(v.end, GAME_ENDS) };
}

function readMyDeck(v: unknown): MyDeck {
  const o = isObj(v) ? v : {};
  const file = typeof o.file === 'string' && o.file.length > 0 && o.file.length <= JOURNAL_LIMITS.file ? cleanText(o.file, JOURNAL_LIMITS.file) || null : null;
  return { file, name: cleanText(o.name, JOURNAL_LIMITS.deckName), legends: readIds(o.legends, 3, isLegendId, []) };
}

function readOpponent(v: unknown): Opponent {
  const o = isObj(v) ? v : {};
  const unknown: string[] = [];
  // ids an earlier file kept apart stay apart (cleaned again)
  for (const x of listOf(o.unknown, JOURNAL_LIMITS.unknown)) {
    const t = cleanText(x, JOURNAL_LIMITS.cardId);
    if (t && !unknown.includes(t)) unknown.push(t);
  }
  const legends = readIds(o.legends, 3, isLegendId, unknown);
  const seen = readIds(o.seen, JOURNAL_LIMITS.seen, (id) => isCardId(id) && !isLegendId(id), unknown);
  return { legends, deckName: cleanText(o.deckName, JOURNAL_LIMITS.deckName), seen, unknown };
}

function readRound(v: unknown, ids: Set<string>, n: number): JournalRound | null {
  if (!isObj(v)) return null;
  let id = typeof v.id === 'string' && ID.test(v.id) && !ids.has(v.id) ? v.id : '';
  if (!id) id = `r${n.toString(36)}x${ids.size.toString(36)}`;
  while (ids.has(id)) id += 'x';
  ids.add(id);
  const round = typeof v.round === 'number' && Number.isInteger(v.round) && v.round >= 1 && v.round <= 99 ? v.round : n;
  const games = listOf(v.games, JOURNAL_LIMITS.games).map(readGame).filter((g): g is JournalGame => !!g);
  const name = cleanText(v.opponentName, JOURNAL_LIMITS.opponentName);
  return {
    id,
    round,
    myDeck: readMyDeck(v.myDeck),
    opponent: readOpponent(v.opponent),
    ...(name ? { opponentName: name } : {}),
    kind: pick(v.kind, ROUND_KINDS),
    games,
    notes: cleanNotes(v.notes),
  };
}

/** Notes keep their line breaks (cleanText would fold them): each line cleaned, at most `notes` characters in all. */
export function cleanNotes(v: unknown, max: number = JOURNAL_LIMITS.notes): string {
  if (typeof v !== 'string') return '';
  const lines = v.split(/\r\n|\r|\n/).slice(0, 200).map((l) => cleanText(l, max));
  return [...lines.join('\n').replace(/\n{3,}/g, '\n\n').trim()].slice(0, max).join('');
}

function readEvent(v: unknown, ids: Set<string>, n: number): JournalEvent | null {
  if (!isObj(v)) return null;
  let id = typeof v.id === 'string' && ID.test(v.id) && !ids.has(v.id) ? v.id : '';
  if (!id) id = `e${n.toString(36)}x${ids.size.toString(36)}`;
  while (ids.has(id)) id += 'x';
  ids.add(id);
  const roundIds = new Set<string>();
  const rounds = listOf(v.rounds, JOURNAL_LIMITS.rounds)
    .map((r, i) => readRound(r, roundIds, i + 1))
    .filter((r): r is JournalRound => !!r);
  return {
    id,
    name: cleanText(v.name, JOURNAL_LIMITS.eventName) || 'Event',
    date: validDate(v.date),
    format: cleanText(v.format, JOURNAL_LIMITS.format),
    notes: cleanNotes(v.notes),
    rounds,
    created: ISO_OK(v.created),
  };
}

/**
 * A journal from untrusted input (storage or a file, parsed or as text): strict and capped. Refused (ok: false) when it
 * is not a journal or is from a newer schema; otherwise every part that can be read is kept, and `problems` says what
 * was dropped or kept apart.
 */
export function readJournal(input: unknown): ReadResult {
  let v = input;
  if (typeof input === 'string') {
    if (input.length > JOURNAL_LIMITS.text) return { ok: false, why: `The file is too large for a match journal (over ${JOURNAL_LIMITS.text.toLocaleString('en-US')} characters).` };
    try {
      v = JSON.parse(input);
    } catch {
      return { ok: false, why: 'The file is not a match journal (it is not valid JSON).' };
    }
  }
  if (!isObj(v) || v.kind !== JOURNAL_KIND) return { ok: false, why: 'The file is not a match journal.' };
  if (typeof v.schema !== 'number' || v.schema > JOURNAL_SCHEMA) return { ok: false, why: 'The match journal was saved by a newer version of the site; reload the page to get it.' };
  if (v.schema < 1) return { ok: false, why: 'The match journal has an unknown schema.' };
  const problems: string[] = [];
  const rawEvents = Array.isArray(v.events) ? v.events : [];
  if (rawEvents.length > JOURNAL_LIMITS.events) problems.push(`Only the first ${JOURNAL_LIMITS.events} events were read.`);
  const ids = new Set<string>();
  const events: JournalEvent[] = [];
  let droppedEvents = 0;
  let droppedRounds = 0;
  let droppedGames = 0;
  let cutRounds = 0;
  let unknownIds = 0;
  rawEvents.slice(0, JOURNAL_LIMITS.events).forEach((x, i) => {
    const e = readEvent(x, ids, i + 1);
    if (!e) return void droppedEvents++;
    const rawRounds = isObj(x) && Array.isArray(x.rounds) ? x.rounds : [];
    if (rawRounds.length > JOURNAL_LIMITS.rounds) cutRounds++;
    droppedRounds += Math.min(rawRounds.length, JOURNAL_LIMITS.rounds) - e.rounds.length;
    rawRounds.slice(0, JOURNAL_LIMITS.rounds).forEach((r) => {
      const g = isObj(r) && Array.isArray(r.games) ? r.games.slice(0, JOURNAL_LIMITS.games) : [];
      droppedGames += g.filter((y) => !readGame(y)).length;
    });
    for (const r of e.rounds) unknownIds += r.opponent.unknown.length;
    events.push(e);
  });
  if (droppedEvents) problems.push(`${droppedEvents} event${droppedEvents === 1 ? ' was' : 's were'} not readable and left out.`);
  if (cutRounds) problems.push(`Only the first ${JOURNAL_LIMITS.rounds} rounds of an event were read.`);
  if (droppedRounds) problems.push(`${droppedRounds} round${droppedRounds === 1 ? ' was' : 's were'} not readable and left out.`);
  if (droppedGames) problems.push(`${droppedGames} game${droppedGames === 1 ? ' was' : 's were'} not readable and left out.`);
  if (unknownIds) problems.push(`${unknownIds} card${unknownIds === 1 ? '' : 's'} the card data does not know, or not in ${unknownIds === 1 ? 'its' : 'their'} place (a card among the Legends), ${unknownIds === 1 ? 'is' : 'are'} kept apart and not counted.`);
  return { ok: true, doc: { kind: JOURNAL_KIND, schema: JOURNAL_SCHEMA, events, updatedAt: ISO_OK(v.updatedAt) }, problems };
}

// ---------------------------------------------------------------- export and import

/** The export document: opponents' names are left out unless `withNames`. */
export function exportJournal(doc: JournalDoc, o: { withNames?: boolean } = {}): JournalDoc {
  return {
    ...doc,
    events: doc.events.map((e) => ({
      ...e,
      rounds: e.rounds.map((r) => {
        if (o.withNames || r.opponentName === undefined) return r;
        const { opponentName: _drop, ...rest } = r;
        void _drop;
        return rest;
      }),
    })),
  };
}

export const journalFileText = (doc: JournalDoc, o: { withNames?: boolean } = {}) => `${JSON.stringify(exportJournal(doc, o), null, 1)}\n`;
export const journalFileName = (now = new Date()) => `match-journal-${now.toISOString().slice(0, 10)}.json`;

/** True when any round of the journal names an opponent. */
export const hasOpponentNames = (doc: JournalDoc) => doc.events.some((e) => e.rounds.some((r) => !!r.opponentName));

/**
 * Add an imported journal's events to this one: an event whose id is already here is kept as it is (the file's copy is
 * skipped); the rest are added, up to the cap.
 */
export function mergeJournal(into: JournalDoc, from: JournalDoc): { doc: JournalDoc; added: number; skipped: number } {
  const have = new Set(into.events.map((e) => e.id));
  const add: JournalEvent[] = [];
  let skipped = 0;
  for (const e of from.events) {
    if (have.has(e.id) || into.events.length + add.length >= JOURNAL_LIMITS.events) skipped++;
    else (add.push(e), have.add(e.id));
  }
  return { doc: { ...into, events: [...into.events, ...add] }, added: add.length, skipped };
}

// ---------------------------------------------------------------- edits (pure: each returns a new document)

const touch = (doc: JournalDoc, events: JournalEvent[]): JournalDoc => ({ ...doc, events });

export function addEvent(doc: JournalDoc, e: { name: string; date: string; format: string }, now = new Date()): { doc: JournalDoc; id: string } {
  const id = newJournalId('e', now.getTime());
  const ev: JournalEvent = {
    id,
    name: cleanText(e.name, JOURNAL_LIMITS.eventName) || 'Event',
    date: validDate(e.date),
    format: cleanText(e.format, JOURNAL_LIMITS.format),
    notes: '',
    rounds: [],
    created: now.toISOString(),
  };
  return { doc: touch(doc, [ev, ...doc.events].slice(0, JOURNAL_LIMITS.events)), id };
}

export function updateEvent(doc: JournalDoc, id: string, patch: Partial<Pick<JournalEvent, 'name' | 'date' | 'format' | 'notes'>>): JournalDoc {
  return touch(
    doc,
    doc.events.map((e) =>
      e.id !== id
        ? e
        : {
            ...e,
            ...(patch.name !== undefined ? { name: cleanText(patch.name, JOURNAL_LIMITS.eventName) } : {}),
            ...(patch.date !== undefined ? { date: validDate(patch.date) } : {}),
            ...(patch.format !== undefined ? { format: cleanText(patch.format, JOURNAL_LIMITS.format) } : {}),
            ...(patch.notes !== undefined ? { notes: cleanNotes(patch.notes) } : {}),
          },
    ),
  );
}

export const removeEvent = (doc: JournalDoc, id: string): JournalDoc => touch(doc, doc.events.filter((e) => e.id !== id));

const emptyOpponent = (): Opponent => ({ legends: [], deckName: '', seen: [], unknown: [] });

/** A new round: numbered after the last, my deck carried forward from it. */
export function addRound(doc: JournalDoc, eventId: string, now = Date.now()): { doc: JournalDoc; id: string | null } {
  const ev = doc.events.find((e) => e.id === eventId);
  if (!ev || ev.rounds.length >= JOURNAL_LIMITS.rounds) return { doc, id: null };
  const last = ev.rounds[ev.rounds.length - 1];
  const id = newJournalId('r', now);
  const r: JournalRound = {
    id,
    round: Math.min(99, (last ? Math.max(...ev.rounds.map((x) => x.round)) : 0) + 1),
    myDeck: last ? { ...last.myDeck, legends: [...last.myDeck.legends] } : { file: null, name: '', legends: [] },
    opponent: emptyOpponent(),
    kind: null,
    games: [],
    notes: '',
  };
  return { doc: touch(doc, doc.events.map((e) => (e.id === eventId ? { ...e, rounds: [...e.rounds, r] } : e))), id };
}

function mapRound(doc: JournalDoc, eventId: string, roundId: string, f: (r: JournalRound) => JournalRound): JournalDoc {
  return touch(
    doc,
    doc.events.map((e) => (e.id === eventId ? { ...e, rounds: e.rounds.map((r) => (r.id === roundId ? f(r) : r)) } : e)),
  );
}

export const removeRound = (doc: JournalDoc, eventId: string, roundId: string): JournalDoc =>
  touch(doc, doc.events.map((e) => (e.id === eventId ? { ...e, rounds: e.rounds.filter((r) => r.id !== roundId) } : e)));

export function setRoundNumber(doc: JournalDoc, eventId: string, roundId: string, n: number): JournalDoc {
  if (!Number.isInteger(n) || n < 1 || n > 99) return doc;
  return mapRound(doc, eventId, roundId, (r) => ({ ...r, round: n }));
}

export function setMyDeck(doc: JournalDoc, eventId: string, roundId: string, d: { file: string | null; name: string; legends: readonly string[] }): JournalDoc {
  const deck = readMyDeck(d);
  return mapRound(doc, eventId, roundId, (r) => ({ ...r, myDeck: deck }));
}

export function setOpponentLegend(doc: JournalDoc, eventId: string, roundId: string, slot: number, id: string | null): JournalDoc {
  if (slot < 0 || slot > 2 || (id !== null && !isLegendId(id))) return doc;
  return mapRound(doc, eventId, roundId, (r) => {
    const l: (string | null)[] = [r.opponent.legends[0] ?? null, r.opponent.legends[1] ?? null, r.opponent.legends[2] ?? null];
    l[slot] = id;
    const legends = l.filter((x, i): x is string => !!x && l.indexOf(x) === i);
    return { ...r, opponent: { ...r.opponent, legends } };
  });
}

export const setOpponentDeckName = (doc: JournalDoc, eventId: string, roundId: string, name: string): JournalDoc =>
  mapRound(doc, eventId, roundId, (r) => ({ ...r, opponent: { ...r.opponent, deckName: cleanText(name, JOURNAL_LIMITS.deckName) } }));

export const setOpponentName = (doc: JournalDoc, eventId: string, roundId: string, name: string): JournalDoc =>
  mapRound(doc, eventId, roundId, (r) => {
    const n = cleanText(name, JOURNAL_LIMITS.opponentName);
    const { opponentName: _old, ...rest } = r;
    void _old;
    return n ? { ...rest, opponentName: n } : rest;
  });

export function addSeen(doc: JournalDoc, eventId: string, roundId: string, id: string): JournalDoc {
  if (!isCardId(id) || isLegendId(id)) return doc;
  return mapRound(doc, eventId, roundId, (r) =>
    r.opponent.seen.includes(id) || r.opponent.seen.length >= JOURNAL_LIMITS.seen ? r : { ...r, opponent: { ...r.opponent, seen: [...r.opponent.seen, id] } },
  );
}

export const removeSeen = (doc: JournalDoc, eventId: string, roundId: string, id: string): JournalDoc =>
  mapRound(doc, eventId, roundId, (r) => ({ ...r, opponent: { ...r.opponent, seen: r.opponent.seen.filter((x) => x !== id) } }));

export const setRoundKind = (doc: JournalDoc, eventId: string, roundId: string, kind: RoundKind | null): JournalDoc =>
  mapRound(doc, eventId, roundId, (r) => ({ ...r, kind }));

export const setRoundNotes = (doc: JournalDoc, eventId: string, roundId: string, notes: string): JournalDoc =>
  mapRound(doc, eventId, roundId, (r) => ({ ...r, notes: cleanNotes(notes) }));

/**
 * Who goes first in the next game, by default: the loser of the previous game (a draw keeps the previous order), or
 * null for the first game of a match (the roll decides; the player picks).
 */
export function defaultFirst(games: readonly JournalGame[]): FirstPlayer {
  const prev = games[games.length - 1];
  if (!prev) return null;
  if (prev.result === 'win') return 'them';
  if (prev.result === 'loss') return 'me';
  return prev.first;
}

/** One tap: a game with its result, who went first by default, no Gigs yet. */
export function addGame(doc: JournalDoc, eventId: string, roundId: string, result: GameResult): JournalDoc {
  return mapRound(doc, eventId, roundId, (r) =>
    r.games.length >= JOURNAL_LIMITS.games ? r : { ...r, games: [...r.games, { result, first: defaultFirst(r.games), myGigs: null, theirGigs: null, end: null }] },
  );
}

export function updateGame(doc: JournalDoc, eventId: string, roundId: string, index: number, patch: Partial<JournalGame>): JournalDoc {
  return mapRound(doc, eventId, roundId, (r) => ({
    ...r,
    games: r.games.map((g, i) => {
      if (i !== index) return g;
      const next = readGame({ ...g, ...patch });
      return next ?? g;
    }),
  }));
}

export const removeGame = (doc: JournalDoc, eventId: string, roundId: string, index: number): JournalDoc =>
  mapRound(doc, eventId, roundId, (r) => ({ ...r, games: r.games.filter((_, i) => i !== index) }));

// ---------------------------------------------------------------- storage

export type LoadResult = { doc: JournalDoc; newer: boolean; problems: string[] };

/** The journal in this browser: empty when nothing is saved or storage is blocked; `newer` when a newer version saved it. */
export function loadJournal(): LoadResult {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(JOURNAL_KEY);
  } catch {
    return { doc: emptyJournal(), newer: false, problems: ['This browser blocks storage: the journal cannot be kept here.'] };
  }
  if (!raw) return { doc: emptyJournal(), newer: false, problems: [] };
  const r = readJournal(raw);
  if (r.ok) return { doc: r.doc, newer: false, problems: r.problems };
  const newer = /newer version/.test(r.why);
  return { doc: emptyJournal(), newer, problems: [r.why] };
}

export const JOURNAL_CHANGED = 'nct:journal-changed';

/** Save the journal (stamped). False when storage refused it (full or blocked): the page says so. */
export function saveJournal(doc: JournalDoc, now = new Date().toISOString()): boolean {
  try {
    localStorage.setItem(JOURNAL_KEY, JSON.stringify({ ...doc, updatedAt: now }));
  } catch {
    return false;
  }
  try {
    if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') window.dispatchEvent(new Event(JOURNAL_CHANGED));
  } catch {
    /* no window */
  }
  return true;
}
