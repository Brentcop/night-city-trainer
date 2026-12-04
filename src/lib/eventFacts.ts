// Competitive facts by code (docs/RAG_PLAN.md rule M3, step 2.1): one documented function per number a person asks about a
// recorded tournament, a round, a deck's results, the ratings table or a matchup, each returning plain data with what it
// was computed from (sim version, bot, recorded date). Pure, Node and browser: every source is passed in, nothing is
// read, no clock.
//
// The definitions, and the word each uses where the project has more than one (docs/RAG_PLAN.md §9):
//   - Standings after round k are rebuilt from the stored matches by the recorder's own rules: 3 match points per match
//     won, a Swiss bye is a match win with no games, ranking by `computeStandings` (src/lib/tournament.ts). After the
//     last Swiss round they equal the stored standings in every ranking field (tests/event-facts.test.ts). The stored
//     final rows' `games`, `turns` and seat counts also hold the top-cut games (the recorder tallies every game and
//     ranks once more at the end); here they count the Swiss rounds up to k only.
//   - `gamesPlayed` is a count of games (ties included); a `gameRecord` such as "17-7" is games won and lost (ties out);
//     a `matchRecord` such as "8-1" is matches won and lost.
//   - "Top 8" has two meanings (decision D6): `topCutAppearances` counts events where the deck made the event's real
//     top cut (4 in a 7-deck field); `swissTopEight` is the ratings file's count of Swiss finishes in the first eight
//     places, whatever the cut. Nothing here returns a bare "top 8".
//   - Titles and finishes come from the events whose places count (src/lib/eventPlaces.ts: standard, two-day and
//     drawn-field events; an event of another format or arranged by hand counts for ratings only, never for titles), and
//     from constructed ones (src/lib/playFormat.ts): the facts of one event stand for any format, the ones pooled over
//     events leave every other format out.
//   - A rate always comes with its sample: wins with the games they are out of.
//   - Movement (`roundMovement`) is about the event's own top-cut places, Swiss rounds of standard events only: who
//     moved into or out of them in a round, the biggest climb and drop in places, and after the last Swiss round who
//     made the cut and who missed it on tiebreakers.
//   - Day 2 of a two-day event (`twoDayFacts`, src/lib/twoDay.ts): its players are those whose match points after the
//     last day-1 round reach the setup's line, read from the rebuilt standings; nothing about it is stored.
//   - Colours (`eventColors`) use src/lib/colorSplit.ts's words: a deck plays a colour when one of its Legends is that
//     colour, its combination is its colour pill; results are against decks without it, mirrors counted apart.
// Upsets judged against ratings fitted on earlier events are in src/lib/eventUpsets.ts. Not here yet: per-game Gig
// counts, findings, decision and synergy cells.
import { COLOR_KEYS, colorsPlayed, comboOf, type ColorKey } from './colorSplit';
import { eventFinishes, type EventLite } from './deckRecord';
import type { EventSetup } from './eventFormats';
import { placesCount } from './eventPlaces';
import { h2hFileLookup, type H2HModelBlock } from './h2hModel';
import { simTier, simTierText, type SimTier } from './simTier';
import { computeStandings, type MatchRec, type StandingRow } from './tournament';
import { dayTwoOf } from './twoDay';

// ---------------------------------------------------------------- inputs (the parts of the recorded files read here)

/** A recorded event (public/tournaments/event-<id>.json): the parts these facts read. TourneyEvent fits it. */
export interface RecordedEvent {
  id: number | string;
  name?: string;
  /** recorded date, ISO, as stored */
  date: string;
  bot: string;
  /** the format label, e.g. "Swiss 9 rounds (Bo3) + top 8" */
  format: string;
  config?: { rounds: number; top: number; bestOf: number };
  decks: Record<string, { file?: string; legends?: readonly string[] }>;
  rounds: { round: number; matches: MatchRec[] }[];
  bracket: { name: string; matches: MatchRec[] }[];
  standings: StandingRow[];
  seeds?: string[];
  champion: string | null;
  simVersion?: number;
  custom?: boolean;
  /** another format than constructed (src/lib/playFormat.ts) */
  playFormat?: string;
  setup?: { format?: string; bestOf?: number; entrants?: EventSetup['entrants']; rounds?: number; day2?: EventSetup['day2'] };
  /** a run in the browser: 'done' on every recorded event */
  phase?: string;
}

/** The event index (src/data/tournaments.json). */
export interface EventIndex {
  events: (EventLite & { bot?: string; format?: string; entrants?: number; games?: number })[];
}

/** A row of src/data/ratings.json. */
export interface RatingsRowInput {
  name: string;
  file: string;
  rating: number;
  se?: number;
  /** every pooled game the deck played (Swiss, top cut, custom events) */
  games: number;
  wrField: number;
  wrFieldLo: number;
  wrFieldHi: number;
  wrMeta: number | null;
  events: number;
  titles: number;
  /** Swiss finishes in the first eight places (D6: not the real top cut) */
  top8: number;
  avgFinish: number | null;
  /** Swiss matches won-lost in standard events */
  matches: string;
  /** Swiss games won-lost in standard events */
  gamesRecord?: string;
}

/** src/data/ratings.json. */
export interface RatingsInput {
  events?: number;
  /** rating runs pooled beside the events (docs/SERIES.md); absent when none */
  runs?: number;
  games?: number;
  intervals?: string;
  decks: RatingsRowInput[];
  manifest?: { simVersion?: number; bot?: { level?: string }; createdAt?: string };
}

/** public/data/h2h.json. */
export interface H2HInput {
  events?: number;
  /** rating runs pooled beside the events (docs/SERIES.md); absent when none */
  runs?: number;
  games?: number;
  decks: string[];
  pairs: [number, number, number, number][];
  model?: H2HModelBlock;
  shrunk?: number[];
  manifest?: { simVersion?: number; bot?: { level?: string }; createdAt?: string };
}

/** What a fact was computed from. */
export interface Basis {
  simVersion: number | null;
  bot: string | null;
  /** the recorded date the data carries (ISO, as stored), never the clock */
  asOf: string | null;
}

// ---------------------------------------------------------------- shared tallies

/** Games won by the player who went first, out of the games that had a winner. */
export interface FirstPlayerSplit {
  won: number;
  decided: number;
  ties: number;
}
/** Total turns over games, and the mean (null with no games). */
export interface TurnTally {
  total: number;
  games: number;
  mean: number | null;
}
/** How many games ended for each reason, most first (ties by reason, code-unit order). */
export interface ReasonCount {
  reason: string;
  games: number;
}

const byStr = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);

function gamesOf(matches: readonly MatchRec[]) {
  return matches.flatMap((m) => (m.b ? m.games : []));
}

export function firstPlayerSplit(matches: readonly MatchRec[]): FirstPlayerSplit {
  const out = { won: 0, decided: 0, ties: 0 };
  for (const g of gamesOf(matches)) {
    if (g.winner === 'tie') out.ties++;
    else {
      out.decided++;
      if (g.winner === g.first) out.won++;
    }
  }
  return out;
}

export function turnTally(matches: readonly MatchRec[]): TurnTally {
  const gs = gamesOf(matches);
  const total = gs.reduce((a, g) => a + g.turns, 0);
  return { total, games: gs.length, mean: gs.length ? total / gs.length : null };
}

export function endReasons(matches: readonly MatchRec[]): ReasonCount[] {
  const n = new Map<string, number>();
  for (const g of gamesOf(matches)) n.set(g.reason, (n.get(g.reason) ?? 0) + 1);
  return [...n].map(([reason, games]) => ({ reason, games })).sort((a, b) => b.games - a.games || byStr(a.reason, b.reason));
}

/** The best-of of an event: its setup, else its config, else the "(BoN)" in its format label, else 1. */
export function eventBestOf(ev: Pick<RecordedEvent, 'setup' | 'config' | 'format'>): number {
  const m = /\(Bo(\d+)/.exec(ev.format);
  return ev.setup?.bestOf ?? ev.config?.bestOf ?? (m?.[1] ? Number(m[1]) : 1);
}

/** The stage the event's numbered rounds belong to: Swiss (byes are wins) or planned rounds (round robin, match list). */
export const roundStage = (ev: Pick<RecordedEvent, 'setup'>): 'swiss' | 'rounds' => (!ev.setup?.format || ev.setup.format === 'swiss' ? 'swiss' : 'rounds');

const eventBasis = (ev: RecordedEvent): Basis => ({ simVersion: typeof ev.simVersion === 'number' ? ev.simVersion : null, bot: ev.bot ?? null, asOf: ev.date ?? null });

// ---------------------------------------------------------------- one event

export interface EventSummary extends Basis {
  id: number | string;
  name: string;
  /** custom: another format, two days, a drawn field with copies, or arranged by hand (src/lib/eventFormats.ts) */
  custom: boolean;
  /** its places count for titles, top 8s, finishes and Swiss records (src/lib/eventPlaces.ts); its games always count */
  placesCount: boolean;
  format: { label: string; stage: 'swiss' | 'rounds'; rounds: number; topCut: number; bestOf: number };
  entrants: number;
  champion: string | null;
  /** the two decks of the final, winner first (empty without a bracket) */
  finalists: string[];
  final: { a: string; b: string; score: [number, number]; winner: string } | null;
  games: { total: number; rounds: number; topCut: number };
  matches: { played: number; byes: number };
  endReasons: ReasonCount[];
  firstPlayer: FirstPlayerSplit;
  turns: TurnTally;
}

/** Name, recorded date, format, entrants, champion and finalists, games, end reasons, first-player split, mean turns. */
export function eventSummary(ev: RecordedEvent): EventSummary {
  const roundMatches = ev.rounds.flatMap((r) => r.matches);
  const cutMatches = ev.bracket.flatMap((r) => r.matches);
  const all = [...roundMatches, ...cutMatches];
  const fin = ev.bracket.length ? ev.bracket[ev.bracket.length - 1]?.matches[0] : undefined;
  const final = fin && fin.b ? { a: fin.a, b: fin.b, score: [fin.score[0], fin.score[1]] as [number, number], winner: fin.winner } : null;
  const first = ev.bracket[0];
  return {
    id: ev.id,
    name: ev.name ?? `Event #${ev.id}`,
    ...eventBasis(ev),
    custom: !!ev.custom,
    placesCount: placesCount(ev),
    format: { label: ev.format, stage: roundStage(ev), rounds: ev.rounds.length, topCut: first ? first.matches.length * 2 : 0, bestOf: eventBestOf(ev) },
    entrants: Object.keys(ev.decks).length,
    champion: ev.champion,
    finalists: final ? [final.winner, final.winner === final.a ? final.b : final.a] : [],
    final,
    games: { total: gamesOf(all).length, rounds: gamesOf(roundMatches).length, topCut: gamesOf(cutMatches).length },
    matches: { played: all.filter((m) => m.b).length, byes: all.filter((m) => !m.b).length },
    endReasons: endReasons(all),
    firstPlayer: firstPlayerSplit(all),
    turns: turnTally(all),
  };
}

// ---------------------------------------------------------------- standings

export interface StandingLine extends StandingRow {
  place: number;
  /** matches won-lost, e.g. "8-1" */
  matchRecord: string;
  /** games won-lost (ties out), e.g. "17-7" */
  gameRecord: string;
}

export interface StandingsAfter extends Basis {
  event: number | string;
  stage: 'swiss' | 'rounds';
  /** rounds counted (1-based) and rounds the event played */
  round: number;
  of: number;
  rows: StandingLine[];
}

const emptyRow = (deck: string): StandingRow => ({ deck, mp: 0, mw: 0, ml: 0, gw: 0, gl: 0, opps: [], omw: 0, gwp: 0, turns: 0, games: 0, playW: 0, playG: 0, drawW: 0, drawG: 0 });

/**
 * Standings after round k of the numbered rounds, by the recorder's rules (runTournament in src/lib/tournament.ts): each
 * game is tallied for the seat counts and turns, then each finished match gives 3 match points to its winner; a Swiss
 * bye is a match win with no games (a planned round's bye counts for nothing). Ranked by `computeStandings`: match
 * points, then opponents' match-win share, then game-win share (each floored at a third), then the deck name. Throws a
 * RangeError for a round the event did not play.
 */
export function standingsAfter(ev: RecordedEvent, round: number = ev.rounds.length): StandingsAfter {
  if (!Number.isInteger(round) || round < 1 || round > ev.rounds.length) throw new RangeError(`event ${ev.id} has rounds 1 to ${ev.rounds.length}, not ${round}`);
  const stage = roundStage(ev);
  const st = new Map<string, StandingRow>(Object.keys(ev.decks).map((d) => [d, emptyRow(d)]));
  const row = (d: string) => {
    const r = st.get(d) ?? emptyRow(d);
    st.set(d, r);
    return r;
  };
  for (const r of ev.rounds.slice(0, round)) {
    for (const m of r.matches) {
      if (!m.b) continue;
      for (const g of m.games) {
        for (const [deck, seat] of [[m.a, 0], [m.b, 1]] as const) {
          const s = row(deck);
          s.games++;
          s.turns += g.turns;
          const won = g.winner === seat;
          if (g.first === seat) (s.playG++, won && s.playW++);
          else (s.drawG++, won && s.drawW++);
        }
      }
    }
    for (const m of r.matches) {
      const A = row(m.a);
      if (!m.b) {
        if (stage !== 'swiss') continue;
        A.mp += 3;
        A.mw++;
        A.opps.push('BYE');
        continue;
      }
      const B = row(m.b);
      A.opps.push(m.b);
      B.opps.push(m.a);
      A.gw += m.score[0];
      A.gl += m.score[1];
      B.gw += m.score[1];
      B.gl += m.score[0];
      if (m.winner === m.a) (A.mp += 3, A.mw++, B.ml++);
      else (B.mp += 3, B.mw++, A.ml++);
    }
  }
  const rows = computeStandings(st).map((s, i) => ({ ...s, place: i + 1, matchRecord: `${s.mw}-${s.ml}`, gameRecord: `${s.gw}-${s.gl}` }));
  return { event: ev.id, ...eventBasis(ev), stage, round, of: ev.rounds.length, rows };
}

// ---------------------------------------------------------------- one round

export interface RoundMatch {
  a: string;
  /** null: a bye */
  b: string | null;
  score: [number, number];
  winner: string;
  games: number;
  bestOf: number;
}

export interface RoundSummary extends Basis {
  event: number | string;
  eventName: string;
  stage: 'swiss' | 'rounds' | 'bracket';
  /** 1-based within its stage */
  round: number;
  of: number;
  /** "Round 5", "Quarterfinals", "Final" */
  name: string;
  /** the id key: "5", "quarterfinals" */
  key: string;
  bestOf: number;
  matches: RoundMatch[];
  /** matches played (not byes) and byes */
  played: number;
  byes: number;
  games: number;
  /** played matches of best-of 2 or more that the loser left without a game won */
  sweeps: number;
  /** played matches of best-of 2 or more that went to their last possible game */
  deciders: number;
  endReasons: ReasonCount[];
  firstPlayer: FirstPlayerSplit;
  turns: TurnTally;
  /** numbered rounds: the decks on the top match-point total after this round (at most LEADERS_SHOWN), as records */
  leaders: { deck: string; matchRecord: string; mp: number }[];
  /** how many decks share that total */
  atTop: number;
  /** bracket rounds: the decks that won their match */
  advancing: string[];
  /** numbered rounds: movement around the top-cut places (`roundMovement`); null for a bracket round */
  movement: RoundMovement | null;
}

export const LEADERS_SHOWN = 8;

/** A bracket round's name as an id key: "Round of 16" → "round-of-16". */
export const roundKey = (name: string): string =>
  name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

/**
 * One round: a numbered round by its number (Swiss, or a planned round), or a bracket round by its name or key
 * ("Final", "semifinals", "round-of-16"). Throws a RangeError for a round the event did not play.
 */
export function roundSummary(ev: RecordedEvent, round: number | string): RoundSummary {
  const bo = eventBestOf(ev);
  const asNumber = typeof round === 'number' ? round : /^\d+$/.test(round.trim()) ? Number(round) : null;
  let stage: RoundSummary['stage'];
  let matches: MatchRec[];
  let index: number;
  let name: string;
  let key: string;
  let of: number;
  if (asNumber !== null) {
    const r = ev.rounds[asNumber - 1];
    if (!r || !Number.isInteger(asNumber)) throw new RangeError(`event ${ev.id} has rounds 1 to ${ev.rounds.length}, not ${round}`);
    stage = roundStage(ev);
    matches = r.matches;
    index = asNumber;
    name = `Round ${asNumber}`;
    key = String(asNumber);
    of = ev.rounds.length;
  } else {
    const want = roundKey(String(round));
    const i = ev.bracket.findIndex((b) => roundKey(b.name) === want);
    const b = ev.bracket[i];
    if (!b) throw new RangeError(`event ${ev.id} has no bracket round "${round}"${ev.bracket.length ? ` (it has ${ev.bracket.map((x) => x.name).join(', ')})` : ''}`);
    stage = 'bracket';
    matches = b.matches;
    index = i + 1;
    name = b.name;
    key = roundKey(b.name);
    of = ev.bracket.length;
  }
  const lines: RoundMatch[] = matches.map((m) => ({ a: m.a, b: m.b, score: [m.score[0], m.score[1]], winner: m.winner, games: m.games.length, bestOf: m.bestOf ?? bo }));
  const played = lines.filter((m) => m.b);
  let leaders: RoundSummary['leaders'] = [];
  let atTop = 0;
  if (stage !== 'bracket') {
    const rows = standingsAfter(ev, index).rows;
    const top = rows[0]?.mp;
    const tied = rows.filter((r) => r.mp === top);
    atTop = tied.length;
    leaders = tied.slice(0, LEADERS_SHOWN).map((r) => ({ deck: r.deck, matchRecord: r.matchRecord, mp: r.mp }));
  }
  return {
    event: ev.id,
    eventName: ev.name ?? `Event #${ev.id}`,
    ...eventBasis(ev),
    stage,
    round: index,
    of,
    name,
    key,
    bestOf: bo,
    matches: lines,
    played: played.length,
    byes: lines.length - played.length,
    games: played.reduce((a, m) => a + m.games, 0),
    sweeps: played.filter((m) => m.bestOf > 1 && Math.min(m.score[0], m.score[1]) === 0 && m.games === Math.max(m.score[0], m.score[1])).length,
    deciders: played.filter((m) => m.bestOf > 1 && m.games === m.bestOf).length,
    endReasons: endReasons(matches),
    firstPlayer: firstPlayerSplit(matches),
    turns: turnTally(matches),
    leaders,
    atTop,
    advancing: stage === 'bracket' ? matches.map((m) => m.winner) : [],
    movement: stage === 'bracket' ? null : roundMovement(ev, index),
  };
}

// ---------------------------------------------------------------- movement around the top-cut places

/** A deck's place in the standings before and after a round, and its match record after it. */
export interface PlaceChange {
  deck: string;
  /** place after the round before (1 = first) */
  before: number;
  /** place after this round */
  place: number;
  matchRecord: string;
}

/** A deck at the cut line after the last Swiss round. */
export interface CutRow {
  deck: string;
  place: number;
  matchRecord: string;
  mp: number;
}

/** Which ranking step put a deck below the last deck in the cut when their match points are level. */
export type TiebreakStep = 'omw' | 'gwp' | 'name';

/** After the last Swiss round: who made the cut, and who missed it with the same match points as the last deck in. */
export interface CutLine {
  made: CutRow[];
  /** the last deck that made the cut (place = cut) */
  last: CutRow;
  /** decks outside the cut on the same match points as `last`, best first, with the ranking step that separated each */
  missedOnTiebreak: (CutRow & { separatedBy: TiebreakStep })[];
  /** the recorded top-cut seeds are exactly these places (null: the event stored no seeds) */
  seedsAgree: boolean | null;
}

export interface RoundMovement extends Basis {
  event: number | string;
  round: number;
  of: number;
  /** null: movement applies; else why it does not (another format, a custom event, no top cut) */
  notApplicable: string | null;
  /** the event's top-cut size (places 1 to cut); 0 without a cut */
  cut: number;
  /** false for round 1: there are no standings before it, so nothing moved */
  hasBefore: boolean;
  /** inside the cut after this round, outside it after the round before (in this round's standings order) */
  movedIn: PlaceChange[];
  /** the reverse */
  droppedOut: PlaceChange[];
  /** the largest gain in places this round and every deck that made it (null: none climbed, or round 1) */
  climb: { places: number; decks: PlaceChange[] } | null;
  /** the largest loss in places and every deck that made it */
  drop: { places: number; decks: PlaceChange[] } | null;
  /** the last Swiss round only */
  cutLine: CutLine | null;
}

/** The event's top-cut size: two seats per first bracket match (as `eventSummary` counts it). */
const cutSize = (ev: RecordedEvent): number => (ev.bracket[0] ? ev.bracket[0].matches.length * 2 : 0);

/**
 * Movement around the top-cut places in Swiss round k: places come from `standingsAfter(ev, k)` against
 * `standingsAfter(ev, k − 1)`, the cut is the event's own. Only Swiss rounds of standard events with a top cut have
 * movement; any other format, a custom event (arranged by hand) or an event without a cut is "not applicable", with
 * the reason, and nothing is guessed. Round 1 has no standings before it: `hasBefore` false and no movement. After the
 * last Swiss round `cutLine` names the decks that made the cut and those that missed it on the same match points as the
 * last deck in (missed on tiebreakers: opponents' match-win share, then game-win share, then the deck name, the
 * standings' own order). Throws a RangeError for a round the event did not play.
 */
export function roundMovement(ev: RecordedEvent, round: number): RoundMovement {
  const after = standingsAfter(ev, round);
  const cut = cutSize(ev);
  const base: RoundMovement = { event: ev.id, ...eventBasis(ev), round, of: ev.rounds.length, notApplicable: null, cut, hasBefore: round > 1, movedIn: [], droppedOut: [], climb: null, drop: null, cutLine: null };
  if (ev.custom) return { ...base, notApplicable: 'a custom event (another format, or pairings or seeds set by hand)' };
  if (roundStage(ev) !== 'swiss') return { ...base, notApplicable: `not a Swiss event (${ev.setup?.format ?? ev.format})` };
  if (!cut) return { ...base, notApplicable: 'the event had no top cut' };
  if (round > 1) {
    const prev = new Map(standingsAfter(ev, round - 1).rows.map((r) => [r.deck, r.place]));
    const changes: PlaceChange[] = after.rows.map((r) => ({ deck: r.deck, before: prev.get(r.deck) ?? after.rows.length, place: r.place, matchRecord: r.matchRecord }));
    base.movedIn = changes.filter((c) => c.place <= cut && c.before > cut);
    base.droppedOut = changes.filter((c) => c.place > cut && c.before <= cut);
    const most = (gain: (c: PlaceChange) => number) => {
      const best = Math.max(0, ...changes.map(gain));
      return best > 0 ? { places: best, decks: changes.filter((c) => gain(c) === best) } : null;
    };
    base.climb = most((c) => c.before - c.place);
    base.drop = most((c) => c.place - c.before);
  }
  if (round === ev.rounds.length && after.rows.length >= cut) base.cutLine = cutLineOf(ev, after.rows, cut);
  return base;
}

const cutRow = (r: StandingLine): CutRow => ({ deck: r.deck, place: r.place, matchRecord: r.matchRecord, mp: r.mp });

/** The cut line of the final Swiss standings `rows` at a cut of `cut` places (1 to the number of rows). */
function cutLineOf(ev: Pick<RecordedEvent, 'seeds'>, rows: readonly StandingLine[], cut: number): CutLine {
  const lastRow = rows[cut - 1]!;
  const step = (r: StandingLine): TiebreakStep => (r.omw !== lastRow.omw ? 'omw' : r.gwp !== lastRow.gwp ? 'gwp' : 'name');
  const made = rows.slice(0, cut).map(cutRow);
  return {
    made,
    last: cutRow(lastRow),
    missedOnTiebreak: rows.slice(cut).filter((r) => r.mp === lastRow.mp).map((r) => ({ ...cutRow(r), separatedBy: step(r) })),
    seedsAgree: ev.seeds ? ev.seeds.length === cut && ev.seeds.every((d, i) => d === made[i]?.deck) : null,
  };
}

// ---------------------------------------------------------------- two-day events

export interface TwoDayFacts extends Basis {
  event: number | string;
  entrants: number;
  /** match points a player needs after day 1 to play day 2 */
  minPoints: number;
  /** Swiss rounds planned for each day, and the day-2 rounds the event has */
  day1Rounds: number;
  day2Rounds: number;
  day2Played: number;
  /** the players who made day 2, in the order of the standings after day 1 (null while day 1 is not over) */
  qualified: CutRow[] | null;
  /** of those who did not, the ones on the most match points (best first; empty when everyone made it) */
  nearest: CutRow[];
  /** after the last Swiss round, with a bracket: who made the top cut, and who missed it on tiebreakers */
  cutLine: CutLine | null;
}

/**
 * Day 2 of a two-day event (null for any other event): who made it and where the lines fell, from the stored matches
 * alone. Day 1 is over once a later round exists, the event has gone on to its top cut or ended, or every day-1 match has
 * a result; a stopped run whose last round is day 1's last says nothing (its last match may be unfinished). Players who
 * stopped after day 1 keep their day-1 record: they have no match on day 2, which is not a bye.
 */
export function twoDayFacts(ev: RecordedEvent): TwoDayFacts | null {
  const d = dayTwoOf(ev.setup);
  if (!d) return null;
  const day1 = ev.rounds.slice(0, d.day1);
  const ended = ev.phase === undefined || ev.phase === 'done' || ev.phase === 'top';
  const over = day1.length === d.day1 && (ev.rounds.length > d.day1 || ended || (ev.phase !== 'stopped' && day1.every((r) => r.matches.every((m) => m.winner && !m.live))));
  const base: TwoDayFacts = {
    event: ev.id,
    ...eventBasis(ev),
    entrants: Object.keys(ev.decks).length,
    minPoints: d.minPoints,
    day1Rounds: d.day1,
    day2Rounds: d.rounds,
    day2Played: Math.max(0, ev.rounds.length - d.day1),
    qualified: null,
    nearest: [],
    cutLine: null,
  };
  if (!over) return base;
  const rows = standingsAfter(ev, d.day1).rows;
  const out = rows.filter((r) => r.mp < d.minPoints);
  const best = out[0]?.mp;
  const cut = cutSize(ev);
  return {
    ...base,
    qualified: rows.filter((r) => r.mp >= d.minPoints).map(cutRow),
    nearest: out.filter((r) => r.mp === best).map(cutRow),
    cutLine: ended && cut ? cutLineOf(ev, standingsAfter(ev).rows, cut) : null,
  };
}

/**
 * What is wrong with a recorded two-day event's matches against its own setup (empty when nothing is, or when it is not
 * one): more rounds than planned, a player on day 2 below the points line, a qualifier left out of a day-2 round, a
 * top-cut seed who did not make day 2, day 2 missing. Read by scripts/check-data.ts.
 */
export function twoDayProblems(ev: RecordedEvent): string[] {
  const f = twoDayFacts(ev);
  if (!f) return [];
  if (!f.qualified) return [`day 1 has ${Math.min(ev.rounds.length, f.day1Rounds)} of its ${f.day1Rounds} rounds`];
  const out: string[] = [];
  const q = new Set(f.qualified.map((r) => r.deck));
  const want = q.size < 2 ? 0 : f.day2Rounds;
  if (f.day2Played !== want) out.push(`day 2 has ${f.day2Played} rounds, its setup and day-1 results give ${want}`);
  ev.rounds.slice(f.day1Rounds).forEach((r, i) => {
    const there = r.matches.flatMap((m) => (m.b === null ? [m.a] : [m.a, m.b]));
    const below = there.filter((x) => !q.has(x));
    if (below.length) out.push(`round ${f.day1Rounds + i + 1}: ${below.join(', ')} played without the ${f.minPoints} points for day 2`);
    const gone = [...q].filter((x) => !there.includes(x));
    if (gone.length) out.push(`round ${f.day1Rounds + i + 1}: ${gone.join(', ')} made day 2 but has no match or bye`);
  });
  const seeds = (ev.seeds ?? []).filter((x) => !q.has(x));
  if (seeds.length) out.push(`top-cut seed${seeds.length === 1 ? '' : 's'} ${seeds.join(', ')} did not make day 2`);
  return out;
}

// ---------------------------------------------------------------- colours (ROADMAP2 §13 goal 2)

/** Matches and games won and lost by the decks of one colour (or one pill) against decks without it. */
export interface ColorRecord {
  /** matches won and lost against decks that do not share it (byes out) */
  won: number;
  lost: number;
  /** matches where both decks share it: a win and a loss for it, so left out of won-lost */
  mirrors: number;
  /** games won and lost in those matches (ties out) */
  gamesWon: number;
  gamesLost: number;
}

export interface ColorRow extends ColorRecord {
  /** entrants playing it */
  entrants: number;
  /** of those, entrants in the first round of the event's bracket */
  topCut: number;
}

export interface EventColors extends Basis {
  event: number | string;
  /** entrants whose list the event file holds (the ones counted) */
  entrants: number;
  /** entrants in the first round of the bracket (0: no bracket) */
  topCut: number;
  /** entrants the file has no Legends for (not counted) */
  noList: string[];
  /** by colour played (at least one Legend of it), all four in pill order: a two-colour deck counts under both */
  byColor: (ColorRow & { color: ColorKey })[];
  /** by colour pill ("RRG"), most entrants first, then by pill */
  byCombo: (ColorRow & { combo: string })[];
}

/**
 * How the colours did in one recorded event, from the lists the event file holds (each entrant's own Legends, so a
 * copy "X #2" counts as an entrant like X). Colours and pills by src/lib/colorSplit.ts: a deck plays a colour when at
 * least one Legend is that colour; its pill is `deckColors`. Every match played counts (numbered rounds and the
 * bracket), byes do not; a match between two decks that both play the colour (or share the pill) is a mirror, counted
 * apart, never in won-lost. The top cut is the decks in the bracket's first round, whatever its size; an event with no
 * bracket has a top cut of 0.
 */
type ColorMatch = Pick<MatchRec, 'a' | 'b' | 'winner' | 'score'>;
export function eventColors(
  ev: Pick<RecordedEvent, 'id' | 'bot' | 'decks' | 'simVersion'> & { date?: string; rounds: { matches: readonly ColorMatch[] }[]; bracket: { matches: readonly ColorMatch[] }[] },
): EventColors {
  const lists = new Map<string, { colors: ColorKey[]; combo: string }>();
  const noList: string[] = [];
  for (const [name, d] of Object.entries(ev.decks)) {
    if (!d.legends?.length) noList.push(name);
    else lists.set(name, { colors: colorsPlayed(d.legends), combo: comboOf(d.legends) });
  }
  const cut = new Set<string>();
  for (const m of ev.bracket[0]?.matches ?? []) for (const d of [m.a, m.b]) if (d && lists.has(d)) cut.add(d);
  const blank = (): ColorRow => ({ entrants: 0, topCut: 0, won: 0, lost: 0, mirrors: 0, gamesWon: 0, gamesLost: 0 });
  const color = new Map<ColorKey, ColorRow>(COLOR_KEYS.map((k) => [k, blank()]));
  const combo = new Map<string, ColorRow>();
  const comboRow = (c: string) => combo.get(c) ?? (combo.set(c, blank()), combo.get(c)!);
  for (const [name, l] of lists) {
    const inCut = cut.has(name);
    for (const k of l.colors) {
      const r = color.get(k)!;
      r.entrants++;
      if (inCut) r.topCut++;
    }
    const r = comboRow(l.combo);
    r.entrants++;
    if (inCut) r.topCut++;
  }
  const score = (r: ColorRow, won: boolean, gw: number, gl: number) => {
    if (won) r.won++;
    else r.lost++;
    r.gamesWon += gw;
    r.gamesLost += gl;
  };
  for (const m of [...ev.rounds.flatMap((r) => r.matches), ...ev.bracket.flatMap((r) => r.matches)]) {
    if (!m.b) continue;
    const A = lists.get(m.a);
    const B = lists.get(m.b);
    if (!A || !B) continue;
    const aWon = m.winner === m.a;
    for (const k of COLOR_KEYS) {
      const a = A.colors.includes(k);
      const b = B.colors.includes(k);
      const r = color.get(k)!;
      if (a && b) r.mirrors++;
      else if (a) score(r, aWon, m.score[0], m.score[1]);
      else if (b) score(r, !aWon, m.score[1], m.score[0]);
    }
    if (A.combo === B.combo) comboRow(A.combo).mirrors++;
    else {
      score(comboRow(A.combo), aWon, m.score[0], m.score[1]);
      score(comboRow(B.combo), !aWon, m.score[1], m.score[0]);
    }
  }
  return {
    event: ev.id,
    simVersion: typeof ev.simVersion === 'number' ? ev.simVersion : null,
    bot: ev.bot ?? null,
    asOf: ev.date ?? null,
    entrants: lists.size,
    topCut: cut.size,
    noList,
    byColor: COLOR_KEYS.map((k) => ({ color: k, ...color.get(k)! })),
    byCombo: [...combo].map(([c, r]) => ({ combo: c, ...r })).sort((a, b) => b.entrants - a.entrants || byStr(a.combo, b.combo)),
  };
}

// ---------------------------------------------------------------- one deck

export interface DeckFinish {
  event: number;
  recorded: string;
  simVersion: number | null;
  place: number;
  of: number;
  matchRecord: string;
  gameRecord: string;
  /** made the event's real top cut (the cut's size, not eight) */
  madeTopCut: boolean;
  champion: boolean;
}

export interface DeckCompetitive extends Basis {
  deck: string;
  file: string | null;
  /** the ratings row (null: the deck has no row) */
  rating: null | {
    value: number;
    se: number | null;
    /** place in the ratings file's order (by rating) and the rows in it */
    position: number;
    of: number;
    /** every pooled game: Swiss and top cut, standard and custom events */
    ratedGames: number;
    /** expected win rate against the whole field and its 90% range */
    wrField: number;
    lo: number;
    hi: number;
    /** expected win rate against the meta archetypes (no range recorded) */
    wrMeta: number | null;
    /** mean finish (1 = first, 0 = last) over standard events */
    avgFinish: number | null;
  };
  tier: SimTier;
  /** the site's wording of the tier (simTierText) */
  tierText: string;
  /** Swiss results in standard events (ratings row): matches and games won-lost */
  swiss: null | { matchRecord: string; gameRecord: string | null; matchesWon: number; matchesLost: number; gamesWon: number | null; gamesLost: number | null };
  /** standard events entered (ratings row) */
  events: number;
  /** standard events in the ratings' pool that the deck won */
  titles: number;
  /** standard events in the pool where the deck made the real top cut */
  topCutAppearances: number;
  /** the ratings file's count of Swiss finishes in the first eight places (D6: not the real cut) */
  swissTopEight: number;
  /** every standard event the deck entered, newest first */
  finishes: DeckFinish[];
}

const wl = (s: string | undefined | null): [number, number] | null => {
  const m = /^(\d+)-(\d+)$/.exec(s ?? '');
  return m?.[1] !== undefined && m[2] !== undefined ? [Number(m[1]), Number(m[2])] : null;
};

/** The pool of a ratings or h2h file: its manifest's sim version, bot and recorded date. */
export const fileBasis = (f: { manifest?: { simVersion?: number; bot?: { level?: string }; createdAt?: string } }): Basis => ({
  simVersion: typeof f.manifest?.simVersion === 'number' ? f.manifest.simVersion : null,
  bot: f.manifest?.bot?.level ?? null,
  asOf: f.manifest?.createdAt ?? null,
});

/**
 * A deck's competitive facts: its ratings row, Sim tier with its range, Swiss record, titles and both "top 8" counts
 * under their own names, and its finishes (eventFinishes in src/lib/deckRecord.ts, a copy "X #2" of a rated deck counted
 * as X). Titles and top-cut appearances count the events of the ratings' pool (same sim version and bot) whose places
 * count (src/lib/eventPlaces.ts), so they never mix versions.
 */
export function deckCompetitive(deck: string, src: { ratings: RatingsInput; index: EventIndex; h2h?: H2HInput | null }): DeckCompetitive {
  const rows = src.ratings.decks;
  const ri = rows.findIndex((r) => r.name === deck);
  const row = ri >= 0 ? rows[ri] : undefined;
  const basis = fileBasis(src.ratings);
  const inPool = (e: { simVersion?: number; bot?: string }) => (basis.simVersion === null || e.simVersion === basis.simVersion) && (basis.bot === null || e.bot === undefined || e.bot === basis.bot);
  const byId = new Map(src.index.events.map((e) => [e.id, e]));
  const rated = new Set(rows.map((r) => r.name));
  const finishes: DeckFinish[] = eventFinishes(deck, src.index.events, (n) => rated.has(n)).map((f) => {
    const e = byId.get(f.id);
    return { event: f.id, recorded: f.date, simVersion: typeof e?.simVersion === 'number' ? e.simVersion : null, place: f.place, of: f.of, matchRecord: f.record, gameRecord: f.games, madeTopCut: f.top8, champion: f.champion };
  });
  const pooled = finishes.filter((f) => {
    const e = byId.get(f.event);
    return !!e && inPool(e);
  });
  const m = wl(row?.matches);
  const g = wl(row?.gamesRecord);
  const tier = simTier(row);
  return {
    deck,
    file: row?.file ?? null,
    ...basis,
    rating: row
      ? { value: row.rating, se: typeof row.se === 'number' ? row.se : null, position: ri + 1, of: rows.length, ratedGames: row.games, wrField: row.wrField, lo: row.wrFieldLo, hi: row.wrFieldHi, wrMeta: row.wrMeta, avgFinish: row.avgFinish }
      : null,
    tier,
    // the field is named; the version is the record's own basis (kb playedBy says when it is stale)
    tierText: simTierText(tier, { field: rows.length }),
    swiss: row && m ? { matchRecord: row.matches, gameRecord: row.gamesRecord || null, matchesWon: m[0], matchesLost: m[1], gamesWon: g ? g[0] : null, gamesLost: g ? g[1] : null } : null,
    events: row?.events ?? finishes.length,
    titles: pooled.filter((f) => f.champion).length,
    topCutAppearances: pooled.filter((f) => f.madeTopCut).length,
    swissTopEight: row?.top8 ?? 0,
    finishes,
  };
}

// ---------------------------------------------------------------- the ratings table

export interface RatingsTableRow {
  /** place in the ratings file's order (by rating) */
  position: number;
  deck: string;
  file: string;
  rating: number;
  /** expected win rate against the whole field and its 90% range */
  wrField: number;
  lo: number;
  hi: number;
  /** every pooled game the deck played (Swiss and top cut, standard and custom events) */
  ratedGames: number;
  tier: SimTier;
}

export interface RatingsTable extends Basis {
  /** rated decks in the file */
  of: number;
  /** recorded events the ratings were fitted over (null when the file does not say) */
  events: number | null;
  /** rating runs fitted over beside them (absent when none) */
  runs?: number;
  /** the first `top` rows (every row without `top`), in the file's order */
  rows: RatingsTableRow[];
  /** positions (among the rows shown, the first excluded) whose 90% range overlaps the first row's range */
  overlapFirst: number[];
  /** neighbouring rows shown whose 90% ranges do not overlap: [upper position, lower position] */
  separated: [number, number][];
}

/** Two 90% ranges overlap when neither lies wholly above the other. */
export const rangesOverlap = (a: { lo: number; hi: number }, b: { lo: number; hi: number }): boolean => a.lo <= b.hi && b.lo <= a.hi;

/**
 * The ratings table: the first `top` rows of the ratings file in its own order (by rating), each with its expected win
 * rate against the whole field, the 90% range, the rated games and the Sim tier now; and which of the shown ranges
 * overlap (the first row's range with the others, and neighbour with neighbour).
 */
export function ratingsTable(ratings: RatingsInput, o: { top?: number } = {}): RatingsTable {
  const shown = o.top === undefined ? ratings.decks : ratings.decks.slice(0, Math.max(0, o.top));
  const rows: RatingsTableRow[] = shown.map((r, i) => ({ position: i + 1, deck: r.name, file: r.file, rating: r.rating, wrField: r.wrField, lo: r.wrFieldLo, hi: r.wrFieldHi, ratedGames: r.games, tier: simTier(r) }));
  const first = rows[0];
  const separated: [number, number][] = [];
  for (let i = 1; i < rows.length; i++) {
    const [u, d] = [rows[i - 1]!, rows[i]!];
    if (!rangesOverlap(u, d)) separated.push([u.position, d.position]);
  }
  return {
    ...fileBasis(ratings),
    of: ratings.decks.length,
    events: typeof ratings.events === 'number' ? ratings.events : null,
    ...(typeof ratings.runs === 'number' && ratings.runs > 0 ? { runs: ratings.runs } : {}),
    rows,
    overlapFirst: first ? rows.slice(1).filter((r) => rangesOverlap(first, r)).map((r) => r.position) : [],
    separated,
  };
}

// ---------------------------------------------------------------- one matchup

export interface MatchupFact extends Basis {
  a: string;
  b: string;
  /** both decks are in the head-to-head file */
  known: boolean;
  /** games between them, and a's wins (ties count half) */
  games: number;
  winsA: number;
  /** a's raw win share (null with no games) */
  rawRate: number | null;
  /** a's estimated win probability, shrunk toward the power ratings' prediction (null without a model) */
  estimate: number | null;
  /** the prior's weight in games (how far a pairing's own record moves the prediction) */
  priorGames: number | null;
  /** events pooled in the file */
  events: number | null;
  /** rating runs pooled beside them (absent when none) */
  runs?: number;
}

/**
 * The lookup of one head-to-head file, built once per file: a caller that asks for every pair (the knowledge pack's
 * matchup records, the tests) would otherwise rebuild the whole table for each one, which grows as the square of the
 * pairings (about 2,200 since the rating series). Reused only while the file's decks, pairs, shrunk estimates and model
 * are the same objects, so a file changed in place is looked up afresh.
 */
const lookups = new WeakMap<H2HInput, { decks: unknown; pairs: unknown; shrunk: unknown; model: unknown; get: ReturnType<typeof h2hFileLookup> }>();
function lookupOf(h2h: H2HInput): ReturnType<typeof h2hFileLookup> {
  const c = lookups.get(h2h);
  if (c && c.decks === h2h.decks && c.pairs === h2h.pairs && c.shrunk === h2h.shrunk && c.model === h2h.model) return c.get;
  const get = h2hFileLookup(h2h);
  lookups.set(h2h, { decks: h2h.decks, pairs: h2h.pairs, shrunk: h2h.shrunk, model: h2h.model, get });
  return get;
}

/** The head-to-head of a against b (h2hFileLookup in src/lib/h2hModel.ts): shrunk estimate, raw record and games. */
export function matchupFact(a: string, b: string, h2h: H2HInput): MatchupFact {
  const rec = lookupOf(h2h)(a, b);
  return {
    a,
    b,
    ...fileBasis(h2h),
    known: h2h.decks.includes(a) && h2h.decks.includes(b) && a !== b,
    games: rec.g,
    winsA: rec.w,
    rawRate: rec.g ? rec.w / rec.g : null,
    estimate: rec.p ?? null,
    priorGames: h2h.model?.priorGames ?? null,
    events: typeof h2h.events === 'number' ? h2h.events : null,
    ...(typeof h2h.runs === 'number' && h2h.runs > 0 ? { runs: h2h.runs } : {}),
  };
}
