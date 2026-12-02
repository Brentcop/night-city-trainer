// The win-chance graph of a reviewed game (docs/REVIEW_2026-12-01.md R2): one seat's chance to win at the start and at the
// end of every turn, from play-outs to the end (src/ai/reviewer.ts winChanceLine; src/lib/gameReview.ts chanceLine), with
// its 90% band, 50% marked, the turn numbers on the axis, the costly moves (kept Mistakes and Blunders) on their turns,
// and up to three changes larger than the noise (chanceSwings) said as estimates, never who caused them. Shown by the Game review and its Play-out details tab;
// it replaced the old Advantage and Momentum lines. No Gigs here: every figure is win chance.
import { chanceSwings, type ChanceShown } from '../../lib/gameReview';
import { CHANCE_TEXT, chanceAriaText, chanceSwingText, NO_SWING_TEXT } from '../../lib/reviewWords';

/** A costly move marked on the graph: its turn, whose it is (the viewer's or the rival's) and its name. */
export interface ChanceMark {
  turn: number;
  mine: boolean;
  label: string;
}

const W = 600;
const H = 100;
const PAD = 4;

export function WinChanceChart({ points, whose, marks = [], costliest, at }: { points: readonly ChanceShown[]; whose: string; marks?: readonly ChanceMark[]; costliest?: number | null; at?: number | null }) {
  if (points.length < 2) return null;
  const t0 = points[0]!.turn;
  const t1 = points[points.length - 1]!.turn;
  const x = (t: number) => ((t - t0) / Math.max(1, t1 - t0)) * W;
  const y = (pct: number) => PAD + ((100 - pct) / 100) * (H - 2 * PAD);
  // a move on turn t happens between the end of turn t − 1 and the end of turn t
  const mid = (t: number) => x(Math.max(t0, Math.min(t1, t - 0.5)));
  const line = points.map((p, i) => `${i ? 'L' : 'M'}${x(p.turn).toFixed(1)},${y(p.pct).toFixed(1)}`).join(' ');
  const band = [...points.map((p) => `${x(p.turn).toFixed(1)},${y(p.hi).toFixed(1)}`), ...[...points].reverse().map((p) => `${x(p.turn).toFixed(1)},${y(p.lo).toFixed(1)}`)].join(' ');
  const swings = chanceSwings(points);
  // the turn numbers under their points: every one up to 14 points, else every other
  const step = points.length > 14 ? 2 : 1;
  const labelled = points.filter((_p, i) => i % step === 0 || i === points.length - 1);
  return (
    <div className="momentum gr-adv wc">
      <div className="small muted">
        {whose === 'your' ? 'Your' : whose} chance to win at the end of each turn (50% marked; shaded: where the figure lies 9 times in 10)
      </div>
      <div className="wc-plot">
        <div className="wc-y small muted" aria-hidden="true">
          <span style={{ top: '0%' }}>100%</span>
          <span style={{ top: '50%' }}>50%</span>
          <span style={{ top: '100%' }}>0%</span>
        </div>
        <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" role="img" aria-label={chanceAriaText(points, whose)}>
          <line x1="0" x2={W} y1={y(50)} y2={y(50)} className="mz" />
          <polygon points={band} className="wc-band" />
          {costliest != null && costliest >= t0 && costliest <= t1 + 1 && <line x1={mid(costliest)} x2={mid(costliest)} y1="0" y2={H} className="gr-tp" />}
          {at != null && at >= t0 && at <= t1 + 1 && <line x1={mid(at)} x2={mid(at)} y1="0" y2={H} className="gr-at" />}
          <path d={line} className="mline" />
          {marks.map((m, i) => (
            <line key={i} x1={mid(m.turn)} x2={mid(m.turn)} y1={m.mine ? H - 14 : 0} y2={m.mine ? H : 14} className={m.mine ? 'wc-mark wc-mine' : 'wc-mark wc-rival'}>
              <title>{m.label}</title>
            </line>
          ))}
        </svg>
        <div className="wc-x small muted" aria-hidden="true">
          {labelled.map((p) => (
            <span key={p.turn} style={{ left: `${(x(p.turn) / W) * 100}%` }}>
              {p.turn === 0 ? 'Start' : p.turn}
            </span>
          ))}
        </div>
      </div>
      <div className="small muted gr-adv-key">
        {costliest != null && <span>┊ dashed: the costliest move (turn {costliest})</span>} {at != null && <span>│ solid: the move shown (turn {at})</span>}{' '}
        {marks.length > 0 && <span>short ticks: Mistakes and Blunders ({whose === 'your' ? 'yours below, the rival’s above' : `${whose} below, the other side’s above`})</span>}
      </div>
      {swings.length > 0 ? (
        <ul className="small wc-swings">
          {swings.map((s) => (
            <li key={s.turn}>{chanceSwingText(s, whose)}</li>
          ))}
        </ul>
      ) : (
        <p className="small muted wc-swings-none">{NO_SWING_TEXT}</p>
      )}
      <p className="small muted wc-note">{CHANCE_TEXT}</p>
    </div>
  );
}
