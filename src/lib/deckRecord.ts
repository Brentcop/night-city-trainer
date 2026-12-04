// A deck's recorded results in one summary: tournament games and win rate, seat split, record against the meta,
// best and worst matchups, event finishes and power rank. Only figures of the current simulator (ROADMAP3 STAT-4): a source
// of another version, or of none it names, is never picked; it is kept apart (`old…`) for the page's History block.
// Pure: every source is passed in, so the Home page, the gallery and the profile can each bind only the data they load.
// The season leaderboard row is judged on its own seasons (staleLeaderRow, src/lib/parentStrength.ts), never on the
// seasons file's minimum version: a row with only current seasons behind it is current.
import { CURRENT_SIM_VERSION, isHistorical, parseWL, ratingsHistorical, type RatingsFile } from './playedRecord';
import { staleLeaderRow } from './parentStrength';
import { entrantDeckName } from './entrants';
import { isConstructedEvent } from './playFormat';
import { placesCount } from './eventPlaces';
export * from './playedRecord';

export interface EventLite {
  id: number;
  date: string;
  champion: string | null;
  simVersion?: number;
  /** custom (src/lib/eventFormats.ts): another format, two days, a drawn field with copies, or arranged by hand */
  custom?: boolean;
  /** a custom event whose places count all the same (src/lib/eventPlaces.ts; the events index's mark) */
  placesCount?: boolean;
  /** the format of a non-Swiss event (absent for Swiss) */
  kind?: string;
  /** another format than constructed (src/lib/playFormat.ts): nothing of it is a deck's finish */
  playFormat?: string;
  top8: { deck: string }[];
  standings: { deck: string; record: string; games: string }[];
}
/** A matchup from the deck's side: `w` is the win rate (ties half), fw/fg and sw/sg wins/games on the play and draw. */
export interface MatchLine {
  opp: string;
  oppFile?: string;
  g: number;
  w: number;
  fw?: number;
  fg?: number;
  sw?: number;
  sg?: number;
  /** the matchup estimate shrunk toward the power ratings (tournament head-to-heads from h2h.json with a model) */
  est?: number;
}
export interface H2HFile {
  events: number;
  decks: string[];
  /** [i, j, wins of i vs j (ties half), games], i < j */
  pairs: [number, number, number, number][];
  /** the shrunk estimate of i beating j per entry of `pairs` (src/lib/h2hModel.ts; absent in older files) */
  shrunk?: number[];
  /** the pool's simulator version (absent in older files) */
  manifest?: { simVersion?: number | null; bot?: { level?: string } | null; createdAt?: string };
}

export interface RecordSources {
  name: string;
  ratings?: RatingsFile;
  events?: EventLite[];
  /** large-sample finals vs the meta archetypes (deckReports.json) */
  finals?: { overall: number; games: number; rows: MatchLine[] };
  /** dedicated head-to-head runs (deckReports.json) */
  h2h?: MatchLine[];
  /** pooled tournament head-to-heads (public/data/h2h.json, loaded lazily) */
  eventH2H?: MatchLine[];
  /** telemetry report (analysis.json) */
  telemetry?: { games: number; wr: number; wrFirst: number; wrSecond: number };
  /**
   * season leaderboard row with its rank; `seasons` are the row's per-season figures, whose keys say which seasons added
   * to it (absent or empty: nothing says when it was played, so historical)
   */
  leader?: { rank: number; of: number; rating: number; vsMeta: number; metaG: number; percentile: number; seasons?: Readonly<Record<string, unknown>> | null };
  /**
   * simulator version of each non-event source, from its manifest; missing means it predates versioning (historical).
   * `reports` is the finals' and the head-to-head runs', `finals` the finals' alone when they differ.
   * `seasons` is each recorded season's own version (seasonVersions in src/lib/parentStrength.ts; null: none recorded).
   */
  versions?: { reports?: number; finals?: number; telemetry?: number; seasons?: Readonly<Record<string, number | null>>; h2h?: number | null };
  simVersion?: number;
  /** whether a name is a library deck's: lets a finish of the deck's second entry ("X #2") count (eventFinishes) */
  isDeck?: (name: string) => boolean;
}

export interface Finish {
  id: number;
  date: string;
  place: number;
  of: number;
  record: string;
  games: string;
  top8: boolean;
  champion: boolean;
}

export interface TournamentRecord {
  games: number;
  /** Swiss game record (top-cut games count in `games` only) */
  won: number;
  lost: number;
  wr: number | null;
  expected: { v: number; lo: number; hi: number };
  wrMeta: number | null;
  rank: number;
  of: number;
  events: number;
  titles: number;
  top8: number;
  matches: string;
}

export interface DeckRecord {
  /** anything at all is recorded, older figures included */
  hasAny: boolean;
  /** from the power ratings, when they were fitted on the current simulator */
  tournament?: TournamentRecord;
  /** the same from ratings of an older simulator (then `tournament` is absent) */
  oldTournament?: TournamentRecord;
  /** finishes in events of the current simulator, newest first; `oldFinishes` the others */
  finishes: Finish[];
  oldFinishes: Finish[];
  seats?: { first: number; second: number; firstN: number | null; secondN: number | null; games: number; source: 'finals' | 'h2h' | 'telemetry' };
  vsMeta?: { wr: number; n: number; source: 'finals' | 'seasons' };
  matchups?: { best: MatchLine; worst: MatchLine | null; count: number; source: 'finals' | 'h2h' | 'events' };
  /** the season leaderboard row, when every season behind it ran on the current simulator (staleLeaderRow) */
  leader?: RecordSources['leader'];
  /** some source was left out because it was recorded before the current simulator (or carries no version, which means the same) */
  older: boolean;
}

const ok = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x);


/**
 * Every recorded event whose places count (src/lib/eventPlaces.ts: standard, two-day and drawn-field events; not other
 * formats than constructed, nor events arranged by hand) the deck entered, newest first.
 * With `isDeck` (whether a name is a library deck's), an entry "X #2" of the deck counts as the deck too (the narrow
 * rule of src/lib/entrants.ts `entrantDeckName`: the events index keeps no setup); its best entry is its finish.
 */
export function eventFinishes(name: string, events: EventLite[], isDeck?: (name: string) => boolean): Finish[] {
  const out: Finish[] = [];
  const plays = (entrant: string | null) => entrant !== null && (entrant === name || (!!isDeck && entrantDeckName(null, entrant, isDeck) === name));
  for (const e of events) {
    if (!placesCount(e) || !isConstructedEvent(e)) continue;
    const i = e.standings.findIndex((s) => plays(s.deck));
    const s = e.standings[i];
    if (!s) continue;
    out.push({ id: e.id, date: e.date, place: i + 1, of: e.standings.length, record: s.record, games: s.games, top8: i < e.top8.length, champion: plays(e.champion) });
  }
  return out.sort((a, b) => b.id - a.id);
}

/** Tournament head-to-heads for one deck from the pooled h2h file, from its side, most games first. */
export function h2hFor(name: string, file: H2HFile | null | undefined): MatchLine[] {
  if (!file) return [];
  const me = file.decks.indexOf(name);
  if (me < 0) return [];
  const out: MatchLine[] = [];
  file.pairs.forEach(([i, j, w, g], q) => {
    if (!g || (i !== me && j !== me)) return;
    const opp = file.decks[i === me ? j : i];
    if (opp === undefined) return;
    const p = file.shrunk?.[q];
    const est = p === undefined ? {} : { est: i === me ? p : 1 - p };
    out.push(i === me ? { opp, g, w: w / g, ...est } : { opp, g, w: (g - w) / g, ...est });
  });
  return out.sort((a, b) => b.g - a.g || a.opp.localeCompare(b.opp));
}

/**
 * Best and worst of the matchups with at least `minGames` games (worst is null when only one qualifies), ranked by the
 * shrunk estimate where a row has one, else by the raw win rate.
 */
export function extremes(rows: MatchLine[], minGames = 1): { best: MatchLine; worst: MatchLine | null; count: number } | null {
  const ok2 = rows.filter((r) => r.g >= minGames && ok(r.w));
  const v = (r: MatchLine) => (ok(r.est) ? r.est : r.w);
  const sorted = [...ok2].sort((a, b) => v(b) - v(a) || b.g - a.g || a.opp.localeCompare(b.opp));
  const best = sorted[0];
  if (!best) return null;
  return { best, worst: sorted.length > 1 ? (sorted[sorted.length - 1] ?? null) : null, count: ok2.length };
}

/** Wins and games on the play and on the draw, summed over matchup rows that record seats. */
export function seatTotals(rows: MatchLine[]) {
  const t = { fw: 0, fg: 0, sw: 0, sg: 0 };
  for (const r of rows) {
    t.fw += r.fw ?? 0;
    t.fg += r.fg ?? 0;
    t.sw += r.sw ?? 0;
    t.sg += r.sg ?? 0;
  }
  return t;
}

/**
 * Where the power rating's games came from: the deck's events in its pool and the rating runs (docs/SERIES.md). After a
 * simulator change the pool can hold rating runs alone, until an event is recorded on the new version.
 */
export function ratedGamesWords(events: number, runs: number): string {
  const from = [events > 0 ? `${events} event${events === 1 ? '' : 's'}` : '', runs > 0 ? 'the rating runs' : ''].filter(Boolean);
  return from.length ? `games in the power rating, from ${from.join(' and ')}` : 'games in the power rating';
}

/** Minimum games for a tournament head-to-head to count as a best or worst matchup. */
const EVENT_H2H_MIN = 6;

export function deckRecord(src: RecordSources): DeckRecord {
  const current = src.simVersion ?? CURRENT_SIM_VERSION;
  const v = src.versions ?? {};
  const events = src.events ?? [];
  const rows = src.ratings?.decks ?? [];
  const ri = rows.findIndex((r) => r.name === src.name);
  const row = ri >= 0 ? rows[ri] : undefined;
  const finishes = eventFinishes(src.name, events, src.isDeck);
  const oldEvents = new Set(events.filter((e) => isHistorical(e.simVersion, current)).map((e) => e.id));
  const rec: DeckRecord = { hasAny: false, finishes: finishes.filter((f) => !oldEvents.has(f.id)), oldFinishes: finishes.filter((f) => oldEvents.has(f.id)), older: false };
  let older = rec.oldFinishes.length > 0;
  /** whether a source of this age is shown in the open; one that is not is noted as left out */
  const open = (old: boolean) => {
    if (old) older = true;
    return !old;
  };

  if (row && row.games > 0) {
    const wl = parseWL(row.gamesRecord);
    const t: TournamentRecord = {
      games: row.games,
      won: wl?.[0] ?? 0,
      lost: wl?.[1] ?? 0,
      wr: wl && wl[0] + wl[1] > 0 ? wl[0] / (wl[0] + wl[1]) : null,
      expected: { v: row.wrField, lo: row.wrFieldLo, hi: row.wrFieldHi },
      wrMeta: row.wrMeta,
      rank: ri + 1,
      of: rows.length,
      events: row.events,
      titles: row.titles,
      top8: row.top8,
      matches: row.matches,
    };
    if (open(ratingsHistorical(src.ratings, events, current))) rec.tournament = t;
    else rec.oldTournament = t;
  }

  const reported = (list: MatchLine[] | undefined, version: number | undefined) => (list?.length && open(isHistorical(version, current)) ? list : undefined);
  const finalRows = reported(src.finals?.rows, v.finals ?? v.reports);
  const runRows = reported(src.h2h, v.reports);
  const tel = src.telemetry && src.telemetry.games > 0 && open(isHistorical(v.telemetry, current)) ? src.telemetry : undefined;
  // the head-to-head file's own pool (rating runs as well as events) when its version is known, else the events
  const pairRows = src.eventH2H?.length && open(v.h2h !== undefined ? isHistorical(v.h2h, current) : ratingsHistorical(undefined, events, current)) ? src.eventH2H : undefined;

  for (const [list, source] of [[finalRows, 'finals'], [runRows, 'h2h']] as const) {
    if (rec.seats || !list) continue;
    const t = seatTotals(list);
    if (t.fg > 0 && t.sg > 0) rec.seats = { first: t.fw / t.fg, second: t.sw / t.sg, firstN: t.fg, secondN: t.sg, games: t.fg + t.sg, source };
  }
  if (!rec.seats && tel && ok(tel.wrFirst) && ok(tel.wrSecond)) rec.seats = { first: tel.wrFirst, second: tel.wrSecond, firstN: null, secondN: null, games: tel.games, source: 'telemetry' };

  if (finalRows && src.finals && ok(src.finals.overall)) rec.vsMeta = { wr: src.finals.overall, n: src.finals.games, source: 'finals' };
  // open exactly when the row is not stale: every season that added to it ran under the current version
  if (src.leader && open(staleLeaderRow(src.leader, v.seasons ?? {}, current))) {
    rec.leader = src.leader;
    if (!rec.vsMeta && ok(src.leader.vsMeta) && src.leader.metaG > 0) rec.vsMeta = { wr: src.leader.vsMeta, n: src.leader.metaG, source: 'seasons' };
  }

  // the current head-to-heads first: shrunk estimates over every pairing of the rating's games
  const fromEvents = pairRows ? extremes(pairRows, EVENT_H2H_MIN) : null;
  const fromFinals = finalRows ? extremes(finalRows) : null;
  const fromRuns = runRows ? extremes(runRows) : null;
  if (fromEvents) rec.matchups = { ...fromEvents, source: 'events' };
  else if (fromFinals) rec.matchups = { ...fromFinals, source: 'finals' };
  else if (fromRuns) rec.matchups = { ...fromRuns, source: 'h2h' };

  rec.older = older;
  rec.hasAny = !!(older || rec.tournament || rec.finishes.length || rec.seats || rec.vsMeta || rec.matchups || rec.leader);
  return rec;
}
