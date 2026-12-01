// Input checks for the tournament pages: setup-link params (#/run?f=…&r=…), event files opened from disk,
// runs stored in localStorage, and the ?e= event id. Anything malformed falls back instead of crashing a page.
import { isEventFormat, type DayTwo, type EventFormat, type TourneyEvent } from '../lib/tournament';
import { entrantKey, entrantsToList, type EventDraft } from '../lib/eventDraft';
import { seatFor, seatsFromLink, seatsToLink, type DraftSeats, type EntrantSeat } from '../lib/playedEvent';
import { isTeamFormat, TEAM_LIMITS, TEAM_PLAYERS, TEAM_TOPS, teamDraft, type TeamDraft } from '../lib/teamRecord';
import { isSealedEventFormat, SEALED_LIMITS, SEALED_TOPS, sealedDefaults, type SealedSetup } from '../lib/sealedRecord';

const RUN_FIELDS = ['meta', 'ladder', 'top16', 'original', 'guide', 'shared', 'all', 'custom'] as const;
export type RunField = (typeof RUN_FIELDS)[number];

export interface RunParams {
  field: RunField;
  /** null = no explicit deck list in the link */
  decks: string[] | null;
  rounds: number | 'auto';
  top: number;
  bestOf: 1 | 3 | 5;
  /** the event format (default swiss) */
  format: EventFormat;
  /** a two-day Swiss event (`day2=<points>x<rounds>`, src/lib/twoDay.ts); absent = one day */
  day2?: DayTwo;
  /** null = not given or not one of `bots` */
  bot: string | null;
  /** null = not given (pick a random seed) */
  seed: number | null;
  /** "One entry per list" switched off (`one=0`); absent = on, as every link from before the setting */
  oneList?: false;
  /**
   * Who runs each entrant of the link's deck list (`seat=`, one letter per entrant: b a bot, y you, p another player;
   * src/lib/playedEvent.ts). Absent = every entrant a bot. In a link, "you" is the person who opens it.
   */
  seats?: EntrantSeat[];
  /** "Coach during my matches" on (`coach=1`) */
  coach?: true;
  /** a sealed event (`play=six-pack&players=8`): the link is of one, and the constructed parts are the defaults */
  sealed?: SealedSetup;
  /** a team event (`play=chooms&teams=8&d=…`, the seats as deck files in order), likewise */
  team?: TeamDraft;
}

const int = (s: string | null, min: number, max: number): number | null => {
  if (s === null || !/^\s*\d+\s*$/.test(s)) return null;
  const n = Number(s);
  return n >= min && n <= max ? n : null;
};

/** The link's day 2 (`18x3`: 18 points, 3 rounds), or null when it is not one. */
function dayTwoParam(s: string | null): DayTwo | null {
  const m = /^(\d{1,2})x(\d{1,2})$/.exec(s ?? '');
  const d = m && { minPoints: Number(m[1]), rounds: Number(m[2]) };
  return d && d.minPoints >= 1 && d.rounds >= 1 && d.rounds <= 12 ? d : null;
}

/** A link's sealed event (`play=`), each option its default when missing or out of range; null for any other link. */
function sealedParams(q: URLSearchParams): SealedSetup | null {
  const format = q.get('play');
  if (!isSealedEventFormat(format)) return null;
  const d = sealedDefaults(format);
  const top = int(q.get('t'), 0, SEALED_LIMITS.maxPlayers);
  return {
    format,
    players: int(q.get('players'), SEALED_LIMITS.minPlayers, SEALED_LIMITS.maxPlayers) ?? d.players,
    rounds: int(q.get('r'), 1, SEALED_LIMITS.maxRounds) ?? d.rounds,
    top: top !== null && SEALED_TOPS.includes(top) ? top : d.top,
    bestOf: q.get('bo') === '1' ? 1 : q.get('bo') === '3' ? 3 : d.bestOf,
  };
}

/** A link's team event, each option its default when missing or out of range; null for any other link. */
function teamParams(q: URLSearchParams): TeamDraft | null {
  const format = q.get('play');
  if (!isTeamFormat(format)) return null;
  const d = teamDraft(format);
  const top = int(q.get('t'), 0, TEAM_LIMITS.maxTeams);
  // the seats are whole teams of constructed decks; their number is the number of teams
  const files = format === 'chooms' ? (q.get('d') ?? '').split(',').map((x) => x.trim()) : [];
  const n = files.length / TEAM_PLAYERS;
  const seats = files.every(Boolean) && Number.isInteger(n) && n >= TEAM_LIMITS.minTeams && n <= TEAM_LIMITS.maxTeams ? files : null;
  return {
    ...d,
    teams: seats ? n : (int(q.get('teams'), TEAM_LIMITS.minTeams, TEAM_LIMITS.maxTeams) ?? d.teams),
    rounds: int(q.get('r'), 1, TEAM_LIMITS.maxRounds) ?? d.rounds,
    top: top !== null && TEAM_TOPS.includes(top) ? top : d.top,
    seats,
  };
}

/** Parse the setup link. `bots` lists the valid bot keys. */
export function parseRunParams(q: URLSearchParams, bots: readonly string[]): RunParams {
  const sealed = sealedParams(q);
  const team = teamParams(q);
  if (sealed || team) {
    // nothing else of a link means anything in a sealed event but its bot and its seed
    const common = ['bot', 's'].flatMap((k) => (q.get(k) !== null ? [[k, q.get(k)!]] : []));
    return { ...parseRunParams(new URLSearchParams(common), bots), ...(sealed ? { sealed } : {}), ...(team ? { team } : {}) };
  }
  const f = q.get('f');
  const field: RunField = (RUN_FIELDS as readonly string[]).includes(f ?? '') ? (f as RunField) : 'meta';
  const d = q.get('d');
  const decks = d ? d.split(',').map((x) => x.trim()).filter(Boolean) : null;
  const top = int(q.get('t'), 0, 16);
  const bot = q.get('bot');
  const seats = decks ? seatsFromLink(q.get('seat')) : null;
  const format = isEventFormat(q.get('fmt') ?? '') ? (q.get('fmt') as EventFormat) : 'swiss';
  const day2 = format === 'swiss' ? dayTwoParam(q.get('day2')) : null;
  return {
    field,
    decks: decks && decks.length ? decks : null,
    rounds: int(q.get('r'), 1, 12) ?? 'auto',
    top: top !== null && [0, 4, 8, 16].includes(top) ? top : 8,
    bestOf: q.get('bo') === '1' ? 1 : q.get('bo') === '5' ? 5 : 3,
    format,
    ...(day2 ? { day2 } : {}),
    bot: bot && bots.includes(bot) ? bot : null,
    seed: int(q.get('s'), 1, 2 ** 31 - 1),
    ...(q.get('one') === '0' ? { oneList: false as const } : {}),
    ...(seats ? { seats } : {}),
    ...(seats && q.get('coach') === '1' ? { coach: true as const } : {}),
  };
}

/**
 * Write a setup link's query from its parts: the inverse of parseRunParams (parsing the result gives the same parts
 * back for any parts it can give). A part that is null or 'auto' is left out; an empty deck list is written as `d=`.
 */
export function runParamsQuery(p: RunParams): URLSearchParams {
  if (p.team) {
    const { format, teams, rounds, top, seats } = p.team;
    return new URLSearchParams({ play: format, teams: String(teams), r: String(rounds), t: String(top), ...(p.bot !== null ? { bot: p.bot } : {}), ...(p.seed !== null ? { s: String(p.seed) } : {}), ...(seats ? { d: seats.join(',') } : {}) });
  }
  if (p.sealed) {
    const { format, players, rounds, top, bestOf } = p.sealed;
    return new URLSearchParams({ play: format, players: String(players), r: String(rounds), t: String(top), bo: String(bestOf), ...(p.bot !== null ? { bot: p.bot } : {}), ...(p.seed !== null ? { s: String(p.seed) } : {}) });
  }
  const q = new URLSearchParams({ f: p.field });
  if (p.decks) q.set('d', p.decks.join(','));
  q.set('fmt', p.format);
  q.set('t', String(p.top));
  q.set('bo', String(p.bestOf));
  if (p.bot !== null) q.set('bot', p.bot);
  if (p.seed !== null) q.set('s', String(p.seed));
  if (p.rounds !== 'auto') q.set('r', String(p.rounds));
  if (p.day2 && p.format === 'swiss') q.set('day2', `${p.day2.minPoints}x${p.day2.rounds}`);
  if (p.oneList === false) q.set('one', '0');
  const seats = p.seats ? seatsToLink(p.seats) : null;
  if (seats) q.set('seat', seats);
  if (seats && p.coach) q.set('coach', '1');
  return q;
}

/** The setup link's query of a team event; `seats` as deck files in order (constructed). */
export const teamLinkQuery = (team: TeamDraft, bot: string, seed: number): URLSearchParams => runParamsQuery({ field: 'meta', decks: null, rounds: 'auto', top: 8, bestOf: 3, format: 'swiss', bot, seed, team });

/** The setup link's query of a sealed event. */
export const sealedLinkQuery = (sealed: SealedSetup, bot: string, seed: number): URLSearchParams => runParamsQuery({ field: 'meta', decks: null, rounds: 'auto', top: 8, bestOf: 3, format: 'swiss', bot, seed, sealed });

/**
 * The runner's "Copy setup link" query for a draft, its bot and seed. A played event's link carries who runs each
 * entrant (`seat=`) and the coach setting; a bot event's link is what it always was.
 */
export function draftLinkQuery(
  draft: Pick<EventDraft, 'entrants' | 'format' | 'rounds' | 'top' | 'bestOf'> & Partial<Pick<EventDraft, 'day2' | 'oneList' | 'seats' | 'seatDefault' | 'coach'>>,
  bot: string,
  seed: number,
): URLSearchParams {
  const d: DraftSeats = { seats: draft.seats ?? {}, seatDefault: draft.seatDefault ?? 'bot' };
  const seats = draft.entrants.map((e) => seatFor(d, entrantKey(e)));
  const played = seats.some((s) => s !== 'bot');
  return runParamsQuery({
    field: 'custom',
    decks: entrantsToList(draft.entrants),
    format: draft.format,
    ...(draft.day2 && draft.format === 'swiss' ? { day2: draft.day2 } : {}),
    rounds: draft.rounds,
    top: draft.top,
    bestOf: draft.bestOf,
    bot,
    seed,
    ...(draft.oneList === false ? { oneList: false as const } : {}),
    ...(played ? { seats } : {}),
    ...(played && draft.coach ? { coach: true as const } : {}),
  });
}

const isObj = (x: unknown): x is Record<string, unknown> => !!x && typeof x === 'object' && !Array.isArray(x);
const isMatch = (m: unknown) =>
  isObj(m) && typeof m.a === 'string' && (m.b === null || typeof m.b === 'string') && Array.isArray(m.games) && Array.isArray(m.score) && typeof m.winner === 'string';
const isRounds = (x: unknown, key: 'round' | 'name') => Array.isArray(x) && x.every((r) => isObj(r) && (key === 'round' ? typeof r.round === 'number' : typeof r.name === 'string') && Array.isArray(r.matches) && r.matches.every(isMatch));

/** Enough of a TourneyEvent for the runner page to render it (rounds, bracket, standings, decks). */
export function isEvent(x: unknown): x is TourneyEvent {
  if (!isObj(x)) return false;
  return (
    (typeof x.id === 'number' || typeof x.id === 'string') &&
    isObj(x.decks) &&
    isRounds(x.rounds, 'round') &&
    isRounds(x.bracket, 'name') &&
    Array.isArray(x.standings) &&
    x.standings.every((s) => isObj(s) && typeof s.deck === 'string') &&
    (x.champion === null || x.champion === undefined || typeof x.champion === 'string')
  );
}

/** An event read from a file: older or hand-made files may lack `bracket` (Swiss only) — that is filled in. */
export function toEvent(x: unknown): TourneyEvent | null {
  if (isObj(x) && x.bracket === undefined) x = { ...x, bracket: [] };
  return isEvent(x) ? x : null;
}

/** Stored runs: keep only entries that look like events. */
export function parseRuns(raw: string | null): TourneyEvent[] {
  try {
    const v = JSON.parse(raw ?? '[]');
    return Array.isArray(v) ? v.filter(isEvent) : [];
  } catch {
    return [];
  }
}

/** ?e= on the events page: a recorded event id, or undefined when missing or unknown. */
export function parseEventId(s: string | undefined | null, ids: number[]): number | undefined {
  const n = int(s ?? null, 0, Number.MAX_SAFE_INTEGER);
  return n !== null && ids.includes(n) ? n : undefined;
}
