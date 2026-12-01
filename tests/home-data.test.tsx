// WP-C1 (LIB-2, LIB-3, OPS-15, APP-21): the Home page's entry chunk carries only what its first paint needs. The large
// data files are reached only through dynamic imports from the entry, Home's hero keeps a placeholder for the numbers
// it loads at runtime, the tournament plan's day count is computed when shown, and allDecks() is cached.
import fs from 'node:fs';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { loadDeckReports, RecommendedHeroView } from '../src/ui/pages/Home';
import { allDecks, BUILTIN, CUSTOM_KEY, upsertCustom } from '../src/lib/browserLibrary';
import { daysUntil, EVENT, withLiveCountdown } from '../src/content/event';
import { RATINGS, REVIEW, SEASONS } from '../src/data/index';
import { DECK_REPORTS, deckReports } from '../src/data/deckReportsData';
import { ANALYSIS_SUMMARY, loadTelemetryReport, telemetrySummary } from '../src/data/analysisData';
import { TOURNAMENT_INDEX } from '../src/data/tournamentIndex';
import { isConstructedEvent } from '../src/lib/playFormat';
import { recordedEventCount } from '../src/lib/deckLab';
import { CURRENT_SIM_VERSION } from '../src/lib/playedRecord';
import { setArtEnabled } from '../src/ui/art';

const ROOT = path.resolve(__dirname, '..');

/** Modules reachable from `entry` through static imports only (dynamic `import()` and `import type` don't count). */
function staticGraph(entry: string): Set<string> {
  const seen = new Set<string>();
  const exts = ['', '.ts', '.tsx', '/index.ts'];
  const walk = (file: string) => {
    if (seen.has(file)) return;
    seen.add(file);
    if (!/\.tsx?$/.test(file)) return;
    const src = fs.readFileSync(file, 'utf8');
    // `import x from '…'`, `import '…'`, `export … from '…'`, but not `import type` / `export type`
    const re = /^\s*(?:import|export)\s+(?!type\b)(?:[^'";]*?\sfrom\s+)?['"]([^'"]+)['"]/gm;
    for (const m of src.matchAll(re)) {
      const spec = m[1];
      if (!spec.startsWith('.')) continue;
      const base = path.resolve(path.dirname(file), spec.replace(/\?.*$/, ''));
      const hit = exts.map((e) => base + e).find((p) => fs.existsSync(p) && fs.statSync(p).isFile());
      if (hit) walk(hit);
    }
  };
  walk(path.join(ROOT, entry));
  return seen;
}

function memoryStorage() {
  const m = new Map<string, string>();
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, String(v)), removeItem: (k: string) => void m.delete(k), clear: () => m.clear() };
}
beforeEach(() => {
  vi.stubGlobal('localStorage', memoryStorage());
});
afterEach(() => {
  vi.unstubAllGlobals();
});

describe('entry chunk', () => {
  const graph = [...staticGraph('src/main.tsx')].map((f) => path.relative(ROOT, f).replace(/\\/g, '/'));
  it('reaches Home and its small data statically', () => {
    expect(graph).toContain('src/ui/pages/Home.tsx');
    expect(graph).toContain('src/data/ratings.json');
    expect(graph).toContain('src/data/seasons.json');
  });
  it('does not reach the large data files statically', () => {
    for (const big of ['src/data/analysis.json', 'src/data/deckReports.json', 'src/data/tournaments.json']) expect(graph).not.toContain(big);
  });
  it('no page reaches the whole analysis (src/data/analysis.json, for the Node tools): each loads the summary and one deck part on demand', () => {
    // 2026-11-24: the analysis covers all 71 library lists (580 kB), so the pages load its slices (src/lib/telemetrySlices.ts)
    const pages = ['src/main.tsx', 'src/ui/pages/Play.tsx', 'src/ui/pages/DeckProfile.tsx', 'src/ui/pages/Insights.tsx', 'src/ui/pages/Guides.tsx', 'src/ui/pages/DeckLab.tsx'];
    for (const p of pages) {
      const g = [...staticGraph(p)].map((f) => path.relative(ROOT, f).replace(/\\/g, '/'));
      expect(g, p).not.toContain('src/data/analysis.json');
      expect(g.filter((f) => f.startsWith('src/data/analysis/decks/')), p).toEqual([]);
    }
    const play = [...staticGraph('src/ui/pages/Play.tsx')].map((f) => path.relative(ROOT, f).replace(/\\/g, '/'));
    expect(play).toContain('src/data/analysis/summary.json');
  });
  it('does not reach the synergy catalogue or its report views statically (they load with the deck profile and Card stats)', () => {
    for (const f of ['src/content/synergies/index.ts', 'src/analysis/synergies.ts', 'src/ui/components/SynergyStats.tsx', 'src/ui/synergyReport.ts']) expect(graph).not.toContain(f);
    const profile = [...staticGraph('src/ui/pages/DeckProfile.tsx')].map((f) => path.relative(ROOT, f).replace(/\\/g, '/'));
    expect(profile).toContain('src/content/synergies/index.ts');
  });
  it('does not reach the outside picture statically (it loads with the deck profile, Power ratings and Credits)', () => {
    for (const f of ['src/data/outsideMetaData.ts', 'src/data/outsideMeta.json', 'src/ui/components/OutsidePicture.tsx', 'src/lib/outsideMeta.ts']) expect(graph).not.toContain(f);
    const profile = [...staticGraph('src/ui/pages/DeckProfile.tsx')].map((f) => path.relative(ROOT, f).replace(/\\/g, '/'));
    expect(profile).toContain('src/data/outsideMetaData.ts');
  });
  it('reaches the card-mention component, but not its name index or preview (they load with the first mention shown)', () => {
    expect(graph).toContain('src/ui/components/CardMention.tsx');
    for (const f of ['src/ui/components/mentionRuntime.tsx', 'src/lib/cardMentions.ts', 'src/ui/components/CardModal.tsx']) expect(graph).not.toContain(f);
  });
  it('reads the site config statically, but not its editor (#/admin loads on demand)', () => {
    expect(graph).toContain('src/lib/siteConfig.ts');
    expect(graph).toContain('src/ui/useSiteConfig.ts');
    expect(graph).not.toContain('src/ui/pages/Admin.tsx');
  });
  it('does not reach the tutorial statically (its lessons and runner load with #/tutorial)', () => {
    for (const f of ['src/ui/pages/Tutorial.tsx', 'src/ui/pages/TutorialRules.tsx', 'src/lib/tutorial.ts', 'src/content/tutorial/lessons.ts']) expect(graph).not.toContain(f);
    expect([...staticGraph('src/ui/pages/Tutorial.tsx')].map((f) => path.relative(ROOT, f).replace(/\\/g, '/'))).toContain('src/lib/tutorial.ts');
  });
  it('reaches your tournaments’ small ledger reader, but not the rating maths, the entry builder or their runtime (they load on demand)', () => {
    for (const f of ['src/lib/runLedger.ts', 'src/ui/useYourStats.ts', 'src/lib/listTwin.ts']) expect(graph).toContain(f);
    for (const f of ['src/lib/anchoredRating.ts', 'src/lib/ratingModel.ts', 'src/lib/yourStats.ts', 'src/lib/runLedgerEntry.ts', 'src/lib/ratingGames.ts', 'src/lib/eventFormats.ts', 'src/ui/yourStatsRuntime.ts'])
      expect(graph).not.toContain(f);
    expect([...staticGraph('src/ui/yourStatsRuntime.ts')].map((f) => path.relative(ROOT, f).replace(/\\/g, '/'))).toContain('src/lib/anchoredRating.ts');
  });
  it('(control) the walker does see them from a page that imports them', () => {
    const profile = [...staticGraph('src/ui/pages/DeckProfile.tsx')].map((f) => path.relative(ROOT, f).replace(/\\/g, '/'));
    for (const big of ['src/data/analysis/summary.json', 'src/data/deckReports.json', 'src/data/tournaments.json']) expect(profile).toContain(big);
  });
});

describe('Home data at runtime', () => {
  const pick = BUILTIN.find((d) => DECK_REPORTS[d.file]?.finals) ?? BUILTIN[0];
  it('loads the deck reports on demand, once', async () => {
    const a = loadDeckReports();
    expect(loadDeckReports()).toBe(a);
    const m = await a;
    expect(m?.deckReports(pick.file)).toEqual(deckReports(pick.file));
  });
  it('the hero shows finals of the current simulator only, with their stamp, and keeps their place while they load when there can be any', () => {
    setArtEnabled(false);
    const rep = deckReports(pick.file);
    const some = SEASONS.seasons.some((s) => s.manifest?.simVersion === CURRENT_SIM_VERSION);
    const loading = renderToStaticMarkup(<RecommendedHeroView d={pick} lib={BUILTIN} rep={undefined} />);
    expect(loading).toContain(pick.deck.name);
    expect(loading.includes('dp-tile is-loading')).toBe(some);
    const at = (simVersion: number) => renderToStaticMarkup(<RecommendedHeroView d={pick} lib={BUILTIN} rep={{ ...rep, finals: { ...rep.finals!, simVersion, bot: 'hard', date: '2026-11-30' } }} />);
    const current = at(CURRENT_SIM_VERSION);
    expect(current).not.toContain('is-loading');
    expect(current).toContain('Finals vs meta');
    expect(current).toContain(`Hard bot · simulator v${CURRENT_SIM_VERSION} · 2026-11-30`);
    expect(at(CURRENT_SIM_VERSION - 1)).not.toContain('Finals vs meta');
  });
  it('the hero copies no sentence from the recommendation’s old telemetry (its seat line was measured on 1,200 games of another bot)', () => {
    const html = renderToStaticMarkup(<RecommendedHeroView d={pick} lib={BUILTIN} rep={{}} />);
    expect(html).not.toMatch(/1200 games|on the play and/);
  });
});

describe('typed data views', () => {
  it('read the bundled files', () => {
    expect(RATINGS.decks.length).toBeGreaterThan(0);
    expect(SEASONS.leaderboard.length).toBeGreaterThan(0);
    expect(REVIEW.decks.length).toBeGreaterThan(0);
    expect(ANALYSIS_SUMMARY.decks.length).toBeGreaterThan(0);
    expect(telemetrySummary(ANALYSIS_SUMMARY.decks[0].deck)).toBe(ANALYSIS_SUMMARY.decks[0]);
    expect(deckReports(undefined)).toEqual({});
  });
  it('loads a deck’s whole telemetry report on demand: the slice cut from src/data/analysis.json', async () => {
    const site = JSON.parse(fs.readFileSync('src/data/analysis.json', 'utf8')) as { decks: { deck: string; id?: string }[] };
    const first = ANALYSIS_SUMMARY.decks[0]!;
    expect(await loadTelemetryReport(first.deck)).toEqual(site.decks.find((d) => d.id === first.id));
    expect(await loadTelemetryReport('no such deck')).toBeUndefined();
    expect(ANALYSIS_SUMMARY.decks.map((d) => d.deck)).toEqual(site.decks.map((d) => d.deck));
  });
  it('Deck Lab counts recorded events without importing the index up front', async () => {
    expect(await recordedEventCount()).toBe(TOURNAMENT_INDEX.events.filter(isConstructedEvent).length);
  });
});

describe('tournament plan countdown', () => {
  const start = new Date('2026-12-11T09:00:00-06:00');
  it('counts days from now, not from when the plan was generated', () => {
    const md = '## Practice schedule (31 days to Chicago)\n1. Play.';
    expect(withLiveCountdown(md, new Date('2026-11-11T09:00:00-06:00'), start)).toBe('## Practice schedule (30 days to Chicago)\n1. Play.');
    expect(withLiveCountdown(md, new Date('2026-12-10T09:00:00-06:00'), start)).toContain('(1 day to Chicago)');
    expect(withLiveCountdown(md, new Date('2026-12-12T09:00:00-06:00'), start)).toContain('(the event is underway)');
    expect(withLiveCountdown('no heading', new Date(), start)).toBe('no heading');
  });
  it('uses the one event date', () => {
    expect(EVENT.start.getTime()).toBe(start.getTime());
    expect(daysUntil(start, new Date('2026-12-01T09:00:00-06:00'))).toBe(10);
  });
});

describe('deck library cache (APP-21)', () => {
  it('returns the same list while storage is unchanged, and a new one after a save', () => {
    const a = allDecks();
    expect(allDecks()).toBe(a);
    expect(upsertCustom({ name: 'Cached?', legends: [], main: [], sideboard: [] })).toBe(true);
    const b = allDecks();
    expect(b).not.toBe(a);
    expect(b.some((d) => d.file === 'custom:Cached?')).toBe(true);
    // a change made elsewhere (another tab, by hand) is picked up too
    localStorage.setItem(CUSTOM_KEY, '[]');
    expect(allDecks().some((d) => d.file === 'custom:Cached?')).toBe(false);
  });
});
