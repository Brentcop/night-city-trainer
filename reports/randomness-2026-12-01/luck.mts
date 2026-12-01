// Section 5 a and c: how often the stronger deck loses; variance shares; seat; coin checks.
import { games } from './games.mts';
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
const R = process.cwd().split(String.fromCharCode(92)).join('/') + '/';
const imp = (p: string) => import(pathToFileURL(R + p).href);
const { fitRatings, predictPair, seededRandom } = await imp('src/lib/ratingModel.ts');
const { fitShrinkage } = await imp('src/lib/h2hModel.ts');
const F = await imp('src/lib/forecast.ts');
const sg = (x: number) => 1 / (1 + Math.exp(-x));
const toR = (g: any) => ({ a: g.a, b: g.b, first: g.first, s: g.w === 0 ? 1 : g.w === 1 ? 0 : 0.5 });
const P = games.filter((g) => g.sim === 13);
const ev = P.filter((g) => g.kind === 'event');
const rn = P.filter((g) => g.kind === 'run');
console.log('pool', P.length, 'events', ev.length, 'runs', rn.length, 'ties', P.filter((g) => g.w !== 0 && g.w !== 1).length);
const fit = fitRatings(P.map(toR));
const n = fit.names.length;
console.log('fit decks', n, 'h', fit.h.toFixed(4), 'prior', fit.prior.toFixed(4), 'rating sd', Math.sqrt(fit.r.reduce((s: number, x: number) => s + x * x, 0) / n).toFixed(3));
const order = [...fit.r.keys()].sort((i: number, j: number) => fit.r[j] - fit.r[i]);
const bo = (d: number, h: number, k: number) =>
  F.matchOutcomes(sg(d + h), sg(d - h), k)
    .filter((x: any) => x.a > x.b)
    .reduce((s: number, x: any) => s + x.p, 0);
const q = (a0: number[], p: number) => {
  const a = [...a0].sort((x, y) => x - y);
  const k = (a.length - 1) * p;
  const lo = Math.floor(k);
  return a[lo]! + (a[Math.min(lo + 1, a.length - 1)]! - a[lo]!) * (k - lo);
};
const seatAvg = (d: number) => predictPair({ r: [d, 0], h: fit.h }, 0, 1);
const mean = (a: number[]) => a.reduce((s, x) => s + x, 0) / a.length;
const stat = (label: string, set: number[]) => {
  const l1: number[] = [];
  const l3: number[] = [];
  for (let x = 0; x < set.length; x++)
    for (let y = x + 1; y < set.length; y++) {
      const d = Math.abs(fit.r[set[x]!] - fit.r[set[y]!]);
      l1.push(1 - seatAvg(d));
      l3.push(1 - bo(d, fit.h, 3));
    }
  console.log(label, 'pairs', l1.length, 'weaker wins bo1 mean', mean(l1).toFixed(3), 'median', q(l1, 0.5).toFixed(3), '10-90%', q(l1, 0.1).toFixed(3), q(l1, 0.9).toFixed(3), '| bo3 mean', mean(l3).toFixed(3), 'median', q(l3, 0.5).toFixed(3), q(l3, 0.1).toFixed(3), q(l3, 0.9).toFixed(3));
};
stat('top 8 ', order.slice(0, 8));
stat('top 16', order.slice(0, 16));
stat('all 71', order);
const pr = (i: number, j: number) => {
  const d = fit.r[i] - fit.r[j];
  return `${fit.names[i]} v ${fit.names[j]} d=${d.toFixed(2)} bo1 ${(seatAvg(d) * 100).toFixed(1)} bo3 ${(bo(d, fit.h, 3) * 100).toFixed(1)} bo5 ${(bo(d, fit.h, 5) * 100).toFixed(1)}`;
};
for (const k of [1, 7, 15, 35, 70]) console.log('1 v', k + 1, pr(order[0], order[k]));
for (const g of [0, 0.1, 0.25, 0.5, 0.75, 1, 1.5]) console.log('gap', g, 'bo1 loses', (1 - seatAvg(g)).toFixed(3), 'bo3 loses', (1 - bo(g, fit.h, 3)).toFixed(3), 'bo5 loses', (1 - bo(g, fit.h, 5)).toFixed(3), 'on the play loses', (1 - sg(g + fit.h)).toFixed(3), 'on the draw loses', (1 - sg(g - fit.h)).toFixed(3));
{
  const r = seededRandom(5);
  let w = 0;
  const N = 400000;
  for (let t = 0; t < N; t++) {
    let a = 0;
    let b = 0;
    let f = r() < 0.5;
    while (a < 2 && b < 2) {
      if (r() < sg(0.5 + (f ? fit.h : -fit.h))) {
        a++;
        f = false;
      } else {
        b++;
        f = true;
      }
    }
    if (a > b) w++;
  }
  console.log('Monte Carlo bo3 gap .5 loses', (1 - w / N).toFixed(4), 'formula', (1 - bo(0.5, fit.h, 3)).toFixed(4));
}
const score = (f: any, gs: any[], label: string) => {
  const ix = new Map<string, number>(f.names.map((x: string, i: number) => [x, i]));
  let b = 0, b0 = 0, bs = 0, bd = 0, up = 0, ex = 0;
  for (const g of gs) {
    const s = g.w === 0 ? 1 : g.w === 1 ? 0 : 0.5;
    const d = f.r[ix.get(g.a)!] - f.r[ix.get(g.b)!];
    const seat = g.first === 0 ? f.h : -f.h;
    const p = sg(d + seat);
    const pd = (sg(d + f.h) + sg(d - f.h)) / 2;
    const ps = sg(seat);
    b += (s - p) ** 2;
    b0 += (s - 0.5) ** 2;
    bs += (s - ps) ** 2;
    bd += (s - pd) ** 2;
    if ((s - 0.5) * (pd - 0.5) < 0) up++;
    ex += Math.min(pd, 1 - pd);
  }
  const N = gs.length;
  // standard error of the share explained, by bootstrap-free delta: report the paired SE of the Brier difference
  console.log(label, N, 'Brier coin', (b0 / N).toFixed(4), 'seat', (bs / N).toFixed(4), 'decks', (bd / N).toFixed(4), 'both', (b / N).toFixed(4), '| explained: seat', (100 * (1 - bs / b0)).toFixed(2) + '%', 'decks', (100 * (1 - bd / b0)).toFixed(2) + '%', 'both', (100 * (1 - b / b0)).toFixed(2) + '%', '| underdog won', ((100 * up) / N).toFixed(1) + '%', 'expected', ((100 * ex) / N).toFixed(1) + '%');
};
const fr = fitRatings(rn.map(toR));
const fe = fitRatings(ev.map(toR));
score(fr, ev, 'fit on runs -> events 26-30');
score(fe, rn, 'fit on events -> runs');
score(fitRatings(P.filter((g) => g.src !== 'run-5').map(toR)), rn.filter((g) => g.src === 'run-5'), 'run-5 held out');
score(fitRatings(P.filter((_, i) => i % 2 === 0).map(toR)), P.filter((_, i) => i % 2 === 1), 'half held out');
score(fit, P, 'in sample');
{
  const ix = new Map<string, number>(fr.names.map((x: string, i: number) => [x, i]));
  const M = new Map<string, any[]>();
  for (const g of ev) {
    const a = M.get(g.match) ?? [];
    M.set(g.match, a);
    a.push(g);
  }
  let up = 0, N = 0, ex = 0;
  for (const gs of M.values()) {
    const d = fr.r[ix.get(gs[0].a)!] - fr.r[ix.get(gs[0].b)!];
    const wa = gs.filter((g: any) => g.w === 0).length;
    const wb = gs.filter((g: any) => g.w === 1).length;
    if (wa === wb) continue;
    N++;
    if (wa > wb !== d > 0) up++;
    ex += 1 - bo(Math.abs(d), fr.h, 3);
  }
  console.log('events 26-30 matches', N, 'favourite lost', ((100 * up) / N).toFixed(1) + '%', 'expected', ((100 * ex) / N).toFixed(1) + '%');
}
const dec = (set: number[], label: string) => {
  let vd = 0, vs = 0, c = 0;
  for (const i of set)
    for (const j of set)
      if (i !== j) {
        const d = fit.r[i] - fit.r[j];
        const p1 = sg(d + fit.h);
        const p2 = sg(d - fit.h);
        const m = (p1 + p2) / 2;
        vd += (m - 0.5) ** 2;
        vs += ((p1 - m) ** 2 + (p2 - m) ** 2) / 2;
        c++;
      }
  console.log(label, 'outcome variance: decks', ((100 * vd) / c / 0.25).toFixed(2) + '%', 'seat', ((100 * vs) / c / 0.25).toFixed(2) + '%', 'rest', (100 * (1 - (vd + vs) / c / 0.25)).toFixed(2) + '%');
};
dec(order, 'random pair of 71');
dec(order.slice(0, 16), 'random pair of top 16');
dec(order.slice(0, 8), 'random pair of top 8');
const sh = fitShrinkage(fit, P.map(toR));
console.log('pair spread priorGames', sh.priorGames.toFixed(1), 'sd points', (100 * Math.sqrt(0.25 / (sh.priorGames + 1))).toFixed(2));
const fw = (gs: any[]) => {
  const d = gs.filter((g) => g.w === 0 || g.w === 1);
  return `${d.length} ${((100 * d.filter((g) => g.w === g.first).length) / d.length).toFixed(2)}%`;
};
console.log('first player won: all', fw(P), '| runs', fw(rn), '| events', fw(ev), '| game 1', fw(ev.filter((g) => g.gi === 0)), '| game 2', fw(ev.filter((g) => g.gi === 1)), '| game 3', fw(ev.filter((g) => g.gi === 2)));
const gs1 = games.filter((g) => g.kind === 'event' && g.src !== 'event-25' && g.gi === 0);
console.log('game 1 seat A first, all standard events:', gs1.length, ((100 * gs1.filter((g) => g.first === 0).length) / gs1.length).toFixed(2) + '%', '| v13:', ev.filter((g) => g.gi === 0 && g.first === 0).length, 'of', ev.filter((g) => g.gi === 0).length);
for (const src of ['event-26', 'event-27', 'event-28', 'event-29', 'event-30']) {
  const x = gs1.filter((g) => g.src === src);
  console.log(src, x.length, 'seat A first', x.filter((g) => g.first === 0).length, 'by round', [...new Set(x.map((g) => g.round))].map((r) => r + ':' + x.filter((g) => g.round === r && g.first === 0).length + '/' + x.filter((g) => g.round === r).length).join(' '));
}
const ones = (bits: number[]) => bits.join('');
for (const src of ['event-26', 'event-27']) console.log(src, 'round 1 coins by table', ones(gs1.filter((g) => g.src === src && g.round === 'r1').map((g) => g.first)));
const per = (gs: any[]) => {
  const c = new Map<string, [number, number]>();
  for (const g of gs)
    for (const s of [0, 1]) {
      const k = s ? g.b : g.a;
      const e = c.get(k) ?? [0, 0];
      c.set(k, e);
      e[0]++;
      if (g.first === s) e[1]++;
    }
  const a = [...c].map(([k, e]) => [k, e[1] / e[0], e[0]] as [string, number, number]).sort((x, y) => x[1] - y[1]);
  return `min ${a[0]![0]} ${a[0]![1].toFixed(3)} (${a[0]![2]}) max ${a.at(-1)![0]} ${a.at(-1)![1].toFixed(3)} (${a.at(-1)![2]})`;
};
console.log('going-first share per deck, pool:', per(P));
console.log('going-first share per deck, events 26-30:', per(ev));
// autocorrelation of results across consecutive seeds of a run (nothing should be there)
{
  let s = 0, c = 0, v = 0;
  const ix = new Map<string, number>(fit.names.map((x: string, i: number) => [x, i]));
  const res = rn.map((g) => {
    const p = sg(fit.r[ix.get(g.a)!] - fit.r[ix.get(g.b)!] + (g.first === 0 ? fit.h : -fit.h));
    return { src: g.src, seed: g.seed, e: (g.w === 0 ? 1 : g.w === 1 ? 0 : 0.5) - p };
  });
  res.sort((x, y) => x.seed - y.seed);
  for (let i = 1; i < res.length; i++)
    if (res[i]!.seed === res[i - 1]!.seed + 1) {
      s += res[i]!.e * res[i - 1]!.e;
      c++;
    }
  for (const x of res) v += x.e ** 2;
  console.log('lag-1 residual correlation over consecutive seeds (run games):', (s / c / (v / res.length)).toFixed(4), 'SE', (1 / Math.sqrt(c)).toFixed(4));
}
fs.writeFileSync(new URL('./fit.json', import.meta.url), JSON.stringify({ names: fit.names, r: fit.r, h: fit.h }));
