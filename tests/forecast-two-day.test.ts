// The regionals forecast's two-day tournaments (src/lib/forecast.ts `ForecastTournament.day2`, docs/FORECAST.md "Two-day
// events"): the numbers a plain forecast gives are exactly the ones it gave before (pins); the two-day simulation against
// the binomial tail, against the events' own pairing and standings code, and against a simple simulation written apart;
// its edges, its slices, the exact cut, the presets' words and the command line's refusals.
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { fingerprintText } from '../src/engine/deck';
import { bracketChances, defaultTrials, ForecastRun, matchOutcomes, modelFromParts, pointEstimate, runForecast, seatSplit, totalRounds, tournamentOf, type ForecastModel, type ForecastTournament } from '../src/lib/forecast';
import { decidesNote, FORECAST_WORDS, presetOf, tournamentWords, twoDayForecastWords, widthWords } from '../src/lib/forecastWords';
import { bracketOrder, computeStandings, cutSize, swissPairings, type StandingRow } from '../src/lib/tournament';
import { seededRandom } from '../src/lib/ratingModel';
import { REGIONAL_PRESETS, TWO_DAY_NOT_MODELLED } from '../src/lib/twoDay';

const ROOT = path.resolve(__dirname, '..');
const source = { events: [], games: 0, simVersion: null, bot: 'none', from: 'games' as const };
function model(r: number[], o: { sd?: number; h?: number; priorGames?: number; pairs?: { a: string; b: string; w: number; g: number }[] } = {}): ForecastModel {
  const n = r.length;
  const sd = o.sd ?? 0;
  const cov = Array.from({ length: n + 1 }, (_, i) => Array.from({ length: n + 1 }, (_, j) => (i === j && i < n ? sd * sd : 0)));
  return modelFromParts({ names: r.map((_, k) => `R${k}`), r, h: o.h ?? 0, cov, priorGames: o.priorGames ?? Infinity, pairs: o.pairs, source });
}
const even = (n: number) => model(new Array<number>(n).fill(0));
const fixed = { seed: 11, uncertainty: false } as const;

describe('a plain forecast is unchanged, number for number', () => {
  // fingerprints of whole results taken on the code before two-day events existed (commit 54e1ea2)
  const m = model([0.6, 0.2, 0, -0.2, -0.6, 0.9], { sd: 0.2, h: 0.3, priorGames: 40, pairs: [{ a: 'R0', b: 'R3', w: 5, g: 40 }] });
  const W = { weights: [3, 2, 1, 1, 2, 1] };
  it.each([
    ['128 players', W, { players: 128 }, { draws: 4, trials: 60, seed: 1 }, '216ab3b38c8fed79'],
    ['an odd field with no cut', W, { players: 25, rounds: 5, top: 0 }, { draws: 4, trials: 60, seed: 2 }, '7391a87bdfb6354a'],
    ['seven players, rematches forced', { entrants: [0, 1, 2, 3, 4, 5, 0] }, { players: 7, rounds: 7, top: 4, bestOf: 1 as const }, { draws: 3, trials: 40, seed: 3 }, '091c37cefcd3014d'],
    ['the cut not played, best of 5', { entrants: [0, 1, 2, 3, 4, 5] }, { players: 6, rounds: 3, top: 2, bestOf: 5 as const, playCut: false }, { draws: 3, trials: 40, seed: 4, uncertainty: false }, '7aaf09a1303edef5'],
    ['301 players', { weights: [1, 1, 1, 1, 1, 1] }, { players: 301, rounds: 9, top: 16 }, { draws: 2, trials: 20, seed: 5 }, '30ef92ef04431477'],
  ])('%s', (_k, f, t, o, pin) => {
    expect(fingerprintText(JSON.stringify(runForecast(m, f, tournamentOf(t), o)))).toBe(pin);
  });
  it('and its default number of tournaments a draw', () => {
    for (const players of [8, 128, 1024, 4096]) expect(defaultTrials({ players })).toBe(300);
  });
});

describe('the tournament', () => {
  const day2 = { minPoints: 18, rounds: 3 };
  it('its numbers are checked; a plain one keeps its shape', () => {
    expect(tournamentOf({ players: 2048, rounds: 8, top: 16, day2 })).toEqual({ players: 2048, rounds: 8, bestOf: 3, top: 16, playCut: true, day2 });
    expect('day2' in tournamentOf({ players: 128 })).toBe(false);
    expect(totalRounds({ rounds: 8, day2 })).toBe(11);
    expect(() => tournamentOf({ players: 64, rounds: 5, day2 })).toThrow("18 points can't be reached in 5 day-1 rounds");
    expect(() => tournamentOf({ players: 64, rounds: 8, day2: { minPoints: 18, rounds: 13 } })).toThrow(/at most 20 Swiss rounds/);
  });
  it('a large two-day event plays fewer tournaments a draw', () => {
    expect([64, 512, 513, 2048, 2049].map((players) => defaultTrials({ players, day2 }))).toEqual([300, 300, 200, 200, 100]);
    expect([64, 2048, 4096].map((players) => defaultTrials({ players, day2 }, 150))).toEqual([150, 100, 50]);
  });
});

describe('reaching day 2', () => {
  it('2,048 even players, 8 rounds, 18 points: 37 in 256 (14.5%), and the first 64 and the cut by count', () => {
    const m = even(6);
    const res = runForecast(m, { weights: m.names.map(() => 1) }, tournamentOf({ players: 2048, rounds: 8, top: 16, day2: { minPoints: 18, rounds: 3 } }), { draws: 2, trials: 8, ...fixed });
    // 16 tournaments × 2,048 players: about 5,460 player-events a deck, a standard error near 0.5 points each
    const mean = res.decks.reduce((a, d) => a + d.day2!.mean, 0) / 6;
    expect(Math.abs(mean - 37 / 256)).toBeLessThan(0.006);
    for (const d of res.decks) expect(Math.abs(d.day2!.mean - 37 / 256)).toBeLessThan(0.025);
    // 64 of 2,048 finish in the first 64 and 16 make the cut, whoever they are
    expect(res.decks.reduce((a, d) => a + d.top64!.mean, 0) / 6).toBeCloseTo(64 / 2048, 2);
    expect(res.decks.reduce((a, d) => a + d.cutShare.mean, 0)).toBeCloseTo(1, 12);
    expect(res.decks.reduce((a, d) => a + d.title!.mean, 0)).toBeCloseTo(1, 10);
  }, 30_000);
  it.each([
    [16, 4, 9],
    [32, 5, 12],
    [64, 6, 15],
  ])('%i even players, %i rounds, %i points: the binomial tail', (players, rounds, minPoints) => {
    const m = even(4);
    const res = runForecast(m, { weights: [1, 1, 1, 1] }, tournamentOf({ players, rounds, top: 4, day2: { minPoints, rounds: 1 } }), { draws: 2, trials: 1500, ...fixed });
    const need = minPoints / 3;
    let tail = 0;
    let c = 1;
    for (let k = 0; k <= rounds; k++) {
      if (k >= need) tail += c / 2 ** rounds;
      c = (c * (rounds - k)) / (k + 1);
    }
    const mean = res.decks.reduce((a, d) => a + d.day2!.mean, 0) / 4;
    expect(Math.abs(mean - tail)).toBeLessThan(0.012);
  });
});

/** What one tournament of the check simulations counts, per deck. */
interface Tally {
  players: number[];
  day2: number[];
  cut: number[];
  top64: number[];
  title: number[];
}
/** A two-day tournament written apart from the forecast, with a pairing function and a ranking handed in. */
function simulate(m: ForecastModel, entrants: number[], t: ForecastTournament, trials: number, seed: number, kind: 'events' | 'plain'): Tally {
  const n = m.names.length;
  const rnd = seededRandom(seed);

  const name = (p: number) => `p${String(p).padStart(4, '0')}`;
  const outcome = new Map<number, { a: number; b: number; p: number }[]>();
  for (let x = 0; x < n; x++) for (let y = 0; y < n; y++) outcome.set(x * n + y, matchOutcomes(...seatSplit(pointEstimate(m, x, y), m.h), t.bestOf));
  const match = (x: number, y: number) => {
    let u = rnd();
    for (const o of outcome.get(x * n + y)!) if ((u -= o.p) < 0) return o;
    return outcome.get(x * n + y)!.at(-1)!;
  };
  const out: Tally = { players: new Array(n).fill(0), day2: new Array(n).fill(0), cut: new Array(n).fill(0), top64: new Array(n).fill(0), title: new Array(n).fill(0) };
  const shuffled = (xs: number[]) => {
    const a = [...xs];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(rnd() * (i + 1));
      [a[i], a[j]] = [a[j]!, a[i]!];
    }
    return a;
  };
  for (let trial = 0; trial < trials; trial++) {
    const st = new Map<string, StandingRow>(entrants.map((_, p) => [name(p), { deck: name(p), mp: 0, mw: 0, ml: 0, gw: 0, gl: 0, opps: [], omw: 0, gwp: 0, turns: 0, games: 0, playW: 0, playG: 0, drawW: 0, drawG: 0 }]));
    const row = (p: number) => st.get(name(p))!;
    const round = (there: number[]) => {
      let pairs: [number, number][];
      let bye: number | null = null;
      if (kind === 'events') {
        const r = swissPairings(new Map(there.map((p) => [name(p), row(p)])), rnd);
        pairs = r.pairs.map(([a, b]) => [Number(a.slice(1)), Number(b.slice(1))]);
        bye = r.bye === null ? null : Number(r.bye.slice(1));
      } else {
        // score order, random inside a group; the first player takes the first one below they have not met, with retries
        let order = shuffled(there).sort((a, b) => row(b).mp - row(a).mp);
        if (order.length % 2) {
          bye = [...order].reverse().find((p) => !row(p).opps.includes('BYE')) ?? order.at(-1)!;
          order = order.filter((p) => p !== bye);
        }
        const go = (rest: number[]): [number, number][] | null => {
          if (!rest.length) return [];
          const [d, ...tail] = rest as [number, ...number[]];
          for (const o of tail) {
            if (row(d).opps.includes(name(o))) continue;
            const sub = go(tail.filter((x) => x !== o));
            if (sub) return [[d, o], ...sub];
          }
          return null;
        };
        pairs = go(order) ?? Array.from({ length: order.length / 2 }, (_, i) => [order[2 * i]!, order[2 * i + 1]!] as [number, number]);
      }
      for (const [a, b] of pairs) {
        const o = match(entrants[a]!, entrants[b]!);
        const [A, B] = [row(a), row(b)];
        A.opps.push(name(b));
        B.opps.push(name(a));
        A.gw += o.a;
        A.gl += o.b;
        B.gw += o.b;
        B.gl += o.a;
        const [w, l] = o.a > o.b ? [A, B] : [B, A];
        w.mp += 3;
        w.mw++;
        l.ml++;
      }
      if (bye !== null) {
        row(bye).mp += 3;
        row(bye).mw++;
        row(bye).opps.push('BYE');
      }
    };
    const all = entrants.map((_, p) => p);
    for (const p of all) out.players[entrants[p]!]!++;
    for (let r = 0; r < t.rounds; r++) round(all);
    const q = all.filter((p) => row(p).mp >= t.day2!.minPoints);
    for (const p of q) out.day2[entrants[p]!]!++;
    if (q.length >= 2) for (let r = 0; r < t.day2!.rounds; r++) round(q);
    const order = computeStandings(st).map((s) => Number(s.deck.slice(1)));
    const K = q.length < 2 ? 0 : cutSize(t.top, q.length);
    for (const p of order.slice(0, 64)) out.top64[entrants[p]!]!++;
    for (const p of order.slice(0, K)) out.cut[entrants[p]!]!++;
    let alive = K ? bracketOrder(K).map((i) => order[i]!) : [order[0]!];
    while (alive.length > 1) alive = Array.from({ length: alive.length / 2 }, (_, i) => (match(entrants[alive[2 * i]!]!, entrants[alive[2 * i + 1]!]!).a > t.bestOf / 2 ? alive[2 * i]! : alive[2 * i + 1]!));
    out.title[entrants[alive[0]!]!]!++;
  }
  return out;
}

describe('against the events’ own code and a simple simulation', () => {
  const m = model([0.9, 0.4, 0, -0.4, -0.9], { h: 0.3 });
  const list = (n: number) => Array.from({ length: n }, (_, i) => i % 5);
  const cases: [string, number[], ForecastTournament][] = [
    ['16 players', list(16), tournamentOf({ players: 16, rounds: 4, top: 4, day2: { minPoints: 9, rounds: 2 } })],
    ['25 players, byes, a line that leaves fewer than the cut', list(25), tournamentOf({ players: 25, rounds: 4, top: 16, day2: { minPoints: 9, rounds: 2 } })],
    ['64 players, best of 1', list(64), tournamentOf({ players: 64, rounds: 5, top: 8, bestOf: 1, day2: { minPoints: 12, rounds: 2 } })],
  ];
  for (const kind of ['events', 'plain'] as const)
    it.each(cases)(`${kind === 'events' ? 'swissPairings and computeStandings' : 'a pairing written apart'}: %s`, (_k, entrants, t) => {
      const trials = entrants.length > 40 ? 500 : 1200;
      const res = runForecast(m, { entrants }, t, { draws: 1, trials: 4000, ...fixed });
      const sim = simulate(m, entrants, t, trials, 5, kind);
      const perPlayer = (xs: number[], k: number) => xs[k]! / sim.players[k]!;
      for (const d of res.decks) {
        // both are counts: a standard error of at most 0.5/√(players of the deck × tournaments), taken generously because
        // players of one tournament depend on each other
        const tol = 4 * 0.5 * Math.sqrt(1 / sim.players[d.k]! + 1 / (4000 * d.expectedPlayers));
        expect(Math.abs(d.day2!.mean - perPlayer(sim.day2, d.k)), `${d.name} day 2`).toBeLessThan(tol);
        expect(Math.abs(d.conversion.mean - perPlayer(sim.cut, d.k)), `${d.name} cut`).toBeLessThan(tol);
        expect(Math.abs(d.title!.mean - sim.title[d.k]! / trials), `${d.name} title`).toBeLessThan(4 * 0.5 * Math.sqrt(1 / trials + 1 / 4000));
        expect(d.top64).toBeUndefined(); // under 128 players the first 64 is not shown
      }
      expect(res.decks.reduce((a, d) => a + d.title!.mean, 0)).toBeCloseTo(1, 6);
    }, 60_000);
  it('128 players: the first 64 against the events’ own standings', () => {
    const entrants = list(128);
    const t = tournamentOf({ players: 128, rounds: 5, top: 8, bestOf: 1, day2: { minPoints: 12, rounds: 2 } });
    const res = runForecast(m, { entrants }, t, { draws: 1, trials: 1500, ...fixed });
    const sim = simulate(m, entrants, t, 120, 5, 'plain');
    for (const d of res.decks) expect(Math.abs(d.top64!.mean - sim.top64[d.k]! / sim.players[d.k]!), d.name).toBeLessThan(2 * Math.sqrt(1 / sim.players[d.k]!) + 0.01);
    expect(res.decks.reduce((a, d) => a + d.top64!.mean * d.expectedPlayers, 0)).toBeCloseTo(64, 8);
  }, 60_000);
});

describe('the edges', () => {
  it('one qualifier at most: nobody plays day 2, no cut, and the standings’ leader takes the title', () => {
    // 4 players, 2 rounds, 6 points: exactly one wins both
    const m = even(2);
    const res = runForecast(m, { entrants: [0, 0, 1, 1] }, tournamentOf({ players: 4, rounds: 2, top: 4, day2: { minPoints: 6, rounds: 2 } }), { draws: 1, trials: 4000, ...fixed });
    for (const d of res.decks) {
      expect(d.day2!.mean).toBeCloseTo(0.25, 1);
      expect(d.conversion.mean).toBe(0);
      expect(d.cutShare.mean).toBe(0);
      expect(d.anyInCut.mean).toBe(0);
    }
    expect(res.decks.reduce((a, d) => a + d.title!.mean, 0)).toBe(1);
  });
  it('two qualifiers of a planned top 8: they play day 2 against each other and the cut is the final', () => {
    // 8 players, 2 rounds, 6 points: exactly two win both
    const m = even(2);
    const res = runForecast(m, { entrants: [0, 0, 0, 0, 1, 1, 1, 1] }, tournamentOf({ players: 8, rounds: 2, top: 8, day2: { minPoints: 6, rounds: 3 } }), { draws: 1, trials: 500, ...fixed });
    for (const d of res.decks) expect(d.conversion.mean).toBe(d.day2!.mean);
    expect(res.decks.reduce((a, d) => a + d.conversion.mean * 4, 0)).toBeCloseTo(2, 10);
    expect(res.decks.reduce((a, d) => a + d.cutShare.mean, 0)).toBeCloseTo(1, 12);
  });
  it('no one in the cut missed day 2, and more day-2 rounds never change who reaches it', () => {
    const m = model([0.8, 0.2, -0.3, -0.7]);
    const base = { players: 40, rounds: 5, top: 8 };
    const a = runForecast(m, { weights: [1, 1, 1, 1] }, tournamentOf({ ...base, day2: { minPoints: 12, rounds: 1 } }), { draws: 2, trials: 1500, ...fixed });
    const b = runForecast(m, { weights: [1, 1, 1, 1] }, tournamentOf({ ...base, day2: { minPoints: 12, rounds: 4 } }), { draws: 2, trials: 1500, ...fixed });
    for (const [i, d] of a.decks.entries()) {
      expect(d.conversion.mean).toBeLessThanOrEqual(d.day2!.mean);
      expect(Math.abs(d.day2!.mean - b.decks[i]!.day2!.mean)).toBeLessThan(0.03);
    }
  });
});

describe('the run', () => {
  const m = model([0.2, -0.1, 0.4, -0.5, 0], { sd: 0.15 });
  const t = tournamentOf({ players: 150, rounds: 5, top: 8, day2: { minPoints: 12, rounds: 2 } });
  const o = { draws: 4, trials: 12, seed: 5 };
  const W = { weights: [1, 2, 3, 1, 1] };
  it('the same numbers however it is sliced; a draw that was stopped half way counts for nothing', () => {
    const whole = runForecast(m, W, t, o);
    const sliced = new ForecastRun(m, W, t, o);
    let slices = 0;
    const seen: number[] = [];
    // three tournaments a slice
    for (let more = true; more; slices++) {
      let k = 0;
      more = sliced.advance(() => ++k >= 3);
      seen.push(sliced.progress);
    }
    expect(slices).toBeGreaterThan(10);
    expect([...seen].sort((a, b) => a - b)).toEqual(seen);
    expect(sliced.progress).toBe(1);
    expect(JSON.stringify(sliced.result())).toBe(JSON.stringify(whole));
    // stopped in the middle of the third draw: exactly the first two draws
    const stopped = new ForecastRun(m, W, t, o);
    let k = 0;
    stopped.advance(() => ++k >= 2 * 12 + 5);
    expect(stopped.done).toBe(2);
    const two = new ForecastRun(m, W, t, o);
    two.step();
    two.step();
    expect(JSON.stringify(stopped.result())).toBe(JSON.stringify(two.result()));
  });
  it('a plain run slices alike', () => {
    const p = tournamentOf({ players: 33, top: 8 });
    const run = new ForecastRun(m, W, p, o);
    for (let more = true; more; ) {
      let k = 0;
      more = run.advance(() => ++k >= 5);
    }
    expect(JSON.stringify(run.result())).toBe(JSON.stringify(runForecast(m, W, p, o)));
  });
  it('a stronger deck reaches day 2, the cut and the title more; the costliest opponent is the counter', () => {
    const s = runForecast(model([-0.8, -0.3, 0.2, 0.9]), { weights: [1, 1, 1, 1] }, t, { draws: 2, trials: 150, ...fixed });
    for (const f of ['day2', 'conversion', 'top64', 'title'] as const) {
      const xs = s.decks.map((d) => d[f]!.mean);
      expect([...xs].sort((a, b) => a - b), f).toEqual(xs);
    }
    const c = runForecast(model([0.8, 0, -0.8], { priorGames: 5, pairs: [{ a: 'R0', b: 'R1', w: 5, g: 40 }] }), { weights: [1, 1, 1] }, t, { draws: 2, trials: 150, ...fixed });
    expect(c.decks[0]!.decides[0]!.name).toBe('R1');
    expect(c.decks[0]!.decides.some((d) => d.name === 'R2')).toBe(false);
  });
});

describe('the exact cut', () => {
  it('two decks: their match; four: by hand; the chances sum to 1 and agree with sampled brackets', () => {
    const win = (x: number, y: number) => [0.5, 0.7, 0.4, 0.8][(x * 3 + y * 5) % 4]!;
    const w = (x: number, y: number) => (x < y ? win(x, y) : x > y ? 1 - win(y, x) : 0.5);
    expect(bracketChances([0, 1], w)).toEqual([w(0, 1), w(1, 0)]);
    const [a] = bracketChances([0, 1, 2, 3], w);
    expect(a).toBeCloseTo(w(0, 1) * (w(2, 3) * w(0, 2) + w(3, 2) * w(0, 3)), 12);
    const decks = [0, 1, 2, 3, 4, 5, 6, 7];
    const p = bracketChances(decks, w);
    expect(p.reduce((s, x) => s + x, 0)).toBeCloseTo(1, 12);
    const rnd = seededRandom(3);
    const got = new Array<number>(8).fill(0);
    const N = 40_000;
    for (let i = 0; i < N; i++) {
      let alive = decks;
      while (alive.length > 1) alive = Array.from({ length: alive.length / 2 }, (_, k) => (rnd() < w(alive[2 * k]!, alive[2 * k + 1]!) ? alive[2 * k]! : alive[2 * k + 1]!));
      got[alive[0]!]!++;
    }
    got.forEach((g, i) => expect(Math.abs(g / N - p[i]!)).toBeLessThan(0.012));
  });
});

describe('the words', () => {
  const chicago = tournamentOf({ players: 2048, rounds: 8, top: 16, day2: { minPoints: 18, rounds: 3 } });
  it('say the format, what is published, what is assumed and what is not modelled; a plain tournament adds nothing', () => {
    expect(tournamentWords(chicago)).toBe('2,048 players, two days: 8 Swiss rounds best of 3, then 3 more on day 2 for players with 18 or more match points, top 16 played as single elimination');
    expect(presetOf(chicago)?.key).toBe('chicago');
    const w = twoDayForecastWords(chicago).join(' ');
    expect(w).toContain(REGIONAL_PRESETS[0]!.note);
    expect(w).toContain('Assumed:');
    expect(w).toContain(TWO_DAY_NOT_MODELLED);
    const mine = tournamentOf({ players: 1000, rounds: 8, top: 16, day2: { minPoints: 18, rounds: 3 } });
    expect(presetOf(mine)).toBeNull();
    expect(twoDayForecastWords(mine)[0]).toMatch(/not a published event’s numbers/);
    const plain = tournamentOf({ players: 128 });
    expect(twoDayForecastWords(plain)).toEqual([]);
    expect(decidesNote(plain)).toBe(FORECAST_WORDS.decides);
    expect(decidesNote(chicago)).toContain('not the size');
    const r = runForecast(even(3), { weights: [1, 1, 1] }, tournamentOf({ players: 16, rounds: 3, top: 4, day2: { minPoints: 6, rounds: 1 } }), { draws: 2, trials: 5, ...fixed });
    expect(widthWords(r)).toContain('exact win chances');
    expect(widthWords({ ...r, tournament: plain })).not.toContain('exact win chances');
  });
});

describe('the command line', () => {
  const cli = (...args: string[]) => spawnSync(process.execPath, ['--import', 'tsx', 'scripts/forecast.ts', ...args], { cwd: ROOT, encoding: 'utf8' });
  it('refuses numbers that make no tournament with exit 2, and runs a preset', () => {
    for (const bad of [['--day2-points', '18'], ['--day2-points', '18', '--day2-rounds', '3'], ['--preset', 'chicago', '--day2-points', '25'], ['--preset', 'nowhere']]) {
      const r = cli(...bad);
      expect(r.status, bad.join(' ')).toBe(2);
      expect(r.stderr).toContain('--help');
    }
    const ok = cli('--preset', 'warsaw', '--players', '64', '--draws', '2', '--trials', '3', '--rows', '2');
    expect(ok.status, ok.stderr).toBe(0);
    expect(ok.stdout).toContain('64 players, two days: 8 Swiss rounds best of 3, then 2 more on day 2');
    expect(ok.stdout).toContain('Reaches day 2');
    expect(ok.stdout).toContain(TWO_DAY_NOT_MODELLED);
    expect(ok.stdout).not.toContain('First 64');
  }, 60_000);
});
