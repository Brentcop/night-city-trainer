// Fit the sealed deck builder's weights (src/content/sealed/buildWeights.ts; docs/SEALED.md "The deck builder") from games
// between decks built from seeded 6-Pack pools. Prints the fit; writes only --out.
//
//   npx tsx scripts/sealed-fit.ts [--games 100000] [--bot medium] [--threads N] [--out FILE]
//
// --games    games of each of the two rounds (default 100,000; about 9 minutes a round with Medium on 12 threads)
// --bot      easy, medium (default) or hard
// --threads  worker threads (default 12 at most)
// --out      write the weights as a TypeScript file (the committed one was written this way); refuses to overwrite
//
// Round 1: both decks are random (three random colors, 30 to 38 cards, a random share of sellable cards, 0 to 3 random
// Legends). Round 2: both are near what round 1 says is best (each card's value blurred, the share of sellable cards too),
// so that cards are judged among good cards. The fit is a ridge logistic regression of who won on the difference of the two
// decks: one value per card (a copy in 30), the number of sellable cards and the average cost (a square each), the number
// of Legends, and who went first. Both rounds count alike. One game in ten is held out of a first fit to report its
// prediction; the printed and written weights use all games. Pool and game seeds: round 1 from 250,000,000, round 2 from
// 251,000,000 (docs/SEALED.md "Seeds").
import fs from 'node:fs';
import os from 'node:os';
import { CARD_BY_ID, CARDS } from '../src/engine/cards';
import { nextRandom, randInt, shuffleInPlace } from '../src/engine/rng';
import type { Color, DeckList } from '../src/engine/types';
import { PACK_CONTENTS } from '../src/content/sealed/packContents';
import { validateDeck } from '../src/engine/deck';
import { openSixPack, poolIds } from '../src/lib/sealedPools';
import { SIM_VERSION } from '../src/lib/tournament';
import { cli, int, oneOf, Refusal, runMain, str, workerPool } from './lib-node';
import type { SealedJob, SealedResult } from './sealed-worker';

const COLORS: readonly Color[] = ['Red', 'Blue', 'Green', 'Yellow'];
const POOL_CARDS = CARDS.filter((c) => c.set === PACK_CONTENTS.set.value);
const RIDGE = 20;
const ROUND1_SEED = 250_000_000;
const ROUND2_SEED = 251_000_000;
/** where the squares are measured from; the fit finds the best value (a line and a square make any parabola) */
const SELL_AT = 13;
const COST_AT = 3.6;

type Rng = { rng: number };
const gauss = (r: Rng) => Math.sqrt(-2 * Math.log(1 - nextRandom(r))) * Math.cos(2 * Math.PI * nextRandom(r));

/** A pool's Legends in this order, each name once, at most `max`. */
function takeLegends(ids: readonly string[], max: number): string[] {
  const out: string[] = [];
  const names = new Set<string>();
  for (const id of ids) {
    const c = CARD_BY_ID[id]!;
    if (c.type !== 'Legend' || out.length >= max || names.has(c.name)) continue;
    names.add(c.name);
    out.push(id);
  }
  return out;
}

/** `size` cards: `sell` sellable ones off the front of one list, Units off the other, as far as they go. */
function split(cards: readonly string[], size: number, sell: number): string[] {
  const p = cards.filter((id) => CARD_BY_ID[id]!.sellable);
  const u = cards.filter((id) => !CARD_BY_ID[id]!.sellable);
  const n = Math.max(size - u.length, Math.min(sell, p.length));
  return [...p.slice(0, n), ...u.slice(0, size - n)];
}

const inColors = (ids: readonly string[], drop: Color) => ids.filter((id) => CARD_BY_ID[id]!.type !== 'Legend' && CARD_BY_ID[id]!.color !== drop);

function randomDesign(r: Rng, seed: number): DeckList {
  const ids = poolIds(openSixPack(seed, 'fit 1'));
  const legends = takeLegends(shuffleInPlace(r, [...ids]), nextRandom(r) < 0.7 ? 3 : randInt(r, 3));
  const cards = shuffleInPlace(r, inColors(ids, COLORS[randInt(r, 4)]!));
  const size = Math.min(nextRandom(r) < 0.6 ? 30 : 31 + randInt(r, 8), cards.length);
  return { name: 'fit', legends, main: split(cards, size, Math.round(size * (0.25 + 0.4 * nextRandom(r)))), sideboard: [] };
}

function nearDesign(r: Rng, seed: number, w: Fit): DeckList {
  const ids = poolIds(openSixPack(seed, 'fit 2'));
  const value = new Map([...new Set(ids)].map((id) => [id, (w.card.get(id) ?? 0) + 0.12 * gauss(r)]));
  const byValue = [...ids].sort((a, b) => value.get(b)! - value.get(a)! || (a < b ? -1 : 1));
  const legends = takeLegends(byValue, nextRandom(r) < 0.75 ? 3 : randInt(r, 3));
  const size = nextRandom(r) < 0.7 ? 30 : 31 + randInt(r, 4);
  const sell = Math.round(((14.5 + 2.4 * gauss(r)) * size) / 30);
  let best: { score: number; main: string[] } | null = null;
  for (const drop of COLORS) {
    const cards = inColors(byValue, drop);
    if (cards.length < size) continue;
    const main = split(cards, size, sell);
    const score = main.reduce((a, id) => a + value.get(id)!, 0);
    if (!best || score > best.score) best = { score, main };
  }
  return { name: 'fit', legends, main: best!.main, sideboard: [] };
}

interface Row {
  a: DeckList;
  b: DeckList;
  first: 0 | 1;
  won: 0 | 1;
}
interface Fit {
  card: Map<string, number>;
  first: number;
  sell2: number;
  cost2: number;
  /** 0, 1 and 2 Legends against 3 */
  legends: [number, number, number];
  se: Map<string, number>;
}

const NAMES = ['first', 'sell2', 'cost2', 'L0', 'L1', 'L2'] as const;
const AT = new Map(POOL_CARDS.map((c, i) => [c.id, NAMES.length + i]));
const P = NAMES.length + POOL_CARDS.length;

function addDeck(x: Float64Array, d: DeckList, sign: number) {
  const n = d.main.length;
  const f = 30 / n;
  let sell = 0;
  let cost = 0;
  for (const id of d.main) {
    const c = CARD_BY_ID[id]!;
    if (c.sellable) sell++;
    cost += c.cost ?? 0;
    x[AT.get(id)!]! += sign * f;
  }
  for (const id of d.legends) x[AT.get(id)!]! += sign;
  x[1]! += sign * (sell * f - SELL_AT) ** 2;
  x[2]! += sign * (cost / n - COST_AT) ** 2;
  if (d.legends.length < 3) x[3 + d.legends.length]! += sign;
}

/** Features as [indices, values]. */
function sparse(r: Row): [number[], number[]] {
  const x = new Float64Array(P);
  x[0] = r.first === 0 ? 0.5 : -0.5;
  addDeck(x, r.a, 1);
  addDeck(x, r.b, -1);
  const at: number[] = [];
  const v: number[] = [];
  x.forEach((y, i) => y && (at.push(i), v.push(y)));
  return [at, v];
}

function solve(A: Float64Array[], b: Float64Array): { x: Float64Array; inv: Float64Array[] } {
  const n = b.length;
  const M = A.map((row, i) => {
    const q = new Float64Array(2 * n + 1);
    q.set(row);
    q[n + i] = 1;
    q[2 * n] = b[i]!;
    return q;
  });
  for (let i = 0; i < n; i++) {
    let p = i;
    for (let j = i + 1; j < n; j++) if (Math.abs(M[j]![i]!) > Math.abs(M[p]![i]!)) p = j;
    [M[i], M[p]] = [M[p]!, M[i]!];
    const d = M[i]![i]!;
    for (let k = i; k <= 2 * n; k++) M[i]![k]! /= d;
    for (let j = 0; j < n; j++) {
      if (j === i) continue;
      const f = M[j]![i]!;
      if (f) for (let k = i; k <= 2 * n; k++) M[j]![k]! -= f * M[i]![k]!;
    }
  }
  return { x: Float64Array.from(M, (q) => q[2 * n]!), inv: M.map((q) => q.slice(n, 2 * n)) };
}

const groupOf = (id: string) => (CARD_BY_ID[id]!.type === 'Legend' ? 'Legend' : String(CARD_BY_ID[id]!.sellable));

function fit(rows: readonly Row[], leaveOut: (i: number) => boolean = () => false): { fit: Fit; w: Float64Array } {
  const X = rows.map(sparse);
  const w = new Float64Array(P);
  let inv: Float64Array[] = [];
  for (let it = 0; it < 6; it++) {
    const H = Array.from({ length: P }, (_, i) => {
      const a = new Float64Array(P);
      a[i] = i < NAMES.length ? 1e-4 : RIDGE;
      return a;
    });
    const g = Float64Array.from(w, (v, i) => -v * H[i]![i]!);
    X.forEach(([at, v], n) => {
      if (leaveOut(n)) return;
      let z = 0;
      for (let k = 0; k < at.length; k++) z += w[at[k]!]! * v[k]!;
      const p = 1 / (1 + Math.exp(-z));
      const s = p * (1 - p);
      for (let k = 0; k < at.length; k++) {
        const h = H[at[k]!]!;
        g[at[k]!]! += (rows[n]!.won - p) * v[k]!;
        for (let l = 0; l < at.length; l++) h[at[l]!]! += s * v[k]! * v[l]!;
      }
    });
    const step = solve(H, g);
    inv = step.inv;
    for (let i = 0; i < P; i++) w[i]! += step.x[i]!;
  }
  const ids = POOL_CARDS.map((c) => c.id);
  // a card's error around its group's mean (all the values of a group can move together at little cost, which is no error)
  const se = (id: string) => {
    const g = ids.filter((x) => groupOf(x) === groupOf(id)).map((x) => AT.get(x)!);
    const i = AT.get(id)!;
    const mean = (f: (k: number) => number) => g.reduce((a, k) => a + f(k), 0) / g.length;
    return Math.sqrt(Math.max(0, inv[i]![i]! - 2 * mean((k) => inv[i]![k]!) + mean((k) => mean((l) => inv[k]![l]!))));
  };
  return {
    w,
    fit: {
      card: new Map(ids.map((id) => [id, w[AT.get(id)!]!])),
      se: new Map(ids.map((id) => [id, se(id)])),
      first: w[0]!,
      sell2: w[1]!,
      cost2: w[2]!,
      legends: [w[3]!, w[4]!, w[5]!],
    },
  };
}

/** Log-loss and accuracy on the rows of `test`, and of always saying 50%. */
function predict(rows: readonly Row[], w: Float64Array, test: (i: number) => boolean) {
  let ll = 0;
  let ok = 0;
  let n = 0;
  rows.forEach((r, i) => {
    if (!test(i)) return;
    const [at, v] = sparse(r);
    const z = at.reduce((a, k, j) => a + w[k]! * v[j]!, 0);
    const p = 1 / (1 + Math.exp(-z));
    ll -= Math.log(r.won ? p : 1 - p);
    if (p > 0.5 === (r.won === 1)) ok++;
    n++;
  });
  return { loss: ll / n, accuracy: ok / n, n };
}

const r1 = (x: number) => Math.round(x * 1000) / 10;

/** The fit as the builder's weights, in hundredths of log-odds: card values around their group's mean, the best numbers explicit. */
export function weightsOf(f: Fit) {
  const mean = (ok: (c: (typeof POOL_CARDS)[number]) => boolean) => {
    const l = POOL_CARDS.filter((c) => c.type !== 'Legend' && ok(c));
    return l.reduce((a, c) => a + f.card.get(c.id)!, 0) / l.length;
  };
  const ms = mean((c) => c.sellable);
  const mu = mean((c) => !c.sellable);
  const cards: Record<string, number> = {};
  for (const id of POOL_CARDS.map((c) => c.id).sort()) {
    const c = CARD_BY_ID[id]!;
    cards[id] = r1(f.card.get(id)! - (c.type === 'Legend' ? 0 : c.sellable ? ms : mu));
  }
  return {
    cards,
    // k·(s − 13)² plus the difference of the groups' means per sellable card is a parabola around its own best number
    sellBest: Math.round((SELL_AT - (ms - mu) / (2 * f.sell2)) * 10) / 10,
    sellCurve: Math.round(-f.sell2 * 1e5) / 1e3,
    costFrom: COST_AT,
    costCurve: r1(-f.cost2),
    missingLegend: [r1(f.legends[0]), r1(f.legends[1]), r1(f.legends[2]), 0],
  };
}

async function main() {
  const { values: V } = cli(import.meta.url, { games: int(100_000, { min: 1000, max: 1_000_000 }), bot: oneOf(['easy', 'medium', 'hard'], 'medium'), threads: int(Math.min(12, os.cpus().length - 1), { min: 1, max: 64 }), out: str() });
  if (V.out && fs.existsSync(V.out)) throw new Refusal(`${V.out} exists; choose another file or remove it first`);
  try {
    os.setPriority(os.constants.priority.PRIORITY_BELOW_NORMAL);
  } catch {
    /* not allowed here: run at the usual priority */
  }
  const pool = workerPool<SealedJob, SealedResult>(new URL('./sealed-boot.mjs', import.meta.url), V.threads);
  const play = async (base: number, make: (r: Rng, seed: number) => DeckList): Promise<Row[]> => {
    const r: Rng = { rng: base };
    const out: Row[] = [];
    for (let from = 0; from < V.games; from += 3000) {
      const jobs = Array.from({ length: Math.min(3000, V.games - from) }, (_, i): SealedJob => {
        const k = from + i;
        const [a, b] = [make(r, base + 2 * k), make(r, base + 2 * k + 1)];
        return { a, b, seed: base + k, first: (k % 2) as 0 | 1, bot: V.bot, blankEddies: 'firstTurn' };
      });
      const res = await Promise.all(jobs.map((j) => pool.run(j)));
      res.forEach((x, i) => {
        if (x.error) throw new Error(x.error);
        const j = jobs[i]!;
        if (x.winner === 0 || x.winner === 1) out.push({ a: j.a, b: j.b, first: j.first, won: x.winner === 0 ? 1 : 0 });
      });
      process.stderr.write(`\r  ${from + jobs.length}/${V.games} games`);
    }
    process.stderr.write('\n');
    return out;
  };
  const checked = (make: (r: Rng, seed: number) => DeckList) => (r: Rng, seed: number) => {
    const d = make(r, seed);
    const errs = validateDeck(d, 'six-pack');
    if (errs.length) throw new Error(errs.join(' '));
    return d;
  };
  const rows1 = await play(ROUND1_SEED, checked(randomDesign));
  const first = fit(rows1).fit;
  const rows = [...rows1, ...(await play(ROUND2_SEED, checked((r, s) => nearDesign(r, s, first))))];
  await pool.close();

  const test = (i: number) => i % 10 === 3;
  const p = predict(rows, fit(rows, test).w, test);
  const f = fit(rows).fit;
  const w = weightsOf(f);
  console.log(`${rows.length} games with ${V.bot} on SIM_VERSION ${SIM_VERSION}. Held out one in ten: log-loss ${p.loss.toFixed(4)} (always 50%: ${Math.LN2.toFixed(4)}), right ${(100 * p.accuracy).toFixed(1)}% of ${p.n}.`);
  console.log(`first player ${r1(f.first)}; sellable cards best ${w.sellBest}, curve ${w.sellCurve}; average cost from ${w.costFrom}, curve ${w.costCurve}; 0 / 1 / 2 Legends against 3 average ones ${w.missingLegend.slice(0, 3).join(' / ')} (hundredths of log-odds)`);
  for (const type of ['Legend', 'Unit', 'Gear', 'Program'] as const) {
    const l = POOL_CARDS.filter((c) => c.type === type).sort((a, b) => w.cards[b.id]! - w.cards[a.id]!);
    console.log(`${type}: ${l.map((c) => `${c.id} ${w.cards[c.id]}±${r1(f.se.get(c.id)!)}`).join(', ')}`);
  }
  if (V.out) {
    const file = [
      '// What the sealed deck builder (src/lib/sealedBuild.ts) believes, measured: written by scripts/sealed-fit.ts, not by hand',
      '// (docs/SEALED.md "The deck builder" has the method and the results). All values are hundredths of log-odds of winning a',
      '// game: 10 is about 2.5 points of win chance between even decks. They say how well our bot did with a card in 6-Pack decks,',
      '// not what a card is worth to a strong player.',
      "import type { SealedWeights } from '../../lib/sealedBuild';",
      '',
      'export const BUILD_WEIGHTS: SealedWeights = {',
      `  from: { bot: '${V.bot}', simVersion: ${SIM_VERSION}, games: ${rows.length}, contents: ${PACK_CONTENTS.version} },`,
      ...Object.entries(w)
        .filter(([k]) => k !== 'cards')
        .map(([k, v]) => `  ${k}: ${JSON.stringify(v).replace(/,/g, ', ')},`),
      '  cards: {',
      ...Object.entries(w.cards).map(([k, v]) => `    ${/^[a-z_][a-z0-9_]*$/.test(k) ? k : `'${k}'`}: ${v},`),
      '  },',
      '};',
      '',
    ].join('\n');
    fs.writeFileSync(V.out, file);
    console.log(`wrote ${V.out}`);
  }
}

if (process.argv[1]?.endsWith('sealed-fit.ts')) runMain(main);
