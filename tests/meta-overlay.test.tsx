// The meta overlay (src/lib/metaOverlay.ts, components/MetaOverlay.tsx; docs/META_OVERLAY.md): what is played and what
// won, by colour pill, beside our power ratings. Invented report figures on real Legends; the library and the ratings
// are the real ones. Checks the sums, that every outside column is named with its source and day, that the sim site's
// figures follow features.outsideMeta, that our side reads one list each, and that only the Ratings page loads it, lazily.
import fs from 'node:fs';
import path from 'node:path';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { BUILTIN } from '../src/lib/browserLibrary';
import { CARD_BY_ID } from '../src/engine/cards';
import { RATINGS } from '../src/data/index';
import { comboOf } from '../src/lib/colorSplit';
import { distinctLists } from '../src/lib/distinctLists';
import { isShowdownWinner } from '../src/lib/importedOrigin';
import { metaOverlay, OVERLAY_WORDS, showdownPrecisionWords } from '../src/lib/metaOverlay';
import type { OutsideMetaFile, OutsideTrio } from '../src/lib/outsideMeta';
import { defaultSiteConfig, FEATURE_INFO, siteConfigText } from '../src/lib/siteConfig';
import type { RatingsFile } from '../src/lib/playedRecord';
import { MetaOverlaySection } from '../src/ui/components/MetaOverlay';
import { choomRows } from '../src/ui/components/OutsidePicture';
import { setArtEnabled } from '../src/ui/art';
import { previewDraft } from '../src/ui/useSiteConfig';
import { filesUnder, ROOT, rel, staticGraph } from './importGraph';

function memoryStorage() {
  const m = new Map<string, string>();
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, String(v)), removeItem: (k: string) => void m.delete(k), clear: () => m.clear() };
}
beforeEach(() => {
  vi.stubGlobal('localStorage', memoryStorage());
  setArtEnabled(false);
});
afterEach(() => {
  previewDraft(null);
  vi.unstubAllGlobals();
});

const trio = (ids: readonly string[]): OutsideTrio => ({ names: ids.map((id) => CARD_BY_ID[id]!.name), ids: [...ids] });
// two real trios of different pills from the library, and one that matched no card
const decks = distinctLists(BUILTIN).kept;
const a = decks[0]!;
const b = decks.find((d) => comboOf(d.deck.legends) !== comboOf(a.deck.legends))!;
const PA = comboOf(a.deck.legends);
const PB = comboOf(b.deck.legends);
const NOBODY: OutsideTrio = { names: ['Made', 'Up', 'Trio'], ids: [null, null, null] };

const DATA: OutsideMetaFile = {
  kind: 'nct-outside-meta',
  schema: 1,
  updated: '2026-11-18',
  unmatched: ['Made', 'Up', 'Trio'],
  sources: [
    {
      id: 'sim:made-up-cup',
      kind: 'tournament',
      site: 'cyberpunk-tcg-sim.online',
      title: 'Made-up Cup',
      link: 'https://cyberpunk-tcg-sim.online/meta/made-up-cup',
      collected: '2026-11-17',
      published: '',
      shareOf: 'players in the event',
      date: '2026-11-07',
      totals: { players: 40 },
      field: [
        { trio: trio(a.deck.legends), share: 20, players: 8 },
        { trio: trio(a.deck.legends), share: 5, players: 2 },
        { trio: trio(b.deck.legends), share: 10, players: 4 },
        { trio: NOBODY, share: 15, players: 6 },
      ],
      topCut: [],
    },
  ],
};

const R = RATINGS as RatingsFile;

describe('metaOverlay: the figures', () => {
  const o = metaOverlay(BUILTIN, RATINGS.decks, R, DATA, choomRows(BUILTIN));
  const rowOf = (p: string) => [...o.rows, ...o.libraryOnly].find((r) => r.pill === p)!;

  it('sums a report’s trios by pill, and says what it does not list or we could not place', () => {
    expect(rowOf(PA).shares['sim:made-up-cup']).toBe(25);
    expect(rowOf(PB).shares['sim:made-up-cup']).toBe(10);
    const s = o.sources[0]!;
    expect(s.unlisted).toBe(50);
    expect(s.unplaced).toBe(15);
    expect(s.when).toBe('played 2026-11-07');
    const total = o.rows.reduce((t, r) => t + (r.shares['sim:made-up-cup'] ?? 0), 0);
    expect(total + s.unlisted + s.unplaced).toBeCloseTo(100, 6);
  });

  it('counts every Showdown winning file once, by its pill, with the days they were played', () => {
    const winners = BUILTIN.filter((d) => isShowdownWinner(d.prov.origin));
    expect(winners.length).toBeGreaterThan(0);
    expect(o.showdown.lists).toBe(winners.length);
    expect([...o.rows, ...o.libraryOnly].reduce((t, r) => t + r.showdown, 0)).toBe(winners.length);
    expect(o.showdown.from).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(o.showdown.to >= o.showdown.from).toBe(true);
    // what won is said as such, never as what was played, and how little a few dozen lists pin down
    expect(showdownPrecisionWords(38)).toContain('about ±13 points (90%)');
    expect(showdownPrecisionWords(0)).toBe('');
    expect(OVERLAY_WORDS.showdown).toContain('not what was played');
  });

  it('reads our side one list each: the lists, the rated, the median and the best with its range', () => {
    const all = [...o.rows, ...o.libraryOnly];
    expect(all.reduce((t, r) => t + r.ours.lists, 0)).toBe(decks.length);
    const byName = new Map(RATINGS.decks.map((r) => [r.name, r]));
    for (const r of all) {
      const rated = decks.filter((d) => comboOf(d.deck.legends) === r.pill && (byName.get(d.deck.name)?.games ?? 0) > 0);
      expect(r.ours.rated).toBe(rated.length);
      if (!r.ours.best) continue;
      const vs = rated.map((d) => byName.get(d.deck.name)!.wrField).sort((x, y) => x - y);
      const enough = rated.filter((d) => byName.get(d.deck.name)!.games >= 20);
      const pool = (enough.length ? enough : rated).map((d) => byName.get(d.deck.name)!.wrField);
      expect(r.ours.best.lead.v).toBe(Math.max(...pool));
      expect(r.ours.best.lead.lo).toBeLessThanOrEqual(r.ours.best.lead.v);
      expect(r.ours.best.lead.hi).toBeGreaterThanOrEqual(r.ours.best.lead.v);
      const m = vs.length % 2 ? vs[vs.length >> 1]! : (vs[vs.length / 2 - 1]! + vs[vs.length / 2]!) / 2;
      expect(r.ours.median).toBeCloseTo(m, 12);
    }
  });

  it('lists a pill no figure names apart, our side only', () => {
    for (const r of o.libraryOnly) {
      expect(r.showdown).toBe(0);
      expect(r.choom).toEqual([]);
      expect(Object.keys(r.shares)).toEqual([]);
    }
    for (const r of o.rows) expect(r.showdown > 0 || r.choom.length > 0 || Object.keys(r.shares).length > 0).toBe(true);
  });

  it('without the sim site’s figures it still lays the Showdown winners and choom.gg over ours', () => {
    const none = metaOverlay(BUILTIN, RATINGS.decks, R, null, choomRows(BUILTIN));
    expect(none.sources).toEqual([]);
    expect(none.rows.length).toBeGreaterThan(0);
    expect(none.rows.every((r) => Object.keys(r.shares).length === 0)).toBe(true);
  });

  it('a deck with no rating is never given a figure', () => {
    const none = metaOverlay(BUILTIN, [], R, null);
    expect([...none.rows, ...none.libraryOnly].every((r) => r.ours.rated === 0 && r.ours.best === null && r.ours.median === null)).toBe(true);
  });
});

describe('the section on Power ratings', () => {
  it('names every source with its link and day, and our ratings with their bot, version and day', () => {
    const html = renderToStaticMarkup(<MetaOverlaySection data={DATA} />);
    expect(html).toContain('Played, won and rated, by colour pill');
    expect(html).toContain('Made-up Cup<br/><span class="muted">% of players in the event</span>');
    expect(html).toContain('href="https://cyberpunk-tcg-sim.online/meta/made-up-cup"');
    expect(html).toContain('(played 2026-11-07) · collected 2026-11-17');
    expect(html).toContain('50.0% of its field is not listed trio by trio');
    expect(html).toContain('Showdown winning lists');
    expect(html).toContain('not what was played');
    expect(html).toContain('href="https://choom.gg/meta"');
    expect(html).toContain('rated by hand');
    expect(html).toMatch(/Ours: power ratings, Hard bot · simulator v\d+ · \d{4}-\d{2}-\d{2}/);
    expect(html).toContain('not people’s results');
    expect(html).toContain(`<span class="tag">${PA}</span>`);
    expect(html).toMatch(/aria-labelledby="[^"]+"/);
  });

  it('follows features.outsideMeta: off, the sim site’s columns are gone and the rest stays', () => {
    const o = JSON.parse(siteConfigText(defaultSiteConfig()));
    o.features.outsideMeta = false;
    previewDraft(JSON.stringify(o));
    const html = renderToStaticMarkup(<MetaOverlaySection data={DATA} />);
    expect(html).not.toContain('Made-up Cup');
    expect(html).toContain('Showdown winning lists');
  });
});

describe('the switch and the chunks', () => {
  it('is a feature, on by default, documented in SITE_CONFIG.md and META_OVERLAY.md', () => {
    expect(FEATURE_INFO.metaOverlay.default).toBe(true);
    expect(defaultSiteConfig().features.metaOverlay).toBe(true);
    expect(fs.readFileSync(path.join(ROOT, 'docs/SITE_CONFIG.md'), 'utf8')).toContain('`features.metaOverlay`');
    expect(fs.existsSync(path.join(ROOT, 'docs/META_OVERLAY.md'))).toBe(true);
  });

  it('only the Ratings page loads it, and lazily: nothing reaches it statically from the entry or any page', () => {
    const entry = [...staticGraph([path.join(ROOT, 'src/main.tsx')])].map(rel);
    expect(entry).not.toContain('src/lib/metaOverlay.ts');
    expect(entry).not.toContain('src/ui/components/MetaOverlay.tsx');
    const ratings = [...staticGraph([path.join(ROOT, 'src/ui/pages/Ratings.tsx')])].map(rel);
    expect(ratings).not.toContain('src/ui/components/MetaOverlay.tsx');
    const importers = filesUnder('src').filter((f) => /components\/MetaOverlay'/.test(fs.readFileSync(f, 'utf8')));
    expect(importers.map(rel)).toEqual(['src/ui/pages/Ratings.tsx']);
    expect(fs.readFileSync(path.join(ROOT, 'src/ui/pages/Ratings.tsx'), 'utf8')).toContain("lazy(() => import('../components/MetaOverlay'))");
  });

  it('nothing that computes reads it: engine, bots, sims and scripts never import the overlay', () => {
    const users = ['src', 'scripts', 'tools']
      .flatMap((d) => filesUnder(d))
      .filter((f) => /lib\/metaOverlay'/.test(fs.readFileSync(f, 'utf8')))
      .map(rel);
    expect(users).toEqual(['src/ui/components/MetaOverlay.tsx']);
  });
});
