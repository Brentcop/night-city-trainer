// The Power ratings page's group filters (src/ui/pages/Ratings.tsx RATING_GROUPS): every rated library deck can be
// reached through one of them. Before event 16 the sim-ladder decks had none, and the lists imported from players
// (the library's kind `shared`) were not rated at all.
import fs from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { BUILTIN } from '../src/lib/browserLibrary';
import { RATINGS } from '../src/data/index';
import { TITLES_LUCK } from '../src/lib/deckLead';
import { OVERLAP_WORDS, rankRangeText, seatEdgeWords } from '../src/lib/rankWords';
import { setArtEnabled } from '../src/ui/art';
import { originKind } from '../src/ui/components/DeckIdentity';
import { RATING_GROUPS, RatingsPage } from '../src/ui/pages/Ratings';
import { isFirstImport } from './steadyLibrary';

function memoryStorage() {
  const m = new Map<string, string>();
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, String(v)), removeItem: (k: string) => void m.delete(k), clear: () => m.clear() };
}
beforeEach(() => {
  vi.stubGlobal('localStorage', memoryStorage());
  setArtEnabled(false);
});
afterEach(() => {
  vi.unstubAllGlobals();
});

describe('the Power ratings page', () => {
  const byName = new Map(BUILTIN.map((d) => [d.deck.name, d]));
  const kindOfRow = (name: string) => originKind(byName.get(name)?.prov, byName.get(name)?.kind);

  it('has a group filter for every origin a rated library deck has', () => {
    const keys = new Set(RATING_GROUPS.map(([k]) => k));
    expect(keys.has('')).toBe(true);
    const rated = RATINGS.decks.filter((r) => byName.has(r.name));
    expect(rated.length).toBeGreaterThanOrEqual(60);
    const missing = [...new Set(rated.map((r) => kindOfRow(r.name)))].filter((k) => !keys.has(k));
    expect(missing).toEqual([]);
  });

  it('offers only the groups that have a rated deck, so no filter opens an empty table', () => {
    const html = renderToStaticMarkup(<RatingsPage />);
    const shown = [...html.matchAll(/<button class="[^"]*" aria-pressed="(?:true|false)">([^<]+)<\/button>/g)].map((m) => m[1]);
    const withDecks = RATING_GROUPS.filter(([k]) => !k || RATINGS.decks.some((r) => byName.has(r.name) && kindOfRow(r.name) === k)).map(([, label]) => label);
    expect(shown).toEqual(withDecks);
    expect(shown[0]).toBe('All decks');
  });

  it('shows each deck’s 90% rank range and says what it, overlapping ranges, the seats and titles mean (STAT-2)', () => {
    const html = renderToStaticMarkup(<RatingsPage />);
    const text = html.replace(/<!-- -->/g, '');
    expect(text).toContain('>Rank (90% range)</th>');
    RATINGS.decks.forEach((r, i) => expect(text, r.name).toMatch(new RegExp(`<td>#${i + 1}<div class="muted"[^>]*>${rankRangeText(r)}</div></td>`)));
    expect(text).toContain('The range beside a rank says which places the deck could really hold, given luck in the games so far.');
    expect(text).toContain(OVERLAP_WORDS);
    expect(text).toContain(seatEdgeWords(RATINGS.firstPlayerEdge));
    expect(text).not.toMatch(/meaningfully different|going first is worth/);
    expect(text).toContain(`<th title="${TITLES_LUCK}">Titles</th><th title="${TITLES_LUCK}">Top 8</th>`);
  });

  it('the sentence that overlapping ranges are not meaningfully different is gone everywhere', () => {
    for (const f of ['src/ui/pages/Ratings.tsx', 'src/content/glossary.ts', 'src/content/tournamentPlan.ts', 'scripts/plan.ts', 'docs/TOURNAMENT_PLAN.md', 'CLAUDE.md', 'docs/systems/ratings.md', 'docs/systems/deck-figures.md'])
      expect(fs.readFileSync(f, 'utf8'), f).not.toMatch(/not meaningfully different/);
  });

  it('rates the lists players shared, and offers them as a group', () => {
    const shared = BUILTIN.filter((d) => d.kind === 'shared');
    expect(shared.length).toBeGreaterThanOrEqual(18);
    // a list has a row once the rating series has played it on the current simulator: the first 18 joined the recorded
    // events with event 16, and every full re-rate rates them all, but a partial re-rate after a bump (the nightly run of
    // 2026-12-14 on version 15) leaves some out, so the page is checked on the rows the ratings hold
    const first = shared.filter(isFirstImport);
    expect(first).toHaveLength(18);
    const rated = new Set(RATINGS.decks.map((r) => r.name));
    const ratedShared = shared.filter((d) => rated.has(d.deck.name));
    const html = renderToStaticMarkup(<RatingsPage />);
    expect(/<button[^>]*>Player lists<\/button>/.test(html)).toBe(ratedShared.length > 0);
    expect(/<button[^>]*>Sim ladder<\/button>/.test(html)).toBe(RATINGS.decks.some((r) => kindOfRow(r.name) === 'sim-ladder'));
    expect(html.includes('origin-badge origin-shared')).toBe(ratedShared.length > 0);
    // a player's name is text in the badge, never a card mention
    const withPlayer = ratedShared.find((d) => d.prov.author && !d.prov.author.startsWith('anonymous'));
    if (withPlayer) expect(html).toContain(withPlayer.deck.name.replace(/&/g, '&amp;'));
  });
});
