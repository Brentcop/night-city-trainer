// Your costly moves across your stored Game reviews (docs/REVIEW_2026-12-01.md row 5), for Profile → Your costly moves.
// Pure: the page hands in the stored reviews (src/lib/gameReviewStore.ts loadStoredReviews) and the practice replays they
// review (src/lib/practiceReplays.ts); nothing is written and nothing leaves the browser, and it is never part of a shared
// profile (src/lib/profileShare.ts builds its public sections without it; tests/costly-moves.test.tsx).
//
// What the review supports, and so all this gives: only your Mistakes and Blunders that the check to the end kept
// (src/lib/gameReview.ts toEndVerdict; one it did not keep is rated 'nocost', "No cost found") mean a cost in win chance,
// so only those are listed, each with what moves of its band cost on average (src/lib/ratingCost.ts, through
// reviewWords.ts costTagOf in the page). The counts are counts: never a summed or ranked cost, never which kind of move
// costs most (REVIEW_2026-12-01 R4: too few to rank), and the kinds come in one fixed order.
//
// Your seat is the record's own `me` (src/sim/gameReviewRun.ts: the replay's online seat, else 0, as the review screen
// shows it). Only reviews rated under the current rules (REVIEW_RULES) and measured as reviews are now (measuredAsNow)
// count; the others are returned apart (`older`), to be opened and rated again, never mixed in. Games imported from
// cyberpunk-tcg-sim.online (src/lib/importedGames.ts, Profile → Game history) count too, once reviewed: their reviews
// rate your seat only, and they are your games against people. A review of other answers
// than its kept replay (the game was finished again after Undo) is left out: it is not that game any more.
import { counts, measuredAsNow, type GameReviewRecord, type ReviewMove } from './gameReview';
import { currentRules, reviewMatches } from './gameReviewStore';
import { moveName } from './reviewWords';
import type { PlayerId } from '../engine/types';
import type { PracticeReplay } from './practiceReplays';
import type { ImportedGame } from './importedGames';

/** The kinds a move is counted under, from the review's categories (ReviewMove.cat), in a fixed order (never ranked). */
export const MOVE_KINDS = ['play a card', 'call or go solo', 'use an ability', 'attack the Gigs', 'attack a Unit', 'sell', 'end turn', 'reaction or block', 'Gig choice'] as const;
export type MoveKind = (typeof MOVE_KINDS)[number];

/** A move's kind from the review's category (src/ai/reviewer.ts Category); null for one not counted (the mulligan). */
export function kindOf(cat: string): MoveKind | null {
  switch (cat) {
    case 'unit':
    case 'program':
    case 'gear':
      return 'play a card';
    case 'call':
    case 'go solo':
      return 'call or go solo';
    case 'activate':
      return 'use an ability';
    case 'attack gigs':
      return 'attack the Gigs';
    case 'attack unit':
      return 'attack a Unit';
    case 'sell':
      return 'sell';
    case 'end turn':
      return 'end turn';
    case 'block':
    case 'no reaction':
    case 'react: call':
    case 'react: program':
    case 'react: ability':
      return 'reaction or block';
    case 'gig dice':
      return 'Gig choice';
    default:
      return null;
  }
}

/** A reviewed game as the page names it. */
export interface ReviewedGame {
  /** the review's and the practice replay's id */
  id: string;
  /** your deck and the rival's, from the kept replay; null when the replay is no longer kept */
  mine: string | null;
  theirs: string | null;
  /** when the game was recorded (the replay's date), else when it was reviewed */
  date: string;
  result: 'win' | 'loss' | 'draw' | 'unfinished';
  /** your seat went first */
  onPlay: boolean;
  /** the game's replay is still kept, so its review can be opened */
  canOpen: boolean;
  /** the game's turns, for the review's progress bar */
  turns: number;
  /** a game imported from cyberpunk-tcg-sim.online (its review opens from src/lib/importedGames.ts, not a practice replay) */
  imported: boolean;
  /** the day it was played (YYYY-MM-DD) as the imported file gives it; absent for a practice game */
  day?: string;
}

/** One of your kept Mistakes and Blunders. */
export interface CostlyMove {
  game: ReviewedGame;
  /** the move's place in its review (ReviewMove.seq): the review opens at it */
  seq: number;
  turn: number;
  /** the move made and the better one, by the names the board shows */
  chosen: string;
  better: string | null;
  r: 'mistake' | 'blunder';
  src: ReviewMove['src'];
  kind: MoveKind | null;
}

/** A reviewed game with costly moves of yours, in play order. */
export interface GameMoves {
  game: ReviewedGame;
  moves: CostlyMove[];
}

/** Your costly moves of one kind beside your rated moves of that kind (counted toward accuracy). */
export interface KindRow {
  kind: MoveKind;
  mistakes: number;
  blunders: number;
  rated: number;
}

export interface CostlyMoves {
  /** reviews counted: rated under the current rules and measured as reviews are now */
  games: number;
  /** reviews kept from older rules or measured another way: not counted until opened and rated again; newest first */
  older: ReviewedGame[];
  /** your kept Mistakes and Blunders, in all */
  total: number;
  /** the reviewed games with any, newest first, each game's moves in play order */
  byGame: GameMoves[];
  /** your Mistakes and Blunders that were played on to the end and found to cost nothing (No cost found) */
  noCost: number;
  /** every kind, in MOVE_KINDS order */
  byKind: KindRow[];
}

const isKept = (m: ReviewMove): m is ReviewMove & { r: 'mistake' | 'blunder' } => m.r === 'mistake' || m.r === 'blunder';

const resultOf = (rec: GameReviewRecord, replay: PracticeReplay | undefined): ReviewedGame['result'] => {
  if (replay) return replay.result;
  const w = rec.winner;
  return w === null ? 'unfinished' : w === 'tie' ? 'draw' : w === rec.me ? 'win' : 'loss';
};

function gameOf(rec: GameReviewRecord, replay: PracticeReplay | undefined): ReviewedGame {
  const me = rec.me;
  return {
    id: rec.id,
    mine: replay ? replay.decks[me].name : null,
    theirs: replay ? replay.decks[(1 - me) as PlayerId].name : null,
    date: replay?.date ?? rec.made,
    result: resultOf(rec, replay),
    onPlay: rec.first === me,
    canOpen: !!replay,
    turns: rec.turns,
    imported: false,
  };
}

/** The fields of an imported game this reads (src/lib/importedGames.ts). */
export type ImportedReviewed = Pick<ImportedGame, 'id' | 'review' | 'deck' | 'day' | 'imported' | 'result' | 'turns'>;

/** The rival of an imported game, whose deck the file does not give. */
export const IMPORTED_RIVAL = 'a rival on cyberpunk-tcg-sim.online';

function importedGameOf(g: ImportedReviewed, rec: GameReviewRecord): ReviewedGame {
  return {
    id: g.id,
    mine: g.deck,
    theirs: IMPORTED_RIVAL,
    // sorted with the practice games by when it was played (noon UTC of that day), else when it was imported
    date: g.day ? `${g.day}T12:00:00.000Z` : g.imported,
    result: g.result,
    onPlay: rec.first === rec.me,
    canOpen: true,
    turns: g.turns,
    imported: true,
    ...(g.day ? { day: g.day } : {}),
  };
}

const newestFirst = (a: ReviewedGame, b: ReviewedGame) => (a.date === b.date ? (a.id < b.id ? 1 : a.id > b.id ? -1 : 0) : a.date < b.date ? 1 : -1);

/** Your costly moves in `reviews` (the stored records) and in the reviewed games of `imported`, for your own seat only. */
export function costlyMoves(reviews: readonly GameReviewRecord[], replays: readonly PracticeReplay[], imported: readonly ImportedReviewed[] = []): CostlyMoves {
  const byId = new Map(replays.map((r) => [r.id, r]));
  const kinds = new Map<MoveKind, KindRow>(MOVE_KINDS.map((k) => [k, { kind: k, mistakes: 0, blunders: 0, rated: 0 }]));
  const byGame: GameMoves[] = [];
  const older: ReviewedGame[] = [];
  let games = 0;
  let total = 0;
  let noCost = 0;
  const reviewed: [GameReviewRecord, ReviewedGame][] = [];
  for (const rec of reviews) {
    const replay = byId.get(rec.id);
    // a review of other answers than the kept replay is not that game any more
    if (replay && !reviewMatches(rec, replay.choices)) continue;
    reviewed.push([rec, gameOf(rec, replay)]);
  }
  // an imported game counts once it has been reviewed
  for (const g of imported) if (g.review) reviewed.push([g.review, importedGameOf(g, g.review)]);
  for (const [rec, game] of reviewed) {
    if (!currentRules(rec) || !measuredAsNow(rec)) {
      older.push(game);
      continue;
    }
    games++;
    const moves: CostlyMove[] = [];
    for (const m of [...rec.moves].sort((a, b) => a.seq - b.seq)) {
      if (m.p !== rec.me) continue;
      if (m.r === 'nocost') noCost++;
      if (!counts(m.r)) continue;
      const kind = kindOf(m.cat);
      const row = kind ? kinds.get(kind)! : null;
      if (row) row.rated++;
      if (!isKept(m)) continue;
      if (row) row[m.r === 'mistake' ? 'mistakes' : 'blunders']++;
      moves.push({ game, seq: m.seq, turn: m.turn, chosen: moveName(m), better: m.best !== undefined ? moveName({ cat: m.cat, chosen: m.best }) : null, r: m.r, src: m.src, kind });
    }
    total += moves.length;
    if (moves.length) byGame.push({ game, moves });
  }
  byGame.sort((a, b) => newestFirst(a.game, b.game));
  older.sort(newestFirst);
  return { games, older, total, byGame, noCost, byKind: [...kinds.values()] };
}

/** Costly moves per reviewed game, to one decimal ("1.5"); "0" with no game. A count, never a cost. */
export const perGame = (c: Pick<CostlyMoves, 'games' | 'total'>) => (c.games ? (Math.round((10 * c.total) / c.games) / 10).toString() : '0');
