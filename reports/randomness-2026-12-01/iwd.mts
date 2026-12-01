// How noisy the card lists are (src/data/analysis.json), the top-16 range coverage, and the colour tables.
import { games, events } from './games.mts';
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
const R = process.cwd().split(String.fromCharCode(92)).join('/') + '/';
const imp = (p: string) => import(pathToFileURL(R + p).href);
const J = (f: string) => JSON.parse(fs.readFileSync(R + f, 'utf8'));
const { seededRandom, fitRatings, fieldInterval } = await imp('src/lib/ratingModel.ts');
const sg = (x: number) => 1 / (1 + Math.exp(-x));
const A = J('src/data/analysis.json');
let rows: any[] = [];
for (const d of A.decks)
  for (const c of d.cards)
    if (Number.isFinite(c.iwd)) {
      const n1 = c.seenGames, n0 = d.games - c.seenGames;
      const se = Math.sqrt((c.wrSeen * (1 - c.wrSeen)) / n1 + (c.wrNotSeen * (1 - c.wrNotSeen)) / n0);
      rows.push({ deck: d.deck, card: c.name, iwd: c.iwd, se, n1, n0 });
    }
const mean = (a: number[]) => a.reduce((s, x) => s + x, 0) / a.length;
console.log('card rows', rows.length, 'mean IWD', (100 * mean(rows.map((x) => x.iwd))).toFixed(2), 'positive', (100 * mean(rows.map((x) => (x.iwd > 0 ? 1 : 0)))).toFixed(0) + '%', 'median SE', (100 * rows.map((x) => x.se).sort((a, b) => a - b)[rows.length >> 1]).toFixed(2));
// within-deck variance: deviation from the deck's mean
const byDeck = new Map<string, any[]>();
for (const x of rows) (byDeck.get(x.deck) ?? byDeck.set(x.deck, []).get(x.deck)!).push(x);
let v = 0, e = 0, k = 0;
for (const xs of byDeck.values()) {
  const m = mean(xs.map((x) => x.iwd));
  for (const x of xs) {
    v += (x.iwd - m) ** 2;
    e += x.se ** 2;
    k++;
  }
  v += 0;
}
v /= k - byDeck.size;
e /= k;
console.log('variance of a deck card figures around its mean: total SD', (100 * Math.sqrt(v)).toFixed(2), 'noise SD', (100 * Math.sqrt(e)).toFixed(2), 'share noise', ((100 * e) / v).toFixed(0) + '%');
// the 'best' lists: top 12 and bottom 8 the page shows
let shown = 0, clear = 0;
for (const xs of byDeck.values()) {
  const s = [...xs].sort((a, b) => b.iwd - a.iwd);
  for (const x of [...s.slice(0, 12), ...s.slice(-8)]) {
    shown++;
    if (Math.abs(x.iwd) > 1.96 * x.se) clear++;
  }
}
console.log('rows shown in the best and worst lists', shown, 'whose 95% interval excludes 0', clear, ((100 * clear) / shown).toFixed(0) + '%');
const weakest = rows.filter((x) => x.iwd >= 0.04);
console.log("'Cards most associated with wins' bar of +4 points: rows over it", weakest.length, 'clear of 0', weakest.filter((x) => x.iwd > 1.96 * x.se).length, '| -4:', rows.filter((x) => x.iwd <= -0.04).length, 'clear', rows.filter((x) => x.iwd <= -0.04 && x.iwd < -1.96 * x.se).length);
const big = [...rows].sort((a, b) => b.iwd - a.iwd)[0];
console.log('largest', big.deck, big.card, (100 * big.iwd).toFixed(1), 'SE', (100 * big.se).toFixed(1), 'n', big.n1, big.n0);
const bigThin = rows.filter((x) => Math.min(x.n0, x.n1) < 60).sort((a, b) => Math.abs(b.iwd) - Math.abs(a.iwd))[0];
if (bigThin) console.log('largest on a thin side', bigThin.deck, bigThin.card, (100 * bigThin.iwd).toFixed(1), 'SE', (100 * bigThin.se).toFixed(1), 'drawn', bigThin.n1, 'not drawn', bigThin.n0);
const dex = rows.filter((x) => x.deck === 'RRG Dexter Midrange').sort((a, b) => b.iwd - a.iwd);
console.log('RRG Dexter:', dex.slice(0, 5).map((x) => `${x.card} ${(100 * x.iwd).toFixed(1)}±${(196 * x.se).toFixed(1)}`).join('; '), '...', dex.slice(-3).map((x) => `${x.card} ${(100 * x.iwd).toFixed(1)}±${(196 * x.se).toFixed(1)}`).join('; '));

// coverage by games played, with the fitted pair spread
const P = games.filter((g) => g.sim === 13);
const base = fitRatings(P.map((g) => ({ a: g.a, b: g.b, first: g.first as 0 | 1, s: g.w === 0 ? 1 : 0 })));
const names = base.names as string[];
const n = names.length;
const ix = new Map(names.map((x, i) => [x, i]));
const big16 = names.map((_, i) => base.played[i] > 1500);
console.log('decks with over 1,500 games', big16.filter(Boolean).length);
const rr = seededRandom(23);
const gauss = () => Math.sqrt(-2 * Math.log(1 - rr())) * Math.cos(2 * Math.PI * rr());
let c16 = 0, n16 = 0, cR = 0, nR = 0, se16 = 0, hw16 = 0;
const REP = Number(process.argv[2] ?? 60);
const pool = [...Array(n).keys()];
for (let rep = 0; rep < REP; rep++) {
  // truth = the fitted ratings (so the top-16 block is the top 16) plus pair deviations
  const truth = base.r as number[];
  const eps = new Map<string, number>();
  const dev = (a: number, b: number) => {
    const key = a < b ? a + ',' + b : b + ',' + a;
    let e2 = eps.get(key);
    if (e2 === undefined) eps.set(key, (e2 = (gauss() * Math.sqrt(0.25 / 202.5)) / 0.25));
    return a < b ? e2 : -e2;
  };
  const sim = P.map((g) => {
    const a = ix.get(g.a)!, b = ix.get(g.b)!;
    return { a: g.a, b: g.b, first: g.first as 0 | 1, s: rr() < sg(truth[a]! - truth[b]! + dev(a, b) + (g.first === 0 ? 0.3588 : -0.3588)) ? 1 : 0 };
  });
  const f = fitRatings(sim, { names, prior: 0.5343 });
  for (const i of pool) {
    let t = 0;
    for (const j of pool) if (j !== i) t += sg(truth[i]! - truth[j]! + dev(i, j));
    t /= n - 1;
    const q = fieldInterval(f, i, pool);
    const ok = t >= q.lo && t <= q.hi;
    if (big16[i]) {
      n16++;
      if (ok) c16++;
      se16 += (q.wr - t) ** 2;
      hw16 += (q.hi - q.lo) / 2;
    } else {
      nR++;
      if (ok) cR++;
    }
  }
}
console.log('with the fitted pair spread: 90% ranges cover the true average win rate for the big-block decks', ((100 * c16) / n16).toFixed(1) + '%', '(', n16, ') others', ((100 * cR) / nR).toFixed(1) + '%', '(', nR, ')', '| big-block: real error SD', (100 * Math.sqrt(se16 / n16)).toFixed(2), 'points; half range shown', ((100 * hw16) / n16).toFixed(2), 'a true 90% half range', (100 * 1.645 * Math.sqrt(se16 / n16)).toFixed(2));
// share of the big-block decks' games that are against each other
const inBlock = P.filter((g) => big16[ix.get(g.a)!] && big16[ix.get(g.b)!]).length;
console.log('games between big-block decks', inBlock, 'of', P.length);
// colour tables: match win rate per colour per event with its chance SD
const { eventColors } = await imp('src/lib/eventFacts.ts');
const ce = eventColors(events.find((x: any) => x.id === 28));
console.log(JSON.stringify(ce).slice(0, 900));
