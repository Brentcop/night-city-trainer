// What a costly rating costs in win chance (src/lib/ratingCost.ts, docs/REVIEW_2026-11-25.md row 6): the figures are the
// reports', the shown words follow the rule written before the measurement, and no verdict a player reads is sized in Gigs.
// Each band names its measurement: the coach's bands and the review's Slip are 2026-11-25's, the review's Mistake and
// Blunder the moves the check to the end keeps (2026-12-01, reports/review-filter-2026-12-01.md, docs/REVIEW_2026-12-01.md R1).
import fs from 'node:fs';
import { describe, expect, it } from 'vitest';
import { costLine, costNote, costSentence, costSource, costTag, costWords, RATING_COST, RATING_COST_SOURCE, RATING_COST_SOURCES, shownCost, type CostBand, type CostInstrument, type CostSourceKey } from '../src/lib/ratingCost';
import { COACH_COST_NOTE, coachCostWords, GIG_NOTE } from '../src/lib/coachWords';
import { BLUNDER_GIGS, MISTAKE_GIGS, RATING_INFO, type ReviewMove } from '../src/lib/gameReview';
import { ACCURACY_TEXT, costTagOf, explain, REVIEW_GIG_NOTE, saidText } from '../src/lib/reviewWords';
import { verdictText } from '../src/ui/components/board/CoachPanel';
import type { MoveGrade } from '../src/ai/coach';

const INSTS: CostInstrument[] = ['coach', 'review'];
const BANDS: CostBand[] = ['slip', 'mistake', 'blunder'];

describe('rating cost figures', () => {
  // each measurement's section (2026-11-25: the current bands' figures, Mistake from 1 Gig and Blunder from 3, not Row 6's
  // under the old lines; 2026-12-01: the Mistakes and Blunders the check to the end keeps)
  const sectionOf = (k: CostSourceKey) => {
    const src = RATING_COST_SOURCES[k];
    const report = fs.readFileSync(src.report, 'utf8');
    expect(report.indexOf(src.section), src.report).toBeGreaterThan(0);
    return report.slice(report.indexOf(src.section));
  };
  // each report's table: | inst | band | ratings | measured | … with the mean, its 90% interval and "shown as" in these cells
  const COLS: Record<CostSourceKey, { mean: number; ci: number; shown: number }> = { raised: { mean: 6, ci: 7, shown: 9 }, filter: { mean: 5, ci: 6, shown: 8 } };

  it('are the reports’ tables, figure for figure, measured on the current lines', () => {
    for (const inst of INSTS)
      for (const band of BANDS) {
        const c = RATING_COST[inst][band];
        expect(RATING_COST_SOURCES[c.source].lines).toEqual({ mistake: MISTAKE_GIGS, blunder: BLUNDER_GIGS });
        const row = sectionOf(c.source)
          .split('\n')
          .find((l) => l.startsWith(`| ${inst} | ${band} |`));
        expect(row, `${inst} ${band}`).toBeDefined();
        const cells = row!.split('|').map((x) => x.trim());
        const col = COLS[c.source];
        expect(Number(cells[3])).toBe(c.ratings);
        expect(Number(cells[4])).toBe(c.measured);
        expect(cells[col.mean]).toMatch(new RegExp(`^${c.mean.toFixed(1)}( ± |$)`));
        expect(cells[col.ci]).toBe(`[${c.lo.toFixed(1)}, ${c.hi.toFixed(1)}]`);
        // the report's "shown as" column is the rule's output
        const n = shownCost(inst, band);
        expect(cells[col.shown]).toBe(n === null ? 'often costs nothing measurable' : `about ${n} points`);
      }
  });

  it('name the measurement', () => {
    expect(RATING_COST_SOURCE).toMatchObject({ date: '2026-11-25', simVersion: 9, bot: 'hard' });
    expect(sectionOf('raised')).toContain(`${RATING_COST_SOURCE.games} games`);
    // the review's Mistakes and Blunders: the moves the check to the end keeps, on SIM_VERSION 13 with Hard to the end
    expect(RATING_COST_SOURCES.filter).toMatchObject({ date: '2026-12-01', simVersion: 13, bot: 'hard', games: 133 });
    expect(sectionOf('filter')).toContain(`${RATING_COST_SOURCES.filter.games} games`);
    expect(costSource('review', 'mistake')).toBe(RATING_COST_SOURCES.filter);
    expect(costSource('review', 'blunder')).toBe(RATING_COST_SOURCES.filter);
    // Slips are not checked to the end, and the coach does not run the check: both keep 2026-11-25's figures
    expect(costSource('review', 'slip')).toBe(RATING_COST_SOURCE);
    for (const band of BANDS) expect(costSource('coach', band)).toBe(RATING_COST_SOURCE);
  });

  it('follow the rule written first: a whole-point mean when the 90% interval is above 0, else no figure', () => {
    for (const inst of INSTS)
      for (const band of BANDS) {
        const c = RATING_COST[inst][band];
        expect(c.lo).toBeLessThanOrEqual(c.mean);
        expect(c.hi).toBeGreaterThanOrEqual(c.mean);
        const n = shownCost(inst, band);
        if (c.lo > 0) {
          expect(n).toBe(Math.round(c.mean));
          expect(costWords(inst, band)).toBe(`about ${n}% win chance on average`);
          expect(costSentence(inst, band)).toMatch(new RegExp(`cost about ${n}% win chance on average when the Hard bot played on from them to the end \\(measured ${costSource(inst, band).date}\\)\\.$`));
        } else {
          expect(n).toBeNull();
          expect(costTag(inst, band)).toBe('often costs nothing measurable');
          expect(costSentence(inst, band)).toContain('often cost nothing measurable');
        }
      }
    expect(costNote('coach')).toContain(costLine('coach'));
    expect(costNote('review')).toContain('Hard bot');
    // the review's bands come from two measurements: each is named after its bands
    expect(costNote('review')).toContain('Slip often nothing measurable (measured 2026-11-25 on 240 bot games)');
    expect(costNote('review')).toContain('Mistake about 10%, Blunder about 23% (measured 2026-12-01 on 133 bot games)');
  });
});

describe('ratings worded in win chance, not Gigs', () => {
  const grade = (verdict: MoveGrade['verdict'], gap: number, se = 0.1, confirmed?: number): MoveGrade => ({ turn: 3, chose: 'Play A', coach: 'Play B', gap, se, verdict, ...(confirmed ? { confirmed } : {}) });

  it("the coach's toast says what the band costs, never the gap", () => {
    for (const [v, gap, band] of [
      ['inaccuracy', 0.3, 'slip'],
      ['mistake', 0.6, 'slip'],
      ['mistake', 1.4, 'mistake'],
      ['mistake', 3.4, 'blunder'],
    ] as const) {
      const t = verdictText(grade(v, gap, 0.1, 16));
      expect(t).not.toMatch(/Gig/);
      expect(t).toContain('checked on 16 fresh play-outs');
      expect(t).toContain(coachCostWords(v, gap)!);
      const n = shownCost('coach', band);
      expect(t).toContain(n === null ? 'often cost nothing measurable' : `about ${n}% win chance on average`);
    }
    // a wide close call says it is too noisy, with no figure
    expect(verdictText(grade('close', 0.6, 0.4, 16))).not.toMatch(/Gig/);
    expect(verdictText(grade('close', 0.4, 0.01))).not.toMatch(/Gig/);
    expect(coachCostWords('close', 0.1)).toBeNull();
  });

  it("the coach's notes define a Gig as not win chance and name the measurement", () => {
    expect(GIG_NOTE).toContain('not win chance');
    expect(GIG_NOTE).toContain(COACH_COST_NOTE);
    expect(COACH_COST_NOTE).not.toMatch(/Gig/);
    expect(COACH_COST_NOTE).toContain('Hard bot');
  });

  const mv = (m: Partial<ReviewMove>): ReviewMove => ({ seq: 0, p: 0, at: 0, turn: 4, cat: 'unit', chosen: 'Play A', r: 'best', gap: 0, src: 'oracle', ...m });

  it("the review's move line says what the band costs, never the gap", () => {
    for (const [r, gap] of [
      ['slip', 0.3],
      ['mistake', 0.6],
      ['blunder', 1.4],
    ] as const) {
      const t = explain(mv({ r, gap, se: 0.1, best: 'Play B' }));
      expect(t).toBe(`The review preferred Play B. ${costSentence('review', r)}`);
      expect(t).not.toMatch(/Gig/);
      expect(costTagOf(mv({ r }))).toBe(costTag('review', r));
    }
    for (const m of [mv({ r: 'best', gap: 0.05, best: 'Play B' }), mv({ r: 'close', gap: 0.1, best: 'Play B' }), mv({ r: 'close', gap: 0.6, se: 0.4, best: 'Play B' }), mv({ r: 'close', gap: 0.4, se: 0.01, best: 'Play B' })])
      expect(explain(m)).not.toMatch(/Gig/);
    expect(saidText({ v: 'mistake', gap: 0.62, se: 0.1, best: 'Play B', why: '' }, 'unit')).not.toMatch(/Gig/);
  });

  it('the legend says what each costly band costs, and no threshold in Gigs', () => {
    for (const r of ['best', 'close', 'slip', 'mistake', 'blunder', 'unclear'] as const) expect(RATING_INFO[r].means).not.toMatch(/Gig/);
    for (const r of BANDS) expect(RATING_INFO[r].means).toContain(costSentence('review', r));
  });

  it('Play-out details keeps Gigs and says they are not win chance', () => {
    expect(REVIEW_GIG_NOTE).toContain('not win chance');
    expect(REVIEW_GIG_NOTE).toContain(costNote('review'));
  });

  it('accuracy is not claimed to pick the better of two strong players', () => {
    expect(ACCURACY_TEXT).toContain('not two strong players apart');
    expect(ACCURACY_TEXT).not.toMatch(/Gig/);
  });
});
