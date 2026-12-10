// Research options of 2026-12-09 (match memory, informed re-deal, one turn ahead with draw odds): opt-in, off by default.
import { describe, expect, it } from 'vitest';
import { Game } from '../src/engine/engine';
import type { Agent, DeckList, PlayerId } from '../src/engine/types';
import { HeuristicAgent, hideInfo } from '../src/ai/heuristic';
import { emptyMemory, memoryPrior, observeGame } from '../src/ai/matchMemory';
import { stateHash } from '../src/lib/stateHash';
import { loadLibrary } from '../scripts/lib-node';
import { gameDeck } from '../src/lib/tournament';

const lib = loadLibrary();
const deck = (file: string): DeckList => gameDeck({ ...lib.find((d) => d.file === file)!.deck, name: file });
const X = deck('meta-rrg-dexter-midrange.txt');
const Y = deck('meta-bbg-cunningham-econ.txt');
const medium = (seed: number, o: ConstructorParameters<typeof HeuristicAgent>[0] = {}) => new HeuristicAgent({ noise: 0.15, seed, ...o });

async function play(seed: number, agents: [Agent, Agent], trace = true) {
  const g = Game.create([X, Y], agents, { seed, first: 0, log: false, trace });
  return g.run();
}

describe('match memory (observeGame)', () => {
  it('needs a traced game', async () => {
    const s = await play(11, [medium(11), medium(11 + 7777)], false);
    expect(() => observeGame(s, 0)).toThrow(/traced/);
  });

  it('holds only cards the viewer saw: public trace events of the rival or rival cards in public zones', async () => {
    for (const seed of [21, 22]) {
      const s = await play(seed, [medium(seed), medium(seed + 7777)]);
      for (const viewer of [0, 1] as PlayerId[]) {
        const r = 1 - viewer;
        const m = observeGame(s, viewer);
        expect(m.games).toBe(1);
        const pub = new Set<string>();
        for (const e of s.trace!) if (e.p === r && e.id && ['play', 'sell', 'call', 'solo', 'legend'].includes(e.k)) pub.add(e.id);
        for (const c of Object.values(s.cards)) if (c.owner === r && (c.zone === 'trash' || c.zone === 'field' || ((c.zone === 'legends' || c.zone === 'removed') && c.faceUp))) pub.add(c.defId);
        expect(Object.keys(m.seen).sort()).toEqual([...pub].sort());
        // a card the rival only drew (never public) is not in the record, unless another copy was public
        const drawnOnly = s.trace!.filter((e) => e.p === r && e.k === 'draw' && e.id && !pub.has(e.id)).map((e) => e.id!);
        for (const id of drawnOnly) expect(m.seen[id]).toBeUndefined();
        for (const id of Object.keys(m.sold)) expect(m.seen[id]).toBe(1);
      }
    }
  });

  it('adds games without changing the record it was given', () => {
    const m0 = { ...emptyMemory(), games: 1, seen: { a: 1 } };
    const fake = { trace: [{ t: 1, p: 1, k: 'sell', id: 'a' }], first: 0, cards: {} } as never;
    const m1 = observeGame(fake, 0, m0);
    expect(m0).toEqual({ ...emptyMemory(), games: 1, seen: { a: 1 } });
    expect(m1).toMatchObject({ games: 2, seen: { a: 2 }, sold: { a: 1 } });
  });

  it('memoryPrior: none for no earlier game or zero weights; else 1 + weight × share', () => {
    expect(memoryPrior(null, 3, 0)).toBeNull();
    expect(memoryPrior(emptyMemory(), 3, 0)).toBeNull();
    const m = { games: 2, seen: { a: 2, b: 1 }, counters: { b: 4 }, sold: {} };
    expect(memoryPrior(m, 0, 0)).toBeNull();
    expect(memoryPrior(m, 3, 0)).toEqual({ a: 4, b: 2.5 });
    expect(memoryPrior(m, 0, 1)).toEqual({ b: 3 });
    // negative weights: a card seen is less likely in hand, never below MIN_PRIOR
    expect(memoryPrior(m, -0.5, 0)).toEqual({ a: 0.5, b: 0.75 });
    expect(memoryPrior(m, -2, 0)).toEqual({ a: 0.05, b: 0.05 });
    expect(memoryPrior({ ...m, sold: { c: 1 } }, 0, 0, 2)).toEqual({ c: 2 });
  });
});

describe('hideInfo with a prior', () => {
  const fresh = (seed: number) => Game.create([X, Y], [medium(1), medium(2)], { seed, first: 0, log: false });
  it('no prior is the old deal exactly', () => {
    for (let seed = 1; seed <= 5; seed++) {
      const a = fresh(seed);
      const b = fresh(seed);
      hideInfo(a, 0);
      hideInfo(b, 0, null);
      expect(stateHash(b.s)).toBe(stateHash(a.s));
    }
  });
  it('a heavy weight on one card puts it in the re-dealt hand far more often; hand sizes and the pool are kept', () => {
    const target = Y.main[0]!;
    let plain = 0;
    let weighted = 0;
    for (let seed = 1; seed <= 60; seed++) {
      const a = fresh(seed);
      const pool = [...a.P(1).hand, ...a.P(1).deck].map((u) => a.c(u).defId).sort();
      const n = a.P(1).hand.length;
      hideInfo(a, 0);
      plain += a.P(1).hand.filter((u) => a.c(u).defId === target).length;
      const b = fresh(seed);
      hideInfo(b, 0, { [target]: 50 });
      weighted += b.P(1).hand.filter((u) => b.c(u).defId === target).length;
      expect(b.P(1).hand.length).toBe(n);
      expect([...b.P(1).hand, ...b.P(1).deck].map((u) => b.c(u).defId).sort()).toEqual(pool);
    }
    expect(weighted).toBeGreaterThan(2 * plain);
  });
});

describe('the options are off by default', () => {
  it('a bot with memSeen / memCounter but no memory plays exactly as without them', async () => {
    const a = await play(31, [medium(31), medium(31 + 7777)]);
    const b = await play(31, [medium(31, { memSeen: 3, memCounter: 2 }), medium(31 + 7777, { memSeen: 3 })]);
    expect(stateHash(b)).toBe(stateHash(a));
  });
  it('tracing a game changes no move', async () => {
    const a = await play(41, [medium(41), medium(41 + 7777)], false);
    const b = await play(41, [medium(41), medium(41 + 7777)], true);
    expect(b.winner).toBe(a.winner);
    expect(stateHash({ ...b, trace: undefined })).toBe(stateHash(a));
  });
  it('drawAhead plays a whole game (a small deep bot)', async () => {
    const s = await play(51, [medium(51, { deep: 2, drawAhead: 2 }), medium(51 + 7777)]);
    expect(s.winner).not.toBeNull();
  }, 120_000);
});
