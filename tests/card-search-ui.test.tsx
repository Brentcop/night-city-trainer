// The deck editor's card search and the Cards page (CardBrowser.tsx, CardFilterBar.tsx, Cards.tsx): the filters are
// toggle buttons with their state for screen readers, the count of cards shown is always there, Clear is offered only
// when something is set; the results show card images through TcgCard (lazy, alt text, the text frame holding the box
// until the image loads, and in its place when art is off or the image fails), or text cards. Server-rendered: there
// is no DOM in these tests, so the filter logic itself is tested in tests/card-filter.test.ts.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { CARDS } from '../src/engine/cards';
import { refreshArt, setArtEnabled } from '../src/ui/art';
import { CardBrowser } from '../src/ui/components/CardBrowser';
import { CardFilterBar } from '../src/ui/components/CardFilterBar';
import { cardFace } from '../src/ui/components/TcgCard';
import { CardsPage } from '../src/ui/pages/Cards';
import { filterCards, NO_FILTER } from '../src/lib/cardFilter';
import type { DeckList } from '../src/engine/types';

function memoryStorage() {
  const m = new Map<string, string>();
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, String(v)), removeItem: (k: string) => void m.delete(k), clear: () => m.clear() };
}
beforeEach(() => {
  vi.stubGlobal('localStorage', memoryStorage());
  setArtEnabled(false);
});
afterEach(() => vi.unstubAllGlobals());

const empty: DeckList = { name: 'New', legends: [], main: [], sideboard: [] };
const browser = (deck = empty, initial?: Parameters<typeof CardBrowser>[0]['initial']) => renderToStaticMarkup(<CardBrowser deck={deck} setDeck={() => {}} initial={initial} />);
const cells = (html: string) => [...html.matchAll(/<li class="cb-cell[^"]*">/g)].length;

describe('card filter bar', () => {
  it('shows every group as toggle buttons, the count, and no Clear when nothing is set', () => {
    const html = renderToStaticMarkup(<CardFilterBar filter={NO_FILTER} onChange={() => {}} shown={150} total={150} />);
    for (const g of ['Colour', 'Type', 'Cost in Eddies', 'Keyword']) expect(html).toContain(`role="group" aria-label="${g}"`);
    expect(html).toContain('aria-label="Cost 7 or more"');
    expect(html).toMatch(/<button type="button" class="" aria-pressed="false"><span class="dot Red" aria-hidden="true"><\/span> Red<\/button>/);
    expect(html).toContain('role="status" aria-live="polite"><b>150 of 150 cards</b>');
    expect(html).toMatch(/<button type="button" class="ghost" disabled="">✕ Clear filters<\/button>/);
    expect(html).toContain('type="search" aria-label="Search cards"');
  });

  it('marks the chosen filters pressed and offers Clear with how many are set', () => {
    const filter = { ...NO_FILTER, text: 'draw', colors: ['Blue' as const], keywords: ['quick' as const] };
    const html = renderToStaticMarkup(<CardFilterBar filter={filter} onChange={() => {}} shown={4} total={150} />);
    expect(html).toMatch(/class="on" aria-pressed="true"><span class="dot Blue"/);
    expect(html).toMatch(/class="on" aria-pressed="true">Quick<\/button>/);
    expect(html).toContain('<b>4 of 150 cards</b>');
    expect(html).toContain('✕ Clear filters (3)</button>');
    expect(html).not.toMatch(/class="ghost" disabled="">✕ Clear/);
  });
});

describe('deck editor card search', () => {
  it('art off: every card as a text frame in a fixed box, nothing fetched, an Add button and a dialog button each', () => {
    const fetch = vi.fn();
    vi.stubGlobal('fetch', fetch);
    setArtEnabled(false);
    refreshArt(true);
    const html = browser();
    expect(cells(html)).toBe(CARDS.length);
    expect(html).toContain(`<b>${CARDS.length} of ${CARDS.length} cards</b>`);
    expect(html).not.toContain('<img');
    expect(html).toContain('tcg-frame');
    const c = CARDS[0]!;
    expect(html).toContain(`aria-label="Add ${c.displayName}"`);
    expect(html).toMatch(/role="button" tabindex="0" aria-label="[^"]*: open card details"/);
    expect(fetch).not.toHaveBeenCalled();
  });

  it('art on: lazy images with the card name as alt text, the frame shown until they load', async () => {
    const items = CARDS.filter((c) => c.eid).map((c) => ({ external_id: c.eid, image_url: `https://art.test/${c.id}.png` }));
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string) => ({ ok: true, json: async () => (url.includes('offset=0&') ? { total: items.length, items } : { total: items.length, items: [] }) })),
    );
    setArtEnabled(true);
    await refreshArt(true);
    const html = browser();
    const withArt = CARDS.find((c) => c.eid)!;
    expect(html).toMatch(new RegExp(`<img src="https://art.test/${withArt.id}.png" alt="${withArt.displayName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}" loading="lazy"`));
    expect(html).toContain('tcg-frame');
  });

  it('a failed or missing image leaves the text frame; a loaded one replaces it', () => {
    expect(cardFace({ artOn: true, url: 'u', broken: true, loaded: false })).toEqual({ image: false, frame: true });
    expect(cardFace({ artOn: true, url: undefined, broken: false, loaded: false })).toEqual({ image: false, frame: true });
    expect(cardFace({ artOn: false, url: 'u', broken: false, loaded: true })).toEqual({ image: false, frame: true });
    expect(cardFace({ artOn: true, url: 'u', broken: false, loaded: false })).toEqual({ image: true, frame: true });
    expect(cardFace({ artOn: true, url: 'u', broken: false, loaded: true })).toEqual({ image: true, frame: false });
  });

  it('filters the results and says how many', () => {
    const want = filterCards(CARDS, { ...NO_FILTER, colors: ['Green'], types: ['Unit'] });
    const html = browser(empty, { colors: ['Green'], types: ['Unit'] });
    expect(cells(html)).toBe(want.length);
    expect(html).toContain(`<b>${want.length} of ${CARDS.length} cards</b>`);
    expect(html).toContain('✕ Clear filters (2)');
  });

  it('nothing matching says so and offers Clear', () => {
    const html = browser(empty, { text: 'zzqx no such card' });
    expect(cells(html)).toBe(0);
    expect(html).toContain('No cards match these filters');
    expect(html).toContain(`<b>0 of ${CARDS.length} cards</b>`);
  });

  it('cards in the deck carry their count; a full set disables Add', () => {
    const unit = CARDS.find((c) => c.type === 'Unit')!;
    const html = browser({ ...empty, main: [unit.id, unit.id, unit.id] }, { text: unit.displayName });
    expect(html).toContain('<li class="cb-cell in-deck">');
    expect(html).toContain(`aria-label="${unit.displayName}, 3 in the deck: open card details"`);
    expect(html).toContain('<span class="tcg-count">×3</span>');
    expect(html).toMatch(new RegExp(`aria-label="Add ${unit.displayName}" disabled=""`));
  });

  it('the text view is kept in this browser and shows text cards', () => {
    localStorage.setItem('nct.cardSearchView', 'text');
    const html = browser();
    expect(cells(html)).toBe(0);
    expect(html).toContain('class="card ');
    expect(html).toMatch(/aria-pressed="true">☰ Text<\/button>/);
  });
});

describe('Cards page', () => {
  it('uses the shared bar and count', () => {
    const html = renderToStaticMarkup(<CardsPage />);
    expect(html).toContain(`<b>${CARDS.length} of ${CARDS.length} cards</b>`);
    expect(html).toContain('role="group" aria-label="Keyword"');
    expect(html).toContain('aria-label="Sort cards"');
  });
});
