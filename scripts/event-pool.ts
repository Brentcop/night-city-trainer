// Pools recorded tournament events for the power ratings (scripts/ratings.ts): every game for the fit, and tournament
// results (events, titles, top 8s, finishes, match records) from standard events only. Pure, so it is tested directly.
//
//   - Games: every recorded event counts, whatever its format or pairing method (custom events too). A deck entered
//     twice ("X #2", src/lib/eventFormats.ts) plays as X; its games against its own copy are left out. The extraction is
//     src/lib/ratingGames.ts, which the upset yardstick (src/lib/eventUpsets.ts) also reads.
//   - Results: titles, top-8 counts, finishes and Swiss records come from the events whose places count
//     (src/lib/eventPlaces.ts `placesCount`: standard Swiss events, two-day events and drawn fields, the owner's rule of
//     2026-12-04); an event with another format, or pairings or seeds set by hand, is skipped. A deck with several
//     entries in one event counts it once (its best entry's place), and their matches against each other are left out.
//   - Formats: only constructed events are pooled (`isConstructedEvent`, src/lib/playFormat.ts). Any other is not seen at
//     all: neither pooled nor listed as left out, and never "the newest event".
//   - Rating runs (data/series/run-N.json, docs/SERIES.md) are pooled beside the events: their games count, they have
//     no results. With runs in the pool, "the newest" (whose sim version and bot are pooled) is the newest by date.
//   - Pooled by list (`currentListGate`): a game counts only when both seats played the library's current list of their
//     deck (or a deck no longer in the library), so an edited list starts unrated.
import { entrantBase, type EventSetup } from '../src/lib/eventFormats';
import { eventRatedGames, type ListGate, type StoredList } from '../src/lib/ratingGames';
import { isConstructedEvent } from '../src/lib/playFormat';
import { placesCount } from '../src/lib/eventPlaces';
import { listFingerprint } from '../src/engine/deck';

/** The parts of a recorded event the pool reads. */
export interface PoolEvent {
  /** a rating run's kind (scripts/lib-node.ts RATING_RUN_KIND); absent on events */
  kind?: unknown;
  decks?: Readonly<Record<string, StoredList>>;
  champion: string | null;
  custom?: boolean;
  /** another format than constructed (src/lib/playFormat.ts): not pooled */
  playFormat?: unknown;
  setup?: Pick<EventSetup, 'entrants'> & Partial<Pick<EventSetup, 'format' | 'pairings' | 'cutSeeds' | 'seats'>>;
  standings: { deck: string; mw: number; ml: number; gw: number; gl: number }[];
  rounds: { matches: { a: string; b: string | null; winner?: string | null; games: { first: 0 | 1; winner: 0 | 1 | 'tie' }[] }[] }[];
  bracket: { matches: { a: string; b: string | null; games: { first: 0 | 1; winner: 0 | 1 | 'tie' }[] }[] }[];
}
export interface PooledGame {
  a: string;
  b: string;
  first: 0 | 1;
  /** score for a: 1, 0.5, 0 */
  s: number;
}
export interface DeckResults {
  events: number;
  titles: number;
  top8: number;
  finishes: number[];
  mw: number;
  ml: number;
  gw: number;
  gl: number;
}

// ---------------------------------------------------------------- which events are pooled (SIM-7)

/** The parts of an event the pool filter reads. */
export interface PoolKeyEvent {
  id: number | string;
  simVersion?: number;
  bot?: string;
  /** read only when the pool holds a rating run (`kind`): the newest is then the newest by date */
  date?: string;
  kind?: unknown;
  playFormat?: unknown;
}
/** Which events to pool: a sim version and a bot, each 'latest' (the newest event's), 'all', or a value. */
export interface PoolFilter {
  simVersion?: number | 'latest' | 'all';
  bot?: string | 'latest' | 'all';
}
export interface PoolSelection<E> {
  kept: E[];
  /** events left out, with why */
  excluded: { id: number | string; simVersion: number | null; bot: string }[];
  /** the sim version and bot pooled ('all' when not filtered) */
  simVersion: number | null | 'all';
  bot: string | 'all';
  /** every (sim version, bot) group among the recorded events, newest first */
  groups: { simVersion: number | null; bot: string; events: number }[];
  /** one line per thing a reader should know: a mix that was split, or a mix that was pooled */
  warnings: string[];
}

const keyVersion = (e: PoolKeyEvent) => (typeof e.simVersion === 'number' ? e.simVersion : null);
const keyBot = (e: PoolKeyEvent) => e.bot ?? '?';
const byId = (a: PoolKeyEvent, b: PoolKeyEvent) => (typeof a.id === 'number' && typeof b.id === 'number' ? a.id - b.id : String(a.id).localeCompare(String(b.id), undefined, { numeric: true }));
const RUN_KIND = 'nct-rating-run';
/** By recorded date, then id (events before runs on the same date): used only when the pool holds a rating run. */
const byDate = (a: PoolKeyEvent, b: PoolKeyEvent) => (a.date ?? '').localeCompare(b.date ?? '') || (a.kind === RUN_KIND ? 1 : 0) - (b.kind === RUN_KIND ? 1 : 0) || byId(a, b);
const groupName = (v: number | null, bot: string) => `sim v${v ?? '?'} ${bot}`;

/**
 * Pick the events whose games may be pooled (ratings, head-to-heads). The default pools only the sim version and bot of
 * the newest recorded event, so a re-recorded field never mixes silently with older games; 'all' pools them anyway,
 * with a warning line. Events keep their order; those of another format than constructed are not seen at all.
 */
export function selectEvents<E extends PoolKeyEvent>(recorded: readonly E[], f: PoolFilter = {}): PoolSelection<E> {
  const events = recorded.filter(isConstructedEvent);
  const runs = events.some((e) => e.kind === RUN_KIND);
  const order = runs ? byDate : byId;
  const newest = [...events].sort(order).at(-1);
  const fv = f.simVersion ?? 'latest';
  const fb = f.bot ?? 'latest';
  const wantV: number | null | 'all' = fv === 'latest' ? (newest ? keyVersion(newest) : null) : fv;
  const wantB: string = fb === 'latest' ? (newest ? keyBot(newest) : '?') : fb;
  const counts = new Map<string, { simVersion: number | null; bot: string; events: number; last: E }>();
  for (const e of [...events].sort(order)) {
    const k = `${keyVersion(e)}\u0000${keyBot(e)}`;
    const g = counts.get(k) ?? { simVersion: keyVersion(e), bot: keyBot(e), events: 0, last: e };
    g.events++;
    g.last = e;
    counts.set(k, g);
  }
  const groups = [...counts.values()].sort((a, b) => order(b.last, a.last)).map(({ simVersion, bot, events: n }) => ({ simVersion, bot, events: n }));
  const kept: E[] = [];
  const excluded: PoolSelection<E>['excluded'] = [];
  for (const e of events) {
    const okV = wantV === 'all' || keyVersion(e) === wantV;
    const okB = wantB === 'all' || keyBot(e) === wantB;
    if (okV && okB) kept.push(e);
    else excluded.push({ id: e.id, simVersion: keyVersion(e), bot: keyBot(e) });
  }
  const warnings: string[] = [];
  const list = groups.map((g) => `${groupName(g.simVersion, g.bot)} (${g.events} event${g.events === 1 ? '' : 's'})`).join(', ');
  if (excluded.length) warnings.push(`warning: the recorded events mix sim versions or bots (${list}); pooling ${wantV === 'all' ? 'every version' : `sim v${wantV ?? '?'}`} with ${wantB === 'all' ? 'every bot' : wantB} only, ${excluded.length} event(s) left out (--sim-version all --bot all pools them)`);
  else if (groups.length > 1) warnings.push(`warning: pooling events from different sim versions or bots: ${list}`);
  return { kept, excluded, simVersion: wantV, bot: wantB, groups, warnings };
}

/** `--sim-version` and `--bot` values: 'latest' (default), 'all', or a value. */
export function parsePoolFilter(v: { 'sim-version'?: string; bot?: string }): PoolFilter {
  const sv = v['sim-version'] ?? 'latest';
  return { simVersion: sv === 'latest' || sv === 'all' ? sv : Number(sv), bot: v.bot ?? 'latest' };
}
/** Validates a --sim-version value for cli(). */
export const checkSimVersionFlag = (s: string) => (s === 'latest' || s === 'all' || /^\d+$/.test(s) ? undefined : 'latest, all, or a version number');

/** What an aggregate file records about events it left out (absent when every recorded event was pooled). */
export interface PoolRecord {
  simVersion: number | null | 'all';
  bot: string | 'all';
  excluded: { id: number | string; simVersion: number | null; bot: string }[];
}
export const poolRecord = (s: PoolSelection<unknown>): PoolRecord | undefined => (s.excluded.length ? { simVersion: s.simVersion, bot: s.bot, excluded: s.excluded } : undefined);

export function poolEvents(events: readonly PoolEvent[], gate?: ListGate): { games: PooledGame[]; results: Record<string, DeckResults>; customEvents: number; runs: number } {
  const games: PooledGame[] = [];
  const results: Record<string, DeckResults> = {};
  let customEvents = 0;
  let runs = 0;
  for (const e of events) {
    if (!isConstructedEvent(e)) continue;
    const n = e.standings.length;
    const base = (name: string) => entrantBase(e.setup, name);
    if (e.kind === RUN_KIND) runs++;
    // places count for standard events, two-day events and drawn fields (src/lib/eventPlaces.ts); the rest are custom
    else if (!placesCount(e)) customEvents++;
    else {
      // a deck with several entries ("X #2") counts the event once: its best entry (standings are in order) is its
      // finish and its top 8; its Swiss record is all its entries' together, less the matches they played each other
      const placed = new Set<string>();
      e.standings.forEach((s, i) => {
        const d = base(s.deck);
        const r = (results[d] ??= { events: 0, titles: 0, top8: 0, finishes: [], mw: 0, ml: 0, gw: 0, gl: 0 });
        r.mw += s.mw;
        r.ml += s.ml;
        r.gw += s.gw;
        r.gl += s.gl;
        if (placed.has(d)) return;
        placed.add(d);
        r.events++;
        r.finishes.push(1 - i / Math.max(1, n - 1));
        if (i < 8) r.top8++;
      });
      for (const round of e.rounds)
        for (const m of round.matches) {
          if (m.b === null || base(m.a) !== base(m.b)) continue;
          const r = results[base(m.a)];
          if (!r) continue;
          // one entry won what the other lost: take both out
          if (m.winner) (r.mw--, r.ml--);
          for (const g of m.games) if (g.winner !== 'tie') (r.gw--, r.gl--);
        }
      const champ = e.champion ? results[base(e.champion)] : undefined;
      if (champ) champ.titles++;
    }
    // the fit's games: one definition, shared with the upset yardstick (src/lib/ratingGames.ts)
    games.push(...eventRatedGames(e, gate));
  }
  return { games, results, customEvents, runs };
}

/** A library deck as the gate reads it. */
export interface GateDeck {
  deck: { name: string; legends: readonly string[]; main: readonly string[] };
}
/**
 * The pools' list rule: a seat's game counts when its deck is not in the library (a retired list keeps its games) or
 * the list the event or run stored for it is the library's current list of that deck (listFingerprint: Legends and
 * main deck, whatever the order or sideboard). A stored list that is missing counts, as before.
 */
export function currentListGate(library: readonly GateDeck[]): ListGate {
  const current = new Map<string, Set<string>>();
  for (const d of library) {
    const s = current.get(d.deck.name) ?? new Set<string>();
    s.add(listFingerprint({ legends: [...d.deck.legends], main: [...d.deck.main] }));
    current.set(d.deck.name, s);
  }
  const memo = new WeakMap<object, string>();
  const fp = (l: Required<StoredList>) => {
    let x = memo.get(l);
    if (x === undefined) memo.set(l, (x = listFingerprint({ legends: [...l.legends], main: [...l.main] })));
    return x;
  };
  return (deck, list) => {
    const want = current.get(deck);
    return !want || !list?.legends || !list.main || want.has(fp(list as Required<StoredList>));
  };
}
