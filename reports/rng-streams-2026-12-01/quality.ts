// generator quality and no-peeking of one arm (RULE.md, decision 4 and 5); prints JSON. Bundled and run by quality.mjs.
import fs from 'node:fs';
import { Game } from './src/engine/engine';
import * as R from './src/engine/rng';
import { makeTierBot } from './src/ai/tiers';
import { hideInfo } from './src/ai/heuristic';
const RR: any = R;
const roll = (s: any, gig: any) => (RR.rollDie ? RR.rollDie(s, gig) : 1 + R.randInt(s, gig.sides));
const mull = (g: any, p: any) => (RR.shuffleFor ? RR.shuffleFor(g.s, p, 'mulligan', g.P(p).deck) : R.shuffleInPlace(g.s, g.P(p).deck));
const order = (g: any, p: any, a: any[]) => (RR.shuffleFor ? RR.shuffleFor(g.s, p, 'order', a) : R.shuffleInPlace(g.s, a));
const C = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const N = +process.argv[3];
const GAMES = +process.argv[4];
const A = C.decks[0].deck;
const B = C.opponents[0];
/** two-sided normal p (asymptotic for large z) */
const erfcP = (z: number) => {
  const x = Math.abs(z) / Math.SQRT2;
  const t = 1 / (1 + 0.3275911 * x);
  return ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x);
};
const chiP = (x: number, k: number) => {
  const z = ((x / k) ** (1 / 3) - (1 - 2 / (9 * k))) / Math.sqrt(2 / (9 * k));
  return z > 0 ? erfcP(z) / 2 : 1 - erfcP(z) / 2;
};
const tests: { name: string; p: number; stat: number }[] = [];
const agent: any = { name: 'x', decide: async () => [0] };
const cols: Record<string, Float64Array> = {};
const col = (k: string) => (cols[k] ??= new Float64Array(N));
const chi: Record<string, number[]> = {};
const hit = (k: string, size: number, v: number) => {
  (chi[k] ??= new Array(size).fill(0))[v]++;
};
for (let i = 0; i < N; i++) {
  const g: any = Game.create([A, B], [agent, agent], { seed: 20_000_000 + i, first: (i % 2) as 0 | 1, log: false });
  for (const p of [0, 1]) {
    const P = g.P(p);
    const all = [...P.hand, ...P.deck];
    const n = all.length;
    const u0 = Math.min(...all);
    hit(`first card p${p}`, n, all[0] - u0);
    hit(`last card p${p}`, n, all[n - 1] - u0);
    hit(`card 1's place p${p}`, n, all.indexOf(u0));
    col(`card 1's place p${p}`)[i] = all.indexOf(u0);
    col(`card 2's place p${p}`)[i] = all.indexOf(u0 + 1);
    const l0 = Math.min(...P.legends);
    hit(`first Legend p${p}`, 3, P.legends[0] - l0);
    col(`Legend p${p}`)[i] = P.legends[0] - l0;
    P.deck.push(...P.hand.splice(0));
    mull(g, p);
    hit(`first card after a mulligan p${p}`, n, P.deck[0] - u0);
    // of the sorted list the shuffle started from, not of the opening order, so that a relation to the opening shows
    col(`mulligan: card 1's place p${p}`)[i] = P.deck.indexOf(u0);
    const o = order(g, p, [0, 1, 2, 3]);
    hit(`first of a reorder p${p}`, 4, o[0]);
    col(`reorder p${p}`)[i] = o.indexOf(0);
    col(`second reorder p${p}`)[i] = order(g, p, [0, 1, 2, 3]).indexOf(0);
  }
  for (const r of [0, 1])
    for (const id of Object.keys(g.s.gigs)) {
      const gig = g.s.gigs[id];
      const v = roll(g.s, gig);
      hit(`die ${id} (d${gig.sides}) roll ${r + 1}`, gig.sides, v - 1);
      col(`die ${id} roll ${r + 1}`)[i] = v;
    }
}
for (const [k, c] of Object.entries(chi)) {
  const n = c.reduce((a, b) => a + b, 0);
  const e = n / c.length;
  const x = c.reduce((a, b) => a + (b - e) ** 2 / e, 0);
  tests.push({ name: 'uniform: ' + k, stat: x / (c.length - 1), p: chiP(x, c.length - 1) });
}
const names = Object.keys(cols);
const z: Record<string, Float64Array> = {};
for (const k of names) {
  const a = cols[k];
  let m = 0;
  let v = 0;
  for (const x of a) m += x;
  m /= N;
  for (const x of a) v += (x - m) ** 2;
  const sd = Math.sqrt(v / N);
  z[k] = a.map((x) => (x - m) / sd);
}
const corr = (a: Float64Array, b: Float64Array, lag: number) => {
  let s = 0;
  const n = N - lag;
  for (let i = 0; i < n; i++) s += a[i] * b[i + lag];
  return s / Math.sqrt(n);
};
for (let a = 0; a < names.length; a++)
  for (let b = a + 1; b < names.length; b++) {
    // two cards of one shuffle are a permutation (never in the same place): their small true correlation is not a fault
    if (/^card 1/.test(names[a]) && /^card 2/.test(names[b]) && names[a].slice(-2) === names[b].slice(-2)) continue;
    const r = corr(z[names[a]], z[names[b]], 0);
    tests.push({ name: `same game: ${names[a]} ~ ${names[b]}`, stat: r, p: erfcP(r) });
  }
for (const k of names)
  for (const lag of [1, 2, 7, 14]) {
    const r = corr(z[k], z[k], lag);
    tests.push({ name: `seed+${lag}: ${k}`, stat: r, p: erfcP(r) });
  }
for (const a of names)
  for (const b of names)
    if (a !== b) {
      const r = corr(z[a], z[b], 1);
      tests.push({ name: `seed+1 cross: ${a} ~ ${b}`, stat: r, p: erfcP(r) });
    }
tests.sort((a, b) => a.p - b.p);

// No peeking: in real Medium games, at the first main decision of each turn, the copy a bot would look ahead in
// (clone + hideInfo) against an unhidden clone of the real game.
let nD = 0, obs = 0, exp = 0, varD = 0, nT = 0, obsT = 0, expT = 0, sp = 0, nS = 0, nW = 0, sameW = 0, expW = 0;
const cl: number[][] = [[], [], []];
for (let i = 0; i < GAMES; i++) {
  const b = [obs - exp, obsT - expT, sp];
  const last = new Set<number>();
  const prevRolls: Record<string, number> = {};
  const inner: any[] = [makeTierBot('medium', 1000 + i), makeTierBot('medium', 8777 + i)];
  const wrap = (p: 0 | 1) => ({
    name: 'w',
    decide: async (g: any, d: any) => {
      if (d.kind === 'action' && !last.has(g.s.turn) && !g.pending.length) {
        last.add(g.s.turn);
        const c = g.clone([agent, agent]);
        hideInfo(c, p);
        const r = g.clone([agent, agent]);
        for (const q of [0, 1] as const) {
          for (const id of g.P(q).fixer) {
            const x = r.clone([agent, agent]);
            const y = c.clone([agent, agent]);
            const s = g.s.gigs[id].sides;
            nD++;
            exp += 1 / s;
            varD += (1 / s) * (1 - 1 / s);
            const inCopy = roll(y.s, y.s.gigs[id]);
            if (roll(x.s, x.s.gigs[id]) === inCopy) obs++;
            // are the copies' worlds new every turn? the same die's next roll in the copy of the turn before
            if (prevRolls[id] !== undefined) {
              nW++;
              expW += 1 / s;
              if (prevRolls[id] === inCopy) sameW++;
            }
            prevRolls[id] = inCopy;
          }
          const real = r.P(q).deck as number[];
          const copy = c.P(q).deck as number[];
          if (real.length > 3) {
            nT++;
            expT += 1 / (q === p ? real.length : real.length + r.P(q).hand.length - (r.P(q).shown?.length ?? 0));
            if (real[0] === copy[0]) obsT++;
            const common = real.filter((u) => copy.includes(u));
            const there = copy.filter((u) => common.includes(u));
            const m = (common.length - 1) / 2;
            let num = 0;
            let den = 0;
            common.forEach((u, k) => {
              num += (k - m) * (there.indexOf(u) - m);
              den += (k - m) ** 2;
            });
            if (common.length > 3) {
              sp += (num / den) * Math.sqrt(common.length - 1);
              nS++;
            }
          }
        }
      }
      return inner[p].decide(g, d);
    },
  });
  const g: any = Game.create([C.decks[i % 8].deck, C.opponents[i % 7]], [wrap(0), wrap(1)] as any, { seed: 43_000_000 + i, first: (i % 2) as 0 | 1, log: false });
  await g.run();
  cl[0].push(obs - exp - b[0]);
  cl[1].push(obsT - expT - b[1]);
  cl[2].push(sp - b[2]);
}
// z by game (the dice of one copy share numbers, so single comparisons are not independent)
const zc = (a: number[]) => a.reduce((x, y) => x + y, 0) / Math.sqrt(a.reduce((x, y) => x + y * y, 0));
const peek = {
  dice: { n: nD, agree: obs / nD, chance: exp / nD, z: zc(cl[0]) },
  topCard: { n: nT, agree: obsT / nT, chance: expT / nT, z: zc(cl[1]) },
  deckOrder: { n: nS, z: zc(cl[2]), meanRho: sp / nS },
  copyDieSameAsLastTurns: { n: nW, agree: sameW / nW, chance: expW / nW },
};
console.log(JSON.stringify({ seeds: N, games: GAMES, tests: tests.length, bar: 0.001 / tests.length, failed: tests.filter((t) => t.p < 0.001 / tests.length).length, worst: tests.slice(0, 6), under01: tests.filter((t) => t.p < 0.01).length / tests.length, peek }, null, 1));
