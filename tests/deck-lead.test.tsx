// STAT-1 (docs/ROADMAP3.md): a deck's lead number is the power rating's expected win rate against the library, defined
// once (src/lib/deckLead.ts, `leadOf` in TierBadges.tsx). The number a tile shows is the number the gallery sorts by.
// Server-rendered: no DOM.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { BUILTIN, loadCustom, upsertCustom } from '../src/lib/browserLibrary';
import { RATINGS } from '../src/data/index';
import { deckLead, leadExpected, leadMark, leadPct, leadPlusMinus, leadRange, leadShort, leadTitle, NOT_RATED, swissWords } from '../src/lib/deckLead';
import { applyView, DEFAULT_VIEW } from '../src/lib/galleryView';
import { CURRENT_SIM_VERSION, isHistorical, SMALL_SAMPLE } from '../src/lib/playedRecord';
import { DeckTile } from '../src/ui/components/DeckIdentity';
import { deckFacts, DeckGallery } from '../src/ui/components/DeckGallery';
import { deckOptionTail } from '../src/ui/components/DeckPicker';
import { leadOf, recordedRow } from '../src/ui/components/TierBadges';

function memoryStorage() {
  const m = new Map<string, string>();
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, String(v)), removeItem: (k: string) => void m.delete(k), clear: () => m.clear() };
}
beforeEach(() => vi.stubGlobal('localStorage', memoryStorage()));
afterEach(() => vi.unstubAllGlobals());

const row = (o: Partial<{ wrField: number; wrFieldLo: number; wrFieldHi: number; games: number }> = {}) => ({ wrField: 0.69753, wrFieldLo: 0.68205, wrFieldHi: 0.7126, games: 2285, ...o });
const file = (simVersion?: number) => ({ decks: [], ...(simVersion === undefined ? {} : { manifest: { simVersion } }) });
/** The bold number of a tile, or null when the tile leads with none. */
const shown = (html: string) => html.match(/class="deck-tile-lead"[^>]*><b class="num[^"]*">([\d.]+%)<\/b>/)?.[1] ?? null;

describe('the lead number', () => {
  it('is the expected win rate with its range; the short form covers the range as shown', () => {
    const l = deckLead(row(), file(CURRENT_SIM_VERSION))!;
    expect([leadPct(l.v), leadPlusMinus(l), leadRange(l)]).toEqual(['69.8%', '±1.6', '68.2–71.3']);
    expect(leadShort(l)).toBe('69.8% ±1.6');
    expect(leadExpected(l)).toBe('expected vs the library (90% range 68.2–71.3)');
    expect(leadTitle(l, 71)).toBe('Power rating: expected win rate against the library, 71 decks: 69.8% (90% range 68.2–71.3) from 2,285 rated games');
    expect(swissWords({ wr: 70 / 114, n: 114 })).toBe('Swiss 61% in 114 games');
    expect(swissWords({ wr: 1, n: 1 })).toBe('Swiss 100% in 1 game (small sample)');
  });
  it('is null for a deck with no game on its current list', () => {
    expect(deckLead(undefined, file(CURRENT_SIM_VERSION))).toBeNull();
    expect(deckLead(row({ games: 0 }), file(CURRENT_SIM_VERSION))).toBeNull();
    expect(deckLead(row({ wrField: NaN }), file(CURRENT_SIM_VERSION))).toBeNull();
  });
  it('is marked as a small sample, and when the ratings are from an older simulator', () => {
    expect(leadMark(deckLead(row({ games: SMALL_SAMPLE }), file(CURRENT_SIM_VERSION))!)).toBe('');
    expect(leadShort(deckLead(row({ games: SMALL_SAMPLE - 1 }), file(CURRENT_SIM_VERSION))!)).toBe('69.8% ±1.6 (small sample)');
    expect(leadShort(deckLead(row(), file(CURRENT_SIM_VERSION - 1))!)).toBe('69.8% ±1.6 (older simulator)');
    // ratings with no version are older ones (as everywhere: ratingsHistorical)
    expect(leadMark(deckLead(row({ games: 3 }), file())!)).toBe(' (small sample, older simulator)');
  });
});

describe('the tile number is the sort key', () => {
  it('for every library deck: the tile shows the number the gallery sorts by, from the deck’s ratings row (a tournament build’s is its parent’s)', () => {
    const facts = new Map(deckFacts(BUILTIN, new Set()).map((f) => [f.file, f]));
    for (const d of BUILTIN) {
      const power = facts.get(d.file)!.power;
      const html = renderToStaticMarkup(<DeckTile d={d} />);
      const r = recordedRow(d);
      if (r && r.games > 0) {
        expect(power, d.file).toBe(r.wrField);
        expect(shown(html), d.file).toBe(leadPct(r.wrField));
        // the number and its range only; what it is, and an older simulator, are in its title (the caveat is said once
        // above the grid: docs/systems/ui-copy.md)
        expect(html).toContain(`</b> ${leadPlusMinus(leadOf(d)!)}`);
        expect(html).not.toContain('expected vs the library');
        expect(/rated games \((small sample, )?older simulator\)/.test(html)).toBe(isHistorical(RATINGS.manifest?.simVersion));
      } else {
        expect(power, d.file).toBeNull();
        expect(shown(html), d.file).toBeNull();
        expect(html).toContain(NOT_RATED);
      }
    }
  });
  it('the gallery’s tiles, in its default order, never go up, and the unrated ones come last', () => {
    const list = applyView(deckFacts(BUILTIN, new Set()), DEFAULT_VIEW);
    const html = renderToStaticMarkup(<DeckGallery onNew={() => undefined} />);
    const tiles = html.split('class="deck-tile ').slice(1).map(shown);
    expect(tiles).toHaveLength(list.length);
    expect(tiles).toEqual(list.map((f) => (f.power === null ? null : leadPct(f.power))));
    const values = tiles.map((t) => (t === null ? -1 : parseFloat(t)));
    for (let i = 1; i < values.length; i++) expect(values[i]!, list[i]!.name).toBeLessThanOrEqual(values[i - 1]!);
    for (let i = 1; i < list.length; i++) expect(list[i]!.power ?? -1).toBeLessThanOrEqual(list[i - 1]!.power ?? -1);
  });
  it('a list saved here that no library deck has is not rated, and sorts after every rated deck', () => {
    const base = BUILTIN.find((d) => leadOf(d))!.deck;
    const other = BUILTIN.flatMap((d) => d.deck.main).find((id) => !base.main.includes(id))!;
    upsertCustom({ ...base, name: 'AAA my own list', main: [other, ...base.main.slice(1)], sideboard: [] });
    const mine = loadCustom().find((d) => d.deck.name === 'AAA my own list')!;
    expect(leadOf(mine)).toBeNull();
    expect(renderToStaticMarkup(<DeckTile d={mine} />)).toContain('deck-tile-lead muted">Not rated yet<');
    expect(deckOptionTail(mine)).toContain(' · not rated yet');
    const order = applyView(deckFacts([mine, ...BUILTIN], new Set()), DEFAULT_VIEW);
    expect(order.findIndex((f) => f.file === mine.file)).toBe(order.filter((f) => f.power !== null).length);
  });
});

describe('ratings from an older simulator', () => {
  afterEach(() => {
    vi.doUnmock('../src/data/index');
    vi.resetModules();
  });
  it('are marked in the tile’s title, the pickers’ option titles and badge, and under History on the deck page', async () => {
    vi.resetModules();
    vi.doMock('../src/data/index', async (orig) => {
      const m = await orig<typeof import('../src/data/index')>();
      return { ...m, RATINGS: { ...m.RATINGS, manifest: { ...m.RATINGS.manifest, simVersion: CURRENT_SIM_VERSION - 1 } } };
    });
    const Tile = (await import('../src/ui/components/DeckIdentity')).DeckTile;
    const { deckOptionTitle: title, DeckPicker: Picker } = await import('../src/ui/components/DeckPicker');
    const { DeckProfilePage } = await import('../src/ui/pages/DeckProfile');
    const d = BUILTIN.find((x) => leadOf(x) && !leadOf(x)!.small)!;
    expect(renderToStaticMarkup(<Tile d={d} />)).toContain('rated games (older simulator)');
    expect(title(d)).toContain('(older simulator)');
    expect(renderToStaticMarkup(<Picker value={d.file} onChange={() => undefined} />)).toContain(`older sim · v${CURRENT_SIM_VERSION - 1}`);
    expect(renderToStaticMarkup(<Picker value={d.file} onChange={() => undefined} caveat={false} />)).not.toContain('ratings-caveat');
    // the deck page keeps it under History, with its version (STAT-4: tests/deck-old-data.test.tsx)
    const page = renderToStaticMarkup(<DeckProfilePage file={d.file} />);
    const [open, history] = page.split('<details class="panel dp-history">');
    expect(open).toContain('Not rated yet');
    expect(open).not.toContain(leadExpected(leadOf(d)!));
    expect(history).toContain(`${leadPct(leadOf(d)!.v)}</b> expected vs the library as it was`);
    expect(history).toContain(`simulator v${CURRENT_SIM_VERSION - 1}`);
  });
});
