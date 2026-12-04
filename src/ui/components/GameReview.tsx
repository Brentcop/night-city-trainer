// The Game review of a finished practice game: a rating for every decision (src/lib/gameReview.ts), a summary per side,
// the costliest move and the win chance over the turns (WinChanceChart, since 2026-12-01 in place of the Advantage line:
// docs/REVIEW_2026-12-01.md R2; worked out after the ratings, which show first), and a move list that shows the board at each decision. The
// review runs in the review worker (src/sim/gameReviewRun.ts) with progress and a Stop button, and an own game's review
// is kept (src/lib/gameReviewStore.ts) so reopening it is instant; one made under older rating rules is run again. A
// game this code no longer replays as it was played is refused in a plain sentence (src/sim/practiceReview.ts), with
// your coach grades from play shown instead (CoachGradesFromPlay); a game from another simulator version that still
// replays (both seats' answers kept) is rated with the current bots and says so once (otherVersionText). The
// second tab, "Play-out details", is the match reviewer's view of the same game in the same rating names. The dialog is
// rendered at the document body, so the Play board's styles never reach it. A rating is never sized in Gigs on this tab:
// a costly one says what moves of its band cost in win chance (src/lib/ratingCost.ts, docs/REVIEW_2026-11-25.md row 6);
// the Gig thresholds are given once, under "What the ratings mean", and the gaps in Play-out details. Since 2026-12-01
// every Mistake and Blunder is also played on to the end of the game (docs/REVIEW_2026-12-01.md R1): one that shows no
// cost there is "No cost found", out of the costliest move, the costly lists and the counts (the progress says so while it runs).
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  BLUNDER_GIGS,
  CAP_GIGS,
  CHECK_GIGS,
  CLOSE_GIGS,
  chanceLine,
  GAME_REVIEW_CONFIRM,
  GAME_REVIEW_TO_END,
  GIG,
  isKeyMoment,
  listed,
  markedOnLine,
  MISTAKE_GIGS,
  type Rating,
  RATING_INFO,
  RATINGS,
  rivalFollowUps,
  seatSummary,
  TO_END_POINTS,
  turningName,
  turningPoint,
  type CoachRating,
  type GameReviewRecord,
  type ReviewMove,
  type SeatSummary,
} from '../../lib/gameReview';
import { currentRules, keepReview, loadGameReview } from '../../lib/gameReviewStore';
import { mySeat, practiceRequest, practiceSpec, replayVersionProblem, reviewExpect, type PracticeReplay } from '../../lib/practiceReplays';
import { otherVersionText, replayedFromOtherVersion, sessionEnding } from '../../lib/practiceVerdict';
import { reviewFrames, type ReviewFrames } from '../../lib/reviewFrames';
import {
  ACCURACY_TEXT,
  CHANCE_PENDING_TEXT,
  CHANCE_STOPPED_TEXT,
  chanceProgressText,
  costTagOf,
  explain,
  FOLLOW_TEXT,
  moveName,
  NOT_TO_END_TEXT,
  RERATED_TEXT,
  REVIEW_BASIS,
  REVIEW_RUNNING_TEXT,
  saidText,
  sameInstrumentText,
  staleText,
  toEndProgressText,
} from '../../lib/reviewWords';
import { shownLabel, verdictRating } from '../../lib/coachWords';
import { costLine } from '../../lib/ratingCost';
import type { ReviewRequest } from '../../sim/review.worker';
import { ReviewWorkerHost, useReviewHost, WAITING_TEXT } from '../reviewWorkerHost';
import { Modal } from './Modal';
import { MentionText } from './CardMention';
import { RatingPill } from './RatingPill';
import { FailedMoves, ReviewPanel } from './ReviewPanel';
import { FrameBoard } from './ReplayBoard';
import { WinChanceChart } from './WinChanceChart';
import { IfPage } from './SiteChrome';
import { useNarrow } from './board/useNarrow';

/** The link from a review, and from Play's recent reviews, to Profile → Your costly moves. */
export const ALL_COSTLY_MOVES = 'All your costly moves across reviewed games';

export { RatingPill };

/** A game to review: its replay record and your moves the coach graded during play. */
export interface GameReviewSource {
  replay: PracticeReplay;
  coach: CoachRating[];
  /** your own recorded game: keep the review, and its counts in the practice log (not for an imported file) */
  persist: boolean;
  /** how many turns the game lasted, when known (the progress bar) */
  turns?: number;
  /** open the review at this move (ReviewMove.seq), as Profile → Your costly moves does */
  at?: number;
  /** opened from Profile → Your costly moves: the review leaves out its link to that page */
  fromCostly?: true;
}

type RunState =
  /**
   * `waiting`: queued behind the other tab's review on the shared worker; `check`: Mistakes and Blunders being played on
   * to the end, [checked, to check]
   */
  | { status: 'running'; decisions: number; turn: number; waiting?: boolean; check?: [number, number] }
  | { status: 'stopped' }
  | { status: 'error'; error: string }
  /** the game can't be replayed as it was played: `why` is a plain sentence; `stale`, a review kept from older rules */
  | { status: 'refused'; why: string; stale?: GameReviewRecord }
  | { status: 'done'; rec: GameReviewRecord };

/**
 * The win-chance line after the ratings: being worked out (`k` of `n` turn ends; `n` 0 until the replay has counted them),
 * stopped (a button starts it again), or nothing to do (null: the record has its line, or none is being made).
 */
export type ChanceRun = { k: number; n: number } | 'stopped' | null;

/**
 * The stored review of an own game, or a new one run in the review worker (Stop terminates it). A stored review made
 * under older rating rules is rated again from the measurements kept with it when it can be (shown at once, then kept
 * with its counts by the effect below: the load runs during render and only reads); otherwise it is run again, and if
 * the game can't be replayed any more, it is shown as it was, with the refusal.
 */
function useGameReview(src: GameReviewSource, shared?: ReviewWorkerHost): { st: RunState; stop: () => void; start: () => void; coach: readonly CoachRating[]; chance: ChanceRun; startChance: () => void } {
  const host = useReviewHost(shared);
  const stored = useMemo(() => (src.persist ? loadGameReview(src.replay.id, src.replay.choices) : null), [src]);
  // your moves the coach graded during play: given with the game, else kept with it (shown when the review is refused)
  const coachGrades = useMemo(() => (src.coach.length ? src.coach : (stored?.coach ?? [])), [src, stored]);
  // a review rated again from storage: keep it under the current rules, and the practice log's counts with it
  useEffect(() => {
    if (stored?.reratedNow && stored.review) keepReview(stored.review);
  }, [stored]);
  // another simulator version: refused before starting a worker (a current stored review is still shown)
  const versionWhy = useMemo(() => replayVersionProblem(src.replay), [src]);
  const [st, setSt] = useState<RunState>(() =>
    stored?.review
      ? { status: 'done', rec: stored.review }
      : versionWhy
        ? { status: 'refused', why: versionWhy, ...(stored?.stale ? { stale: stored.stale } : {}) }
        : { status: 'running', decisions: 0, turn: 0 },
  );
  const cancel = useRef<(() => void) | null>(null);
  const [runs, setRuns] = useState(stored?.review || versionWhy ? 0 : 1);
  // the win-chance line: worked out after the ratings in the same job, or alone for a review kept before its line was
  // (the dialog closed while it was worked out); `phase` says what Stop stops, `shown` the record on screen
  const [chance, setChance] = useState<ChanceRun>(null);
  const phase = useRef<'ratings' | 'chance' | null>(null);
  const shown = useRef<GameReviewRecord | null>(stored?.review ?? null);
  const [chanceRuns, setChanceRuns] = useState(stored?.review && !stored.review.chance ? 1 : 0);
  useEffect(() => {
    if (!runs) return;
    const stale = stored?.stale;
    if (versionWhy) {
      setSt({ status: 'refused', why: versionWhy, ...(stale ? { stale } : {}) });
      return;
    }
    // the coach grades given now (the game just played), else the ones kept with the game: shown beside your moves
    const coach = src.coach.length ? src.coach : (stored?.coach ?? []);
    const q: ReviewRequest = { kind: 'game', job: { id: src.replay.id, spec: practiceSpec(src.replay, src.turns), coach, made: new Date().toISOString() } };
    setSt({ status: 'running', decisions: 0, turn: 0, ...(host.busy ? { waiting: true } : {}) });
    setChance(null);
    phase.current = 'ratings';
    // once the ratings are shown, an error while the line is worked out only stops the line
    const failed = (error: string) => {
      if (phase.current === 'chance') setChance('stopped');
      else setSt({ status: 'error', error });
      phase.current = null;
    };
    const off = host.run(q, {
      start: () => setSt({ status: 'running', decisions: 0, turn: 0 }),
      reply: (m) => {
        if ('progress' in m) {
          if (m.chance) setChance({ k: m.chance[0], n: m.chance[1] });
          else setSt({ status: 'running', decisions: m.progress, turn: m.turn ?? 0, ...(m.check ? { check: m.check } : {}) });
        } else if ('rated' in m) {
          // the ratings, at once: shown and kept; the line follows
          if (src.persist) keepReview(m.rated, coach);
          shown.current = m.rated;
          phase.current = 'chance';
          setSt({ status: 'done', rec: m.rated });
          setChance({ k: 0, n: 0 });
        } else if ('game' in m) {
          if (src.persist) keepReview(m.game, coach);
          shown.current = m.game;
          phase.current = null;
          setSt({ status: 'done', rec: m.game });
          setChance(null);
        } else if ('refused' in m) {
          phase.current = null;
          setSt({ status: 'refused', why: m.refused, ...(stale ? { stale } : {}) });
        } else if ('error' in m) failed(m.error);
      },
      fail: failed,
    });
    cancel.current = off;
    return () => {
      off();
      if (cancel.current === off) cancel.current = null;
    };
  }, [runs, src, stored, versionWhy, host]);
  // the line alone, for a review shown without one (kept before its line was worked out, or stopped)
  useEffect(() => {
    const rec = shown.current;
    if (!chanceRuns || !rec || rec.chance) return;
    const coach = src.coach.length ? src.coach : (stored?.coach ?? []);
    const q: ReviewRequest = { kind: 'chance', job: { id: src.replay.id, spec: practiceSpec(src.replay, src.turns), coach, made: rec.made }, rec };
    phase.current = 'chance';
    setChance({ k: 0, n: 0 });
    const end = () => {
      phase.current = null;
      setChance('stopped');
    };
    const off = host.run(q, {
      reply: (m) => {
        if ('progress' in m && m.chance) setChance({ k: m.chance[0], n: m.chance[1] });
        else if ('game' in m) {
          if (src.persist) keepReview(m.game, coach);
          shown.current = m.game;
          phase.current = null;
          setSt({ status: 'done', rec: m.game });
          setChance(null);
        } else if ('refused' in m || 'error' in m) end();
      },
      fail: end,
    });
    cancel.current = off;
    return () => {
      off();
      if (cancel.current === off) cancel.current = null;
    };
  }, [chanceRuns, src, stored, host]);
  const stop = useCallback(() => {
    cancel.current?.();
    cancel.current = null;
    // during the line the ratings stay on screen; only the line stops
    if (phase.current === 'chance') setChance('stopped');
    else setSt({ status: 'stopped' });
    phase.current = null;
  }, []);
  const start = useCallback(() => setRuns((n) => n + 1), []);
  const startChance = useCallback(() => setChanceRuns((n) => n + 1), []);
  return { st, stop, start, coach: coachGrades, chance, startChance };
}

/**
 * Your moves the coach graded during play, in the names the coach showed them in (src/lib/coachWords.ts verdictRating):
 * what a refused review can still show, so the grades of a game that can't be replayed are not lost.
 */
export function CoachGradesFromPlay({ coach, names }: { coach: readonly CoachRating[]; names?: readonly string[] }) {
  const rows = coach.flatMap((c) => {
    // an unclear grade keeps its verdict by the gap alone, with `unclear`: shown as the coach showed it, No clear difference
    const r = c.unclear ? ('unclear' as const) : verdictRating(c.verdict, c.gap);
    return r ? [{ c, r }] : [];
  });
  if (!rows.length) return <p className="small muted">No move of yours was graded by the coach during this game.</p>;
  return (
    <div className="gr-coach-play">
      <p className="small">
        <b>The coach's grades from play</b> ({rows.length} move{rows.length === 1 ? '' : 's'}): what the coach said during the game, from its own play-outs, not a review.
      </p>
      <ol className="gr-coach-list small" aria-label="The coach's grades from play">
        {rows.map(({ c, r }) => (
          <li key={c.at}>
            <span className="muted">T{c.turn}</span> <RatingPill r={r} /> <MentionText text={shownLabel(c.chosen)} skip={names} />
            {c.chose !== c.coach && (
              <span className="muted">
                {' '}
                (coach's pick: <MentionText text={shownLabel(c.best)} skip={names} />)
              </span>
            )}
          </li>
        ))}
      </ol>
    </div>
  );
}

export function GameReviewModal({ src: given, title, onClose, backdropClassName }: { src: GameReviewSource; title: string; onClose: () => void; backdropClassName?: string }) {
  // the game reviewed is the one the dialog opened with (a parent re-rendering must not restart the review)
  const [src] = useState(given);
  // one review worker for both tabs, stopped when the dialog closes
  const [host] = useState(() => new ReviewWorkerHost());
  useEffect(() => () => host.dispose(), [host]);
  const fullReq = useMemo(() => practiceRequest(src.replay, src.turns), [src]);
  const [tab, setTab] = useState<'game' | 'full'>('game');
  const [fullSeen, setFullSeen] = useState(false);
  const pick = (t: 'game' | 'full') => {
    setTab(t);
    if (t === 'full') setFullSeen(true);
  };
  const tabs = [
    { key: 'game', label: 'Game review' },
    { key: 'full', label: 'Play-out details' },
  ] as const;
  const dialog = (
    <Modal label={title} onClose={onClose} className="gr-modal" backdropClassName={backdropClassName}>
      <h3 className="gr-title">{title}</h3>
      <div className="gr-tabs" role="tablist" aria-label="Review views">
        {tabs.map((t, i) => (
          <button
            key={t.key}
            type="button"
            role="tab"
            id={`gr-tab-${t.key}`}
            aria-selected={tab === t.key}
            aria-controls={`gr-panel-${t.key}`}
            tabIndex={tab === t.key ? 0 : -1}
            className={tab === t.key ? 'is-on' : ''}
            onClick={() => pick(t.key)}
            onKeyDown={(e) => {
              if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
              e.preventDefault();
              e.stopPropagation();
              const next = tabs[(i + 1) % tabs.length]!;
              pick(next.key);
              document.getElementById(`gr-tab-${next.key}`)?.focus();
            }}
          >
            {t.label}
          </button>
        ))}
      </div>
      <div role="tabpanel" id="gr-panel-game" aria-labelledby="gr-tab-game" hidden={tab !== 'game'}>
        <GameReviewView src={src} active={tab === 'game'} host={host} />
      </div>
      <div role="tabpanel" id="gr-panel-full" aria-labelledby="gr-tab-full" hidden={tab !== 'full'}>
        {fullSeen && <ReviewPanel req={fullReq} mySeat={mySeat(src.replay)} expect={reviewExpect(src.replay)} checked host={host} />}
      </div>
    </Modal>
  );
  // at the document body (like the board's other overlays): opened from the Play result screen, the board's styles and
  // its strip must not reach the dialog (rendered in place where there is no document, as in the render tests)
  return typeof document === 'undefined' ? dialog : createPortal(dialog, document.body);
}

/** The Game review itself: running, stopped, failed, or the summary and move list. */
export function GameReviewView({ src, active = true, host }: { src: GameReviewSource; active?: boolean; host?: ReviewWorkerHost }) {
  const { st, stop, start, coach, chance, startChance } = useGameReview(src, host);
  // a game from another simulator version that still replays (both seats' answers kept): said once, above the review
  const other = replayedFromOtherVersion(src.replay);
  const otherNote = other !== null ? <p className="small muted gr-other-version">{otherVersionText(other, { pvp: !!src.replay.pvp })}</p> : null;
  if (st.status === 'error') return <p className="small" style={{ color: 'var(--red)' }}>The review failed: {st.error.slice(0, 200)}</p>;
  if (st.status === 'refused')
    return (
      <div>
        <p className="small gr-refused" role="status">
          {st.why}
        </p>
        {st.stale ? (
          <>
            <p className="small muted">{staleText(!currentRules(st.stale))}</p>
            <ReviewResult rec={st.stale} replay={src.replay} active={active} />
          </>
        ) : (
          <CoachGradesFromPlay coach={coach} names={[src.replay.decks[0].name, src.replay.decks[1].name]} />
        )}
      </div>
    );
  if (st.status === 'stopped')
    return (
      <div className="review-busy">
        <span>Review stopped.</span>
        <div>
          <button type="button" onClick={start}>
            Start again
          </button>
        </div>
      </div>
    );
  if (st.status === 'running')
    return (
      <div className="review-busy" aria-live="polite">
        <span>
          <span className="spinner" />{' '}
          {st.waiting ? (
            WAITING_TEXT
          ) : st.check ? (
            toEndProgressText(st.check[0], st.check[1])
          ) : (
            <>
              Reviewing… {st.decisions} decisions rated{st.turn ? `, turn ${st.turn}${src.turns ? ` of ${src.turns}` : ''}` : ''}
            </>
          )}
        </span>
        {st.check ? (
          <progress max={st.check[1]} value={st.check[0]} aria-label="Costly moves checked to the end" />
        ) : src.turns ? (
          <progress max={src.turns} value={Math.min(st.turn, src.turns)} aria-label="Review progress by turn" />
        ) : null}
        <div className="small muted">{REVIEW_RUNNING_TEXT}</div>
        <div>
          <button type="button" className="ghost" onClick={stop}>
            Stop
          </button>
        </div>
      </div>
    );
  return (
    <>
      {otherNote}
      {st.rec.rerated !== undefined && <p className="small muted">{RERATED_TEXT}</p>}
      <ReviewResult rec={st.rec} replay={src.replay} active={active} chance={chance} onChance={startChance} onStopChance={stop} at={src.at} costlyLink={src.persist && !src.fromCostly} />
    </>
  );
}

type Filter = 'all' | 'mine' | 'key';

/**
 * The finished review: summary, the win-chance graph (or its progress while it is worked out after the ratings) and the
 * move list with the board. Exported for the render test.
 */
export function ReviewResult({
  rec,
  replay,
  active = true,
  frames: given,
  chance = null,
  onChance,
  onStopChance,
  at,
  costlyLink = false,
  loadFrames,
  rivalNote,
}: {
  rec: GameReviewRecord;
  /** the practice game the board at each move is replayed from (absent: `loadFrames`, or no board) */
  replay?: PracticeReplay;
  active?: boolean;
  frames?: ReviewFrames | null;
  chance?: ChanceRun;
  onChance?: () => void;
  onStopChance?: () => void;
  /** the move shown first (ReviewMove.seq); else the costliest move, else the first listed */
  at?: number;
  /** link to Profile → Your costly moves (an own game's review not opened from there) */
  costlyLink?: boolean;
  /** the board at each move for a game that is not a practice replay (an imported game record) */
  loadFrames?: (answers: NonNullable<GameReviewRecord['answers']>) => Promise<ReviewFrames>;
  /** the rival's moves are not rated (an imported game): why, in place of the rival's line, and the costliest move is yours */
  rivalNote?: string;
}) {
  const me = rec.me;
  const rival = (1 - me) as 0 | 1;
  const sums = useMemo(() => [seatSummary(rec.moves, me, rec.forced[me]), seatSummary(rec.moves, rival, rec.forced[rival])] as const, [rec, me, rival]);
  const turning = useMemo(() => turningPoint(rec.moves, rivalNote ? null : rec.winner), [rec, rivalNote]);
  const follow = useMemo(() => rivalFollowUps(rec.moves, me), [rec, me]);
  const [filter, setFilter] = useState<Filter>('all');
  const shown = useMemo(
    () => rec.moves.filter((m) => listed(m, me, turning) && (filter === 'all' || (filter === 'mine' ? m.p === me && (m.r === 'slip' || m.r === 'mistake' || m.r === 'blunder') : isKeyMoment(m, me, turning)))),
    [rec, me, filter, turning],
  );
  const [sel, setSel] = useState<number | null>(() => (at !== undefined && rec.moves.some((m) => m.seq === at) ? at : turning ? turning.seq : (rec.moves.find((m) => listed(m, me, turning))?.seq ?? null)));
  const cur = shown.find((m) => m.seq === sel) ?? shown[0] ?? null;
  const k = cur ? shown.indexOf(cur) : -1;
  const go = useCallback((d: number) => setSel((s) => shown[Math.max(0, Math.min(shown.length - 1, (s === null ? -1 : shown.findIndex((m) => m.seq === s)) + d))]?.seq ?? s), [shown]);
  // arrow keys step through the moves (not while a field or the tabs have focus)
  useEffect(() => {
    if (!active) return;
    const key = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && (/^(INPUT|SELECT|TEXTAREA)$/.test(t.tagName) || t.getAttribute('role') === 'tab' || t.isContentEditable)) return;
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') (e.preventDefault(), go(1));
      else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') (e.preventDefault(), go(-1));
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [go, active]);
  // the board at each decision: replayed from the stored answers (no bot thinking)
  const [frames, setFrames] = useState<ReviewFrames | null | 'none'>(given === undefined ? null : (given ?? 'none'));
  useEffect(() => {
    if (given !== undefined || !rec.answers || (!replay && !loadFrames)) {
      if (given === undefined) setFrames('none');
      return;
    }
    let alive = true;
    // the game as the session ended it (a concession or a clock by either seat, an abandoned online game)
    const load = loadFrames ? loadFrames(rec.answers) : reviewFrames({ decks: replay!.decks, seed: replay!.seed, first: replay!.first, end: sessionEnding(practiceSpec(replay!)) }, rec.answers);
    load.then(
      (f) => alive && setFrames(f),
      () => alive && setFrames('none'),
    );
    return () => {
      alive = false;
    };
  }, [rec, replay, given, loadFrames]);
  // keep the selected move in view in the list
  const listRef = useRef<HTMLOListElement>(null);
  useEffect(() => {
    // scroll the list only (scrollIntoView would also scroll the dialog away from the summary)
    const list = listRef.current;
    const el = cur ? list?.querySelector<HTMLElement>(`[data-seq="${cur.seq}"]`) : null;
    if (!list || !el) return;
    if (el.offsetTop < list.scrollTop) list.scrollTop = el.offsetTop;
    else if (el.offsetTop + el.offsetHeight > list.scrollTop + list.clientHeight) list.scrollTop = el.offsetTop + el.offsetHeight - list.clientHeight;
  }, [cur]);
  const who = (p: 0 | 1) => (p === me ? 'You' : 'Rival');
  const resultText = rec.winner === 'tie' ? 'Draw' : rec.winner === null ? 'Unfinished' : rec.winner === me ? 'You won' : 'You lost';
  // reviews stored before 2026-11-25 rated some of your moves by the coach's grade; newer ones keep it beside the rating
  const byCoach = rec.moves.filter((m) => m.p === me && m.src === 'coach').length;
  const said = rec.moves.filter((m) => m.p === me && m.said).length;
  const decided = rec.winner === 0 || rec.winner === 1;
  const noTurning = !rec.moves.length
    ? 'No moves were rated.'
    : rivalNote
      ? 'None of your moves cost more than the noise of the measurement.'
      : decided
        ? `No costliest move: ${rec.winner === me ? 'the rival' : 'you'} made no move that cost more than the noise of the measurement.`
        : 'No move by either side cost more than the noise of the measurement.';
  const line = useMemo(() => chanceLine(rec, me), [rec, me]);
  const marks = useMemo(() => rec.moves.filter(markedOnLine).map((m) => ({ turn: m.turn, mine: m.p === me, label: `Turn ${m.turn}, ${m.p === me ? 'you' : 'the rival'}: ${moveName(m)} (${RATING_INFO[m.r].label})` })), [rec, me]);
  return (
    <div className="gr">
      <div className="small muted">
        {resultText} in {rec.turns} turn{rec.turns === 1 ? '' : 's'} ({rec.reason}). {rec.names[me]} vs {rec.names[rival]}.
      </div>
      <div className="gr-seats">
        <SeatCard
          who="You"
          s={sums[0]}
          note={byCoach ? `${byCoach} graded by the coach during play${byCoach < rec.moves.filter((m) => m.p === me).length ? ", the rest by the review's play-outs" : ''}` : sameInstrumentText(said)}
        />
        <SeatCard who="Rival" s={sums[1]} note={rivalNote ?? "rated by the review's play-outs"} />
      </div>
      <p className="small muted gr-accuracy-note">{ACCURACY_TEXT}</p>
      {costlyLink && (
        <IfPage path="profile">
          <p className="small gr-all-moves">
            <a href="#/profile/moves">{ALL_COSTLY_MOVES}</a>
          </p>
        </IfPage>
      )}
      <p className="small muted gr-basis">{REVIEW_BASIS}</p>
      <FailedMoves moves={rec.failed ?? []} who={(p) => (p === me ? 'you' : 'the rival')} />
      {turning ? (
        <p className="gr-turning">
          <b>{turningName(rec.winner)}:</b> turn {turning.turn}, {turning.p === me ? 'you' : 'the rival'} played <MentionText text={moveName(turning)} skip={rec.names} /> <RatingPill r={turning.r} /> ({costTagOf(turning)}).{' '}
          <button type="button" className="ghost" onClick={() => (setFilter('all'), setSel(turning.seq))}>
            Show
          </button>
        </p>
      ) : (
        <p className="gr-turning small">{noTurning}</p>
      )}
      {line.length >= 2 ? (
        <WinChanceChart points={line} whose="your" marks={marks} costliest={turning?.turn ?? null} at={cur?.turn ?? null} />
      ) : (
        <ChanceProgress run={chance} onStart={onChance} onStop={onStopChance} />
      )}
      <details className="small">
        <summary>What the ratings mean</summary>
        <ul className="gr-legend">
          {/* Sharp and Inspired are listed only for an older review that has them (none given since 2026-11-25) */}
          {[...RATINGS.filter((r) => (r !== 'sharp' && r !== 'inspired') || rec.moves.some((m) => m.r === r)), 'nocost' as const, 'unclear' as const, 'unrated' as const].map((r) => (
            <li key={r}>
              <RatingPill r={r} /> {RATING_INFO[r].means}
            </li>
          ))}
        </ul>
        <p className="muted gr-not-to-end">{NOT_TO_END_TEXT}</p>
        <p className="muted">
          How the ratings are set: each option is played out in {rec.rollouts} shared worlds and scored in Gigs, the bots' own unit of value (one Gig = {GIG} points of their
          evaluation), not Gigs on the board. A close call is under {CLOSE_GIGS} Gigs from the best move found or within 2 standard errors (a gap about the same in every
          play-out comes from fixed terms of the evaluation, not the play-outs, and counts only from 0.5 Gigs); a Slip is clearly behind by less than {MISTAKE_GIGS} Gigs, a
          Mistake by {MISTAKE_GIGS} or more, a Blunder by {BLUNDER_GIGS} or more. These lines were set
          where, played on to the end, a move starts to cost win chance measurably: below {MISTAKE_GIGS} Gigs it did not on average. A Gig is not win chance, and a bigger gap is not reliably a costlier move, so the ratings
          above say what each band cost on average when the Hard bot played on from such moves to the end ({costLine('review')}), not their gap. Accuracy = 100 ×
          e^(−average Gigs lost per counted move), where moves inside the noise lose 0 and a loss counts at most {CAP_GIGS} Gigs. A Slip or worse is played out again on
          up to {GAME_REVIEW_CONFIRM} fresh worlds before it is shown (fewer once the result is clear), and a side's one or two moves {CHECK_GIGS} Gigs or more behind again with the Hard bot playing on. Then every Mistake and Blunder is played
          on to the end of the game up to {GAME_REVIEW_TO_END} times (fewer once the verdict is clear), its better move and the move made in the same deals with the Medium bot on both sides: it stays costly only when the
          better move won {TO_END_POINTS} or more games in 100 more and the game was not already decided, else it is No cost found (still counted in accuracy). Your moves and the rival's are rated the same
          way, by these play-outs; where the coach graded one of your moves during play, its grade is shown beside the review's for reference (the coach measured fewer
          play-outs, so the two can differ). The costliest move is the losing side's costliest move by these ratings (with no winner, either side's); it is not always where
          the game turned.
        </p>
      </details>
      <div className="gr-moves">
        <div className="gr-filters" role="group" aria-label="Show">
          {(
            [
              ['all', 'All moves'],
              ['mine', 'Only my mistakes'],
              ['key', 'Key moments'],
            ] as const
          ).map(([f, label]) => (
            <button key={f} type="button" aria-pressed={filter === f} className={filter === f ? 'is-on' : ''} onClick={() => setFilter(f)}>
              {label}
            </button>
          ))}
        </div>
        {shown.length === 0 ? (
          <p className="small muted">{filter === 'mine' ? 'No slips, mistakes or blunders. A clean game.' : 'No moves to show.'}</p>
        ) : (
          <div className="gr-split">
            <ol className="gr-list" ref={listRef} aria-label="Moves">
              {shown.map((m) => (
                <li key={m.seq}>
                  <button type="button" data-seq={m.seq} className={`gr-row ${m.p === me ? 'me' : 'rival'} ${cur?.seq === m.seq ? 'on' : ''}`} aria-current={cur?.seq === m.seq ? 'true' : undefined} onClick={() => setSel(m.seq)}>
                    <span className="muted">T{m.turn}</span> <span className="gr-who">{who(m.p)}</span> <RatingPill r={m.r} /> <span className="gr-move">
                      <MentionText text={moveName(m)} skip={rec.names} passive />
                    </span>
                    {follow.get(m.seq) === 'missed' && <span className="gr-tag">missed chance</span>}
                  </button>
                </li>
              ))}
            </ol>
            {cur && (
              <div className="gr-detail">
                <div className="row gr-step">
                  <button type="button" onClick={() => go(-1)} disabled={k <= 0} aria-label="Previous move">
                    ◀ Previous
                  </button>
                  <span className="small muted">
                    {k + 1} / {shown.length}
                  </span>
                  <button type="button" onClick={() => go(1)} disabled={k >= shown.length - 1} aria-label="Next move">
                    Next ▶
                  </button>
                </div>
                <MoveDetail m={cur} me={me} follow={follow.get(cur.seq)} names={rec.names} />
                <MoveBoard m={cur} frames={frames} names={rec.names} viewer={me} />
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function SeatCard({ who, s, note }: { who: string; s: SeatSummary; note?: string }) {
  return (
    <div className="gr-seat">
      <div className="gr-acc" aria-label={s.accuracy === null ? `${who}: no counted moves` : `${who}: accuracy ${s.accuracy}`}>
        <span>{s.accuracy ?? '—'}</span>
        <small>accuracy</small>
      </div>
      <div>
        <b>{who}</b>
        <div className="small muted">
          {s.counted} counted move{s.counted === 1 ? '' : 's'}
          {s.n.unclear ? `; ${s.n.unclear} with no clear difference` : ''}
          {note ? ` (${note})` : ''}
        </div>
        <div className="gr-counts">
          {([...RATINGS, 'nocost'] as Rating[]).filter((r) => s.n[r] > 0).map((r) => (
            <RatingPill key={r} r={r} n={s.n[r]} />
          ))}
        </div>
      </div>
    </div>
  );
}

function MoveDetail({ m, me, follow, names }: { m: ReviewMove; me: 0 | 1; follow?: 'missed' | 'followed'; names: readonly string[] }) {
  return (
    <div className="gr-move-detail" aria-live="polite">
      <div>
        <span className="muted">Turn {m.turn} · {m.p === me ? 'You' : 'Rival'}:</span> <b>
          <MentionText text={moveName(m)} skip={names} />
        </b>{' '}
        <RatingPill r={m.r} />
      </div>
      <p className="small">
        <MentionText text={explain(m)} skip={names} />
      </p>
      {m.said && (
        <p className="small muted gr-said">
          <MentionText text={saidText(m.said, m.cat)} skip={names} />
        </p>
      )}
      {m.p !== me && follow && <p className="small gr-note">{FOLLOW_TEXT[follow]}</p>}
      <p className="small muted gr-before">The board below is the position before this move.</p>
    </div>
  );
}

function MoveBoard({ m, frames, names, viewer }: { m: ReviewMove; frames: ReviewFrames | null | 'none'; names: [string, string]; viewer: 0 | 1 }) {
  const narrow = useNarrow();
  if (frames === 'none') return <p className="small muted">The board is not available for this review.</p>;
  if (!frames) return <p className="small muted">Loading the board…</p>;
  const i = frames.at[m.p][m.at] ?? -1;
  const f = frames.data.frames[Math.max(0, i)];
  if (!f) return null;
  return (
    <div className="gr-board">
      <FrameBoard state={f.state} line={i >= 0 ? f.line : undefined} names={names} narrow={narrow} at={i} viewer={viewer} />
    </div>
  );
}

/** The win-chance graph while it is worked out after the ratings, or stopped (with a button to start it again). */
function ChanceProgress({ run, onStart, onStop }: { run: ChanceRun; onStart?: () => void; onStop?: () => void }) {
  if (run === null) return null;
  if (run === 'stopped')
    return (
      <p className="small muted gr-chance">
        {CHANCE_STOPPED_TEXT}{' '}
        {onStart && (
          <button type="button" className="ghost" onClick={onStart}>
            Work out win chance
          </button>
        )}
      </p>
    );
  return (
    <div className="review-busy gr-chance" aria-live="polite">
      <span>
        <span className="spinner" /> {run.n ? chanceProgressText(run.k, run.n) : CHANCE_PENDING_TEXT}
      </span>
      {run.n ? <progress max={run.n} value={run.k} aria-label="Win chance worked out, turn by turn" /> : null}
      {onStop && (
        <div>
          <button type="button" className="ghost" onClick={onStop}>
            Stop
          </button>
        </div>
      )}
    </div>
  );
}
