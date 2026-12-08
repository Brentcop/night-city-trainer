// The Sideboard guide's logic (src/lib/sideboardAdvice.ts) on made-up runs: a swap's class and a card's verdict, the
// Hard bot deciding a swap both bots measured, the pool's "not nominated", an estimate borrowed from the nearest measured
// opponent (most Legends shared, then the pill) and never called measured, opponents from Legends with the weighting
// said, a set's answer, and the words (no association called a gain). Then the builder: a report's nominees only, its
// kind by field mode, and the stored public/data/sideboard.json is the rebuild.
import { describe, expect, it } from 'vitest';
import {
  adviceOver,
  adviceVs,
  associationWords,
  borrowedWords,
  callWhy,
  cardAssociations,
  cardCall,
  measureCommand,
  measurementWords,
  nearestMeasured,
  opponentPool,
  opponentsFor,
  runKindOf,
  setAsideWords,
  swapClass,
  swapsOf,
  trioGroups,
  VERDICT_WHY,
  type DeckInfo,
  type SbRun,
  type SbSwap,
  type SideboardData,
} from '../src/lib/sideboardAdvice';
import { CAUSAL_WORDS } from '../src/lib/findingWords';
import { buildSideboard, sideboardCheck, sideboardText } from '../scripts/build-sideboard';

const deck = (file: string, legends: string[], pill: string, o: Partial<DeckInfo> = {}): DeckInfo => ({
  file,
  name: file.replace(/\.txt$/, ''),
  legends,
  main: ['a', 'b', 'c'],
  sideboard: [],
  list: `list-${file}`,
  pill,
  ...o,
});
const ME = deck('me.txt', ['L1', 'L2', 'L3'], 'RRG', { main: ['cutA', 'cutB', 'cutC'], sideboard: ['s1', 's1', 's2', 's3', 's4'], list: 'my-list' });
const OPP = deck('opp.txt', ['X1', 'X2', 'X3'], 'RGG');
const SIB = deck('sib.txt', ['X1', 'X2', 'X3'], 'RGG'); // the same trio, another list
const PART = deck('part.txt', ['X1', 'Y2', 'Y3'], 'RYY');
const FAR = deck('far.txt', ['Z1', 'Z2', 'Z3'], 'BBB');
const POOL = [OPP, SIB, PART, FAR];

const sw = (cut: string, add: string, mean: number, outcome: SbSwap['outcome'], o: Partial<SbSwap> = {}): SbSwap => ({ cut, add, games: 560, mean, lower: mean - 0.04, upper: mean + 0.04, se: 0.012, outcome, ...o });
const run = (kind: SbRun['kind'], bot: string, swaps: SbSwap[], o: Partial<SbRun> = {}): SbRun => ({
  file: `reports/${kind}-${bot}.json`,
  kind,
  list: 'my-list',
  deck: 'me',
  opp: 'opp',
  oppFile: 'opp.txt',
  oppList: OPP.list,
  bot,
  simVersion: 13,
  date: '2026-12-05',
  minGain: 1,
  pool: kind === 'between' ? ['s1', 's2', 's3', 's4'] : [],
  swaps,
  ...o,
});
const DATA: SideboardData = {
  kind: 'nct-sideboard',
  schema: 1,
  simVersion: 13,
  sources: [],
  leftOut: [],
  runs: [
    run('between', 'hard', [sw('cutA', 's1', 0.046, 'adopt', { lower: 0.011, upper: 0.082, games: 840 }), sw('cutB', 's1', 0.027, 'inconclusive'), sw('cutA', 's2', 0.0, 'inconclusive', { stopped: 'futility' }), sw('cutC', 's3', -0.02, 'reject', { lower: -0.048, upper: 0.009 })]),
    run('main', 'medium', [sw('cutB', 's1', 0.029, 'adopt'), sw('cutC', 's2', 0.03, 'inconclusive'), sw('cutA', 'other', 0.05, 'adopt')]),
  ],
  cards: { file: 'src/data/analysis.json', bot: 'hard', simVersion: 13, asOf: '2026-12-04', byCard: { s1: [2, 0, 5, 1] } },
};

describe('one card against a measured deck', () => {
  const runs = DATA.runs;
  it('a swap’s class: adopted gains, rejected is worse, could not tell leans to a gain from 2 points', () => {
    expect(swapClass({ outcome: 'adopt', mean: 0.011 })).toBe('gain');
    expect(swapClass({ outcome: 'reject', mean: 0.03 })).toBe('worse');
    expect(swapClass({ outcome: 'inconclusive', mean: 0.02 })).toBe('lean');
    expect(swapClass({ outcome: 'inconclusive', mean: 0.0199 })).toBe('none');
  });
  it('an adopted swap brings the card in, and the best measurement is the one it rests on', () => {
    const c = cardCall(ME, runs, 's1');
    expect(c.verdict).toBe('in');
    expect(c.copies).toBe(2);
    expect(c.best?.swap.cut).toBe('cutA');
    expect(c.best?.run.bot).toBe('hard');
  });
  it('where both bots measured one swap the Hard bot decides', () => {
    const c = cardCall(ME, runs, 's1');
    const med = c.all.find((m) => m.run.bot === 'medium' && m.swap.cut === 'cutB')!;
    expect(med.decides).toBe(false);
    expect(setAsideWords(med, c)).toBe('The Hard bot measured the same swap, and its figure decides.');
    expect(c.overruled).toBeUndefined();
  });
  it('rejected everywhere is worse; in the pool but never nominated is not nominated; nothing tried is unmeasured', () => {
    expect(cardCall(ME, runs, 's3').verdict).toBe('worse');
    expect(cardCall(ME, runs, 's4').verdict).toBe('not-nominated');
    expect(cardCall(ME, [runs[1]!], 's4').verdict).toBe('unmeasured');
  });
  it('a swap whose cut is not in my main deck does not count', () => {
    const other = { ...ME, main: ['cutB'] };
    expect(cardCall(other, runs, 's1').best?.swap.cut).toBe('cutB');
  });
  it('a measurement says its figure, range, games, bot and outcome, and its strength by the evidence rule', () => {
    const w = measurementWords(cardCall(ME, runs, 's1').best!);
    expect(w).toContain('+4.6 points (corrected range +1.1 to +8.2), 840 paired games, Hard bot, adopted; strength moderate.');
  });
});

describe('the Hard bot overrules a Medium-only gain or lean (another card out)', () => {
  const M = { ...ME, main: ['cutA', 'cutB', 'cutC', 'cutD'], sideboard: ['x', 'y'] };
  const hard = (swaps: SbSwap[]) => run('between', 'hard', swaps);
  const med = (swaps: SbSwap[]) => run('main', 'medium', swaps);
  it('a Medium-only Maybe against Hard runs of other swaps with the card showing none: Out, kept as overruled, an estimate', () => {
    const c = cardCall(M, [med([sw('cutA', 'x', 0.0232, 'inconclusive')]), hard([sw('cutB', 'x', -0.012, 'inconclusive', { stopped: 'futility' }), sw('cutC', 'x', -0.002, 'inconclusive')])], 'x');
    expect(c.verdict).toBe('no-gain');
    expect(c.best?.run.bot).toBe('hard');
    expect(c.best?.swap.cut).toBe('cutC');
    expect(c.overruled?.run.bot).toBe('medium');
    expect(c.overruled?.swap.cut).toBe('cutA');
    expect(c.overruled?.decides).toBe(false);
    expect(c.all.filter((m) => m.decides).map((m) => m.run.bot)).toEqual(['hard', 'hard']);
    const w = callWhy(c);
    expect(w.startsWith('Estimate: the Medium bot saw a lean to a gain (could not tell) on one swap (−1 cutA / +1 x), which the Hard bot has not played')).toBe(true);
    expect(w).toContain('(out: cutC, cutB) show none, and they decide');
    expect(w).toContain('A different card goes out in them');
    expect(w).not.toMatch(/show(s)? a gain/);
    expect(setAsideWords(c.overruled!, c)).toMatch(/^Set aside: the Hard bot measured other swaps/);
  });
  it('a Medium-only gain against a Hard lean: Maybe, never In; against Hard rejections: Out, in the overrule’s words', () => {
    const lean = cardCall(M, [med([sw('cutA', 'x', 0.03, 'adopt')]), hard([sw('cutB', 'x', 0.025, 'inconclusive')])], 'x');
    expect(lean.verdict).toBe('consider');
    expect(callWhy(lean)).toContain('show only a lean to a gain, could not tell');
    const worse = cardCall(M, [med([sw('cutA', 'x', 0.03, 'adopt')]), hard([sw('cutB', 'x', -0.02, 'reject')])], 'x');
    expect(worse.verdict).toBe('worse');
    expect(callWhy(worse)).toContain('show none: they were rejected');
    expect(callWhy(worse)).not.toBe(VERDICT_WHY.worse);
  });
  it('Hard has a gain too: In on the Hard bot’s figure, nothing overruled', () => {
    const c = cardCall(M, [med([sw('cutA', 'x', 0.05, 'adopt')]), hard([sw('cutB', 'x', 0.03, 'adopt')])], 'x');
    expect(c.verdict).toBe('in');
    expect(c.best?.run.bot).toBe('hard');
    expect(c.overruled).toBeUndefined();
    expect(callWhy(c)).toBe(VERDICT_WHY.in);
  });
  it('no Hard swap with this card: the Medium Maybe stands; a Medium-only Out is left as it is', () => {
    const alone = cardCall(M, [med([sw('cutA', 'x', 0.0232, 'inconclusive')]), hard([sw('cutB', 'y', -0.02, 'reject')])], 'x');
    expect(alone.verdict).toBe('consider');
    expect(alone.best?.run.bot).toBe('medium');
    expect(alone.overruled).toBeUndefined();
    const out = cardCall(M, [med([sw('cutA', 'x', 0.005, 'inconclusive')]), hard([sw('cutB', 'x', -0.02, 'reject')])], 'x');
    expect(out.verdict).toBe('no-gain');
    expect(out.best?.run.bot).toBe('medium');
    expect(out.overruled).toBeUndefined();
  });
  it('Hard played the swap itself: its figure decides by the first rule, nothing borrowed', () => {
    const c = cardCall(M, [med([sw('cutA', 'x', 0.0232, 'inconclusive')]), hard([sw('cutA', 'x', -0.004, 'inconclusive'), sw('cutB', 'x', 0.021, 'inconclusive')])], 'x');
    expect(c.verdict).toBe('consider');
    expect(c.best?.swap.cut).toBe('cutB');
    expect(c.overruled).toBeUndefined();
    expect(setAsideWords(c.all.find((m) => m.run.bot === 'medium')!, c)).toBe('The Hard bot measured the same swap, and its figure decides.');
  });
});

describe('opponents and estimates', () => {
  it('a measured deck is measured', () => {
    const a = adviceVs(ME, OPP, DATA, POOL);
    expect(a.basis).toBe('measured');
    expect(a.borrowed).toBeNull();
    // s2: Medium's lean on cutC is overruled by Hard's cutA swap (no gain)
    expect(a.cards.map((c) => c.verdict)).toEqual(['in', 'no-gain', 'worse', 'not-nominated']);
  });
  it('an unmeasured deck borrows from the nearest measured one (Legends first) and says it is an estimate', () => {
    const a = adviceVs(ME, SIB, DATA, POOL);
    expect(a.basis).toBe('estimate');
    expect(a.borrowed?.from.map((d) => d.file)).toEqual(['opp.txt']);
    expect(a.borrowed?.shared).toBe(3);
    expect(borrowedWords(a.borrowed!)).toMatch(/^Close estimate: not measured against this deck/);
    expect(nearestMeasured(PART, [OPP])?.shared).toBe(1);
  });
  it('nothing shared and another pill: no basis, and the command that would measure it', () => {
    const a = adviceVs(ME, FAR, DATA, POOL);
    expect(a.basis).toBe('none');
    expect(a.cards.every((c) => c.verdict === 'unmeasured')).toBe(true);
    expect(measureCommand(ME, FAR)).toBe('npx tsx scripts/optimize.ts me --vs far --sideboard --bot hard --threads 4 --out reports/sideboard && npx tsx scripts/build-sideboard.ts');
  });
  it('a trio maps to the lists that play exactly it; some Legends to the lists that contain them, each list equally, and the words say so', () => {
    const t = opponentsFor({ kind: 'legends', legends: ['X3', 'X1', 'X2'] }, POOL);
    expect(t.decks.map((w) => w.deck.file)).toEqual(['opp.txt', 'sib.txt']);
    expect(t.decks.map((w) => w.weight)).toEqual([0.5, 0.5]);
    expect(t.words).toContain('an assumption');
    const p = opponentsFor({ kind: 'legends', legends: ['X1'] }, POOL);
    expect(p.decks.map((w) => w.deck.file)).toEqual(['opp.txt', 'sib.txt', 'part.txt']);
    expect(p.words).toContain('with any other Legends');
    expect(opponentsFor({ kind: 'legends', legends: ['Q'] }, POOL).decks).toEqual([]);
    expect(opponentsFor({ kind: 'deck', file: 'far.txt' }, POOL).decks.map((w) => w.weight)).toEqual([1]);
  });
  it('a set’s answer keeps measured and estimated weight apart; ties go to the more cautious verdict', () => {
    const f = adviceOver(ME, [OPP, SIB, PART, FAR].map((deck) => ({ deck, weight: 0.25 })), DATA, POOL);
    expect(f.basis).toEqual({ measured: 0.25, estimate: 0.5, none: 0.25 });
    const s1 = f.cards[0]!;
    expect(s1.overall).toBe('in');
    expect(s1.weights.in).toEqual({ measured: 0.25, close: 0.25, loose: 0.25 });
    expect(f.loose).toBe(0.25);
    expect(s1.covered).toBeCloseTo(0.75);
  });
  it('the opponents’ pool leaves out tournament builds and keeps one deck per list; trios group the lists', () => {
    const build = deck('opp-eor.txt', OPP.legends as string[], 'RGG', { list: 'x' });
    const twin = { ...SIB, file: 'twin.txt' };
    expect(opponentPool([build, OPP, SIB, twin]).map((d) => d.file)).toEqual(['opp.txt', 'sib.txt']);
    expect(trioGroups(POOL)[0]!.decks.map((d) => d.file)).toEqual(['opp.txt', 'sib.txt']);
  });
});

describe('the words', () => {
  it('an association never reads as a gain', () => {
    const w = associationWords(DATA.cards.byCard.s1, DATA.cards)!;
    expect(w).toMatch(/^Association, not value/);
    expect(w).toContain('says nothing about bringing it in');
    for (const word of CAUSAL_WORDS.filter((x) => x !== 'because')) expect(w.toLowerCase()).not.toMatch(new RegExp(`\\b${word}\\b`));
  });
  it('only a measured gain says gain', () => {
    expect(VERDICT_WHY.in).toContain('show a gain');
    for (const v of ['consider', 'no-gain', 'worse', 'not-nominated', 'unmeasured'] as const) expect(VERDICT_WHY[v]).not.toMatch(/show(s)? a gain/);
  });
});

describe('the builder', () => {
  const report = {
    deck: 'D',
    file: 'd.txt',
    vs: 'O',
    vsFile: 'o.txt',
    bot: 'lookahead',
    nominees: [
      { label: '-1 Mantis Blades / +1 MaxTac AV', outcome: 'adopt', heldOut: { games: 840, mean: 0.0464, lower: 0.011, upper: 0.0819, z: 2.96 }, byOpp: [{ games: 840, mean: 0.0464, se: 0.012 }] },
      { label: 'Legend: V: Streetkid → Johnny Silverhand: Rocking Renegade', outcome: 'inconclusive', heldOut: { games: 560, mean: 0, lower: -0.1, upper: 0.1 } },
      { label: '-1 Mantis Blades / +1 Not A Card', outcome: 'adopt', heldOut: { games: 560, mean: 0.1, lower: 0.05, upper: 0.15 } },
    ],
    manifest: { field: { mode: 'vs:o.txt:sideboard' } },
  };
  it('keeps the one-card swaps with held-out games, by card id, and their figures', () => {
    const ids: Record<string, string> = { 'Mantis Blades': 'mantis_blades', 'MaxTac AV': 'maxtac_av' };
    const s = swapsOf(report, (n) => ids[n] ?? null);
    expect(s).toEqual([{ cut: 'mantis_blades', add: 'maxtac_av', games: 840, mean: 0.0464, lower: 0.011, upper: 0.0819, se: 0.012, outcome: 'adopt' }]);
  });
  it('reads a run’s kind from its field mode, and a run against the field is none', () => {
    expect(runKindOf(report)).toBe('between');
    expect(runKindOf({ manifest: { field: { mode: 'vs:o.txt' } } })).toBe('main');
    expect(runKindOf({ manifest: { field: { mode: 'meta' } } })).toBeNull();
  });
  it('counts a card’s lists by the side of zero its drawn gap falls on', () => {
    const a = cardAssociations([
      { games: 1000, cards: [{ id: 'k', seenGames: 500, wrSeen: 0.7, wrNotSeen: 0.5 }] },
      { games: 1000, cards: [{ id: 'k', seenGames: 500, wrSeen: 0.5, wrNotSeen: 0.51 }] },
      { games: 30, cards: [{ id: 'k', seenGames: 20, wrSeen: 0.5, wrNotSeen: 0.5 }] },
    ]);
    expect(a).toEqual({ k: [1, 0, 1, 1] });
  });
  it('the stored file is the rebuild, and every run kept is on the current simulator', () => {
    expect(sideboardCheck().failures).toEqual([]);
    const d = buildSideboard();
    expect(JSON.parse(sideboardText(d))).toEqual(JSON.parse(JSON.stringify(d)));
    for (const r of d.runs) expect(r.simVersion).toBe(d.simVersion);
  });
});
