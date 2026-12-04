// The imported games on Profile → Game history (src/ui/components/SimImport.tsx): the section says what an import does
// and offers the file picker; a game's stored review is shown with your seat rated and the rival's line saying why it
// is not; and the review's board for an imported game comes from the record (ReviewResult's `loadFrames`), never from a
// practice replay. Rendered to static markup (no browser; localStorage is not there, so the store reads as empty).
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { GAME_REVIEW_CONFIRM, GAME_REVIEW_HARD, GAME_REVIEW_ROLLOUTS, GAME_REVIEW_TO_END, REVIEW_MEASURE, REVIEW_RULES, type GameReviewRecord, type ReviewMove } from '../src/lib/gameReview';
import { SIM_VERSION } from '../src/lib/tournament';
import type { ImportedGame } from '../src/lib/importedGames';
import { ReviewResult } from '../src/ui/components/GameReview';
import ImportedGames, { IMPORT_INTRO, ImportedReviewModal } from '../src/ui/components/SimImport';

const mv = (o: Partial<ReviewMove> & Pick<ReviewMove, 'seq' | 'p' | 'r'>): ReviewMove => ({ at: o.seq, turn: 1, cat: 'unit', chosen: `Move ${o.seq}`, best: 'Better move', gap: 0, src: 'oracle', ...o });
const rec: GameReviewRecord = {
  kind: 'nct-game-review',
  schema: 1,
  rules: REVIEW_RULES,
  measure: REVIEW_MEASURE,
  simVersion: SIM_VERSION,
  confirm: GAME_REVIEW_CONFIRM,
  hard: GAME_REVIEW_HARD,
  toEnd: GAME_REVIEW_TO_END,
  id: 'sim-abcdefg1234567',
  made: '2026-12-01T10:00:00Z',
  rollouts: GAME_REVIEW_ROLLOUTS,
  oracleSeed: 1,
  names: ["Rival's deck (not known)", 'My deck'],
  winner: 1,
  reason: 'reached 7 Gigs in overtime',
  turns: 9,
  first: 0,
  me: 1,
  timeline: [],
  moves: [mv({ seq: 0, p: 1, r: 'best' }), mv({ seq: 1, p: 1, r: 'mistake', gap: 1.4, turn: 4 })],
  forced: [0, 0],
  ms: 1,
};

describe('imported games', () => {
  it('offers the file picker and says what an import does', () => {
    const html = renderToStaticMarkup(<ImportedGames />);
    expect(html).toContain('Import a game from cyberpunk-tcg-sim.online…');
    expect(html).toContain('accept=".json,application/json"');
    expect(IMPORT_INTRO).toMatch(/nothing is sent anywhere, and nothing is fetched from that site/);
    expect(IMPORT_INTRO).toMatch(/rates your moves only/);
  });

  it('shows a review with the rival not rated, and your costliest move', () => {
    const html = renderToStaticMarkup(<ReviewResult rec={rec} frames={null} rivalNote="not rated: their hand was never seen" />);
    expect(html).toContain('not rated: their hand was never seen');
    expect(html).toMatch(/Costliest move:<\/b> turn 4, you played/);
  });

  it('opens a stored review of an imported game without a practice replay', () => {
    const game: ImportedGame = {
      id: rec.id,
      source: 'cyberpunk-tcg-sim.online',
      imported: '2026-12-01T09:00:00Z',
      day: '2026-11-30',
      me: 1,
      deck: 'My deck',
      rivalLegends: [null, null, null],
      result: 'win',
      turns: 9,
      record: 'nct-record 1\n',
      open: 'nct-record 1\n',
      decks: [
        { name: "Rival's deck (not known)", legends: [], main: [], sideboard: [] },
        { name: 'My deck', legends: [], main: [], sideboard: [] },
      ],
      notes: ['The rival’s deck is not known.'],
      review: rec,
    };
    const html = renderToStaticMarkup(<ImportedReviewModal game={game} onClose={() => undefined} />);
    expect(html).toContain('My deck vs the rival — 2026-11-30 (imported)');
    expect(html).toContain('Only your moves are rated');
    expect(html).toContain('How the file was read');
    expect(html).toContain('not rated: their hand was never seen');
  });
});
