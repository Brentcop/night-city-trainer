// STAT-4 (docs/ROADMAP3.md): no unmarked older figure on a deck's page. Every block of figures names its bot, simulator
// version and day from its data's own manifest; a block of the current simulator is in the open, any other is in the
// collapsed History block. The page is rendered with the data it loads in place, and its text is walked.
import fs from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { BUILTIN } from '../src/lib/browserLibrary';
import type { LibraryDeck } from '../src/lib/library';
import { h2hFor, type H2HFile } from '../src/lib/deckRecord';
import { listFingerprint } from '../src/engine/deck';
import { CURRENT_SIM_VERSION } from '../src/lib/playedRecord';
import { mergeStamps, stamp, stampAttr, stampOf, stampOld, stampWords } from '../src/lib/dataStamp';
import { splitFigures, withoutBracketed } from '../src/lib/proseFigures';
import { DECK_REPORTS } from '../src/data/deckReportsData';
import { ANALYSIS_SUMMARY } from '../src/data/analysisData';
import { SEASONS } from '../src/data/index';
import { DECK_OBJECTIVES } from '../src/content/deckObjectives';
import { noteFigures } from '../src/ui/components/GamePlan';
import { readIndex } from '../src/ui/evidenceData';
import { readSynergyReport } from '../src/ui/synergyReport';
import type { ProfileData } from '../src/ui/pages/DeckProfile';
import { setArtEnabled } from '../src/ui/art';
import { ratedRow } from './ratingsFixture';

function memoryStorage() {
  const m = new Map<string, string>();
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, String(v)), removeItem: (k: string) => void m.delete(k), clear: () => m.clear() };
}
beforeEach(() => {
  vi.stubGlobal('localStorage', memoryStorage());
  setArtEnabled(false);
});
afterEach(() => vi.unstubAllGlobals());

const json = (f: string) => JSON.parse(fs.readFileSync(f, 'utf8'));
/**
 * The head-to-heads with a meta pairing for each of `names` that has none: 30 games, even, against the first other meta
 * deck. The rating runs pair decks by rating, so after a simulator bump a partial re-rate can leave a deck with no meta
 * pairing or no games at all (s1-01 after the nightly run of 2026-12-14 on version 15); the blocks below need one.
 */
function withMetaPairs(file: H2HFile, names: readonly string[], meta: readonly string[]): H2HFile {
  const decks = [...file.decks];
  const pairs = [...file.pairs];
  const shrunk = file.pairs.map((_, q) => file.shrunk?.[q] ?? 0.5);
  const at = (n: string) => (decks.includes(n) ? decks.indexOf(n) : decks.push(n) - 1);
  for (const n of names) {
    if (h2hFor(n, file).some((m) => meta.includes(m.opp))) continue;
    const [i, j] = [at(n), at(meta.find((m) => m !== n)!)].sort((a, b) => a - b) as [number, number];
    pairs.push([i, j, 15, 30]);
    shrunk.push(0.5);
  }
  return { ...file, decks, pairs, shrunk };
}
const META_NAMES = BUILTIN.filter((x) => x.kind === 'meta').map((x) => x.deck.name);
const PAGE_DECKS = ['s1-01-mutant-rry.txt', 's3-03-cross-rrr.txt', 'meta-rrg-dexter-midrange.txt', 'nc-07-braindance-burn-rrb.txt'];
const H2H = withMetaPairs(
  json('public/data/h2h.json') as H2HFile,
  PAGE_DECKS.map((f) => BUILTIN.find((d) => d.file === f)!.deck.name),
  META_NAMES,
);
const SYNERGIES = json('public/data/synergies.json');
const EVIDENCE = json('public/data/evidence/index.json');
const at = <T extends object>(x: T, simVersion: number) => ({ ...x, manifest: { ...(x as { manifest?: object }).manifest, simVersion } });

/** What the page loads for a deck, every file at `v` (default: as recorded). */
function dataFor(d: LibraryDeck, v?: number): ProfileData {
  const part = `src/data/analysis/decks/${listFingerprint(d.deck)}.json`;
  return {
    telemetry: fs.existsSync(part) ? json(part) : undefined,
    synergies: readSynergyReport(v === undefined ? SYNERGIES : at(SYNERGIES, v)),
    h2h: v === undefined ? H2H : at(H2H, v),
    evidence: readIndex(v === undefined ? EVIDENCE : { ...EVIDENCE, simVersion: v }),
  };
}
type View = typeof import('../src/ui/pages/DeckProfile').ProfileView;
const actions = { askDelete: () => undefined, hide: () => undefined };
const render = (View: View, d: LibraryDeck, data = dataFor(d)) => renderToStaticMarkup(<View d={d} lib={BUILTIN} actions={actions} data={data} />).replace(/<!-- -->/g, '');

const MARK = '<details class="panel dp-history">';
/** The page in the open, and its History block ('' when there is none). */
const halves = (html: string): [string, string] => (html.includes(MARK) ? [html.slice(0, html.indexOf(MARK)), html.slice(html.indexOf(MARK))] : [html, '']);
const stamps = (html: string) => [...html.matchAll(/data-stamp="([^"]*)"/g)].map((m) => m[1]!);
const text = (html: string) => html.replace(/<[^>]*>/g, ' ').replace(/&[a-z#0-9]+;/g, ' ').replace(/\s+/g, ' ');
/** The page's blocks: a heading and everything up to the next one. */
const blocks = (html: string) =>
  html
    .split(/(?=<h[123][^>]*class="(?:dp-section-title|rec-title|ev-h3)[^"]*"[^>]*>)/)
    .slice(1)
    .map((b) => ({ title: text(b.slice(0, b.indexOf('</h'))).trim(), html: b }));
/** Percentages on the page that are no measurement of ours: what the list is made of, a package's draw odds, and what other sites say (each cited). */
const NOT_OURS = new Set(['Decklist', 'Synergies in this list', 'What other sites say']);
const FIGURE = /\d+(?:\.\d+)?%|[+−]\d+(?:\.\d+)? (?:pts|points)|#\d+ of \d+|\d+(?:st|nd|rd|th) of \d+/;

/** Every figure in the open carries a stamp of the current simulator. */
function checkOpen(open: string, where: string) {
  for (const s of stamps(open)) expect(s, `${where}: a stamp in the open`).toBe(String(CURRENT_SIM_VERSION));
  for (const b of blocks(open)) {
    if (NOT_OURS.has(b.title)) continue;
    const t = text(b.html);
    if (FIGURE.test(t)) expect(stamps(b.html).length, `${where}: "${b.title}" shows ${t.match(FIGURE)![0]} without its source`).toBeGreaterThan(0);
  }
}

describe('the stamp line', () => {
  it('says the bot, the version and the day, and what is not recorded', () => {
    expect(stampWords(stamp('hard', 13, '2026-11-26T19:28:15.163Z'))).toBe('Hard bot · simulator v13 · 2026-11-26');
    expect(stampWords(stampOf({ simVersion: 9, bot: { level: 'lookahead' }, createdAt: '2026-11-16T05:19:03.004Z' }))).toBe('Medium bot · simulator v9 · 2026-11-16');
    expect(stampWords(stamp(undefined, undefined))).toBe('bot not recorded · simulator version not recorded · date not recorded');
    const both = mergeStamps([stamp('deep', 5, '2026-11-11'), stamp('hard', 9, '2026-11-16'), stamp('deep', null, '2026-11-12')])!;
    expect(stampWords(both)).toBe('Deep and Hard bots · simulator v5 and v9 and a version not recorded · 2026-11-11 to 2026-11-16');
    expect(stampAttr(both)).toBe('none 5 9');
    expect(mergeStamps([])).toBeNull();
  });
  it('is old when any version behind it is, or none is named', () => {
    expect(stampOld(stamp('hard', CURRENT_SIM_VERSION))).toBe(false);
    for (const v of [CURRENT_SIM_VERSION - 1, null, undefined]) expect(stampOld(stamp('hard', v))).toBe(true);
    expect(stampOld(mergeStamps([stamp('hard', CURRENT_SIM_VERSION), stamp('hard', 9)])!)).toBe(true);
  });
});

describe('the figures notes quote', () => {
  it('a risk keeps its words in the open and its figures apart', () => {
    expect(splitFigures('Without Adam Smasher it has little removal; its finals against the meta were about even (50.7% over 420 games).')).toEqual({
      plain: 'Without Adam Smasher it has little removal.',
      figures: 'Its finals against the meta were about even (50.7% over 420 games).',
    });
    expect(splitFigures('Few Units. It folds to a board wipe.')).toEqual({ plain: 'Few Units. It folds to a board wipe.', figures: '' });
    expect(splitFigures('Last of six (43.1% over 420 games; 32% against A), and 17th of 21.').plain).toBe('');
    expect(withoutBracketed('merges A (RRY) (52% vs them) and B (40%), keeping (the rest)')).toBe('merges A (RRY) and B, keeping (the rest)');
    expect(withoutBracketed('-1 A → +1 B (held-out +4.6 pts [+2.0, +7.2], 672 games)')).toBe('-1 A → +1 B');
  });
  it('no clause kept in the open quotes a figure, and none is lost, in any note', () => {
    for (const [file, n] of Object.entries(DECK_OBJECTIVES)) {
      for (const r of n.risks) expect(splitFigures(r).plain, file).not.toMatch(/\d%|over \d+ games/);
      // only risks quote recorded results: the other parts of a note are shown as they are
      for (const t of [n.objective, ...n.plan.map((p) => p.text), ...n.keyCards.map((k) => k.role), ...n.signals.map((s) => s.text)]) expect(t, file).not.toMatch(/\d%|\d+(st|nd|rd|th) of \d+/);
      expect(noteFigures(n).every((x) => /\d/.test(x))).toBe(true);
    }
  });
});

describe('the page, as recorded', () => {
  it('every library deck: nothing older in the open, every figure under a stamp, every History figure marked', { timeout: 60_000 }, async () => {
    const { ProfileView } = await import('../src/ui/pages/DeckProfile');
    let withHistory = 0;
    for (const d of BUILTIN) {
      const [open, history] = halves(render(ProfileView, d));
      checkOpen(open, d.file);
      // the record panel names where it comes from once, and never calls the current rating old
      if (open.includes('>Power rating<') && !open.includes('Not rated yet')) expect(stamps(open.slice(open.indexOf('rec-head'), open.indexOf('rec-tiles')))).toEqual([String(CURRENT_SIM_VERSION)]);
      expect(open).not.toContain('Historical:');
      if (!history) continue;
      withHistory++;
      // collapsed, a native details with a counted summary
      const items = history.split('<section class="dp-history-item"').slice(1);
      expect(history.startsWith(`${MARK}<summary><b>History: figures from older simulators (${items.length})</b></summary>`), d.file).toBe(true);
      for (const x of items) {
        const s = stamps(x);
        expect(s.length, d.file).toBe(1);
        expect(s[0]!.split(' ').some((v) => v !== String(CURRENT_SIM_VERSION)), `${d.file}: ${s[0]}`).toBe(true);
      }
      // nothing is printed twice: each block once
      const titles = blocks(history).map((b) => b.title);
      expect(new Set(titles).size, titles.join()).toBe(titles.length);
    }
    expect(withHistory).toBeGreaterThan(40);
  });

  it('a Season 1 deck: finals, seasons, leaderboard, forge and old finishes are under History; the head-to-heads are in the open', async () => {
    const { ProfileView } = await import('../src/ui/pages/DeckProfile');
    const d = BUILTIN.find((x) => x.file === 's1-01-mutant-rry.txt')!;
    const [open, history] = halves(render(ProfileView, d));
    for (const t of ['Finals: matchup by matchup', 'Season results', 'Season leaderboard', 'Forge history', 'Event finishes']) {
      expect(blocks(history).map((b) => b.title)).toContain(t);
      expect(blocks(open).map((b) => b.title)).not.toContain(t);
    }
    expect(history).toContain('Deep bot · simulator v5 · 2026-11-11');
    expect(open).not.toMatch(/Finals vs the meta|season leaderboard #|season rating/);
    // matchups: the head-to-heads, with their estimate, games and name; in the open while they are the current
    // simulator's (after a simulator bump, until the series re-rates, they are the older one's and under History)
    const h2hV = H2H.manifest?.simVersion;
    const h2hNow = h2hV === CURRENT_SIM_VERSION;
    const pairs = blocks(h2hNow ? open : history).find((b) => b.title === 'Matchups against the meta decks')!;
    expect(text(pairs.html)).toMatch(/estimate; raw \d+% in \d+ games/);
    // the head-to-heads' own day: a new rating run moves it, so the test reads no fixed date
    expect(pairs.html).toMatch(new RegExp(`Hard bot · simulator v${h2hV} · \\d{4}-\\d{2}-\\d{2}`));
    if (h2hNow) expect(text(open)).toMatch(/Best matchup .*\(estimate; raw .*from the current head-to-heads/);
    // the seats come from the current telemetry, not the older finals (a new telemetry run moves the count, so no fixed figure)
    if (ANALYSIS_SUMMARY.manifest?.simVersion === CURRENT_SIM_VERSION) expect(text(open)).toMatch(/Going first \/ second .*\b[\d,]+ games of telemetry across both seats/);
    expect(open).toContain('Figures from older simulators are under History, at the end of this page.');
  });

  it('event finishes: current ones in the open, older ones under History', async () => {
    const { ProfileView } = await import('../src/ui/pages/DeckProfile');
    const d = BUILTIN.find((x) => x.file === 'meta-rrg-dexter-midrange.txt')!;
    const [open, history] = halves(render(ProfileView, d));
    const ids = (html: string) => [...html.matchAll(/#\/tournaments\?e=(\d+)/g)].map((m) => +m[1]!);
    const events = json('src/data/tournaments.json').events as { id: number; simVersion?: number }[];
    // (none in the open after a simulator bump until an event is recorded on the new simulator)
    if (events.some((e) => e.simVersion === CURRENT_SIM_VERSION)) expect(ids(open).length).toBeGreaterThan(0);
    else expect(ids(open)).toEqual([]);
    const version = new Map(events.map((e) => [e.id, e.simVersion]));
    for (const id of ids(open)) expect(version.get(id)).toBe(CURRENT_SIM_VERSION);
    for (const id of ids(history)) expect(version.get(id)).not.toBe(CURRENT_SIM_VERSION);
  });

  it('forge history shows held-out figures only', async () => {
    const { ProfileView } = await import('../src/ui/pages/DeckProfile');
    for (const [file, r] of Object.entries(DECK_REPORTS)) {
      for (const g of r.forge?.gens ?? []) {
        expect(Object.keys(g).sort(), file).toEqual(['gen', 'tests', 'verdict']);
        for (const t of g.tests) expect(t.games, file).toBeGreaterThanOrEqual(200);
      }
      // the held-out figure is the report's own
      const report = r.forge && json(`reports/forge/${file.replace(/\.txt$/, '.json')}`);
      for (const g of (report?.gens ?? []) as { gen: number; nominees?: { label: string; heldOut?: { mean: number; games: number } }[] }[])
        for (const n of g.nominees ?? []) {
          if (!n.heldOut) continue;
          const t = r.forge!.gens.find((x) => x.gen === g.gen)!.tests.find((x) => x.label === n.label)!;
          expect([t.games, t.gain!.mean], file).toEqual([n.heldOut.games, Math.round(n.heldOut.mean * 1000) / 10]);
        }
    }
    // S1-03: screened at +8.0, rejected on held-out games
    const d = BUILTIN.find((x) => x.file === 's1-03-mutant-rbg.txt')!;
    const page = text(render(ProfileView, d));
    expect(page).toMatch(/Over the Edge — 72\.3% before, 71\.4% with it over 224 games held out: rejected/);
    expect(page).not.toMatch(/\+8\.0|baseline/);
  });
});

describe('the page under other versions', () => {
  const OLD = CURRENT_SIM_VERSION - 1;
  const mock = (v: number, all = false) => {
    vi.resetModules();
    vi.doMock('../src/data/index', async (orig) => {
      const m = await orig<typeof import('../src/data/index')>();
      // a season recorded on a version newer than `v` (one run on today's simulator) is, in this world, from `v` too:
      // "nothing measured again" leaves no season of the newer simulator behind
      const capped = m.SEASONS.seasons.map((s) => ((s.manifest?.simVersion ?? 0) > v ? at(s, v) : s));
      // the meta round robin likewise (it was played on today's simulator on 2026-12-04)
      const review = (m.REVIEW.manifest?.simVersion ?? 0) > v ? at(m.REVIEW, v) : m.REVIEW;
      // the decks the page is drawn for each have a ratings row (a partial re-rate can leave one without: a fixture row)
      const rows = [...m.RATINGS.decks];
      for (const f of PAGE_DECKS) {
        const d = BUILTIN.find((x) => x.file === f)!;
        if (!rows.some((r) => r.name === d.deck.name)) rows.push(ratedRow(d.deck.name, f, { wr: 0.5, lo: 0.47, hi: 0.53, games: 600 }));
      }
      return {
        ...m,
        RATINGS: at({ ...m.RATINGS, decks: rows }, v),
        ...(all
          ? { REVIEW: at(m.REVIEW, v), SEASONS: { ...m.SEASONS, seasons: m.SEASONS.seasons.map((s) => at(s, v)), leaderboard: m.SEASONS.leaderboard.map((r) => ({ ...r, seasons: Object.fromEntries(Object.entries(r.seasons).filter(([k]) => k !== '0')) })) } }
          : { REVIEW: review, SEASONS: { ...m.SEASONS, seasons: capped } }),
      };
    });
    vi.doMock('../src/data/analysisData', async (orig) => {
      const m = await orig<typeof import('../src/data/analysisData')>();
      return { ...m, ANALYSIS_SUMMARY: at(m.ANALYSIS_SUMMARY, v) };
    });
    vi.doMock('../src/data/tournamentIndex', async (orig) => {
      const m = await orig<typeof import('../src/data/tournamentIndex')>();
      return { ...m, TOURNAMENT_INDEX: { ...m.TOURNAMENT_INDEX, events: m.TOURNAMENT_INDEX.events.map((e) => ({ ...e, simVersion: v })) } };
    });
    // finals, forge runs and head-to-heads: every one at `v` with everything measured, else those of a newer simulator
    // (the finals and head-to-heads played on today's on 2026-12-04) are from `v` too, as the seasons above
    vi.doMock('../src/data/deckReportsData', async (orig) => {
      const m = await orig<typeof import('../src/data/deckReportsData')>();
      const to = <T extends { simVersion?: number }>(x: T): T => (all || (x.simVersion ?? 0) > v ? { ...x, simVersion: v } : x);
      const reports = Object.fromEntries(
        Object.entries(m.DECK_REPORTS).map(([f, r]) => [f, { ...r, ...(r.finals ? { finals: to(r.finals) } : {}), ...(r.forge ? { forge: to(r.forge) } : {}), ...(r.h2h ? { h2h: r.h2h.map(to) } : {}) }]),
      );
      return { ...m, DECK_REPORTS: reports, deckReports: (f: string | undefined) => (f && reports[f]) || {} };
    });
  };
  afterEach(() => {
    for (const f of ['index', 'analysisData', 'tournamentIndex', 'deckReportsData']) vi.doUnmock(`../src/data/${f}`);
    vi.resetModules();
  });
  const decks = PAGE_DECKS.map((f) => BUILTIN.find((d) => d.file === f)!);

  it('after a simulator change with nothing measured again: no figure of ours is left in the open', { timeout: 30_000 }, async () => {
    mock(OLD);
    const { ProfileView } = await import('../src/ui/pages/DeckProfile');
    const META = new Set(META_NAMES);
    let withMeta = 0;
    for (const d of decks) {
      const [open, history] = halves(render(ProfileView, d, dataFor(d, OLD)));
      expect(stamps(open), d.file).toEqual([]);
      for (const b of blocks(open)) if (!NOT_OURS.has(b.title)) expect(text(b.html), `${d.file}: ${b.title}`).not.toMatch(FIGURE);
      expect(open).not.toContain('tierb-sim');
      expect(text(open)).toMatch(/Power rating Not rated yet no rated game on the current simulator \(v\d+\); its older rating is under History/);
      const titles = blocks(history).map((b) => b.title);
      for (const t of ['Power rating', 'Event finishes', 'Telemetry insights', 'Evidence']) expect(titles, d.file).toContain(t);
      // the meta matchups block is there when the head-to-heads pair the deck with a meta deck: the rating runs pair by
      // rating, so after the re-rating of a bump (version 14 on 2026-12-10, five runs and no event yet) some lists have
      // met no meta deck; where it is shown it is under History, never in the open
      const metaPairs = h2hFor(d.deck.name, H2H).some((m) => META.has(m.opp));
      if (metaPairs) withMeta++;
      expect(titles.includes('Matchups against the meta decks'), d.file).toBe(metaPairs);
      expect(blocks(open).map((b) => b.title), d.file).not.toContain('Matchups against the meta decks');
      expect(text(history)).toMatch(/\d+\.\d% expected vs the library as it was \(90% range/);
    }
    expect(withMeta).toBeGreaterThan(0);
  });

  it('with everything measured on the current simulator there is nothing under History but what names no version', { timeout: 30_000 }, async () => {
    mock(CURRENT_SIM_VERSION, true);
    const { ProfileView } = await import('../src/ui/pages/DeckProfile');
    for (const d of decks) {
      const [open, history] = halves(render(ProfileView, d, dataFor(d, CURRENT_SIM_VERSION)));
      checkOpen(open, d.file);
      expect(blocks(history).map((b) => b.title).filter((t) => t !== 'Forge change line'), d.file).toEqual([]);
    }
    const [open] = halves(render(ProfileView, decks[0]!, dataFor(decks[0]!, CURRENT_SIM_VERSION)));
    const titles = blocks(open).map((b) => b.title);
    for (const t of ['Matchups against the meta decks', 'Finals: matchup by matchup', 'Season results', 'Forge history', 'Telemetry insights']) expect(titles).toContain(t);
    expect(text(open)).toMatch(/Finals vs the meta|Seasons vs the meta/);
    // the head-to-heads still lead the matchups
    expect(text(open)).toMatch(/from the current head-to-heads/);
  });
});

describe('the real seasons', () => {
  it('every season’s own version and bot are in its record (the stamps read them)', () => {
    for (const s of SEASONS.seasons) expect([typeof s.bot, typeof s.manifest?.simVersion, s.date.length > 0]).toEqual(['string', 'number', true]);
  });
});
