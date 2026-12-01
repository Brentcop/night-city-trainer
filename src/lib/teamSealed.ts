// Chooms sealed (docs/CHOOMS.md; ROADMAP3 MOD-7): each team opens its 18 packs (src/lib/sealedPools.ts) and the deck builder
// splits them into three decks (splitTeam in src/lib/sealedBuild.ts). Brings the packs, the builder and its weights, so it is
// loaded only on demand. Pure (Node and browser). Constructed teams are src/lib/teamEvent.ts; how a match is played, and what
// is stored, src/lib/teamRecord.ts.
import { counts } from '../engine/deck';
import type { DeckList } from '../engine/types';
import { PACK_CONTENTS } from '../content/sealed/packContents';
import { buildVersion, splitTeam } from './sealedBuild';
import { openTeamPool, poolFingerprint, poolIds, type SealedPool } from './sealedPools';
import { PACKS_DIFFER, PACKS_OTHER_CONTENTS } from './sealedEvent';
import { teamConfig, type PlayChoices, type PreparedTeams } from './teamEvent';
import { readTeams, seatName, TEAM_PLAYERS, teamFormatOf, teamName, teamProblems, teamRun, type TeamBlock, type TeamPool, type TeamSetup } from './teamRecord';
import type { TourneyEvent } from './tournament';

/**
 * The score of an average main deck out of a team's split, hundredths of log-odds: what a captain takes a rival's main deck
 * to be. Measured: the mean over 400 pools' splits (seeds 281,000,000 and up) is 130.1, one deck's spread 35. A change of the
 * weights moves it (tests/team-event.test.ts holds it to within 5 of a fresh measurement).
 */
export const AVERAGE_TEAM_MAIN = 130;

/** What `ids` has beyond `used`, copy by copy. */
function beyond(ids: readonly string[], used: readonly string[]): string[] {
  const left = counts([...used]);
  return ids.filter((id) => {
    const n = left.get(id) ?? 0;
    if (n > 0) left.set(id, n - 1);
    return n <= 0;
  });
}

/** A team's packs and decks: the three lists by player, the cards nobody plays, and the two numbers the captains judge by. */
export function buildTeam(seed: number, team: string): { pool: SealedPool; decks: DeckList[]; record: TeamPool; scores: [number, number][] } {
  const pool = openTeamPool(seed, team);
  const split = splitTeam(pool.cards);
  if (split.problems.length) throw new Error(`${team} cannot build three decks: ${split.problems.join(' ')}`);
  const decks = split.decks.map((b, k) => ({ ...b.deck, name: seatName(team, k), sideboard: [] }));
  const unused = beyond(poolIds(pool), decks.flatMap((d) => [...d.legends, ...d.main]));
  return { pool, decks, record: { pool: poolFingerprint(pool), unused }, scores: split.decks.map((b) => [b.reasons.score, b.reasons.legendScore]) };
}

/** A Chooms sealed event: every pool opened and split. Throws when the options cannot be run (`teamProblems`). */
export function prepareChoomsSealed(s: TeamSetup, o: PlayChoices): PreparedTeams {
  const problems = teamProblems(s);
  if (problems.length) throw new Error(problems.join(' '));
  const teams = Array.from({ length: s.teams }, (_, i) => ({ name: teamName(i), ...buildTeam(o.seed, teamName(i)) }));
  const block: TeamBlock = {
    teams: Object.fromEntries(teams.map((t) => [t.name, t.decks.map((d) => d.name)])),
    estimates: { main: AVERAGE_TEAM_MAIN, players: teams.flatMap((t) => t.scores) },
    sealed: { contents: PACK_CONTENTS.version, builder: buildVersion(), blankEddies: 'beforeHands', pools: Object.fromEntries(teams.map((t) => [t.name, t.record])) },
  };
  return { decks: teams.flatMap((t) => t.decks), cfg: teamConfig(s, o), run: teamRun('chooms-sealed', block) };
}

/** A team's pool, opened again from the event's seed and checked against its record, or why it is not shown. */
export function reopenTeam(ev: { decks: TourneyEvent['decks']; config?: { seed?: unknown } }, team: string): { pool: SealedPool; why?: undefined } | { pool: null; why: string } {
  const b = teamFormatOf(ev) === 'chooms-sealed' ? readTeams(ev) : null;
  const rec = b?.sealed && Object.hasOwn(b.sealed.pools, team) ? b.sealed.pools[team] : undefined;
  const seed = ev.config?.seed;
  if (!b?.sealed || !rec || !Number.isSafeInteger(seed)) return { pool: null, why: PACKS_DIFFER };
  if (b.sealed.contents !== PACK_CONTENTS.version) return { pool: null, why: PACKS_OTHER_CONTENTS };
  const pool = openTeamPool(seed as number, team);
  return poolFingerprint(pool) === rec.pool ? { pool } : { pool: null, why: PACKS_DIFFER };
}

/** Every card a team opened, by what the event stored: its three decks and the cards nobody plays. */
export function teamCards(ev: { decks: TourneyEvent['decks'] }, b: TeamBlock, team: string): string[] {
  const players = (b.teams[team] ?? []).slice(0, TEAM_PLAYERS);
  return [...players.flatMap((p) => [...(ev.decks[p]?.legends ?? []), ...(ev.decks[p]?.main ?? [])]), ...(b.sealed?.pools[team]?.unused ?? [])];
}
