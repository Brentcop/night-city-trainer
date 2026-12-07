// The Sideboard guide page (#/sideboard, feature `sideboardGuide`; src/ui/pages/Sideboard.tsx): on by default under
// Tournaments after the Regionals forecast; lazy and out of the entry chunk; its logic reaches no bot, sim or kb code; the
// deck page links to it for a deck with a sideboard; and, on the real files, the recommended deck's tournament build is
// the default and its measured opponents are answered as measured, every other deck as an estimate or with no basis.
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { defaultSiteConfig, FEATURE_INFO, PAGE_FEATURES, pageOn, parseSiteConfig, siteConfigText, visibleNav } from '../src/lib/siteConfig';
import { BUILTIN } from '../src/lib/browserLibrary';
import { adviceVs, deckInfo, isSideboardData, measuredOpponents, opponentPool, type SideboardData } from '../src/lib/sideboardAdvice';
import { SideboardTool } from '../src/ui/pages/Sideboard';
import { importGraph, rel, ROOT } from './importGraph';

const data = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/sideboard.json'), 'utf8')) as SideboardData;
const h2h = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/h2h.json'), 'utf8'));

describe('the flag and the nav', () => {
  it('is on by default, under Tournaments after the Regionals forecast; off, the page and its entry go', () => {
    expect(FEATURE_INFO.sideboardGuide.default).toBe(true);
    expect(PAGE_FEATURES.sideboard).toEqual(['sideboardGuide']);
    const d = defaultSiteConfig();
    const t = visibleNav(d).find((s) => s.id === 'tournaments')!;
    const paths = t.pages.map((p) => p.path);
    expect(paths[paths.indexOf('forecast') + 1]).toBe('sideboard');
    const o = JSON.parse(siteConfigText(d));
    o.features.sideboardGuide = false;
    const off = parseSiteConfig(o).config;
    expect(pageOn(off, 'sideboard')).toBe(false);
  });
  it('the committed site config reads with no problem and shows the page', () => {
    const p = parseSiteConfig(JSON.parse(fs.readFileSync(path.join(ROOT, 'public/site-config.json'), 'utf8')));
    expect(p.errors).toEqual([]);
    expect(pageOn(p.config, 'sideboard')).toBe(true);
  });
});

describe('where the code goes', () => {
  it('the page is lazy and out of the entry chunk', () => {
    const app = fs.readFileSync(path.join(ROOT, 'src/App.tsx'), 'utf8');
    expect(app).toContain("lazy(() => import('./ui/pages/Sideboard')");
    const entry = [...importGraph([path.join(ROOT, 'src', 'main.tsx')])].map(rel);
    expect(entry).toContain('src/ui/pages/Home.tsx');
    expect(entry).not.toContain('src/ui/pages/Sideboard.tsx');
    expect(entry).not.toContain('src/lib/sideboardAdvice.ts');
  });
  it('the logic reaches no bot, sim or knowledge-pack code', () => {
    const graph = [...importGraph([path.join(ROOT, 'src/lib/sideboardAdvice.ts')])].map(rel);
    expect(graph).toContain('src/lib/findings.ts');
    expect(graph.filter((f) => /^src\/(sim|lib\/kb)\//.test(f) || /^src\/ai\/(?!packageLift)/.test(f))).toEqual([]);
  });
  it('the deck page links to it for a deck with a sideboard', () => {
    const page = fs.readFileSync(path.join(ROOT, 'src/ui/pages/DeckProfile.tsx'), 'utf8');
    expect(page).toContain('<IfPage path="sideboard">');
    expect(page).toContain('#/sideboard?d=');
  });
});

describe('on the real files', () => {
  it('the data file reads', () => {
    expect(isSideboardData(data)).toBe(true);
  });
  const infos = BUILTIN.map((d) => deckInfo(d.file, d.deck));
  const pool = opponentPool(infos);
  const build = infos.find((d) => /-eor\.txt$/.test(d.file));
  it('every measured opponent of a tournament build is answered as measured, and an unmeasured deck never is', () => {
    if (!build) return;
    const measured = measuredOpponents(data, build, pool);
    for (const m of measured) expect(adviceVs(build, m, data, pool).basis).toBe('measured');
    const other = pool.find((d) => !measured.some((m) => m.list === d.list));
    if (other) expect(adviceVs(build, other, data, pool).basis).not.toBe('measured');
  });
  it('renders the tool with the tournament build first, its coverage said, and the four views', () => {
    const html = renderToStaticMarkup(<SideboardTool data={data} h2h={h2h} />);
    expect(html).toContain('What am I facing?');
    expect(html).toContain('General: against the likely field');
    expect(html).toContain('By Legend trio');
    expect(html).toContain('By deck: the measured opponents');
    if (build) {
      expect(html).toMatch(new RegExp(`<option value="${build.file.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}" selected=""`));
      expect(html).toMatch(/This list has been measured against \d+ of the library’s \d+ lists|No run has measured this list/);
    }
    expect(html).not.toMatch(/screening gain/i);
  });
});
