// A sealed event as it is stored and read (docs/SEALED.md "Events"; ROADMAP3 MOD-6): the options of one, the record it
// carries beside its decks (`TourneyEvent.sealed`), and the one answer to which list a player played in a match. Light on
// purpose (no card data, no pools, no deck builder): the tournament pages and the runner import it. Opening the packs,
// building the decks and running the event are src/lib/sealedEvent.ts.
//
// `matchPlay`, `replayRefusal` and `resumeOptions` answer for every event, team events (src/lib/teamRecord.ts) included.
//
// A player's `decks` entry is the last deck, its sideboard the rest of the pool. Chroming Up's earlier decks are in the
// record. Event files, saved runs and opened files are untrusted: `readSealed` never throws, and null means that this
// code cannot say how the event's games were played.
import type { DeckList } from '../engine/types';
import { cutSize } from './eventFormats';
import { eventFormat, isConstructedEvent, PLAY_FORMATS, type PlayFormat } from './playFormat';
import { isTeamFormat, readTeams, teamFormatOf, teamGames, teamRun, type TeamGame } from './teamRecord';
import type { BlankEddies, MatchRec, RunOptions, TourneyEvent } from './tournament';

/** The formats one player plays alone with packs of their own. */
export type SealedEventFormat = Extract<PlayFormat, 'prerelease' | 'six-pack' | 'chroming-up'>;
export const SEALED_EVENT_FORMATS: readonly SealedEventFormat[] = ['prerelease', 'six-pack', 'chroming-up'];
export const isSealedEventFormat = (x: unknown): x is SealedEventFormat => (SEALED_EVENT_FORMATS as readonly unknown[]).includes(x);

// ---------------------------------------------------------------- options

/** What is played: the format and the event's size. */
export interface SealedSetup {
  format: SealedEventFormat;
  players: number;
  /** Swiss rounds */
  rounds: number;
  /** top cut asked for (0 = none); `cutSize` gives the size played */
  top: number;
  bestOf: 1 | 3;
}

export const SEALED_LIMITS = { minPlayers: 2, maxPlayers: 64, maxRounds: 12 } as const;
/** The top cuts offered on the page and carried by a setup link. */
export const SEALED_TOPS: readonly number[] = [0, 2, 4, 8, 16];

/** Eight players, three Swiss rounds, best of three, no top cut: how the stores' events and the side events are run. */
export const sealedDefaults = (format: SealedEventFormat): SealedSetup => ({ format, players: 8, rounds: 3, top: 0, bestOf: 3 });

/** Why an event cannot be run with these options, in plain sentences; empty when it can. */
export function sealedProblems(s: SealedSetup): string[] {
  const out: string[] = [];
  const whole = (x: number, min: number, max: number) => Number.isInteger(x) && x >= min && x <= max;
  if (!isSealedEventFormat(s.format)) out.push(`The format must be one of ${SEALED_EVENT_FORMATS.join(', ')}.`);
  if (!whole(s.players, SEALED_LIMITS.minPlayers, SEALED_LIMITS.maxPlayers)) out.push(`A sealed event has ${SEALED_LIMITS.minPlayers} to ${SEALED_LIMITS.maxPlayers} players.`);
  if (!whole(s.rounds, 1, SEALED_LIMITS.maxRounds)) out.push(`The Swiss rounds must be 1 to ${SEALED_LIMITS.maxRounds}.`);
  if (!whole(s.top, 0, SEALED_LIMITS.maxPlayers)) out.push('The top cut must be 0 (none) or a number of players.');
  if (s.bestOf !== 1 && s.bestOf !== 3) out.push('A match is best of 1 or best of 3.');
  return out;
}

/** The later packs of Chroming Up, as its rules have them: after round 1 and after round 2. */
const CHROMING_UP_ROUNDS = 3;

/** What an allowed choice of options means that a player may not expect; empty for the usual ones. */
export function sealedNotes(s: SealedSetup): string[] {
  const out: string[] = [];
  if (s.format === 'chroming-up' && s.rounds < CHROMING_UP_ROUNDS)
    out.push(
      s.rounds === 1
        ? 'Chroming Up opens another pack after round 1 and after round 2. With one round, those packs are never opened.'
        : 'Chroming Up opens another pack after round 1 and after round 2. With two rounds, the pack after round 2 is never opened.',
    );
  if (s.top > 0 && s.top !== cutSize(s.top, s.players)) out.push(cutSize(s.top, s.players) ? `With ${s.players} players the top cut is ${cutSize(s.top, s.players)}.` : `With ${s.players} players there is no top cut.`);
  return out;
}

/** Player 1, Player 2, …: the name, and the key of the player's pool. */
export const playerName = (i: number) => `Player ${i + 1}`;
export const sealedEventName = (s: Pick<SealedSetup, 'format' | 'players'>) => `${PLAY_FORMATS[s.format].label} · ${s.players} players`;

/** When a missing Legend becomes a blank Eddie in a format (tournament rules D.2.2, D.2.3); a Pre-Release deck has three. */
export const blankEddiesFor = (format: SealedEventFormat): BlankEddies | undefined => (format === 'prerelease' ? undefined : 'firstTurn');

// ---------------------------------------------------------------- the record

/** A deck played through a round and then rebuilt (Chroming Up). */
export interface EarlierDeck {
  /** the last round it was played in; the packs opened after that round led to the next deck */
  until: number;
  legends: string[];
  main: string[];
}

export interface SealedPlayer {
  /** poolFingerprint of everything the player opened (src/lib/sealedPools.ts) */
  pool: string;
  /** Legends opened and not in the last deck, one id per copy: with the deck and its sideboard, every card opened */
  legends?: string[];
  /** Chroming Up: the decks before the last one, in order */
  earlier?: EarlierDeck[];
}

/** What a sealed event stores beside its decks (`TourneyEvent.sealed`): enough to show its pools and to check them. */
export interface SealedBlock {
  /** version of the pack contents the packs were opened by (PACK_CONTENTS.version) */
  contents: number;
  /** version of the deck builder that built the decks (buildVersion in src/lib/sealedBuild.ts) */
  builder: string;
  /** a missing Legend is a blank Eddie, as every game of the event was played (absent: Pre-Release) */
  blankEddies?: BlankEddies;
  players: Record<string, SealedPlayer>;
}

/** A list as an event stores it. */
export type StoredList = Pick<DeckList, 'legends' | 'main'> & { sideboard?: string[] };
/** A round of an event: its Swiss rounds, or its bracket's rounds, 1 and up. */
export interface MatchAt {
  stage: 'swiss' | 'bracket';
  round: number;
}

const isObj = (x: unknown): x is Record<string, unknown> => !!x && typeof x === 'object' && !Array.isArray(x);
const isIds = (x: unknown): x is string[] => Array.isArray(x) && x.every((s) => typeof s === 'string');
const isRound = (x: unknown): x is number => Number.isInteger(x) && (x as number) >= 1;

/** The format of an event played with the players' own packs, or null (constructed, team play, a format not known). */
export function sealedFormatOf(ev: unknown): SealedEventFormat | null {
  const f = eventFormat(ev);
  return isSealedEventFormat(f) ? f : null;
}

/** Whether an event's entrants are players or teams with decks of their own, so a name is never a library deck's. */
export function hasPlayers(ev: unknown): boolean {
  if (!ev || isConstructedEvent(ev)) return false;
  const f = eventFormat(ev);
  return f === 'constructed' || f === 'unknown' || PLAY_FORMATS[f].sealed || isTeamFormat(f);
}

/**
 * An event's sealed record, read strictly, or null: not a sealed event, no record, or one that does not fit the event
 * (a player without a pool or a deck, a wrong blank-Eddie rule for the format, earlier decks out of order, a setup).
 */
export function readSealed(ev: unknown): SealedBlock | null {
  const format = sealedFormatOf(ev);
  if (!format) return null;
  const { sealed, decks, setup } = ev as { sealed?: unknown; decks?: unknown; setup?: unknown };
  // plain Swiss: nothing about it is arranged
  if (!isObj(sealed) || !isObj(decks) || setup !== undefined) return null;
  const had = READ.get(sealed);
  if (had && had.decks === decks && had.format === format) return had.block;
  const block = readBlock(format, sealed, decks);
  READ.set(sealed, { decks, format, block });
  return block;
}
/** A running event asks about the same record at every match of every update. */
const READ = new WeakMap<object, { decks: object; format: SealedEventFormat; block: SealedBlock | null }>();

function readBlock(format: SealedEventFormat, b: Record<string, unknown>, decks: Record<string, unknown>): SealedBlock | null {
  if (!isObj(b.players)) return null;
  if (!Number.isInteger(b.contents) || typeof b.builder !== 'string' || b.blankEddies !== blankEddiesFor(format)) return null;
  const names = Object.keys(decks);
  if (names.length < 2 || Object.keys(b.players).length !== names.length) return null;
  const players: [string, SealedPlayer][] = [];
  for (const name of names) {
    const d = decks[name];
    const p = Object.hasOwn(b.players, name) ? b.players[name] : undefined;
    if (!isObj(d) || !isIds(d.legends) || !isIds(d.main) || (d.sideboard !== undefined && !isIds(d.sideboard))) return null;
    if (!isObj(p) || typeof p.pool !== 'string' || (p.legends !== undefined && !isIds(p.legends))) return null;
    const earlier: EarlierDeck[] = [];
    if (p.earlier !== undefined) {
      if (format !== 'chroming-up' || !Array.isArray(p.earlier)) return null;
      for (const e of p.earlier) {
        if (!isObj(e) || !isRound(e.until) || e.until <= (earlier[earlier.length - 1]?.until ?? 0) || !isIds(e.legends) || !isIds(e.main)) return null;
        earlier.push({ until: e.until, legends: e.legends, main: e.main });
      }
    }
    players.push([name, { pool: p.pool, ...(p.legends ? { legends: p.legends } : {}), ...(earlier.length ? { earlier } : {}) }]);
  }
  return { contents: b.contents as number, builder: b.builder, ...(b.blankEddies ? { blankEddies: b.blankEddies as BlankEddies } : {}), players: Object.fromEntries(players) };
}

/** The list a player played in a round: the first deck it had not yet changed, else the last one (in the bracket always). */
export function listAt(last: StoredList, player: SealedPlayer | undefined, at: MatchAt): Pick<DeckList, 'legends' | 'main'> {
  const e = at.stage === 'swiss' ? player?.earlier?.find((x) => at.round <= x.until) : undefined;
  return e ? { legends: e.legends, main: e.main } : last;
}

/** The decks a player had in an event, in order: from the packs opened after round `afterRound` on (0 = before round 1). */
export function decksOf(last: StoredList, player: SealedPlayer): { afterRound: number; list: Pick<DeckList, 'legends' | 'main'> }[] {
  const earlier = player.earlier ?? [];
  return [...earlier.map((e) => ({ legends: e.legends, main: e.main })), { legends: last.legends, main: last.main }].map((list, i) => ({ afterRound: i ? earlier[i - 1]!.until : 0, list }));
}

// ---------------------------------------------------------------- a match's lists

interface MatchLike {
  a: string;
  b: string | null;
  games?: readonly { seed: number }[];
  pick?: unknown;
}
/** The parts of an event (recorded, saved or running) a match is looked up in. */
export interface EventLike {
  decks: Record<string, StoredList>;
  rounds: readonly { round: number; matches: readonly MatchLike[] }[];
  bracket: readonly { matches: readonly MatchLike[] }[];
}

/** Where in its event a match was played: the very match, else the one of the same players with the same first game. */
export function whereOf(ev: Pick<EventLike, 'rounds' | 'bracket'>, m: MatchLike): MatchAt | null {
  const parts = [...ev.rounds.map((r) => ({ at: { stage: 'swiss' as const, round: r.round }, matches: r.matches })), ...ev.bracket.map((r, i) => ({ at: { stage: 'bracket' as const, round: i + 1 }, matches: r.matches }))];
  const seed = m.games?.[0]?.seed;
  for (const same of [(x: MatchLike) => x === m, (x: MatchLike) => x.a === m.a && x.b === m.b && x.games?.[0]?.seed === seed]) for (const p of parts) if (p.matches.some(same)) return p.at;
  return null;
}

/** What a match's games are played again with. */
export interface MatchPlay {
  /** the lists that met, by name: the two players', and in a team match all six players' */
  decks: Record<string, StoredList>;
  /** a team match: who played each game, in order (absent: every game is between the match's own two sides) */
  games?: TeamGame[];
  blankEddies?: BlankEddies;
  /** why its games cannot be played again, in a sentence (absent: they can) */
  refused?: string;
}

export const SEALED_UNREADABLE = 'This event’s record of its packs and decks can’t be read, so its games can’t be played again.';
export const TEAMS_UNREADABLE = 'This event’s record of its teams can’t be read, so its games can’t be played again.';
export const FORMAT_UNREADABLE = 'This version of the site does not know how this format’s games were played, so they can’t be played again.';

/** Why an event's games cannot be played again (or a stopped run carried on), or null. */
export function replayRefusal(ev: unknown): string | null {
  const f = eventFormat(ev);
  if (f === 'constructed') return null;
  if (isTeamFormat(f)) return readTeams(ev) ? null : TEAMS_UNREADABLE;
  if (isSealedEventFormat(f)) return readSealed(ev) ? null : SEALED_UNREADABLE;
  return FORMAT_UNREADABLE;
}

/**
 * The lists (and the blank-Eddie rule) of a match, for everything that shows or replays it: Watch, Replay, Review and the
 * decklists. A constructed event's are its stored decks.
 */
export function matchPlay(ev: EventLike, m: MatchLike): MatchPlay {
  const refused = replayRefusal(ev);
  if (refused) return { decks: ev.decks, refused };
  if (teamFormatOf(ev)) {
    const t = readTeams(ev);
    const games = teamGames(t, m);
    if (!t || !games) return { decks: ev.decks, refused: TEAMS_UNREADABLE };
    const names = games.flatMap((g) => [g.a, g.b]);
    return { decks: Object.fromEntries(names.map((n) => [n, ev.decks[n]!])), games, ...(t.sealed ? { blankEddies: t.sealed.blankEddies } : {}) };
  }
  const b = readSealed(ev);
  if (!b) return { decks: ev.decks };
  const at = whereOf(ev, m);
  if (!at) return { decks: ev.decks, refused: SEALED_UNREADABLE };
  const of = (name: string | null): [string, StoredList][] => {
    const d = name !== null && Object.hasOwn(ev.decks, name) ? ev.decks[name] : undefined;
    return name !== null && d ? [[name, listAt(d, b.players[name], at)]] : [];
  };
  const decks = [...of(m.a), ...of(m.b)];
  if (m.b !== null && decks.length < 2) return { decks: ev.decks, refused: SEALED_UNREADABLE };
  return { decks: Object.fromEntries(decks), ...(b.blankEddies ? { blankEddies: b.blankEddies } : {}) };
}

/** What a run is played with beside its decks and config. */
export type SealedRun = Pick<RunOptions, 'playFormat' | 'sealed' | 'blankEddies' | 'deckFor' | 'teams'>;

/** The run options of a sealed event with this record: the same for a new event and a saved one carried on. */
export function sealedRun(playFormat: SealedEventFormat, sealed: SealedBlock, decks: Record<string, StoredList>): SealedRun {
  return {
    playFormat,
    sealed,
    ...(sealed.blankEddies ? { blankEddies: sealed.blankEddies } : {}),
    ...(Object.values(sealed.players).some((p) => p.earlier?.length)
      ? { deckFor: (name, stage, round) => listAt(decks[name]!, sealed.players[name], { stage: stage === 'bracket' ? 'bracket' : 'swiss', round }) }
      : {}),
  };
}

/** The options a saved run is carried on with (none for a constructed one). Ask `replayRefusal` first. */
export function resumeOptions(saved: TourneyEvent | undefined): SealedRun {
  if (!saved) return {};
  const teamFormat = teamFormatOf(saved);
  const teams = readTeams(saved);
  if (teamFormat && teams) return teamRun(teamFormat, teams);
  const format = sealedFormatOf(saved);
  const block = readSealed(saved);
  return format && block ? sealedRun(format, block, saved.decks) : saved.playFormat !== undefined ? { playFormat: saved.playFormat } : {};
}

/** Which decks met in a match's k-th game, for `resumePlay`: a team event's players, else the match's own sides. */
export function sidesOf(saved: TourneyEvent | undefined): (m: MatchRec, k: number) => readonly [string, string] | null {
  const teams = readTeams(saved);
  return (m, k) => {
    if (!teams) return m.b === null ? null : [m.a, m.b];
    const g = teamGames(teams, m)?.[k];
    return g ? [g.a, g.b] : null;
  };
}
