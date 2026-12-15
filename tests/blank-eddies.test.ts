// MOD-3 (docs/ROADMAP3.md wave 5): decks with fewer than 3 Legends. GameOptions.blankEddies (tournament rules D.2.2 to
// D.2.4): each missing Legend is a blank Eddie, at the beginning of the player's first turn or before opening hands; the
// player going first starts their first main phase with one source ready. Constructed games are the game corpus's
// business (tests/game-corpus.test.ts); here: the cases, hidden information, and whole sealed games on every tier.
import { describe, expect, it } from 'vitest';
import { CARDS, CARD_BY_ID } from '../src/engine/cards';
import { validateDeck } from '../src/engine/deck';
import { Game, type GameOptions } from '../src/engine/engine';
import { hideInfo } from '../src/ai/heuristic';
import { makeTierBot } from '../src/ai/tiers';
import { hiddenAliases, viewFor } from '../src/net/view';
import { stateHash } from '../src/lib/stateHash';
import { seededRandom } from '../src/lib/ratingModel';
import { SIM_VERSION } from '../src/lib/tournament';
import type { Agent, Decision, DeckList, GameState, PlayerId } from '../src/engine/types';

const LEGENDS = ['dexter_deshawn_off_the_grid', 'v_streetkid', 'royce_psycho_on_the_edge'];
const TIMINGS = ['firstTurn', 'beforeHands'] as const;
/** 30 different-looking cards: the deck's order can be told apart. */
const plain = CARDS.filter((c) => c.type === 'Unit').map((c) => c.id).slice(0, 30);
const deck = (name: string, legends: number): DeckList => ({ name, legends: LEGENDS.slice(0, legends), main: plain, sideboard: [] });

/** Stops the game at the first main-phase decision of `seat` (a reaction or a mulligan answers "no"). */
class Stop extends Error {}
function stopper(seat: PlayerId, seen: Decision[] = []): [Agent, Agent] {
  const at = (p: PlayerId): Agent => ({
    name: `seat ${p}`,
    confirmsEndTurn: true, // asked even when the only action is to pass
    decide: async (_g, d) => {
      seen.push(d);
      if (d.kind === 'action') {
        if (p === seat) throw new Stop();
        return [d.options.findIndex((o) => o.action?.type === 'pass')];
      }
      if (d.kind === 'reaction') return [d.options.findIndex((o) => o.action === undefined || (o.action as { type: string }).type === 'endReact')];
      return [d.kind === 'yesno' ? 1 : 0];
    },
  });
  return [at(0), at(1)];
}
async function firstMain(decks: [DeckList, DeckList], seat: PlayerId, opts: GameOptions): Promise<Game> {
  const g = Game.create(decks, stopper(seat), { seed: 5, log: true, ...opts });
  await g.run().catch((e) => {
    if (!(e instanceof Stop)) throw e;
  });
  expect(g.s.active).toBe(seat);
  expect(g.s.phase).toBe('main');
  return g;
}
const sources = (g: Game, p: PlayerId) => ({
  legends: g.P(p).legends.map((u) => (g.c(u).spent ? 'spent' : 'ready')).join(' '),
  eddies: g.P(p).eddies.map((u) => (g.c(u).spent ? 'spent' : 'ready')).join(' '),
});

/** What is ready at the start of each player's first main phase (the table in game/zones.ts addBlankEddies). */
const CASES: [legends: number, seat: 'first' | 'second', legends: string, eddies: string][] = [
  [3, 'first', 'spent spent ready', ''],
  [2, 'first', 'spent ready', 'spent'],
  [1, 'first', 'ready', 'spent spent'],
  [0, 'first', '', 'spent spent ready'],
  [3, 'second', 'ready ready ready', ''],
  [2, 'second', 'ready ready', 'ready'],
  [1, 'second', 'ready', 'ready ready'],
  [0, 'second', '', 'ready ready ready'],
];

describe('what is ready at the start of the first main phase', () => {
  for (const timing of TIMINGS)
    for (const [n, who, legends, eddies] of CASES)
      it(`${timing}: ${n} Legends, going ${who}`, async () => {
        for (const first of [0, 1] as PlayerId[]) {
          const seat = (who === 'first' ? first : 1 - first) as PlayerId;
          const decks: [DeckList, DeckList] = [deck('A', 3), deck('B', 3)];
          decks[seat] = deck('Short', n);
          const g = await firstMain(decks, seat, { first, blankEddies: timing });
          expect(sources(g, seat)).toEqual({ legends, eddies });
          expect(g.available(seat)).toBe(who === 'first' ? 1 : 3);
          // 6 cards and the draw for the turn, the rest in the deck
          expect([g.P(seat).hand.length, g.P(seat).deck.length]).toEqual([7, 30 - 7 - (3 - n)]);
          expect('blankEddies' in g.s).toBe(timing === 'firstTurn' && n < 3 && who === 'first');
          expect(sources(g, (1 - seat) as PlayerId).eddies).toBe('');
        }
      });

  it('the first player readies everything on their next turn', async () => {
    for (const blankEddies of TIMINGS) {
      const g = await firstMain([deck('A', 1), deck('B', 0)], 0, { first: 0, blankEddies });
      expect(sources(g, 0)).toEqual({ legends: 'ready', eddies: 'spent spent' });
      let turn = 1;
      g.agents = stopper(0).map((a, p) => ({ name: a.name, confirmsEndTurn: true, decide: async (x: Game, d: Decision) => (d.kind === 'action' && p === 0 && x.s.turn < 3 ? [d.options.findIndex((o) => o.action?.type === 'pass')] : a.decide(x, d)) })) as [Agent, Agent];
      await g.resume().catch((e) => {
        if (!(e instanceof Stop)) throw e;
      });
      turn = g.s.turn;
      expect(turn).toBe(3);
      expect(sources(g, 0)).toEqual({ legends: 'ready', eddies: 'ready ready' });
      expect(sources(g, 1).eddies).toBe('ready ready ready');
      expect('blankEddies' in g.s).toBe(false);
    }
  });

  it('timing: at the first turn the Eddies come after the hands (and the mulligan), before the draw; else before the hands', () => {
    const make = (blankEddies?: 'firstTurn' | 'beforeHands') => Game.create([deck('A', 1), deck('B', 2)], stopper(0), { seed: 9, first: 0, blankEddies });
    const none = make();
    const top = (g: Game, p: PlayerId) => [...g.P(p).hand, ...g.P(p).deck];
    const before = make('beforeHands');
    // the two top cards of the first player's deck are Eddies, then the hand is the next six
    expect(before.P(0).eddies).toEqual(top(none, 0).slice(0, 2));
    expect(before.P(0).hand).toEqual(top(none, 0).slice(2, 8));
    expect(before.P(1).eddies).toEqual(top(none, 1).slice(0, 1));
    const first = make('firstTurn');
    expect(first.P(0).hand).toEqual(none.P(0).hand);
    expect([first.P(0).eddies, first.P(1).eddies]).toEqual([[], []]);
  });
  it('at the first turn: the top card becomes the Eddie and the next one is drawn; the rival has none before their own turn', async () => {
    const made = Game.create([deck('A', 1), deck('B', 2)], stopper(0), { seed: 5, first: 0, blankEddies: 'firstTurn' });
    const order = [...made.P(0).deck];
    const g = await firstMain([deck('A', 1), deck('B', 2)], 0, { first: 0, blankEddies: 'firstTurn' });
    expect(g.P(0).eddies).toEqual(order.slice(0, 2));
    expect(g.P(0).hand.at(-1)).toBe(order[2]);
    expect(g.available(1)).toBe(2);
    const b = await firstMain([deck('A', 1), deck('B', 2)], 0, { first: 0, blankEddies: 'beforeHands' });
    expect(b.available(1)).toBe(3);
    expect(g.s.log.map((l) => l.text)).toContain('adds 2 blank Eddies from the top of their deck (1 of 3 Legends)');
  });
});

describe('without the option', () => {
  it('a deck with 0 to 2 Legends is dealt without a crash and gets no Eddies', async () => {
    for (const n of [0, 1, 2]) {
      const g = await firstMain([deck('A', n), deck('B', 3)], 0, { first: 0 });
      expect(sources(g, 0)).toEqual({ legends: Array(n).fill('spent').join(' '), eddies: '' });
      expect('blankEddies' in g.s).toBe(false);
    }
  });
  it('with 3 Legends on both sides the option changes nothing at all', async () => {
    const final = async (blankEddies?: 'firstTurn' | 'beforeHands') => {
      const g = Game.create([deck('A', 3), deck('B', 3)], [makeTierBot('easy', 1), makeTierBot('easy', 2)], { seed: 3, first: 0, ...(blankEddies ? { blankEddies } : {}) });
      const dealt = JSON.stringify(g.s);
      return [dealt, JSON.stringify(await g.run())];
    };
    const want = await final();
    expect(await final('firstTurn')).toEqual(want);
    expect(await final('beforeHands')).toEqual(want);
  });
  // 14 since 2026-12-09 for Hard's CPF settings, 15 since 2026-12-14 for Hard's modeFix, 16 since 2026-12-15 for Hard's
  // D6W3 (src/lib/tournament.ts), not for anything here
  it('constructed play is unchanged, so the simulator version is', () => expect(SIM_VERSION).toBe(16));
});

describe('a blank Eddie is unknown to everyone', () => {
  const ids = (g: Game, us: number[]) => us.map((u) => g.c(u).defId);
  const sorted = (xs: string[]) => [...xs].sort();
  it('hideInfo re-deals it with its owner’s unseen cards, for both seats, and leaves every seen card', async () => {
    const g = await firstMain([deck('A', 0), deck('B', 0)], 1, { first: 0, blankEddies: 'beforeHands' });
    const moved = [0, 0];
    const seenAs = new Set<string>();
    for (let k = 1; k <= 40; k++)
      for (const viewer of [0, 1] as PlayerId[]) {
        const r = (1 - viewer) as PlayerId;
        const cg = g.clone(stopper(0));
        cg.s.rng = k * 7919;
        hideInfo(cg, viewer);
        // the viewer's own hand, and every uid but the rival's re-dealt hand and the decks, stays
        expect(ids(cg, cg.P(viewer).hand)).toEqual(ids(g, g.P(viewer).hand));
        for (const p of [0, 1] as PlayerId[]) {
          expect(cg.P(p).eddies).toEqual(g.P(p).eddies);
          expect(cg.P(p).eddies.map((u) => cg.c(u).spent)).toEqual(g.P(p).eddies.map((u) => g.c(u).spent));
          if (ids(cg, cg.P(p).eddies).join() !== ids(g, g.P(p).eddies).join()) moved[viewer]!++;
          for (const id of ids(cg, cg.P(p).eddies)) seenAs.add(id);
          expect(sorted(Object.values(cg.s.cards).filter((c) => c.owner === p).map((c) => c.defId))).toEqual(sorted(Object.values(g.s.cards).filter((c) => c.owner === p).map((c) => c.defId)));
        }
        // the viewer never holds an Eddie's world-card it has in hand (own unseen = deck + Eddies)
        expect(sorted([...ids(cg, cg.P(viewer).deck), ...ids(cg, cg.P(viewer).eddies)])).toEqual(sorted([...ids(g, g.P(viewer).deck), ...ids(g, g.P(viewer).eddies)]));
        expect(cg.P(r).hand.length).toBe(g.P(r).hand.length);
      }
    expect(moved[0]).toBeGreaterThan(70);
    expect(moved[1]).toBeGreaterThan(70);
    expect(seenAs.size).toBeGreaterThan(25); // any of the owner's unseen cards
  });
  it('with no blank Eddie hideInfo draws the random numbers it always drew', async () => {
    const g = await firstMain([deck('A', 3), deck('B', 3)], 0, { first: 0 });
    const a = g.clone(stopper(0));
    hideInfo(a, 0);
    const sold = g.clone(stopper(0));
    sold.move(sold.P(0).deck.at(-1)!, 'eddies', { controller: 0, faceUp: false }); // an ordinary Eddie is not re-dealt
    const id = sold.c(sold.P(0).eddies[0]!).defId;
    hideInfo(sold, 1);
    expect(sold.c(sold.P(0).eddies[0]!).defId).toBe(id);
    expect('blank' in sold.c(sold.P(0).eddies[0]!)).toBe(false);
    expect(Object.values(a.s.cards).some((c) => 'blank' in c)).toBe(false);
  });
  it('the online view shows neither seat which card it is, nor that the option was used', async () => {
    const g = await firstMain([deck('A', 1), deck('B', 1)], 0, { first: 0, blankEddies: 'firstTurn' });
    for (const seat of [0, 1] as PlayerId[]) {
      const v = viewFor(g.s, seat);
      const alias = hiddenAliases(g.s, seat);
      for (const u of g.P(0).eddies) {
        const stand = v.cards[alias.get(u)!]!;
        expect(CARD_BY_ID[stand.defId]?.id ?? 'hidden').toBe('hidden');
        expect('blank' in stand).toBe(false);
        expect(stand.spent).toBe(true);
        expect(v.cards[u]).toBeUndefined();
      }
      expect('blankEddies' in v).toBe(false);
      expect(v.players[seat === 0 ? 0 : 1].eddies.length).toBe(2);
    }
  });
  it('clones and probe copies carry the pending rule and the marks, with the same hash', async () => {
    const g = await firstMain([deck('A', 1), deck('B', 1)], 0, { first: 0, blankEddies: 'firstTurn' });
    expect(g.s.blankEddies).toBe('firstTurn');
    for (const copy of [g.clone(stopper(0), { keepLog: true }), g.probeCopy()]) {
      expect(copy.s.blankEddies).toBe('firstTurn');
      expect(copy.P(0).eddies.map((u) => copy.c(u).blank)).toEqual([true, true]);
      copy.s.log = g.s.log;
      expect(stateHash(copy.s)).toBe(stateHash({ ...g.s, trace: copy.s.trace }));
    }
    // a play-out from turn 1 gives the rival their Eddies on turn 2
    const cg = g.clone(stopper(1));
    await cg.resume().catch((e) => {
      if (!(e instanceof Stop)) throw e;
    });
    expect([cg.s.turn, cg.P(1).eddies.length, g.P(1).eddies.length]).toEqual([2, 2, 0]);
  });
});

// ---------------------------------------------------------------- whole games

const MAIN = CARDS.filter((c) => c.type !== 'Legend');
const ALL_LEGENDS = CARDS.filter((c) => c.type === 'Legend');
/** A random legal sealed deck: 30 cards of three colours, up to about five copies of one, and n Legends of different names. */
function sealedDeck(name: string, n: number, seed: number): DeckList {
  const r = seededRandom(seed);
  const pick = <T,>(xs: T[]) => xs[Math.floor(r() * xs.length)]!;
  const colors = ['Red', 'Blue', 'Green', 'Yellow'].filter((_, i) => i !== seed % 4);
  const kinds = Array.from({ length: 14 }, () => pick(MAIN.filter((c) => colors.includes(c.color))).id);
  const legends: string[] = [];
  while (legends.length < n) {
    const c = pick(ALL_LEGENDS);
    if (!legends.some((id) => CARD_BY_ID[id]!.name === c.name)) legends.push(c.id);
  }
  return { name, legends, main: Array.from({ length: 30 }, () => pick(kinds)), sideboard: [] };
}
/** Every card in exactly the place it says it is in, once, and the same cards as at the start. */
function checkState(s: GameState, owned: string) {
  const seen = new Map<number, number>();
  const note = (u: number) => seen.set(u, (seen.get(u) ?? 0) + 1);
  for (const P of s.players)
    for (const zone of ['deck', 'hand', 'field', 'legends', 'eddies', 'trash', 'removed'] as const)
      for (const u of P[zone]) {
        note(u);
        const c = s.cards[u]!;
        if (c.zone !== zone) throw new Error(`card ${u} is in the ${zone} list but says ${c.zone}`);
        if ((zone === 'field' || zone === 'legends' || zone === 'eddies' ? c.controller : c.owner) !== P.id) throw new Error(`card ${u} is in the wrong player's ${zone}`);
        if (zone === 'eddies' && c.faceUp) throw new Error(`Eddie ${u} is face up`);
      }
  for (const c of Object.values(s.cards)) {
    for (const u of c.gear) note(u);
    const k = seen.get(c.uid) ?? 0;
    if (c.zone !== 'limbo' && c.host === null && k !== 1) throw new Error(`card ${c.uid} (${c.defId}, ${c.zone}) is in ${k} places`);
    if (k > 1) throw new Error(`card ${c.uid} is in ${k} places`);
  }
  if (cardsOf(s) !== owned) throw new Error('the cards of a seat changed');
}
const cardsOf = (s: GameState) =>
  Object.values(s.cards)
    .map((c) => `${c.owner}:${c.defId}`)
    .sort()
    .join();

async function play(tier: string, pair: [number, number], seed: number, timing: 'firstTurn' | 'beforeHands') {
  const decks: [DeckList, DeckList] = [sealedDeck('A', pair[0], seed * 2), sealedDeck('B', pair[1], seed * 2 + 1)];
  for (const d of decks) expect(validateDeck(d, 'six-pack')).toEqual([]);
  let owned = '';
  let checked = 0;
  const watch = (a: Agent): Agent =>
    new Proxy(a, {
      get: (t, k) =>
        k === 'decide'
          ? async (g: Game, d: Decision) => {
              checkState(g.s, owned);
              checked++;
              return t.decide(g, d);
            }
          : Reflect.get(t, k, t),
    });
  const g = Game.create(decks, [watch(makeTierBot(tier, seed)), watch(makeTierBot(tier, seed + 7777))], { seed, first: (seed % 2) as PlayerId, blankEddies: timing });
  owned = cardsOf(g.s);
  const s = await g.run();
  checkState(s, owned);
  expect(checked).toBeGreaterThan(10);
  expect(s.winner).not.toBeNull();
  expect(s.turn).toBeLessThanOrEqual(s.maxTurns);
  // every Legend missing was one Eddie, and no deck of 30 reaches the turn limit: it runs out of cards first (8.6.4.1)
  const blanks = (p: PlayerId) => Object.values(s.cards).filter((c) => c.owner === p && c.blank).length;
  expect([blanks(0), s.turn > 1 ? blanks(1) : 3 - pair[1]]).toEqual([3 - pair[0], 3 - pair[1]]);
  expect(s.winReason).not.toBe('turn limit reached');
  return s;
}
const PAIRS: [number, number][] = [
  [0, 0],
  [1, 1],
  [2, 2],
  [0, 3],
  [3, 1],
  [2, 0],
  [1, 2],
  [0, 1],
];

describe('sealed games with 0 to 2 Legends finish, with every card where it says it is', () => {
  for (const [tier, rounds] of [
    ['easy', 2],
    ['medium', 2],
  ] as const)
    for (const timing of TIMINGS)
      it(`${tier}, ${timing}`, async () => {
        for (let k = 0; k < rounds; k++) for (const [i, pair] of PAIRS.entries()) await play(tier, pair, 100 * (k + 1) + i, timing);
      }, 120_000);
  for (const [i, pair] of PAIRS.entries())
    it(`hard, ${pair[0]} Legends against ${pair[1]}`, async () => {
      await play('hard', pair, 300 + i, TIMINGS[i % 2]!);
    }, 60_000);

  it('the same seed gives the same game', async () => {
    for (const [tier, pair, seed] of [['easy', [0, 2], 7], ['medium', [1, 0], 8], ['hard', [2, 0], 9]] as const) {
      const a = await play(tier, [...pair], seed, 'firstTurn');
      const b = await play(tier, [...pair], seed, 'firstTurn');
      expect(stateHash(b)).toBe(stateHash(a));
    }
  }, 60_000);

  it('a 30-card deck that is never attacked runs out of cards: the player who must draw from an empty deck loses', async () => {
    const pass: Agent = {
      name: 'pass',
      decide: async (_g, d) => {
        const i = d.options.findIndex((o) => o.action?.type === 'pass');
        return [d.kind === 'yesno' ? 1 : Math.max(0, i)];
      },
    };
    for (const blankEddies of TIMINGS) {
      const g = Game.create([deck('A', 0), deck('B', 0)], [pass, pass], { seed: 4, first: 0, blankEddies });
      // no one ever holds 7 Gigs: give the seat about to start its dice back
      g.onUpdate = () => {
        for (const p of [0, 1] as PlayerId[]) if (g.P(p).gigs.length > 5) g.P(p).gigs.splice(5);
      };
      const s = await g.run();
      // 30 cards, 3 Eddies, 6 in hand: 21 draws, so the first player's 22nd turn
      expect(s.turn).toBe(43);
      expect(s.winner).toBe(1);
      expect(s.winReason).toContain('had to draw from an empty deck');
    }
  });
});
