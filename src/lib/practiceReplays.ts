// Replayable records of practice games (seeds + every human choice, and since 2026-11-25 every bot answer), so a
// finished game can be reviewed later, on a later simulator version too when the bot's answers are kept.
// Kept per browser (localStorage), newest last, capped. Never required for the app to work.
import type { DecisionRecord } from '../engine/telemetry';
import type { DeckList, PlayerId } from '../engine/types';
import type { PracticeReviewSpec, PvpReplay, ReplayPosition, ReviewRequest } from '../sim/practiceReview';
import { toTourneyMark, type MultiDayMark, type TourneyMark } from './practiceLog';
import { isAnswerList, replayVersionProblem } from './practiceVerdict';
import { isStateHash } from './stateHash';

export { replayVersionProblem };

export type { PvpReplay };

export interface PracticeReplay {
  id: string;
  date: string;
  decks: [DeckList, DeckList];
  seed: number;
  first?: PlayerId;
  botLevel: string;
  botSeed: number;
  choices: number[][];
  /**
   * The human chose payment sources (the choices include 'pay' answers). Replays saved before payment choices existed
   * lack it, and must be replayed with automatic payment to line up.
   */
  payChoice?: boolean;
  /**
   * The human chose the order of their own pending effects (the choices include 'order' answers). Replays saved before
   * that existed lack it, and must be replayed with first-in-first-out resolution to line up.
   */
  orderChoice?: boolean;
  /**
   * You ended each turn with End turn even when nothing else was left (the choices include that 'action' answer). Absent:
   * the turn ended by itself then (games played before this existed, or with the automatic setting).
   */
  endTurnClick?: boolean;
  result: 'win' | 'loss' | 'draw';
  /** how many times Undo was used (the recorded choices are the final line of play) */
  undos?: number;
  /**
   * You conceded (result 'loss'): the recorded choices stop at the position you conceded from, so a re-simulation
   * that runs past them is no longer your game.
   */
  conceded?: boolean;
  /**
   * A game against another player online (src/net/), not a bot (botLevel 'pvp'): your seat in the engine's numbering
   * (`choices` are that seat's answers), the rival's name and answers, and whether the rival conceded or the game was
   * abandoned (a draw). Never part of the bots' or the sims' data.
   */
  pvp?: PvpReplay;
  /** a multi-day game (src/lib/multiDay.ts, src/net/corr.ts): its length, finished late or ended on time */
  multiDay?: MultiDayMark;
  /** a game you played in a tournament (src/lib/playedEvent.ts): which event, match and game */
  tourney?: TourneyMark;
  /**
   * The bots' and rules engine's version the game was played with (SIM_VERSION): the Game review replays a game from
   * another version only when both seats' answers (`botChoices`, or an online game's) and `position` are kept, else it
   * refuses it. Absent in records made before it: replayed strictly, refused if it no longer fits.
   */
  simVersion?: number;
  /** how many turns the game lasted (checked by the Game review's replay); absent in older records */
  turns?: number;
  /**
   * The position the game reached, which the Game review's replay must reach too (src/sim/practiceReview.ts
   * ReplayPosition): the final state of a game played to its end (no `at`), or, for a game the session ended (you
   * conceded, a multi-day game closed on time), the state at your decision after `at` of your answers. Absent in older
   * records, in online games that ended off the board, and when you conceded before being asked anything: not checked.
   */
  position?: ReplayPosition;
  /**
   * The bot seat's answers, in order (every decision the bot was asked; it never chooses payments or effect order), so
   * the record replays with no bot: only the rules engine and the card scripts, guarded by `position`. A game recorded
   * with them can be reviewed and watched on a later simulator version (src/lib/practiceVerdict.ts
   * replayedFromOtherVersion). Absent in records made before 2026-11-25 (the bot plays itself again) and in online games
   * (`pvp.rivalChoices` holds the rival's). Read strictly (isAnswerList).
   */
  botChoices?: number[][];
  /** Decision telemetry for the human seat (D28): every decision recorded during the game, for analysis. Never on pvp games (privacy). */
  decisions?: DecisionRecord[];
}

export const REPLAYS_KEY = 'nct.practiceReplays.v1';
const KEY = REPLAYS_KEY;
const MAX = 25;

const isStrArr = (x: unknown): x is string[] => Array.isArray(x) && x.every((s) => typeof s === 'string');
const isChoices = (x: unknown): x is number[][] => Array.isArray(x) && x.every((c) => Array.isArray(c) && c.every((i) => typeof i === 'number'));
const isPvp = (x: unknown): x is PvpReplay => {
  const p = x as PvpReplay | null;
  return (
    !!p &&
    typeof p === 'object' &&
    typeof p.rival === 'string' &&
    (p.seat === 0 || p.seat === 1) &&
    isChoices(p.rivalChoices) &&
    (p.rivalConceded === undefined || typeof p.rivalConceded === 'boolean') &&
    (p.rivalEndTurnClick === undefined || typeof p.rivalEndTurnClick === 'boolean') &&
    (p.abandoned === undefined || typeof p.abandoned === 'boolean') &&
    (p.timedOut === undefined || p.timedOut === 0 || p.timedOut === 1)
  );
};
const isDeck = (x: unknown): x is DeckList => {
  const d = x as DeckList | null;
  return !!d && typeof d === 'object' && typeof d.name === 'string' && isStrArr(d.legends) && isStrArr(d.main) && (d.sideboard === undefined || isStrArr(d.sideboard));
};

/** A recorded position: a state hash, and `at` (when present) one of the record's answer counts. */
const isPosition = (x: unknown, answers: number): x is ReplayPosition => {
  const p = x as ReplayPosition | null;
  return !!p && typeof p === 'object' && !Array.isArray(p) && isStateHash(p.hash) && (p.at === undefined || (Number.isInteger(p.at) && p.at >= 0 && p.at <= answers));
};

/** True if a stored value has everything a review needs to re-simulate the game. */
function isReplay(x: unknown): x is PracticeReplay {
  const r = x as PracticeReplay | null;
  return (
    !!r &&
    typeof r === 'object' &&
    typeof r.id === 'string' &&
    typeof r.date === 'string' &&
    Array.isArray(r.decks) &&
    r.decks.length === 2 &&
    r.decks.every(isDeck) &&
    typeof r.seed === 'number' &&
    (r.first === undefined || r.first === 0 || r.first === 1) &&
    typeof r.botLevel === 'string' &&
    typeof r.botSeed === 'number' &&
    isChoices(r.choices) &&
    (r.pvp === undefined || isPvp(r.pvp)) &&
    // the bot's answers: whole option indices, capped; never beside an online game's (whose rival is a person)
    (r.botChoices === undefined || (r.pvp === undefined && isAnswerList(r.botChoices))) &&
    (r.payChoice === undefined || typeof r.payChoice === 'boolean') &&
    (r.orderChoice === undefined || typeof r.orderChoice === 'boolean') &&
    (r.endTurnClick === undefined || typeof r.endTurnClick === 'boolean') &&
    (r.conceded === undefined || typeof r.conceded === 'boolean') &&
    (r.simVersion === undefined || (typeof r.simVersion === 'number' && Number.isInteger(r.simVersion))) &&
    (r.turns === undefined || (typeof r.turns === 'number' && Number.isInteger(r.turns))) &&
    (r.position === undefined || isPosition(r.position, r.choices.length)) &&
    (r.tourney === undefined || toTourneyMark(r.tourney) !== null) &&
    (r.result === 'win' || r.result === 'loss' || r.result === 'draw')
  );
}

const withSideboards = (r: PracticeReplay): PracticeReplay => ({ ...r, decks: [{ ...r.decks[0], sideboard: r.decks[0].sideboard ?? [] }, { ...r.decks[1], sideboard: r.decks[1].sideboard ?? [] }] });

/** Parse stored replays, keeping only complete ones (never throws). */
export function parseReplays(raw: string | null): PracticeReplay[] {
  if (!raw) return [];
  try {
    const v: unknown = JSON.parse(raw);
    if (!Array.isArray(v)) return [];
    return v.filter(isReplay).map(withSideboards);
  } catch {
    return [];
  }
}

/** One replay record read back from elsewhere (an exported file, src/lib/coachedReplay.ts), or null when incomplete. */
export function asReplay(x: unknown): PracticeReplay | null {
  return isReplay(x) ? withSideboards(x) : null;
}

export function loadReplays(): PracticeReplay[] {
  try {
    return parseReplays(localStorage.getItem(KEY));
  } catch {
    return [];
  }
}
/** Keep a replay (replacing one with the same id); false when this browser refused to store it (full or blocked). */
export function saveReplay(r: PracticeReplay): boolean {
  try {
    const all = loadReplays().filter((x) => x.id !== r.id);
    const { decisions: _, ...stored } = r;
    all.push(stored as PracticeReplay);
    localStorage.setItem(KEY, JSON.stringify(all.slice(-MAX)));
    return true;
  } catch {
    return false;
  }
}

/** Remove every recorded replay (the practice log is cleared apart: src/lib/practiceLog.ts clearPractice). */
export function clearReplays() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* ignore */
  }
}

/** The seat you played (0 unless an online game put you in seat 1). */
export const mySeat = (r: PracticeReplay): PlayerId => r.pvp?.seat ?? 0;

/** The result a review's re-simulation should reproduce (a conceded game's re-simulation ends at the concession). */
export const reviewExpect = (r: PracticeReplay): 0 | 1 | 'tie' => {
  const me = mySeat(r);
  return r.result === 'win' ? me : r.result === 'loss' ? ((1 - me) as PlayerId) : 'tie';
};

/**
 * An online game's ending as the replay carries it. A multi-day game won on time before `timedOut` was recorded says
 * only that a clock ran out: whose follows from the result.
 */
function pvpOf(r: PracticeReplay & { pvp: PvpReplay }): PvpReplay {
  const v = { ...r.pvp };
  if (v.timedOut === undefined && r.multiDay?.timedOut && !r.conceded && !v.rivalConceded && !v.abandoned && r.result !== 'draw') v.timedOut = r.result === 'win' ? ((1 - v.seat) as PlayerId) : v.seat;
  return v;
}

/**
 * What the reviewers need to re-simulate a recorded practice game (your seat replays your answers), with what the replay
 * must reproduce: the result, the number of turns when known (`turns`: the caller's, for records without their own), and
 * the simulator version it was recorded with.
 */
export function practiceSpec(r: PracticeReplay, turns?: number): PracticeReviewSpec {
  const t = r.turns ?? turns;
  return {
    decks: r.decks,
    seed: r.seed,
    first: r.first,
    botLevel: r.botLevel,
    botSeed: r.botSeed,
    choices: r.choices,
    ...(r.botChoices && !r.pvp ? { botChoices: r.botChoices } : {}),
    payChoice: !!r.payChoice,
    orderChoice: !!r.orderChoice,
    ...(r.endTurnClick ? { endTurnClick: true } : {}),
    conceded: !!r.conceded,
    ...(r.conceded && !r.pvp && r.multiDay?.timedOut ? { outOfTime: true } : {}),
    ...(r.pvp ? { pvp: pvpOf(r as PracticeReplay & { pvp: PvpReplay }) } : {}),
    expect: reviewExpect(r),
    ...(t !== undefined && t > 0 ? { turns: t } : {}),
    ...(r.simVersion !== undefined ? { simVersion: r.simVersion } : {}),
    ...(r.position ? { position: { hash: r.position.hash, ...(r.position.at !== undefined ? { at: r.position.at } : {}) } } : {}),
  };
}

/** Review request for a recorded practice game (your decisions only, with the coach's view of each; a conceded game ends where you conceded). */
export function practiceRequest(r: PracticeReplay, turns?: number): ReviewRequest {
  // the Game review's screen (src/lib/gameReview.ts GAME_REVIEW_ROLLOUTS, written out so this light module does not load
  // the review's rules; tests/game-review-rerate.test.tsx holds them equal): your seat's worlds are then the review's
  return { kind: 'practice', ...practiceSpec(r, turns), rollouts: 6, withCoach: true };
}
