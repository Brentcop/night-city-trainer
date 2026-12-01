// A Chooms event (teams of three; docs/CHOOMS.md; ROADMAP3 MOD-7) as it is played, stored and read: the options of one, how
// the captains pick who plays whom, the record it carries beside its decks (`TourneyEvent.teams`), and which players met in
// a game. Light on purpose (no card data, no library, no packs): the tournament pages and the runner import it. Making the
// teams is src/lib/teamEvent.ts (constructed) and src/lib/teamSealed.ts (sealed).
//
// The entrants of such an event are teams; `TourneyEvent.decks` holds the players' lists, one key a player. Event files,
// saved runs and opened files are untrusted: `readTeams` and `teamGames` never throw, and null means that this code
// cannot say who played whom.
import { cutSize } from './eventFormats';
import { eventFormat, PLAY_FORMATS, type PlayFormat } from './playFormat';
import type { BlankEddies, RunOptions, TeamPick } from './tournament';

export type TeamFormat = Extract<PlayFormat, 'chooms' | 'chooms-sealed'>;
export const TEAM_FORMATS: readonly TeamFormat[] = ['chooms', 'chooms-sealed'];
export const isTeamFormat = (x: unknown): x is TeamFormat => (TEAM_FORMATS as readonly unknown[]).includes(x);

/** Players in a team, and games in a match: every player plays one, and all three games are played. */
export const TEAM_PLAYERS = 3;
export const MATCH_WORDS = 'three best-of-one games';

// ---------------------------------------------------------------- options

export interface TeamSetup {
  format: TeamFormat;
  teams: number;
  /** Swiss rounds */
  rounds: number;
  /** top cut asked for (0 = none), in teams; `cutSize` gives the size played */
  top: number;
}

export const TEAM_LIMITS = { minTeams: 2, maxTeams: 32, maxRounds: 12 } as const;
/** The top cuts offered on the page and carried by a setup link. */
export const TEAM_TOPS: readonly number[] = [0, 2, 4, 8, 16];
export const teamDefaults = (format: TeamFormat): TeamSetup => ({ format, teams: 8, rounds: 3, top: 0 });

/** Why an event cannot be run with these options, in plain sentences; empty when it can. */
export function teamProblems(s: TeamSetup): string[] {
  const out: string[] = [];
  const whole = (x: number, min: number, max: number) => Number.isInteger(x) && x >= min && x <= max;
  if (!isTeamFormat(s.format)) out.push(`The format must be one of ${TEAM_FORMATS.join(', ')}.`);
  if (!whole(s.teams, TEAM_LIMITS.minTeams, TEAM_LIMITS.maxTeams)) out.push(`A team event has ${TEAM_LIMITS.minTeams} to ${TEAM_LIMITS.maxTeams} teams.`);
  if (!whole(s.rounds, 1, TEAM_LIMITS.maxRounds)) out.push(`The Swiss rounds must be 1 to ${TEAM_LIMITS.maxRounds}.`);
  if (!whole(s.top, 0, TEAM_LIMITS.maxTeams)) out.push('The top cut must be 0 (none) or a number of teams.');
  return out;
}

/** What an allowed choice of options means that a player may not expect; empty for the usual ones. */
export function teamNotes(s: TeamSetup): string[] {
  const cut = cutSize(s.top, s.teams);
  return s.top > 0 && s.top !== cut ? [cut ? `With ${s.teams} teams the top cut is ${cut}.` : `With ${s.teams} teams there is no top cut.`] : [];
}

export const teamName = (i: number) => `Team ${i + 1}`;
/** A sealed player's key and name: "Team 2 · B" (a constructed player's is the deck's name). */
export const seatName = (team: string, k: number) => `${team} · ${'ABC'[k] ?? k + 1}`;
export const teamEventName = (s: Pick<TeamSetup, 'format' | 'teams'>) => `${PLAY_FORMATS[s.format].label} · ${s.teams} teams`;

/** How a list of decks is made into teams (constructed; src/lib/teamEvent.ts makeTeams). */
export type TeamBy = 'even' | 'random' | 'order';
/** The decks a constructed event takes: the best rated of all, or of one kind. */
export type TeamFieldKey = 'top' | 'meta' | 'ladder' | 'original' | 'guide' | 'shared' | 'custom';
/** The runner's options of a team event: the event, and for constructed which decks play. `seats`: deck files in order, set by hand (null: made by the options). */
export interface TeamDraft extends TeamSetup {
  field: TeamFieldKey;
  by: TeamBy;
  seats: string[] | null;
}
export const teamDraft = (format: TeamFormat): TeamDraft => ({ ...teamDefaults(format), field: 'top', by: 'even', seats: null });

/** Matches and games of an event: exact, because a match always has three games. */
export function teamGamesPlanned(s: Pick<TeamSetup, 'teams' | 'rounds' | 'top'>): { matches: number; games: number } {
  const matches = s.rounds * Math.floor(s.teams / 2) + Math.max(0, cutSize(s.top, s.teams) - 1);
  return { matches, games: matches * TEAM_PLAYERS };
}

// ---------------------------------------------------------------- the captains' picks

/** Chances of the nine possible games of a match: [i][j] = side A's player i beats side B's player j. */
export type ChanceTable = readonly (readonly number[])[];

/** The chance of winning two or more of three independent games (a drawn game is ignored). */
export const matchChance = (p: number, q: number, r: number): number => p * q + p * r + q * r - 2 * p * q * r;

/** The other way to pair the two players left on each side, and the one it is an alternative to. */
const rest = (i: number): [number, number] => (i === 0 ? [1, 2] : i === 1 ? [0, 2] : [0, 1]);

/** The two ways a first pick (i, j) can be completed: each is the other two pairings, the smaller one first. */
export function completions(i: number, j: number): [[number, number], [number, number]][] {
  const [a, b] = rest(i);
  const [c, d] = rest(j);
  return [
    [[a, c], [b, d]],
    [[a, d], [b, c]],
  ];
}

const EPS = 1e-12;

/**
 * Who plays whom, in the order picked. Our reading of "take turns picking" (tournament rules D.2.4), an assumption: the
 * first side picks one pairing of the nine, the other side picks a second one of the four left, the last one follows.
 *
 * The first side takes the pairing that gives it the best chance of the match if the other side then completes it as badly
 * for it as it can, by the first side's own table. The second side then takes the completion that is best by its own.
 * Of equal choices the first in (i, j) order, i of side A and j of side B.
 */
export function pickPairs(first: 0 | 1, tableA: ChanceTable, tableB: ChanceTable): [number, number][] {
  /** the chance of the match for a side, by its own table */
  const chance = (side: 0 | 1, pairs: readonly [number, number][]): number => {
    const p = pairs.map(([i, j]) => (side === 0 ? tableA[i]![j]! : 1 - tableB[i]![j]!));
    return matchChance(p[0]!, p[1]!, p[2]!);
  };
  let best: { pick: [number, number]; worst: number } | null = null;
  for (let i = 0; i < TEAM_PLAYERS; i++)
    for (let j = 0; j < TEAM_PLAYERS; j++) {
      const worst = Math.min(...completions(i, j).map((c) => chance(first, [[i, j], ...c])));
      if (!best || worst > best.worst + EPS) best = { pick: [i, j], worst };
    }
  const pick = best!.pick;
  const second = (1 - first) as 0 | 1;
  const [x, y] = completions(pick[0], pick[1]);
  const other = chance(second, [pick, ...y!]) > chance(second, [pick, ...x!]) + EPS ? y! : x!;
  return [pick, ...other];
}

/** A 32-bit hash whose bits do not depend on each other (murmur3's finalizer). */
function mix32(x: number): number {
  let h = x ^ 0x9e3779b9;
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return (h ^ (h >>> 16)) >>> 0;
}

/**
 * A match's random choices, from its seed base: which side picks first, and who goes first in each game. Not the game-1
 * coin of a series (`hashBit`): its bit of three seeds in a row is never the same three times, and these games' choices are
 * made apart from each other.
 */
export function teamCoins(seedBase: number): { pick: 0 | 1; first: [0 | 1, 0 | 1, 0 | 1] } {
  // a seed base can be past 32 bits (event seed × 1,000,000)
  const h = mix32(mix32(Math.floor(seedBase / 2 ** 32)) ^ (seedBase >>> 0));
  const bit = (k: number) => ((h >>> k) & 1) as 0 | 1;
  return { pick: bit(3), first: [bit(9), bit(15), bit(21)] };
}

// ---------------------------------------------------------------- the record

/** Constructed: the chances the captains judged by, from the head-to-head file when the event was made. */
export interface PairEstimates {
  /** chance per mille that player i beats player j, for i < j in the order of the teams: (0,1), (0,2), … */
  pairs: number[];
  /** players whose deck had no rating: counted as average decks */
  unknown?: string[];
  /** what the estimates came from */
  from?: { games: number; updated: string; simVersion: number | null; bot: string | null };
}
/** Sealed: the two numbers a captain judges by (hundredths of log-odds, the deck builder's scores). */
export interface ScoreEstimates {
  /** an average main deck's score: what a rival's main deck, which nobody sees, is taken to be */
  main: number;
  /** per player, in the order of the teams: the whole deck's score (for its own captain), its Legends' part (seen by all) */
  players: [own: number, seen: number][];
}

/** A sealed team's packs. */
export interface TeamPool {
  /** poolFingerprint of the team's packs */
  pool: string;
  /** the cards nobody in the team plays, one id a copy */
  unused: string[];
}
export interface TeamSealed {
  contents: number;
  builder: string;
  blankEddies: BlankEddies;
  pools: Record<string, TeamPool>;
}

/** What a Chooms event stores beside its decks (`TourneyEvent.teams`). */
export interface TeamBlock {
  /** each team's players (keys of `decks`), the captain first; the teams in entrant order */
  teams: Record<string, string[]>;
  estimates: PairEstimates | ScoreEstimates;
  /** Chooms sealed: the packs, the builder and the blank-Eddie rule */
  sealed?: TeamSealed;
}

const isObj = (x: unknown): x is Record<string, unknown> => !!x && typeof x === 'object' && !Array.isArray(x);
const isIds = (x: unknown): x is string[] => Array.isArray(x) && x.every((s) => typeof s === 'string');
const isNum = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x);

/** The format of an event played by teams, or null. */
export function teamFormatOf(ev: unknown): TeamFormat | null {
  const f = eventFormat(ev);
  return isTeamFormat(f) ? f : null;
}

/** Every player of an event, in the order of the teams. */
export const playersOf = (b: Pick<TeamBlock, 'teams'>): string[] => Object.values(b.teams).flat();

function readEstimates(x: unknown, format: TeamFormat, n: number): PairEstimates | ScoreEstimates | null {
  if (!isObj(x)) return null;
  if (format === 'chooms') {
    const { pairs, unknown, from } = x;
    if (!Array.isArray(pairs) || pairs.length !== (n * (n - 1)) / 2 || !pairs.every((p) => Number.isInteger(p) && p >= 0 && p <= 1000)) return null;
    if (unknown !== undefined && !isIds(unknown)) return null;
    const f = isObj(from) && isNum(from.games) && typeof from.updated === 'string' ? { games: from.games, updated: from.updated, simVersion: isNum(from.simVersion) ? from.simVersion : null, bot: typeof from.bot === 'string' ? from.bot : null } : undefined;
    return { pairs: pairs as number[], ...(unknown ? { unknown } : {}), ...(f ? { from: f } : {}) };
  }
  const { main, players } = x;
  if (!isNum(main) || !Array.isArray(players) || players.length !== n || !players.every((p) => Array.isArray(p) && p.length === 2 && p.every(isNum))) return null;
  return { main, players: players as [number, number][] };
}

function readBlock(format: TeamFormat, b: Record<string, unknown>, decks: Record<string, unknown>): TeamBlock | null {
  if (!isObj(b.teams)) return null;
  const teams = Object.entries(b.teams);
  if (teams.length < 2) return null;
  for (const [, players] of teams) if (!isIds(players) || players.length !== TEAM_PLAYERS) return null;
  const players = teams.flatMap(([, p]) => p as string[]);
  if (new Set(players).size !== players.length || Object.keys(decks).length !== players.length) return null;
  for (const p of players) {
    const d = Object.hasOwn(decks, p) ? decks[p] : undefined;
    if (!isObj(d) || !isIds(d.legends) || !isIds(d.main) || (d.sideboard !== undefined && !isIds(d.sideboard))) return null;
  }
  const estimates = readEstimates(b.estimates, format, players.length);
  if (!estimates) return null;
  const block: TeamBlock = { teams: Object.fromEntries(teams) as Record<string, string[]>, estimates };
  if (format === 'chooms') return b.sealed === undefined ? block : null;
  const s = b.sealed;
  if (!isObj(s) || !Number.isInteger(s.contents) || typeof s.builder !== 'string' || s.blankEddies !== 'beforeHands' || !isObj(s.pools)) return null;
  const pools: [string, TeamPool][] = [];
  for (const [team] of teams) {
    const p = Object.hasOwn(s.pools, team) ? s.pools[team] : undefined;
    if (!isObj(p) || typeof p.pool !== 'string' || !isIds(p.unused)) return null;
    pools.push([team, { pool: p.pool, unused: p.unused }]);
  }
  if (Object.keys(s.pools).length !== pools.length) return null;
  return { ...block, sealed: { contents: s.contents as number, builder: s.builder, blankEddies: s.blankEddies, pools: Object.fromEntries(pools) } };
}

/** A running event asks about the same record at every match of every update. */
const READ = new WeakMap<object, { decks: object; format: TeamFormat; block: TeamBlock | null }>();

/**
 * An event's teams, read strictly, or null: not a Chooms event, no record, or one that does not fit the event (a team
 * without three players of its own, a player without a list, estimates of another size, a setup).
 */
export function readTeams(ev: unknown): TeamBlock | null {
  const format = teamFormatOf(ev);
  if (!format) return null;
  const { teams, decks, setup } = ev as { teams?: unknown; decks?: unknown; setup?: unknown };
  if (!isObj(teams) || !isObj(decks) || setup !== undefined) return null;
  const had = READ.get(teams);
  if (had && had.decks === decks && had.format === format) return had.block;
  const block = readBlock(format, teams, decks);
  READ.set(teams, { decks, format, block });
  return block;
}

/** How many entrants an event has: its teams, else its decks. */
export function entrantCount(ev: { decks?: unknown }): number {
  const b = readTeams(ev);
  return Object.keys(b ? b.teams : isObj(ev.decks) ? ev.decks : {}).length;
}

/** The nine chances of a match as each side's captain judges them. */
export function chanceTables(b: TeamBlock, teamA: string, teamB: string): { a: ChanceTable; b: ChanceTable } {
  const order = new Map(playersOf(b).map((p, i) => [p, i]));
  const ia = b.teams[teamA]!.map((p) => order.get(p)!);
  const ib = b.teams[teamB]!.map((p) => order.get(p)!);
  const e = b.estimates;
  const grid = (f: (x: number, y: number) => number) => ia.map((x) => ib.map((y) => f(x, y)));
  if ('pairs' in e) {
    const n = order.size;
    const at = (i: number, j: number) => e.pairs[i * n - (i * (i + 1)) / 2 + (j - i - 1)]!;
    const t = grid((x, y) => (x < y ? at(x, y) / 1000 : 1 - at(y, x) / 1000));
    return { a: t, b: t };
  }
  const σ = (d: number) => 1 / (1 + Math.exp(-d / 100));
  // own deck whole; the rival's Legends, and an average main deck under them
  return {
    a: grid((x, y) => σ(e.players[x]![0] - (e.main + e.players[y]![1]))),
    b: grid((x, y) => 1 - σ(e.players[y]![0] - (e.main + e.players[x]![1]))),
  };
}

/** The picks of a match from its seed base and the estimates the event stores. */
export function planTeams(b: TeamBlock, teamA: string, teamB: string, seedBase: number): TeamPick {
  const t = chanceTables(b, teamA, teamB);
  const first = teamCoins(seedBase).pick;
  return { first, pairs: pickPairs(first, t.a, t.b) };
}

/** One game of a match: its players (keys of `decks`) and which side picked the pairing (null: the one that was left). */
export interface TeamGame {
  a: string;
  b: string;
  by: 0 | 1 | null;
}

/** The three games of a match from its stored picks, in the order picked, or null when the picks cannot be read. */
export function teamGames(b: TeamBlock | null, m: { a: string; b: string | null; pick?: unknown }): TeamGame[] | null {
  if (!b || m.b === null || !Object.hasOwn(b.teams, m.a) || !Object.hasOwn(b.teams, m.b)) return null;
  const p = m.pick as Partial<TeamPick> | undefined;
  if (!isObj(p) || (p.first !== 0 && p.first !== 1) || !Array.isArray(p.pairs) || p.pairs.length !== TEAM_PLAYERS) return null;
  const A = b.teams[m.a]!;
  const B = b.teams[m.b]!;
  const ok = (side: 0 | 1) => new Set(p.pairs!.map((x) => (Array.isArray(x) && x.length === 2 ? x[side] : -1))).size === TEAM_PLAYERS && p.pairs!.every((x) => [0, 1, 2].includes(x[side]!));
  if (!ok(0) || !ok(1)) return null;
  return p.pairs.map(([i, j], k) => ({ a: A[i]!, b: B[j]!, by: k === 0 ? p.first! : k === 1 ? ((1 - p.first!) as 0 | 1) : null }));
}

/** The parts of a match the records read. */
export interface TeamMatch {
  a: string;
  b: string | null;
  games: readonly { winner: 0 | 1 | 'tie' }[];
  pick?: unknown;
}

/** A team's record in its games: games won and lost by each player (draws in neither), in every match played. */
export function playerRecords(b: TeamBlock, ev: { rounds: readonly { matches: readonly TeamMatch[] }[]; bracket: readonly { matches: readonly TeamMatch[] }[] }): Map<string, { won: number; lost: number }> {
  const out = new Map(playersOf(b).map((p) => [p, { won: 0, lost: 0 }]));
  for (const part of [...ev.rounds, ...ev.bracket])
    for (const m of part.matches)
      teamGames(b, m)?.forEach((g, k) => {
        const w = m.games[k]?.winner;
        if (w !== 0 && w !== 1) return;
        out.get(w === 0 ? g.a : g.b)!.won++;
        out.get(w === 0 ? g.b : g.a)!.lost++;
      });
  return out;
}

/** The run options of a Chooms event with this record: the same for a new event and a saved one carried on. */
export function teamRun(playFormat: TeamFormat, block: TeamBlock): Pick<RunOptions, 'playFormat' | 'blankEddies' | 'teams'> {
  return {
    playFormat,
    ...(block.sealed ? { blankEddies: block.sealed.blankEddies } : {}),
    teams: {
      block,
      names: Object.keys(block.teams),
      games: TEAM_PLAYERS,
      label: MATCH_WORDS,
      plan: (a, b, seedBase) => {
        const pick = planTeams(block, a, b, seedBase);
        const { first } = teamCoins(seedBase);
        return { pick, games: pick.pairs.map(([i, j], k) => ({ a: block.teams[a]![i]!, b: block.teams[b]![j]!, first: first[k]! })) };
      },
    },
  };
}
