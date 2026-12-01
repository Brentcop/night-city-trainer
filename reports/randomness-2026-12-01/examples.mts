// Concrete examples for section 4 and checks on the displayed statistics.
import { games, events } from './games.mts';
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
const R = process.cwd().split(String.fromCharCode(92)).join('/') + '/';
const imp = (p: string) => import(pathToFileURL(R + p).href);
const M = await imp('src/lib/ratingModel.ts');
const { seededRandom, fitRatings, fieldInterval, expectedVs, predictPair, fieldGradient } = M;
const F = await imp('src/lib/forecast.ts');
const J = (f: string) => JSON.parse(fs.readFileSync(R + f, 'utf8'));
const rat = J('src/data/ratings.json');
const sg = (x: number) => 1 / (1 + Math.exp(-x));
// 1 raw Swiss rate against the rating
const gap = rat.decks
  .filter((d: any) => d.events)
  .map((d: any) => {
    const [w, l] = d.gamesRecord.split('-').map(Number);
    return { n: d.name, raw: w / (w + l), g: w + l, wr: d.wrField, lo: d.wrFieldLo, hi: d.wrFieldHi, diff: w / (w + l) - d.wrField, rank: rat.decks.indexOf(d) + 1 };
  });
gap.sort((a: any, b: any) => Math.abs(b.diff) - Math.abs(a.diff));
console.log('raw Swiss rate minus rating, largest:');
for (const x of gap.slice(0, 6)) console.log(' ', x.n, 'rank', x.rank, 'raw', (100 * x.raw).toFixed(1), 'in', x.g, 'rating', (100 * x.wr).toFixed(1), '[', (100 * x.lo).toFixed(1), (100 * x.hi).toFixed(1), '] diff', (100 * x.diff).toFixed(1));
const byRaw = [...gap].sort((a: any, b: any) => b.raw - a.raw);
console.log('mean |diff|', (100 * gap.reduce((s: number, x: any) => s + Math.abs(x.diff), 0) / gap.length).toFixed(2), 'raw rate outside the 90% range:', gap.filter((x: any) => x.raw < x.lo || x.raw > x.hi).length, 'of', gap.length);
console.log('raw top 5:', byRaw.slice(0, 5).map((x: any) => `${x.n} ${(100 * x.raw).toFixed(1)} (rank ${x.rank})`).join('; '));
console.log('chance SD of a raw rate over the events games:', (100 * Math.sqrt(0.25 / 114)).toFixed(1), 'points at 114 games');
// 2 champions
for (const e of events.filter((e: any) => e.id >= 20)) {
  const d = rat.decks.find((x: any) => x.name === e.champion);
  console.log('event', e.id, 'champion', e.champion, d ? `rated ${rat.decks.indexOf(d) + 1}` : '', 'swiss place', e.standings.findIndex((s: any) => s.deck === e.champion) + 1);
}
console.log('titles>0', rat.decks.filter((d: any) => d.titles).map((d: any, i: number) => `${d.name}: ${d.titles} (rank ${rat.decks.indexOf(d) + 1})`).join('; '), '| rank 1-6 with none:', rat.decks.slice(0, 6).filter((d: any) => !d.titles).map((d: any) => d.name).join('; '));
// 3 overlap wording: pairs whose 90% ranges overlap though the difference is clear
const P = games.filter((g) => g.sim === 13);
const fit = fitRatings(P.map((g) => ({ a: g.a, b: g.b, first: g.first as 0 | 1, s: g.w === 0 ? 1 : 0 })));
const n = fit.names.length;
const pool = [...Array(n).keys()];
const iv = pool.map((k) => fieldInterval(fit, k, pool));
let ov = 0, ovClear = 0, sep = 0, pairs = 0;
let ex: any[] = [];
for (let i = 0; i < n; i++)
  for (let j = i + 1; j < n; j++) {
    pairs++;
    const overlap = iv[i].lo <= iv[j].hi && iv[j].lo <= iv[i].hi;
    const v = fit.cov[i][i] + fit.cov[j][j] - 2 * fit.cov[i][j];
    const z = (fit.r[i] - fit.r[j]) / Math.sqrt(v);
    if (overlap) {
      ov++;
      if (Math.abs(z) > 1.96) {
        ovClear++;
        ex.push([fit.names[i], iv[i], fit.names[j], iv[j], z]);
      }
    } else sep++;
  }
ex.sort((a, b) => Math.abs(b[4]) - Math.abs(a[4]));
console.log('pairs', pairs, 'ranges overlap', ov, 'of those different at 95% (joint covariance)', ovClear, 'separate', sep);
for (const x of ex.slice(0, 3)) console.log(' ', x[0], (100 * x[1].lo).toFixed(1), (100 * x[1].hi).toFixed(1), '|', x[2], (100 * x[3].lo).toFixed(1), (100 * x[3].hi).toFixed(1), 'z', x[4].toFixed(2));
// top two decks
const ord = [...pool].sort((a, b) => fit.r[b] - fit.r[a]);
// 4 rank ranges from the covariance
const L = F.cholesky(fit.cov);
const m = n + 1;
const r = seededRandom(7);
const gauss = () => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());
const D = 4000;
const rk: number[][] = pool.map(() => []);
for (let d = 0; d < D; d++) {
  const z = Array.from({ length: m }, gauss);
  const x = pool.map((i) => {
    let s = fit.r[i];
    for (let k = 0; k <= i; k++) s += L[i * m + k] * z[k]!;
    return s;
  });
  const o = [...pool].sort((a, b) => x[b]! - x[a]!);
  o.forEach((i, k) => rk[i]!.push(k + 1));
}
const w: number[] = [];
for (const i of pool) {
  rk[i]!.sort((a, b) => a - b);
  w.push(rk[i]![Math.floor(D * 0.95)]! - rk[i]![Math.floor(D * 0.05)]!);
}
console.log('90% rank ranges: mean width', (w.reduce((a, b) => a + b, 0) / n).toFixed(1), 'max', Math.max(...w));
for (const k of [0, 1, 2, 3, 7, 15, 35]) console.log('  rank', k + 1, fit.names[ord[k]!], 'range', rk[ord[k]!]![Math.floor(D * 0.05)], '-', rk[ord[k]!]![Math.floor(D * 0.95)], 'chance truly #1', (rk[ord[k]!]!.filter((x) => x === 1).length / D).toFixed(3), 'chance in true top 16', (rk[ord[k]!]!.filter((x) => x <= 16).length / D).toFixed(2));
// 5 expectedVs against both seats
let mx = 0, at = '';
const letters: string[] = [];
const { bandOf } = await imp('src/lib/simTier.ts');
for (const i of pool) {
  const a = expectedVs(fit.r, i, fit.r[i], pool);
  let b = 0;
  for (const j of pool) if (j !== i) b += predictPair(fit, i, j);
  b /= n - 1;
  if (Math.abs(a - b) > mx) {
    mx = Math.abs(a - b);
    at = `${fit.names[i]} ${(100 * a).toFixed(2)} vs both seats ${(100 * b).toFixed(2)}`;
  }
  if (bandOf(a) !== bandOf(b)) letters.push(`${fit.names[i]} ${bandOf(a)} -> ${bandOf(b)} (${(100 * a).toFixed(2)} -> ${(100 * b).toFixed(2)})`);
}
console.log('expectedVs minus seat-averaged, largest', (100 * mx).toFixed(2), at, 'letters that change', letters.join('; '));
// 6 letters
const st = rat.decks.filter((d: any) => bandOf(d.wrFieldLo) !== bandOf(d.wrField) || bandOf(d.wrFieldHi) !== bandOf(d.wrField)).length;
console.log('letters whose range crosses a band edge', st, 'of', rat.decks.length, 'widest half range', Math.max(...rat.decks.map((d: any) => (100 * (d.wrFieldHi - d.wrFieldLo)) / 2)).toFixed(2), 'mean', (rat.decks.reduce((s: number, d: any) => s + (100 * (d.wrFieldHi - d.wrFieldLo)) / 2, 0) / 71).toFixed(2));
// coverage check of the fit's ranges: simulate the pool's own schedule from the fitted model, refit, see whether 90% ranges cover
{
  const rr = seededRandom(11);
  let cov = 0, c = 0, covP = 0;
  const pg = 201.46;
  for (let rep = 0; rep < 12; rep++) {
    const truth = pool.map(() => 0.5343 * gauss());
    const names = fit.names as string[];
    const ix = new Map(names.map((x, i) => [x, i]));
    const sim = P.map((g) => ({ a: g.a, b: g.b, first: g.first as 0 | 1, s: rr() < sg(truth[ix.get(g.a)!]! - truth[ix.get(g.b)!]! + (g.first === 0 ? 0.3588 : -0.3588)) ? 1 : 0 }));
    const f2 = fitRatings(sim, { names });
    // with a pair spread of the fitted size
    const eps = new Map<string, number>();
    const simP = P.map((g) => {
      const [a, b] = [ix.get(g.a)!, ix.get(g.b)!];
      const key = a < b ? a + ',' + b : b + ',' + a;
      let e = eps.get(key);
      if (e === undefined) eps.set(key, (e = (gauss() * Math.sqrt(0.25 / (pg + 1))) / 0.25));
      const s = a < b ? e : -e;
      return { a: g.a, b: g.b, first: g.first as 0 | 1, s: rr() < sg(truth[a]! - truth[b]! + s + (g.first === 0 ? 0.3588 : -0.3588)) ? 1 : 0 };
    });
    const f3 = fitRatings(simP, { names });
    for (const i of pool) {
      const tv = expectedVs(truth, i, truth[i], pool);
      const q2 = fieldInterval(f2, i, pool);
      const q3 = fieldInterval(f3, i, pool);
      // truth under the pair spread: the plain average over opponents including each pair's own deviation
      let tp = 0;
      for (const j of pool)
        if (j !== i) {
          const key = i < j ? i + ',' + j : j + ',' + i;
          let e = eps.get(key);
          if (e === undefined) eps.set(key, (e = (gauss() * Math.sqrt(0.25 / (pg + 1))) / 0.25));
          tp += sg(truth[i]! - truth[j]! + (i < j ? e : -e));
        }
      tp /= n - 1;
      c++;
      if (tv >= q2.lo && tv <= q2.hi) cov++;
      if (tp >= q3.lo && tp <= q3.hi) covP++;
    }
  }
  console.log('coverage of the 90% ranges on the pool schedule: model true', ((100 * cov) / c).toFixed(1) + '%', 'with the fitted pair spread', ((100 * covP) / c).toFixed(1) + '%', 'over', c, 'deck ranges');
}
// 7 card impact "impact when drawn" (src/data/analysis.json)
{
  const A = J('src/data/analysis.json');
  console.log('analysis', A.bot, A.date, A.decks.length, 'decks', A.decks[0].games, 'games; card keys', Object.keys(A.decks[0].cards[0]).join());
  console.log(JSON.stringify(A.decks[0].cards[0]));
}
// 8 colour tables of event 26..30
{
  const { eventColors } = await imp('src/lib/eventFacts.ts');
  for (const e of events.filter((e: any) => e.id >= 26)) {
    const c = eventColors(e);
    console.log('event', e.id, JSON.stringify(c.byColor?.map((x: any) => [x.color, x.entrants, x.topCut, x.games?.won ?? x.gw, x.games?.lost ?? x.gl]) ?? Object.keys(c)).slice(0, 300));
  }
}
