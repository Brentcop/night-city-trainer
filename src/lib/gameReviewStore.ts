// Stored Game reviews (src/lib/gameReview.ts), per browser, beside the practice replays they review: the finished
// review, so reopening it is instant, and before that the coach's grades from play (kept at game over, so a review run
// later from the Profile shows each beside the review's rating of the same move, for reference; since 2026-11-25 the
// review rates your moves by its own play-outs, as the rival's). Keyed by the replay's id, newest last, capped like the replays. Versioned
// (`nct.gameReviews.v1`, records carry `schema`, and `rules`: a review made under other rating rules than REVIEW_RULES is
// rated again from the measurements kept with it (rerateRecord) when it can be, else handed back as `stale`, to be run
// again; one measured another way, `measure` / `rollouts` / `confirm` / `looks` / `hard` / `toEnd`, or with other bots, `simVersion` (absent: before
// 2026-11-25, version 9), is always stale); an unreadable entry is dropped, never thrown.
import { measuredAsNow, REVIEW_KIND, REVIEW_RULES, REVIEW_SCHEMA, RATINGS, rerateRecord, reviewCounts, type CoachRating, type GameReviewRecord, type KeptMeasure, type Rating, type ReviewMove } from './gameReview';
import { annotateReview } from './practiceLog';

export const GAME_REVIEWS_KEY = 'nct.gameReviews.v1';
const MAX = 25;

export interface StoredReviewEntry {
  id: string;
  /** your moves the coach graded during play */
  coach?: CoachRating[];
  review?: GameReviewRecord;
}

const isNum = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x);
const RATING_SET = new Set<string>([...RATINGS, 'forced', 'unclear', 'unrated', 'nocost']);
const VERDICTS = new Set(['agree', 'best', 'close', 'inaccuracy', 'mistake']);

function isCoachRating(x: unknown): x is CoachRating {
  const c = x as CoachRating | null;
  return (
    !!c &&
    typeof c === 'object' &&
    isNum(c.at) &&
    isNum(c.turn) &&
    isNum(c.chose) &&
    isNum(c.coach) &&
    typeof c.chosen === 'string' &&
    typeof c.best === 'string' &&
    typeof c.why === 'string' &&
    VERDICTS.has(c.verdict) &&
    isNum(c.gap) &&
    (c.se === undefined || isNum(c.se)) &&
    Array.isArray(c.alts) &&
    c.alts.every((a) => Array.isArray(a) && isNum(a[0]) && isNum(a[1]) && (a[2] === null || isNum(a[2]))) &&
    (c.unclear === undefined || c.unclear === true) &&
    (c.confirmed === undefined || (Number.isInteger(c.confirmed) && c.confirmed > 0))
  );
}

function isMove(x: unknown): boolean {
  const m = x as Record<string, unknown> | null;
  return (
    !!m &&
    typeof m === 'object' &&
    isNum(m.seq) &&
    (m.p === 0 || m.p === 1) &&
    isNum(m.at) &&
    isNum(m.turn) &&
    typeof m.cat === 'string' &&
    typeof m.chosen === 'string' &&
    (m.best === undefined || typeof m.best === 'string') &&
    RATING_SET.has(m.r as Rating) &&
    (m.gap === null || isNum(m.gap)) &&
    (m.raw === undefined || isNum(m.raw)) &&
    (m.se === undefined || isNum(m.se)) &&
    (m.src === 'coach' || m.src === 'oracle') &&
    (m.why === undefined || typeof m.why === 'string')
  );
}

/** A decision the review could not measure (GameReviewRecord.failed). */
function isFailed(x: unknown): boolean {
  const f = x as Record<string, unknown> | null;
  return !!f && typeof f === 'object' && isNum(f.seq) && (f.p === 0 || f.p === 1) && isNum(f.at) && isNum(f.turn) && typeof f.cat === 'string' && typeof f.chosen === 'string' && typeof f.why === 'string';
}

const isInt = (x: unknown): x is number => Number.isInteger(x);
const ints = (x: unknown, n?: number) => Array.isArray(x) && (n === undefined || x.length === n) && x.every(isInt);
/** A pass [gap, SE ×100 or null]: the gap in points (≥ 0), the SE a whole number (KeptMeasure). */
const isPass = (x: unknown) => Array.isArray(x) && x.length === 2 && isNum(x[0]) && x[0] >= 0 && (x[1] === null || (isInt(x[1]) && x[1] >= 0));
/** A confirmation: a pass, then (since REVIEW_MEASURE 9) the worlds it stopped at, a whole number above 0. */
const isConfirmPass = (x: unknown) => Array.isArray(x) && (x.length === 2 || (x.length === 3 && isInt(x[2]) && x[2] > 0)) && isPass(x.slice(0, 2));

/**
 * A check to the end [won ×2 by the better move, by the move made, worlds, SE ×100], and for one stopped early (since
 * REVIEW_MEASURE 9) the verdict it settled on (0 kept, 1 no cost, 2 decided): whole numbers, the games within the worlds.
 */
const isToEnd = (x: unknown) => {
  if (!ints(x) || ((x as number[]).length !== 4 && (x as number[]).length !== 5)) return false;
  const [b, m, n, se, v] = x as number[];
  return n! > 0 && b! >= 0 && m! >= 0 && b! <= 2 * n! && m! <= 2 * n! && se! >= 0 && (v === undefined || (v >= 0 && v <= 2));
};

/** A stored win-chance line (GameReviewRecord.chance): whole numbers, turns rising, each score within the worlds. */
function isChance(x: unknown): boolean {
  const c = x as { n?: unknown; p?: unknown } | null;
  if (!c || typeof c !== 'object' || !isInt(c.n) || (c.n as number) <= 0 || !Array.isArray(c.p) || c.p.length > 1000) return false;
  const n = c.n as number;
  let last = -1;
  for (const q of c.p as unknown[]) {
    if (!ints(q, 2)) return false;
    const [t, w] = q as number[];
    if (t! <= last || t! < 0 || w! < 0 || w! > 2 * n) return false;
    last = t!;
  }
  return true;
}

/** A move's kept measurements are readable for its kind (oracle or coach); anything else is dropped, never trusted. */
function isKept(x: unknown, src: ReviewMove['src']): x is KeptMeasure {
  const k = x as Record<string, unknown> | null;
  if (!k || typeof k !== 'object' || Array.isArray(k)) return false;
  if (src === 'coach') return Object.keys(k).every((f) => f === 's') && (k.s === undefined || ints(k.s, 2));
  return (
    Object.keys(k).every((f) => f === 'f' || f === 'c' || f === 'h' || f === 'b' || f === 'o' || f === 's' || f === 'e') &&
    isPass(k.f) &&
    (k.c === undefined || isConfirmPass(k.c)) &&
    (k.h === undefined || isPass(k.h)) &&
    (k.b === undefined || (isInt(k.b) && k.b >= 0 && k.b < 32)) &&
    (k.o === undefined || (ints(k.o) && (k.o as number[]).length % 2 === 0)) &&
    (k.s === undefined || ints(k.s, 3)) &&
    (k.e === undefined || isToEnd(k.e))
  );
}

/** The coach's grade kept beside a move (ReviewMove.said), readable. */
function isSaid(x: unknown): boolean {
  const s = x as Record<string, unknown> | null;
  return !!s && typeof s === 'object' && VERDICTS.has(s.v as string) && isNum(s.gap) && (s.se === undefined || isNum(s.se)) && (s.best === undefined || typeof s.best === 'string') && typeof s.why === 'string' && (s.unclear === undefined || s.unclear === true) && (s.confirmed === undefined || (Number.isInteger(s.confirmed) && (s.confirmed as number) > 0));
}

/**
 * The moves with any unreadable kept measurements left out (the move stays; it just cannot be rated again from
 * storage), and an unreadable coach grade beside a move left out (the move stays; the reference is not shown).
 */
function readableMoves(moves: ReviewMove[]): ReviewMove[] {
  const ok = (m: ReviewMove) => (m.ms === undefined || isKept(m.ms, m.src)) && (m.said === undefined || isSaid(m.said));
  if (moves.every(ok)) return moves;
  return moves.map((m) => {
    if (ok(m)) return m;
    const { ms, said, ...rest } = m;
    return { ...rest, ...(ms !== undefined && isKept(ms, m.src) ? { ms } : {}), ...(said !== undefined && isSaid(said) ? { said } : {}) };
  });
}

const isAnswers = (x: unknown) => {
  const a = x as { choices?: unknown; pay?: unknown; order?: unknown; endTurn?: unknown } | null;
  return !!a && Array.isArray(a.choices) && a.choices.every((c) => Array.isArray(c) && c.every(isNum)) && typeof a.pay === 'boolean' && typeof a.order === 'boolean' && (a.endTurn === undefined || typeof a.endTurn === 'boolean');
};

/** A stored review read back, or null when it is not one this version reads (another kind, a newer schema, incomplete). */
export function asReviewRecord(x: unknown): GameReviewRecord | null {
  const r = x as GameReviewRecord | null;
  if (!r || typeof r !== 'object' || r.kind !== REVIEW_KIND || r.schema !== REVIEW_SCHEMA) return null;
  const ok =
    (r.rules === undefined || isNum(r.rules)) &&
    // how it was measured: unreadable, the review cannot be placed, so it is not read at all
    (r.measure === undefined || isInt(r.measure)) &&
    (r.confirm === undefined || (isInt(r.confirm) && r.confirm >= 0)) &&
    (r.looks === undefined || (Array.isArray(r.looks) && r.looks.length <= 64 && r.looks.every((n, i) => isInt(n) && n > 0 && (i === 0 || n > r.looks![i - 1]!)))) &&
    (r.hard === undefined || (isInt(r.hard) && r.hard >= 0)) &&
    (r.toEnd === undefined || (isInt(r.toEnd) && r.toEnd >= 0)) &&
    // the win-chance line: worlds, and each point [turns played, seat 0's score ×2] within them (absent: not worked out)
    (r.chance === undefined || isChance(r.chance)) &&
    (r.rerated === undefined || isNum(r.rerated)) &&
    // the simulator version that measured it, and the game's own when another (absent in reviews stored before 2026-11-25)
    (r.simVersion === undefined || (isInt(r.simVersion) && r.simVersion > 0)) &&
    (r.gameSimVersion === undefined || (isInt(r.gameSimVersion) && r.gameSimVersion > 0)) &&
    typeof r.id === 'string' &&
    typeof r.made === 'string' &&
    isNum(r.rollouts) &&
    isNum(r.oracleSeed) &&
    Array.isArray(r.names) &&
    r.names.length === 2 &&
    r.names.every((n) => typeof n === 'string') &&
    (r.winner === null || r.winner === 'tie' || r.winner === 0 || r.winner === 1) &&
    typeof r.reason === 'string' &&
    isNum(r.turns) &&
    (r.first === 0 || r.first === 1) &&
    (r.me === 0 || r.me === 1) &&
    Array.isArray(r.timeline) &&
    r.timeline.every((t) => Array.isArray(t) && t.length === 2 && isNum(t[0]) && isNum(t[1])) &&
    Array.isArray(r.moves) &&
    r.moves.every(isMove) &&
    Array.isArray(r.forced) &&
    r.forced.length === 2 &&
    r.forced.every(isNum) &&
    (r.failed === undefined || (Array.isArray(r.failed) && r.failed.every(isFailed))) &&
    (r.answers === undefined || (Array.isArray(r.answers) && r.answers.length === 2 && r.answers.every(isAnswers))) &&
    isNum(r.ms);
  if (!ok) return null;
  const moves = readableMoves(r.moves);
  return moves === r.moves ? r : { ...r, moves };
}

/** Parse the stored list, keeping the readable parts of each entry (never throws). */
export function parseGameReviews(raw: string | null): StoredReviewEntry[] {
  if (!raw) return [];
  try {
    const v: unknown = JSON.parse(raw);
    if (!Array.isArray(v)) return [];
    const out: StoredReviewEntry[] = [];
    for (const x of v) {
      const e = x as { id?: unknown; coach?: unknown; review?: unknown } | null;
      if (!e || typeof e !== 'object' || typeof e.id !== 'string') continue;
      const coach = Array.isArray(e.coach) && e.coach.every(isCoachRating) ? (e.coach as CoachRating[]) : undefined;
      const review = asReviewRecord(e.review) ?? undefined;
      if (!coach && !review) continue;
      out.push({ id: e.id, ...(coach ? { coach } : {}), ...(review ? { review } : {}) });
    }
    return out;
  } catch {
    return [];
  }
}

/** Every stored review, readable ones only (Profile → Your costly moves reads them; src/lib/costlyMoves.ts). Read only. */
export function loadStoredReviews(): GameReviewRecord[] {
  return loadAll().flatMap((e) => (e.review ? [e.review] : []));
}

function loadAll(): StoredReviewEntry[] {
  try {
    return parseGameReviews(localStorage.getItem(GAME_REVIEWS_KEY));
  } catch {
    return [];
  }
}

function update(id: string, f: (e: StoredReviewEntry) => StoredReviewEntry) {
  try {
    const all = loadAll();
    const at = all.findIndex((e) => e.id === id);
    const next = f(at >= 0 ? all[at]! : { id });
    if (at >= 0) all.splice(at, 1);
    all.push(next);
    localStorage.setItem(GAME_REVIEWS_KEY, JSON.stringify(all.slice(-MAX)));
  } catch {
    /* storage full or blocked: the review still shows, it is just not kept */
  }
}

/**
 * A stored review still describes the game when your recorded answers are the ones it replayed (a game finished again
 * after Undo keeps its id but not its answers). A review with no answers kept cannot be checked and is not trusted.
 */
export function reviewMatches(rec: GameReviewRecord, choices: readonly (readonly number[])[]): boolean {
  const mine = rec.answers?.[rec.me]?.choices;
  return !!mine && mine.length === choices.length && mine.every((c, i) => c.length === choices[i]!.length && c.every((x, k) => x === choices[i]![k]));
}

/** The review was made under the current rating rules (an older one shows old ratings: run it again). */
export const currentRules = (rec: GameReviewRecord) => (rec.rules ?? 1) === REVIEW_RULES;

/** What loadGameReview hands back: the entry, with a review to show, or one to run again. */
export interface LoadedReview extends StoredReviewEntry {
  /** a review that cannot be shown as current: run it again (if the game can't be replayed, it is shown as it was) */
  stale?: GameReviewRecord;
  /**
   * `review` was rated again just now from the measurements kept with it (other rules) and is not stored yet: keep it
   * with keepReview, outside render (the review screen does it in an effect)
   */
  reratedNow?: true;
}

/**
 * The stored entry of a game, if any; a review of other answers than `choices` (the game was replayed after Undo) is left
 * out. Read only: it never writes. A review of the same answers made under other rating rules is rated again from the
 * measurements kept with it (rerateRecord) and comes back as `review` with `reratedNow`; when it can't be (stored before
 * the measurements were kept, a move the current rules confirm that was not confirmed, a move rated by the coach's grade
 * as reviews stored before 2026-11-25 were), or when it
 * was measured another way than reviews are measured now (measuredAsNow), it comes back as `stale`, not `review`: run the
 * review again.
 */
export function loadGameReview(id: string, choices?: readonly (readonly number[])[]): LoadedReview | null {
  const e = loadAll().find((x) => x.id === id) ?? null;
  if (!e || !e.review) return e;
  const { review, ...rest } = e;
  if (choices && !reviewMatches(review, choices)) return rest.coach ? rest : null;
  if (!measuredAsNow(review)) return { ...rest, stale: review };
  if (currentRules(review)) return e;
  const again = rerateRecord(review);
  return again.ok ? { ...rest, review: again.rec, reratedNow: true } : { ...rest, stale: review };
}

/**
 * Keep a review of your own game and its counts in the practice log (the Profile's history), together, so the two never
 * disagree: after a review is run, and after one is rated again from storage.
 */
export function keepReview(rec: GameReviewRecord, coach?: readonly CoachRating[]) {
  saveGameReview(rec, coach);
  annotateReview(rec.id, reviewCounts(rec));
}

/** Keep the coach's grades of a finished game. A finished review of the same answers is kept; one of other answers is dropped. */
export function saveCoachRatings(id: string, coach: CoachRating[], choices: readonly (readonly number[])[]) {
  update(id, (e) => (e.review && reviewMatches(e.review, choices) ? e : { id, ...(coach.length ? { coach } : {}) }));
}

/** Keep a finished review, with the coach's grades from play it shows beside your moves. */
export function saveGameReview(rec: GameReviewRecord, coach?: readonly CoachRating[]) {
  update(rec.id, (e) => {
    const keep = coach?.length ? [...coach] : e.coach;
    return { id: rec.id, ...(keep?.length ? { coach: keep } : {}), review: rec };
  });
}

export function clearGameReviews() {
  try {
    localStorage.removeItem(GAME_REVIEWS_KEY);
  } catch {
    /* ignore */
  }
}
