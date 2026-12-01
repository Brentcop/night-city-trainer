// Section 5 b: finishes of the same deck over events 26-30 against what chance alone predicts (simulated field).
import { games, events } from './games.mts';
import { pathToFileURL } from 'node:url';
import fs from 'node:fs';
const R = process.cwd().split(String.fromCharCode(92)).join('/') + '/';
const imp = (p: string) => import(pathToFileURL(R + p).href);
const { seededRandom } = await imp('src/lib/ratingModel.ts');
const F = await imp('src/lib/forecast.ts');
const toR = (g: any) => ({ a: g.a, b: g.b, first: g.first, s: g.w === 0 ? 1 : g.w === 1 ? 0 : 0.5 });
const P = games.filter((g) => g.sim === 13);
const WHICH = process.argv[2] ?? 'runs'; // which games the model is fitted on: runs (held out from the events) | all
const TRIALS = Number(process.argv[3] ?? 2000);
const base = WHICH === 'runs' ? P.filter((g) => g.kind === 'run') : P;
const model = F.modelFromGames(base.map(toR), { events: [], simVersion: 13, bot: 'hard' });
const names: string[] = model.names;
const N = names.length;
const id = new Map(names.map((x, i) => [x, i]));
const evs = events.filter((e: any) => e.id >= 26);
console.log('model fitted on', WHICH, base.length, 'games; pair spread games', model.priorGames.toFixed(0), 'decks', N, 'events', evs.map((e: any) => e.id).join());
// per pair game probabilities: the model's point estimate (with the pair residual), split by seat
const pF = new Float64Array(N * N);
const pS = new Float64Array(N * N);
for (let i = 0; i < N; i++)
  for (let j = 0; j < N; j++)
    if (i !== j) {
      const [a, b] = F.seatSplit(F.pointEstimate(model, i, j), model.h);
      pF[i * N + j] = a;
      pS[i * N + j] = b;
    }
// alphabetical rank for the last tie-break
const rank = new Array<number>(N);
[...names.keys()].sort((a, b) => names[a]!.localeCompare(names[b]!)).forEach((x, k) => (rank[x] = k));
const bracket = [0, 7, 3, 4, 1, 6, 2, 5]; // 1v8 4v5 2v7 3v6
function simulate(r: () => number) {
  const rows = Array.from({ length: N }, () => ({ mp: 0, mw: 0, ml: 0, gw: 0, gl: 0, opps: [] as number[] }));
  const match = (a: number, b: number) => {
    let x = 0, y = 0;
    let f = r() < 0.5;
    while (x < 2 && y < 2) {
      if (r() < (f ? pF[a * N + b]! : pS[a * N + b]!)) {
        x++;
        f = false;
      } else {
        y++;
        f = true;
      }
    }
    return [x, y] as const;
  };
  for (let k = 0; k < 9; k++) {
    const { pairs, bye } = F.portSwissPairings(rows, r);
    for (const [a, b] of pairs) {
      const [x, y] = match(a, b);
      const A = rows[a]!, B = rows[b]!;
      A.opps.push(b);
      B.opps.push(a);
      A.gw += x; A.gl += y; B.gw += y; B.gl += x;
      if (x > y) { A.mp += 3; A.mw++; B.ml++; } else { B.mp += 3; B.mw++; A.ml++; }
    }
    if (bye !== null) {
      rows[bye]!.mp += 3;
      rows[bye]!.mw++;
      rows[bye]!.opps.push(-1);
    }
  }
  const { order } = F.portStandings(rows, rank);
  const place = new Array<number>(N);
  order.forEach((d: number, k: number) => (place[d] = k + 1));
  let alive = bracket.map((k) => order[k] as number);
  while (alive.length > 1) {
    const next: number[] = [];
    for (let i = 0; i < alive.length; i += 2) {
      const [x, y] = match(alive[i]!, alive[i + 1]!);
      next.push(x > y ? alive[i]! : alive[i + 1]!);
    }
    alive = next;
  }
  return { place, champ: alive[0]!, mw: rows.map((x) => x.mw) };
}
const r = seededRandom(20261201);
const sims: ReturnType<typeof simulate>[] = [];
for (let t = 0; t < TRIALS; t++) sims.push(simulate(r));
const actual = evs.map((e: any) => {
  const place = new Array<number>(N);
  const mw = new Array<number>(N);
  e.standings.forEach((s: any, k: number) => {
    place[id.get(s.deck)!] = k + 1;
    mw[id.get(s.deck)!] = s.mw;
  });
  return { place, champ: id.get(e.champion)!, mw };
});
const mean = (a: number[]) => a.reduce((s, x) => s + x, 0) / a.length;
const sd = (a: number[]) => {
  const m = mean(a);
  return Math.sqrt(a.reduce((s, x) => s + (x - m) ** 2, 0) / (a.length - 1));
};
const ranks = (a: number[]) => a;
const corr = (a: number[], b: number[]) => {
  const ma = mean(a), mb = mean(b);
  let s = 0, va = 0, vb = 0;
  a.forEach((x, i) => {
    s += (x - ma) * (b[i]! - mb);
    va += (x - ma) ** 2;
    vb += (b[i]! - mb) ** 2;
  });
  return s / Math.sqrt(va * vb);
};
type Ev = { place: number[]; champ: number; mw: number[] };
function summary(five: Ev[]) {
  const sds = names.map((_, d) => sd(five.map((e) => e.place[d]!)));
  const wsd = names.map((_, d) => sd(five.map((e) => e.mw[d]!)));
  const cs: number[] = [];
  for (let i = 0; i < 5; i++) for (let j = i + 1; j < 5; j++) cs.push(corr(five[i]!.place, five[j]!.place));
  const t8 = names.map((_, d) => five.filter((e) => e.place[d]! <= 8).length);
  const hist = [0, 1, 2, 3, 4, 5].map((k) => t8.filter((x) => x === k).length);
  const range = mean(names.map((_, d) => Math.max(...five.map((e) => e.place[d]!)) - Math.min(...five.map((e) => e.place[d]!))));
  return { sdPlace: mean(sds), rmsPlace: Math.sqrt(mean(sds.map((x) => x * x))), sdWins: Math.sqrt(mean(wsd.map((x) => x * x))), corr: mean(cs), range, different: t8.filter((x) => x > 0).length, hist, champs: new Set(five.map((e) => e.champ)).size, maxTop8: Math.max(...t8) };
}
const act = summary(actual);
const chance: ReturnType<typeof summary>[] = [];
for (let t = 0; t + 5 <= sims.length; t += 5) chance.push(summary(sims.slice(t, t + 5)));
const line = (k: keyof ReturnType<typeof summary>) => {
  const a = chance.map((c) => c[k] as number).sort((x, y) => x - y);
  const v = act[k] as number;
  return `${k}: actual ${v.toFixed(3)}  chance mean ${mean(a).toFixed(3)} 5-95% ${a[Math.floor(a.length * 0.05)]!.toFixed(3)}..${a[Math.floor(a.length * 0.95)]!.toFixed(3)}  (share of simulated five-event sets at or above: ${(a.filter((x) => x >= v).length / a.length).toFixed(2)})`;
};
console.log('five-event sets simulated', chance.length);
for (const k of ['sdPlace', 'rmsPlace', 'sdWins', 'corr', 'range', 'different', 'champs', 'maxTop8'] as const) console.log(line(k));
console.log('decks with 0..5 top-8s: actual', act.hist.join(' '), ' chance mean', [0, 1, 2, 3, 4, 5].map((k) => mean(chance.map((c) => c.hist[k]!)).toFixed(1)).join(' '));
// per deck expectations
const p8 = names.map((_, d) => sims.filter((s) => s.place[d]! <= 8).length / sims.length);
const pT = names.map((_, d) => sims.filter((s) => s.champ === d).length / sims.length);
const pm = names.map((_, d) => mean(sims.map((s) => s.place[d]!)));
const ps = names.map((_, d) => sd(sims.map((s) => s.place[d]!)));
const ord = [...names.keys()].sort((a, b) => model.r[b] - model.r[a]);
const tab = ord.map((d, k) => ({ k: k + 1, deck: names[d], title: pT[d]!, top8: p8[d]!, mean: pm[d]!, sd: ps[d]!, places: actual.map((e) => e.place[d]), titles: actual.filter((e) => e.champ === d).length, t8: actual.filter((e) => e.place[d]! <= 8).length }));
for (const x of tab.filter((x) => x.k <= 16 || x.titles || x.t8 >= 2)) console.log(x.k, x.deck, 'title chance', (100 * x.title).toFixed(1) + '%', 'top 8 chance', (100 * x.top8).toFixed(1) + '%', 'expected top8s in 5', (5 * x.top8).toFixed(2), 'mean place', x.mean.toFixed(1), 'sd', x.sd.toFixed(1), '| actual places', x.places.join(','), 'titles', x.titles, 'top8', x.t8);
console.log('chance SD of one finish: top 16 decks', mean(ord.slice(0, 16).map((d) => ps[d]!)).toFixed(1), 'middle', mean(ord.slice(27, 44).map((d) => ps[d]!)).toFixed(1), 'all', mean(ps).toFixed(1));
console.log('chance the best-rated deck wins an event', (100 * pT[ord[0]!]!).toFixed(1) + '%', 'that the champion is a top-8 rated deck', (100 * mean(sims.map((s) => (ord.slice(0, 8).includes(s.champ) ? 1 : 0)))).toFixed(1) + '%', 'top-16', (100 * mean(sims.map((s) => (ord.slice(0, 16).includes(s.champ) ? 1 : 0)))).toFixed(1) + '%', 'of the top 8 seats held by top-8-rated decks', (100 * mean(sims.map((s) => ord.slice(0, 8).filter((d) => s.place[d]! <= 8).length / 8))).toFixed(1) + '%', 'actual', (100 * mean(actual.map((s) => ord.slice(0, 8).filter((d) => s.place[d]! <= 8).length / 8))).toFixed(1) + '%');
// standardised finish z = (place - mean)/sd over decks and events
const z = names.flatMap((_, d) => actual.map((e) => (e.place[d]! - pm[d]!) / ps[d]!));
console.log('z of actual finishes: n', z.length, 'mean', mean(z).toFixed(3), 'sd', sd(z).toFixed(3));
// how many titles would a 0/1-title difference tell you: correlation of one event place with the rating rank
const rr = names.map((_, d) => ord.indexOf(d) + 1);
console.log('correlation of one event finish with rating rank: actual', mean(actual.map((e) => corr(e.place, rr))).toFixed(3), 'chance', mean(sims.map((e) => corr(e.place, rr))).toFixed(3));
fs.writeFileSync(new URL(`./finishes-${WHICH}.json`, import.meta.url), JSON.stringify(tab, null, 1));
