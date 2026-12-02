// The match reviewer's view of a game (a tournament game, or the "Play-out details" tab of the Game review): runs the
// reviewer in a worker and shows each seat's moves in the Game review's own rating names (src/lib/gameReview.ts
// rateOracle: the same noise test, never a second grade or "accuracy" of its own), the moves its play-outs liked least,
// decision types and momentum. A recorded game that no longer replays is refused in a plain sentence. Gaps stay in Gigs
// here on purpose (the measurement itself), with REVIEW_GIG_NOTE saying a Gig is not win chance; the Game review tab says
// what a rating costs in win chance instead (src/lib/ratingCost.ts). A Mistake or Blunder played on to the end of the
// game (DecisionReview.toEnd, since 2026-12-01) shows what that found, and the rating after it (rateChecked). The win-chance
// graph (WinChanceChart, worked out after the ratings) replaced the Momentum line and its swings (docs/REVIEW_2026-12-01.md R2).
import { useEffect, useState } from 'react';
import type { DecisionReview, GameReview, SeatReview } from '../../ai/reviewer';
import { GIG_SWING } from '../../ai/eval';
import { chanceOfReview, counts, lossOf, RATINGS, rateChecked, toEndOf, type Rating } from '../../lib/gameReview';
import { behindText, shownLabel } from '../../lib/coachWords';
import { CHANCE_PENDING_TEXT, chanceProgressText, failedText, REVIEW_GIG_NOTE, toEndProgressText } from '../../lib/reviewWords';
import type { ReviewRequest } from '../../sim/review.worker';
import { useReviewHost, WAITING_TEXT, type ReviewWorkerHost } from '../reviewWorkerHost';
import { RatingPill } from './RatingPill';
import { Wr } from './Num';
import { MentionText } from './CardMention';
import { WinChanceChart } from './WinChanceChart';

const gigs = (pts: number) => pts / GIG_SWING;

/**
 * The moves a review could not measure (its grading threw; GameReview.failed, GameReviewRecord.failed): not counted,
 * listed with the error so the log has it. Shown by both tabs of the Game review.
 */
export function FailedMoves({ moves, who }: { moves: readonly { seq: number; turn: number; p: 0 | 1; chosen: string; why: string }[]; who: (p: 0 | 1) => string }) {
  if (!moves.length) return null;
  return (
    <details className="small muted">
      <summary>{failedText(moves.length)}</summary>
      <ul>
        {moves.map((m) => (
          <li key={m.seq}>
            Turn {m.turn}, {who(m.p)}: {shownLabel(m.chosen)}. Error: {m.why}
          </li>
        ))}
      </ul>
    </details>
  );
}

/**
 * Run a review in a background worker: the Game review dialog's shared one (`shared`, src/ui/reviewWorkerHost.ts), else
 * one of its own. A worker that fails to load or crashes ends the review with an error, so the spinner stops.
 */
function useReview(req: ReviewRequest | null, shared?: ReviewWorkerHost) {
  const host = useReviewHost(shared);
  // `chance`: the win-chance line being worked out after the ratings (`review` is then shown without it)
  const [state, setState] = useState<{ progress: number; check?: [number, number]; chance?: [number, number]; review?: GameReview; error?: string; refused?: string; busy: boolean; waiting?: boolean }>({ progress: 0, busy: false });
  useEffect(() => {
    if (!req) return;
    setState({ progress: 0, busy: true, ...(host.busy ? { waiting: true } : {}) });
    return host.run(req, {
      start: () => setState({ progress: 0, busy: true }),
      reply: (m) => {
        if ('progress' in m) setState((s) => ({ ...s, progress: m.progress, ...(m.check ? { check: m.check } : {}), ...(m.chance ? { chance: m.chance } : {}) }));
        else if ('ratedReview' in m) setState({ progress: m.ratedReview.decisions.length, review: m.ratedReview, chance: [0, 0], busy: true });
        else if ('review' in m) setState({ progress: m.review.decisions.length, review: m.review, busy: false });
        else if ('refused' in m) setState({ progress: 0, refused: m.refused, busy: false });
        // once the ratings are shown, a failure while the line is worked out leaves them shown, without the line
        else if ('error' in m) setState((s) => (s.review ? { ...s, chance: undefined, busy: false } : { progress: 0, error: m.error, busy: false }));
      },
      fail: (error) => setState((s) => (s.review ? { ...s, chance: undefined, busy: false } : { progress: 0, error, busy: false })),
    });
  }, [req, host]);
  return state;
}

/** A decision with its Game review rating, from this run's own measurement. */
interface Rated {
  d: DecisionReview;
  r: Rating;
  /** Gigs counted as lost (0 inside the noise, at most the cap) */
  loss: number;
}
const rate = (d: DecisionReview): Rated => {
  const r = rateChecked(d);
  return { d, r, loss: lossOf({ r, gap: gigs(d.regret) }) };
};

/**
 * `checked`: a recorded practice game, whose replay the worker checked move by move (strict); otherwise (a tournament
 * game re-played by its bots) only the result is compared with `expect`.
 */
export function ReviewPanel({ req, title, mySeat, expect, checked, host }: { req: ReviewRequest; title?: string; mySeat?: 0 | 1; expect?: 0 | 1 | 'tie'; checked?: boolean; host?: ReviewWorkerHost }) {
  const st = useReview(req, host);
  if (st.refused)
    return (
      <p className="small gr-refused" role="status">
        {st.refused}
      </p>
    );
  if (st.error) return <p className="small" style={{ color: 'var(--red)' }}>Review failed: {st.error.slice(0, 200)}</p>;
  if (!st.review)
    return (
      <div className="review-busy">
        <span className="spinner" /> {st.waiting ? WAITING_TEXT : st.check ? toEndProgressText(st.check[0], st.check[1]) : `Reviewing… ${st.progress} decisions scored`}
        <div className="small muted">Each move is compared with the alternatives by playing them out for about a turn.</div>
      </div>
    );
  const r = st.review;
  const rated = r.decisions.map(rate);
  return (
    <div className="review">
      {title && <h3 style={{ margin: '0 0 6px' }}>{title}</h3>}
      {checked ? (
        <div className="small muted">✓ The replay is the game you played: every recorded move fits, and it ends the same way ({r.turns} turns).</div>
      ) : (
        expect !== undefined &&
        ((r.winner === null ? 'tie' : r.winner) === expect ? (
          <div className="small muted">✓ The replay ends with the recorded result ({r.turns} turns)</div>
        ) : (
          <div className="small" style={{ color: 'var(--red)' }}>
            ⚠ The replay did not reproduce the real result (bot settings changed since), so this review describes a different game.
          </div>
        ))
      )}
      {checked && (
        <p className="small muted">
          Every move of your seat measured again by the review's play-outs, with costly moves confirmed on fresh worlds and Mistakes and Blunders played on to the end
          of the game as on the Game review tab, in its rating names. This view also plays out the coach's pick, so a move near a boundary can land one step apart from the Game review tab; that tab is the verdict kept
          with the game.
        </p>
      )}
      <div className="review-seats">
        {r.seats.map((s) => (
          <SeatCard key={s.player} s={s} you={mySeat === s.player} rated={rated.filter((x) => x.d.player === s.player)} />
        ))}
      </div>
      <ChanceGraph r={r} viewer={mySeat} rated={rated} pending={st.busy ? st.chance : undefined} />
      <Categories seats={r.seats} rated={rated} names={r.names} />
      <Costly r={r} rated={rated} />
      <FailedMoves moves={(r.failed ?? []).map((f) => ({ seq: f.seq, turn: f.turn, p: f.player, chosen: f.chosen, why: f.reason }))} who={(p) => (mySeat === p ? 'you' : r.names[p])} />
      <p className="small muted" style={{ marginBottom: 0 }}>
        Main-phase moves, reactions and Gig choices are measured (not mulligans, targets or modes), judged by the bots' own evaluation about a turn ahead, with the cards the player couldn't see re-dealt.
        {` ${REVIEW_GIG_NOTE} `}
        Reviewed in {(r.ms / 1000).toFixed(0)} s.
      </p>
    </div>
  );
}

function SeatCard({ s, you, rated }: { s: SeatReview; you?: boolean; rated: Rated[] }) {
  const n = Object.fromEntries([...RATINGS, 'nocost', 'unclear', 'forced', 'unrated'].map((k) => [k, 0])) as Record<Rating, number>;
  for (const x of rated) n[x.r]++;
  const counted = rated.filter((x) => counts(x.r));
  const avg = counted.length ? counted.reduce((a, x) => a + x.loss, 0) / counted.length : 0;
  return (
    <div className="review-seat">
      <div>
        <div className="small muted">{you ? 'YOU' : s.agent.toUpperCase()}</div>
        <b>{s.name}</b>
        <div className="small">
          {rated.length} move{rated.length === 1 ? '' : 's'} measured, {counted.length} counted · {avg.toFixed(2)} Gigs lost per counted move
          {n.unclear ? ` · ${n.unclear} with no clear difference` : ''}
          {s.gameLosing ? ` · ${s.gameLosing} that also lost more play-outs` : ''}
        </div>
        <div className="gr-counts">
          {([...RATINGS, 'nocost'] as Rating[]).filter((k) => n[k] > 0).map((k) => (
            <RatingPill key={k} r={k} n={n[k]} />
          ))}
        </div>
        {s.coachAgree !== undefined && (
          <div className="small muted">
            The coach's pick was within 0.1 Gigs of the best move found on <Wr v={s.coachAgree} /> of these decisions
          </div>
        )}
      </div>
    </div>
  );
}

/**
 * The win-chance graph for the seat reviewed as you (else the first deck's), with its Mistakes and Blunders marked, or
 * its progress while it is worked out after the ratings.
 */
function ChanceGraph({ r, viewer, rated, pending }: { r: GameReview; viewer?: 0 | 1; rated: Rated[]; pending?: [number, number] }) {
  const seat = viewer ?? 0;
  const points = chanceOfReview(r, seat);
  if (points.length < 2) {
    if (!pending) return null;
    return (
      <div className="review-busy gr-chance" aria-live="polite">
        <span className="spinner" /> {pending[1] ? chanceProgressText(pending[0], pending[1]) : CHANCE_PENDING_TEXT}
      </div>
    );
  }
  const whose = viewer !== undefined ? 'your' : `${r.names[0]}'s`;
  const marks = rated
    .filter((x) => x.r === 'mistake' || x.r === 'blunder')
    .map((x) => ({ turn: x.d.turn, mine: x.d.player === seat, label: `Turn ${x.d.turn}, ${r.names[x.d.player]}: ${shownLabel(x.d.chosen)}` }));
  return <WinChanceChart points={points} whose={whose} marks={marks} />;
}

function Categories({ seats, rated, names }: { seats: SeatReview[]; rated: Rated[]; names: [string, string] }) {
  const groups = new Map<string, { who: string; k: string; n: number; costly: number; loss: number }>();
  for (const x of rated) {
    if (!seats.some((s) => s.player === x.d.player)) continue;
    const key = `${x.d.player}:${x.d.category}`;
    const g = groups.get(key) ?? { who: names[x.d.player], k: x.d.category, n: 0, costly: 0, loss: 0 };
    g.n++;
    if (x.r === 'slip' || x.r === 'mistake' || x.r === 'blunder') g.costly++;
    g.loss += x.loss;
    groups.set(key, g);
  }
  const rows = [...groups.values()].filter((g) => g.n >= 2).sort((a, b) => b.loss / b.n - a.loss / a.n);
  if (!rows.length) return null;
  return (
    <details>
      <summary className="small">By decision type</summary>
      <table className="small">
        <thead>
          <tr>
            {seats.length > 1 && <th>Deck</th>}
            <th>Decision type</th>
            <th>n</th>
            <th>Slip or worse</th>
            <th>Gigs lost / decision</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((g) => (
            <tr key={g.who + g.k}>
              {seats.length > 1 && <td>{g.who}</td>}
              <td>{g.k}</td>
              <td>{g.n}</td>
              <td>
                <Wr v={g.costly / g.n} n={g.n} />
              </td>
              <td className={g.loss / g.n > 0.2 ? 'num neg' : ''}>{(g.loss / g.n).toFixed(2)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </details>
  );
}

/**
 * What playing a Mistake or Blunder on to the end found (DecisionReview.toEnd), in this tab's plain figures: games won by
 * each move and the gap in points of win chance with its paired standard error.
 */
export function ToEndFigures({ d }: { d: DecisionReview }) {
  if (!d.toEnd) return null;
  const t = toEndOf(d.toEnd);
  const g = (x: number) => (Number.isInteger(x) ? String(x) : x.toFixed(1));
  return (
    <span className="small muted gr-to-end">
      {' '}
      · to the end: better move won {g(t.best)} of {t.worlds}, this move {g(t.made)} ({t.gap >= 0 ? '+' : '−'}
      {Math.abs(t.gap).toFixed(1)} ± {t.se.toFixed(1)} points of win chance{t.decided ? ', game already decided' : ''})
    </span>
  );
}

/** The moves these play-outs liked least: rated Slip or worse (outside the noise), or no cost found to the end, biggest loss first. */
function Costly({ r, rated }: { r: GameReview; rated: Rated[] }) {
  const worst = rated.filter((x) => x.r === 'slip' || x.r === 'mistake' || x.r === 'blunder' || x.r === 'nocost').sort((a, b) => b.loss - a.loss || (b.d.raw ?? b.d.regret) - (a.d.raw ?? a.d.regret)).slice(0, 6);
  if (!worst.length) return <p className="small">No move came out clearly behind the best one found (nothing rated Slip or worse).</p>;
  return (
    <div>
      <div className="pb-label">The moves these play-outs liked least</div>
      <ol className="costly">
        {worst.map(({ d, r: rating }) => (
          <li key={d.turn + d.chosen + d.i}>
            <span className="muted">T{d.turn}</span> {r.seats.length > 1 && <span className="muted">{r.names[d.player]}: </span>}
            <MentionText text={shownLabel(d.chosen)} skip={r.names} /> <RatingPill r={rating} /> <span className="muted">→ better: </span>
            <b>
              <MentionText text={shownLabel(d.best)} skip={r.names} />
            </b>{' '}
            <span className="num neg">{behindText(gigs(d.raw ?? d.regret), d.se !== undefined ? gigs(d.se) : undefined)}</span>
            {d.gameLosing && <span className="verdict neg">lost more play-outs</span>}
            <ToEndFigures d={d} />
          </li>
        ))}
      </ol>
    </div>
  );
}
