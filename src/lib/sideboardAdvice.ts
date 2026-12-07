// Sideboard guide (2026-12-07; page #/sideboard, src/ui/pages/Sideboard.tsx): given my deck with a sideboard and what I
// am facing, which sideboard cards to bring in, and why. Pure, Node and browser: the data file and the decks are handed
// in, nothing is read, no clock.
//
// The data is public/data/sideboard.json (kind 'nct-sideboard', schema 1), written by scripts/build-sideboard.ts from the
// tracked optimizer reports and checked by check:data:
//   - runs: per-matchup optimizer runs of a deck against one opponent (`optimize.ts <deck> --vs <opp>`, reports/, main-deck
//     swaps with any card) and sideboard runs (`--sideboard`, reports/sideboard/, swaps of a main card for a card of the
//     deck's sideboard pool). Only their nominees reached held-out games, and only those figures are kept: screening only
//     nominates and is never shown. A sideboard swap's games are those of the main deck it makes, so both kinds measure
//     the same question; where both bots measured one swap, the Hard bot's figure decides (the reference bot), and a
//     swap measured by the Medium bot alone says so.
//   - cards: for every card in the analysis, in how many library lists that play it games where it was drawn were won
//     more often, less often, or could not tell (Newcombe's 95% range, drawGap in src/lib/rateInterval.ts). An
//     association, never a card's value or a gain.
//
// The words, defined once here:
//   - A swap's class (`swapClass`): 'gain' when its run adopted it (the corrected lower bound above the run's bar),
//     'worse' when its run rejected it, 'lean' when neither and its held-out mean is at least LEAN_POINTS (the same 2
//     points scripts/eor-build.ts asks of a swap to earn a sideboard slot), else 'none'.
//   - A card's verdict against one deck (`cardCall`): 'in' (a swap bringing it in gained), 'consider' (could not tell,
//     leaning to a gain), 'no-gain', 'worse' (every swap tried was rejected), 'not-nominated' (in a sideboard run's pool,
//     but screening did not nominate it, so it has no held-out games), 'unmeasured' (no run tried it).
//   - Which bot decides (`cardCall`): a swap measured by both bots takes the Hard bot's figure. And since 2026-12-07 (the
//     owner's "yes, do it"): when a card's verdict would be 'in' or 'consider' on a swap only the Medium bot measured,
//     and the Hard bot measured other swaps bringing the same card in against the same opponent (another card out),
//     the Hard bot's measurements decide the card alone; the Medium one is kept, set aside, as `overruled` when it would
//     have read better. That is an estimate, and the words say so (`callWhy`): a different card goes out in Hard's
//     swaps, so they stand in for the swap Hard did not play. A Medium-only 'no-gain' or 'worse' is left as it is.
//     Played out on Hard, the swap itself decides by the first rule, and nothing is borrowed.
//   - Basis: 'measured' (a run of this list against this opponent's list), 'estimate' (borrowed from the nearest measured
//     opponent: most Legends shared, then the same colour pill; never a measurement of this deck), 'none'.
//   - A set of opponents (a trio, some Legends, the likely field) is each library list once, equally weighted: how often
//     each is played is not known, and the words say so.
import { CARD_BY_ID, cardLabel } from '../engine/cards';
import { deckColors, listFingerprint } from '../engine/deck';
import type { DeckList } from '../engine/types';
import { strengthOf, type Strength } from './findings';
import { CURRENT_SIM_VERSION } from './playedRecord';
import { drawGap, gapSide } from './rateInterval';

export const SIDEBOARD_KIND = 'nct-sideboard';
export const SIDEBOARD_SCHEMA = 1;
export const SIDEBOARD_FILE = 'public/data/sideboard.json';
/** A could-not-tell swap leans to a gain from this held-out mean on (points; scripts/eor-build.ts MIN_GAIN). */
export const LEAN_POINTS = 2;

// ---------------------------------------------------------------- the data file

/** One nominee's held-out figures (fractions of a game: 0.046 is 4.6 points). */
export interface SbSwap {
  cut: string;
  add: string;
  games: number;
  mean: number;
  /** the run's corrected interval (for its looks and nominees) */
  lower: number;
  upper: number;
  /** the paired standard error, for the plain 95% interval */
  se: number;
  outcome: 'adopt' | 'reject' | 'inconclusive';
  /** 'futility' when the run stopped it early for showing no gain */
  stopped?: string;
}

export interface SbRun {
  /** the report's path from the repository root */
  file: string;
  /** 'between': a sideboard run (swaps of a main card for a card of the pool); 'main': a main-deck run (any card) */
  kind: 'between' | 'main';
  /** listFingerprint of the main deck it measured */
  list: string;
  deck: string;
  opp: string;
  oppFile: string;
  oppList: string;
  /** canonical bot: 'hard' or 'medium' */
  bot: string;
  simVersion: number;
  date: string;
  /** the adoption bar, points */
  minGain: number;
  /** a sideboard run's pool (the measured deck's sideboard, card ids, each once); [] for a main-deck run */
  pool: string[];
  swaps: SbSwap[];
}

/** Per card: [lists drawn-and-won more, drawn-and-won less, could not tell, too few games]. */
export type CardAssoc = [number, number, number, number];

export interface SideboardData {
  kind: typeof SIDEBOARD_KIND;
  schema: typeof SIDEBOARD_SCHEMA;
  simVersion: number;
  /** every report read, and the analysis */
  sources: string[];
  /** reports left out, and why */
  leftOut: { file: string; why: string }[];
  runs: SbRun[];
  cards: { file: string; bot: string | null; simVersion: number | null; asOf: string | null; byCard: Record<string, CardAssoc> };
}

/** Whether a parsed JSON value is a sideboard data file of this schema (the page's guard; the builder writes it). */
export function isSideboardData(v: unknown): v is SideboardData {
  const o = v as Partial<SideboardData> | null;
  return !!o && o.kind === SIDEBOARD_KIND && o.schema === SIDEBOARD_SCHEMA && Array.isArray(o.runs) && !!o.cards && typeof o.cards.byCard === 'object';
}

// ---------------------------------------------------------------- reading a report (the builder's pure half)

/** The parts of an optimizer report's JSON twin read here (scripts/optimize.ts). */
export interface OptimizeReport {
  deck?: string;
  file?: string;
  vs?: string;
  vsFile?: string;
  date?: string;
  bot?: string;
  nominees?: { label: string; outcome?: string; stopped?: string; heldOut?: { games: number; mean: number; lower: number; upper: number; z?: number }; byOpp?: { games: number; mean: number; se: number }[] }[];
  manifest?: { simVersion?: number; createdAt?: string; decks?: { id: string; file?: string }[]; field?: { mode?: string; deckIds?: string[] }; adoption?: { minGainPp?: number } };
}

/** The canonical bot of a report ('lookahead' and 'best' are Medium). */
export const canonicalBot = (bot: string | undefined): string => (bot === 'lookahead' || bot === 'best' || bot === 'medium' ? 'medium' : bot ?? '?');

const r4 = (x: number) => Math.round(x * 10_000) / 10_000;

/**
 * A report's one-card swaps with held-out games, as card ids (`findId` turns a card's name into its id; a swap whose
 * card it does not know, and a Legend swap, are left out: Legends cannot be sideboarded).
 */
export function swapsOf(r: OptimizeReport, findId: (name: string) => string | null): SbSwap[] {
  const out: SbSwap[] = [];
  for (const n of r.nominees ?? []) {
    const m = /^-1 (.+?) \/ \+1 (.+)$/.exec(n.label);
    const h = n.heldOut;
    if (!m || !h || !(h.games > 0)) continue;
    const cut = findId(m[1]!);
    const add = findId(m[2]!);
    if (!cut || !add) continue;
    // the paired SE over all its games: the one opponent's (a vs run has one), else from the z of the last look
    const opp = n.byOpp?.length === 1 ? n.byOpp[0] : undefined;
    const se = opp ? opp.se : h.z ? Math.abs(h.mean / h.z) : 0;
    const outcome = n.outcome === 'adopt' || n.outcome === 'reject' ? n.outcome : 'inconclusive';
    out.push({ cut, add, games: h.games, mean: r4(h.mean), lower: r4(h.lower), upper: r4(h.upper), se: r4(se), outcome, ...(n.stopped ? { stopped: n.stopped } : {}) });
  }
  return out;
}

/** A report's kind by its field mode ('vs:<file>' or 'vs:<file>:sideboard'), or null when it is not a run against one deck. */
export function runKindOf(r: OptimizeReport): SbRun['kind'] | null {
  const mode = r.manifest?.field?.mode ?? '';
  if (!mode.startsWith('vs:')) return null;
  return mode.endsWith(':sideboard') ? 'between' : 'main';
}

// ---------------------------------------------------------------- card associations (the builder's pure half)

/** The figures of one card in one list read here (src/analysis/analyze.ts CardStat; JSON turns NaN into null). */
export interface AssocCard {
  id: string;
  seenGames: number;
  wrSeen: number | null;
  wrNotSeen: number | null;
}

/** Which side of zero a card's gap when drawn is (drawGap's Newcombe 95% range): 1 above, -1 below, 0 reaches it, null too few games. */
export function drawSide(c: AssocCard, games: number): 1 | 0 | -1 | null {
  const g = drawGap(c, games);
  return g ? gapSide(g) : null;
}

/** Per card, over the lists of an analysis: [above, below, could not tell, too few games]. */
export function cardAssociations(decks: readonly { games: number; cards: readonly AssocCard[] }[]): Record<string, CardAssoc> {
  const out = new Map<string, CardAssoc>();
  for (const d of decks)
    for (const c of d.cards) {
      const a = out.get(c.id) ?? [0, 0, 0, 0];
      const s = drawSide(c, d.games);
      a[s === 1 ? 0 : s === -1 ? 1 : s === 0 ? 2 : 3]++;
      out.set(c.id, a);
    }
  return Object.fromEntries([...out].sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)));
}

// ---------------------------------------------------------------- decks

export interface DeckInfo {
  file: string;
  name: string;
  legends: readonly string[];
  main: readonly string[];
  sideboard: readonly string[];
  /** listFingerprint (Legends and main deck) */
  list: string;
  /** colour pill ("RRG") */
  pill: string;
}

export function deckInfo(file: string, deck: Pick<DeckList, 'name' | 'legends' | 'main' | 'sideboard'>): DeckInfo {
  return { file, name: deck.name, legends: deck.legends, main: deck.main, sideboard: deck.sideboard ?? [], list: listFingerprint(deck), pill: deckColors(deck as DeckList) };
}

/** A tournament build shares its parent's list: never an opponent of its own (src/lib/listTwin.ts isTournamentBuild). */
const isBuild = (file: string) => /-eor\.txt$/.test(file);

/** The opponents' pool: library decks, tournament builds left out, one deck per list (the first in order). */
export function opponentPool(decks: readonly DeckInfo[]): DeckInfo[] {
  const seen = new Set<string>();
  const out: DeckInfo[] = [];
  for (const d of decks) {
    if (isBuild(d.file) || seen.has(d.list)) continue;
    seen.add(d.list);
    out.push(d);
  }
  return out;
}

const legendName = (id: string) => {
  const c = CARD_BY_ID[id];
  return c ? cardLabel(c) : id;
};
export const trioKey = (legends: readonly string[]): string => [...legends].sort().join('+');

/** Whether every Legend asked for is in the deck (each copy counted once). */
function hasLegends(d: DeckInfo, want: readonly string[]): boolean {
  const left = [...d.legends];
  for (const w of want) {
    const i = left.indexOf(w);
    if (i < 0) return false;
    left.splice(i, 1);
  }
  return true;
}

export interface Weighted {
  deck: DeckInfo;
  weight: number;
}
export interface OpponentSet {
  decks: Weighted[];
  /** what the set is, and the weighting assumption, in words */
  words: string;
}

export type OpponentQuery = { kind: 'deck'; file: string } | { kind: 'legends'; legends: readonly string[] };

/** The library decks a query stands for, each list equally weighted. */
export function opponentsFor(q: OpponentQuery, pool: readonly DeckInfo[]): OpponentSet {
  if (q.kind === 'deck') {
    const d = pool.find((x) => x.file === q.file);
    return d ? { decks: [{ deck: d, weight: 1 }], words: `${d.name}: one library list.` } : { decks: [], words: 'That deck is not in the library.' };
  }
  const want = q.legends.filter(Boolean);
  if (!want.length) return { decks: [], words: 'Choose one to three Legends.' };
  const names = want.map(legendName);
  const exact = want.length === 3;
  const hits = pool.filter((d) => (exact ? trioKey(d.legends) === trioKey(want) : hasLegends(d, want)));
  const who = exact ? `this trio (${names.join(' / ')})` : `${names.join(' and ')}${want.length === 1 ? '' : ' together'}, with any other Legends`;
  if (!hits.length) return { decks: [], words: `No library list plays ${who}.` };
  return {
    decks: hits.map((deck) => ({ deck, weight: 1 / hits.length })),
    words: `${hits.length === 1 ? 'One library list plays' : `${hits.length} library lists play`} ${who}. ${hits.length > 1 ? 'Each list counts once and equally: how often each is played is not known, so this is an assumption.' : ''}`.trim(),
  };
}

// ---------------------------------------------------------------- one card against one deck

export type SwapClass = 'gain' | 'lean' | 'none' | 'worse';
export function swapClass(s: Pick<SbSwap, 'outcome' | 'mean'>): SwapClass {
  if (s.outcome === 'adopt') return 'gain';
  if (s.outcome === 'reject') return 'worse';
  return s.mean * 100 >= LEAN_POINTS - 1e-9 ? 'lean' : 'none';
}

export interface Measurement {
  run: SbRun;
  swap: SbSwap;
  cls: SwapClass;
  /** the strength word of the held-out figure as a change (src/lib/findings.ts strengthOf: a paired, staged effect) */
  strength: Strength;
  /** another bot measured the same swap and this one decides (the Hard bot), or this is the only bot that did */
  decides: boolean;
}

/** The strength of a swap's held-out figure by the evidence page's rule. */
export function swapStrength(s: SbSwap, run: Pick<SbRun, 'simVersion' | 'bot'>, current = CURRENT_SIM_VERSION): Strength {
  return strengthOf(
    {
      estimate: s.mean,
      baseline: 0,
      lower: s.lower,
      upper: s.upper,
      p95: [s.mean - 1.96 * s.se, s.mean + 1.96 * s.se],
      n: s.games,
      method: 'paired-staged',
      nature: 'effect',
      corrected: s.lower > 0 || s.upper < 0,
      simVersion: run.simVersion,
      bot: run.bot,
    },
    current,
  );
}

export type Verdict = 'in' | 'consider' | 'no-gain' | 'worse' | 'not-nominated' | 'unmeasured';
const CLASS_VERDICT: Record<SwapClass, Verdict> = { gain: 'in', lean: 'consider', none: 'no-gain', worse: 'worse' };
const CLASS_RANK: Record<SwapClass, number> = { gain: 3, lean: 2, none: 1, worse: 0 };
const BOT_RANK = (bot: string) => (bot === 'hard' ? 1 : 0);

export interface CardCall {
  card: string;
  /** copies in the sideboard */
  copies: number;
  verdict: Verdict;
  /** the measurement the verdict rests on (the best deciding one), null without one */
  best: Measurement | null;
  /** every measurement of a swap bringing this card in, the deciding ones first */
  all: Measurement[];
  /**
   * the Medium-only measurement that would have made the verdict 'in' or 'consider', set aside because the Hard bot's
   * runs of other swaps with this card show less (the header's rule; an estimate); absent otherwise
   */
  overruled?: Measurement;
}

/** The runs of my list against one opponent list. */
export const runsVs = (data: SideboardData, my: Pick<DeckInfo, 'list'>, oppList: string): SbRun[] => data.runs.filter((r) => r.list === my.list && r.oppList === oppList);

const byDecision = (a: Measurement, b: Measurement) =>
  Number(b.decides) - Number(a.decides) || CLASS_RANK[b.cls] - CLASS_RANK[a.cls] || b.swap.mean - a.swap.mean || BOT_RANK(b.run.bot) - BOT_RANK(a.run.bot) || a.swap.cut.localeCompare(b.swap.cut);

/** One sideboard card against the deck these runs measured. */
export function cardCall(my: DeckInfo, runs: readonly SbRun[], card: string): CardCall {
  const copies = my.sideboard.filter((c) => c === card).length;
  const ms: Omit<Measurement, 'decides'>[] = [];
  for (const run of runs)
    for (const swap of run.swaps)
      if (swap.add === card && my.main.includes(swap.cut)) ms.push({ run, swap, cls: swapClass(swap), strength: swapStrength(swap, run) });
  // one swap measured by two bots: the Hard bot's figure decides
  const topBot = new Map<string, number>();
  for (const m of ms) topBot.set(m.swap.cut, Math.max(topBot.get(m.swap.cut) ?? 0, BOT_RANK(m.run.bot)));
  const all: Measurement[] = ms.map((m) => ({ ...m, decides: BOT_RANK(m.run.bot) === topBot.get(m.swap.cut) })).sort(byDecision);
  const first = all.find((m) => m.decides) ?? null;
  // a Medium-only 'in' or 'consider' while the Hard bot measured other swaps of this card: the Hard bot's figures decide
  const top = Math.max(0, ...all.map((m) => BOT_RANK(m.run.bot)));
  if (first && (first.cls === 'gain' || first.cls === 'lean') && BOT_RANK(first.run.bot) < top) {
    const hard: Measurement[] = all.map((m) => ({ ...m, decides: BOT_RANK(m.run.bot) === top })).sort(byDecision);
    const best = hard.find((m) => m.decides)!;
    const lower = CLASS_RANK[best.cls] < CLASS_RANK[first.cls];
    const overruled = lower ? hard.find((m) => m.run === first.run && m.swap === first.swap) : undefined;
    return { card, copies, verdict: CLASS_VERDICT[best.cls], best, all: hard, ...(overruled ? { overruled } : {}) };
  }
  const best = first;
  if (best) return { card, copies, verdict: CLASS_VERDICT[best.cls], best, all };
  const pooled = runs.some((r) => r.kind === 'between' && r.pool.includes(card));
  return { card, copies, verdict: pooled ? 'not-nominated' : 'unmeasured', best: null, all };
}

/** My sideboard's cards, each once, in the order they are listed. */
export const sideboardCards = (my: Pick<DeckInfo, 'sideboard'>): string[] => [...new Set(my.sideboard)];

// ---------------------------------------------------------------- one opponent deck

export type Basis = 'measured' | 'estimate' | 'none';

export interface Borrowed {
  /** the measured opponents the estimate is borrowed from (the nearest, all tied) */
  from: DeckInfo[];
  /** Legends they share with this deck (the most any of them shares) */
  shared: number;
  samePill: boolean;
  /** two Legends or more shared: a close estimate; one Legend or the pill alone: a loose one */
  close: boolean;
}

export interface DeckAdvice {
  opp: DeckInfo;
  basis: Basis;
  runs: SbRun[];
  borrowed: Borrowed | null;
  cards: CardCall[];
}

/** Legends two decks share, copies matched one to one. */
export function sharedLegends(a: readonly string[], b: readonly string[]): number {
  const left = [...b];
  let n = 0;
  for (const x of a) {
    const i = left.indexOf(x);
    if (i >= 0) {
      n++;
      left.splice(i, 1);
    }
  }
  return n;
}

/** The opponents measured against my list, as library decks (an opponent whose list is no longer in the library is left out). */
export function measuredOpponents(data: SideboardData, my: Pick<DeckInfo, 'list'>, pool: readonly DeckInfo[]): DeckInfo[] {
  const lists = new Set(data.runs.filter((r) => r.list === my.list).map((r) => r.oppList));
  return pool.filter((d) => lists.has(d.list));
}

/** The nearest measured opponents of a deck: most Legends shared, then the same pill; none when nothing is shared. */
export function nearestMeasured(opp: DeckInfo, measured: readonly DeckInfo[]): Borrowed | null {
  let bestKey = 0;
  let from: DeckInfo[] = [];
  for (const m of measured) {
    if (m.list === opp.list) continue;
    const shared = sharedLegends(opp.legends, m.legends);
    const key = shared * 2 + (m.pill === opp.pill ? 1 : 0);
    if (key === 0) continue;
    if (key > bestKey) {
      bestKey = key;
      from = [m];
    } else if (key === bestKey) from.push(m);
  }
  if (!from.length) return null;
  const shared = Math.floor(bestKey / 2);
  return { from, shared, samePill: bestKey % 2 === 1, close: shared >= 2 };
}

/** Which of a deck's verdicts stands for several borrowed ones: the most cautious when they differ. */
const CAUTION: readonly Verdict[] = ['worse', 'no-gain', 'not-nominated', 'consider', 'in', 'unmeasured'];

/** My sideboard against one opponent deck: measured when a run of my list met its list, else borrowed, else none. */
export function adviceVs(my: DeckInfo, opp: DeckInfo, data: SideboardData, pool: readonly DeckInfo[]): DeckAdvice {
  const cards = sideboardCards(my);
  const runs = runsVs(data, my, opp.list);
  if (runs.length) return { opp, basis: 'measured', runs, borrowed: null, cards: cards.map((c) => cardCall(my, runs, c)) };
  const borrowed = nearestMeasured(opp, measuredOpponents(data, my, pool));
  if (!borrowed) return { opp, basis: 'none', runs: [], borrowed: null, cards: cards.map((c) => cardCall(my, [], c)) };
  const per = borrowed.from.map((f) => runsVs(data, my, f.list));
  const calls = cards.map((c) => {
    const each = per.map((rs) => cardCall(my, rs, c));
    // several nearest: the most cautious verdict, its own measurement kept
    return each.reduce((a, b) => (CAUTION.indexOf(b.verdict) < CAUTION.indexOf(a.verdict) ? b : a));
  });
  return { opp, basis: 'estimate', runs: per.flat(), borrowed, cards: calls };
}

// ---------------------------------------------------------------- a set of opponents

export interface FieldCall {
  card: string;
  copies: number;
  /** weight by verdict and basis (an estimate close or loose: Borrowed.close) */
  weights: Partial<Record<Verdict, { measured: number; close: number; loose: number }>>;
  /** the verdict with the most weight among those with a basis; ties go to the more cautious */
  overall: Verdict;
  /** the share of the set's weight with any basis (measured or estimated) */
  covered: number;
  /** the share measured */
  measured: number;
}

export interface FieldAdvice {
  decks: DeckAdvice[];
  cards: FieldCall[];
  /** weight by basis */
  basis: Record<Basis, number>;
  /** the part of the estimated weight that is a loose estimate (one Legend or the pill alone) */
  loose: number;
}

export function adviceOver(my: DeckInfo, set: readonly Weighted[], data: SideboardData, pool: readonly DeckInfo[]): FieldAdvice {
  const decks = set.map((w) => adviceVs(my, w.deck, data, pool));
  const total = set.reduce((s, w) => s + w.weight, 0) || 1;
  const basis: Record<Basis, number> = { measured: 0, estimate: 0, none: 0 };
  let loose = 0;
  decks.forEach((d, i) => {
    basis[d.basis] += set[i]!.weight / total;
    if (d.basis === 'estimate' && !d.borrowed?.close) loose += set[i]!.weight / total;
  });
  const cards = sideboardCards(my).map((card, k) => {
    const weights: FieldCall['weights'] = {};
    let covered = 0;
    let measured = 0;
    decks.forEach((d, i) => {
      const w = set[i]!.weight / total;
      const call = d.cards[k]!;
      if (d.basis === 'none' || call.verdict === 'unmeasured') return;
      const slot = (weights[call.verdict] ??= { measured: 0, close: 0, loose: 0 });
      slot[d.basis === 'measured' ? 'measured' : d.borrowed?.close ? 'close' : 'loose'] += w;
      covered += w;
      if (d.basis === 'measured') measured += w;
    });
    let overall: Verdict = 'unmeasured';
    let top = 0;
    for (const v of CAUTION) {
      const s = weights[v];
      const t = s ? s.measured + s.close + s.loose : 0;
      if (t > top + 1e-12) {
        top = t;
        overall = v;
      }
    }
    return { card, copies: my.sideboard.filter((c) => c === card).length, weights, overall, covered, measured };
  });
  return { decks, cards, basis, loose };
}

/** The library's lists grouped by Legend trio, most lists first, then by the trio's names. */
export function trioGroups(pool: readonly DeckInfo[]): { key: string; legends: readonly string[]; pill: string; decks: DeckInfo[] }[] {
  const m = new Map<string, DeckInfo[]>();
  for (const d of pool) {
    if (d.legends.length !== 3) continue;
    const k = trioKey(d.legends);
    m.set(k, [...(m.get(k) ?? []), d]);
  }
  return [...m.entries()]
    .map(([key, decks]) => ({ key, legends: decks[0]!.legends, pill: decks[0]!.pill, decks }))
    .sort((a, b) => b.decks.length - a.decks.length || trioWords(a.legends).localeCompare(trioWords(b.legends)));
}

// ---------------------------------------------------------------- words

export const cardName = (id: string): string => {
  const c = CARD_BY_ID[id];
  return c ? cardLabel(c) : id;
};
export const trioWords = (legends: readonly string[]): string => legends.map(legendName).join(' / ');

/** Points with a sign and one decimal: "+4.6", "−0.2". */
export const points = (x: number): string => {
  const v = Number((100 * x).toFixed(1));
  return `${v > 0 ? '+' : v < 0 ? '−' : ''}${Math.abs(v).toFixed(1)}`;
};
const BOT_WORD: Record<string, string> = { hard: 'Hard', medium: 'Medium' };
export const botWords = (bot: string): string => `${BOT_WORD[bot] ?? bot} bot`;

/** The in/out answer. */
export const VERDICT_SHORT: Record<Verdict, string> = {
  in: 'In',
  consider: 'Maybe',
  'no-gain': 'Out',
  worse: 'Out',
  'not-nominated': 'Out',
  unmeasured: 'No basis',
};

/** Why, in one sentence, without the figure (`measurementWords` gives it). */
export const VERDICT_WHY: Record<Verdict, string> = {
  in: 'Held-out games show a gain from bringing it in.',
  consider: `Could not tell: the held-out games lean to a gain (${LEAN_POINTS} points or more) but do not show one.`,
  'no-gain': `No gain shown: the swaps tried could not be told from no change, with less than ${LEAN_POINTS} points on held-out games.`,
  worse: 'Every swap tried was rejected: its held-out range sits below the bar.',
  'not-nominated': 'It was in the sideboard run’s pool, but screening did not nominate it, so it never reached held-out games: no gain shown.',
  unmeasured: 'No run of this list against this deck tried it.',
};

const HARD_SHOWS: Record<SwapClass, string> = {
  gain: 'a gain',
  lean: 'only a lean to a gain, could not tell',
  none: 'none',
  worse: 'none: they were rejected',
};

/** Why a card's verdict is what it is: the verdict's sentence, or, when the Hard bot overruled the Medium bot, that (an estimate). */
export function callWhy(c: Pick<CardCall, 'card' | 'verdict' | 'best' | 'all' | 'overruled'>): string {
  const med = c.overruled;
  const hard = c.best;
  if (!med || !hard) return VERDICT_WHY[c.verdict];
  const outs = [...new Set(c.all.filter((m) => m.decides).map((m) => cardName(m.swap.cut)))].join(', ');
  const saw = med.cls === 'gain' ? 'a gain' : 'a lean to a gain (could not tell)';
  return `Estimate: the ${botWords(med.run.bot)} saw ${saw} on one swap (−1 ${cardName(med.swap.cut)} / +1 ${cardName(c.card)}), which the ${botWords(hard.run.bot)} has not played; the ${botWords(hard.run.bot)}’s runs of other swaps bringing ${cardName(c.card)} in against this deck (out: ${outs}) show ${HARD_SHOWS[hard.cls]}, and they decide. A different card goes out in them, so they stand in for that swap.`;
}

/** Why a measurement does not decide, or null when it does. */
export function setAsideWords(m: Measurement, c: Pick<CardCall, 'all'>): string | null {
  if (m.decides) return null;
  const same = c.all.some((x) => x !== m && x.decides && x.swap.cut === m.swap.cut);
  return same ? 'The Hard bot measured the same swap, and its figure decides.' : 'Set aside: the Hard bot measured other swaps bringing this card in against this deck, and its figures decide.';
}

const OUTCOME_WORD: Record<SbSwap['outcome'], string> ={ adopt: 'adopted', reject: 'rejected', inconclusive: 'could not tell' };

/** "−1 6th Street Recruits / +1 MaxTac AV: +4.6 points (corrected range +1.1 to +8.2), 840 paired games, Hard bot, adopted; strength moderate." */
export function measurementWords(m: Measurement): string {
  const s = m.swap;
  return `−1 ${cardName(s.cut)} / +1 ${cardName(s.add)}: ${points(s.mean)} points (corrected range ${points(s.lower)} to ${points(s.upper)}), ${s.games.toLocaleString('en-US')} paired games, ${botWords(m.run.bot)}, ${OUTCOME_WORD[s.outcome]}${s.stopped === 'futility' ? ' (stopped early: no gain)' : ''}; strength ${STRENGTH_SHORT[m.strength]}.`;
}
const STRENGTH_SHORT: Record<Strength, string> = { strong: 'strong', moderate: 'moderate', weak: 'weak', 'no-difference': 'no difference', 'not-enough': 'not enough games' };

/** Where an estimate comes from, in words. */
export function borrowedWords(b: Borrowed): string {
  const names = b.from.map((d) => d.name).join(' and ');
  const what = [b.shared ? `${b.shared} Legend${b.shared === 1 ? '' : 's'}` : '', b.samePill ? 'the colour pill' : ''].filter(Boolean).join(' and ');
  return `${b.close ? 'Close estimate' : 'Loose estimate'}: not measured against this deck. Borrowed from the run${b.from.length > 1 ? 's' : ''} against ${names}, the nearest measured opponent${b.from.length > 1 ? 's' : ''} (${b.from.length > 1 ? 'they share' : 'it shares'} ${what}${b.from.length > 1 ? '; where they differ, the more cautious answer' : ''}).`;
}

/** The association line of a card ("in 9 lists that play it …"), or null when no list plays it in the analysis. */
export function associationWords(a: CardAssoc | undefined, meta: SideboardData['cards']): string | null {
  if (!a) return null;
  const [up, down, unclear, thin] = a;
  const lists = up + down + unclear + thin;
  return `Association, not value: in the ${lists} library list${lists === 1 ? '' : 's'} that play it, games where it was drawn were won more often than games where it was not in ${up}, less often in ${down}, and could not be told apart in ${unclear}${thin ? ` (too few games in ${thin})` : ''} (95% ranges; ${meta.bot ? botWords(meta.bot) : 'bot not recorded'}, simulator v${meta.simVersion ?? '?'}). Cards are drawn more in long games and the bot sells what looks weak, so this says nothing about bringing it in.`;
}

/** The command that would measure a matchup, and the rebuild after it. */
export function measureCommand(my: Pick<DeckInfo, 'file'>, opp: Pick<DeckInfo, 'file'>): string {
  const stem = (f: string) => f.replace(/\.txt$/, '');
  return `npx tsx scripts/optimize.ts ${stem(my.file)} --vs ${stem(opp.file)} --sideboard --bot hard --threads 4 --out reports/sideboard && npx tsx scripts/build-sideboard.ts`;
}

/** A deck's basis in a word or two: "measured", "close estimate", "loose estimate", "no basis". */
export const basisWords = (a: Pick<DeckAdvice, 'basis' | 'borrowed'>): string => (a.basis === 'measured' ? 'measured' : a.basis === 'none' ? 'no basis' : a.borrowed?.close ? 'close estimate' : 'loose estimate');

/** The share as a whole percentage ("33%"). */
export const share = (x: number): string => `${Math.round(100 * x)}%`;

/** One line for a field call: what the weight says, measured and estimated apart. */
export function fieldCallWords(c: FieldCall, size: number): string {
  if (!c.covered) return 'No measured basis against any of these decks.';
  const bits: string[] = [];
  for (const v of CAUTION) {
    const w = c.weights[v];
    if (!w) continue;
    const lists = (x: number) => Math.round(x * size);
    const m = w.measured ? `${lists(w.measured)} measured` : '';
    const e = w.close ? `${lists(w.close)} close estimate${w.close * size > 1.5 ? 's' : ''}` : '';
    const l = w.loose ? `${lists(w.loose)} loose estimate${w.loose * size > 1.5 ? 's' : ''}` : '';
    bits.push(`${VERDICT_LABEL[v]}: ${[m, e, l].filter(Boolean).join(', ')}`);
  }
  const none = 1 - c.covered;
  return `${bits.join('; ')}${none > 1e-9 ? `; no basis: ${Math.round(none * size)}` : ''} (of ${size} list${size === 1 ? '' : 's'}).`;
}
const VERDICT_LABEL: Record<Verdict, string> = { in: 'gain', consider: 'could not tell, leaning to a gain', 'no-gain': 'no gain shown', worse: 'rejected', 'not-nominated': 'not nominated', unmeasured: 'not tried' };

/** How the data's runs cover a list: the opponents measured, the bots and the days. */
export function coverageWords(data: SideboardData, my: Pick<DeckInfo, 'list'>, poolSize: number): string {
  const runs = data.runs.filter((r) => r.list === my.list);
  const opps = new Set(runs.map((r) => r.oppList));
  if (!opps.size) return `No run has measured this list against any deck: every answer below is an estimate from card statistics or has no basis.`;
  const days = [...new Set(runs.map((r) => r.date))].sort();
  const bots = [...new Set(runs.map((r) => botWords(r.bot)))].sort().join(' and ');
  return `This list has been measured against ${opps.size} of the library’s ${poolSize} lists (${runs.length} runs, ${bots}, simulator v${runs[0]!.simVersion}, ${days.length > 1 ? `${days[0]} to ${days[days.length - 1]}` : days[0]}). Against every other deck the answers are estimates borrowed from the nearest measured opponent, or there is no basis.`;
}
