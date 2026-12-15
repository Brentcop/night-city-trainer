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
import { ResultsPage } from '../src/ui/pages/Results';
import { EorHero } from '../src/ui/components/eventResults/EorHero';
import { setArtEnabled } from '../src/ui/art';
import { importGraph, rel, ROOT } from './importGraph';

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
