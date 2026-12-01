// Records with hidden cards, records as people type them and sealed records (src/lib/gameRecord/sample.ts, loose.ts,
// hide.ts; docs/GAME_RECORD.md). The measure: games of the bots whose every card is known, with what a camera does not see
// hidden, must be sampled back to games that show the same public facts and use no card twice.
import fs from 'node:fs';
import { describe, expect, it } from 'vitest';
import { makeTierBot } from '../src/ai/tiers';
import { CARDS } from '../src/engine/cards';
import type { DeckList, GameState, PlayerId } from '../src/engine/types';
import { aggregateSeeds, compareSamples, compareSeeds, seedsText } from '../src/lib/gameRecord/coachCompare';
import { compareGames } from '../src/lib/gameRecord/compare';
import { exportGame, inlineDeck, type ExportResult } from '../src/lib/gameRecord/exporter';
import { hideRecord } from '../src/lib/gameRecord/hide';
import { looseText, parseLoose, readLoose } from '../src/lib/gameRecord/loose';
import { blankRule, parseRecord, writeRecord, type BlankRule, type DeckRef, type GameRecord } from '../src/lib/gameRecord/notation';
import { replayRecord } from '../src/lib/gameRecord/replay';
import { keyed, needsSampling, sampleRecord, sampleRecords, sightings, type LikelyPool, type Sample } from '../src/lib/gameRecord/sample';
import { loadLibrary } from '../scripts/lib-node';

const lib = loadLibrary();
const deck = (file: string): DeckList => {
  const d = lib.find((x) => x.file === file)!.deck;
  return { name: d.name, legends: [...d.legends], main: [...d.main], sideboard: [] };
};
const RRG = deck('meta-rrg-dexter-midrange.txt');
const BBG = deck('meta-bbg-cunningham-econ.txt');
const GRY = deck('meta-gry-trauma-team.txt');
const YYB = deck('meta-yyb-rogue-gear.txt');
const resolveDeck = (ref: DeckRef): DeckList | string => (ref.kind === 'list' ? { name: ref.name, legends: [...ref.legends], main: [...ref.main], sideboard: [] } : `no ${ref.kind} here`);

const games = new Map<string, Promise<ExportResult>>();
function game(a: DeckList, b: DeckList, bot: string, seed: number, o: { blank?: BlankRule; maxTurns?: number } = {}): Promise<ExportResult> {
  const k = `${a.name}|${b.name}|${bot}|${seed}|${JSON.stringify(o)}`;
  if (!games.has(k))
    games.set(
      k,
      exportGame({ decks: [a, b], agents: [makeTierBot(bot, seed), makeTierBot(bot, seed + 7777)], seed, first: (seed % 2) as PlayerId, ...(o.blank ? { blankEddies: o.blank } : {}), ...(o.maxTurns ? { maxTurns: o.maxTurns } : {}) }),
    );
  return games.get(k)!;
}
const parsed = (text: string): GameRecord => {
  const r = parseRecord(text);
  expect(r.errors).toEqual([]);
  return r.record!;
};

/** What both players (and a camera) see: everything but the faces of hidden cards. Trash by number: what a hidden hand or look put there is named by no line. */
const publicFacts = (s: GameState): string =>
  JSON.stringify({
    turn: s.turn,
    active: s.active,
    winner: s.winner,
    gigs: Object.values(s.gigs),
    sides: s.players.map((p) => ({
      hand: p.hand.length,
      deck: p.deck.length,
      trash: p.trash.length,
      removed: p.removed.length,
      eddies: p.eddies.map((u) => s.cards[u]!.spent).sort(),
      field: p.field.map((u) => [s.cards[u]!.defId, s.cards[u]!.spent, s.cards[u]!.gear.map((g) => s.cards[g]!.defId)]),
      legends: p.legends.map((u) => (s.cards[u]!.faceUp ? s.cards[u]!.defId : '?')).sort(),
    })),
  });

/** The public facts at the start of each turn and at the end. */
async function facts(rec: GameRecord): Promise<{ at: string[]; state: GameState }> {
  const at: string[] = [];
  const r = await replayRecord(rec, {
    seed: 3,
    resolveDeck,
    beforeLine: ({ game: g, line }) => {
      if (line.ev.k === 'turn') at.push(publicFacts(g.s));
    },
  });
  expect(r.stop).toBeUndefined();
  return { at: [...at, publicFacts(r.state!)], state: r.state! };
}

async function sampleOf(rec: GameRecord, seed: number, o: { loose?: boolean; pool?: LikelyPool } = {}): Promise<Sample> {
  const r = await sampleRecord(rec, { seed, resolveDeck, ...(o.loose ? { loose: true } : {}), ...(o.pool ? { pool: () => o.pool! } : {}) });
  expect(r.ok ? '' : r.message).toBe('');
  return (r as { ok: true; sample: Sample }).sample;
}

const cardsOf = (s: GameState, p: PlayerId) =>
  Object.values(s.cards)
    .filter((c) => c.owner === p)
    .map((c) => c.defId)
    .sort();

describe('samples of a record with hidden cards', () => {
  const specs: [string, DeckList, DeckList, string, number][] = [
    ['easy', RRG, BBG, 'easy', 7],
    ['easy, mulligan and searches', GRY, BBG, 'medium', 165],
    ['medium', YYB, RRG, 'medium', 12],
    ['medium, the other seat first', BBG, YYB, 'medium', 31],
  ];
  it.each(specs)('%s: every public fact comes back, no card is used twice, every written line stays', async (_, a, b, bot, seed) => {
    const ex = await game(a, b, bot, seed);
    const full = parsed(ex.text);
    const truth = await facts(full);
    const hidden = parsed(writeRecord(hideRecord(full)));
    expect(needsSampling(hidden)).toBe(true);
    for (const k of [1, 2, 3]) {
      const s = await sampleOf(hidden, k);
      expect(s.partial).toBe(false);
      const got = await facts(s.record);
      expect(got.at).toEqual(truth.at);
      for (const p of [0, 1] as PlayerId[]) expect(cardsOf(got.state, p)).toEqual([...[a, b][p]!.main, ...[a, b][p]!.legends].sort());
      // the sample's record is full-information, and each line keeps the number of the line it came from
      expect(needsSampling(s.record)).toBe(false);
      const texts = writeRecord(hidden).split('\n');
      for (const l of s.record.lines) if (!l.implied && l.ev.k === 'attack') expect(texts[l.line - 1]).toContain(' attacks ');
      for (const l of s.record.lines) if (!l.implied && l.ev.k === 'turn') expect(texts[l.line - 1]).toContain(`turn ${l.ev.turn} `);
    }
  });

  it('is the same for the same seed, and deals other cards for another', async () => {
    const hidden = hideRecord(parsed((await game(RRG, BBG, 'easy', 7)).text));
    const a = await sampleOf(hidden, 4);
    const b = await sampleOf(hidden, 4);
    const c = await sampleOf(hidden, 5);
    expect(writeRecord(a.record)).toBe(writeRecord(b.record));
    expect(writeRecord(a.record)).not.toBe(writeRecord(c.record));
    expect(keyed(1, 'x')).toBe(keyed(1, 'x'));
    expect(keyed(1, 'x')).not.toBe(keyed(2, 'x'));
  });

  it('samples one hidden seat with the other seat known, and says how much of a hand was dealt', async () => {
    const full = parsed((await game(RRG, BBG, 'easy', 7)).text);
    const hidden = hideRecord(full, { seats: [1] });
    const s = await sampleOf(hidden, 1);
    // a decision of the known seat has nothing dealt in its hand; the hidden seat's first one has its whole hand hidden
    const seats: PlayerId[] = [];
    await replayRecord(s.record, {
      seed: 1,
      resolveDeck,
      onDecision: ({ decision: d }) => {
        if (d.kind !== 'pay' && d.kind !== 'order') seats.push(d.player);
      },
    });
    expect(seats.length).toBe(s.own.length);
    seats.forEach((p, i) => {
      if (p === 0) expect(s.own[i]).toMatchObject({ dealt: 0, later: 0 });
    });
    const first = s.own[seats.indexOf(1)]!;
    expect(first.dealt + first.later).toBe(first.hand);
  });

  it('hides nothing of a record without hidden cards: the one sample is the record', async () => {
    const full = parsed((await game(RRG, BBG, 'easy', 7)).text);
    const s = await sampleOf(full, 9);
    expect(s.assumptions).toEqual([]);
    const a = await replayRecord(full, { seed: 1, resolveDeck });
    const b = await replayRecord(s.record, { seed: 2, resolveDeck });
    expect(compareGames({ state: a.state!, decisions: a.decisions }, { state: b.state!, decisions: b.decisions })).toMatchObject({ same: true });
  });

  it('deals a hidden die, and gives it the value a later line names', async () => {
    const full = parsed((await game(RRG, BBG, 'easy', 7)).text);
    // a die whose value nothing changes before it is stolen
    const k = full.lines.findIndex((l, i) => {
      if (l.ev.k !== 'roll') return false;
      const { sides, value } = l.ev;
      const next = full.lines.slice(i).find((x) => x.ev.k === 'choose' && x.ev.what.c === 'gig' && x.ev.what.gig.sides === sides)?.ev;
      return next?.k === 'choose' && next.verb === 'steals' && next.what.c === 'gig' && next.what.gig.value === value && value !== sides;
    });
    expect(k).toBeGreaterThan(0);
    const hidden = structuredClone(hideRecord(full));
    (hidden.lines[k]!.ev as { value: number | null }).value = null;
    const s = await sampleOf(hidden, 2);
    expect(s.record.lines.find((l) => l.line === full.lines[k]!.line && l.ev.k === 'roll')!.ev).toEqual(full.lines[k]!.ev);
    expect(s.open.lines.find((l) => l.line === full.lines[k]!.line && l.ev.k === 'roll')!.ev).toMatchObject({ value: null });
  });

  it('says in one sentence why a record cannot be sampled', async () => {
    const full = parsed((await game(RRG, BBG, 'easy', 7)).text);
    const no = async (edit: (r: GameRecord) => void, pool?: LikelyPool) => {
      const r = structuredClone(hideRecord(full));
      edit(r);
      const got = await sampleRecord(r, { seed: 1, resolveDeck, ...(pool ? { pool: () => pool } : {}), deals: 3 });
      expect(got.ok).toBe(false);
      return (got as { message: string }).message;
    };
    expect(await no((r) => (r.header.first = null))).toMatch(/does not say who goes first/);
    expect(await no((r) => (r.header.decks[0] = { kind: 'unknown' }))).toMatch(/does not say p1's whole deck, and no pool/);
    const play = full.lines.findIndex((l) => l.ev.k === 'play');
    expect(await no((r) => ((r.lines[play]!.ev as { card: unknown }).card = null))).toMatch(/both players see that card: write its name/);
    // a card the deck does not have, played from a hidden hand
    expect(await no((r) => ((r.lines[play]!.ev as { card: unknown }).card = { id: 'kerry_eurodyne_the_last_rockerboy' }))).toMatch(/^(No deal of the hidden cards fits the record \(3 tried\)|Line \d+ says)/);
    // the wrong winner
    expect(await no((r) => {
      const l = r.lines.find((x) => x.ev.k === 'result')!;
      const ev = l.ev as { winner: PlayerId | 'tie' };
      ev.winner = ev.winner === 0 ? 1 : 0;
    })).toMatch(/but the game ended at turn \d+/);
  });

  it('fills a deck that is not known from the record and a named pool, within the Legends’ RAM', async () => {
    const full = parsed((await game(RRG, BBG, 'easy', 7)).text);
    const pool: LikelyPool = { name: 'the cards of the library lists', legends: lib.flatMap((x) => x.deck.legends), main: lib.flatMap((x) => x.deck.main) };
    const hidden = hideRecord(full);
    hidden.header.decks = [{ kind: 'unknown' }, hidden.header.decks[1]];
    const seen = sightings(hidden, 0);
    const s = await sampleOf(hidden, 1, { pool });
    const d = s.decks[0];
    expect(d.legends).toHaveLength(3);
    expect(d.main.length).toBeGreaterThanOrEqual(40);
    for (const id of seen.main) expect(d.main).toContain(id);
    for (const id of seen.legends) expect(d.legends).toContain(id);
    for (const id of new Set(d.main)) expect(d.main.filter((x) => x === id).length).toBeLessThanOrEqual(3);
    expect(s.assumptions.map((a) => a.text).join(' ')).toContain("p1's deck is not known: the cards the record shows, filled up from the cards of the library lists");
    // a list with its rest unknown
    const part = structuredClone(hidden);
    part.header.decks[0] = { kind: 'list', name: 'half known', legends: [...RRG.legends], main: RRG.main.slice(0, 30), unknown: RRG.main.length - 30 };
    const text = writeRecord(part);
    expect(text).toContain(`  ${RRG.main.length - 30} ?\n`);
    expect(writeRecord(parsed(text))).toBe(text);
    const ps = await sampleOf(parsed(text), 2, { pool });
    expect(ps.decks[0].legends).toEqual(RRG.legends);
    expect(ps.decks[0].main.length).toBeGreaterThanOrEqual(RRG.main.length);
    expect((await replayRecord(part, { seed: 1, resolveDeck })).stop!.message).toMatch(/does not say all of p1's deck/);
  });

  it('reads a record of part of a game: what is there is sampled, and nothing after it', async () => {
    const full = parsed((await game(RRG, BBG, 'easy', 7)).text);
    const cut = full.lines.findIndex((l) => l.ev.k === 'turn' && l.ev.turn === 5);
    const part: GameRecord = { header: full.header, lines: hideRecord(full).lines.slice(0, cut) };
    const s = await sampleOf(part, 1);
    expect(s.partial).toBe(true);
    expect((await replayRecord(s.record, { seed: 1, resolveDeck })).stop).toMatchObject({ ranOut: true });
    expect(s.open.lines.at(-1)!.ev.k).toBe('pass');
  });
});

describe('the comparison over samples', () => {
  it('lines samples up by the record’s lines and marks the hands that were dealt', async () => {
    // a game cut off early: the coach is asked about a dozen positions (how often its picks agree over samples and over
    // seeds is measured in docs/GAME_RECORD.md)
    const full = parsed((await game(RRG, BBG, 'easy', 7, { maxTurns: 3 })).text);
    const o = { botSeed: 1, seats: [1] as PlayerId[], bots: [], resolveDeck };
    const got = await compareSamples(hideRecord(full), o, [1, 2]);
    expect(got.failed).toBeNull();
    expect(got.reports.every((r) => r.ok)).toBe(true);
    const ds = aggregateSeeds(got.reports);
    expect(ds.filter((d) => d.seeds === 2).length).toBeGreaterThan(ds.length / 2);
    const lines = ds.map((d) => d.line ?? 0);
    expect(lines).toEqual([...lines].sort((a, b) => a - b));
    const text = seedsText(got.reports, 'x', got.words);
    expect(text).toContain('This record has hidden cards');
    expect(text).toMatch(/\[own hand of \d+: up to \d+ dealt at random, so uncertain/);
    expect(text).not.toContain('replay seeds (moves');
    // only the rival's cards hidden: the coach is asked about the hand the player had, and nothing is marked
    const rival = await compareSamples(hideRecord(full, { seats: [0] }), o, [1, 2]);
    for (const d of aggregateSeeds(rival.reports)) expect(d.own ?? { dealt: 0, later: 0 }).toMatchObject({ dealt: 0, later: 0 });
    expect(seedsText(rival.reports, 'x', rival.words)).not.toContain('dealt at random, so uncertain');
  });

  it('the text of a comparison over seeds is what it was', async () => {
    const full = parsed((await game(RRG, BBG, 'easy', 7, { maxTurns: 3 })).text);
    const rs = await compareSeeds(full, { botSeed: 1, seats: [0], bots: [], resolveDeck }, [1, 2]);
    const text = seedsText(rs, 'x');
    expect(text).toContain('Replay seeds 1, 2.');
    expect(text).toContain('over the 2 replay seeds');
    expect(text).not.toContain('own hand');
  });
});

describe('records as people type them', () => {
  it('reads the ways people write a move, line by line, and keeps names, times and comments', () => {
    const t = looseText(`p1: Vik
p2: Nova
turn 1 Vik
[0:30] Vik draws a card
Vik rolls 4 on d12
Vik flips Dexter DeShawn: Off the Grid   # why not
1:02 Vik: sell something
Vik passes
T2 p2
p2 - draws
p2 equips Mantis Blades on Corpo Security
p2 plays Fool on the Hill
p2 swings at gigs with Corpo Security
Nova attacks with Corpo Security
Vik doesn't block
p2 takes the d8 (5)
p2 steals p1's d6=2
p2 rolls d8: 5
`);
    expect(t.text.split('\n')).toEqual([
      'nct-record 1',
      'p1 deck: ?',
      'p2 deck: ?',
      'first: p1',
      'p1: Vik',
      'p2: Nova',
      'turn 1 p1',
      '[0:30] p1 draws ?',
      'p1 rolls in d12: 4',
      'p1 calls Dexter DeShawn: Off the Grid  # why not',
      '1:02 p1 sells ?',
      'p1 ends turn',
      'turn 2 p2',
      'p2 draws ?',
      'p2 plays Mantis Blades',
      'p2 chooses Corpo Security',
      'p2 plays Fool on the Hill',
      'p2 attacks Corpo Security > gigs',
      'p2 attacks Corpo Security > gigs',
      'p1 no reaction',
      'p2 steals d8=5',
      "p2 steals p1's d6=2",
      'p2 rolls in d8: 5',
      '',
    ]);
    expect(t.from.slice(4)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 11, 12, 13, 14, 15, 16, 17, 18, 19]);
    expect(t.assumptions.map((a) => a.text)).toContain('Who goes first is not written: p1, whose turn 1 is.');
    expect(t.assumptions.find((a) => a.line === 14)!.text).toContain('read as an attack on the Gigs');
    // a problem names the line as typed
    const bad = parseLoose('p1: A\nturn 1 p1\np1 plays Jacky Wellz\n');
    expect(bad.record).toBeNull();
    expect(bad.errors[0]).toMatchObject({ line: 3 });
  });

  it('leaves the canonical text of every line alone', async () => {
    const ex = await game(GRY, BBG, 'medium', 165);
    const t = looseText(ex.text);
    expect(t.assumptions).toEqual([]);
    expect(t.text).toBe(ex.text);
  });

  it('supplies what goes without saying, and the game is the one that was played', async () => {
    const ex = await game(GRY, BBG, 'medium', 165);
    // typed the way people type: no “no reaction”, no “ends turn”, no “keeps”
    const typed = ex.text
      .split('\n')
      .filter((l) => !/ (no reaction|ends turn|keeps)$/.test(l))
      .join('\n');
    const r = await readLoose(typed, { seed: 1, resolveDeck });
    expect(r.ok ? [] : r.errors).toEqual([]);
    if (!r.ok) return;
    const got = await replayRecord(parsed(r.text), { seed: 5, resolveDeck });
    expect(compareGames(ex, { state: got.state!, decisions: got.decisions })).toMatchObject({ same: true });
    expect(r.assumptions.some((a) => / keeps the opening hand/.test(a.text))).toBe(true);
    const lines = typed.split('\n');
    for (const l of r.record.lines) if (!l.implied && l.ev.k === 'attack') expect(lines[l.line - 1]).toContain(' attacks ');
  });

  it('reads a draw written after the play it enabled, and names the line', async () => {
    const ex = await game(RRG, BBG, 'easy', 7);
    const lines = ex.text.split('\n');
    // a turn's draw followed later in that turn by the play of the drawn card
    const at = lines.findIndex((l, i) => {
      const m = l.match(/^(p[12]) draws ([^,]+)$/);
      if (!m) return false;
      const end = lines.findIndex((x, j) => j > i && x === '');
      return lines.slice(i, end).includes(`${m[1]} plays ${m[2]}`);
    });
    expect(at).toBeGreaterThan(0);
    const [draw] = lines.splice(at, 1);
    const play = lines.indexOf(draw!.replace(' draws ', ' plays '), at);
    lines.splice(play + 1, 0, draw!);
    const r = await readLoose(lines.join('\n'), { seed: 1, resolveDeck });
    expect(r.ok ? [] : r.errors).toEqual([]);
    if (!r.ok) return;
    const got = await replayRecord(parsed(r.text), { seed: 5, resolveDeck });
    expect(compareGames(ex, { state: got.state!, decisions: got.decisions })).toMatchObject({ same: true });
    expect(writeRecord(r.record)).toContain(`${draw!}\n`);
  });

  it('never makes up a move: a choice that is missing stops the reading with its line', async () => {
    const ex = await game(RRG, BBG, 'easy', 7);
    const lines = ex.text.split('\n');
    const i = lines.findIndex((l) => / (chooses|steals) d\d+=/.test(l));
    expect(i).toBeGreaterThan(0);
    lines.splice(i, 1);
    const r = await readLoose(lines.join('\n'), { seed: 1, resolveDeck });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.errors[0]!.message).toMatch(/but here the engine asks p[12] to .*; the options are: /);
  });

  it('reads a record with only what a camera sees and no setup at all', async () => {
    const full = parsed((await game(RRG, BBG, 'easy', 7)).text);
    const bare = writeRecord({ header: full.header, lines: hideRecord(full).lines.filter((l) => !['legends', 'hand', 'draw', 'noReaction', 'mulligan'].includes(l.ev.k)) });
    const r = await readLoose(bare, { seed: 2, resolveDeck });
    expect(r.ok ? [] : r.errors).toEqual([]);
    if (!r.ok) return;
    expect(r.text).toContain('p1 hand: ?, ?, ?, ?, ?, ?');
    expect(r.text).toMatch(/p1 draws \?/);
    expect(r.assumptions.length).toBeGreaterThan(5);
  });
});

describe('sealed games', () => {
  const plain = CARDS.filter((c) => c.type === 'Unit').map((c) => c.id).slice(0, 30);
  const sealed = (name: string, legends: number): DeckList => ({ name, legends: ['dexter_deshawn_off_the_grid', 'v_streetkid', 'royce_psycho_on_the_edge'].slice(0, legends), main: plain, sideboard: [] });

  it.each([
    ['firstTurn', 3, 2],
    ['firstTurn', 1, 0],
    ['beforeHands', 2, 3],
    ['beforeHands', 0, 1],
  ] as [BlankRule, number, number][])('%s with %i and %i Legends: the record carries the rule and the round trip is exact', async (blank, a, b) => {
    const ex = await game(sealed('left', a), sealed('right', b), 'easy', 40 + a * 4 + b, { blank });
    const rec = parsed(ex.text);
    expect(writeRecord(rec)).toBe(ex.text);
    expect(rec.header.blankEddies).toBe(blank);
    const missing = 6 - a - b;
    expect(rec.lines.filter((l) => l.ev.k === 'blank').reduce((n, l) => n + ('cards' in l.ev ? l.ev.cards.length : 0), 0)).toBe(missing);
    if (!a) expect(ex.text).toContain('p1 legends: none\n');
    for (const seed of [1, 2_000_000_011]) {
      const r = await replayRecord(rec, { seed, resolveDeck });
      expect(r.stop).toBeUndefined();
      expect(compareGames(ex, { state: r.state!, decisions: r.decisions })).toEqual({ same: true, decisions: ex.decisions.length });
    }
    const truth = await facts(rec);
    const s = await sampleOf(hideRecord(rec), 1);
    expect((await facts(s.record)).at).toEqual(truth.at);
    // a blank Eddie is seen by nobody: its line may be left out
    const without = hideRecord(rec);
    without.lines = without.lines.filter((l) => l.ev.k !== 'blank');
    if (blank === 'firstTurn') expect((await facts((await sampleOf(without, 1)).record)).at).toEqual(truth.at);
    else expect((await sampleRecord(rec, { seed: 1, resolveDeck })).ok).toBe(true);
  });

  it('a format says the rule, and the header is checked', () => {
    const head = (x: string) => parseRecord(`nct-record 1\np1 deck: ?\np2 deck: ?\nfirst: p1\n${x}\n`);
    expect(blankRule(head('format: six-pack').record!.header)).toBe('firstTurn');
    expect(blankRule(head('format: chooms-sealed').record!.header)).toBe('beforeHands');
    expect(blankRule(head('format: prerelease').record!.header)).toBeUndefined();
    expect(blankRule(head('format: constructed').record!.header)).toBeUndefined();
    expect(head('format: constructed').record!.header.format).toBeUndefined();
    expect(head('format: draft').errors[0]!.message).toMatch(/expected "format: constructed" or one of prerelease/);
    expect(head('blank Eddies: later').errors[0]!.message).toMatch(/expected "blank Eddies: first turn"/);
    const both = head('format: chroming-up\nblank eddies: before hands').record!;
    expect(writeRecord(both)).toContain('format: chroming-up\nblank Eddies: before hands\n');
    expect(blankRule(both.header)).toBe('beforeHands');
  });

  it('stops where a blank Eddie is missing from a full record, and where there is none', async () => {
    const ex = await game(sealed('left', 1), sealed('right', 0), 'easy', 44, { blank: 'firstTurn' });
    const rec = parsed(ex.text);
    const gone = { ...rec, lines: rec.lines.filter((l) => l.ev.k !== 'blank') };
    expect((await replayRecord(gone, { seed: 1, resolveDeck })).stop!.message).toMatch(/the record should say which \(“p1 blank Eddies: …”\)/);
    const con = parsed((await game(RRG, BBG, 'easy', 7)).text);
    con.lines.splice(2, 0, { line: 0, ev: { k: 'blank', p: 0, cards: [{ id: RRG.main[0]! }] } });
    expect((await replayRecord(con, { seed: 1, resolveDeck })).stop!.message).toMatch(/p1 has no blank Eddies before the game/);
  });
});

describe('a constructed record stays what it was', () => {
  it('the worked example of docs/GAME_RECORD.md reads, writes and replays as before', async () => {
    const doc = fs.readFileSync('docs/GAME_RECORD.md', 'utf8').replace(/\r\n/g, '\n');
    const text = doc.slice(doc.indexOf('## Worked example')).match(/```\n([\s\S]*?)```/)![1]!;
    const rec = parsed(text);
    expect(writeRecord(rec)).toBe(text);
    expect(rec.header.format).toBeUndefined();
    const r = await replayRecord(rec, { seed: 1, resolveDeck: (ref) => (ref.kind === 'file' ? deck(ref.file) : 'no') });
    expect(r.stop).toBeUndefined();
    expect(r.state!.winner).toBe(0);
  });

  it('a deck name may hold a #', () => {
    const d = inlineDeck({ ...RRG, name: 'Ladder S1 #8: Smasher (RYY)' });
    const text = `nct-record 1\np1 deck: list ${(d as { name: string }).name}  # a comment\n  3 Corpo Security\np2 deck: ?\nfirst: p1\n`;
    const rec = parsed(text);
    expect(rec.header.decks[0]).toMatchObject({ name: 'Ladder S1 #8: Smasher (RYY)' });
    expect(rec.header.comments).toEqual({ 'p1 deck': 'a comment' });
    expect(parsed(writeRecord(rec)).header.decks[0]).toMatchObject({ name: 'Ladder S1 #8: Smasher (RYY)' });
  });

  it('several samples stop at the first that cannot be dealt', async () => {
    const full = hideRecord(parsed((await game(RRG, BBG, 'easy', 7)).text));
    const ok = await sampleRecords(full, { resolveDeck }, [1, 2]);
    expect(ok.samples).toHaveLength(2);
    const bad = structuredClone(full);
    (bad.lines.find((l) => l.ev.k === 'turn')!.ev as { p?: PlayerId }).p = 0;
    const no = await sampleRecords(bad, { resolveDeck }, [1, 2]);
    expect(no.samples).toHaveLength(0);
    expect(no.failed).toMatchObject({ seed: 1 });
    expect(no.failed!.message).toMatch(/but turn 1 is p2's/);
  });
});
