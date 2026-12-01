// Chooms with constructed decks (docs/CHOOMS.md; ROADMAP3 MOD-7): which decks play, how teams are made of them, what the
// captains judge by, and the event ready to be run. Pure (Node and browser; no DOM). How a match is played, and what such an
// event stores, are src/lib/teamRecord.ts; the sealed kind is src/lib/teamSealed.ts.
import { validateDeck } from '../engine/deck';
import { randInt } from '../engine/rng';
import type { DeckList } from '../engine/types';
import { hasSameLists, distinctLists, sameListWords, type SameList } from './distinctLists';
import { h2hFileLookup, type H2HFileLike } from './h2hModel';
import type { LibraryDeck } from './library';
import { isSavedHere } from './listTwin';
import { seatAverage } from './ratingModel';
import { hash64 } from './stateHash';
import { TEAM_PLAYERS, teamEventName, teamName, teamProblems, teamRun, type PairEstimates, type TeamBlock, type TeamBy, type TeamFieldKey, type TeamSetup } from './teamRecord';
import { runTournament, type BotLevel, type PlayGame, type RunOptions, type TourneyConfig, type TourneyEvent } from './tournament';

export * from './teamRecord';

// ---------------------------------------------------------------- decks and teams

export const TEAM_BYS: readonly { key: TeamBy; label: string; hint: string }[] = [
  { key: 'even', label: 'Even teams', hint: 'A snake draft by power rating: the best deck to team 1, the next to team 2, … and back again' },
  { key: 'random', label: 'Random teams', hint: 'Drawn at random from the event’s seed' },
  { key: 'order', label: 'In order', hint: 'Three decks in a row make a team' },
];

export const TEAM_FIELDS: readonly { key: TeamFieldKey; label: string }[] = [
  { key: 'top', label: 'The best rated' },
  { key: 'meta', label: 'Meta decks' },
  { key: 'ladder', label: 'Ladder decks' },
  { key: 'original', label: 'Trainer originals' },
  { key: 'guide', label: 'Guide decks' },
  { key: 'shared', label: 'Player lists' },
  { key: 'custom', label: 'Your decks' },
];

/** A deck's strength for choosing and sorting (its expected win rate, or undefined when it has none). */
export type Strength = (d: LibraryDeck) => number | undefined;

/**
 * The decks of a field that play: one a list (the owner's rule), the best rated first when there are more than needed, an
 * unrated deck after the rated ones in the field's order.
 */
export function teamField(field: readonly LibraryDeck[], needed: number, strength: Strength): { decks: LibraryDeck[]; out: LibraryDeck[]; sameList: SameList<LibraryDeck>[] } {
  const { kept, left } = distinctLists(field);
  const byStrength = byRating(kept, strength);
  const pick = new Set(byStrength.slice(0, needed));
  return { decks: kept.filter((d) => pick.has(d)), out: kept.filter((d) => !pick.has(d)), sameList: left };
}

const byRating = (decks: readonly LibraryDeck[], strength: Strength): LibraryDeck[] =>
  decks
    .map((d, i) => ({ d, i, s: strength(d) ?? -Infinity }))
    .sort((a, b) => (a.s === b.s ? a.i - b.i : b.s - a.s))
    .map((x) => x.d);

/** `teams` teams of three out of the decks (3 × teams of them); the first of a team is its captain. */
export function makeTeams(decks: readonly LibraryDeck[], teams: number, by: TeamBy, seed: number, strength: Strength): LibraryDeck[][] {
  const out: LibraryDeck[][] = Array.from({ length: teams }, () => []);
  const pool = decks.slice(0, teams * TEAM_PLAYERS);
  if (by === 'order') {
    pool.forEach((d, i) => out[Math.floor(i / TEAM_PLAYERS)]!.push(d));
    return out;
  }
  let order = byRating(pool, strength);
  if (by === 'random') {
    // a stream of its own: the event's seed and what it is used for
    const rng = { rng: parseInt(hash64(JSON.stringify(['chooms-teams', seed])).slice(0, 8), 16) };
    order = [...pool];
    for (let i = order.length - 1; i > 0; i--) {
      const j = randInt(rng, i + 1);
      [order[i], order[j]] = [order[j]!, order[i]!];
    }
    order.forEach((d, i) => out[Math.floor(i / TEAM_PLAYERS)]!.push(d));
    return out;
  }
  // a snake draft
  order.forEach((d, i) => {
    const round = Math.floor(i / teams);
    const k = i % teams;
    out[round % 2 ? teams - 1 - k : k]!.push(d);
  });
  return out;
}

/** Why these teams cannot play, in plain sentences (a list used twice, a deck that is not legal, a team without three). */
export function seatProblems(teams: readonly (readonly (LibraryDeck | undefined)[])[]): string[] {
  const out: string[] = [];
  teams.forEach((t, i) => {
    if (t.length !== TEAM_PLAYERS || t.some((d) => !d)) out.push(`${teamName(i)} needs three decks.`);
  });
  const decks = teams.flat().filter((d): d is LibraryDeck => !!d);
  if (hasSameLists(decks)) out.push(...distinctLists(decks).left.map((s) => `A list can be played once in the event: ${sameListWords(s)}.`));
  else if (new Set(decks.map((d) => d.deck.name)).size < decks.length) out.push('Two decks have the same name.');
  for (const d of decks) {
    // a sideboard plays no part (no pre-sideboarding), so one of another size is no reason to leave a deck out
    const bad = validateDeck({ ...d.deck, sideboard: [] });
    if (bad.length) out.push(`${d.deck.name} is not a legal constructed deck: ${bad[0]}`);
  }
  return out;
}

// ---------------------------------------------------------------- what the captains judge by

/** The head-to-head file (public/data/h2h.json), as far as the estimates read it. */
export interface EstimateFile extends H2HFileLike {
  updated?: string;
  games?: number;
  manifest?: { simVersion?: number; bot?: { level?: string } };
}

/**
 * Every pair's chance, from the head-to-head file: a pairing's record shrunk toward the power ratings, or the ratings'
 * prediction when the two never met. A deck the file does not have (or one saved in this browser) counts as average.
 */
export function pairEstimates(players: readonly { name: string; file?: string }[], h2h: EstimateFile | null): PairEstimates {
  const model = h2h?.model;
  const at = new Map((model ? h2h.decks : []).map((d, i) => [d, i]));
  const known = players.map((p) => (p.file !== undefined && isSavedHere({ file: p.file }) ? undefined : at.get(p.name)));
  const look = h2h && model ? h2hFileLookup(h2h) : null;
  const r = (i: number) => (known[i] === undefined ? 0 : (model!.ratings[known[i]!] ?? 0));
  const pairs: number[] = [];
  for (let i = 0; i < players.length; i++)
    for (let j = i + 1; j < players.length; j++) {
      const met = look && known[i] !== undefined && known[j] !== undefined ? look(players[i]!.name, players[j]!.name).p : undefined;
      const p = met ?? (model ? seatAverage(r(i) - r(j), model.firstPlayer) : 0.5);
      pairs.push(Math.min(1000, Math.max(0, Math.round(p * 1000))));
    }
  const unknown = players.filter((_, i) => known[i] === undefined).map((p) => p.name);
  return {
    pairs,
    ...(unknown.length ? { unknown } : {}),
    ...(h2h && model ? { from: { games: h2h.games ?? 0, updated: h2h.updated ?? '', simVersion: h2h.manifest?.simVersion ?? null, bot: h2h.manifest?.bot?.level ?? null } } : {}),
  };
}

// ---------------------------------------------------------------- the event

/** A team event ready to be run: the players' decks, its config and what its matches are played with. */
export interface PreparedTeams {
  decks: (DeckList & { file?: string })[];
  cfg: TourneyConfig;
  run: ReturnType<typeof teamRun>;
}
export type PlayChoices = { bot: BotLevel; seed: number; name?: string };

/** The config of a Chooms event: a match is made of best-of-one games. */
export const teamConfig = (s: TeamSetup, o: PlayChoices): TourneyConfig => ({ name: o.name ?? teamEventName(s), rounds: s.rounds, top: s.top, bestOf: 1, bot: o.bot, seed: o.seed });

/** A constructed Chooms event of these teams. Throws when it cannot be run (`teamProblems`, `seatProblems` say why beforehand). */
export function prepareChooms(s: TeamSetup, teams: readonly (readonly LibraryDeck[])[], o: PlayChoices & { h2h: EstimateFile | null }): PreparedTeams {
  const problems = [...teamProblems(s), ...(teams.length === s.teams ? [] : [`${teams.length} teams are given, ${s.teams} asked for.`]), ...seatProblems(teams)];
  if (problems.length) throw new Error(problems.join(' '));
  const players = teams.flat();
  const block: TeamBlock = {
    teams: Object.fromEntries(teams.map((t, i) => [teamName(i), t.map((d) => d.deck.name)])),
    estimates: pairEstimates(players.map((d) => ({ name: d.deck.name, file: d.file })), o.h2h),
  };
  return {
    decks: players.map((d) => ({ name: d.deck.name, legends: [...d.deck.legends], main: [...d.deck.main], sideboard: [...d.deck.sideboard], file: d.file })),
    cfg: teamConfig(s, o),
    run: teamRun('chooms', block),
  };
}

/** Run a prepared team event. */
export const runTeams = (p: PreparedTeams, play: PlayGame, opts: Omit<RunOptions, 'setup' | keyof PreparedTeams['run']> = {}): Promise<TourneyEvent> => runTournament(p.decks, p.cfg, play, { ...opts, ...p.run });
