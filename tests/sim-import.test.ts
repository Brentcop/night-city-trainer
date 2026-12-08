// A game from cyberpunk-tcg-sim.online (docs/GAME_RECORD.md "A game from cyberpunk-tcg-sim.online"): the replay file
// read as untrusted input (src/lib/gameRecord/simFile.ts), converted to a record with ? where it hides something
// (simImport.ts), the record's Game review driven by its own replay (recordReview.ts, recordFrames.ts, the reviewer's
// ReviewSpec.driver), the browser's store (src/lib/importedGames.ts) and `npm run record -- import-sim`. Every replay file
// here is invented (tests/simFixture.ts: games our own bots play, written in that site's shape, with made-up names).
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { reviewGame } from '../src/ai/reviewer';
import { makeTierBot } from '../src/ai/tiers';
import type { DeckList, PlayerId } from '../src/engine/types';
import { exportGame } from '../src/lib/gameRecord/exporter';
import { parseRecord } from '../src/lib/gameRecord/notation';
import { recordFrames } from '../src/lib/gameRecord/recordFrames';
import { recordReviewSpec } from '../src/lib/gameRecord/recordReview';
import { replayRecord } from '../src/lib/gameRecord/replay';
import { sampleRecord } from '../src/lib/gameRecord/sample';
import { readSimFile, readSimText, SIM_LIMITS } from '../src/lib/gameRecord/simFile';
import { convertSimGame, legendPool, nameList, namedReads, resolveInline } from '../src/lib/gameRecord/simImport';
import { importSimGame, RIVAL_NOT_RATED } from '../src/lib/gameRecord/simImportGame';
import { importedText, parseImported, IMPORTED_MAX } from '../src/lib/importedGames';
import { runRecordChance, runRecordReview } from '../src/sim/recordReviewRun';
import { loadLibrary } from '../scripts/lib-node';
import { inventReplay, NAMES } from './simFixture';
import { steady } from './steadyLibrary';

// A library deck added later must never change these tests (docs/systems/deck-import.md, tests/steadyLibrary.ts): the invented games play
// decks named by file, and the converter's guess of a rival's deck is filled from the steady library, not the whole one.
const lib = loadLibrary();
const decks = steady(lib).map((x) => x.deck);
const copy = (d: DeckList): DeckList => ({ ...d, legends: [...d.legends], main: [...d.main], sideboard: [] });
const byFile = (file: string): DeckList => copy(lib.find((x) => x.file === file)!.deck);
/** The deck pair of each invented game, by file. */
const PAIRS: Record<number, [string, string]> = {
  3: ['GYY-keep-em-guessing.txt', 'nc-04-chrome-rockers-yyr.txt'],
  501: ['RBY-samurai.txt', 's2-01-mutant-ryy.txt'],
  509: ['import-discord-5k-2-jackie-alt-hanako-bbg.txt', 'import-ladder-s1-1-v-smasher-padre-rrg.txt'],
};
const pairOf = (seed: number): [DeckList, DeckList] => [byFile(PAIRS[seed]![0]), byFile(PAIRS[seed]![1])];
const pool = (legends: readonly string[]) => legendPool(decks, legends);

/** Seeds whose invented games the converter follows to the end with every board matched (checked 2026-12-01, Easy bots). */
const CLEAN = [501, 509];

const invented = new Map<number, Awaited<ReturnType<typeof inventReplay>>>();
async function invent(seed: number) {
  if (!invented.has(seed)) invented.set(seed, await inventReplay(pairOf(seed), seed, ((seed - 500) % 2) as PlayerId, 'easy'));
  return invented.get(seed)!;
}
const fileOf = (x: { file: unknown }) => JSON.parse(JSON.stringify(x.file)) as Record<string, unknown>;

describe('reading a replay file', () => {
  it('refuses what is not a replay file of that site, and a newer schema, in one sentence', () => {
    expect(readSimFile(null)).toMatchObject({ ok: false });
    expect(readSimFile({ format: 'something-else', schemaVersion: 2 })).toMatchObject({ ok: false, error: expect.stringMatching(/not a replay file of cyberpunk-tcg-sim\.online/) });
    expect(readSimFile({ format: 'cyberpunk-tcg-replay', schemaVersion: 3 })).toMatchObject({ ok: false, error: expect.stringMatching(/newer version .*(schema 3)/) });
    expect(readSimText('{not json')).toMatchObject({ ok: false, error: expect.stringMatching(/not JSON/) });
    expect(readSimText('x'.repeat(SIM_LIMITS.chars + 1))).toMatchObject({ ok: false, error: expect.stringMatching(/larger than this site reads/) });
  });

  it('refuses a spectator’s file, a frame cap, and a patch that names __proto__ (and pollutes nothing)', async () => {
    const f = fileOf(await invent(CLEAN[0]!));
    const spectator = structuredClone(f);
    (spectator.match as Record<string, unknown>).perspective = { kind: 'spectator' };
    expect(readSimFile(spectator)).toMatchObject({ ok: false, error: expect.stringMatching(/not saved by one of the game's two players/) });
    const many = structuredClone(f);
    (many.timeline as { frames: unknown[] }).frames = Array.from({ length: SIM_LIMITS.frames + 1 }, () => ({}));
    expect(readSimFile(many)).toMatchObject({ ok: false, error: expect.stringMatching(/more than 4000 frames/) });
    const bad = structuredClone(f);
    const frames = (bad.timeline as { frames: { patch: unknown[] }[] }).frames;
    frames[1]!.patch.push({ op: 'set', path: ['__proto__', 'polluted'], value: 1 });
    expect(readSimFile(bad)).toMatchObject({ ok: false, error: expect.stringMatching(/a path this reader does not take/) });
    frames[1]!.patch.pop();
    frames[1]!.patch.push({ op: 'set', path: ['players', 'constructor', 'prototype', 'polluted'], value: 1 });
    expect(readSimFile(bad)).toMatchObject({ ok: false });
    expect(({} as Record<string, unknown>).polluted).toBeUndefined();
  });

  it('takes the players’ names out of everything it keeps, and keeps only cards of ours', async () => {
    const f = fileOf(await invent(CLEAN[0]!));
    // a card the file names that is not ours: left out and listed
    const frames = (f.timeline as { frames: { patch: { op: string; path: string[]; value?: Record<string, unknown> }[] }[] }).frames;
    const set = frames[2]!.patch.find((p) => p.path.join('.') === 'players.player1')!;
    (set.value!.trash as unknown[]).push({ cardId: 'not_a_card_of_ours' });
    const r = readSimFile(f);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    const kept = JSON.stringify(r.game);
    for (const n of NAMES) expect(kept).not.toContain(n);
    expect(kept).not.toContain('made-up-match-id');
    expect(kept).not.toContain('/media/');
    expect(r.game.steps.some((s) => s.msgs.some((m) => m.startsWith('<p1> ') || m.startsWith('<p2> ')))).toBe(true);
    expect(r.game.unknownCards).toEqual(['not_a_card_of_ours']);
    expect(r.game.day).toBe('2026-01-02');
    expect(r.game.deckName).toBe('My # test deck');
  });
});

describe('converting to a record', () => {
  for (const seed of CLEAN)
    it(`follows invented game ${seed} to the end with every board matched, and writes ? for the rival's hidden cards`, async () => {
      const inv = await invent(seed);
      const r = readSimFile(fileOf(inv));
      if (!r.ok) throw new Error(r.error);
      const c = await convertSimGame(r.game, { pool });
      expect(c.stop).toBeNull();
      expect(c.difference).toBeNull();
      expect(c.matched.unmatched).toBe(0);
      expect(c.matched.byLog).toBeGreaterThan(5);
      expect(c.result.winner).toBe(inv.final.winner);
      expect(c.result.turns).toBe(inv.final.turn);
      for (const n of NAMES) expect(c.text).not.toContain(n);
      const me = inv.me;
      const rival = (1 - me) as PlayerId;
      const pr = parseRecord(c.text);
      expect(pr.record).toBeTruthy();
      const rec = pr.record!;
      expect(rec.header.players).toEqual(me === 0 ? ['you', 'rival'] : ['rival', 'you']);
      expect(rec.header.decks[rival]).toEqual({ kind: 'unknown' });
      expect(rec.header.decks[me]).toMatchObject({ kind: 'list', name: 'My test deck' });
      // the rival's opening hand and draws are hidden; the file's own player's are named
      const hands = rec.lines.filter((l) => l.ev.k === 'hand' || l.ev.k === 'draw');
      expect(hands.some((l) => 'p' in l.ev && l.ev.p === rival)).toBe(true);
      for (const l of hands) {
        const ev = l.ev as { p: PlayerId; cards: unknown[] };
        expect(ev.cards.every((x) => (ev.p === rival ? x === null : x !== null))).toBe(true);
      }
      expect(c.assumptions.join(' ')).toMatch(/The rival's deck is not known/);
      // and samples of the hidden cards replay (what `record check` and the page do)
      const s = await sampleRecord(rec, { seed: 1, resolveDeck: resolveInline, pool: (p) => pool(p === me ? [] : (c.rivalLegends.filter(Boolean) as string[])) });
      expect(s.ok).toBe(true);
      if (!s.ok) return;
      const again = await replayRecord(s.sample.record, { seed: 7, resolveDeck: (_r, p) => s.sample.decks[p] });
      expect(again.ok).toBe(true);
      expect(again.state!.winner).toBe(inv.final.winner);
    }, 60_000);

  it('reads a draw, a reveal or a mill wherever a log line says it', () => {
    expect(namedReads('Psycho Squad won the fight with Mantis Blades equipped and <p1> drew Bonnie and Clyde.')).toEqual([{ seat: 0, verb: 'drew', ids: ['bonnie_and_clyde'], hidden: 0 }]);
    expect(namedReads('<p2> discarded for Some Effect and drew 2 cards for 2 friendly face-up Legends.')).toEqual([{ seat: 1, verb: 'drew', ids: null, hidden: 2 }]);
    expect(namedReads('<p1> drew Detonate with Dexter DeShawn: Off the Grid.')).toEqual([{ seat: 0, verb: 'drew', ids: ['detonate'], hidden: 0 }]);
    expect(namedReads('<p2> revealed Mantis Blades, Three Mouths, One Desire with Fool on the Hill. <p1> chooses.')).toEqual([{ seat: 1, verb: 'revealed', ids: ['mantis_blades', 'three_mouths_one_desire'], hidden: 0 }]);
    expect(namedReads('<p2> called a Legend by spending 1 Eddie. Padre: Man of the Cross was revealed.')).toEqual([]);
    expect(namedReads('<p1> drew 6 opening cards.')).toEqual([{ seat: 0, verb: 'drew', ids: null, hidden: 0, opening: true }]);
    expect(nameList('Bonnie and Clyde and Detonate')).toEqual(['bonnie_and_clyde', 'detonate']);
    expect(nameList('Live with the Aftermath')).toEqual(['live_with_the_aftermath']);
  });

  it('steers a draw of the file’s player that the log names inside another line', async () => {
    const seed = CLEAN[0]!;
    const inv = await inventReplay(pairOf(seed), seed, ((seed - 500) % 2) as PlayerId, 'easy', { drawLine: (who, card) => `Something happened on the table and ${who} drew ${card}.` });
    const r = readSimFile(fileOf(inv));
    if (!r.ok) throw new Error(r.error);
    expect(r.game.steps.some((s) => s.msgs.some((m) => /^Something happened .* drew /.test(m)))).toBe(true);
    const c = await convertSimGame(r.game, { pool });
    expect(c.difference).toBeNull();
    expect(c.matched.unmatched).toBe(0);
    expect(c.result.winner).toBe(inv.final.winner);
  }, 60_000);

  it('says where our engine’s board parts from the file’s', async () => {
    const f = fileOf(await invent(CLEAN[0]!));
    // the file's own player loses a card from their trash in a frame of turn 3 onwards: our engine can't follow that
    const frames = (f.timeline as { frames: { action: { turnNumber: number }; patch: { path: string[]; value?: Record<string, unknown> }[] }[] }).frames;
    const k = frames.findIndex((x) => x.action.turnNumber >= 3);
    for (const fr of frames.slice(k))
      for (const p of fr.patch) if (p.path.join('.') === 'players.player1' || p.path.join('.') === 'players.player2') (p.value!.eddies as unknown[]).push({ faceDown: true, exhausted: false });
    const r = readSimFile(f);
    if (!r.ok) throw new Error(r.error);
    const c = await convertSimGame(r.game, { pool });
    expect(c.difference).toMatch(/^From turn \d+ our engine's board differs from the file's: p[12]'s Eddies \(all \/ spent\): ours \d+\/\d+; the file's \d+\/\d+\.$/);
  }, 60_000);
});

describe('the Game review of a record', () => {
  it('rates the same decisions through the record’s replay as from the seed (a bot game exported as a record)', async () => {
    const pair = pairOf(3);
    const agents = () => [makeTierBot('easy', 3), makeTierBot('easy', 3 + 7777)] as [ReturnType<typeof makeTierBot>, ReturnType<typeof makeTierBot>];
    const ex = await exportGame({ decks: pair, agents: agents(), seed: 3, first: 1 });
    const quick = { rollouts: 2, seats: [0, 1] as PlayerId[] };
    const bySeed = await reviewGame({ decks: pair, seed: 3, first: 1, agents: agents() }, quick);
    const rec = parseRecord(ex.text).record!;
    const byRecord = await reviewGame(recordReviewSpec(rec, pair, 11, ['A', 'B']), quick);
    const moves = (r: typeof bySeed) => r.decisions.map((d) => `${d.turn} ${d.player} ${d.category} ${d.chosen}`);
    expect(moves(byRecord)).toEqual(moves(bySeed));
    expect(byRecord.winner).toBe(bySeed.winner);
    expect(byRecord.turns).toBe(bySeed.turns);
  }, 60_000);

  it('imports a file, rates the file’s own player only, and gives the win-chance line and the board at each move', async () => {
    const inv = await invent(CLEAN[1]!);
    const text = JSON.stringify(inv.file);
    const r = await importSimGame(text, decks, '2026-01-03T00:00:00.000Z');
    if (!r.ok) throw new Error(r.why);
    const g = r.game;
    expect(g.me).toBe(inv.me);
    expect(g.result).toBe(inv.final.winner === inv.me ? 'win' : inv.final.winner === 'tie' ? 'draw' : 'loss');
    expect(g.notes).toContain(RIVAL_NOT_RATED);
    for (const n of NAMES) expect(JSON.stringify(g)).not.toContain(n);
    const job = { id: g.id, record: g.record, decks: g.decks, me: g.me, seed: 1, made: 'now', rollouts: 2, confirm: 0, hard: 0, toEnd: 0, chance: 2 };
    const rated = await runRecordReview(job);
    expect(rated.me).toBe(g.me);
    expect(rated.moves.length).toBeGreaterThan(3);
    expect(rated.moves.every((m) => m.p === g.me)).toBe(true);
    expect(rated.answers).toBeTruthy();
    const lined = await runRecordChance(job, rated);
    expect(lined.chance?.n).toBe(2);
    expect(lined.chance!.p.length).toBeGreaterThan(2);
    const frames = await recordFrames(parseRecord(g.record).record!, g.decks, 1, rated.answers!);
    expect(frames.data.frames.length).toBeGreaterThan(10);
    expect(frames.at[g.me].length).toBe(rated.answers![g.me].choices.length);
  }, 90_000);
});

describe('the store of imported games', () => {
  it('reads back what it writes, strictly, and keeps at most IMPORTED_MAX', async () => {
    const inv = await invent(CLEAN[1]!);
    const r = await importSimGame(JSON.stringify(inv.file), decks, '2026-01-03T00:00:00.000Z');
    if (!r.ok) throw new Error(r.why);
    const g = r.game;
    expect(parseImported(importedText([g]))).toEqual([g]);
    const many = Array.from({ length: IMPORTED_MAX + 3 }, (_, i) => ({ ...g, id: `sim-${String(i).padStart(8, '0')}` }));
    expect(parseImported(importedText(many))).toHaveLength(IMPORTED_MAX);
    // an entry that is not one (another site, a card that is not ours, a bad id) is left out
    const broken = [{ ...g, source: 'elsewhere' }, { ...g, id: 'x' }, { ...g, decks: [{ ...g.decks[0], main: ['nope'] }, g.decks[1]] }, g];
    expect(parseImported(JSON.stringify({ kind: 'nct-imported-games', schema: 1, games: broken }))).toEqual([g]);
    expect(parseImported(JSON.stringify({ kind: 'nct-imported-games', schema: 2, games: [g] }))).toEqual([]);
    expect(parseImported('{oops')).toEqual([]);
  }, 60_000);
});

describe('npm run record -- import-sim', () => {
  it('prints the record and what it assumed; writes nothing without --out; exit 2 on a bad flag', async () => {
    const inv = await invent(CLEAN[0]!);
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sim-import-'));
    const file = path.join(dir, 'replay.json');
    fs.writeFileSync(file, JSON.stringify(inv.file));
    // the rival's deck is filled from a fixed list (--pool), so a deck the library gains later can't change the run
    const seed = CLEAN[0]!;
    const rivalFile = PAIRS[seed]![inv.me === 0 ? 1 : 0];
    const r = spawnSync(process.execPath, ['--import', 'tsx', 'scripts/record.ts', 'import-sim', file, '--pool', rivalFile], { encoding: 'utf8' });
    expect(r.status).toBe(0);
    expect(r.stdout).toMatch(/^nct-record 1\n/);
    expect(r.stderr).toMatch(/Our engine's board matched the file's after every action and at the end\./);
    expect(r.stderr).toMatch(/3 of 3 samples of the hidden cards replay/);
    for (const n of NAMES) expect(r.stdout + r.stderr).not.toContain(n);
    expect(fs.readdirSync(dir)).toEqual(['replay.json']);
    const bad = spawnSync(process.execPath, ['--import', 'tsx', 'scripts/record.ts', 'import-sim', file, '--seeds', '3'], { encoding: 'utf8' });
    expect(bad.status).toBe(2);
    fs.rmSync(dir, { recursive: true, force: true });
  }, 120_000);
});
