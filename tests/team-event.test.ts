// MOD-7 (docs/ROADMAP3.md wave 5; docs/CHOOMS.md): Chooms team events. The captains' picks against fixed tables and brute force,
// nothing a captain cannot see, three games a match always, teams in the standings, bracket and byes, stop and resume, blank
// Eddies on every replay path, the strict reader, check:data and the command line's flags. Pages: tests/team-event-ui.test.tsx.
import fs from 'node:fs';
import path from 'node:path';
import { afterAll, describe, expect, it, vi } from 'vitest';
import { listFingerprint, validateDeck } from '../src/engine/deck';
import { Game } from '../src/engine/engine';
import { reviewGame } from '../src/ai/reviewer';
import { PACK_CONTENTS } from '../src/content/sealed/packContents';
import { distinctLists } from '../src/lib/distinctLists';
import { listOf } from '../src/lib/listTwin';
import { isConstructedEvent } from '../src/lib/playFormat';
import { seatAverage } from '../src/lib/ratingModel';
import { recordReplay } from '../src/lib/replayFrames';
import { ledgerRunOf } from '../src/lib/runLedgerEntry';
import { PACKS_DIFFER, PACKS_OTHER_CONTENTS } from '../src/lib/sealedEvent';
import { openTeamPool, poolFingerprint, poolIds } from '../src/lib/sealedPools';
import { splitTeam } from '../src/lib/sealedBuild';
import { matchPlay, replayRefusal, resumeOptions, sidesOf, TEAMS_UNREADABLE } from '../src/lib/sealedRecord';
import { teamEventProblems } from '../src/lib/teamCheck';
import {
  chanceTables,
  completions,
  entrantCount,
  makeTeams,
  matchChance,
  pairEstimates,
  pickPairs,
  planTeams,
  playerRecords,
  playersOf,
  prepareChooms,
  readTeams,
  runTeams,
  seatProblems,
  TEAM_FORMATS,
  teamCoins,
  teamDefaults,
  teamField,
  teamGames,
  teamGamesPlanned,
  teamNotes,
  teamProblems,
  type ChanceTable,
  type EstimateFile,
  type PreparedTeams,
  type TeamBlock,
  type TeamSetup,
} from '../src/lib/teamEvent';
import { AVERAGE_TEAM_MAIN, buildTeam, prepareChoomsSealed, reopenTeam, teamCards } from '../src/lib/teamSealed';
import { gameDeck, hashBit, makeBot, resumePlay, runTournament, type GameJob, type GameRec, type TourneyEvent } from '../src/lib/tournament';
import { DealtGames, nextGame, type WatchMatch, type WatchOutcome } from '../src/lib/watchMatch';
import { playWatchGame } from '../src/lib/watchGame';
import { checkData, type CheckEvent, type CheckInput } from '../scripts/check-data';
import { h2hOf } from '../scripts/build-h2h';
import { selectEvents } from '../scripts/event-pool';
import { ArgError, closeGamePool, loadLibrary, runJobsDetailed, type RecordedEvent } from '../scripts/lib-node';
import { choomsFromFlags, choomsTeams, eventIndexRow, fieldPool } from '../scripts/tournament-setup';
import { parseRuns } from '../src/ui/runParams';
import type { LibraryDeck } from '../src/lib/library';

const ROOT = path.resolve(__dirname, '..');
afterAll(() => closeGamePool());

const POOL = fieldPool(loadLibrary(path.join(ROOT, 'data/decks')));
const H2H = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/h2h.json'), 'utf8')) as EstimateFile;
const rated = new Map(H2H.decks.map((d, i) => [d, H2H.model!.ratings[i]!]));
const strength = (d: LibraryDeck) => rated.get(d.deck.name);

const fake = async (j: GameJob): Promise<GameRec> => ({ seed: j.seed, first: j.first, winner: (j.seed * 7 + j.a.main.length + j.a.name.length) % 3 ? 0 : 1, turns: 8 + (j.seed % 5), reason: 'test' });
async function realGame(j: GameJob): Promise<GameRec> {
  const s = await Game.create([j.a, j.b], [makeBot(j.bot, j.seed), makeBot(j.bot, j.seed + 7777)], { seed: j.seed, first: j.first, log: false, blankEddies: j.blankEddies }).run();
  return { seed: j.seed, first: j.first, winner: s.winner ?? 'tie', turns: s.turn, reason: s.winReason ?? '' };
}
const noting = () => {
  const jobs: GameJob[] = [];
  return { jobs, play: (j: GameJob) => (jobs.push(j), fake(j)) };
};
type Kind = 'chooms' | 'chooms-sealed';
const setupOf = (format: Kind, o: Partial<TeamSetup> = {}): TeamSetup => ({ ...teamDefaults(format), teams: 4, ...o });
const prepare = (format: Kind, o: Partial<TeamSetup> = {}, seed = 900): PreparedTeams => {
  const s = setupOf(format, o);
  const play = { bot: 'easy' as const, seed };
  return format === 'chooms' ? prepareChooms(s, makeTeams(teamField(POOL, s.teams * 3, strength).decks, s.teams, 'even', seed, strength), { ...play, h2h: H2H }) : prepareChoomsSealed(s, play);
};
const run = (format: Kind, o: Partial<TeamSetup> = {}, play = fake, seed = 900) => runTeams(prepare(format, o, seed), play, { id: seed });
const timeless = (e: TourneyEvent) => {
  const x = JSON.parse(JSON.stringify(e)) as TourneyEvent;
  x.date = '';
  x.manifest!.createdAt = x.manifest!.runId = '';
  return x;
};
const stored = (e: TourneyEvent) => JSON.parse(JSON.stringify(e)) as TourneyEvent & Omit<RecordedEvent, 'rounds' | 'bracket'> & { champion: string };
const allMatches = (e: Pick<TourneyEvent, 'rounds' | 'bracket'>) => [...e.rounds, ...e.bracket].flatMap((r) => r.matches);

// ---------------------------------------------------------------- the captains

describe('the picks', () => {
  const even: ChanceTable = [
    [0.5, 0.5, 0.5],
    [0.5, 0.5, 0.5],
    [0.5, 0.5, 0.5],
  ];
  it('of equal choices the first in order', () => {
    expect(pickPairs(0, even, even)).toEqual([[0, 0], [1, 1], [2, 2]]);
    expect(pickPairs(1, even, even)).toEqual([[0, 0], [1, 1], [2, 2]]);
    expect(completions(1, 0)).toEqual([
      [[0, 1], [2, 2]],
      [[0, 2], [2, 1]],
    ]);
  });
  it('worked by hand: the best single matchup first is wrong', () => {
    // (0,0) is the best game at 0.9, but then 0.2 and 0.2 are left: 0.328. Giving up 0.1 of it keeps a 0.7: 0.636.
    const t: ChanceTable = [
      [0.9, 0.8, 0.1],
      [0.7, 0.2, 0.2],
      [0.7, 0.2, 0.2],
    ];
    expect(matchChance(0.9, 0.2, 0.2)).toBeCloseTo(0.328, 10);
    expect(matchChance(0.8, 0.7, 0.2)).toBeCloseTo(0.636, 10);
    expect(pickPairs(0, t, t)).toEqual([[0, 1], [1, 0], [2, 2]]);
  });
  it('worked by hand: the second side takes its own best completion, by its own table', () => {
    // after (0,0), side B (by its own table) wins 0.9 and 0.8 of the crossed games and 0.5 of the straight ones
    const b: ChanceTable = [
      [0.5, 0.5, 0.5],
      [0.5, 0.5, 0.1],
      [0.5, 0.2, 0.5],
    ];
    expect(pickPairs(0, even, b)).toEqual([[0, 0], [1, 2], [2, 1]]);
    // with the first side's even table standing for both, the straight one comes first
    expect(pickPairs(0, even, even)[1]).toEqual([1, 1]);
    // B first: by its own table it must fear (A's even table decides nothing for it)
    expect(pickPairs(1, even, b)[0]).not.toEqual([0, 0]);
  });
  it('a dominated player is sent against the best rival', () => {
    // side A's player 2 is hopeless, the other two beat everyone but B's player 0
    const t: ChanceTable = [
      [0.4, 0.8, 0.8],
      [0.4, 0.8, 0.8],
      [0.05, 0.1, 0.1],
    ];
    expect(pickPairs(0, t, t)[0]).toEqual([2, 0]);
  });
  it('against brute force over all 9 × 2 paths, both sides first, with tables that are not mirror images', () => {
    let seed = 12345;
    const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
    // a coarse grid makes ties common
    const table = (): ChanceTable => [0, 1, 2].map(() => [0, 1, 2].map(() => Math.round(rnd() * 8) / 8));
    const perms = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]];
    const win = (p: number[]) => {
      let sum = 0;
      for (let k = 0; k < 8; k++) if ((k & 1) + ((k >> 1) & 1) + ((k >> 2) & 1) >= 2) sum += p.reduce((x, v, i) => x * ((k >> i) & 1 ? v : 1 - v), 1);
      return sum;
    };
    for (let n = 0; n < 400; n++) {
      const [A, B] = [table(), table()];
      for (const first of [0, 1] as const) {
        // a path is a full pairing (a permutation); the first pick fixes one pair, the rival one of the two left
        const mine = (side: 0 | 1, perm: number[]) => win(perm.map((j, i) => (side === 0 ? A[i]![j]! : 1 - B[i]![j]!)));
        let best: { i: number; j: number; worst: number } | null = null;
        for (let i = 0; i < 3; i++)
          for (let j = 0; j < 3; j++) {
            const worst = Math.min(...perms.filter((p) => p[i] === j).map((p) => mine(first, p)));
            if (!best || worst > best.worst + 1e-12) best = { i, j, worst };
          }
        const got = pickPairs(first, A, B);
        expect(got[0]).toEqual([best!.i, best!.j]);
        const second = (1 - first) as 0 | 1;
        const options = perms.filter((p) => p[best!.i] === best!.j);
        const top = Math.max(...options.map((p) => mine(second, p)));
        const perm = [0, 1, 2].map((i) => got.find((x) => x[0] === i)![1]);
        expect(mine(second, perm)).toBeCloseTo(top, 10);
        // the completion's own order: the smaller pair first, and of equal completions the first in order
        expect(got[1]![0]).toBeLessThan(got[2]![0]);
        const equal = options.filter((p) => Math.abs(mine(second, p) - top) < 1e-12);
        if (equal.length === 2) expect(perm).toEqual(completions(best!.i, best!.j)[0]!.reduce((p, [i, j]) => ((p[i] = j), p), [0, 1, 2].map((i) => (i === best!.i ? best!.j : -1))));
      }
    }
  });
  it('the coin flip and the three first players: each even, and independent of each other and of the tie-break', () => {
    const n = 8000;
    const c = { pick: 0, first: [0, 0, 0], same: 0, pickTie: 0, pairs: [0, 0, 0] };
    for (let k = 0; k < n; k++) {
      // seed bases as an event has them: multiples of 10 around a seed, tables and rounds
      const base = (1 + (k % 40)) * 1_000_000 + (1 + (Math.floor(k / 40) % 4)) * 10_000 + Math.floor(k / 160) * 10;
      const t = teamCoins(base);
      c.pick += t.pick;
      t.first.forEach((f, i) => (c.first[i]! += f));
      if (t.first[0] === t.first[1] && t.first[1] === t.first[2]) c.same++;
      if (t.pick === hashBit(base, 17)) c.pickTie++;
      ([[0, 1], [0, 2], [1, 2]] as const).forEach(([x, y], i) => (c.pairs[i]! += t.first[x] === t.first[y] ? 1 : 0));
    }
    const near = (x: number, p: number) => expect(Math.abs(x / n - p)).toBeLessThan(4 * Math.sqrt((p * (1 - p)) / n));
    for (const x of [c.pick, ...c.first, c.pickTie, ...c.pairs]) near(x, 0.5);
    near(c.same, 0.25);
    // the game-1 coin of a series on three seeds in a row is never the same three times: why these have their own
    let alike = 0;
    for (let k = 1; k <= 2000; k++) if (hashBit(k * 10) === hashBit(k * 10 + 1) && hashBit(k * 10) === hashBit(k * 10 + 2)) alike++;
    expect(alike).toBe(0);
    expect(teamCoins(7_010_000)).toEqual(teamCoins(7_010_000));
    expect(teamCoins(2 ** 40 + 10)).not.toEqual(undefined);
  });
});

describe('what the captains judge by', () => {
  it('constructed: the head-to-head file’s shrunk estimate for both seats, the ratings’ prediction, and average for a deck it does not know', () => {
    const [x, y] = [H2H.decks[0]!, H2H.decks[1]!];
    const e = pairEstimates([{ name: x }, { name: y }, { name: 'Nobody' }, { name: 'Nobody else' }, { name: x, file: 'custom:x' }], H2H);
    const at = H2H.pairs.findIndex(([i, j]) => (i === 0 && j === 1) || (i === 1 && j === 0));
    const want = at >= 0 ? (H2H.pairs[at]![0] === 0 ? H2H.shrunk![at]! : 1 - H2H.shrunk![at]!) : seatAverage(H2H.model!.ratings[0]! - H2H.model!.ratings[1]!, H2H.model!.firstPlayer);
    expect(e.pairs).toHaveLength(10);
    expect(e.pairs[0]).toBe(Math.round(want * 1000));
    expect(e.pairs[1]).toBe(Math.round(seatAverage(H2H.model!.ratings[0]!, H2H.model!.firstPlayer) * 1000));
    expect(e.pairs[7]).toBe(500); // two decks it does not know
    expect(e.unknown).toEqual(['Nobody', 'Nobody else', x]); // a deck saved here is never the library's
    expect(e.from).toMatchObject({ games: H2H.games, updated: H2H.updated });
    expect(pairEstimates([{ name: x }, { name: y }], null)).toEqual({ pairs: [500], unknown: [x, y] });
    const { model: _m, ...noModel } = H2H;
    expect(pairEstimates([{ name: x }, { name: y }], noModel).pairs).toEqual([500]);
  });
  it('constructed tables are mirror images; the matrix is read the right way round', () => {
    const b: TeamBlock = { teams: { 'Team 1': ['a', 'b', 'c'], 'Team 2': ['d', 'e', 'f'] }, estimates: { pairs: [501, 502, 603, 604, 605, 512, 613, 614, 615, 623, 624, 625, 534, 535, 545] } };
    expect(chanceTables(b, 'Team 1', 'Team 2').a).toEqual([
      [0.603, 0.604, 0.605],
      [0.613, 0.614, 0.615],
      [0.623, 0.624, 0.625],
    ]);
    const back = chanceTables(b, 'Team 2', 'Team 1');
    expect(back.a).toBe(back.b);
    expect(back.a[1]![2]).toBeCloseTo(1 - 0.624, 10);
  });
  it('sealed: own decks whole, of a rival only the Legends: no rival’s main deck moves a captain’s table', () => {
    const p = prepare('chooms-sealed');
    const b = p.run.teams!.block;
    const t = chanceTables(b, 'Team 1', 'Team 2');
    const e = b.estimates as { main: number; players: [number, number][] };
    const σ = (d: number) => 1 / (1 + Math.exp(-d / 100));
    expect(t.a[0]![2]).toBeCloseTo(σ(e.players[0]![0] - AVERAGE_TEAM_MAIN - e.players[5]![1]), 12);
    expect(t.b[0]![2]).toBeCloseTo(1 - σ(e.players[5]![0] - AVERAGE_TEAM_MAIN - e.players[0]![1]), 12);
    expect(t.a).not.toEqual(t.b);
    // another main deck of team 2: its own captain's table moves, team 1's does not, so neither does team 1's first pick
    const other = JSON.parse(JSON.stringify(b)) as TeamBlock;
    const players = (other.estimates as typeof e).players;
    for (const k of [3, 4, 5]) players[k]![0] += [40, -90, 15][k - 3]!;
    const u = chanceTables(other, 'Team 1', 'Team 2');
    expect(u.a).toEqual(t.a);
    expect(u.b).not.toEqual(t.b);
    expect(pickPairs(0, u.a, u.b)[0]).toEqual(pickPairs(0, t.a, t.b)[0]);
    // and whatever team 1 holds, team 2's choice after a given first pick does not move
    for (const k of [0, 1, 2]) players[k]![0] += [70, -10, 33][k]!;
    expect(chanceTables(other, 'Team 1', 'Team 2').b).toEqual(u.b);
    expect(chanceTables(other, 'Team 1', 'Team 2').a).not.toEqual(t.a);
  });
  it('the two stored numbers are the builder’s whole score and its Legends’ part, and the average is what it says', () => {
    const t = buildTeam(17, 'Team 3');
    const s = splitTeam(openTeamPool(17, 'Team 3').cards);
    expect(t.scores).toEqual(s.decks.map((d) => [d.reasons.score, d.reasons.legendScore]));
    const mains = Array.from({ length: 60 }, (_, i) => splitTeam(openTeamPool(282_000_000 + i, 'x').cards).decks.map((d) => d.reasons.mainScore)).flat();
    expect(Math.abs(mains.reduce((a, b) => a + b, 0) / mains.length - AVERAGE_TEAM_MAIN)).toBeLessThan(5);
  });
});

// ---------------------------------------------------------------- teams and options

describe('options, decks and teams', () => {
  it('says in plain sentences what cannot be run', () => {
    for (const f of TEAM_FORMATS) expect(teamProblems(teamDefaults(f))).toEqual([]);
    expect(teamProblems(setupOf('chooms', { teams: 1 }))).toEqual(['A team event has 2 to 32 teams.']);
    expect(teamProblems(setupOf('chooms', { teams: 33, rounds: 0, top: 99 }))).toHaveLength(3);
    expect(teamNotes(setupOf('chooms', { teams: 6, top: 8 }))).toEqual(['With 6 teams the top cut is 4.']);
    expect(teamGamesPlanned(setupOf('chooms', { teams: 5, rounds: 3, top: 4 }))).toEqual({ matches: 9, games: 27 });
    expect(() => prepareChooms(setupOf('chooms'), [], { bot: 'easy', seed: 1, h2h: null })).toThrow('0 teams are given, 4 asked for');
  });
  it('a field gives its best-rated decks, one a list; teams are drafted, drawn or taken in order', () => {
    const f = teamField(POOL, 12, strength);
    expect(f.decks).toHaveLength(12);
    const worst = Math.min(...f.decks.map((d) => strength(d)!));
    for (const d of f.out) expect(strength(d) ?? -Infinity).toBeLessThanOrEqual(worst);
    expect(new Set(f.decks.map((d) => listOf(d.deck))).size).toBe(12);
    const twin = { ...POOL[0]!, file: 'custom:twin', deck: { ...POOL[0]!.deck, name: 'Twin' } };
    expect(teamField([...POOL, twin], 12, strength).sameList.map((x) => x.deck.deck.name)).toEqual(['Twin']);
    const order = [...f.decks].sort((a, b) => strength(b)! - strength(a)!);
    const even = makeTeams(f.decks, 4, 'even', 1, strength);
    // a snake: 1 to 4, 4 to 1, 1 to 4
    expect(even.map((t) => t.map((d) => order.indexOf(d)))).toEqual([[0, 7, 8], [1, 6, 9], [2, 5, 10], [3, 4, 11]]);
    expect(makeTeams(f.decks, 4, 'order', 1, strength).flat()).toEqual(f.decks);
    const drawn = (seed: number) => makeTeams(f.decks, 4, 'random', seed, strength).flat().map((d) => d.file);
    expect(drawn(5)).toEqual(drawn(5));
    expect(drawn(5)).not.toEqual(drawn(6));
    expect([...drawn(5)].sort()).toEqual(f.decks.map((d) => d.file).sort());
  });
  it('a list twice, an illegal deck and an empty seat are problems', () => {
    const teams = makeTeams(teamField(POOL, 6, strength).decks, 2, 'even', 1, strength);
    expect(seatProblems(teams)).toEqual([]);
    expect(seatProblems([teams[0]!, [...teams[1]!.slice(0, 2), teams[0]![0]!]])[0]).toContain('A list can be played once in the event');
    expect(seatProblems([teams[0]!, teams[1]!.slice(0, 2)])).toEqual(['Team 2 needs three decks.']);
    const bad = { ...teams[1]![2]!, file: 'custom:bad', deck: { ...teams[1]![2]!.deck, name: 'Short', main: teams[1]![2]!.deck.main.slice(0, 10) } };
    expect(seatProblems([teams[0]!, [...teams[1]!.slice(0, 2), bad]])[0]).toMatch(/^Short is not a legal constructed deck: Main deck must be 40/);
  });
  it('sealed: a team’s pool depends on seed and name alone, its three decks use only its cards, and nothing is lost', () => {
    const four = prepare('chooms-sealed', { teams: 4 }).run.teams!.block;
    const six = prepare('chooms-sealed', { teams: 6 }).run.teams!.block;
    for (const t of Object.keys(four.teams)) expect(six.sealed!.pools[t]).toEqual(four.sealed!.pools[t]);
    expect(prepare('chooms-sealed', {}, 901).run.teams!.block.sealed!.pools['Team 1']).not.toEqual(four.sealed!.pools['Team 1']);
    const t = buildTeam(900, 'Team 2');
    expect(t.record.pool).toBe(poolFingerprint(openTeamPool(900, 'Team 2')));
    expect([...t.decks.flatMap((d) => [...d.legends, ...d.main]), ...t.record.unused].sort()).toEqual([...poolIds(t.pool)].sort());
    for (const d of t.decks) expect([validateDeck(d, 'chooms-sealed', poolIds(t.pool)), d.sideboard]).toEqual([[], []]);
    expect(t.decks.map((d) => d.name)).toEqual(['Team 2 · A', 'Team 2 · B', 'Team 2 · C']);
  });
});

// ---------------------------------------------------------------- playing one

describe('playing one', () => {
  it('the same options give the same event, and another seed another one', async () => {
    for (const f of TEAM_FORMATS) {
      const a = await run(f, { top: 2 });
      expect(timeless(await run(f, { top: 2 }))).toEqual(timeless(a));
      expect(timeless(await run(f, { top: 2 }, fake, 901))).not.toEqual(timeless(a));
    }
  });
  it('every match is three games, all played, between different players, with their seeds, first players and picks', async () => {
    for (const f of TEAM_FORMATS) {
      const { jobs, play } = noting();
      const ev = await run(f, { teams: 6, rounds: 3, top: 4 }, play);
      const b = readTeams(stored(ev))!;
      expect(jobs).toHaveLength(ev.progress!.games);
      expect(ev.progress!.games).toBe(teamGamesPlanned(setupOf(f, { teams: 6, rounds: 3, top: 4 })).games);
      expect(ev.manifest!.sample).toMatchObject({ plannedGames: 36, completedGames: 36 });
      const bySeed = new Map(jobs.map((j) => [j.seed, j]));
      const bases = [...ev.rounds.flatMap((r) => r.matches.map((_, k) => 900_000_000 + r.round * 10_000 + k * 10)), ...ev.bracket.flatMap((r, i) => r.matches.map((_, k) => 900_900_000 + i * 10_000 + k * 10))];
      allMatches(ev).forEach((m, i) => {
        expect(m.games.map((g) => g.seed)).toEqual([0, 1, 2].map((k) => bases[i]! + k));
        expect(m.pick).toEqual(planTeams(b, m.a, m.b!, bases[i]!));
        expect(m.games.map((g) => g.first)).toEqual(teamCoins(bases[i]!).first);
        const games = teamGames(b, m)!;
        expect([new Set(games.map((g) => g.a)).size, new Set(games.map((g) => g.b)).size]).toEqual([3, 3]);
        expect(games.map((g) => g.by)).toEqual([m.pick!.first, 1 - m.pick!.first, null]);
        games.forEach((g, k) => {
          const j = bySeed.get(m.games[k]!.seed)!;
          expect([j.a.name, j.b.name, j.a.main, j.b.main]).toEqual([g.a, g.b, ev.decks[g.a]!.main, ev.decks[g.b]!.main]);
        });
        expect(m.score[0] + m.score[1]).toBe(3); // two wins do not end it
        expect(m.winner).toBe(m.score[0] > m.score[1] ? m.a : m.b);
      });
      // a first pick from either side happens
      expect(new Set(allMatches(ev).map((m) => m.pick!.first)).size).toBe(2);
    }
  });
  it('standings, bracket and champion are of the teams; game wins count all three games; an odd team has a bye', async () => {
    const ev = await run('chooms-sealed', { teams: 5, rounds: 3, top: 4 });
    expect(Object.keys(ev.decks)).toHaveLength(15);
    expect(ev.standings.map((s) => s.deck).sort()).toEqual(['Team 1', 'Team 2', 'Team 3', 'Team 4', 'Team 5']);
    expect(ev.rounds.map((r) => r.matches.filter((m) => m.b === null).length)).toEqual([1, 1, 1]);
    for (const s of ev.standings) {
      expect(s.mw + s.ml).toBe(3);
      expect(s.gw + s.gl).toBe(3 * s.opps.filter((o) => o !== 'BYE').length);
    }
    expect(ev.seeds).toHaveLength(4);
    expect(ev.champion).toMatch(/^Team \d$/);
    expect([ev.format, ev.config!.bestOf, ev.setup, ev.custom, ev.playFormat, ev.manifest!.playFormat, ev.manifest!.seatPolicy]).toEqual(['Swiss 3 rounds (three best-of-one games) + top 4', 1, undefined, undefined, 'chooms-sealed', 'chooms-sealed', 'seeded']);
    expect([entrantCount(ev), eventIndexRow(stored(ev)).entrants]).toEqual([5, 5]);
    expect(isConstructedEvent(ev)).toBe(false);
    expect(ledgerRunOf(ev)).toBeNull();
    expect(teamEventProblems(stored(ev))).toEqual([]);
    const records = playerRecords(readTeams(ev)!, ev);
    const sum = [...records.values()].reduce((a, r) => [a[0]! + r.won, a[1]! + r.lost], [0, 0]);
    expect(sum).toEqual([ev.progress!.games, ev.progress!.games]);
  });
  it('a level match (draws) is settled by the existing hash', async () => {
    const ev = await run('chooms', { teams: 2, rounds: 4 }, async (j) => ({ ...(await fake(j)), winner: j.seed % 10 === 0 ? 0 : j.seed % 10 === 1 ? 1 : 'tie' }));
    for (const r of ev.rounds) {
      const m = r.matches[0]!;
      expect(m.score).toEqual([1, 1]);
      expect(m.winner).toBe(hashBit(m.games[0]!.seed, 17) ? m.a : m.b);
    }
  });
  it('sealed jobs carry the blank-Eddie rule, constructed ones not even the key', async () => {
    for (const f of TEAM_FORMATS) {
      const { jobs, play } = noting();
      await run(f, {}, play);
      for (const j of jobs) f === 'chooms' ? expect('blankEddies' in j).toBe(false) : expect(j.blankEddies).toBe('beforeHands');
    }
  });
  it('stopped and carried on from what was saved, it is the same event, with the estimates it stored', async () => {
    for (const f of TEAM_FORMATS) {
      const whole = await run(f, { teams: 6, top: 4 });
      const p = prepare(f, { teams: 6, top: 4 });
      let n = 0;
      const part = await runTournament(p.decks, p.cfg, async (j) => (n++, fake(j)), { id: 900, ...p.run, shouldStop: () => n >= 14 });
      expect(part.phase).toBe('stopped');
      const saved = parseRuns(JSON.stringify([part]))[0]!;
      const { jobs, play } = noting();
      const again = resumePlay(play, saved, sidesOf(saved));
      const on = await runTournament(Object.entries(saved.decks).map(([name, d]) => ({ name, file: d.file, legends: d.legends, main: d.main, sideboard: d.sideboard ?? [] })), saved.config!, again, { id: saved.id, ...resumeOptions(saved) });
      expect(again.reused()).toBeGreaterThan(5);
      expect(jobs.length + again.reused()).toBe(whole.progress!.games);
      expect(timeless(on)).toEqual(timeless(whole));
    }
  });
  it('a game that fails ends the run with its error, and the other two do not go unhandled', async () => {
    const seen: unknown[] = [];
    const note = (e: unknown) => void seen.push(e);
    process.on('unhandledRejection', note);
    await expect(run('chooms', {}, async () => Promise.reject(new Error('boom')))).rejects.toThrow('boom');
    await new Promise((r) => setTimeout(r, 20));
    process.off('unhandledRejection', note);
    expect(seen).toEqual([]);
    await expect(runTournament([], { name: '', rounds: 1, top: 0, bestOf: 1, bot: 'easy', seed: 1 }, fake, { ...prepare('chooms').run, setup: { format: 'swiss', entrants: [], bestOf: 1 } })).rejects.toThrow('takes no setup');
  });
});

// ---------------------------------------------------------------- replays

describe('a sealed match with blank Eddies is played again to its result', async () => {
  // seed 29: Team 1 opened so few Legends that each of its players has two
  const ev = stored(await run('chooms-sealed', { teams: 2, rounds: 1 }, realGame, 29));
  const m = ev.rounds[0]!.matches[0]!;
  const play = matchPlay(ev, m);
  const list = (n: string) => gameDeck({ name: n, ...play.decks[n]! });
  const won = (w: number | 'tie' | null) => w ?? 'tie';

  it('the record says who met whom, and the rule matters', async () => {
    expect(Object.keys(play.decks)).toHaveLength(6);
    expect([play.blankEddies, play.games!.length, play.refused]).toEqual(['beforeHands', 3, undefined]);
    expect(play.games!.every((g) => [g.a, g.b].some((n) => play.decks[n]!.legends.length === 2))).toBe(true);
    for (const [k, g] of play.games!.entries()) {
      const rec = m.games[k]!;
      const s = await Game.create([list(g.a), list(g.b)], [makeBot('easy', rec.seed), makeBot('easy', rec.seed + 7777)], { seed: rec.seed, first: rec.first, blankEddies: 'beforeHands' }).run();
      expect([won(s.winner), s.turn]).toEqual([rec.winner, rec.turns]);
      expect(Object.values(s.cards).some((c) => c.blank)).toBe(true);
    }
  });
  it('by Watch: all three games in order, with the players’ names', async () => {
    const w: WatchMatch = {
      kind: 'match',
      names: [m.a, m.b!],
      lists: [play.decks[play.games![0]!.a]!, play.decks[play.games![0]!.b]!],
      sides: (i) => (play.games![i] ? { names: [play.games![i]!.a, play.games![i]!.b], lists: [play.decks[play.games![i]!.a]!, play.decks[play.games![i]!.b]!] } : null),
      bot: ev.bot,
      blankEddies: play.blankEddies,
      simVersion: ev.simVersion,
      recorded: () => m.games,
      complete: () => true,
    };
    const seen: WatchOutcome[] = [];
    for (let k = 0; k < 3; k++) {
      const next = nextGame(w, seen);
      if (next.kind !== 'game' || next.source.kind !== 'event') throw new Error(next.kind);
      expect([next.source.decks[0].name, next.source.decks[1].name, next.source.blankEddies]).toEqual([play.games![k]!.a, play.games![k]!.b, 'beforeHands']);
      const g = await playWatchGame(next.source);
      seen.push({ winner: g.winner, turns: g.turns });
    }
    expect(nextGame(w, seen).kind).toBe('over');
    // a live match whose players are not paired yet waits; one that stopped says so
    expect(nextGame({ ...w, sides: () => null, recorded: () => [], complete: () => false, live: () => true }, []).kind).toBe('wait');
    expect(nextGame({ ...w, recorded: () => m.games.slice(0, 1), complete: () => false }, seen.slice(0, 1)).kind).toBe('stopped');
  });
  it('by the game worker (the runner and Replay), by Review, and by the command line’s worker', async () => {
    const g = play.games![1]!;
    const rec = m.games[1]!;
    const decks: [ReturnType<typeof list>, ReturnType<typeof list>] = [list(g.a), list(g.b)];
    const bots = () => [makeBot('easy', rec.seed), makeBot('easy', rec.seed + 7777)] as [ReturnType<typeof makeBot>, ReturnType<typeof makeBot>];
    const data = await recordReplay(decks, bots(), rec.seed, rec.first, play.blankEddies);
    expect([won(data.final.winner), data.final.turn]).toEqual([rec.winner, rec.turns]);
    const posted: { rec?: GameRec }[] = [];
    const self = { postMessage: (x: never) => void posted.push(x), onmessage: null as null | ((e: unknown) => Promise<void>) };
    vi.stubGlobal('self', self);
    try {
      await import('../src/sim/game.worker');
      const job = { a: decks[0], b: decks[1], seed: rec.seed, first: rec.first, bot: ev.bot, blankEddies: play.blankEddies };
      await self.onmessage!({ data: { id: 1, job } });
      await self.onmessage!({ data: { id: 2, job: { ...job, replay: true } } });
    } finally {
      vi.unstubAllGlobals();
    }
    expect(posted.map((p) => [p.rec!.winner, p.rec!.turns])).toEqual([[rec.winner, rec.turns], [rec.winner, rec.turns]]);
    let end: unknown = null;
    await reviewGame({ decks, seed: rec.seed, first: rec.first, blankEddies: play.blankEddies, agents: bots() }, { seats: [], onEnd: (s) => (end = [won(s.winner), s.turn]) });
    expect(end).toEqual([rec.winner, rec.turns]);
    const [r] = (await runJobsDetailed([{ a: decks[0], b: decks[1], seed: rec.seed, first: rec.first, bot: ev.bot, blankEddies: play.blankEddies }], { threads: 1 })).results;
    expect([r!.winner, r!.turns]).toEqual([rec.winner, rec.turns]);
  });
});

it('both kinds play real games to the end, and every game is found again: by the record, and live by the two decks’ names', async () => {
  for (const f of TEAM_FORMATS) {
    const dealt = new DealtGames();
    const ev = stored(await run(f, { teams: 4, rounds: 2, top: 2 }, dealt.wrap(realGame), 17));
    expect(teamEventProblems(ev)).toEqual([]);
    for (const m of allMatches(ev).slice(-2)) {
      const play = matchPlay(ev, m);
      for (const [k, g] of play.games!.entries()) {
        const rec = m.games[k]!;
        expect(await realGame({ a: gameDeck({ name: g.a, ...play.decks[g.a]! }), b: gameDeck({ name: g.b, ...play.decks[g.b]! }), seed: rec.seed, first: rec.first, bot: ev.bot, blankEddies: play.blankEddies })).toEqual(rec);
        expect(dealt.find(g.a, g.b, [{ ...m.games[0]!, seed: m.games[0]!.seed + k }], 0, () => true)).toEqual({ seed: rec.seed, first: rec.first });
      }
    }
  }
}, 60_000);

// ---------------------------------------------------------------- the record

describe('the record', async () => {
  const good = { chooms: stored(await run('chooms')), 'chooms-sealed': stored(await run('chooms-sealed')) };
  it('reads strictly and never throws: anything off is null, and then nothing is replayed', () => {
    for (const f of TEAM_FORMATS) expect(readTeams(good[f])).toEqual(good[f].teams);
    interface Loose {
      teams?: { teams: Record<string, unknown>; estimates: Record<string, unknown>; sealed?: { pools: Record<string, unknown>; [k: string]: unknown } };
      decks: Record<string, unknown> | null;
      setup?: unknown;
    }
    const both: [string, (e: Loose) => void][] = [
      ['no block', (e) => void delete e.teams],
      ['not an object', (e) => void (e.teams = 4 as never)],
      ['no teams', (e) => void (e.teams!.teams = {})],
      ['a team of two', (e) => void (e.teams!.teams['Team 1'] as string[]).pop()],
      ['a player twice', (e) => void ((e.teams!.teams['Team 1'] as string[])[0] = (e.teams!.teams['Team 2'] as string[])[0]!)],
      ['a player without a deck', (e) => void ((e.teams!.teams['Team 1'] as string[])[0] = 'constructor')],
      ['a deck that is no list', (e) => void (e.decks![(e.teams!.teams['Team 1'] as string[])[0]!] = { legends: [], main: 3 })],
      ['a deck too many', (e) => void (e.decks!.extra = { legends: [], main: [] })],
      ['no decks', (e) => void (e.decks = null)],
      ['no estimates', (e) => void (e.teams!.estimates = {})],
      ['an arranged event', (e) => void (e.setup = { format: 'swiss' })],
    ];
    const constructed: typeof both = [
      ['estimates of another size', (e) => void (e.teams!.estimates.pairs as number[]).pop()],
      ['a chance that is none', (e) => void ((e.teams!.estimates.pairs as unknown[])[3] = 1001)],
      ['packs in a constructed event', (e) => void (e.teams!.sealed = { pools: {} })],
    ];
    const sealed: typeof both = [
      ['scores of another size', (e) => void (e.teams!.estimates.players as unknown[]).pop()],
      ['a score that is none', (e) => void ((e.teams!.estimates.players as unknown[])[0] = [1, 'x'])],
      ['no packs', (e) => void delete e.teams!.sealed],
      ['another blank-Eddie rule', (e) => void (e.teams!.sealed!.blankEddies = 'firstTurn')],
      ['a pool missing', (e) => void delete e.teams!.sealed!.pools['Team 2']],
      ['a pool that is none', (e) => void (e.teams!.sealed!.pools['Team 2'] = { pool: 4, unused: [] })],
    ];
    for (const [f, list] of [['chooms', [...both, ...constructed]], ['chooms-sealed', [...both, ...sealed]]] as const)
      for (const [what, breakIt] of list) {
        const e = stored(good[f]);
        breakIt(e as unknown as Loose);
        expect(readTeams(e), `${f}: ${what}`).toBeNull();
        expect(replayRefusal(e), what).toBe(TEAMS_UNREADABLE);
        expect(resumeOptions(e).teams, what).toBeUndefined();
        expect(matchPlay(e as never, allMatches(good[f])[0]!).refused, what).toBe(TEAMS_UNREADABLE);
        expect(reopenTeam(e as never, 'Team 1').pool, what).toBeNull();
        expect(sidesOf(e as never)(allMatches(good[f])[0]!, 0)).toEqual([allMatches(good[f])[0]!.a, allMatches(good[f])[0]!.b]);
      }
    for (const x of [null, undefined, 4, 'x', [], {}, { playFormat: 'chooms' }, { playFormat: 'chooms', teams: {}, decks: {} }, { playFormat: 'six-pack', teams: good.chooms.teams, decks: good.chooms.decks }]) expect(readTeams(x)).toBeNull();
    expect(entrantCount({})).toBe(0);
  });
  it('a match whose picks cannot be read is not replayed', () => {
    const e = good.chooms;
    const m = allMatches(e)[0]!;
    expect(matchPlay(e, m).games).toHaveLength(3);
    for (const pick of [undefined, null, 4, {}, { first: 2, pairs: m.pick!.pairs }, { first: 0, pairs: [] }, { first: 0, pairs: [[0, 0], [0, 1], [1, 2]] }, { first: 0, pairs: [[0, 0], [1, 1], [2, 3]] }, { first: 0, pairs: [[0], 1, null] }]) {
      expect(matchPlay(e, { ...m, pick } as never).refused).toBe(TEAMS_UNREADABLE);
      expect(teamGames(readTeams(e), { ...m, pick } as never)).toBeNull();
    }
    expect(matchPlay(e, { ...m, a: 'Team 99' }).refused).toBe(TEAMS_UNREADABLE);
    expect(matchPlay(e, { ...m, b: null }).refused).toBe(TEAMS_UNREADABLE);
  });
  it('packs are opened again from the seed, and not when the contents or the pool differ', () => {
    const e = good['chooms-sealed'];
    const b = readTeams(e)!;
    expect(reopenTeam(e, 'Team 2').pool!.packs).toHaveLength(18);
    expect([...teamCards(e, b, 'Team 2')].sort()).toEqual([...poolIds(reopenTeam(e, 'Team 2').pool!)].sort());
    const old = stored(e);
    old.teams!.sealed!.contents = PACK_CONTENTS.version + 1;
    expect(reopenTeam(old, 'Team 2').why).toBe(PACKS_OTHER_CONTENTS);
    const seed = stored(e);
    seed.config!.seed++;
    expect(reopenTeam(seed, 'Team 2').why).toBe(PACKS_DIFFER);
    expect(reopenTeam(e, 'constructor').why).toBe(PACKS_DIFFER);
    expect(reopenTeam(good.chooms, 'Team 1').why).toBe(PACKS_DIFFER);
  });
});

// ---------------------------------------------------------------- check:data and the command line

describe('check:data', async () => {
  const NONE = h2hOf(selectEvents([]));
  const games = (e: RecordedEvent) => [...e.rounds, ...e.bracket].reduce((n, r) => n + r.matches.reduce((k, m) => k + (m.b ? m.games.length : 0), 0), 0);
  const input = (es: RecordedEvent[]): CheckInput => ({
    index: { events: es.map((e) => ({ id: e.id, champion: e.champion, games: games(e), ...(e.playFormat !== undefined ? { playFormat: e.playFormat } : {}) })) },
    events: es.map((e) => ({ file: `event-${e.id}.json`, event: e as unknown as CheckEvent })),
    h2h: NONE,
    ratings: null,
  });
  const good = { chooms: stored(await run('chooms', { teams: 5, top: 4 }, fake, 901)), 'chooms-sealed': stored(await run('chooms-sealed', { teams: 4, top: 2 }, fake, 902)) };
  const fails = (e: RecordedEvent) => checkData(input([e])).failures.join('\n');
  const edited = (f: Kind, change: (e: TourneyEvent) => void) => {
    const e = stored(good[f]);
    change(e);
    return fails(e);
  };
  it('accepts recorded team events, and other versions’ packs and builders', () => {
    const ok = checkData(input(Object.values(good)));
    expect(ok.failures).toEqual([]);
    expect(ok.passed).toContain('team events (2: teams, decks, packs, picks, seeds and results)');
    expect(edited('chooms-sealed', (e) => (e.teams!.sealed!.contents = 77))).toBe('');
    expect(edited('chooms-sealed', (e) => (e.teams!.sealed!.builder = '0-x'))).toBe('');
  });
  it('fails what does not agree', () => {
    expect(edited('chooms', (e) => delete e.teams)).toContain('event-901.json: a chooms event without its teams block');
    expect(edited('chooms', (e) => void e.teams!.teams['Team 1']!.pop())).toContain('its teams block does not read');
    expect(edited('chooms', (e) => (e.config!.bestOf = 3))).toContain('best-of is not 1');
    expect(edited('chooms', (e) => ((e.config as unknown as Record<string, unknown>).teams = 5))).toContain('its config has teams');
    expect(edited('chooms', (e) => (e.config!.rounds = 4))).toContain('3 Swiss rounds recorded, 4 planned');
    expect(edited('chooms', (e) => (e.config!.top = 0))).toContain('its bracket is not the top 0');
    expect(edited('chooms', (e) => (e.custom = true))).toContain('a team event is plain Swiss');
    expect(edited('chooms', (e) => delete (e.manifest as { playFormat?: string }).playFormat)).toContain('its manifest does not name the format chooms');
    expect(edited('chooms', (e) => void e.standings.pop())).toContain('its standings do not list each team once');
    const m = (e: TourneyEvent) => e.rounds[0]!.matches[0]!;
    expect(edited('chooms', (e) => void m(e).games.pop())).toContain('2 games, a match has three');
    expect(edited('chooms', (e) => (m(e).games[1]!.seed += 5))).toContain('game 2 has the seed');
    expect(edited('chooms', (e) => (m(e).games[2]!.first = (1 - m(e).games[2]!.first) as 0 | 1))).toContain('game 3 was not started by the side its seed says');
    expect(edited('chooms', (e) => void m(e).pick!.pairs.reverse())).toContain("its picks are not the captains'");
    expect(edited('chooms', (e) => (m(e).pick!.pairs[0] = [0, 0]))).toMatch(/picks are not/);
    expect(edited('chooms', (e) => (m(e).pick!.first = (1 - m(e).pick!.first) as 0 | 1))).toContain("its picks are not the captains'");
    expect(edited('chooms', (e) => (m(e).winner = m(e).winner === m(e).a ? m(e).b! : m(e).a))).toContain('its winner is not who won more games');
    // one more than its games won: wrong whatever the games were (a set score could equal them)
    expect(edited('chooms', (e) => (m(e).score = [m(e).score[0] + 1, m(e).score[1]]))).toContain('its score is not');
    expect(edited('chooms', (e) => (m(e).a = 'Nobody'))).toContain('a side is not a team of the event');
    expect(edited('chooms', (e) => void Object.values(e.decks)[0]!.main.splice(0, 8))).toContain('Main deck must be 40');
    // other estimates would have given other picks
    expect(edited('chooms', (e) => void (e.teams!.estimates as { pairs: number[] }).pairs.fill(500))).toContain("its picks are not the captains'");
    expect(edited('chooms-sealed', (e) => (e.teams!.sealed!.pools['Team 1']!.pool = '0'.repeat(16)))).toContain('Team 1: its packs do not open to the stored pool');
    expect(edited('chooms-sealed', (e) => void e.teams!.sealed!.pools['Team 1']!.unused.pop())).toContain('are not the cards it opened');
    expect(edited('chooms-sealed', (e) => (e.decks['Team 1 · A']!.main[0] = 'yorinobu_arasaka_steel_dragon'))).toMatch(/Team 1/);
    expect(edited('chooms-sealed', (e) => void e.decks['Team 2 · B']!.main.reverse())).toContain("Team 2's decks are not what this deck builder");
    expect(edited('chooms-sealed', (e) => void ((e.teams!.estimates as { players: number[][] }).players[0]![0]! += 1))).toContain('the stored estimates are not the deck builder');
    expect(edited('chooms-sealed', (e) => (e.decks['Team 1 · A']!.sideboard = ['gorilla_arms']))).toContain('has a sideboard');
    // two lists alike in a constructed event
    expect(
      edited('chooms', (e) => {
        const [x, y] = playersOf(e.teams!);
        e.decks[y!] = { ...e.decks[y!]!, legends: e.decks[x!]!.legends, main: e.decks[x!]!.main };
      }),
    ).toContain('a list is played twice');
    expect(teamEventProblems({ id: 'run-1', teams: {} })).toEqual(['it carries a teams block, but it is not a Chooms event (playFormat)']);
    const { playFormat: _f, ...open } = stored(good.chooms);
    expect(fails(open as unknown as RecordedEvent)).toContain('it carries a teams block, but it is not a Chooms event');
    expect(listFingerprint(good.chooms.decks[playersOf(good.chooms.teams!)[0]!]!)).toMatch(/^[0-9a-f]{16}$/);
  });
});

describe('the command line’s flags', () => {
  it('--chooms takes its own options and refuses the rest', () => {
    const f = (kind: 'constructed' | 'sealed', o: object = {}, argv: string[] = []) => choomsFromFlags({ kind, rounds: 'auto', argv, ...o });
    expect(f('constructed')).toEqual(teamDefaults('chooms'));
    expect(f('sealed', { teams: 16, rounds: '4', top: 8 })).toEqual({ format: 'chooms-sealed', teams: 16, rounds: 4, top: 8 });
    expect(() => f('sealed', { teams: 40 })).toThrow(ArgError);
    for (const flag of ['sealed', 'players', 'bo', 'format', 'preset', 'day2-points', 'day2-rounds', 'pair', 'cut-seeds', 'bracket-bo', 'bracket', 'matches', 'times', 'mirror', 'groups', 'advance', 'game1', 'next', 'allow-same-lists'])
      for (const kind of ['constructed', 'sealed'] as const) expect(() => f(kind, {}, [`--${flag}`, 'x']), `${kind} --${flag}`).toThrow(`takes no --${flag}`);
    for (const flag of ['field', 'entrants', 'team-by']) {
      expect(() => f('sealed', {}, [`--${flag}=x`])).toThrow(`--chooms sealed takes no --${flag}`);
      expect(() => f('constructed', {}, [`--${flag}=x`])).not.toThrow();
    }
  });
  it('the teams of a constructed event: the field’s best, an ordered list, as many as the decks allow', () => {
    const base = { setup: teamDefaults('chooms'), teamsGiven: false, field: () => POOL, by: 'even' as const, strength };
    const t = choomsTeams(base);
    expect([t.setup.teams, t.teams(1).flat().length, t.out.length]).toEqual([8, 24, POOL.length - 24 - t.sameList.length]);
    const meta = POOL.filter((d) => d.kind === 'meta');
    const few = choomsTeams({ ...base, field: () => meta });
    expect(few.setup.teams).toBe(Math.floor(meta.length / 3));
    expect(few.out).toHaveLength(meta.length % 3);
    const listed = choomsTeams({ ...base, entrants: POOL.slice(0, 8) });
    expect(listed.teams(1).map((x) => x.map((d) => d.file))).toEqual([POOL.slice(0, 3), POOL.slice(3, 6)].map((x) => x.map((d) => d.file)));
    expect(listed.out.map((d) => d.file)).toEqual(POOL.slice(6, 8).map((d) => d.file));
    expect(() => choomsTeams({ ...base, entrants: POOL.slice(0, 5) })).toThrow('2 teams need 6 decks');
    // one team more than the library's distinct lists make (a fixed 30 stopped throwing when the library reached 90 lists)
    const tooMany = Math.floor(distinctLists(POOL).kept.length / 3) + 1;
    expect(() => choomsTeams({ ...base, teamsGiven: true, setup: { ...base.setup, teams: tooMany } })).toThrow(`${tooMany} teams need ${tooMany * 3} decks`);
    expect(() => choomsTeams({ ...base, entrants: [...POOL.slice(0, 5), POOL[0]!] })).toThrow('A list can be played once');
    const random = choomsTeams({ ...base, by: 'random' });
    expect(random.teams(1).flat().map((d) => d.file)).not.toEqual(random.teams(2).flat().map((d) => d.file));
  });
});
