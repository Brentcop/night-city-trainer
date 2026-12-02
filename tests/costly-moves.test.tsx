// Profile → Your costly moves (src/lib/costlyMoves.ts, components/CostlyMovesPage.tsx; docs/REVIEW_2026-12-01.md row 5):
// only your own kept Mistakes and Blunders, from reviews rated under the current rules (older ones counted apart), the
// guest's seat online, counts by kind in a fixed order (never a cost or a ranking), each move's cost worded by its band,
// the page and its empty states, never in a shared profile, and the links to it from the review screen.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { costlyMoves, kindOf, MOVE_KINDS, perGame } from '../src/lib/costlyMoves';
import { GAME_REVIEW_CONFIRM, GAME_REVIEW_HARD, GAME_REVIEW_ROLLOUTS, GAME_REVIEW_TO_END, REVIEW_KIND, REVIEW_MEASURE, REVIEW_RULES, REVIEW_SCHEMA, type GameReviewRecord, type ReviewMove } from '../src/lib/gameReview';
import { CURRENT_SIM_VERSION } from '../src/lib/playedRecord';
import { GAME_REVIEWS_KEY } from '../src/lib/gameReviewStore';
import { REPLAYS_KEY, type PracticeReplay } from '../src/lib/practiceReplays';
import { costTag } from '../src/lib/ratingCost';
import { buildShared } from '../src/lib/profileShare';
import { emptyProfile, PROFILE_SECTIONS, type ProfileDoc } from '../src/lib/profile';
import { COSTLY_MOVES_INTRO, CostlyMovesPage } from '../src/ui/components/CostlyMovesPage';
import { ALL_COSTLY_MOVES, ReviewResult } from '../src/ui/components/GameReview';
import { ProfilePage } from '../src/ui/pages/Profile';
import fs from 'node:fs';

const mv = (o: Partial<ReviewMove> & Pick<ReviewMove, 'seq' | 'p' | 'r'>): ReviewMove => ({ at: o.seq, turn: 3, cat: 'unit', chosen: `Move ${o.seq}`, best: 'Better move', gap: 1.5, src: 'oracle', ...o });

function review(id: string, o: Partial<GameReviewRecord>): GameReviewRecord {
  return {
    kind: REVIEW_KIND,
    schema: REVIEW_SCHEMA,
    rules: REVIEW_RULES,
    measure: REVIEW_MEASURE,
    confirm: GAME_REVIEW_CONFIRM,
    hard: GAME_REVIEW_HARD,
    toEnd: GAME_REVIEW_TO_END,
    simVersion: CURRENT_SIM_VERSION,
    id,
    made: '2026-12-01T12:00:00Z',
    rollouts: GAME_REVIEW_ROLLOUTS,
    oracleSeed: 1,
    // as the review worker stores them: not deck names
    names: ['you', 'hard'],
    winner: 1,
    reason: 'r',
    turns: 12,
    first: 0,
    me: 0,
    timeline: [],
    moves: [],
    forced: [0, 0],
    answers: [
      { choices: [[0], [1]], pay: false, order: false },
      { choices: [[0]], pay: false, order: false },
    ],
    ms: 1,
    ...o,
  };
}
const deck = (name: string) => ({ name, legends: [], main: [], sideboard: [] });
const replay = (id: string, date: string, o: Partial<PracticeReplay> = {}): PracticeReplay => ({ id, date, decks: [deck('My deck'), deck('Their deck')], seed: 1, botLevel: 'hard', botSeed: 2, choices: [[0], [1]], result: 'loss', ...o });

// game a: you on the play, a kept Mistake (turn 3, a Unit), a kept Blunder (turn 11, an attack on the Gigs), one with no
// cost found, a Slip, the rival's Mistake and your mulligan
const a = review('a', {
  moves: [
    mv({ seq: 0, p: 0, r: 'unrated', cat: 'mulligan', turn: 0, gap: null, best: undefined }),
    mv({ seq: 5, p: 0, r: 'blunder', turn: 11, cat: 'attack gigs', chosen: 'Attack with X (5) → Gig area', gap: 3 }),
    mv({ seq: 1, p: 0, r: 'mistake', turn: 3, cat: 'unit', chosen: 'Play Big Unit' }),
    mv({ seq: 2, p: 1, r: 'mistake', turn: 4, cat: 'sell' }),
    mv({ seq: 3, p: 0, r: 'nocost', turn: 5, cat: 'sell' }),
    mv({ seq: 4, p: 0, r: 'slip', turn: 7, cat: 'end turn', chosen: 'Pass turn', gap: 0.4 }),
    mv({ seq: 6, p: 0, r: 'best', turn: 11, cat: 'block', gap: 0 }),
  ],
});
// game b, online, you the guest (seat 1) on the draw and won: seat 0's Blunder is the rival's; yours is a block on turn 6
const b = review('b', {
  me: 1,
  winner: 1,
  names: ['rival', 'you'],
  answers: [
    { choices: [[0]], pay: false, order: false },
    { choices: [[2], [0]], pay: false, order: false },
  ],
  moves: [mv({ seq: 0, p: 0, r: 'blunder', turn: 5, cat: 'unit' }), mv({ seq: 1, p: 1, r: 'mistake', turn: 6, cat: 'block', chosen: 'Block with Y' })],
});
// game c: its replay is no longer kept (listed, cannot be opened); game d: under older rules; game e: its replay was
// finished again after Undo (other answers): not that game any more
const c = review('c', { moves: [mv({ seq: 0, p: 0, r: 'mistake', turn: 9, cat: 'call' })] });
const d = review('d', { rules: REVIEW_RULES - 1, moves: [mv({ seq: 0, p: 0, r: 'mistake' })] });
const e = review('e', { moves: [mv({ seq: 0, p: 0, r: 'blunder' })] });
const replays = [
  replay('a', '2026-11-30T10:00:00Z'),
  replay('b', '2026-12-01T09:00:00Z', { pvp: { rival: 'Somebody Real', seat: 1, rivalChoices: [[0]] }, botLevel: 'pvp', choices: [[2], [0]], result: 'win', decks: [deck('Host deck'), deck('Guest deck')] }),
  replay('d', '2026-11-20T10:00:00Z'),
  replay('e', '2026-11-21T10:00:00Z', { choices: [[1]] }),
];

describe('your costly moves, from the stored reviews', () => {
  const got = costlyMoves([a, b, c, d, e], replays);

  it('lists only your own kept Mistakes and Blunders, the guest’s seat online included, newest game first', () => {
    expect(got.games).toBe(3);
    expect(got.total).toBe(4);
    expect(got.older.map((g) => g.id)).toEqual(['d']);
    // c's replay is gone, so it is dated by its review (made after b was played)
    expect(got.byGame.map((g) => [g.game.id, g.moves.map((m) => `${m.seq}:${m.r}`)])).toEqual([
      ['c', ['0:mistake']],
      ['b', ['1:mistake']],
      ['a', ['1:mistake', '5:blunder']],
    ]);
    const [gone, guest, mine] = got.byGame;
    expect(guest!.game).toMatchObject({ mine: 'Guest deck', theirs: 'Host deck', result: 'win', onPlay: false, canOpen: true });
    expect(guest!.moves[0]).toMatchObject({ turn: 6, chosen: 'Block with Y', better: 'Better move', kind: 'reaction or block' });
    expect(mine!.game).toMatchObject({ mine: 'My deck', theirs: 'Their deck', result: 'loss', onPlay: true, date: '2026-11-30T10:00:00Z' });
    expect(mine!.moves.map((m) => m.kind)).toEqual(['play a card', 'attack the Gigs']);
    // a game whose replay is gone: listed, dated by its review, not openable, no names made up
    expect(gone!.game).toMatchObject({ canOpen: false, date: '2026-12-01T12:00:00Z', mine: null, theirs: null });
    // no player's name: not the online rival's
    expect(JSON.stringify(got)).not.toContain('Somebody Real');
  });

  it('counts by kind in a fixed order beside your rated moves, and the moves found to cost nothing; never a cost', () => {
    expect(got.noCost).toBe(1);
    expect(perGame(got)).toBe('1.3');
    // a fixed order, never by count
    expect(got.byKind.map((r) => r.kind)).toEqual([...MOVE_KINDS]);
    const kind = Object.fromEntries(got.byKind.map((r) => [r.kind, [r.mistakes, r.blunders, r.rated]]));
    // the mulligan is not a kind; the rival's moves are not yours; No cost found is rated, not costly
    expect(kind).toMatchObject({ 'play a card': [1, 0, 1], 'attack the Gigs': [0, 1, 1], 'reaction or block': [1, 0, 2], sell: [0, 0, 1], 'end turn': [0, 0, 1], 'call or go solo': [1, 0, 1] });
    expect(Object.keys(got)).not.toContain('cost');
    expect([kindOf('react: program'), kindOf('gig dice'), kindOf('mulligan')]).toEqual(['reaction or block', 'Gig choice', null]);
  });

  it('a reviewed game imported from cyberpunk-tcg-sim.online counts too, as your own seat; an unreviewed one does not', () => {
    const sim = review('sim-1', { me: 1, first: 1, winner: 1, moves: [mv({ seq: 0, p: 1, r: 'mistake', turn: 8, cat: 'end turn', chosen: 'End turn' }), mv({ seq: 1, p: 0, r: 'blunder', turn: 9 })] });
    const imported = [
      { id: 'sim-1', review: sim, deck: 'My sim deck', day: '2026-12-02', imported: '2026-12-02T05:00:00Z', result: 'win' as const, turns: 14 },
      { id: 'sim-2', deck: 'Not reviewed', day: null, imported: '2026-12-02T06:00:00Z', result: 'loss' as const, turns: 9 },
    ];
    const withSim = costlyMoves([a], replays, imported);
    expect(withSim.games).toBe(2);
    // newest game first: played on Dec 2, after game a
    expect(withSim.byGame[0]!.game).toMatchObject({ id: 'sim-1', mine: 'My sim deck', imported: true, day: '2026-12-02', onPlay: true, canOpen: true, result: 'win' });
    // only your seat's move, never the rival's
    expect(withSim.byGame[0]!.moves.map((m) => `${m.turn}:${m.r}`)).toEqual(['8:mistake']);
    expect(withSim.byGame[1]!.game).toMatchObject({ id: 'a', imported: false });
  });

  it('a review measured another way is older too; nothing at all gives an empty result', () => {
    expect(costlyMoves([review('x', { toEnd: 0 })], []).older).toHaveLength(1);
    expect(costlyMoves([review('y', { simVersion: CURRENT_SIM_VERSION - 1 })], []).older).toHaveLength(1);
    expect(costlyMoves([], [])).toMatchObject({ games: 0, older: [], total: 0, byGame: [], noCost: 0 });
    expect(perGame({ games: 0, total: 0 })).toBe('0');
  });

  it('is never part of a shared profile: the sharing code reads neither the list nor the stored reviews', () => {
    const src = fs.readFileSync('src/lib/profileShare.ts', 'utf8');
    expect(src).not.toMatch(/costlyMoves|gameReviewStore|gameReviews/);
  });
});

describe('the page, its empty states and the links to it', () => {
  let store: Record<string, string>;
  beforeEach(() => {
    store = {};
    vi.stubGlobal('localStorage', { getItem: (k: string) => store[k] ?? null, setItem: (k: string, v: string) => void (store[k] = v), removeItem: (k: string) => void delete store[k] });
  });
  afterEach(() => vi.unstubAllGlobals());
  const put = (reviews: GameReviewRecord[], reps: PracticeReplay[]) => {
    store[GAME_REVIEWS_KEY] = JSON.stringify(reviews.map((r) => ({ id: r.id, review: r })));
    store[REPLAYS_KEY] = JSON.stringify(reps);
  };

  it('a shared profile with every section public holds none of the stored costly moves', () => {
    put([a, b], replays);
    const profile = { ...emptyProfile(), public: Object.fromEntries(PROFILE_SECTIONS.map((k) => [k, true])) as ProfileDoc['public'] };
    const text = JSON.stringify(buildShared({ profile, games: [], lib: [], now: '2026-12-02T00:00:00Z' }));
    for (const t of ['Play Big Unit', 'Block with Y', 'Attack with X', 'mistake', 'blunder']) expect(text).not.toContain(t);
  });

  it('no reviews yet: says where to review a game', () => {
    const html = renderToStaticMarkup(<CostlyMovesPage />);
    expect(html).toContain('No reviewed games yet');
    expect(html).toContain('Review a recent game');
    expect(html).toContain('href="#/play"');
  });

  it('reviews but no costly moves, and an older review counted apart, which can be opened', () => {
    put([review('q', { moves: [mv({ seq: 0, p: 0, r: 'nocost' }), mv({ seq: 1, p: 0, r: 'best', gap: 0 })] }), d], [replay('q', '2026-11-30T10:00:00Z'), replay('d', '2026-11-20T10:00:00Z')]);
    const html = renderToStaticMarkup(<CostlyMovesPage />);
    expect(html).toContain('<b>0</b> costly moves in <b>1</b> reviewed game (0 per game).');
    expect(html).toContain('No costly moves in your reviewed games');
    expect(html).toContain('1 more was flagged, played on to the end and found to cost nothing');
    expect(html).toContain('1 older review is not counted: open it to rate it again.');
    expect(html).toContain('Open this review to rate it again');
    expect(html).not.toContain('By kind of move');
  });

  it('the counts and each game’s moves, with the band’s cost, each opening its game’s review', () => {
    put([a, b, c], replays);
    const html = renderToStaticMarkup(<CostlyMovesPage />);
    expect(html).toContain(COSTLY_MOVES_INTRO.slice(0, 60));
    expect(html).toContain('counts, not costs');
    expect(html).toContain('<b>4</b> costly moves in <b>3</b> reviewed games (1.3 per game).');
    for (const t of ['By kind of move', 'Mistakes', 'Blunders', 'Your rated moves']) expect(html).toContain(t);
    expect(html).toContain('Guest deck vs Host deck');
    expect(html).toContain('2 costly moves: 1 Mistake, 1 Blunder');
    expect(html).toContain(costTag('review', 'mistake'));
    expect(html).toContain(costTag('review', 'blunder'));
    expect(html).toContain('Open the review at this move');
    expect(html).toContain('A game no longer kept');
    // the game whose replay is gone cannot be opened
    expect(html).toContain('disabled=""');
    // no Gig figure, no ranking words
    expect(html).not.toMatch(/\d+(\.\d+)? Gigs?\b/);
    expect(html).not.toMatch(/\b(most|worst|biggest|leak|costliest)\b/i);
    expect(html).not.toContain('Somebody Real');
  });

  it('is a Profile sub-page, and linked from an own game’s review', () => {
    put([a], replays);
    const page = renderToStaticMarkup(<ProfilePage sub="moves" />);
    expect(page).toMatch(/role="tab"[^>]*aria-selected="true"[^>]*>Your costly moves/);
    expect(page).toContain('By kind of move');
    const rev = renderToStaticMarkup(<ReviewResult rec={a} replay={replays[0]!} frames={null} costlyLink />);
    expect(rev).toContain(`<a href="#/profile/moves">${ALL_COSTLY_MOVES}</a>`);
    // not for an imported file or a review opened from that page
    expect(renderToStaticMarkup(<ReviewResult rec={a} replay={replays[0]!} frames={null} />)).not.toContain('#/profile/moves');
    // opened at a move: that move is shown first
    const at = renderToStaticMarkup(<ReviewResult rec={a} replay={replays[0]!} frames={null} at={1} />);
    expect(at).toMatch(/data-seq="1" class="gr-row me on"/);
  });
});
