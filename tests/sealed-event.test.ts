// MOD-6 (docs/ROADMAP3.md wave 5; docs/SEALED.md "Events"): sealed events. Pools and decks from the seed alone, the deck of
// the right stage in every round, blank Eddies on every job and every replay path, the record and its strict reader,
// check:data, stop and resume, and no change to a constructed event. Pages: tests/sealed-event-ui.test.tsx.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterAll, describe, expect, it, vi } from 'vitest';
import { listFingerprint, validateDeck } from '../src/engine/deck';
import { Game } from '../src/engine/engine';
import { reviewGame } from '../src/ai/reviewer';
import { PACK_CONTENTS } from '../src/content/sealed/packContents';
import { isConstructedEvent, playFormatProblems } from '../src/lib/playFormat';
import { recordReplay } from '../src/lib/replayFrames';
import { ledgerRunOf } from '../src/lib/runLedgerEntry';
import { buildPool, buildVersion } from '../src/lib/sealedBuild';
import {
  blankEddiesFor,
  buildPlayer,
  decksOf,
  hasPlayers,
  listAt,
  listFacts,
  matchPlay,
  openPools,
  PACKS_DIFFER,
  PACKS_OTHER_CONTENTS,
  prepareSealed,
  readSealed,
  reopen,
  replayRefusal,
  resumeOptions,
  runSealed,
  SEALED_EVENT_FORMATS,
  SEALED_UNREADABLE,
  sealedDefaults,
  sealedEventProblems,
  sealedNotes,
  sealedProblems,
  storedCards,
  whereOf,
  type SealedEventFormat,
  type SealedSetup,
} from '../src/lib/sealedEvent';
import { cardsOf, poolIds } from '../src/lib/sealedPools';
import { gameDeck, makeBot, resumePlay, runTournament, SIM_VERSION, type GameJob, type GameRec, type TourneyEvent } from '../src/lib/tournament';
import { DealtGames, nextGame, type WatchMatch } from '../src/lib/watchMatch';
import { playWatchGame } from '../src/lib/watchGame';
import { checkData, type CheckEvent, type CheckInput } from '../scripts/check-data';
import { h2hOf } from '../scripts/build-h2h';
import { selectEvents } from '../scripts/event-pool';
import { gameKey } from '../scripts/game-cache';
import { ArgError, closeGamePool, runJobsDetailed, type RecordedEvent } from '../scripts/lib-node';
import { eventIndexRow, flagsGiven, sealedFromFlags } from '../scripts/tournament-setup';
import type { MatchJob } from '../scripts/worker';
import { parseRuns } from '../src/ui/runParams';

afterAll(() => closeGamePool());

const fake = async (j: GameJob): Promise<GameRec> => ({ seed: j.seed, first: j.first, winner: (j.seed * 7 + j.a.main.length + j.a.name.length) % 3 ? 0 : 1, turns: 8 + (j.seed % 5), reason: 'test' });
/** A play function that notes its jobs. */
const noting = () => {
  const jobs: GameJob[] = [];
  return { jobs, play: (j: GameJob) => (jobs.push(j), fake(j)) };
};
const setup = (format: SealedEventFormat, o: Partial<SealedSetup> = {}): SealedSetup => ({ ...sealedDefaults(format), players: 4, ...o });
const run = (format: SealedEventFormat, o: Partial<SealedSetup> & { seed?: number; bot?: 'easy' | 'hard' } = {}, play = fake) => {
  const { seed = 900, bot = 'easy', ...rest } = o;
  return runSealed({ ...setup(format, rest), seed, bot }, play, { id: seed });
};
/** The event as it is stored, without what the clock put in it. */
const timeless = (e: TourneyEvent) => {
  const x = JSON.parse(JSON.stringify(e)) as TourneyEvent;
  x.date = '';
  x.manifest!.createdAt = x.manifest!.runId = '';
  return x;
};
const stored = (e: TourneyEvent) => JSON.parse(JSON.stringify(e)) as TourneyEvent & Omit<RecordedEvent, 'rounds' | 'bracket'> & { champion: string };

describe('options', () => {
  it('defaults: 8 players, 3 Swiss rounds, best of 3, no top cut', () => {
    for (const f of SEALED_EVENT_FORMATS) {
      expect(sealedDefaults(f)).toEqual({ format: f, players: 8, rounds: 3, top: 0, bestOf: 3 });
      expect(sealedProblems(sealedDefaults(f))).toEqual([]);
      expect(sealedNotes(sealedDefaults(f))).toEqual([]);
    }
  });
  it('says in plain sentences what cannot be run, and what a choice means', () => {
    expect(sealedProblems(setup('six-pack', { players: 1 }))).toEqual(['A sealed event has 2 to 64 players.']);
    expect(sealedProblems(setup('six-pack', { players: 65, rounds: 13, top: -1, bestOf: 5 as 3 }))).toHaveLength(4);
    expect(sealedProblems(setup('six-pack', { players: 64, rounds: 12, top: 16, bestOf: 1 }))).toEqual([]);
    expect(sealedProblems(setup('chooms-sealed' as 'six-pack'))[0]).toContain('The format must be one of prerelease, six-pack, chroming-up');
    expect(sealedNotes(setup('chroming-up', { rounds: 2 }))[0]).toContain('the pack after round 2 is never opened');
    expect(sealedNotes(setup('chroming-up', { rounds: 1 }))[0]).toContain('those packs are never opened');
    expect(sealedNotes(setup('six-pack', { rounds: 1, top: 8 }))).toEqual(['With 4 players the top cut is 4.']);
    expect(() => prepareSealed({ ...setup('six-pack', { players: 1 }), bot: 'easy', seed: 1 })).toThrow('2 to 64 players');
  });
  it('the rules of the later packs are the ones of the pack contents', () => {
    // sealedNotes is written for packs after rounds 1 and 2
    expect(PACK_CONTENTS.later.value.map((l) => l.afterRound)).toEqual([1, 2]);
  });
});

describe('pools and decks', () => {
  it('the same options give the same event; another seed other packs; more players the same earlier ones', async () => {
    for (const f of SEALED_EVENT_FORMATS) {
      const a = await run(f, { top: 2 });
      expect(timeless(await run(f, { top: 2 }))).toEqual(timeless(a));
      const other = await run(f, { top: 2, seed: 901 });
      expect(other.sealed!.players['Player 1']!.pool).not.toBe(a.sealed!.players['Player 1']!.pool);
      const more = prepareSealed({ ...setup(f, { players: 9 }), seed: 900, bot: 'easy' });
      for (const name of Object.keys(a.decks)) {
        expect(more.run.sealed!.players[name]).toEqual(a.sealed!.players[name]);
        expect(more.decks.find((d) => d.name === name)!.main).toEqual(a.decks[name]!.main);
      }
      expect(Object.keys(a.decks)).toEqual(['Player 1', 'Player 2', 'Player 3', 'Player 4']);
      expect(new Set(Object.values(a.sealed!.players).map((p) => p.pool)).size).toBe(4);
    }
  });
  it('every deck is the builder’s of the packs opened by then, and nothing is stored twice', () => {
    for (const f of SEALED_EVENT_FORMATS) {
      const { deck, player } = buildPlayer(f, 12, 'Player 3', 3);
      const stages = openPools(f, 12, 'Player 3', 3);
      expect(stages.map((s) => s.afterRound)).toEqual(f === 'chroming-up' ? [0, 1, 2] : [0]);
      expect(stages.map((s) => cardsOf(s.pool.packs).reduce((a, c) => a + c.n, 0))).toEqual(f === 'prerelease' ? [76] : f === 'six-pack' ? [72] : [72, 84, 96]);
      const decks = decksOf(deck, player);
      expect(decks.map((d) => d.afterRound)).toEqual(stages.map((s) => s.afterRound));
      decks.forEach((d, i) => {
        const pool = stages[i]!.pool;
        const built = buildPool(pool).deck;
        expect([d.list.legends, d.list.main]).toEqual([built.legends, built.main]);
        expect(validateDeck({ name: '', legends: [...d.list.legends], main: [...d.list.main], sideboard: [] }, f, poolIds(pool))).toEqual([]);
      });
      // deck, sideboard and left-over Legends are the whole pool
      expect([...storedCards(deck, player)].sort()).toEqual([...poolIds(stages[stages.length - 1]!.pool)].sort());
    }
    // fewer rounds: a pack after the last Swiss round is not opened
    expect(openPools('chroming-up', 12, 'Player 3', 2).map((s) => s.afterRound)).toEqual([0, 1]);
    expect(openPools('chroming-up', 12, 'Player 3', 1).map((s) => s.afterRound)).toEqual([0]);
  });
});

describe('playing one', () => {
  it('Chroming Up plays the deck of the right stage in every round, and the last one in the top cut', async () => {
    const { jobs, play } = noting();
    const ev = await run('chroming-up', { players: 8, rounds: 4, top: 4 }, play);
    const base = 900 * 1_000_000;
    const seen = new Map<string, Set<string>>();
    for (const j of jobs) {
      const round = j.seed >= base + 900_000 ? 99 : Math.floor((j.seed - base) / 10_000);
      for (const d of [j.a, j.b]) {
        const stages = openPools('chroming-up', 900, d.name, 4);
        const want = stages.filter((s) => s.afterRound < round).pop()!;
        const built = buildPool(want.pool).deck;
        expect([d.legends, d.main, d.sideboard]).toEqual([built.legends, built.main, []]);
        // only cards opened by then
        expect(validateDeck(d, 'chroming-up', poolIds(want.pool))).toEqual([]);
        seen.set(`${round}`, (seen.get(`${round}`) ?? new Set()).add(want.afterRound.toString()));
      }
    }
    expect([...seen].map(([r, s]) => [r, [...s]])).toEqual([['1', ['0']], ['2', ['1']], ['3', ['2']], ['4', ['2']], ['99', ['2']]]);
    expect(ev.phase).toBe('done');
    expect(ev.bracket).toHaveLength(2);
    // the stored decks are the last ones, the block has the two before
    for (const [name, d] of Object.entries(ev.decks)) {
      expect(ev.sealed!.players[name]!.earlier!.map((e) => e.until)).toEqual([1, 2]);
      expect(listAt(d, ev.sealed!.players[name], { stage: 'bracket', round: 1 })).toBe(d);
      expect(listAt(d, ev.sealed!.players[name], { stage: 'swiss', round: 2 })).toEqual({ legends: ev.sealed!.players[name]!.earlier![1]!.legends, main: ev.sealed!.players[name]!.earlier![1]!.main });
    }
    // at least one player changed a card
    expect(Object.entries(ev.decks).some(([n, d]) => listFingerprint(d) !== listFingerprint(ev.sealed!.players[n]!.earlier![0]!))).toBe(true);
  });
  it('6-Pack and Chroming Up jobs carry the blank-Eddie rule, Pre-Release and constructed jobs not even the key', async () => {
    for (const f of SEALED_EVENT_FORMATS) {
      const { jobs, play } = noting();
      const ev = await run(f, {}, play);
      expect(jobs.length).toBeGreaterThan(11);
      for (const j of jobs) f === 'prerelease' ? expect('blankEddies' in j).toBe(false) : expect(j.blankEddies).toBe('firstTurn');
      expect(ev.sealed!.blankEddies).toBe(blankEddiesFor(f));
      expect('blankEddies' in ev.sealed!).toBe(f !== 'prerelease');
    }
  });
  it('a constructed event is what it was: no new key on it, its manifest or its jobs', async () => {
    const decks = ['A', 'B', 'C', 'D'].map((name) => ({ ...buildPlayer('prerelease', 5, name, 3).deck, name }));
    const { jobs, play } = noting();
    const ev = await runTournament(decks, { name: 'x', rounds: 2, top: 2, bestOf: 3, bot: 'easy', seed: 4 }, play);
    expect(Object.keys(jobs[0]!)).toEqual(['a', 'b', 'seed', 'first', 'bot']);
    expect(Object.keys(ev)).toEqual(['id', 'name', 'date', 'bot', 'format', 'config', 'decks', 'rounds', 'standings', 'bracket', 'champion', 'phase', 'progress', 'simVersion', 'manifest', 'seeds']);
    expect('playFormat' in ev.manifest!).toBe(false);
    expect(resumeOptions(ev)).toEqual({});
    expect(matchPlay(ev, ev.rounds[0]!.matches[0]!)).toEqual({ decks: ev.decks });
    expect(matchPlay(ev, ev.rounds[0]!.matches[0]!).decks).toBe(ev.decks);
    expect(hasPlayers(ev)).toBe(false);
  });
  it('is a plain Swiss event of its format: no setup, no custom flag, the format in the manifest; an odd player has a bye', async () => {
    const ev = await run('six-pack', { players: 5 });
    expect([ev.setup, ev.custom, ev.playFormat, ev.manifest!.playFormat, ev.format]).toEqual([undefined, undefined, 'six-pack', 'six-pack', 'Swiss 3 rounds (Bo3)']);
    expect(ev.manifest!.decks.map((d) => d.name)).toEqual(Object.keys(ev.decks));
    expect(ev.rounds.map((r) => r.matches.filter((m) => m.b === null).length)).toEqual([1, 1, 1]);
    expect(new Set(ev.rounds.map((r) => r.matches.find((m) => m.b === null)!.a)).size).toBe(3);
    expect(isConstructedEvent(ev)).toBe(false);
    expect(ledgerRunOf(ev)).toBeNull();
    expect(sealedEventProblems(stored(ev))).toEqual([]);
  });
  it('stopped and carried on from what was saved, it is the same event', async () => {
    for (const f of SEALED_EVENT_FORMATS) {
      const whole = await run(f, { players: 6, top: 2 });
      const p = prepareSealed({ ...setup(f, { players: 6, top: 2 }), seed: 900, bot: 'easy' });
      let n = 0;
      const part = await runTournament(p.decks, p.cfg, async (j) => (n++, fake(j)), { id: 900, ...p.run, shouldStop: () => n >= 11 });
      expect(part.phase).toBe('stopped');
      // through the browser's storage, as the runner does it
      const saved = parseRuns(JSON.stringify([part]))[0]!;
      const play = resumePlay(fake, saved);
      const on = await runTournament(Object.entries(saved.decks).map(([name, d]) => ({ name, legends: d.legends, main: d.main, sideboard: d.sideboard ?? [] })), saved.config!, play, { id: saved.id, ...resumeOptions(saved) });
      expect(play.reused()).toBeGreaterThan(8);
      expect(timeless(on)).toEqual(timeless(whole));
    }
  });
});

describe('the record', () => {
  it('reads strictly and never throws: anything off is null, and then nothing is replayed', async () => {
    const ev = stored(await run('chroming-up'));
    expect(readSealed(ev)).toEqual(ev.sealed);
    interface Loose {
      sealed?: { contents: unknown; blankEddies?: unknown; players?: Record<string, unknown> };
      decks: Record<string, unknown> | null;
      setup?: unknown;
    }
    const player = (p: unknown) => (e: Loose) => void (e.sealed!.players!['Player 2'] = p);
    const earlier = (change: (xs: unknown[]) => unknown[]) => (e: Loose) => {
      const p = e.sealed!.players!['Player 2'] as { earlier: unknown[] };
      p.earlier = change(p.earlier);
    };
    const broken: [string, (e: Loose) => void][] = [
      ['no block', (e) => void delete e.sealed],
      ['not an object', (e) => void (e.sealed = 'x' as never)],
      ['an array', (e) => void (e.sealed = [] as never)],
      ['no players', (e) => void delete e.sealed!.players],
      ['a player missing', (e) => void delete e.sealed!.players!['Player 2']],
      ['a player too many', (e) => void (e.sealed!.players!['Player 9'] = { pool: 'x' })],
      ['a pool that is no text', player({ pool: 4 })],
      ['legends that are no ids', player({ pool: 'x', legends: [4] })],
      ['earlier decks out of order', earlier((xs) => xs.reverse())],
      ['an earlier deck that is none', earlier(() => [null])],
      ['no contents version', (e) => void (e.sealed!.contents = '1')],
      ['another blank-Eddie rule', (e) => void (e.sealed!.blankEddies = 'beforeHands')],
      ['no blank-Eddie rule', (e) => void delete e.sealed!.blankEddies],
      ['a deck that is no list', (e) => void (e.decks!['Player 1'] = { legends: 'x', main: [] })],
      ['no decks', (e) => void (e.decks = null)],
      ['an arranged event', (e) => void (e.setup = { format: 'swiss' })],
    ];
    for (const [what, breakIt] of broken) {
      const e = stored(ev);
      breakIt(e as unknown as Loose);
      expect(readSealed(e), what).toBeNull();
      expect(replayRefusal(e), what).toBe(SEALED_UNREADABLE);
      expect(resumeOptions(e).deckFor, what).toBeUndefined();
      expect(reopen(e as never, 'Player 1').why, what).toBe(PACKS_DIFFER);
      if (what !== 'no decks') expect(matchPlay(e as never, ev.rounds[0]!.matches[0]!).refused, what).toBe(SEALED_UNREADABLE);
    }
    for (const x of [null, undefined, 4, 'x', [], {}, { playFormat: 'six-pack' }, { playFormat: 'six-pack', sealed: {}, decks: {} }, { playFormat: 'draft', sealed: ev.sealed, decks: ev.decks }]) expect(readSealed(x)).toBeNull();
    // a constructed event with a block is still constructed; a format nobody knows is not replayed
    expect(replayRefusal({ decks: {}, sealed: ev.sealed })).toBeNull();
    expect(replayRefusal({ playFormat: 'draft' })).toContain('does not know');
    expect([hasPlayers(ev), hasPlayers({ playFormat: 'draft' }), hasPlayers({ playFormat: 'chooms' }), hasPlayers({ playFormat: 'chooms-sealed' }), hasPlayers(null)]).toEqual([true, true, false, true, false]);
  });
  it('finds a match’s round: the very match, else the same players with the same first game', async () => {
    const ev = await run('chroming-up', { players: 2, rounds: 3, top: 2 });
    // two players meet in every round and in the final
    const all = [...ev.rounds.map((r) => r.matches[0]!), ev.bracket[0]!.matches[0]!];
    const at = [{ stage: 'swiss', round: 1 }, { stage: 'swiss', round: 2 }, { stage: 'swiss', round: 3 }, { stage: 'bracket', round: 1 }];
    all.forEach((m, i) => {
      expect(whereOf(ev, m)).toEqual(at[i]);
      expect(whereOf(stored(ev), m)).toEqual(at[i]);
      const play = matchPlay(stored(ev), m);
      const want = i === 0 || i === 1 ? ev.sealed!.players[m.a]!.earlier![i]! : ev.decks[m.a]!;
      expect(play.decks[m.a]!.main).toEqual(want.main);
      expect(Object.keys(play.decks).sort()).toEqual(['Player 1', 'Player 2']);
      expect(play.blankEddies).toBe('firstTurn');
    });
    expect(whereOf(ev, { a: 'Player 1', b: 'Player 2', games: [{ seed: 1 }] })).toBeNull();
    expect(matchPlay(ev, { a: 'Player 1', b: 'Player 7', games: [] }).refused).toBe(SEALED_UNREADABLE);
  });
  it('packs are opened again from the seed, and not when the contents or the pool differ', async () => {
    const ev = stored(await run('prerelease'));
    const r = reopen(ev, 'Player 2');
    expect(r.stages!.map((s) => s.pool.packs.map((p) => p.kind))).toEqual([[...Array<string>(6).fill('booster'), 'kit-legends', 'promo']]);
    const old = stored(ev);
    old.sealed!.contents = PACK_CONTENTS.version + 1;
    expect(reopen(old, 'Player 2').why).toBe(PACKS_OTHER_CONTENTS);
    const seed = stored(ev);
    seed.config!.seed++;
    expect(reopen(seed, 'Player 2').why).toBe(PACKS_DIFFER);
    expect(reopen(ev, 'Player 9').why).toBe(PACKS_DIFFER);
    expect(reopen(ev, 'constructor').why).toBe(PACKS_DIFFER);
  });
});

describe('a game with a blank Eddie is played again to its result', async () => {
  // 6-Pack, seed 900: Player 5 opened two Legends
  const ev = stored(await runSealed({ ...sealedDefaults('six-pack'), rounds: 1, bestOf: 1, seed: 900, bot: 'easy' }, realGame, { id: 900 }));
  const m = ev.rounds[0]!.matches.find((x) => x.a === 'Player 5' || x.b === 'Player 5')!;
  const rec = m.games[0]!;
  const play = matchPlay(ev, m);
  const decks: [ReturnType<typeof gameDeck>, ReturnType<typeof gameDeck>] = [gameDeck({ name: m.a, ...play.decks[m.a]! }), gameDeck({ name: m.b!, ...play.decks[m.b!]! })];
  const won = (w: number | 'tie' | null) => w ?? 'tie';

  it('and it matters: the same deal without the rule is another game', async () => {
    expect(decks.some((d) => d.legends.length === 2)).toBe(true);
    const g = Game.create(decks, [makeBot('easy', rec.seed), makeBot('easy', rec.seed + 7777)], { seed: rec.seed, first: rec.first, log: true, blankEddies: 'firstTurn' });
    const s = await g.run();
    expect(Object.values(s.cards).filter((c) => c.blank)).toHaveLength(1);
    expect([won(s.winner), s.turn]).toEqual([rec.winner, rec.turns]);
  });
  it('by Watch', async () => {
    const w: WatchMatch = { kind: 'match', names: [m.a, m.b!], lists: [play.decks[m.a]!, play.decks[m.b!]!], bot: ev.bot, blankEddies: play.blankEddies, simVersion: ev.simVersion, bestOf: 1, recorded: () => m.games, complete: () => true };
    const next = nextGame(w, []);
    if (next.kind !== 'game' || next.source.kind !== 'event') throw new Error(next.kind);
    expect(next.source.blankEddies).toBe('firstTurn');
    const g = await playWatchGame(next.source);
    expect([won(g.winner), g.turns]).toEqual([rec.winner, rec.turns]);
    expect(g.frames.length).toBeGreaterThan(10);
    // a constructed match's source does not have the key
    const plain = nextGame({ ...w, blankEddies: undefined }, []);
    expect(plain.kind === 'game' && 'blankEddies' in plain.source).toBe(false);
  });
  it('by the match dialog’s Replay, in the browser’s game worker, and by its Review', async () => {
    const data = await recordReplay(decks, [makeBot('easy', rec.seed), makeBot('easy', rec.seed + 7777)], rec.seed, rec.first, play.blankEddies);
    expect([won(data.final.winner), data.final.turn]).toEqual([rec.winner, rec.turns]);
    const posted: { rec?: GameRec; replay?: { final: { turn: number } } }[] = [];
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
    expect(posted[1]!.replay!.final.turn).toBe(rec.turns);
    // the Review's own replay (no decision scored here)
    let end: [unknown, number] | null = null;
    await reviewGame({ decks, seed: rec.seed, first: rec.first, blankEddies: play.blankEddies, agents: [makeBot('easy', rec.seed), makeBot('easy', rec.seed + 7777)] }, { seats: [], onEnd: (s) => (end = [won(s.winner), s.turn]) });
    expect(end).toEqual([rec.winner, rec.turns]);
  });
  it('by the command line’s worker, whose cache key tells the rule apart', async () => {
    const job: MatchJob = { a: decks[0], b: decks[1], seed: rec.seed, first: rec.first, bot: ev.bot, blankEddies: play.blankEddies };
    const [r] = (await runJobsDetailed([job], { threads: 1 })).results;
    expect([r!.winner, r!.turns]).toEqual([rec.winner, rec.turns]);
    const { blankEddies: _b, ...plain } = job;
    const parts = { codeHash: 'a'.repeat(64), simVersion: SIM_VERSION, node: '22.12.0' };
    expect(gameKey(job, parts)).not.toBe(gameKey(plain, parts));
    // an absent key and an undefined one are the same job (constructed keys do not move)
    expect(gameKey({ ...plain, blankEddies: undefined }, parts)).toBe(gameKey(plain, parts));
  });
  it('the rule is a no-op when both decks have three Legends', async () => {
    const x = ev.rounds[0]!.matches.find((y) => y.b && [y.a, y.b].every((n) => ev.decks[n]!.legends.length === 3))!;
    const lists: [ReturnType<typeof gameDeck>, ReturnType<typeof gameDeck>] = [gameDeck({ name: x.a, ...ev.decks[x.a]! }), gameDeck({ name: x.b!, ...ev.decks[x.b!]! })];
    const seed = x.games[0]!.seed;
    const end = async (blankEddies?: 'firstTurn') => JSON.stringify(await Game.create(lists, [makeBot('easy', seed), makeBot('easy', seed + 7777)], { seed, first: 0, blankEddies }).run());
    expect(await end('firstTurn')).toBe(await end());
  });
});

/** A real game in this thread, as the tournament workers play it. */
async function realGame(j: GameJob): Promise<GameRec> {
  const s = await Game.create([j.a, j.b], [makeBot(j.bot, j.seed), makeBot(j.bot, j.seed + 7777)], { seed: j.seed, first: j.first, log: false, blankEddies: j.blankEddies }).run();
  return { seed: j.seed, first: j.first, winner: s.winner ?? 'tie', turns: s.turn, reason: s.winReason ?? '' };
}

describe('all three formats with real bots', () => {
  it('play to the end, and a live Chroming Up match is watched with the deck of its round', async () => {
    for (const f of SEALED_EVENT_FORMATS) {
      const dealt = new DealtGames();
      const ev = await run(f, { players: 4, rounds: 3, bestOf: 1, top: 2 }, dealt.wrap(realGame));
      expect([ev.phase, ev.rounds.length, ev.bracket.length]).toEqual(['done', 3, 1]);
      expect(sealedEventProblems(stored(ev))).toEqual([]);
      // every game of the event, played again from the record alone
      const e = stored(ev);
      for (const m of [...e.rounds.flatMap((r) => r.matches), ...e.bracket.flatMap((r) => r.matches)].slice(f === 'chroming-up' ? 0 : 5)) {
        const play = matchPlay(e, m);
        const g = m.games[0]!;
        const s = await realGame({ a: gameDeck({ name: m.a, ...play.decks[m.a]! }), b: gameDeck({ name: m.b!, ...play.decks[m.b!]! }), seed: g.seed, first: g.first, bot: e.bot, blankEddies: play.blankEddies });
        expect(s).toEqual(g);
        expect(dealt.find(m.a, m.b!, m.games, 0, () => false)).toEqual({ seed: g.seed, first: g.first });
      }
    }
  }, 60_000);
});

describe('check:data', async () => {
  const NONE = h2hOf(selectEvents([]));
  const games = (e: RecordedEvent) => [...e.rounds, ...e.bracket].reduce((n, r) => n + r.matches.reduce((k, m) => k + (m.b ? m.games.length : 0), 0), 0);
  const input = (es: RecordedEvent[]): CheckInput => ({
    index: { events: es.map((e) => ({ id: e.id, champion: e.champion, games: games(e), ...(e.playFormat !== undefined ? { playFormat: e.playFormat } : {}) })) },
    events: es.map((e) => ({ file: `event-${e.id}.json`, event: e as unknown as CheckEvent })),
    h2h: NONE,
    ratings: null,
  });
  const good = {
    prerelease: stored(await run('prerelease', { seed: 901, players: 5 })),
    'six-pack': stored(await run('six-pack', { seed: 902, players: 8, top: 4 })),
    'chroming-up': stored(await run('chroming-up', { seed: 903, players: 4, top: 2 })),
  };
  const fails = (e: RecordedEvent) => checkData(input([e])).failures.join('\n');
  const edited = (f: SealedEventFormat, change: (e: TourneyEvent & { [k: string]: unknown }) => void) => {
    const e = stored(good[f]);
    change(e as never);
    return fails(e);
  };

  it('accepts recorded sealed events, read back from files', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'nct-sealed-'));
    try {
      for (const e of Object.values(good)) fs.writeFileSync(path.join(dir, `event-${e.id}.json`), JSON.stringify(e));
      const back = fs.readdirSync(dir).map((f) => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')) as RecordedEvent);
      const ok = checkData(input(back));
      expect(ok.failures).toEqual([]);
      expect(ok.passed).toContain('sealed events (3: pools, decks of every stage and blank Eddies)');
      for (const e of back) expect([playFormatProblems(e), eventIndexRow(e).playFormat]).toEqual([[], e.playFormat]);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });
  it('accepts shorter Chroming Up events and other versions’ packs and builders', async () => {
    for (const rounds of [1, 2]) expect(fails(stored(await run('chroming-up', { seed: 910, rounds })))).toBe('');
    // opened by another table of contents: the stored cards are checked instead
    expect(edited('chroming-up', (e) => (e.sealed!.contents = 77))).toBe('');
    expect(edited('six-pack', (e) => (e.sealed!.builder = '0-x'))).toBe('');
  });
  it('fails what does not agree', () => {
    expect(edited('prerelease', (e) => delete e.sealed)).toContain('event-901.json: a prerelease event without its sealed block');
    expect(edited('prerelease', (e) => ((e.sealed as { blankEddies?: string }).blankEddies = 'firstTurn'))).toContain('its sealed block does not read');
    expect(edited('six-pack', (e) => delete e.sealed!.blankEddies)).toContain('its sealed block does not read');
    expect(edited('six-pack', (e) => delete (e.manifest as { playFormat?: string }).playFormat)).toContain('its manifest does not name the format six-pack');
    expect(edited('six-pack', (e) => ((e.manifest as { playFormat?: string }).playFormat = 'prerelease'))).toContain('its manifest names the format "prerelease", the event "six-pack"');
    expect(edited('six-pack', (e) => (e.custom = true))).toContain('a sealed event is plain Swiss');
    expect(edited('six-pack', (e) => ((e.config as unknown as Record<string, unknown>).players = 8))).toContain('its config has players');
    expect(edited('six-pack', (e) => (e.config!.rounds = 4))).toContain('3 Swiss rounds recorded, 4 planned');
    expect(edited('six-pack', (e) => (e.config!.top = 0))).toContain('its bracket is not the top 0');
    expect(edited('six-pack', (e) => (e.config!.bestOf = 5))).toContain('config: A match is best of 1 or best of 3.');
    expect(edited('six-pack', (e) => (e.sealed!.players['Player 1']!.pool = '0'.repeat(16)))).toContain('Player 1: its packs do not open to the stored pool');
    expect(edited('six-pack', (e) => e.standings.push({ ...e.standings[0]! }))).toContain('its standings do not list each player once');
    expect(edited('six-pack', (e) => (e.rounds[0]!.matches[0]!.a = 'Nobody'))).toContain('matches name players without a deck: Nobody');
    // a card that was not opened, a deck that is not legal, a list the builder did not build
    expect(edited('six-pack', (e) => (e.decks['Player 1']!.main[0] = 'yorinobu_arasaka_steel_dragon'))).toMatch(/Player 1/);
    expect(edited('six-pack', (e) => e.decks['Player 1']!.main.splice(0, 1))).toContain('Player 1\'s deck: Main deck must be at least 30 cards');
    expect(edited('six-pack', (e) => e.decks['Player 2']!.main.reverse())).toContain('is not what this deck builder');
    expect(edited('chroming-up', (e) => e.sealed!.players['Player 1']!.earlier![1]!.main.push('gorilla_arms', 'gorilla_arms', 'gorilla_arms', 'gorilla_arms', 'gorilla_arms', 'gorilla_arms'))).toContain("Player 1's deck after round 1: ");
    expect(edited('chroming-up', (e) => (e.sealed!.players['Player 1']!.earlier![1]!.until = 3))).toContain('Player 1: earlier decks until round 1, 3, packs opened after round 1, 2');
    // names
    expect(
      edited('prerelease', (e) => {
        const { 'Player 1': first, ...rest } = e.decks;
        e.decks = { Bob: first!, ...rest };
        const { 'Player 1': p, ...others } = e.sealed!.players;
        e.sealed!.players = { Bob: p!, ...others };
      }),
    ).toContain('its players are not Player 1 to Player 5');
    // a constructed event (or a rating run) with a sealed block
    const { playFormat: _f, ...open } = stored(good.prerelease);
    expect(fails(open as unknown as RecordedEvent)).toContain('it carries a sealed block, but it is not a sealed event');
    expect(sealedEventProblems({ id: 'run-1', sealed: {} })).toEqual(['it carries a sealed block, but it is not a sealed event (playFormat)']);
    expect(sealedEventProblems({ id: 3, manifest: { playFormat: 'six-pack' } })).toEqual(['its manifest names the format "six-pack", the event none']);
  });
});

describe('the command line’s flags', () => {
  it('--sealed takes its own options and refuses the constructed ones', () => {
    const f = (o: object = {}, argv: string[] = []) => sealedFromFlags({ format: 'six-pack', rounds: 'auto', argv, ...o });
    expect(f()).toEqual(sealedDefaults('six-pack'));
    expect(f({ players: 16, rounds: '4', bo: 1, top: 8 })).toEqual({ format: 'six-pack', players: 16, rounds: 4, bestOf: 1, top: 8 });
    expect(() => f({ bo: 5 })).toThrow(ArgError);
    expect(() => f({ players: 99 })).toThrow('2 to 64 players');
    for (const flag of ['field', 'entrants', 'format', 'preset', 'day2-points', 'day2-rounds', 'pair', 'cut-seeds', 'bracket-bo', 'bracket', 'matches', 'times', 'mirror', 'groups', 'advance', 'game1', 'next', 'allow-same-lists'])
      for (const argv of [[`--${flag}`, 'x'], [`--${flag}=x`]]) expect(() => f({}, argv)).toThrow(`--sealed takes no --${flag}`);
    expect(() => f({}, ['--bot', 'hard', '--out', 'x', '--record=false', '--start', '3', '--force', '--threads', '4', '--events', '2'])).not.toThrow();
    expect(flagsGiven(['--field=a', 'x', '--pair', '-h'])).toEqual(['field', 'pair']);
  });
});

describe('small facts', () => {
  it('a list in short', () => {
    const f = listFacts({ legends: ['a'], main: ['gorilla_arms', 'gorilla_arms', 'nope'] });
    expect([f.cards, f.gear, f.units, f.programs, f.colors.length, f.legends]).toEqual([3, 2, 0, 0, 1, ['a']]);
    expect(listFacts({ legends: [], main: [] }).averageCost).toBe(0);
  });
  it('the builder’s version names its rules and its weights', () => {
    expect(buildVersion()).toMatch(/^1-[0-9a-f]{16}$/);
    expect(buildVersion({ ...{ from: { bot: 'x', simVersion: 1, games: 1, contents: 1 }, sellBest: 1, sellCurve: 1, costFrom: 1, costCurve: 1, missingLegend: [0, 0, 0, 0], cards: {} } })).not.toBe(buildVersion());
  });
});
