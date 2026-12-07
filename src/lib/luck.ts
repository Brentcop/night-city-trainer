// How much of the results is luck (ROADMAP3 LUCK-2; docs/RANDOMNESS.md §6): how often the stronger deck loses, and how far a
// deck's finishes swing by chance alone. Pure and seeded, so the same files and seed give the same numbers in Node and in
// the browser. Nothing here has a formula of its own for a game or a match:
//
//   - A game: the power ratings' prediction for the pairing, both seats averaged (`seatAverage`, what `predictPair`
//     gives, src/lib/ratingModel.ts), split by seat with `seatSplit`. A match: `matchOutcomes` (src/lib/forecast.ts): game 1's seat
//     a coin flip, then the loser goes first.
//   - "The stronger deck" of a pairing is the one the ratings put ahead. How often it loses (`loses`) is 1 − its chance.
//   - An event's chances (`FieldRun`): the forecast engine (`ForecastRun`) on the recorded event's own field, Swiss rounds,
//     best-of and top cut, the ratings taken as exactly right (no parameter draws), so what varies is luck alone: the
//     pairings, the seats and the games. LUCK_TRIALS tournaments from LUCK_SEED.
//   - Ratings without an event (`withoutEvents`): the head-to-head file with those events' games taken out and the ratings
//     fitted again from what is left, so an event is judged by ratings that did not see it. The file keeps each pairing's
//     games but not who went first, so the refit starts from the exact gradient of the removed games (their seats are in
//     the event) and treats the remaining games' seats as balanced for the small step it takes; tests/luck.test.ts
//     compares it with a fit on the games themselves.
//
// What it is not: the ratings' own uncertainty (Power ratings shows it), matchups that differ from the ratings beyond the
// shrunk head-to-heads, or how people play.
import { ForecastRun, matchOutcomes, seatSplit, tournamentOf, type ForecastModel, type H2HForecastFile } from './forecast';
import { invertSpd, seatAverage, type RatedGame } from './ratingModel';
import { isConstructedEvent } from './playFormat';
import { eventRatedGames, type GamesEvent, type StoredList } from './ratingGames';
import { entrantBase, isPlayedSetup, type EventSetup } from './eventFormats';
import { sigmoid } from './sigmoid';
/** A local binding, so a hot loop calls it directly (through the import it was 30% slower under the test runner). */
const σ = sigmoid;


/** Simulated tournaments per event format, and the seed they start from. A share of 13% is then good to about ±1 point. */
export const LUCK_TRIALS = 4000;
export const LUCK_SEED = 1;

// ---------------------------------------------------------------- one pairing

/** The chance to win a best-of-`bestOf` match from a seat-averaged game chance (game 1 a coin flip, then the loser first). */
export function matchChance(p: number, h: number, bestOf: number): number {
  const [first, second] = seatSplit(p, h);
  return matchOutcomes(first, second, bestOf).reduce((s, o) => s + (o.a > o.b ? o.p : 0), 0);
}

/** How often the stronger deck of a pairing loses. */
export interface Loses {
  /** a single game (the seat a coin flip) */
  game: number;
  /** a best of three */
  match: number;
}

/** At a rating difference (its sign does not matter): how often the deck ahead loses a game and a best of three. */
export function loses(d: number, h: number): Loses {
  const p = seatAverage(Math.abs(d), h);
  return { game: 1 - p, match: 1 - matchChance(p, h, 3) };
}

/** The ratings read here: a rating per deck and the going-first term. */
export interface LuckFit {
  names: readonly string[];
  r: readonly number[];
  h: number;
}

/** The decks by rating, best first (indices; equal ratings by name, so the order is one). */
export const byRating = (fit: LuckFit): number[] => fit.names.map((_, i) => i).sort((a, b) => fit.r[b]! - fit.r[a]! || (fit.names[a]! < fit.names[b]! ? -1 : 1));

export interface PairLuck {
  k: number;
  name: string;
  /** its place by rating, 1 = best */
  rank: number;
  /** why this opponent: the best other deck, the middle of the best 16, the middle of the library */
  kind: 'best' | 'top16' | 'middle';
  /** the deck's chance to win one game and a best of three against it */
  win: { game: number; match: number };
  /** whether the deck is the stronger one of the two */
  favourite: boolean;
  /** how often the stronger of the two loses */
  loses: Loses;
}

export interface DeckLuck {
  rank: number;
  of: number;
  rows: PairLuck[];
  /** over all its pairings where it is the stronger deck: how many, and how often it loses on average (null: none) */
  favoured: { pairs: number; of: number; loses: Loses | null };
}

const mean = (xs: readonly number[]) => xs.reduce((s, x) => s + x, 0) / Math.max(1, xs.length);

/** One deck's chances against typical opponents, and how often it loses as the favourite. */
export function deckLuck(fit: LuckFit, k: number): DeckLuck {
  const order = byRating(fit);
  const rank = order.indexOf(k) + 1;
  const others = order.filter((x) => x !== k);
  /** the opponent at this place, or the next one down when the place is the deck's own or taken */
  const taken = new Set<number>([k]);
  const pick = (place: number): number | null => {
    for (let i = Math.max(0, place - 1); i < order.length; i++) if (!taken.has(order[i]!)) return order[i]!;
    return null;
  };
  const rows: PairLuck[] = [];
  const add = (kind: PairLuck['kind'], x: number | null) => {
    if (x === null) return;
    taken.add(x);
    const d = fit.r[k]! - fit.r[x]!;
    const p = seatAverage(d, fit.h);
    rows.push({ k: x, name: fit.names[x]!, rank: order.indexOf(x) + 1, kind, win: { game: p, match: matchChance(p, fit.h, 3) }, favourite: d > 0, loses: loses(d, fit.h) });
  };
  add('best', others[0] ?? null);
  if (order.length >= 16) add('top16', pick(8));
  add('middle', pick(Math.ceil(order.length / 2)));
  const under = others.filter((x) => fit.r[k]! > fit.r[x]!).map((x) => loses(fit.r[k]! - fit.r[x]!, fit.h));
  return { rank, of: order.length, rows, favoured: { pairs: under.length, of: others.length, loses: under.length ? { game: mean(under.map((x) => x.game)), match: mean(under.map((x) => x.match)) } : null } };
}

// ---------------------------------------------------------------- the ratings without an event

/** A recorded event as the luck panels read it (public/tournaments/event-<id>.json fits). */
export interface LuckEvent extends GamesEvent {
  id: number | string;
  simVersion?: number;
  bot: string;
  custom?: boolean;
  /** the format of a non-Swiss event (absent for Swiss) */
  kind?: string;
  config?: { rounds: number; top: number; bestOf: number };
  decks: Readonly<Record<string, StoredList>>;
  setup?: Partial<EventSetup>;
  rounds: readonly { matches: readonly LuckMatch[] }[];
  bracket: readonly { matches: readonly LuckMatch[] }[];
  standings: readonly { deck: string }[];
  seeds?: readonly string[];
  champion: string | null;
}
interface LuckMatch {
  a: string;
  b: string | null;
  score?: readonly [number, number];
  games: readonly { first: 0 | 1; winner: 0 | 1 | 'tie' }[];
}

/** Whether the head-to-head file pooled this event. */
export const pooledIn = (file: H2HForecastFile, ev: Pick<LuckEvent, 'id'>): boolean => (file.manifest?.inputs?.events ?? []).some((e) => String(e.id) === String(ev.id));

/**
 * The head-to-head file as it would be without these events' games: their games out of its pairs, and its ratings and
 * going-first term fitted again (the prior's sd and the pair spread stay). Throws when a game to remove is not in the
 * file. Every event given must be pooled in the file on the lists it recorded (`fieldProblem`).
 */
export function withoutEvents(file: H2HForecastFile, events: readonly GamesEvent[]): H2HForecastFile {
  const m = file.model;
  if (!m) throw new Error('h2h.json has no model block');
  const n = file.decks.length;
  const idx = new Map(file.decks.map((x, i) => [x, i]));
  const games: RatedGame[] = events.flatMap((e) => eventRatedGames(e));
  const left = new Map(file.pairs.map(([i, j, w, g]) => [i * n + j, [i, j, w, g] as [number, number, number, number]]));
  // the gradient of what is left, at the file's ratings: the full fit's is zero there, so it is minus the removed games'
  const grad = new Float64Array(n + 1);
  for (const g of games) {
    const a = idx.get(g.a);
    const b = idx.get(g.b);
    const [i, j, s] = a !== undefined && b !== undefined && a < b ? [a, b, g.s] : [b, a, 1 - g.s];
    const row = i === undefined || j === undefined ? undefined : left.get(i * n + j);
    if (!row || row[3] < 1) throw new Error(`a game of ${g.a} against ${g.b} is not in the head-to-head file`);
    row[2] -= s;
    row[3] -= 1;
    const sgn = g.first === 0 ? 1 : -1;
    const d = g.s - σ(m.ratings[a!]! - m.ratings[b!]! + sgn * m.firstPlayer);
    grad[a!]! -= d;
    grad[b!]! += d;
    grad[n]! -= sgn * d;
  }
  const pairs = [...left.values()].filter((p) => p[3] > 0);
  const P2 = 1 / (m.priorSd ?? 1) ** 2;
  /** the expected wins of each deck (and of the player going first) over what is left, seats balanced */
  const expected = (r: ArrayLike<number>, h: number): Float64Array => {
    const e = new Float64Array(n + 1);
    for (const [i, j, , g] of pairs) {
      const d = r[i]! - r[j]!;
      const p1 = σ(d + h);
      const p2 = σ(d - h);
      const x = (g * (p1 + p2)) / 2;
      e[i]! += x;
      e[j]! -= x;
      e[n]! += (g * (p1 - p2)) / 2;
    }
    return e;
  };
  const H: number[][] = Array.from({ length: n + 1 }, (_, i) => Array.from({ length: n + 1 }, (_, j) => (i === j && i < n ? P2 : 0)));
  for (const [i, j, , g] of pairs) {
    const d = m.ratings[i]! - m.ratings[j]!;
    const p1 = σ(d + m.firstPlayer);
    const p2 = σ(d - m.firstPlayer);
    const w = (g * (p1 * (1 - p1) + p2 * (1 - p2))) / 2;
    H[i]![i]! += w;
    H[j]![j]! += w;
    H[i]![j]! -= w;
    H[j]![i]! -= w;
    H[n]![n]! += w;
  }
  if (H[n]![n]! <= 0) H[n]![n] = 1;
  const inv = invertSpd(H);
  const r0 = m.ratings;
  const r = Float64Array.from(r0);
  let h = m.firstPlayer;
  const e0 = expected(r0, m.firstPlayer);
  for (let it = 0; it < 50; it++) {
    const e = expected(r, h);
    const g = grad.map((x, q) => x - (e[q]! - e0[q]!) - (q < n ? P2 * (r[q]! - r0[q]!) : 0));
    let moved = 0;
    for (let q = 0; q <= n; q++) {
      let step = 0;
      for (let k = 0; k <= n; k++) step += inv[q]![k]! * g[k]!;
      if (q < n) r[q]! += step;
      else h += step;
      moved = Math.max(moved, Math.abs(step));
    }
    if (moved < 1e-8) break;
  }
  const gone = new Set(events.map((e) => String((e as { id?: unknown }).id)));
  const inputs = file.manifest?.inputs;
  return {
    ...file,
    games: (file.games ?? file.pairs.reduce((s, p) => s + p[3], 0)) - games.length,
    pairs,
    model: { ...m, ratings: [...r], firstPlayer: h },
    ...(file.manifest ? { manifest: { ...file.manifest, ...(inputs ? { inputs: { ...inputs, events: (inputs.events ?? []).filter((e) => !gone.has(String(e.id))) } } : {}) } } : {}),
  };
}

// ---------------------------------------------------------------- which events

/** The field and format of an event, for the engine: its decks (indices into the model, each once) and its tournament. */
export interface EventField {
  entrants: number[];
  rounds: number;
  bestOf: 1 | 3 | 5;
  top: number;
}

/** Two events with one field and format share their chances. */
export const fieldKey = (f: EventField): string => `${f.rounds}:${f.bestOf}:${f.top}:${f.entrants.join(',')}`;

/**
 * Why the luck of an event's finishes can't be worked out, in words, or null. Only a plain Swiss event with a top cut, on
 * the simulator version the ratings are fitted on, whose every deck is rated on the list it played there.
 * `sameList`: whether a deck's stored list is the library's current one (the ratings pool games on current lists only).
 */
export function fieldProblem(ev: LuckEvent, file: H2HForecastFile, sameList: (deck: string, list: StoredList) => boolean): string | null {
  if ((ev.simVersion ?? null) !== (file.manifest?.simVersion ?? null)) return 'it was played on another simulator version than the ratings';
  if (file.manifest?.bot?.level && ev.bot !== file.manifest.bot.level) return 'it was played by other bots than the ratings';
  if (!isConstructedEvent(ev)) return 'it was played in another format than constructed';
  if (ev.custom || ev.kind || ev.setup) return 'it is not a plain Swiss event (another format, two days, or pairings set by hand)';
  if (!ev.config || !(ev.config.rounds > 0) || !(ev.config.top >= 2)) return 'it had no top cut';
  const names = new Set(file.decks);
  const entrants = Object.keys(ev.decks);
  if (entrants.some((d) => !names.has(d) || !sameList(d, ev.decks[d]!))) return 'some of its decks have been changed since or are not rated';
  return null;
}

/** The event's field for the engine (an event `fieldProblem` passes), its decks in the model's order so one field is one run. */
export function eventField(ev: LuckEvent, names: readonly string[]): EventField {
  const idx = new Map(names.map((x, i) => [x, i]));
  return { entrants: Object.keys(ev.decks).map((d) => idx.get(d)!).sort((a, b) => a - b), rounds: ev.config!.rounds, bestOf: ev.config!.bestOf as 1 | 3 | 5, top: ev.config!.top };
}

// ---------------------------------------------------------------- an event's chances

/** What chance alone does in an event's field, over the simulated tournaments. */
export interface FieldChances {
  field: EventField;
  players: number;
  trials: number;
  seed: number;
  /** per deck of the model (NaN when it is not in the field): its chance to make the cut and to win the event */
  cut: number[];
  title: number[];
  /** per deck: the chance of each Swiss place, index 0 = first */
  places: Float64Array[];
  /** the chance that exactly k of the `top` best-rated decks of the field make the cut, k = 0 to top */
  favourites: number[];
  /** those decks (model indices), best first */
  best: number[];
}

/** One event's field played LUCK_TRIALS times with the ratings taken as exactly right, in slices (`advance`, as the Forecast page). */
export class FieldRun {
  readonly field: EventField;
  private readonly model: ForecastModel;
  private readonly run: ForecastRun;
  private readonly places: Float64Array[];
  private readonly favourites: Float64Array;
  private readonly best: number[];
  readonly trials: number;
  readonly seed: number;
  constructor(model: ForecastModel, field: EventField, o: { trials?: number; seed?: number } = {}) {
    this.model = model;
    this.trials = o.trials ?? LUCK_TRIALS;
    this.seed = o.seed ?? LUCK_SEED;
    const P = field.entrants.length;
    const t = tournamentOf({ players: P, rounds: field.rounds, bestOf: field.bestOf, top: field.top, playCut: true });
    this.field = { ...field, top: t.top };
    this.places = model.names.map(() => new Float64Array(0));
    for (const k of field.entrants) this.places[k] = new Float64Array(P);
    const inField = new Set(field.entrants);
    this.best = byRating(model).filter((k) => inField.has(k)).slice(0, t.top);
    const isBest = new Set(this.best);
    this.favourites = new Float64Array(this.best.length + 1);
    this.run = new ForecastRun(model, { entrants: field.entrants }, t, {
      draws: 1,
      trials: this.trials,
      seed: this.seed,
      uncertainty: false,
      observe: (standings, cut) => {
        let hits = 0;
        for (let i = 0; i < standings.length; i++) {
          this.places[standings[i]!]![i]!++;
          if (i < cut && isBest.has(standings[i]!)) hits++;
        }
        this.favourites[hits]!++;
      },
    });
  }
  /** Play tournaments until `stop()` says so or all are played; false when done. */
  advance(stop: () => boolean): boolean {
    return this.run.advance(stop);
  }
  get finished() {
    return this.run.finished;
  }
  get progress() {
    return this.run.progress;
  }
  result(): FieldChances {
    const res = this.run.result();
    const n = this.model.names.length;
    const cut = new Array<number>(n).fill(Number.NaN);
    const title = new Array<number>(n).fill(Number.NaN);
    for (const d of res.decks) {
      cut[d.k] = d.conversion.mean;
      title[d.k] = d.title!.mean;
    }
    return {
      field: this.field,
      players: this.field.entrants.length,
      trials: this.trials,
      seed: this.seed,
      cut,
      title,
      places: this.places.map((p) => p.map((x) => x / this.trials)),
      favourites: [...this.favourites].map((x) => x / this.trials),
      best: this.best,
    };
  }
}

/** A field's chances in one go (Node, tests). */
export function fieldChances(model: ForecastModel, field: EventField, o: { trials?: number; seed?: number } = {}): FieldChances {
  const run = new FieldRun(model, field, o);
  while (run.advance(() => false));
  return run.result();
}

// ---------------------------------------------------------------- sums of chances

/** A number that varies by chance: its mean, spread, and the 5th to 95th percentile. */
export interface Swing {
  mean: number;
  sd: number;
  lo: number;
  hi: number;
}

/** The chance of k successes, k = 0 to n, of independent events with these chances. */
export function successes(ps: readonly number[]): number[] {
  let dist = [1];
  for (const p of ps) {
    const next = new Array<number>(dist.length + 1).fill(0);
    dist.forEach((x, k) => {
      next[k]! += x * (1 - p);
      next[k + 1]! += x * p;
    });
    dist = next;
  }
  return dist;
}

/** The swing of a whole number whose chances are given from `from` up (5th and 95th percentiles of the distribution). */
export function swingOf(dist: ArrayLike<number>, from = 0): Swing {
  let m = 0;
  let s2 = 0;
  for (let i = 0; i < dist.length; i++) m += dist[i]! * (from + i);
  for (let i = 0; i < dist.length; i++) s2 += dist[i]! * (from + i - m) ** 2;
  const at = (q: number) => {
    let c = 0;
    for (let i = 0; i < dist.length; i++) if ((c += dist[i]!) >= q - 1e-12) return from + i;
    return from + dist.length - 1;
  };
  return { mean: m, sd: Math.sqrt(s2), lo: at(0.05), hi: at(0.95) };
}

const convolve = (a: ArrayLike<number>, b: ArrayLike<number>): Float64Array => {
  const out = new Float64Array(a.length + b.length - 1);
  for (let i = 0; i < a.length; i++) if (a[i]) for (let j = 0; j < b.length; j++) out[i + j]! += a[i]! * b[j]!;
  return out;
};

// ---------------------------------------------------------------- a deck over several events

/** A deck's recorded result in one event. */
export interface ActualFinish {
  event: number | string;
  place: number;
  cut: boolean;
  champion: boolean;
}

/** What a deck did in a set of events, against what chance alone does with a deck of its rating. */
export interface FinishLuck {
  events: (number | string)[];
  actual: { titles: number; cuts: number; place: number };
  titles: Swing;
  cuts: Swing;
  /** the average place over these events, and the place in a single one of them (the first event's field) */
  place: Swing;
  single: Swing;
  players: number;
  top: number;
}

/** Deck k's finishes against the chances of each event's field (`chances[i]` is finish i's event). */
export function finishLuck(k: number, finishes: readonly ActualFinish[], chances: readonly FieldChances[]): FinishLuck | null {
  if (!finishes.length || finishes.length !== chances.length) return null;
  const n = finishes.length;
  let sum: Float64Array = Float64Array.of(1);
  for (const c of chances) sum = convolve(sum, c.places[k]!);
  // `sum` starts at n (every place is at least 1)
  const total = swingOf(sum, n);
  return {
    events: finishes.map((f) => f.event),
    actual: { titles: finishes.filter((f) => f.champion).length, cuts: finishes.filter((f) => f.cut).length, place: mean(finishes.map((f) => f.place)) },
    titles: swingOf(successes(chances.map((c) => c.title[k]!))),
    cuts: swingOf(successes(chances.map((c) => c.cut[k]!))),
    place: { mean: total.mean / n, sd: total.sd / n, lo: total.lo / n, hi: total.hi / n },
    single: swingOf(chances[0]!.places[k]!, 1),
    players: chances[0]!.players,
    top: chances[0]!.field.top,
  };
}

/** A deck's recorded finish in an event (its Swiss place, as the deck page counts finishes), or null when it was not in it. */
export function finishIn(ev: LuckEvent, deck: string): ActualFinish | null {
  const i = ev.standings.findIndex((s) => s.deck === deck);
  if (i < 0) return null;
  return { event: ev.id, place: i + 1, cut: i < (ev.config?.top ?? 0), champion: ev.champion === deck };
}

// ---------------------------------------------------------------- one event

export interface EventRow {
  name: string;
  place: number;
  cut: number;
  title: number;
  champion: boolean;
}

/** How surprising an event's champion and top cut were. */
export interface EventLuck {
  /** the decks that made the cut, by Swiss place, with the chance each had before it */
  rows: EventRow[];
  champion: EventRow | null;
  /** the chance that an event of this field is won by a deck with the champion's chance or less */
  championThisUnlikely: number | null;
  /** the best-rated deck of the field */
  best: EventRow;
  /** how many of the `top` best-rated decks made the cut, and what chance gives */
  favourites: { actual: number; expected: Swing };
  top: number;
  players: number;
}

export function eventLuck(ev: LuckEvent, model: Pick<ForecastModel, 'names'>, c: FieldChances): EventLuck {
  const idx = new Map(model.names.map((x, i) => [x, i]));
  const row = (name: string): EventRow => {
    const k = idx.get(name)!;
    return { name, place: ev.standings.findIndex((s) => s.deck === name) + 1, cut: c.cut[k]!, title: c.title[k]!, champion: ev.champion === name };
  };
  const top = c.field.top;
  const made = ev.standings.slice(0, top).map((s) => s.deck);
  const champion = ev.champion ? row(ev.champion) : null;
  const best = new Set(c.best);
  return {
    rows: made.map(row),
    champion,
    championThisUnlikely: champion ? c.field.entrants.reduce((s, k) => s + (c.title[k]! <= champion.title ? c.title[k]! : 0), 0) : null,
    best: row(model.names[c.best[0]!]!),
    favourites: { actual: made.filter((d) => best.has(idx.get(d)!)).length, expected: swingOf(c.favourites) },
    top,
    players: c.players,
  };
}

/** How often the stronger deck lost a match of an event, against what the ratings expect. */
export interface MatchLuck {
  /** matches between two differently rated decks, with a winner */
  matches: number;
  lost: number;
  expected: Swing;
  /** matches left out: a deck the ratings do not know, a deck against its own copy, or a tie */
  leftOut: number;
}

/**
 * Over an event's matches (Swiss and bracket; byes are none): how often the deck the ratings put ahead lost, and how often
 * it should have (each match's own chance, at the best-of it was played to). None for a played event, or
 * one of another format than constructed.
 */
export function matchLuck(ev: Pick<LuckEvent, 'rounds' | 'bracket' | 'setup' | 'playFormat'>, fit: LuckFit): MatchLuck | null {
  if (isPlayedSetup(ev.setup) || !isConstructedEvent(ev)) return null;
  const idx = new Map(fit.names.map((x, i) => [x, i]));
  const entrants = ev.setup?.entrants;
  const base = (name: string) => entrantBase(entrants ? { entrants } : null, name);
  const chances: number[] = [];
  let lost = 0;
  let leftOut = 0;
  for (const part of [...ev.rounds, ...ev.bracket])
    for (const m of part.matches) {
      if (!m.b) continue;
      const a = idx.get(base(m.a));
      const b = idx.get(base(m.b));
      const won: [number, number] = m.score ? [m.score[0], m.score[1]] : [m.games.filter((g) => g.winner === 0).length, m.games.filter((g) => g.winner === 1).length];
      if (a === undefined || b === undefined || a === b || fit.r[a] === fit.r[b] || won[0] === won[1]) {
        leftOut++;
        continue;
      }
      const d = fit.r[a]! - fit.r[b]!;
      const bestOf = 2 * Math.max(won[0], won[1]) - 1;
      chances.push(1 - matchChance(seatAverage(Math.abs(d), fit.h), fit.h, bestOf));
      if (won[0] > won[1] !== d > 0) lost++;
    }
  return { matches: chances.length, lost, expected: swingOf(successes(chances)), leftOut };
}
