// The regional two-day format (ROADMAP3 CHI-1; src/lib/twoDay.ts, EventSetup.day2): what a setup may say, the event as
// runTournament plays it (who plays day 2, pairings, byes, seeds, edge cases, resuming, people), what it records, the
// derived facts (src/lib/eventFacts.ts), the data check, the setup link, re-run and the command line's flags.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { Game } from '../src/engine/engine';
import type { DeckList } from '../src/engine/types';
import { BUILTIN } from '../src/lib/browserLibrary';
import { byDeck } from '../src/lib/eventByDeck';
import { DEFAULT_DRAFT, draftSetup, handSetNames, planText, type EventDraft } from '../src/lib/eventDraft';
import { placesCount } from '../src/lib/eventPlaces';
import { eventColors, roundMovement, roundSummary, standingsAfter, twoDayFacts, twoDayProblems, type RecordedEvent } from '../src/lib/eventFacts';
import { judgeMatches, upsetYardstick } from '../src/lib/eventUpsets';
import type { LibraryDeck } from '../src/lib/library';
import { PlayedGames } from '../src/lib/playedEvent';
import { eventRatedGames } from '../src/lib/ratingGames';
import { ledgerRunOf } from '../src/lib/runLedgerEntry';
import {
  bracketPlan,
  estimateGames,
  eventShape,
  fieldMode,
  fieldNote,
  formatLabel,
  isPlainSetup,
  isStandardSetup,
  makeBot,
  matchSeedBase,
  resumePlay,
  runTournament,
  setupProblems,
  SIM_VERSION,
  swissRound1,
  type EventSetup,
  type GameJob,
  type GameRec,
  type TourneyEvent,
} from '../src/lib/tournament';
import { dayTwoOf, evenShare, expectedQualifiers, maxQualifiers, REGIONAL_PRESETS, scaledTwoDay, tableFor, TWO_DAY_NOT_MODELLED, twoDayNote } from '../src/lib/twoDay';
import { eventRerun, type RecordedEvent as RerunEventFile } from '../src/ui/eventRerun';
import { draftLinkQuery, parseRunParams, parseRuns, runParamsQuery } from '../src/ui/runParams';
import { checkData } from '../scripts/check-data';
import { poolEvents, type PoolEvent } from '../scripts/event-pool';
import { ArgError } from '../scripts/lib-node';
import { buildEvent, presetFormat, type SetupFlags } from '../scripts/tournament-setup';

const deck = (name: string, k = 0): DeckList => ({ name, legends: [`L${k}`], main: [`c${k}`, 'x'], sideboard: [] });
const field = (n: number) => Array.from({ length: n }, (_, i) => deck(`D${i}`, i));
const ent = (n: number) => field(n).map((d) => ({ name: d.name }));
const num = (s: string) => +s.replace(/\D/g, '');
/** fake game: decided by a hash of the seed, lower deck numbers favoured a little; no ties */
const play = async (j: GameJob): Promise<GameRec> => {
  const h = Math.imul(j.seed ^ 0x9e3779b9, 2654435761) >>> 0;
  return { seed: j.seed, first: j.first, winner: (h >>> 10) % 100 < 50 + (num(j.b.name) - num(j.a.name)) ? 0 : 1, turns: 5 + (h % 9), reason: 'test' };
};
const slow = (j: GameJob) => new Promise<GameRec>((res) => setTimeout(() => void play(j).then(res), (j.seed * 13) % 5));
/** the lower deck number always wins */
const chalk = async (j: GameJob): Promise<GameRec> => ({ seed: j.seed, first: j.first, winner: num(j.a.name) < num(j.b.name) ? 0 : 1, turns: 6, reason: 'test' });
const two = (n: number, rounds: number, minPoints: number, day2: number, top: number, o: Partial<EventSetup> = {}): EventSetup => ({ format: 'swiss', entrants: ent(n), bestOf: 1, rounds, top, day2: { minPoints, rounds: day2 }, ...o });
const run = (setup: EventSetup, seed = 7, p: (j: GameJob) => Promise<GameRec> = play, o: Parameters<typeof runTournament>[3] = {}) =>
  runTournament(field(setup.entrants.length), { name: 't', rounds: setup.rounds!, top: setup.top!, bestOf: setup.bestOf, bot: 'medium', seed }, p, { id: seed, setup, ...o });
const strip = (ev: TourneyEvent) => ({
  rounds: ev.rounds.map((r) => r.matches.map((m) => [m.a, m.b, m.winner, m.score, m.games.map((g) => [g.seed, g.first, g.winner])])),
  bracket: ev.bracket.map((r) => [r.name, r.matches.map((m) => [m.a, m.b, m.winner, m.bestOf, m.games.map((g) => [g.seed, g.first, g.winner])])]),
  seeds: ev.seeds,
  standings: ev.standings,
  champion: ev.champion,
  setup: ev.setup,
  custom: ev.custom,
  format: ev.format,
  phase: ev.phase,
});
const players = (r: { matches: { a: string; b: string | null }[] } | undefined) => (r?.matches ?? []).flatMap((m) => (m.b === null ? [m.a] : [m.a, m.b]));
const facts = (ev: TourneyEvent) => twoDayFacts(ev as RecordedEvent)!;
const problems = (ev: TourneyEvent) => twoDayProblems(ev as RecordedEvent);

describe('the format’s numbers', () => {
  it('the binomial tail: 18 points in 8 even rounds is 37 in 256', () => {
    expect(evenShare(8, 18)).toBe(37 / 256);
    expect(evenShare(8, 24)).toBe(1 / 256);
    expect(evenShare(3, 1)).toBe(7 / 8);
    expect(expectedQualifiers(2048, 8, 18)).toBe(296);
    // no more than the wins handed out allow: 8 players, 3 rounds, 12 wins in all, 2 each
    expect(maxQualifiers(8, 3, 6)).toBe(6);
    expect(maxQualifiers(8, 3, 1)).toBe(8);
  });
  it('the published presets, and the scaled one for small fields: the rules table’s rounds, Chicago’s split and line', () => {
    expect(REGIONAL_PRESETS.map((p) => [p.key, p.players, p.rounds, p.day2, p.top, p.bestOf])).toEqual([
      ['chicago', 2048, 8, { minPoints: 18, rounds: 3 }, 16, 3],
      ['warsaw', 1536, 8, { minPoints: 18, rounds: 2 }, 16, 3],
    ]);
    expect([8, 9, 16, 17, 64, 128, 129, 256, 257, 512, 1024, 2048].map((n) => [tableFor(n).rounds, tableFor(n).top])).toEqual([
      [3, 0],
      [4, 4],
      [4, 4],
      [5, 8],
      [6, 8],
      [7, 8],
      [8, 8],
      [8, 8],
      [9, 16],
      [9, 16],
      [10, 16],
      [11, 16],
    ]);
    // at Chicago's size it gives Chicago's numbers
    const c = REGIONAL_PRESETS[0]!;
    expect(scaledTwoDay(c.players)).toEqual({ rounds: c.rounds, day2: c.day2, top: c.top, bestOf: c.bestOf });
    expect(scaledTwoDay(71)).toEqual({ rounds: 6, day2: { minPoints: 15, rounds: 1 }, top: 8, bestOf: 3 });
    expect(scaledTwoDay(200)).toEqual({ rounds: 6, day2: { minPoints: 15, rounds: 2 }, top: 8, bestOf: 3 });
    for (let n = 2; n <= 300; n++) {
      const f = scaledTwoDay(n);
      expect(f.rounds + f.day2.rounds).toBe(tableFor(n).rounds);
      expect(setupProblems(two(n, f.rounds, f.day2.minPoints, f.day2.rounds, f.top))).toEqual([]);
    }
  });
  it('day 2 of a setup is read defensively', () => {
    expect(dayTwoOf(two(8, 3, 6, 2, 4))).toEqual({ minPoints: 6, rounds: 2, day1: 3 });
    const bad: unknown[] = [
      undefined,
      null,
      5,
      {},
      { format: 'swiss', rounds: 3 },
      { format: 'swiss', rounds: 3, day2: 5 },
      { format: 'swiss', rounds: 3, day2: { minPoints: '6', rounds: 2 } },
      { format: 'swiss', rounds: 3, day2: { minPoints: 10, rounds: 2 } },
      { format: 'round-robin', rounds: 3, day2: { minPoints: 6, rounds: 2 } },
      { rounds: 0, day2: { minPoints: 1, rounds: 1 } },
    ];
    for (const x of bad) expect(dayTwoOf(x)).toBeNull();
    expect(twoDayNote(two(8, 3, 6, 2, 4))).toContain('Players with 6 or more match points (3 a win) play 2 more on day 2');
    expect(twoDayNote({ format: 'swiss', rounds: 3 })).toBe('');
  });
});

describe('what a two-day setup may say', () => {
  it('a good one runs; a bad line, missing rounds or another format is refused with a reason', () => {
    expect(setupProblems(two(16, 4, 9, 2, 8))).toEqual([]);
    expect(setupProblems(two(16, 4, 13, 2, 8))).toEqual(["13 points can't be reached in 4 day-1 rounds (3 a win, 12 at most)"]);
    expect(setupProblems(two(16, 4, 0, 2, 8))).toEqual(['the points to reach day 2 must be a whole number, 1 or more']);
    expect(setupProblems(two(16, 4, 9, 0, 8))).toEqual(['day 2 needs at least 1 Swiss round']);
    expect(setupProblems(two(16, 4, 9, 2.5, 8))).toEqual(['day 2 needs at least 1 Swiss round']);
    expect(setupProblems(two(16, 20, 9, 11, 8))).toEqual(['the two days together can have at most 30 Swiss rounds']);
    expect(setupProblems({ format: 'swiss', entrants: ent(8), bestOf: 1, day2: { minPoints: 6, rounds: 1 } })).toEqual(['a two-day event needs its number of day-1 rounds']);
    expect(setupProblems({ ...two(8, 3, 6, 1, 4), day2: 'x' as never })).toEqual(['day 2 must give a points line and a number of rounds']);
    expect(setupProblems({ format: 'round-robin', entrants: ent(8), bestOf: 1, day2: { minPoints: 6, rounds: 1 } })).toEqual(['only a Swiss event can have a day 2']);
  });
  it('day-1 pairings by hand are fine; day-2 rounds and the cut are never set by hand', () => {
    expect(setupProblems(two(8, 3, 6, 2, 4, { pairings: { 1: [{ a: 'D0', b: 'D1' }], 3: [{ a: 'D2', b: 'D3' }] } }))).toEqual([]);
    expect(setupProblems(two(8, 3, 6, 2, 4, { pairings: { 4: [{ a: 'D0', b: 'D1' }] } }))).toEqual(['round 4: day-2 rounds are paired by record, not by hand']);
    expect(setupProblems(two(8, 3, 6, 2, 4, { cutSeeds: ['D0', 'D1'] }))).toEqual(['a two-day event’s top cut is seeded by the standings, not by hand']);
  });
  it('it is not a standard or plain event; its labels, field mode and shape say what it is', () => {
    const s = two(16, 4, 9, 2, 8, { bestOf: 3 });
    expect(isStandardSetup(s)).toBe(false);
    expect(isPlainSetup(s)).toBe(false);
    expect(isStandardSetup({ ...s, day2: null as never })).toBe(false);
    expect(fieldMode(s)).toBe('swiss+two-day');
    expect(formatLabel(s, 16)).toBe('Two days: Swiss 4 + 2 rounds, 9 points for day 2 (Bo3) + top 8');
    expect(fieldNote(s)).toBe('16 entrants on day 1; with even decks about 5 would reach 9 points (3 of 4 matches, 31.3%) and play day 2 · top 8, or the largest bracket that fits those who made day 2.');
    // at most 10 of 16 can win 3 of 4 (32 wins in all)
    expect(bracketPlan(s, 16)).toEqual({ decks: 8, slots: 8 });
    expect(eventShape(s, 16)).toEqual({ rounds: 6, roundMatches: [{ bo: 3, count: 32 }, { bo: 3, count: 4 }], bracket: [2, 1] });
    const g = estimateGames(s, 16);
    expect(g.min).toBe(32 * 2); // nobody reaches day 2
    expect(g.max).toBe(32 * 3 + 2 * 5 * 3 + 7 * 3);
    expect(g.estimate).toBe(Math.round((32 + 4 + 3) * 2.5));
  });
  it('a setup without day 2 reads exactly as before (the same label, note and estimate)', () => {
    const s: EventSetup = { format: 'swiss', entrants: ent(11), bestOf: 3, rounds: 4, top: 8 };
    expect(isPlainSetup(s)).toBe(true);
    expect(formatLabel(s, 11)).toBe('Swiss 4 rounds (Bo3) + top 8');
    expect(fieldNote(s)).toBe('11 entrants: one bye each round (a win), never twice to the same deck · top 8.');
    expect(estimateGames(s, 11)).toEqual({ estimate: 68, min: 54, max: 81, matches: 27 });
    expect(eventShape(s, 11)).toEqual({ rounds: 4, roundMatches: [{ bo: 3, count: 20 }], bracket: [4, 2, 1] });
  });
});

describe('a two-day event as it is played', () => {
  it.each([
    [16, 4, 6, 2, 4, 1],
    [17, 4, 9, 2, 4, 2],
    [23, 5, 9, 3, 8, 3],
    [32, 5, 9, 2, 8, 4],
    [9, 3, 3, 3, 4, 5],
  ])('%i players, %i rounds, %i points, %i more, top %i (seed %i): only qualifiers play on, points carry, no avoidable rematch, byes once', async (n, rounds, line, more, top, seed) => {
    const s = two(n, rounds, line, more, top);
    const ev = await run(s, seed);
    const after = standingsAfter(ev as RecordedEvent, rounds).rows;
    const qualified = after.filter((r) => r.mp >= line).map((r) => r.deck);
    expect(qualified.length).toBeGreaterThan(1);
    expect(ev.rounds.map((r) => r.round)).toEqual(Array.from({ length: rounds + more }, (_, i) => i + 1));
    for (const r of ev.rounds.slice(0, rounds)) expect(players(r).sort()).toEqual(ent(n).map((e) => e.name).sort());
    for (const r of ev.rounds.slice(rounds)) {
      expect(players(r).sort()).toEqual([...qualified].sort());
      expect(r.matches.filter((m) => m.b === null)).toHaveLength(qualified.length % 2);
    }
    // points carried over: everyone who went on has played every round, everyone who stopped keeps their day-1 record
    for (const r of ev.standings) {
      const d1 = after.find((x) => x.deck === r.deck)!;
      if (qualified.includes(r.deck)) expect(r.mw + r.ml).toBe(rounds + more);
      else expect([r.mp, r.mw, r.ml, r.opps]).toEqual([d1.mp, d1.mw, d1.ml, d1.opps]);
      expect(r.mp).toBe(3 * r.mw);
    }
    // the same pairing rule: a rematch (of either day) only when no rematch-free pairing of the round exists
    const met = new Map(ent(n).map((e) => [e.name, new Set<string>()]));
    const byes = new Set<string>();
    for (const [ri, r] of ev.rounds.entries()) {
      const there = players(r);
      const bye = r.matches.find((m) => !m.b)?.a ?? null;
      if (r.matches.some((m) => m.b && met.get(m.a)!.has(m.b))) {
        expect(ri).toBeGreaterThanOrEqual(rounds); // day 1 here never needs one
        const free = (rest: string[]): boolean => {
          if (!rest.length) return true;
          const [d, ...tail] = rest as [string, ...string[]];
          return tail.some((o) => !met.get(d)!.has(o) && free(tail.filter((x) => x !== o)));
        };
        for (const b of bye === null ? [null] : there.filter((d) => !byes.has(d))) expect(free(there.filter((d) => d !== b)), `round ${ri + 1} had a pairing without a rematch`).toBe(false);
      }
      if (bye !== null) {
        // never a second bye (day 1's count) while a player of the round has none
        if (byes.has(bye)) expect(there.every((d) => byes.has(d))).toBe(true);
        byes.add(bye);
      }
      for (const m of r.matches)
        if (m.b) {
          met.get(m.a)!.add(m.b);
          met.get(m.b)!.add(m.a);
        }
    }
    // the cut: the top of the standings, all of them from day 2
    expect(ev.seeds).toEqual(ev.standings.slice(0, ev.seeds!.length).map((r) => r.deck));
    for (const d of ev.seeds!) expect(qualified).toContain(d);
    // what it records
    expect(ev.custom).toBe(true);
    expect(ev.setup).toEqual(s);
    expect(ev.manifest?.field.mode).toBe('swiss+two-day');
    expect(ev.config).toMatchObject({ rounds: rounds + more });
    expect(ev.manifest!.sample.plannedGames).toBeGreaterThanOrEqual(ev.manifest!.sample.completedGames);
    expect(problems(ev)).toEqual([]);
  });
  it('every match of both days and the cut is seeded by its key; round 1 is paired as the preview says', async () => {
    const s = two(16, 4, 6, 2, 4, { bestOf: 3 });
    const ev = await run(s, 11);
    for (const r of ev.rounds) for (const m of r.matches) if (m.b) m.games.forEach((g, i) => expect(g.seed).toBe(matchSeedBase(11, `swiss:${r.round}:${m.a}|${m.b}`) + i));
    ev.bracket.forEach((r, i) => r.matches.forEach((m) => expect(m.games[0]!.seed).toBe(matchSeedBase(11, `top:${i}:${m.a}|${m.b}`))));
    expect(ev.rounds[0]!.matches.map((m) => [m.a, m.b])).toEqual(swissRound1(s.entrants.map((e) => e.name), 11).map((m) => [m.a, m.b]));
  });
  it('same seed + same setup = same event whatever order games finish in; another seed differs', async () => {
    const s = two(17, 4, 6, 2, 4, { bestOf: 3 });
    const a = await run(s, 31);
    expect(strip(await run(s, 31, slow))).toEqual(strip(a));
    expect(strip(await run(s, 32))).not.toEqual(strip(a));
  });
  it('a plain event beside it is still plain: no setup, not custom, the table seeds', async () => {
    const plain = await run({ format: 'swiss', entrants: ent(16), bestOf: 1, rounds: 4, top: 4 }, 5);
    const ev = await run(two(16, 4, 6, 2, 4), 5);
    expect(ev.rounds[0]!.matches.map((m) => [m.a, m.b])).toEqual(plain.rounds[0]!.matches.map((m) => [m.a, m.b]));
    expect(plain.setup).toBeUndefined();
    expect(plain.custom).toBeUndefined();
    expect(plain.rounds[0]!.matches[0]!.games[0]!.seed).toBe(5 * 1_000_000 + 10_000);
  });
});

describe('the edges', () => {
  it('nobody reaches the line: no day 2, no cut; the leader of the standings is the champion', async () => {
    // a cycle among four: nobody wins all three
    const beats: Record<number, number[]> = { 0: [1, 2], 1: [2, 3], 2: [3], 3: [0] };
    const cycle = async (j: GameJob): Promise<GameRec> => ({ seed: j.seed, first: j.first, winner: beats[num(j.a.name)]!.includes(num(j.b.name)) ? 0 : 1, turns: 6, reason: 'test' });
    const ev = await run(two(4, 3, 9, 2, 4), 3, cycle);
    expect(Math.max(...ev.standings.map((r) => r.mp))).toBe(6);
    expect(ev.rounds).toHaveLength(3);
    expect(ev.bracket).toEqual([]);
    expect(ev.seeds).toBeUndefined();
    expect(ev.phase).toBe('done');
    expect(ev.champion).toBe(ev.standings[0]!.deck);
    expect(facts(ev)).toMatchObject({ qualified: [], day2Played: 0, cutLine: null, entrants: 4 });
    expect(facts(ev).nearest.map((r) => r.mp)).toEqual([6, 6]);
    expect(problems(ev)).toEqual([]);
  });
  it('one player reaches it: they win outright, with no day 2', async () => {
    const ev = await run(two(8, 3, 9, 2, 4), 3, chalk);
    expect(ev.rounds).toHaveLength(3);
    expect(ev.bracket).toEqual([]);
    expect(ev.champion).toBe('D0');
    expect(facts(ev).qualified!.map((r) => r.deck)).toEqual(['D0']);
    expect(problems(ev)).toEqual([]);
  });
  it('two players: they meet every day-2 round (rematches cannot be avoided), then in the final', async () => {
    const ev = await run(two(8, 2, 6, 3, 8), 3, chalk);
    expect(ev.rounds).toHaveLength(5);
    const pair = players(ev.rounds[2]).sort();
    expect(pair).toHaveLength(2);
    for (const r of ev.rounds.slice(2)) expect(players(r).sort()).toEqual(pair);
    expect(ev.seeds).toHaveLength(2);
    expect(ev.bracket.map((r) => r.name)).toEqual(['Final']);
    expect(ev.champion).toBe('D0');
    // the three meetings play different games: their keys hold the round
    expect(new Set(ev.rounds.slice(2).map((r) => r.matches[0]!.games[0]!.seed)).size).toBe(3);
  });
  it('three players: a bye each round, to each of them once', async () => {
    // 12, then 6 winners, then 3 with two wins
    const ev = await run(two(12, 2, 6, 3, 8), 4);
    expect(players(ev.rounds[2])).toHaveLength(3);
    expect(new Set(ev.rounds.slice(2).map((r) => r.matches.find((m) => !m.b)!.a)).size).toBe(3);
    expect(ev.seeds).toHaveLength(2);
  });
  it('fewer qualifiers than the cut: the largest bracket that fits, its last rounds keeping the planned best-of', async () => {
    const ev = await run(two(16, 4, 9, 2, 8, { bracketBestOf: [1, 3, 5] }), 3);
    const q = facts(ev).qualified!;
    expect(q.length).toBeGreaterThanOrEqual(4);
    expect(q.length).toBeLessThan(8);
    expect(ev.seeds).toHaveLength(4);
    expect(ev.bracket.map((r) => r.name)).toEqual(['Semifinals', 'Final']);
    expect(ev.bracket.map((r) => r.matches[0]!.bestOf)).toEqual([3, 5]);
  });
  it('no top cut: the leader after day 2 is the champion', async () => {
    const ev = await run(two(16, 4, 6, 2, 0), 5);
    expect(ev.rounds).toHaveLength(6);
    expect(ev.bracket).toEqual([]);
    expect(ev.champion).toBe(ev.standings[0]!.deck);
  });
  it('a line of 1 point sends on everyone with a win', async () => {
    const ev = await run(two(8, 2, 1, 2, 4), 9);
    const q = facts(ev).qualified!;
    expect(q.map((r) => r.deck).sort()).toEqual(standingsAfter(ev as RecordedEvent, 2).rows.filter((r) => r.mw > 0).map((r) => r.deck).sort());
    expect(players(ev.rounds[2])).toHaveLength(q.length);
  });
});

describe('pausing and resuming', () => {
  it('round by round: the steps are numbered on, day-2 rounds and the cut are marked, the same event comes out', async () => {
    const s = two(16, 4, 6, 2, 4);
    const steps: [string, number, number, boolean][] = [];
    const ev = await run(s, 8, slow, {
      beforeRound: (x) => {
        steps.push([x.stage, x.round, x.of, !!x.day2]);
        return undefined;
      },
    });
    expect(steps.slice(0, 7)).toEqual([
      ['swiss', 1, 6, false],
      ['swiss', 2, 6, false],
      ['swiss', 3, 6, false],
      ['swiss', 4, 6, false],
      ['swiss', 5, 6, true],
      ['swiss', 6, 6, true],
      ['cut', 0, 2, true],
    ]);
    expect(strip(ev)).toEqual(strip(await run(s, 8)));
  });
  it('day-1 pairings handed in at a pause are used; on day 2 they are refused, and so is another cut order', async () => {
    const s = two(8, 3, 3, 2, 4);
    const ok = await run(s, 8, play, { beforeRound: (x) => (x.stage === 'swiss' && x.round === 1 ? { pairs: [{ a: 'D0', b: 'D7' }] } : undefined) });
    expect(ok.rounds[0]!.matches[0]).toMatchObject({ a: 'D0', b: 'D7', set: true });
    expect(ok.setup?.pairings).toEqual({ 1: [{ a: 'D0', b: 'D7' }] });
    await expect(run(s, 8, play, { beforeRound: (x) => (x.stage === 'swiss' && x.day2 ? { pairs: [{ a: 'D0', b: 'D1' }] } : undefined) })).rejects.toThrow(/day-2 rounds are paired by record/);
    await expect(run(s, 8, play, { beforeRound: (x) => (x.stage === 'cut' ? { seeds: [...x.seeds!].reverse() } : undefined) })).rejects.toThrow(/seeded by the standings/);
    // the order the standings give is fine (what the runner sends back)
    expect(strip(await run(s, 8, play, { beforeRound: (x) => (x.stage === 'cut' ? { seeds: x.seeds } : undefined) }))).toEqual(strip(await run(s, 8)));
  });
  it.each([0.2, 0.5, 0.8, 0.95])('stopped after %f of the games and resumed with them, it rebuilds the same event', async (share) => {
    const s = two(16, 4, 6, 3, 4, { bestOf: 3 });
    const whole = await run(s, 5);
    const total = whole.progress!.games;
    let played = 0;
    let stop = false;
    const counting = (j: GameJob) => {
      if (++played >= total * share) stop = true;
      return play(j);
    };
    const part = await run(s, 5, counting, { shouldStop: () => stop });
    expect(part.phase).toBe('stopped');
    const saved = parseRuns(JSON.stringify([part]))[0]!;
    let fresh = 0;
    const again = resumePlay((j) => (fresh++, play(j)), saved);
    const out = await run(saved.setup!, 5, again);
    expect(strip(out)).toEqual(strip(whole));
    expect(again.reused() + fresh).toBe(total);
    expect(fresh).toBeLessThan(total);
  });
  it('stopped in day 1’s last round, nothing is said about day 2 (that round’s results may be unfinished)', async () => {
    const s = two(16, 4, 6, 3, 4, { bestOf: 3 });
    let stop = false;
    const part = await run(s, 5, play, { shouldStop: () => stop, onUpdate: (e) => (stop = e.rounds.length === 4) });
    expect(part.rounds).toHaveLength(4);
    expect(facts(part).qualified).toBeNull();
    expect(facts({ ...part, rounds: part.rounds.slice(0, 2) }).qualified).toBeNull();
  });
  it('a malformed day 2 in a stored run or event file never runs and shows as nothing', async () => {
    const good = await run(two(8, 3, 3, 2, 4), 8);
    for (const day2 of [5, {}, { minPoints: 99, rounds: 2 }, { minPoints: 'x', rounds: 2 }]) {
      const bad = JSON.parse(JSON.stringify({ ...good, setup: { ...good.setup, day2 } })) as TourneyEvent;
      expect(parseRuns(JSON.stringify([bad]))).toHaveLength(1);
      expect(twoDayFacts(bad as RecordedEvent)).toBeNull();
      await expect(run(bad.setup!, 8)).rejects.toThrow(/this event can't run/);
    }
  });
});

describe('what reads a two-day event', () => {
  const s = two(16, 4, 9, 2, 4, { bestOf: 3 });
  it('the rebuilt standings equal the stored ones; the facts come from the matches', async () => {
    const ev = await run(s, 12);
    const last = standingsAfter(ev as RecordedEvent);
    const key = (r: { deck: string; mp: number; mw: number; ml: number; gw: number; gl: number; opps: string[]; omw: number; gwp: number }) => [r.deck, r.mp, r.mw, r.ml, r.gw, r.gl, r.opps, r.omw, r.gwp];
    expect(last.rows.map(key)).toEqual(ev.standings.map(key));
    const f = facts(ev);
    expect(f).toMatchObject({ entrants: 16, minPoints: 9, day1Rounds: 4, day2Rounds: 2, day2Played: 2, event: 12, simVersion: SIM_VERSION });
    expect(f.qualified!.map((r) => r.deck).sort()).toEqual(players(ev.rounds[4]).sort());
    expect(f.qualified!.every((r) => r.mp >= 9)).toBe(true);
    expect(f.nearest.every((r) => r.mp === f.nearest[0]!.mp && r.mp < 9)).toBe(true);
    expect(f.cutLine!.made.map((r) => r.deck)).toEqual(ev.seeds);
    expect(f.cutLine!.seedsAgree).toBe(true);
    expect(twoDayFacts({ ...(ev as RecordedEvent), setup: undefined })).toBeNull();
  });
  it('players who stopped after day 1 have no bye and no match counted after it', async () => {
    const ev = (await run(s, 12)) as TourneyEvent & RecordedEvent;
    const out = ev.standings.filter((r) => !players(ev.rounds[5]).includes(r.deck));
    expect(out.length).toBeGreaterThan(4);
    for (const r of out) expect(r.opps).toHaveLength(4);
    const r5 = roundSummary(ev, 5);
    expect(r5.played + r5.byes).toBe(ev.rounds[4]!.matches.length);
    expect(r5.of).toBe(6);
    // movement around a cut is a standard event's; a two-day event is custom, with the reason
    expect(roundMovement(ev, 5).notApplicable).toMatch(/^a custom event/);
    // colours, upsets and "By deck" read the matches that were played, nothing else
    const played = [...ev.rounds, ...ev.bracket].flatMap((r) => r.matches).filter((m) => m.b);
    const lists = BUILTIN.slice(0, 16).map((d) => d.deck.legends);
    const colors = eventColors({ ...ev, decks: Object.fromEntries(Object.keys(ev.decks).map((k, i) => [k, { legends: lists[i]! }])) });
    expect(colors.byCombo.reduce((a, c) => a + c.won + c.lost + 2 * c.mirrors, 0)).toBe(2 * played.length);
    expect(judgeMatches(ev, upsetYardstick([], ev))).toHaveLength(played.length);
    const entrants = ev.setup!.entrants.map((e) => e.name);
    const [row] = byDeck({ ...ev, entrants }, (x) => (x === 'D1' ? 'D0' : x));
    const of = (d: string) => played.filter((m) => m.a === d || m.b === d).length;
    expect(row!.matches.won + row!.matches.lost + 2 * row!.mirror.matches).toBe(of('D0') + of('D1'));
    expect(row!.byes).toBe(ev.rounds.flatMap((r) => r.matches).filter((m) => !m.b && (m.a === 'D0' || m.a === 'D1')).length);
  });
  it('its games count for ratings and your tournaments, and its places for titles, finishes and Swiss records (2026-12-04)', async () => {
    const ev = await run(s, 12);
    const games = [...ev.rounds, ...ev.bracket].flatMap((r) => r.matches).flatMap((m) => m.games);
    expect(eventRatedGames(ev)).toHaveLength(games.length);
    expect(ledgerRunOf(ev)!.games).toHaveLength(games.length);
    const pooled = poolEvents([ev as unknown as PoolEvent]);
    expect(pooled.games).toHaveLength(games.length);
    // custom, but only because it runs over two days: the rules made its pairings and seeds (src/lib/eventPlaces.ts)
    expect([ev.custom, placesCount(ev)]).toEqual([true, true]);
    expect(pooled.customEvents).toBe(0);
    const standard = poolEvents([(await run({ format: 'swiss', entrants: ent(16), bestOf: 3, rounds: 4, top: 4 }, 12)) as unknown as PoolEvent]);
    expect(standard.customEvents).toBe(0);
    const titles = (r: typeof pooled.results) => Object.values(r).reduce((a, x) => a + (x as { titles: number }).titles, 0);
    expect(titles(standard.results)).toBe(1);
    expect(titles(pooled.results)).toBe(1);
    expect(pooled.results[ev.champion!]!.titles).toBe(1);
    // every entrant's Swiss record over both days, as the standings have it
    for (const s of ev.standings) expect(pooled.results[s.deck]).toMatchObject({ events: 1, mw: s.mw, ml: s.ml });
  });
  it('the data check accepts a recorded one and names what does not fit its own results', async () => {
    const ev = await run(s, 12);
    expect(problems(ev)).toEqual([]);
    const gone = facts(ev).nearest[0]!.deck;
    const went = ev.rounds[4]!.matches[0]!.a;
    const swapped = JSON.parse(JSON.stringify(ev)) as TourneyEvent;
    swapped.rounds[4]!.matches[0]!.a = gone;
    expect(problems(swapped).join(' ')).toContain(`round 5: ${gone} played without the 9 points for day 2`);
    expect(problems(swapped).join(' ')).toContain(`round 5: ${went} made day 2 but has no match or bye`);
    expect(problems({ ...ev, rounds: ev.rounds.slice(0, 5) })).toEqual(['day 2 has 1 rounds, its setup and day-1 results give 2']);
    expect(problems({ ...ev, seeds: [gone, ...ev.seeds!.slice(1)] })).toEqual([`top-cut seed ${gone} did not make day 2`]);
    expect(problems({ ...ev, rounds: ev.rounds.slice(0, 3) })[0]).toMatch(/day 1 has 3 of its 4 rounds/);
    // through scripts/check-data.ts itself
    const about = (event: unknown) =>
      checkData({ index: { events: [] }, events: [{ file: 'event-12.json', event }] } as unknown as Parameters<typeof checkData>[0]).failures.filter((f) => /setup|day 2|custom/.test(f));
    expect(about(ev)).toEqual([]);
    expect(about(swapped)[0]).toContain('event-12.json: round 5');
    expect(about({ ...ev, custom: undefined })[0]).toContain('not a standard Swiss event but it is not flagged custom');
    expect(about({ ...ev, setup: { ...ev.setup, day2: { minPoints: 40, rounds: 2 } } })[0]).toContain("40 points can't be reached");
  });
});

describe('people in a two-day event', () => {
  it('results played on the board and recorded by hand count as the simulated ones do, on both days', async () => {
    const s = two(8, 3, 3, 2, 4, { seats: { D0: 'you', D1: 'player' } });
    const sim = await run(s, 23);
    const pg = new PlayedGames(s, play);
    const busy = new Set<string>();
    const answer = () => {
      for (const w of pg.waiting) {
        if (busy.has(w.id)) continue;
        busy.add(w.id);
        setTimeout(async () => {
          const g = await play(w.job);
          if (w.kind === 'you') pg.finish(w.id, { ...g, replay: 'p' });
          else pg.record(w.id, { winners: [g.winner as 0 | 1] }, 1);
        }, 0);
      }
    };
    const off = pg.subscribe(answer);
    const ev = await run(s, 23, pg.play);
    off();
    const same = (e: TourneyEvent) => [e.rounds.map((r) => r.matches.map((m) => [m.a, m.b, m.winner])), e.seeds, e.champion];
    expect(same(ev)).toEqual(same(sim));
    expect(ev.rounds).toHaveLength(5);
    expect(fieldMode(ev.setup)).toBe('swiss+two-day+played');
    expect(ledgerRunOf(ev)).toBeNull();
  });
});

describe('real games', () => {
  it('a small two-day event with the Easy bot replays identically', async () => {
    const real = async (j: GameJob): Promise<GameRec> => {
      const st = await Game.create([j.a, j.b], [makeBot(j.bot, j.seed), makeBot(j.bot, j.seed + 7777)], { seed: j.seed, first: j.first, log: false }).run();
      return { seed: j.seed, first: j.first, winner: st.winner ?? 'tie', turns: st.turn, reason: '' };
    };
    const lists = BUILTIN.filter((d) => d.kind === 'meta').slice(0, 6).map((d) => ({ ...d.deck, file: d.file }));
    const setup: EventSetup = { format: 'swiss', entrants: lists.map((d) => ({ name: d.name, file: d.file })), bestOf: 1, rounds: 3, top: 2, day2: { minPoints: 6, rounds: 1 } };
    const go = () => runTournament(lists, { name: 't', rounds: 3, top: 2, bestOf: 1, bot: 'easy', seed: 99 }, real, { setup });
    const a = await go();
    expect(strip(await go())).toEqual(strip(a));
    expect(a.rounds).toHaveLength(4);
    expect(problems(a)).toEqual([]);
  }, 60_000);
});

describe('the runner’s draft, its link and re-run', () => {
  const byFile = new Map(BUILTIN.map((d) => [d.file, d]));
  const meta = BUILTIN.filter((d) => d.kind === 'meta').slice(0, 7);
  const draft = (o: Partial<EventDraft> = {}): EventDraft => ({ ...DEFAULT_DRAFT, entrants: meta.map((d) => ({ file: d.file, copy: 1 })), ...o });
  const BOTS = ['easy', 'medium', 'hard'];
  it('the draft builds the setup; one day is exactly what it was; the cut seeds setting does not apply', () => {
    expect(JSON.stringify(draftSetup(draft(), byFile).setup)).not.toContain('day2');
    const r = draftSetup(draft({ rounds: 3, top: 4, day2: { minPoints: 6, rounds: 2 }, cutSeeding: 'manual', cutSeeds: ['x'] }), byFile);
    expect(r.problems).toEqual([]);
    expect(r.setup).toMatchObject({ rounds: 3, top: 4, day2: { minPoints: 6, rounds: 2 } });
    expect(r.setup.cutSeeds).toBeUndefined();
    expect(handSetNames(draft({ day2: { minPoints: 6, rounds: 2 }, cutSeeding: 'manual', cutSeeds: ['x'] }))).toEqual([]);
    expect(draftSetup(draft({ rounds: 3, day2: { minPoints: 12, rounds: 2 } }), byFile).problems).toEqual(["12 points can't be reached in 3 day-1 rounds (3 a win, 9 at most)"]);
    // only Swiss: another format ignores the setting
    expect(draftSetup(draft({ format: 'single-elim', day2: { minPoints: 6, rounds: 2 } }), byFile).setup.day2).toBeUndefined();
    expect(planText(r.setup, 'medium', 4)).toMatch(/^This event plays about \d+ matches/);
  });
  it('the setup link carries it, both ways; a link without it or with nonsense is one day', () => {
    const q = draftLinkQuery(draft({ rounds: 3, top: 4, bestOf: 1, day2: { minPoints: 6, rounds: 2 } }), 'hard', 42);
    expect(q.get('day2')).toBe('6x2');
    const p = parseRunParams(q, BOTS);
    expect(p).toMatchObject({ day2: { minPoints: 6, rounds: 2 }, rounds: 3, top: 4, bestOf: 1, seed: 42 });
    expect(parseRunParams(runParamsQuery(p), BOTS)).toEqual(p);
    expect(draftLinkQuery(draft({ rounds: 3 }), 'hard', 42).has('day2')).toBe(false);
    expect(draftLinkQuery(draft({ format: 'round-robin', day2: { minPoints: 6, rounds: 2 } }), 'hard', 42).has('day2')).toBe(false);
    for (const bad of ['day2=', 'day2=6', 'day2=x2', 'day2=0x2', 'day2=6x0', 'day2=6x13', 'day2=600x2', 'day2=6x2x1', 'day2=18x3&fmt=round-robin']) expect(parseRunParams(new URLSearchParams(bad), BOTS).day2).toBeUndefined();
  });
  it('a recorded two-day event opens as its own setup and plays the same event; anything arranged on top does not', async () => {
    const built = draftSetup(draft({ rounds: 3, top: 4, bestOf: 1, day2: { minPoints: 3, rounds: 1 } }), byFile);
    // any deck may win here: a hash of the seed alone
    const coin = async (j: GameJob): Promise<GameRec> => ({ seed: j.seed, first: j.first, winner: ((Math.imul(j.seed, 2654435761) >>> 13) & 1) as 0 | 1, turns: 6, reason: 'test' });
    const cfg = { name: 't', rounds: 3, top: 4, bestOf: 1 as const, bot: 'easy' as const, seed: 9 };
    const ev = await runTournament(built.decks, cfg, coin, { setup: built.setup });
    const now = { bots: BOTS, simVersion: SIM_VERSION };
    const r = eventRerun(ev as unknown as RerunEventFile, BUILTIN, now);
    if (!r.open) throw new Error(`closed: ${r.why}`);
    expect(r).toMatchObject({ same: true, changed: 0 });
    const p = parseRunParams(new URLSearchParams(r.query), BOTS);
    expect(p).toMatchObject({ day2: { minPoints: 3, rounds: 1 }, rounds: 3, top: 4, bestOf: 1, bot: 'easy', seed: 9 });
    const again = draftSetup(draft({ entrants: p.decks!.map((file) => ({ file, copy: 1 })), rounds: p.rounds, top: p.top, bestOf: p.bestOf, day2: p.day2 ?? null }), byFile);
    expect(strip(await runTournament(again.decks, { ...cfg, seed: p.seed! }, coin, { setup: again.setup }))).toEqual(strip(ev));
    for (const more of [{ pairings: { 1: [{ a: 'x', b: 'y' }] } }, { game1: 'a' }, { seats: { x: 'you' } }, { bracketBestOf: [1, 3] }])
      expect(eventRerun({ ...ev, setup: { ...ev.setup, ...more } } as unknown as RerunEventFile, BUILTIN, now)).toEqual({ open: false, why: 'arranged' });
  });
});

describe('the command line', () => {
  const lib: LibraryDeck[] = Array.from({ length: 20 }, (_, i) => ({ file: `d${i}.txt`, deck: deck(`D${i}`, i), kind: 'meta', prov: {} }));
  const resolve = (ref: string) => lib.find((x) => x.file === ref || x.deck.name === ref)!;
  const flags = (o: Partial<SetupFlags> = {}): SetupFlags => ({ bo: 3, rounds: 'auto', top: 8, pair: [], times: 1, mirror: false, groups: 1, advance: 0, game1: 'coin', next: 'loser', ...o });
  const build = (o: Partial<SetupFlags> = {}) => buildEvent(flags(o), () => lib, resolve);
  it('--day2-points and --day2-rounds with --rounds make a two-day event', () => {
    const b = build({ rounds: '4', day2Points: 9, day2Rounds: 2 });
    expect(b.setup).toMatchObject({ format: 'swiss', rounds: 4, top: 8, bestOf: 3, day2: { minPoints: 9, rounds: 2 } });
    expect([b.rounds, b.top, b.bestOf]).toEqual([4, 8, 3]);
    expect(build({ rounds: '4' }).setup).toBeUndefined();
  });
  it('--preset fills the numbers a flag does not give', () => {
    expect(build({ preset: 'chicago' }).setup).toMatchObject({ rounds: 8, top: 16, bestOf: 3, day2: { minPoints: 18, rounds: 3 } });
    expect(build({ preset: 'warsaw' }).setup).toMatchObject({ rounds: 8, top: 16, day2: { minPoints: 18, rounds: 2 } });
    expect(build({ preset: 'scaled' }).setup).toMatchObject({ rounds: 4, top: 8, day2: { minPoints: 9, rounds: 1 } });
    expect(presetFormat('scaled', 20)).toEqual(scaledTwoDay(20));
    const b = build({ preset: 'chicago', rounds: '6', day2Points: 12, day2Rounds: 1, bo: 1, top: 4, given: { top: 4, bo: 1 } });
    expect(b.setup).toMatchObject({ rounds: 6, top: 4, bestOf: 1, day2: { minPoints: 12, rounds: 1 } });
    expect([b.rounds, b.top, b.bestOf]).toEqual([6, 4, 1]);
  });
  it('numbers that make no event are refused before anything is played', () => {
    const bad: Partial<SetupFlags>[] = [
      { day2Points: 9 },
      { day2Rounds: 2 },
      { day2Points: 9, day2Rounds: 2 },
      { rounds: '4', day2Points: 13, day2Rounds: 2 },
      { rounds: '4', day2Points: 9, day2Rounds: 2, cutSeeds: 'D0,D1' },
      { format: 'round-robin', rounds: '4', day2Points: 9, day2Rounds: 2 },
      { format: 'round-robin', preset: 'chicago' },
      { preset: 'chicago', day2Points: 25 },
    ];
    for (const b of bad) expect(() => build(b), JSON.stringify(b)).toThrow(ArgError);
  });
  it('the usage text documents the flags and what is not modelled', () => {
    const src = readFileSync('scripts/tournament.ts', 'utf8');
    for (const t of ['--day2-points P', '--day2-rounds R', '--preset NAME', 'intentional draws', 'in the top cut, and drops']) expect(src).toContain(t);
    expect(TWO_DAY_NOT_MODELLED).toMatch(/intentional draws.*round clock.*higher seed.*drop/);
  });
});
