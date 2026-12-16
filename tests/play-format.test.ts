// MOD-1 (docs/ROADMAP3.md wave 5): the format key `playFormat` (src/lib/playFormat.ts). An event of another format than
// constructed changes no constructed output: every pool, fact, page figure and ledger below is the same with and without
// invented Pre-Release, Chooms and unknown-format events that are newer than everything else and play library decks.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { eventFormat, isConstructedEvent, isPlayFormat, PLAY_FORMATS, playFormatLabel, playFormatNote, playFormatProblems, type PlayFormat } from '../src/lib/playFormat';
import { eventRatedGames, ratedGamesOf } from '../src/lib/ratingGames';
import { currentListGate, poolEvents, poolRecord, selectEvents, type PoolEvent } from '../scripts/event-pool';
import { buildH2H, h2hOf } from '../scripts/build-h2h';
import { checkData, runFileProblems, type CheckEvent, type CheckInput } from '../scripts/check-data';
import { buildEvidence, eventMatches } from '../scripts/evidence-build';
import { evidenceTexts, loadEvidenceInputs } from '../scripts/build-evidence';
import { loadArchived, loadCompetitive } from '../scripts/kb-sources';
import { eventIndexRow } from '../scripts/tournament-setup';
import { forEachRecordedGame, loadLibrary, readEvents, readPooled, readRuns, type RecordedEvent } from '../scripts/lib-node';
import { runsWithImpact } from '../scripts/series-run';
import { buildCompetitive } from '../src/lib/kb/build/events';
import { deckCompetitive, type EventIndex } from '../src/lib/eventFacts';
import { eventFinishes, type EventLite } from '../src/lib/deckRecord';
import { earlierEvents, earlierRuns, eventUpsets, FORMAT_NOT_JUDGED, upsetYardstick, type UpsetEvent, type UpsetRun } from '../src/lib/eventUpsets';
import { fieldProblem, matchLuck, type LuckEvent } from '../src/lib/luck';
import { foldSavedRuns, ledgerRunOf, recordRun } from '../src/lib/runLedgerEntry';
import { emptyLedger, loadLedger } from '../src/lib/runLedger';
import { ratedGamesByList } from '../src/lib/yourStats';
import { eventRerun } from '../src/ui/eventRerun';
import { runTournament, SIM_VERSION, type GameJob, type GameRec } from '../src/lib/tournament';
import type { DeckList } from '../src/engine/types';

const ROOT = path.resolve(__dirname, '..');
const LIB = loadLibrary(path.join(ROOT, 'data/decks'));
const DECKS = LIB.slice(0, 6);
const gate = currentListGate(LIB);
const fake = async (j: GameJob): Promise<GameRec> => ({ seed: j.seed, first: j.first, winner: (j.a.name.length + j.b.name.length + j.seed) % 3 ? 0 : 1, turns: 8 + (j.seed % 5), reason: 'test' });
const entry = (d: (typeof DECKS)[number]): DeckList & { file: string } => ({ ...d.deck, file: d.file });

/** A small event of library decks, recorded on its id's day of December. */
async function event(id: number, o: { playFormat?: PlayFormat; bot?: 'hard' | 'medium'; over?: object } = {}): Promise<RecordedEvent> {
  const ev = await runTournament(DECKS.map(entry), { name: `Event #${id}`, rounds: 3, top: 4, bestOf: 3, bot: o.bot ?? 'hard', seed: id }, fake, { id, ...(o.playFormat ? { playFormat: o.playFormat } : {}) });
  return { ...(JSON.parse(JSON.stringify(ev)) as RecordedEvent), date: `2026-12-${String(id).padStart(2, '0')}T00:00:00.000Z`, ...o.over };
}
const CONSTRUCTED = [await event(1), await event(2), await event(3)];
/** Newer than every constructed event, so each would be "the newest" if it were seen; one is played by another bot. */
const OTHERS = [
  await event(10, { playFormat: 'prerelease' }),
  await event(11, { playFormat: 'chooms', bot: 'medium' }),
  await event(12, { playFormat: 'chooms-sealed' }),
  await event(13, { over: { playFormat: 'draft' } }),
  // the key in the wrong place: check:data fails it, and it counts for nothing meanwhile
  await event(14, { over: { config: { name: '', rounds: 3, top: 4, bestOf: 3, bot: 'hard', seed: 14, playFormat: 'six-pack' } } }),
];
const KEYED = OTHERS.slice(0, 4);
const ALL = [...CONSTRUCTED, ...OTHERS];
const index = (es: RecordedEvent[]) => es.map(eventIndexRow);
const same = (a: unknown, b: unknown) => expect(JSON.stringify(b)).toBe(JSON.stringify(a));

describe('the key', () => {
  it('names each official format once, with its section of the tournament rules', () => {
    expect(Object.keys(PLAY_FORMATS)).toEqual(['prerelease', 'six-pack', 'chroming-up', 'chooms', 'chooms-sealed']);
    for (const f of Object.values(PLAY_FORMATS)) expect(f.rules).toMatch(/^D\.2\.[1-4]$/);
    const of = (p: (f: (typeof PLAY_FORMATS)['chooms']) => boolean) => Object.entries(PLAY_FORMATS).filter(([, f]) => p(f)).map(([k]) => k);
    expect(of((f) => !f.sealed)).toEqual(['chooms']);
    expect(of((f) => f.teamSize === 3)).toEqual(['chooms', 'chooms-sealed']);
  });
  it('absent is constructed; a known key is its format; anything else is never constructed', () => {
    for (const e of [{}, { playFormat: undefined }, { setup: { format: 'swiss' }, config: {} }, { setup: null, config: 'x' }]) {
      expect(isConstructedEvent(e)).toBe(true);
      expect(eventFormat(e)).toBe('constructed');
      expect(playFormatLabel(e)).toBeNull();
      expect(playFormatNote(e)).toBeNull();
    }
    for (const k of Object.keys(PLAY_FORMATS)) {
      expect(isConstructedEvent({ playFormat: k })).toBe(false);
      expect(eventFormat({ playFormat: k })).toBe(k);
    }
    for (const k of ['draft', 'Prerelease', '', 'toString', 'constructor', '__proto__', null, 0, {}, []]) {
      expect(isPlayFormat(k)).toBe(false);
      expect(isConstructedEvent({ playFormat: k })).toBe(false);
      expect(eventFormat({ playFormat: k })).toBe('unknown');
      expect(playFormatLabel({ playFormat: k })).toBe('another format');
    }
    for (const x of [null, undefined, 3, 'event']) expect(isConstructedEvent(x)).toBe(false);
    for (const e of [{ setup: { playFormat: 'chooms' } }, { config: { playFormat: 'chooms' } }]) expect([isConstructedEvent(e), eventFormat(e)]).toEqual([false, 'chooms']);
    expect(eventFormat({ playFormat: 'chooms', setup: { playFormat: 'prerelease' } })).toBe('unknown');
    expect(playFormatNote({ playFormat: 'prerelease' })).toContain('count for no rating');
  });
  it('a run carries the key from its options, a constructed run carries none, and nothing else of the event moves', async () => {
    expect(OTHERS[0]!.playFormat).toBe('prerelease');
    for (const e of CONSTRUCTED) expect('playFormat' in e).toBe(false);
    const { playFormat: _f, ...rest } = await event(20, { playFormat: 'six-pack' });
    const plain = await event(20);
    same({ ...plain, manifest: 0 }, { ...rest, manifest: 0 });
  });
  it('no archived event and no rating run carries it', () => {
    for (const e of [...readEvents(path.join(ROOT, 'data/events/archive')), ...readRuns(path.join(ROOT, 'data/series'))]) {
      expect(playFormatProblems(e)).toEqual([]);
      expect(isConstructedEvent(e)).toBe(true);
    }
  });
});

describe('ratings, head-to-heads and the series', () => {
  it('the pool does not see another format: not pooled, not listed as left out, never the newest', () => {
    const b = selectEvents(ALL);
    same(selectEvents(CONSTRUCTED), b);
    expect(b.bot).toBe('hard');
    expect(poolRecord(b)).toBeUndefined();
    same(selectEvents(CONSTRUCTED, { simVersion: 'all', bot: 'all' }), selectEvents(ALL, { simVersion: 'all', bot: 'all' }));
    // the same beside the recorded events and runs, which decide the newest by date
    const real = readPooled(path.join(ROOT, 'public/tournaments'), path.join(ROOT, 'data/series'));
    const x = selectEvents(real.filter(isConstructedEvent));
    const y = selectEvents([...real, ...OTHERS]);
    expect(y.kept.map((e) => e.id)).toEqual(x.kept.map((e) => e.id));
    same({ ...x, kept: 0 }, { ...y, kept: 0 });
  });
  it('no rated game, title, top 8, finish or match record comes from one', () => {
    for (const e of OTHERS) {
      expect(eventRatedGames(e)).toEqual([]);
      expect(eventMatches(e as never)).toEqual([]);
    }
    same(ratedGamesOf(CONSTRUCTED, gate), ratedGamesOf(ALL, gate));
    const before = poolEvents(CONSTRUCTED as unknown as PoolEvent[], gate);
    expect(before.games.length).toBeGreaterThan(0);
    same(before, poolEvents(ALL as unknown as PoolEvent[], gate));
    // without the key the same event does count
    const { playFormat: _f, ...open } = OTHERS[0]!;
    expect(poolEvents([...CONSTRUCTED, open] as unknown as PoolEvent[], gate).games.length).toBeGreaterThan(before.games.length);
  });
  it('the head-to-head file is byte-identical, and the review tool samples constructed games only', () => {
    same(h2hOf(selectEvents(CONSTRUCTED), gate), h2hOf(selectEvents(ALL), gate));
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'nct-format-'));
    try {
      const write = (es: RecordedEvent[]) => es.forEach((e) => fs.writeFileSync(path.join(dir, `event-${e.id}.json`), JSON.stringify(e)));
      const out = path.join(dir, 'h2h.json');
      const build = () => {
        buildH2H(dir, out, {}, { libraryDir: path.join(ROOT, 'data/decks') });
        return fs.readFileSync(out, 'utf8');
      };
      write(CONSTRUCTED);
      const first = build();
      write(OTHERS);
      expect(build()).toBe(first);
      const ids = new Set<unknown>();
      forEachRecordedGame(({ event: e }) => ids.add(e.id), dir);
      expect([...ids]).toEqual([1, 2, 3]);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });
  it('the card table reads no run that carries the key', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'nct-format-run-'));
    try {
      // a malformed impact block throws for a constructed run; a run of another format is not read at all
      const file = (x: object) => fs.writeFileSync(path.join(dir, 'run-1.json'), JSON.stringify({ id: 'run-1', impact: 'x', ...x }));
      const io = { read: (f: string) => fs.readFileSync(f, 'utf8') };
      file({});
      expect(() => runsWithImpact(io, dir)).toThrow('card impact');
      file({ playFormat: 'prerelease' });
      expect(runsWithImpact(io, dir)).toEqual([]);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });
});

describe('the evidence files', () => {
  it('are byte-identical', () => {
    const { inputs } = loadEvidenceInputs(ROOT);
    const small = { ...inputs, runs: [], ledger: [], forge: [], remeasure: [], analysis: null, synergies: null, decisions: null };
    const a = [...evidenceTexts(buildEvidence({ ...small, events: CONSTRUCTED }))];
    expect(a.length).toBeGreaterThan(10);
    same(a, [...evidenceTexts(buildEvidence({ ...small, events: ALL }))]);
    // two evidence builds: 65.1 s alone on a quiet machine on 2026-12-16, after the SIM_VERSION 16 re-rating (303 rated
    // lists, 96,498 findings; 246 and 64,617 on version 14); raised from 60 s
  }, 180_000);
});

describe('upsets and luck', () => {
  const up = (es: RecordedEvent[]) => es as unknown as UpsetEvent[];
  it('no yardstick reads one, and none is judged', () => {
    const later = up([{ ...CONSTRUCTED[2]!, id: 15, date: '2026-12-15T00:00:00.000Z' }])[0]!;
    expect(earlierEvents(up(ALL), later).map((e) => e.id)).toEqual([1, 2, 3]);
    const flat = (es: RecordedEvent[]) => {
      const y = upsetYardstick(up(es), later);
      return { ...y, fit: [...y.fit!.r] };
    };
    same(flat(CONSTRUCTED), flat(ALL));
    expect(earlierRuns([{ ...OTHERS[0]!, id: 'run-9' }] as unknown as UpsetRun[], later)).toEqual([]);
    const sealed = eventUpsets(up(ALL), up(OTHERS)[0]!);
    expect([sealed.judged, sealed.upsets.length]).toEqual([0, 0]);
    expect(new Set(sealed.matches.map((m) => m.reason))).toEqual(new Set([FORMAT_NOT_JUDGED]));
  });
  it('no luck panel judges one', () => {
    const file = h2hOf(selectEvents(CONSTRUCTED), gate) as unknown as Parameters<typeof fieldProblem>[1];
    const luck = (e: RecordedEvent) => e as unknown as LuckEvent;
    expect(fieldProblem(luck(CONSTRUCTED[0]!), file, () => true)).toBeNull();
    expect(fieldProblem(luck(OTHERS[0]!), file, () => true)).toBe('it was played in another format than constructed');
    const fit = { names: DECKS.map((d) => d.deck.name), r: DECKS.map((_, i) => i / 10), h: 0.3 } as unknown as Parameters<typeof matchLuck>[1];
    expect(matchLuck(luck(CONSTRUCTED[0]!), fit)).not.toBeNull();
    expect(matchLuck(luck(OTHERS[0]!), fit)).toBeNull();
  });
});

describe('the index, finishes and titles', () => {
  it('each committed row is the one its event file gives; the key is in a row only when the event has it', () => {
    const stored = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/data/tournaments.json'), 'utf8')) as { events: unknown[] };
    same(stored.events, index(readEvents(path.join(ROOT, 'public/tournaments'))));
    expect(index(KEYED).map((r) => r.playFormat)).toEqual(['prerelease', 'chooms', 'chooms-sealed', 'draft']);
    for (const r of index(CONSTRUCTED)) expect('playFormat' in r).toBe(false);
  });
  it('a deck has no finish, title or top-cut appearance from one', () => {
    const lite = (es: RecordedEvent[]) => index(es) as unknown as EventLite[];
    for (const d of DECKS) {
      const a = eventFinishes(d.deck.name, lite(CONSTRUCTED), () => true);
      expect(a.length).toBe(3);
      same(a, eventFinishes(d.deck.name, lite([...CONSTRUCTED, ...KEYED]), () => true));
    }
    const ratings = { decks: [], manifest: { simVersion: SIM_VERSION, bot: { level: 'hard' } } };
    const facts = (es: RecordedEvent[]) => DECKS.map((d) => deckCompetitive(d.deck.name, { ratings, index: { events: index(es) } as unknown as EventIndex }));
    expect(facts(CONSTRUCTED).some((f) => f.titles > 0)).toBe(true);
    same(facts(CONSTRUCTED), facts([...CONSTRUCTED, ...KEYED]));
  });
  it('cannot be opened as a setup link', () => {
    const now = { bots: ['hard'], simVersion: SIM_VERSION };
    expect(eventRerun(OTHERS[0] as never, LIB, now)).toEqual({ open: false, why: 'format' });
    expect(eventRerun(CONSTRUCTED[0] as never, LIB, now)).toMatchObject({ open: true });
  });
});

describe('the knowledge pack', () => {
  it('has no record of one, and no fact reads one', () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'nct-format-kb-'));
    try {
      for (const d of ['public/tournaments', 'data/events/archive', 'src/data']) fs.mkdirSync(path.join(root, d), { recursive: true });
      const put = (es: RecordedEvent[], dir: string) => es.forEach((e) => fs.writeFileSync(path.join(root, dir, `event-${e.id}.json`), JSON.stringify(e)));
      const putIndex = (es: RecordedEvent[]) => fs.writeFileSync(path.join(root, 'src/data/tournaments.json'), JSON.stringify({ updated: '', events: index(es) }));
      const opts = () => ({ deckId: () => undefined, skipped: {} });
      const build = () => {
        const src = loadCompetitive(root);
        return [buildCompetitive(src, opts()), src.index.data.events, buildCompetitive(loadArchived(root), { ...opts(), archived: true })];
      };
      put(CONSTRUCTED, 'public/tournaments');
      put(CONSTRUCTED.slice(0, 2), 'data/events/archive');
      putIndex(CONSTRUCTED);
      const a = build();
      expect(a.every((x) => x.length > 0)).toBe(true);
      put(OTHERS, 'public/tournaments');
      put(OTHERS.slice(0, 1), 'data/events/archive');
      putIndex([...CONSTRUCTED, ...KEYED]);
      same(a, build());
      // the builder itself skips one it is handed
      const src = loadCompetitive(root);
      same(a[0], buildCompetitive({ ...src, events: [...src.events, ...OTHERS.map((e) => ({ file: 'x', event: e as never }))] }, opts()));
    } finally {
      fs.rmSync(root, { recursive: true, force: true });
    }
  });
});

describe('"Your tournaments"', () => {
  beforeEach(() => {
    const m = new Map<string, string>();
    vi.stubGlobal('localStorage', { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, String(v)), removeItem: (k: string) => void m.delete(k) });
  });
  afterEach(() => vi.unstubAllGlobals());
  it('a finished run of another format is no entry, so no record or provisional rating reads it', () => {
    for (const e of OTHERS) {
      expect(ledgerRunOf(e)).toBeNull();
      expect(recordRun(e)).toBe('skipped');
    }
    expect(loadLedger().runs).toEqual([]);
    const a = foldSavedRuns(emptyLedger(), JSON.stringify(CONSTRUCTED));
    const b = foldSavedRuns(emptyLedger(), JSON.stringify([...OTHERS, ...CONSTRUCTED]));
    expect([a.added, b.added]).toEqual([3, 3]);
    same(a.ledger.runs, b.ledger.runs);
    expect(ratedGamesByList(a.ledger).length).toBeGreaterThan(0);
    same(ratedGamesByList(a.ledger), ratedGamesByList(b.ledger));
  });
});

describe('check:data', () => {
  const games = (e: RecordedEvent) => [...e.rounds, ...e.bracket].reduce((n, r) => n + r.matches.reduce((k, m) => k + (m.b ? m.games.length : 0), 0), 0);
  const input = (es: RecordedEvent[]): CheckInput => ({
    index: { events: es.map((e) => ({ id: e.id, champion: e.champion, games: games(e), ...(e.playFormat !== undefined ? { playFormat: e.playFormat } : {}) })) },
    events: es.map((e) => ({ file: `event-${e.id}.json`, event: e as unknown as CheckEvent })),
    h2h: h2hOf(selectEvents(CONSTRUCTED), gate),
    ratings: null,
    library: LIB,
  });
  it('accepts events of the known formats beside files that do not count them', () => {
    const ok = checkData(input([...CONSTRUCTED, ...OTHERS.slice(0, 3)]));
    // the keys themselves are right; a sealed event also needs its pools and a team event its teams
    // (tests/sealed-event.test.ts, tests/team-event.test.ts)
    expect(ok.failures).toEqual(['event-10.json: a prerelease event without its sealed block', 'event-11.json: a chooms event without its teams block', 'event-12.json: a chooms-sealed event without its teams block']);
    expect(ok.passed).toContain('event format keys (3 constructed event(s); of other formats, in no constructed statistic: event 10 Pre-Release, event 11 Chooms, event 12 Chooms sealed)');
    expect(ok.info.join('\n')).not.toMatch(/leaves out/);
    expect(checkData(input(CONSTRUCTED)).passed.join('\n')).not.toMatch(/format keys/);
  });
  it('fails an unknown key, a key on a constructed event, a misplaced key, and an index that does not carry it', () => {
    const fails = (e: RecordedEvent) => checkData(input([...CONSTRUCTED, e])).failures.join('\n');
    expect(fails(OTHERS[3]!)).toContain('event-13.json: playFormat "draft" is not a format this code knows');
    expect(fails({ ...OTHERS[0]!, playFormat: 'constructed' })).toContain('event-10.json: a constructed event carries no playFormat');
    expect(fails(OTHERS[4]!)).toContain("event-14.json: its config carries a playFormat; the key's one home is the event itself");
    const i = input([...CONSTRUCTED, OTHERS[0]!]);
    delete i.index!.events[3]!.playFormat;
    expect(checkData(i).failures.join('\n')).toContain('tournaments.json event 10: playFormat absent, the file says "prerelease"');
  });
  it('fails a head-to-head file that pooled one, and a rating run that carries the key', () => {
    const { playFormat: _f, ...open } = OTHERS[0]!;
    const i = { ...input([...CONSTRUCTED, OTHERS[0]!]), h2h: h2hOf(selectEvents([...CONSTRUCTED, open as RecordedEvent]), gate) };
    expect(checkData(i).failures.join('\n')).toContain('h2h.json counts 4 events, 3 are recorded');
    const run = { ...CONSTRUCTED[0]!, id: 'run-1', kind: 'nct-rating-run', schema: 1, playFormat: 'prerelease' } as unknown as CheckEvent;
    expect(runFileProblems([{ file: 'run-1.json', event: run }], LIB).failures.join('\n')).toContain('a rating run plays constructed games only');
  });
});
