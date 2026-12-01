// Raw win rates on pages carry their 95% range (src/lib/rateInterval.ts; docs/RANDOMNESS.md §5 items 5 and 8): the interval
// is the decision report's, a card's gap when drawn is the card facts', the matchup verdict names a side only when the range
// is clear of 50%, and the Matchup Lab gives every game a seed of its own (src/lib/labSeeds.ts).
import fs from 'node:fs';
import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { MIN_SLICE_GAMES, wilson } from '../src/analysis/decisions';
import type { DeckReport } from '../src/analysis/analyze';
import { cardAnalysis } from '../src/lib/cardFacts';
import { labBase, LAB_BASE_MIN, LAB_BASE_SPAN, labSeed } from '../src/lib/labSeeds';
import { DRAW_GAP_MIN_GAMES, drawGap, gapIntervalText, gapSide, matchupVerdict, pointsText, rateInterval, rateIntervalText, VERDICT_MIN_GAMES } from '../src/lib/rateInterval';
import { seededRandom } from '../src/lib/ratingModel';
import { eventIdProblem, MAX_EVENT_ID } from '../scripts/tournament-setup';
import { seriesSeed } from '../src/lib/seriesPlan';
import { DeckInsights } from '../src/ui/components/DeckInsights';
import { Verdict } from '../src/ui/components/Num';
import { currentFigures, deckStats, leaderStamp, REVIEW_STAMP } from '../src/lib/deckStats';
import { stampOld } from '../src/lib/dataStamp';
import { SEASONS } from '../src/data/index';

const analysis = JSON.parse(fs.readFileSync('src/data/analysis.json', 'utf8')) as { decks: DeckReport[] };

describe('intervals', () => {
  it('a rate’s interval is the decision report’s Wilson interval', () => {
    for (const [s, n] of [[0, 0], [0, 5], [5, 5], [7, 10], [26, 40], [113.5, 200], [384, 560]] as const) {
      const a = rateInterval(s, n);
      const b = wilson(s, n);
      expect([a.lo, a.hi]).toEqual([b.low, b.high]);
    }
    // a textbook value: 15 of 20 is 53.1% to 88.8%
    expect(rateIntervalText(rateInterval(15, 20))).toBe('53–89%');
  });

  it('a card’s gap when drawn is the card facts’ gap, card by card, over the stored analysis', () => {
    expect(DRAW_GAP_MIN_GAMES).toBe(MIN_SLICE_GAMES);
    let n = 0;
    for (const d of analysis.decks.slice(0, 12))
      for (const c of d.cards) {
        const g = drawGap(c, d.games);
        const f = cardAnalysis(analysis as never, 'src/data/analysis.json', c.id, d.id!)!.gap;
        if (!f) expect(g).toBeNull();
        else {
          n++;
          expect(g!.gap).toBeCloseTo(f.gap, 12);
          expect(g!.lo).toBeCloseTo(f.low95, 12);
          expect(g!.hi).toBeCloseTo(f.high95, 12);
        }
      }
    expect(n).toBeGreaterThan(100);
  });

  it('a known example (Newcombe 1998, 56 of 70 against 48 of 80: 0.2, from 0.0524 to 0.3339), and no range when a side is thin', () => {
    const g = drawGap({ seenGames: 70, wrSeen: 56 / 70, wrNotSeen: 48 / 80 }, 150)!;
    expect(g.gap).toBeCloseTo(0.2, 12);
    expect(g.lo).toBeCloseTo(0.0524, 3);
    expect(g.hi).toBeCloseTo(0.3339, 3);
    expect(gapSide(g)).toBe(1);
    expect(gapIntervalText(g)).toBe('+5.2 to +33.4');
    expect(drawGap({ seenGames: 19, wrSeen: 0.9, wrNotSeen: 0.5 }, 200)).toBeNull();
    expect(drawGap({ seenGames: 190, wrSeen: 0.9, wrNotSeen: 0.5 }, 200)).toBeNull();
    expect(drawGap({ seenGames: 100, wrSeen: 0.5, wrNotSeen: null }, 200)).toBeNull();
    expect(gapSide(null)).toBe(0);
    expect([pointsText(0.126), pointsText(-0.04), pointsText(0), pointsText(-0.0004, 1)]).toEqual(['+13', '−4', '0', '0.0']);
  });
});

describe('the matchup verdict', () => {
  it('names a side only past the games floor and when the 95% range leaves 50%', () => {
    expect(VERDICT_MIN_GAMES).toBe(40);
    const word = (v: number, n: number) => matchupVerdict(v, n).word;
    expect(word(1, 10)).toBe('Too few games');
    expect(word(0.9, 39)).toBe('Too few games');
    expect(word(0.6, 40)).toBe('Could be even');
    expect(word(0.7, 40)).toBe('Strong');
    expect(word(0.3, 40)).toBe('Hard');
    expect(word(0.59, 200)).toBe('Favored');
    expect(word(0.41, 200)).toBe('Unfavored');
    expect(word(0.55, 200)).toBe('Could be even');
    expect(word(0.53, 2000)).toBe('Slightly favored');
    expect(word(0.47, 2000)).toBe('Slightly unfavored');
    expect(word(0.5, 2000)).toBe('Even');
  });

  it('a truly even matchup is called uneven in at most about 5% of runs (it was 75% at 10 games, 64% at 40, 18% at 200)', () => {
    const r = seededRandom(20261201);
    for (const n of [10, 40, 100, 200]) {
      let called = 0;
      const runs = 4000;
      for (let k = 0; k < runs; k++) {
        let w = 0;
        for (let i = 0; i < n; i++) if (r() < 0.5) w++;
        if (!['Too few games', 'Could be even', 'Even'].includes(matchupVerdict(w / n, n).word)) called++;
      }
      // the Wilson interval's own level at these sizes is up to about 5.7%
      expect(called / runs, `${n} games`).toBeLessThan(0.07);
    }
  });

  it('shows the word with the raw figure’s range', () => {
    const html = renderToStaticMarkup(<Verdict v={0.6} n={40} />);
    expect(html).toContain('Could be even');
    expect(html).toContain('60% over 40 games');
    expect(html).toContain('95% range 45–74%');
    expect(renderToStaticMarkup(<Verdict v={null} n={40} />)).toBe('');
  });
});

describe('the Matchup Lab’s seeds', () => {
  it('every game of a run has its own seed, and the next press draws others', () => {
    const r = seededRandom(5);
    const base = labBase(r);
    const seeds = new Set<number>();
    for (let k = 0; k < 70; k++) for (let i = 0; i < 40; i++) seeds.add(labSeed(base, k, i, 40));
    expect(seeds.size).toBe(2800);
    expect(labBase(r)).not.toBe(base);
    expect(Math.max(...seeds)).toBe(base + 2799);
  });
  it('bases stay below the rating series’ seeds', () => {
    expect(labBase(() => 0)).toBe(LAB_BASE_MIN);
    expect(labBase(() => 1 - 1e-12) + 200 * 200).toBeLessThan(seriesSeed(0, 0));
    expect(LAB_BASE_MIN + LAB_BASE_SPAN).toBeLessThan(2 ** 31);
  });
});

describe('tournament event ids', () => {
  it('an id whose seeds would be the rating series’ is refused (npm run tournament exits 2 before playing)', () => {
    expect(MAX_EVENT_ID).toBe(999);
    expect(eventIdProblem(31, 12)).toBeNull();
    expect(eventIdProblem(999, 1)).toBeNull();
    expect(eventIdProblem(1000, 1)).toMatch(/event 1000: an event id is also its seed/);
    expect(eventIdProblem(990, 12)).toMatch(/reaches event 1001/);
    // the first refused event's seeds start where the series' do
    expect((MAX_EVENT_ID + 1) * 1_000_000).toBe(seriesSeed(0, 0));
  });
});

describe('the deck insights', () => {
  const stored = analysis.decks.find((d) => d.deck === 'RRG Dexter Midrange')!;
  const html = renderToStaticMarkup(<DeckInsights r={stored} />);
  it('list a card only when its range is clear of zero, every gap with its range; the rest apart', () => {
    const [open, rest] = html.split('Cards that cannot be told from zero') as [string, string];
    expect(rest).toBeTruthy();
    const shown = open.slice(open.indexOf('Drawn more in wins'));
    for (const c of stored.cards) {
      const g = drawGap(c, stored.games);
      if (gapSide(g) === 0) expect(shown.includes(c.name), c.name).toBe(false);
      else expect(shown).toContain(gapIntervalText(g!));
    }
    expect(html).toContain('An association, not proof of value');
    expect(html).toContain('by chance alone');
  });
  it('a card drawn in too few games is marked thin', () => {
    const r = { ...stored, cards: [{ ...stored.cards[0]!, id: 'x', name: 'Thin card', seenGames: 12, iwd: 0.2 }] };
    expect(renderToStaticMarkup(<DeckInsights r={r} />)).toMatch(/Thin card[\s\S]*>thin</);
  });
});

describe('season ratings and round-robin figures in short summaries', () => {
  it('only current ones, with their stamp', () => {
    const row = SEASONS.leaderboard[0]!;
    const st = deckStats(row.file);
    const ls = leaderStamp(row.seasons);
    expect(currentFigures(st).leader).toEqual(stampOld(ls) ? undefined : { ...st.leader, stamp: ls });
    expect(currentFigures(st).review).toEqual(st.review && !stampOld(REVIEW_STAMP) ? { ...st.review, stamp: REVIEW_STAMP } : undefined);
    // taken as current, the figure is there with the stamp to show
    const v = Math.max(...REVIEW_STAMP.versions.map((x) => x ?? 0));
    expect(currentFigures(st, v).review?.stamp).toEqual(st.review ? REVIEW_STAMP : undefined);
  });
});
