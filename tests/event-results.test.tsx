// The Chicago EOR's results (src/data/events/eorChicago2026.json, src/lib/eventResults.ts, #/results and Home's hero,
// docs/systems/event-results.md): the data agree with the library's lists (each file's Via line, its Legends' colours),
// carry no names, and the page and the hero show them. The results page stays out of the entry chunk.
import fs from 'node:fs';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { EOR_CHICAGO, EOR_CHICAGO_TITLE, eventDays, groupRows, parseRecord, pillOf, repeatsOf, trioOf } from '../src/lib/eventResults';
import { BUILTIN } from '../src/lib/browserLibrary';
import { eorChicagoPlace } from '../src/lib/importedOrigin';
import { deckColors } from '../src/engine/deck';
import { powerNoteWords, ResultsPage } from '../src/ui/pages/Results';
import { EorHero } from '../src/ui/components/eventResults/EorHero';
import { setArtEnabled } from '../src/ui/art';
import { RATINGS, type RatingsRow } from '../src/data/index';
import { CURRENT_SIM_VERSION, ratingsHistorical } from '../src/lib/playedRecord';
import { leadPct } from '../src/lib/deckLead';
import { importGraph, rel, ROOT } from './importGraph';
import { ratedRow, ratingsWith } from './ratingsFixture';

const rows = EOR_CHICAGO.rows;
const lib = new Map(BUILTIN.map((d) => [d.file, d] as const));
const sorted = (s: string) => [...s].sort().join('');

function memoryStorage() {
  const m = new Map<string, string>();
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, String(v)), removeItem: (k: string) => void m.delete(k), clear: () => m.clear() };
}
beforeEach(() => {
  vi.stubGlobal('localStorage', memoryStorage());
  setArtEnabled(false);
});
afterEach(() => vi.unstubAllGlobals());

describe('the data', () => {
  it('names the event and its source, and holds places 1 to 64 once each', () => {
    expect(EOR_CHICAGO.kind).toBe('event-results');
    expect(EOR_CHICAGO.event).toMatchObject({ name: 'Edgerunner Open Regional', city: 'Chicago', start: '2026-12-11', end: '2026-12-13' });
    expect(EOR_CHICAGO.event.source).toContain('melee.gg');
    expect(rows.map((r) => r.place).sort((a, b) => a - b)).toEqual(Array.from({ length: 64 }, (_, i) => i + 1));
  });
  it('every record parses, and the match points are whole numbers', () => {
    for (const r of rows) {
      expect(parseRecord(r.matches), `#${r.place} matches`).not.toBeNull();
      expect(parseRecord(r.games), `#${r.place} games`).not.toBeNull();
      expect(Number.isInteger(r.points)).toBe(true);
    }
    expect(parseRecord('13-1-1')).toEqual({ w: 13, l: 1, d: 1 });
    expect(parseRecord('13-1')).toBeNull();
  });
  it('only place 23 has no list; every other names a library deck whose Via line gives its best place here', () => {
    expect(rows.filter((r) => r.deck === null).map((r) => r.place)).toEqual([23]);
    const best = new Map<string, number>();
    for (const r of rows) if (r.deck) best.set(r.deck, Math.min(best.get(r.deck) ?? Infinity, r.place));
    for (const [file, place] of best) {
      const d = lib.get(file);
      expect(d, file).toBeDefined();
      expect(eorChicagoPlace(d!.prov), file).toBe(place);
    }
  });
  it('each place’s colours are its deck’s Legends’ (melee orders the letters its own way)', () => {
    for (const r of rows) {
      const d = r.deck ? lib.get(r.deck) : undefined;
      if (!d) continue;
      expect(sorted(r.colours), `#${r.place}`).toBe(sorted(deckColors(d.deck)));
      expect(pillOf(r.colours)).toBe(deckColors(d.deck));
    }
  });
  it('keeps no names: only the fields it declares', () => {
    const raw = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/data/events/eorChicago2026.json'), 'utf8')) as { rows: Record<string, unknown>[] };
    for (const r of raw.rows) expect(Object.keys(r).sort()).toEqual(['colours', 'deck', 'games', 'matches', 'place', 'points']);
  });
});

describe('helpers', () => {
  it('pill order, repeats, trios, groups and days', () => {
    expect(pillOf('GGR')).toBe('RGG');
    expect(pillOf('BYY')).toBe('BYY');
    const rep = repeatsOf(rows);
    expect(rep.get(27)).toBe(4);
    expect(rep.get(26)).toBe(21);
    expect([46, 49, 50].map((p) => rep.get(p))).toEqual([6, 6, 6]);
    expect(rep.has(4)).toBe(false);
    expect(trioOf('Chicago EOR #1: Alt / Jackie / Hanako (BBG)')).toBe('Alt / Jackie / Hanako');
    const g = groupRows(rows, (r) => ({ key: pillOf(r.colours), label: pillOf(r.colours) }));
    expect(g.reduce((a, x) => a + x.count, 0)).toBe(64);
    expect(g.find((x) => x.key === 'BBG')!.best).toBe(1);
    expect(eventDays('2026-12-11', '2026-12-13')).toBe('Dec 11–13');
    expect(eventDays('2026-11-30', '2026-12-02')).toBe('Nov 30 – Dec 2');
    expect(EOR_CHICAGO_TITLE).toBe('Chicago EOR · Dec 11–13');
  });
});

describe('the page and Home’s hero', () => {
  const champ = rows.find((r) => r.place === 1)!.deck!;
  it('the results page: title, champion with its two actions, the top 8, colours and all 64 rows', () => {
    const html = renderToStaticMarkup(<ResultsPage />);
    expect(html).toContain('Chicago EOR · Dec 11–13');
    expect(html).toContain(`href="#/deck?d=${encodeURIComponent(champ)}"`);
    expect(html).toContain(`href="#/play?d=${encodeURIComponent(champ)}"`);
    expect(html).toContain('Top 64 by colour');
    expect(html).toContain('same list as #4');
    expect(html).toContain('List not shared');
    expect(html.match(/<li><(a|div) class="res-row"/g)?.length).toBe(64);
    expect(html).not.toMatch(/Day [12]/);
  });
  it('Home’s hero: the champion, places 2 to 8 and the link to all 64 (when the page is on)', () => {
    const html = renderToStaticMarkup(<EorHero lib={BUILTIN} allLink />);
    expect(html).toContain('Champion');
    expect(html).toContain(`href="#/play?d=${encodeURIComponent(champ)}"`);
    expect(html.match(/class="res-row"/g)?.length).toBe(7);
    expect(html).toContain('See all 64');
    expect(renderToStaticMarkup(<EorHero lib={BUILTIN} allLink={false} />)).not.toContain('See all 64');
  });
  it('the entry chunk reaches the hero and the data, never the results page', () => {
    const graph = [...importGraph([path.join(ROOT, 'src/main.tsx')])].map(rel);
    expect(graph).toContain('src/ui/components/eventResults/EorHero.tsx');
    expect(graph).not.toContain('src/ui/pages/Results.tsx');
  });
});

describe('Power on every surface (fixture ratings: the bundled file moves with every rating run)', () => {
  const placeFile = (place: number) => rows.find((r) => r.place === place)!.deck!;
  const LISTS = [...new Set(rows.flatMap((r) => (r.deck ? [r.deck] : [])))];
  /** A row for each of these files, its figures made from the place so each one reads apart. */
  const rowsFor = (files: readonly string[]): RatingsRow[] =>
    files.map((f, k) => {
      const wr = 0.4 + 0.004 * k;
      return ratedRow(lib.get(f)!.deck.name, f, { wr, lo: wr - 0.03, hi: wr + 0.03, games: 500 + k });
    });
  // the champion, places 2 to 8 but 5th, and 21st (whose list 26th played): the rest of the lists have none
  const SOME = [1, 2, 3, 4, 6, 7, 8, 21].map(placeFile);
  const power = (fix: RatingsRow[], f: string) => `Power ${leadPct(fix.find((r) => r.file === f)!.wrField)}`;
  const page = async (ratings: ReturnType<typeof ratingsWith>) => {
    vi.resetModules();
    vi.doMock('../src/data/index', async (orig) => ({ ...(await orig<typeof import('../src/data/index')>()), RATINGS: ratings }));
    const { ResultsPage: Page } = await import('../src/ui/pages/Results');
    const { EorHero: Hero } = await import('../src/ui/components/eventResults/EorHero');
    const strip = (h: string) => h.replace(/<!-- -->/g, '');
    return { html: strip(renderToStaticMarkup(<Page />)), hero: strip(renderToStaticMarkup(<Hero lib={BUILTIN} allLink />)) };
  };
  afterEach(() => {
    vi.doUnmock('../src/data/index');
    vi.resetModules();
  });
  const between = (html: string, from: string, to: string) => html.slice(html.indexOf(from), html.indexOf(to, html.indexOf(from)));
  const note = (html: string) => /aria-label="(Power: [^"]*)"/.exec(html)?.[1]?.replace(/&#x27;/g, "'") ?? null;

  it('the hero, the top 8 cards and the standings show each rated list’s Power; a repeat shows its list’s', async () => {
    const fix = rowsFor(SOME);
    const { html, hero } = await page(ratingsWith(RATINGS, fix, CURRENT_SIM_VERSION));
    // Home's hero: the champion and every rated place of 2 to 8, and nothing for 5th
    for (const f of SOME.slice(0, 7)) expect(hero, f).toContain(power(fix, f));
    expect(hero.match(/class="res-power"/g)?.length).toBe(7);
    // the page: the champion block, the top 8 cards (each its own), and the standings
    expect(between(html, 'aria-label="Champion"', '</section>')).toContain(power(fix, SOME[0]!));
    const top8 = between(html, 'class="res-top8"', '</ol>');
    for (const f of SOME.slice(1, 7)) expect(top8, f).toContain(power(fix, f));
    expect(top8.match(/class="res-power"/g)?.length).toBe(6);
    const standings = between(html, 'class="res-rows"', '</ol>');
    const rowOf = (place: number) => standings.split('<li>').find((x) => new RegExp(`^<(a|div) class="res-row"[^>]*><span class="res-place num">${place}</span>`).test(x))!;
    for (const [i, f] of SOME.entries()) expect(rowOf([1, 2, 3, 4, 6, 7, 8, 21][i]!), f).toContain(power(fix, f));
    // 26th played 21st's list: the same Power, beside "same list as #21"
    expect(rowOf(26)).toContain('same list as #21');
    expect(rowOf(26)).toContain(power(fix, placeFile(21)));
    expect(rowOf(5)).not.toContain('res-power');
    expect(rowOf(23)).not.toContain('res-power');
    // the note counts the lists without a rating, and the ratings are the current simulator's: no "older one"
    expect(note(html)).toBe(
      `Power: the simulator's expected win rate against our deck library, from bot games (simulator v${CURRENT_SIM_VERSION}). It is not a forecast of people's results. ${LISTS.length - SOME.length} of the ${LISTS.length} lists have no rating yet.`,
    );
  });

  it('every list rated: the note names no missing one; ratings of an older simulator say so once, in the note', async () => {
    const fix = rowsFor(LISTS);
    const now = await page(ratingsWith(RATINGS, fix, CURRENT_SIM_VERSION));
    expect(note(now.html)).toBe(`Power: the simulator's expected win rate against our deck library, from bot games (simulator v${CURRENT_SIM_VERSION}). It is not a forecast of people's results.`);
    expect(now.html.match(/class="res-power"/g)?.length).toBe(1 + 7 + 63);
    const old = await page(ratingsWith(RATINGS, fix, CURRENT_SIM_VERSION - 1));
    expect(note(old.html)).toBe(`Power: the simulator's expected win rate against our deck library, from bot games (simulator v${CURRENT_SIM_VERSION - 1}, an older one). It is not a forecast of people's results.`);
    expect(old.html.match(/an older one/g)?.length).toBe(2); // the note's title and its accessible name, nothing else
  });

  it('no list rated: no Power anywhere and no note', async () => {
    const { html, hero } = await page(ratingsWith(RATINGS, [], CURRENT_SIM_VERSION));
    expect(html).not.toContain('res-power');
    expect(hero).not.toContain('res-power');
    expect(note(html)).toBeNull();
  });

  it('on the bundled ratings, whatever they hold: the note counts the lists they leave without a rating', () => {
    const named = new Set(RATINGS.decks.filter((d) => d.games > 0 && Number.isFinite(d.wrField)).map((d) => d.name));
    const unrated = LISTS.filter((f) => !named.has(lib.get(f)!.deck.name)).length;
    const html = renderToStaticMarkup(<ResultsPage />);
    const n = note(html);
    if (unrated === LISTS.length) expect(n).toBeNull();
    else expect(n).toBe(powerNoteWords(RATINGS.manifest?.simVersion, ratingsHistorical(RATINGS), unrated, LISTS.length));
    expect(html).not.toContain('Most of these lists');
  });

  it('the note in words', () => {
    expect(powerNoteWords(16, false, 0, 58)).toBe("Power: the simulator's expected win rate against our deck library, from bot games (simulator v16). It is not a forecast of people's results.");
    expect(powerNoteWords(14, true, 1, 58)).toBe(
      "Power: the simulator's expected win rate against our deck library, from bot games (simulator v14, an older one). It is not a forecast of people's results. 1 of the 58 lists has no rating yet.",
    );
    expect(powerNoteWords(undefined, true, 57, 58)).toBe("Power: the simulator's expected win rate against our deck library, from bot games. It is not a forecast of people's results. 57 of the 58 lists have no rating yet.");
  });
});
