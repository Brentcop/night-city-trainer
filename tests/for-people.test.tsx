// "For people" (src/lib/forPeople.ts; docs/REVIEW_2026-12-01.md row 3, P1 and P2): the bots' win rate against a field
// scaled on the logit by 0.35 with a range for 0.2 and 0.6, its words, the forecast's "for people" runs (a plain forecast
// unchanged), where it shows (Power ratings, the deck page, the forecast's results) and never in place of the bot figure,
// the owner's switch, and that nothing that computes our numbers reads it.
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { FOR_PEOPLE, FOR_PEOPLE_FORECAST_WORDS, FOR_PEOPLE_LABEL, FOR_PEOPLE_WORDS, forPeople, forPeopleLine, forPeopleShort, scaleRate } from '../src/lib/forPeople';
import { modelFromH2HFile, modelFromParts, PEOPLE_SCALES, peopleFigures, peopleOption, runForecast, tournamentOf, type ForecastResult } from '../src/lib/forecast';
import { uniformField } from '../src/lib/forecastField';
import { defaultSiteConfig, FEATURE_INFO, siteConfigText } from '../src/lib/siteConfig';
import { RATINGS } from '../src/data/index';
import { BUILTIN } from '../src/lib/browserLibrary';
import { leadPct } from '../src/lib/deckLead';
import { previewDraft } from '../src/ui/useSiteConfig';
import { RatingsPage } from '../src/ui/pages/Ratings';
import { ForecastResults, peopleCostWords } from '../src/ui/pages/Forecast';
import { DeckProfilePage } from '../src/ui/pages/DeckProfile';
import { leadOf } from '../src/ui/components/TierBadges';
import { filesUnder, rel, ROOT } from './importGraph';

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/'/g, '&#x27;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

describe('the estimate', () => {
  it('scales the logit by 0.35, with the range at 0.2 and 0.6 (the review’s 66% deck)', () => {
    expect([FOR_PEOPLE.scale, FOR_PEOPLE.lo, FOR_PEOPLE.hi]).toEqual([0.35, 0.2, 0.6]);
    const f = forPeople(0.66);
    expect(f.v).toBeCloseTo(0.5578, 4);
    expect(f.lo).toBeCloseTo(0.533, 3);
    expect(f.hi).toBeCloseTo(0.5982, 3);
    // at the review's own band of 0.3 to 0.4, "about 54 to 57%"
    expect([scaleRate(0.66, 0.3), scaleRate(0.66, 0.4)].map((x) => Math.round(100 * x))).toEqual([55, 57]);
    expect(forPeopleShort(f)).toBe('about 56% (53–60%)');
    expect(forPeopleLine(f)).toBe('For people (estimate): about 56% (53–60%)');
  });
  it('keeps 50% at 50%, mirrors below it, and orders the range either side', () => {
    expect(forPeople(0.5)).toEqual({ v: 0.5, lo: 0.5, hi: 0.5 });
    const lo = forPeople(0.34);
    const hi = forPeople(0.66);
    expect(lo.v).toBeCloseTo(1 - hi.v, 12);
    expect(lo.lo).toBeLessThanOrEqual(lo.v);
    expect(lo.v).toBeLessThanOrEqual(lo.hi);
    expect(forPeopleShort(lo)).toBe('about 44% (40–47%)');
    expect([scaleRate(0, 0.35), scaleRate(1, 0.35)]).toEqual([0, 1]);
  });
  it('the going-first term keeps people’s share of it: 56% on the play against the bots’ 60.6%', () => {
    expect(FOR_PEOPLE.first).toBeCloseTo(0.56, 2);
    const h = Math.log(0.606 / 0.394);
    expect(1 / (1 + Math.exp(-h * FOR_PEOPLE.first))).toBeCloseTo(0.56, 6);
  });
  it('small chances keep a decimal', () => {
    expect(forPeopleShort({ v: 0.024, lo: 0.018, hi: 0.031 })).toBe('about 2.4% (1.8–3.1%)');
    expect(forPeopleShort({ v: 0.2, lo: 0.2, hi: 0.2 })).toBe('about 20% (20%)');
  });
  it('the words say what it is and is not', () => {
    for (const w of [FOR_PEOPLE_WORDS, FOR_PEOPLE_FORECAST_WORDS]) {
      expect(w).toMatch(/^For people \(estimate\)/);
      expect(w).toContain('not a measurement');
    }
    expect(FOR_PEOPLE_WORDS).toContain('not luck');
    expect(FOR_PEOPLE_WORDS).toContain("not the bot figure's confidence range");
    expect(FOR_PEOPLE_LABEL).toBe('For people (estimate)');
  });
});

describe('the forecast’s "for people" runs', () => {
  const model = modelFromParts({
    names: ['A', 'B', 'C', 'D'],
    r: [0.8, 0.3, -0.2, -0.9],
    h: Math.log(0.606 / 0.394),
    cov: Array.from({ length: 5 }, (_, i) => Array.from({ length: 5 }, (_, j) => (i === j ? 0.01 : 0))),
    priorGames: Infinity,
    source: { events: [1], games: 100, simVersion: 13, bot: 'hard', from: 'games' },
  });
  const t = tournamentOf({ players: 32, rounds: 5, bestOf: 3, top: 8, playCut: true });
  const field = { weights: [0.25, 0.25, 0.25, 0.25] };
  const opts = { draws: 6, trials: 60, seed: 3 };
  const plain = runForecast(model, field, t, opts);

  it('a run without the option is the plain run; at a scale of 1 it is the same run', () => {
    expect(runForecast(model, field, t, { ...opts, people: undefined })).toEqual(plain);
    const one = runForecast(model, field, t, { ...opts, people: { k: 1, first: 1 } });
    for (let k = 0; k < 4; k++) expect(one.decks[k]!.conversion.mean).toBeCloseTo(plain.decks[k]!.conversion.mean, 2);
  });
  it('shrinks the spread toward the cut’s share, and the three runs give a figure inside its range', () => {
    const runs = PEOPLE_SCALES.map((k) => runForecast(model, field, t, { ...opts, people: peopleOption(k) })) as [ForecastResult, ForecastResult, ForecastResult];
    const fig = peopleFigures(runs);
    const share = 8 / 32;
    const best = fig.get('A')!.conversion;
    const worst = fig.get('D')!.conversion;
    expect(plain.decks[0]!.conversion.mean).toBeGreaterThan(best.v);
    expect(best.v).toBeGreaterThan(share);
    expect(plain.decks[3]!.conversion.mean).toBeLessThan(worst.v);
    expect(worst.v).toBeLessThan(share);
    for (const d of fig.values()) {
      expect(d.conversion.lo).toBeLessThanOrEqual(d.conversion.v);
      expect(d.conversion.v).toBeLessThanOrEqual(d.conversion.hi);
      expect(d.title).not.toBeNull();
      expect(d.day2).toBeNull();
    }
  });
  it('the results table shows the column only when worked out, beside the bot columns', () => {
    const f = uniformField(model.names);
    const without = renderToStaticMarkup(<ForecastResults result={plain} field={f} names={model.names} />);
    expect(without).not.toContain(FOR_PEOPLE_LABEL);
    const runs = PEOPLE_SCALES.map((k) => runForecast(model, field, t, { ...opts, people: peopleOption(k) })) as [ForecastResult, ForecastResult, ForecastResult];
    const html = renderToStaticMarkup(<ForecastResults result={plain} field={f} names={model.names} people={peopleFigures(runs)} />);
    expect(html).toContain(`<th scope="col">${FOR_PEOPLE_LABEL}</th>`);
    expect(html).toContain('Cut: about ');
    expect(html).toContain('Makes the cut (one player)');
    expect(peopleCostWords(12.4)).toContain('about 37 s here');
    expect(peopleCostWords(0.3)).not.toContain(' s here');
  });
  it('the real model runs with it', () => {
    const real = modelFromH2HFile(JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/h2h.json'), 'utf8')));
    const r = runForecast(real, uniformField(real.names), tournamentOf({ players: 64, bestOf: 3, top: 8, playCut: true }), { draws: 2, trials: 10, seed: 1, people: peopleOption(FOR_PEOPLE.scale) });
    expect(r.decks.length).toBe(real.names.length);
  });
});

describe('where it shows', () => {
  const row = RATINGS.decks[0]!;
  const d = BUILTIN.find((x) => leadOf(x) && !leadOf(x)!.small && !leadOf(x)!.historical);

  it('Power ratings: a column beside the expected win rate, explained once', () => {
    const html = renderToStaticMarkup(<RatingsPage />);
    expect(html).toContain(FOR_PEOPLE_LABEL);
    expect(html).toContain(esc(FOR_PEOPLE_WORDS));
    expect(html).toContain(forPeopleShort(forPeople(row.wrField)));
    // the bot figure stays, in bold
    expect(html.indexOf('Expected win % vs field')).toBeLessThan(html.indexOf(`>${FOR_PEOPLE_LABEL}<`));
  });
  it('the deck page: under the power rating, smaller and not in its place', () => {
    if (!d) return;
    const page = renderToStaticMarkup(<DeckProfilePage file={d.file} />);
    const line = forPeopleLine(forPeople(leadOf(d)!.v));
    expect(page).toContain(`<span class="rec-people">${line}</span>`);
    expect(page.indexOf(leadPct(leadOf(d)!.v))).toBeLessThan(page.indexOf(line));
    expect(page).toContain('What “for people” means');
  });
  it('the owner’s switch hides every figure', () => {
    expect(FEATURE_INFO.forPeople.default).toBe(true);
    expect(defaultSiteConfig().features.forPeople).toBe(true);
    expect(fs.readFileSync(path.join(ROOT, 'docs/SITE_CONFIG.md'), 'utf8')).toContain('`features.forPeople`');
    const c = defaultSiteConfig();
    c.features.forPeople = false;
    previewDraft(siteConfigText(c));
    try {
      expect(renderToStaticMarkup(<RatingsPage />)).not.toContain('For people');
      if (d) expect(renderToStaticMarkup(<DeckProfilePage file={d.file} />)).not.toContain('For people');
    } finally {
      previewDraft(null);
    }
  });
  it('not on the dense places: tiles, pickers, Home', () => {
    for (const f of ['src/ui/components/DeckIdentity.tsx', 'src/ui/components/DeckPicker.tsx', 'src/ui/pages/Home.tsx', 'src/ui/components/DeckGallery.tsx'])
      expect(fs.readFileSync(path.join(ROOT, f), 'utf8'), f).not.toContain('forPeople');
  });
});

describe('display only', () => {
  it('nothing that computes our numbers reads it', () => {
    const readers = [...filesUnder('src'), ...filesUnder('scripts'), ...filesUnder('tools')]
      .filter((f) => /forPeople|PEOPLE_SCALES|peopleOption/.test(fs.readFileSync(f, 'utf8')))
      .map(rel)
      .sort();
    expect(readers).toEqual([
      'scripts/forecast.ts',
      'src/lib/forPeople.ts',
      'src/lib/forecast.ts',
      'src/lib/siteConfig.ts',
      'src/ui/components/DeckRecord.tsx',
      'src/ui/pages/Forecast.tsx',
      'src/ui/pages/Ratings.tsx',
    ]);
  });
  it('the module is tiny and imports nothing', () => {
    const src = fs.readFileSync(path.join(ROOT, 'src/lib/forPeople.ts'), 'utf8');
    expect(src).not.toMatch(/^\s*import\s/m);
    expect(src.length).toBeLessThan(6000);
  });
});
