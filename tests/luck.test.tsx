// How much is luck (src/lib/luck.ts, ROADMAP3 LUCK-2): how often the stronger deck loses, an event's chances and a deck's
// finishes against them. Checked against brute force with another seed (games rolled one by one; whole events played by
// runTournament, the events' own pairing, standings and bracket), against a fit on the games themselves for the ratings
// without an event, and for the same numbers from the same seed however a run is sliced.
import fs from 'node:fs';
import path from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { ForecastRun, modelFromH2HFile, modelFromParts, tournamentOf, type ForecastModel, type H2HForecastFile } from '../src/lib/forecast';
import { fitRatings, predictPair, seatAverage, seededRandom, type RatedGame } from '../src/lib/ratingModel';
import { ratedGamesOf, type GamesEvent } from '../src/lib/ratingGames';
import {
  byRating,
  deckLuck,
  eventField,
  eventLuck,
  fieldChances,
  fieldKey,
  fieldProblem,
  FieldRun,
  finishIn,
  finishLuck,
  loses,
  matchChance,
  matchLuck,
  pooledIn,
  successes,
  swingOf,
  withoutEvents,
  type LuckEvent,
} from '../src/lib/luck';
import { bestDeckWords, chancesWords, chanceText, eventsWords, favouredWords, finishWords, matchLuckWords, oneIn, plainFormat, surpriseWords, swingText } from '../src/lib/luckWords';
import { runTournament } from '../src/lib/tournament';
import { CURRENT_SIM_VERSION } from '../src/lib/playedRecord';
import { BUILTIN } from '../src/lib/browserLibrary';
import { defaultSiteConfig, FEATURE_INFO } from '../src/lib/siteConfig';
import { currentListGate } from '../scripts/event-pool';
import { loadLibrary, SERIES_DIR } from '../scripts/lib-node';
import { DeckLuckTable, EventLuckView, FinishLuckView } from '../src/ui/components/luck/LuckViews';
import { judgeable, modelWithout, sameList } from '../src/ui/luckData';
import { importGraph, ROOT, rel } from './importGraph';

const read = <T,>(f: string): T => JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8')) as T;
const h2h = read<H2HForecastFile>('public/data/h2h.json');
const pooledIds = (h2h.manifest?.inputs?.events ?? []).map((e) => e.id);
const pooled = pooledIds.map((id) => ({ id, ev: read<LuckEvent>(/^\d+$/.test(String(id)) ? `public/tournaments/event-${id}.json` : `${SERIES_DIR}/${id}.json`) }));
/** the recorded events whose finishes can be judged today */
const judged = pooled.filter((x) => /^\d+$/.test(String(x.id)) && fieldProblem(x.ev, h2h, sameList) === null).map((x) => x.ev);

/** A small model: ratings spread out, no uncertainty, no pair effect. */
function toyModel(r: number[], h: number): ForecastModel {
  const names = r.map((_, k) => `D${k}`);
  return modelFromParts({ names, r, h, cov: r.map(() => 0).concat(0).map(() => new Array<number>(r.length + 1).fill(0)), priorGames: Infinity, source: { events: [], games: 0, simVersion: null, bot: 'none', from: 'games' } });
}

describe('how often the stronger deck loses', () => {
  it('a game and a best of three, against games rolled one by one', () => {
    const rnd = seededRandom(4242);
    const σ = (x: number) => 1 / (1 + Math.exp(-x));
    for (const [d, h] of [[0.1, 0.36], [0.5, 0.36], [1, 0.36], [0.5, 0]] as const) {
      const N = 60_000;
      let lostGame = 0;
      let lostMatch = 0;
      for (let t = 0; t < N; t++) {
        let first = rnd() < 0.5;
        let a = 0;
        let b = 0;
        let g = 0;
        while (a < 2 && b < 2) {
          const win = rnd() < σ(d + (first ? h : -h));
          if (win) a++;
          else b++;
          if (g++ === 0 && !win) lostGame++;
          first = !win; // the loser goes first
        }
        if (b > a) lostMatch++;
      }
      const l = loses(d, h);
      const se = Math.sqrt(0.25 / N);
      expect(Math.abs(lostGame / N - l.game)).toBeLessThan(4 * se);
      expect(Math.abs(lostMatch / N - l.match)).toBeLessThan(4 * se);
      expect(loses(-d, h)).toEqual(l);
    }
    expect(loses(0, 0.36).game).toBeCloseTo(0.5, 12);
    expect(loses(0, 0.36).match).toBeCloseTo(0.5, 12);
    // the audit's own figures (docs/RANDOMNESS.md §6.1, h = 0.359): a gap of 0.5 is 38.1% and 32.3%, 1.0 is 27.5% and 18.3%
    expect(loses(0.5, 0.359).game).toBeCloseTo(0.381, 3);
    expect(loses(0.5, 0.359).match).toBeCloseTo(0.324, 2);
    expect(loses(1, 0.359).match).toBeCloseTo(0.183, 2);
    expect(matchChance(0.62, 0, 1)).toBeCloseTo(0.62, 12);
  });

  it('a deck’s pairings: the typical opponents, and the average over the pairings where it is ahead', () => {
    const r = Array.from({ length: 20 }, (_, k) => 1 - k * 0.1);
    const fit = { names: r.map((_, k) => `D${k}`), r, h: 0.3 };
    expect(byRating(fit)).toEqual(r.map((_, k) => k));
    const top = deckLuck(fit, 0);
    expect(top.rows.map((x) => [x.kind, x.k, x.rank])).toEqual([['best', 1, 2], ['top16', 7, 8], ['middle', 9, 10]]);
    expect(top.favoured.pairs).toBe(19);
    const by = r.slice(1).map((x) => loses(1 - x, 0.3));
    expect(top.favoured.loses!.game).toBeCloseTo(by.reduce((s, x) => s + x.game, 0) / 19, 12);
    expect(top.favoured.loses!.match).toBeCloseTo(by.reduce((s, x) => s + x.match, 0) / 19, 12);
    // a weaker deck: not the favourite against the best, whose chance to lose is this deck's to win
    const mid = deckLuck(fit, 9);
    expect(mid.rows[0]!.favourite).toBe(false);
    expect(mid.rows[0]!.win.game).toBeCloseTo(mid.rows[0]!.loses.game, 12);
    expect(mid.rows[0]!.win.game).toBeCloseTo(predictPair({ r, h: 0.3 }, 9, 0), 12);
    // its own place is taken: the middle row is the next deck down
    expect(mid.rows[2]!.k).toBe(10);
    expect(deckLuck(fit, 19).favoured).toEqual({ pairs: 0, of: 19, loses: null });
    expect(favouredWords('D19', deckLuck(fit, 19))).toBe('The ratings put D19 last, so it is never the stronger deck.');
    expect(favouredWords('D0', top)).toMatch(/^D0 is the stronger deck in 19 of its 19 pairings, and there it still loses \d+% of single games and \d+% of best-of-threes on average\.$/);
  });
});

describe('sums of chances', () => {
  it('successes and their swing are the Poisson-binomial distribution', () => {
    const dist = successes([0.2, 0.5, 0.9]);
    expect(dist).toHaveLength(4);
    expect(dist[0]).toBeCloseTo(0.8 * 0.5 * 0.1, 12);
    expect(dist[3]).toBeCloseTo(0.09, 12);
    const s = swingOf(successes(new Array(5).fill(0.5)));
    expect(s.mean).toBeCloseTo(2.5, 12);
    expect(s.sd).toBeCloseTo(Math.sqrt(1.25), 12);
    expect([s.lo, s.hi]).toEqual([1, 4]);
    expect(swingOf([0, 1], 1)).toEqual({ mean: 2, sd: 0, lo: 2, hi: 2 });
  });
});

// ---------------------------------------------------------------- an event's chances

const TOY = toyModel([0.8, 0.5, 0.4, 0.2, 0, -0.1, -0.3, -0.4, -0.5, -0.6], 0.36);
const FIELD = { entrants: TOY.names.map((_, k) => k), rounds: 4, bestOf: 3 as const, top: 2 };

describe('an event’s chances', () => {
  it('match whole events played by runTournament with games rolled from the same ratings (another seed)', async () => {
    const c = fieldChances(TOY, FIELD, { trials: 6000, seed: 3 });
    const N = 1500;
    const rnd = seededRandom(987);
    const decks = TOY.names.map((name) => ({ name, legends: ['l'], main: ['c'], sideboard: [] }));
    const k = new Map(TOY.names.map((x, i) => [x, i]));
    const title = new Array<number>(10).fill(0);
    const cut = new Array<number>(10).fill(0);
    const place = new Array<number>(10).fill(0);
    let hits = 0;
    for (let t = 0; t < N; t++) {
      const ev = await runTournament(decks, { name: 'toy', rounds: 4, top: 2, bestOf: 3, bot: 'easy', seed: 5000 + t }, async (job) => {
        const d = TOY.r[k.get(job.a.name)!]! - TOY.r[k.get(job.b.name)!]! + (job.first === 0 ? TOY.h : -TOY.h);
        return { seed: job.seed, first: job.first, winner: rnd() < 1 / (1 + Math.exp(-d)) ? 0 : 1, turns: 1, reason: '' };
      });
      title[k.get(ev.champion!)!]!++;
      ev.standings.forEach((s, i) => {
        place[k.get(s.deck)!]! += i + 1;
        if (i < 2) {
          cut[k.get(s.deck)!]!++;
          if (k.get(s.deck)! < 2) hits++;
        }
      });
    }
    for (let i = 0; i < 10; i++) {
      const se = Math.sqrt(0.25 / N + 0.25 / 6000);
      expect(Math.abs(title[i]! / N - c.title[i]!), `title ${i}`).toBeLessThan(4 * se);
      expect(Math.abs(cut[i]! / N - c.cut[i]!), `cut ${i}`).toBeLessThan(4 * se);
      const s = swingOf(c.places[i]!, 1);
      expect(Math.abs(place[i]! / N - s.mean), `place ${i}`).toBeLessThan((4 * s.sd) / Math.sqrt(N));
      expect(c.places[i]!.reduce((a, x) => a + x, 0)).toBeCloseTo(1, 10);
      // making the cut is finishing in its places
      expect(c.places[i]![0]! + c.places[i]![1]!).toBeCloseTo(c.cut[i]!, 10);
    }
    expect(c.best).toEqual([0, 1]);
    expect(Math.abs(hits / N - swingOf(c.favourites).mean)).toBeLessThan(0.07);
    expect(c.title.reduce((a, x) => a + x, 0)).toBeCloseTo(1, 10);
  }, 30_000);

  it('is the same from the same seed, sliced or not, and another seed gives other trials', () => {
    const a = fieldChances(TOY, FIELD, { trials: 400, seed: 9 });
    const run = new FieldRun(TOY, FIELD, { trials: 400, seed: 9 });
    while (run.advance(() => true));
    expect(run.result()).toEqual(a);
    expect(fieldChances(TOY, FIELD, { trials: 400, seed: 10 }).title).not.toEqual(a.title);
  });

  it('watching the standings changes nothing in the forecast engine', () => {
    const t = tournamentOf({ players: 10, rounds: 4, bestOf: 3, top: 2, playCut: true });
    const plain = new ForecastRun(TOY, { entrants: FIELD.entrants }, t, { draws: 3, trials: 100, seed: 5 });
    while (plain.step());
    let seen = 0;
    const watched = new ForecastRun(TOY, { entrants: FIELD.entrants }, t, { draws: 3, trials: 100, seed: 5, observe: (s, cut) => (seen += s.length === 10 && cut === 2 ? 1 : 0) });
    while (watched.step());
    expect(watched.result()).toEqual(plain.result());
    expect(seen).toBe(300);
  });

  it('a deck’s finishes over several events: the chances of the sums, against sums drawn one by one', () => {
    const c = fieldChances(TOY, FIELD, { trials: 4000, seed: 3 });
    const finishes = [1, 2, 3].map((event) => ({ event, place: event === 1 ? 1 : 9, cut: event === 1, champion: event === 1 }));
    const f = finishLuck(0, finishes, [c, c, c])!;
    expect(f.actual).toEqual({ titles: 1, cuts: 1, place: 19 / 3 });
    expect(f.titles.mean).toBeCloseTo(3 * c.title[0]!, 10);
    expect(f.cuts.mean).toBeCloseTo(3 * c.cut[0]!, 10);
    const one = swingOf(c.places[0]!, 1);
    expect(f.place.mean).toBeCloseTo(one.mean, 10);
    expect(f.place.sd).toBeCloseTo(one.sd / Math.sqrt(3), 10);
    const rnd = seededRandom(77);
    const draw = () => {
      let u = rnd();
      for (let i = 0; i < 10; i++) if ((u -= c.places[0]![i]!) < 0) return i + 1;
      return 10;
    };
    const sums = Array.from({ length: 20_000 }, () => (draw() + draw() + draw()) / 3).sort((a, b) => a - b);
    expect(Math.abs(sums[1000]! - f.place.lo)).toBeLessThanOrEqual(1 / 3 + 1e-9);
    expect(Math.abs(sums[19_000]! - f.place.hi)).toBeLessThanOrEqual(1 / 3 + 1e-9);
    expect(finishLuck(0, [], [])).toBeNull();
    expect(finishWords('D0', f)).toMatch(/9 times out of 10 its place in one such event is anywhere from 1st to \d+(st|nd|rd|th) of 10 \(/);
  });
});

// ---------------------------------------------------------------- ratings without an event

describe('the ratings without an event’s games', () => {
  /** rated games as the one-round events the file pools */
  const asEvent = (id: number, games: RatedGame[]): GamesEvent & { id: number } => ({ id, rounds: [{ matches: games.map((g) => ({ a: g.a, b: g.b, games: [{ first: g.first, winner: g.s === 1 ? 0 : g.s === 0 ? 1 : 'tie' }] })) }], bracket: [] });
  const σ = (x: number) => 1 / (1 + Math.exp(-x));

  it('are the ratings fitted on the other games (made-up games, unbalanced seats)', () => {
    const rnd = seededRandom(11);
    const names = Array.from({ length: 12 }, (_, k) => `D${String(k).padStart(2, '0')}`);
    const truth = names.map((_, k) => 0.8 - 0.14 * k);
    const make = (n: number): RatedGame[] =>
      Array.from({ length: n }, () => {
        const i = Math.floor(rnd() * 12);
        const j = (i + 1 + Math.floor(rnd() * 11)) % 12;
        const first = (rnd() < 0.5 ? 0 : 1) as 0 | 1;
        return { a: names[i]!, b: names[j]!, first, s: rnd() < σ(truth[i]! - truth[j]! + (first === 0 ? 0.36 : -0.36)) ? 1 : 0 };
      });
    const keep = make(6000);
    const gone = make(700);
    const all = [...keep, ...gone];
    const fit = fitRatings(all, { names, prior: 0.5 });
    const rows = new Map<string, [number, number, number, number]>();
    for (const g of all) {
      const [i, j, s] = g.a < g.b ? [names.indexOf(g.a), names.indexOf(g.b), g.s] : [names.indexOf(g.b), names.indexOf(g.a), 1 - g.s];
      const p = rows.get(`${i},${j}`) ?? [i, j, 0, 0];
      rows.set(`${i},${j}`, [i, j, p[2] + s, p[3] + 1]);
    }
    const file = {
      decks: names,
      pairs: [...rows.values()],
      games: all.length,
      model: { kind: 'bradley-terry-shrunk', ratings: fit.r, firstPlayer: fit.h, priorGames: 200, rho: 0.005, priorSd: 0.5 },
      manifest: { simVersion: 13, bot: { level: 'hard' }, inputs: { events: [{ id: 1 }, { id: 2 }] } },
    } as unknown as H2HForecastFile;
    const ev = asEvent(2, gone);
    const out = withoutEvents(file, [ev]);
    const want = fitRatings(keep, { names, prior: 0.5 });
    // what is left is not zero here, so the file's games are the others'
    expect(out.games).toBe(6000);
    expect(out.pairs.reduce((s, p) => s + p[3], 0)).toBe(6000);
    expect(out.manifest!.inputs!.events!.map((e) => e.id)).toEqual([1]);
    expect(pooledIn(file, ev)).toBe(true);
    expect(pooledIn(out, ev)).toBe(false);
    for (let k = 0; k < 12; k++) expect(Math.abs(out.model!.ratings[k]! - want.r[k]!), names[k]).toBeLessThan(0.01);
    expect(Math.abs(out.model!.firstPlayer - want.h)).toBeLessThan(0.005);
    // it moved by far more than that
    expect(Math.max(...want.r.map((x, k) => Math.abs(x - fit.r[k]!)))).toBeGreaterThan(0.03);
    // and nothing removed is nothing changed
    withoutEvents(file, []).model!.ratings.forEach((x, k) => expect(x).toBeCloseTo(fit.r[k]!, 6));
    // a game that is not in the file is refused
    expect(() => withoutEvents({ ...file, pairs: [] }, [ev])).toThrow(/not in the head-to-head file/);
  });

  it('on the recorded events: within 0.005 of a fit on the games themselves', () => {
    if (!judged.length) return; // after a simulator change, until an event is recorded
    const gate = currentListGate(loadLibrary());
    for (const drop of [judged.slice(-1), judged]) {
      const out = withoutEvents(h2h, drop);
      const rest = pooled.filter((x) => !drop.some((d) => String(d.id) === String(x.id))).map((x) => x.ev);
      const want = fitRatings(ratedGamesOf(rest as GamesEvent[], gate), { names: h2h.decks, prior: h2h.model!.priorSd! });
      expect(Math.max(...want.r.map((x, k) => Math.abs(x - out.model!.ratings[k]!)))).toBeLessThan(0.005);
      expect(Math.abs(want.h - out.model!.firstPlayer)).toBeLessThan(0.002);
    }
  }, 30_000);
});

// ---------------------------------------------------------------- one event

describe('a recorded event', () => {
  const fit = { names: ['A', 'B', 'C'], r: [1, 0, -1], h: 0.3 };
  const g = (winner: 0 | 1) => ({ first: 0 as const, winner });
  const ev = {
    rounds: [
      {
        matches: [
          { a: 'A', b: 'B', score: [2, 0] as [number, number], games: [g(0), g(0)] },
          { a: 'C', b: 'A', score: [2, 1] as [number, number], games: [g(0), g(1), g(0)] },
          { a: 'C', b: null, games: [] },
          { a: 'B', b: 'Unknown', score: [2, 0] as [number, number], games: [g(0), g(0)] },
        ],
      },
    ],
    bracket: [{ matches: [{ a: 'B', b: 'C', score: [1, 0] as [number, number], games: [g(0)] }] }],
  };
  it('how often the stronger deck lost a match, against what the ratings expect', () => {
    const m = matchLuck(ev, fit)!;
    expect([m.matches, m.lost, m.leftOut]).toEqual([3, 1, 1]);
    const p = [1 - matchChance(seatAverage(1, 0.3), 0.3, 3), 1 - matchChance(seatAverage(2, 0.3), 0.3, 3), 1 - seatAverage(1, 0.3)];
    expect(m.expected.mean).toBeCloseTo(p[0]! + p[1]! + p[2]!, 12);
    expect(matchLuckWords(m)).toMatch(/^The stronger deck lost 1 of 3 matches \(33%\)\. By the ratings it should lose \d \(0 to \d\), so that is what chance gives\. 1 match is left out/);
    // a played event (people) is not judged
    expect(matchLuck({ ...ev, setup: { entrants: [{ name: 'A' }], seats: { A: 'you' } } as never }, fit)).toBeNull();
    expect(matchLuckWords({ matches: 100, lost: 60, leftOut: 0, expected: { mean: 35, sd: 5, lo: 27, hi: 43 } })).toContain('more than chance usually gives');
  });

  it('which events’ finishes can be judged', () => {
    const base: LuckEvent = { id: 1, simVersion: 13, bot: 'hard', config: { rounds: 9, top: 8, bestOf: 3 }, decks: { A: {}, B: {} }, rounds: [], bracket: [], standings: [], champion: null };
    const file = { decks: ['A', 'B'], pairs: [], manifest: { simVersion: 13, bot: { level: 'hard' } } } as unknown as H2HForecastFile;
    const yes = () => true;
    expect(fieldProblem(base, file, yes)).toBeNull();
    expect(fieldProblem({ ...base, simVersion: 9 }, file, yes)).toMatch(/another simulator version/);
    expect(fieldProblem({ ...base, bot: 'easy' }, file, yes)).toMatch(/other bots/);
    expect(fieldProblem({ ...base, custom: true }, file, yes)).toMatch(/not a plain Swiss event/);
    expect(fieldProblem({ ...base, setup: { day2: { minPoints: 18, rounds: 3 } } }, file, yes)).toMatch(/not a plain Swiss event/);
    expect(fieldProblem({ ...base, config: { rounds: 9, top: 0, bestOf: 3 } }, file, yes)).toMatch(/no top cut/);
    expect(fieldProblem(base, file, (d) => d !== 'B')).toMatch(/changed since/);
    expect(fieldProblem({ ...base, decks: { A: {}, X: {} } }, file, yes)).toMatch(/not rated/);
    expect(judgeable(file, [{ id: 7, ev: null }, { id: 1, ev: { ...base, simVersion: 9 } }])).toEqual({ ok: [], left: [{ id: 7, why: 'its file could not be loaded' }, { id: 1, why: 'it was played on another simulator version than the ratings' }] });
  });

  it('the newest one: the same numbers twice, every chance a chance, and the words', () => {
    const e = judged[judged.length - 1];
    if (!e) return;
    const { model, without } = modelWithout(h2h, [e]);
    expect(without).toEqual([e.id]);
    const t0 = performance.now();
    const c = fieldChances(model, eventField(e, model.names));
    expect(performance.now() - t0).toBeLessThan(10_000); // about half a second on a free machine
    expect(fieldChances(modelWithout(h2h, [e]).model, eventField(e, model.names))).toEqual(c);
    const l = eventLuck(e, model, c);
    expect(l.rows).toHaveLength(e.config!.top);
    expect(l.champion!.champion).toBe(true);
    expect(l.champion!.name).toBe(e.champion);
    for (const r of l.rows) {
      expect(r.cut).toBeGreaterThan(0);
      expect(r.cut).toBeLessThan(1);
      expect(r.title).toBeLessThanOrEqual(r.cut);
    }
    // the best-rated deck wins more often than the field's share, and loses most of the time
    expect(l.best.title).toBeGreaterThan(1 / l.players);
    expect(l.best.title).toBeLessThan(0.5);
    expect(surpriseWords(l)).toContain(`The champion, ${e.champion}, had a`);
    const html = renderToStaticMarkup(<EventLuckView e={l} chances={c} without={without} />);
    expect(html).toContain('🏆');
    expect(html).toContain('4,000 times by the forecast engine (seed 1)');
    const k = c.best[0]!;
    const all = judged.map(() => c);
    const f = finishLuck(k, judged.map((x) => finishIn(x, model.names[k]!)!), all)!;
    const deck = renderToStaticMarkup(<FinishLuckView name={model.names[k]!} f={f} chances={c} without={judged.map((x) => x.id)} left={[{ id: 25, why: 'it was played on another simulator version than the ratings' }]} />);
    expect(deck).toContain('Average Swiss place');
    expect(deck).toContain(swingText(f.titles));
    expect(deck).toContain('Not compared: event 25 (it was played on another simulator version than the ratings).');
    const matches = matchLuck(e, model)!;
    // 4 standard deviations either side of the expectation: the ratings judge their own simulator's matches fairly
    expect(Math.abs(matches.lost - matches.expected.mean)).toBeLessThan(4 * matches.expected.sd);
  }, 30_000);

  it('five events on one field share one run', () => {
    if (judged.length < 2) return;
    const model = modelFromH2HFile(h2h);
    const keys = new Set(judged.map((x) => fieldKey(eventField(x, model.names))));
    const formats = new Set(judged.map((x) => `${Object.keys(x.decks).sort().join()}${x.config!.rounds}${x.config!.top}${x.config!.bestOf}`));
    expect(keys.size).toBe(formats.size);
  });
});

// ---------------------------------------------------------------- the pages

describe('the luck panels', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('the deck table names each opponent, its rank and the chances', () => {
    const fit = { names: h2h.decks, r: h2h.model!.ratings, h: h2h.model!.firstPlayer };
    const k = byRating(fit)[0]!;
    const l = deckLuck(fit, k);
    const html = renderToStaticMarkup(<DeckLuckTable name={h2h.decks[k]!} luck={l} href={() => '#/x'} />);
    for (const r of l.rows) {
      expect(html).toContain(`rated #${r.rank} of ${h2h.decks.length}`);
      expect(html).toContain(`${chanceText(r.loses.game)} / ${chanceText(r.loses.match)}`);
    }
    expect(html).toContain('class="scroll-x"');
  });

  it('load on demand: neither the entry chunk nor the pages reach the panels or the forecast engine statically', () => {
    const heavy = ['src/lib/luck.ts', 'src/lib/forecast.ts', 'src/ui/luckData.ts', 'src/ui/components/luck/DeckLuckPanel.tsx', 'src/ui/components/luck/EventLuckPanel.tsx', 'src/ui/components/luck/BestDeckLine.tsx'];
    for (const entry of ['src/main.tsx', 'src/ui/pages/DeckProfile.tsx', 'src/ui/pages/Tournaments.tsx', 'src/ui/pages/Ratings.tsx']) {
      const g = [...importGraph([path.join(ROOT, entry)])].map(rel);
      for (const f of heavy) expect(g, `${entry} → ${f}`).not.toContain(f);
      const dynamic = [...importGraph([path.join(ROOT, entry)], { dynamic: true })].map(rel);
      expect(dynamic).toContain('src/lib/luck.ts');
    }
  });

  it('the panels reach no engine, bot or sim code beyond the card list, so they stay small', () => {
    const g = [...importGraph([path.join(ROOT, 'src/lib/luck.ts')])].map(rel);
    expect(g.filter((f) => /^src\/(ai|sim)\//.test(f) || f === 'src/engine/engine.ts')).toEqual([]);
  });

  it('are the owner’s switch, on by default', () => {
    expect(FEATURE_INFO.luck.default).toBe(true);
    expect(defaultSiteConfig().features.luck).toBe(true);
    expect(fs.readFileSync(path.join(ROOT, 'docs/SITE_CONFIG.md'), 'utf8')).toContain('`features.luck`');
  });

  it('the list check is the pool’s: the library’s current list of each deck', () => {
    const d = BUILTIN[0]!;
    expect(sameList(d.deck.name, { legends: d.deck.legends, main: [...d.deck.main].reverse() })).toBe(true);
    expect(sameList(d.deck.name, { legends: d.deck.legends, main: d.deck.main.slice(1) })).toBe(false);
    expect(sameList('No such deck', { legends: [], main: [] })).toBe(false);
    expect(h2h.manifest!.simVersion).toBeLessThanOrEqual(CURRENT_SIM_VERSION);
  });
});

describe('the words', () => {
  it('chances, odds, ranges and events', () => {
    expect([0.366, 0.0996, 0.0949, 0.0004, 0].map(chanceText)).toEqual(['37%', '10%', '9.5%', 'under 0.1%', 'under 0.1%']);
    expect([oneIn(0.137), oneIn(0.04), oneIn(0.45)]).toEqual(['about 1 time in 7', 'about 1 time in 25', 'about 1 time in 2']);
    expect(swingText({ mean: 2.735, sd: 1, lo: 1, hi: 4 })).toBe('2.7 (1 to 4)');
    expect(swingText({ mean: 11.06, sd: 4.9, lo: 4.2, hi: 20 })).toBe('11.1 (4.2 to 20)');
    expect([eventsWords([30]), eventsWords([30, 29, 28]), eventsWords([26, 28, 30])]).toEqual(['event 30', 'events 28 to 30', 'events 26, 28 and 30']);
    expect(chancesWords({ trials: 4000, seed: 1 }, [])).toContain('these ratings include the event’s own games');
    expect(plainFormat('Swiss 9 rounds (Bo3) + top 8')).toEqual({ rounds: 9, bestOf: 3, top: 8 });
    expect(plainFormat('Round robin')).toBeNull();
    expect(bestDeckWords({ name: 'X', players: 71, format: 'Swiss 9 rounds (Bo3) + top 8', top: 8, title: 0.137, cut: 0.54, trials: 4000 })).toBe(
      'Our best-rated deck, X, wins an event like the last one (71 decks, Swiss 9 rounds (Bo3) + top 8) about 1 time in 7 (14%) and makes its top 8 54% of the time, by 4,000 simulated events (seed 1) with the ratings taken as exactly right.',
    );
  });
});
