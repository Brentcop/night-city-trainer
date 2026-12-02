// Profile → Your costly moves (#/profile/moves; docs/REVIEW_2026-12-01.md row 5): your Mistakes and Blunders kept by the
// Game review's check to the end, across the reviews stored in this browser (src/lib/costlyMoves.ts): counts by kind of
// move in one fixed order, then each reviewed game with its moves, each opening that game's review at the move. Each
// move's cost is its band's average (reviewWords.ts costTagOf → src/lib/ratingCost.ts), never a gap in Gigs, never summed
// or ranked (REVIEW_2026-12-01 R4). Reviews from older rules are counted apart, to be opened and rated again. Never part of
// a shared profile; nothing leaves the browser. Games imported from cyberpunk-tcg-sim.online count once reviewed, and
// open in their own review (components/SimImport.tsx ImportedReviewModal, loaded on demand).
import { lazy, Suspense, useCallback, useMemo, useState } from 'react';
import { loadStoredReviews } from '../../lib/gameReviewStore';
import { loadReplays } from '../../lib/practiceReplays';
import { loadImported } from '../../lib/importedGames';
import { TO_END_POINTS } from '../../lib/gameReview';
import { costTagOf } from '../../lib/reviewWords';
import { costlyMoves, perGame, type CostlyMove, type ReviewedGame } from '../../lib/costlyMoves';
import { GameReviewModal } from './GameReview';
import { RatingPill } from './RatingPill';
import { formatRecorded } from './RecordedAt';
import { MentionText } from './CardMention';

const ImportedReviewModal = lazy(() => import('./SimImport').then((m) => ({ default: m.ImportedReviewModal })));

/** What the page says first: what is listed, and what the counts are not. */
export const COSTLY_MOVES_INTRO = `Your Mistakes and Blunders in the games you have reviewed in this browser. A move is listed only when the review also played it and the better move on to the end of the game, and the better move won ${TO_END_POINTS} or more games in 100 more. The counts are counts, not costs, and too few to rank one kind of move against another.`;

/** Reviews not counted: made under older rating rules or measured another way. */
export const olderText = (n: number) => `${n === 1 ? '1 older review is' : `${n} older reviews are`} not counted: open ${n === 1 ? 'it' : 'them'} to rate ${n === 1 ? 'it' : 'them'} again.`;

/** Your flagged moves that the check to the end found to cost nothing. */
export const noCostText = (n: number) => `${n === 1 ? '1 more was' : `${n} more were`} flagged, played on to the end and found to cost nothing, so ${n === 1 ? 'it is' : 'they are'} not listed.`;

const RESULT: Record<ReviewedGame['result'], string> = { win: 'won', loss: 'lost', draw: 'drawn', unfinished: 'unfinished' };

const plural = (n: number, one: string) => `${n} ${one}${n === 1 ? '' : 's'}`;

/** "My deck vs Their deck", or a plain name for a game whose replay is no longer kept. */
const gameName = (g: ReviewedGame) => (g.mine !== null && g.theirs !== null ? `${g.mine} vs ${g.theirs}` : 'A game no longer kept');
const gameFacts = (g: ReviewedGame) =>
  [g.imported ? (g.day ? `played ${g.day}` : null) : formatRecorded(g.date), RESULT[g.result], g.onPlay ? 'on the play' : 'on the draw', g.imported ? 'imported from cyberpunk-tcg-sim.online' : null].filter(Boolean).join(' · ');
const NOT_KEPT_TITLE = 'This game is no longer kept, so its review cannot be opened';

function bandCounts(moves: readonly CostlyMove[]): string {
  const m = moves.filter((x) => x.r === 'mistake').length;
  const b = moves.length - m;
  return [m ? plural(m, 'Mistake') : '', b ? plural(b, 'Blunder') : ''].filter(Boolean).join(', ');
}

export function CostlyMovesPage() {
  const [v, setV] = useState(0);
  const replays = useMemo(() => {
    void v;
    return loadReplays();
  }, [v]);
  const imported = useMemo(() => {
    void v;
    return loadImported();
  }, [v]);
  const data = useMemo(() => {
    void v;
    return costlyMoves(loadStoredReviews(), replays, imported);
  }, [v, replays, imported]);
  // the review opened from here: at a costly move, or an older review to rate again (no move)
  const [open, setOpen] = useState<{ game: ReviewedGame; at?: number } | null>(null);
  // a review opened here may be rated again or run again: read the store afresh when it closes
  const close = useCallback(() => {
    setOpen(null);
    setV((n) => n + 1);
  }, []);
  const replay = open && !open.game.imported ? replays.find((r) => r.id === open.game.id) : undefined;
  const importedGame = open && open.game.imported ? imported.find((g) => g.id === open.game.id) : undefined;
  const shownKinds = data.byKind.filter((k) => k.rated > 0);

  const older = data.older.length ? (
    <div className="costly-older">
      <p className="small muted">{olderText(data.older.length)}</p>
      <ul className="costly-older-list">
        {data.older.map((g) => (
          <li key={g.id}>
            <button type="button" className="ghost small" disabled={!g.canOpen} title={g.canOpen ? 'Open this review to rate it again' : NOT_KEPT_TITLE} onClick={() => setOpen({ game: g })}>
              {`${gameName(g)} · ${gameFacts(g)}`}
            </button>
          </li>
        ))}
      </ul>
    </div>
  ) : null;

  return (
    <section aria-label="Your costly moves" className="costly-page">
      <p className="small">{COSTLY_MOVES_INTRO}</p>
      {!data.games ? (
        <p className="muted">
          No reviewed games yet. Review a game from <a href="#/play">Play</a> ("Review a recent game") or from <a href="#/profile/history">Game history</a>, and your costly moves in it are listed here.
        </p>
      ) : (
        <>
          <p>
            <b>{data.total}</b>
            {` costly move${data.total === 1 ? '' : 's'} in `}
            <b>{data.games}</b>
            {` reviewed game${data.games === 1 ? '' : 's'} (${perGame(data)} per game).`}
            {data.noCost > 0 && <span className="muted small">{` ${noCostText(data.noCost)}`}</span>}
          </p>
          {data.total === 0 && <p className="muted">No costly moves in your reviewed games: every move flagged, played on to the end, cost nothing measurable.</p>}
          {data.total > 0 && (
            <div className="scroll-x">
              <table className="small costly-counts">
                <caption>By kind of move</caption>
                <thead>
                  <tr>
                    <th scope="col">Kind</th>
                    <th scope="col">Mistakes</th>
                    <th scope="col">Blunders</th>
                    <th scope="col">Your rated moves</th>
                  </tr>
                </thead>
                <tbody>
                  {shownKinds.map((k) => (
                    <tr key={k.kind}>
                      <th scope="row">{k.kind.charAt(0).toUpperCase() + k.kind.slice(1)}</th>
                      <td>{k.mistakes}</td>
                      <td>{k.blunders}</td>
                      <td>{k.rated}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
      {older}
      {data.byGame.map(({ game, moves }) => (
        <section key={game.id} className="costly-game" aria-label={`${gameName(game)}, ${gameFacts(game)}`}>
          <h3>
            {gameName(game)} <span className="muted small">{gameFacts(game)}</span>
          </h3>
          <p className="small muted">{`${plural(moves.length, 'costly move')}: ${bandCounts(moves)}`}</p>
          <ol className="costly-list">
            {moves.map((m) => (
              <li key={m.seq}>
                <button type="button" className="costly-move" disabled={!game.canOpen} onClick={() => setOpen({ game, at: m.seq })} title={game.canOpen ? 'Open the review at this move' : NOT_KEPT_TITLE}>
                  <span className="costly-move-head">
                    <span>Turn {m.turn}</span> <RatingPill r={m.r} /> <span className="muted">{costTagOf(m)}</span>
                  </span>
                  <span className="costly-move-body">
                    You: <MentionText text={m.chosen} skip={game.mine !== null && game.theirs !== null ? [game.mine, game.theirs] : []} passive />
                    {m.better !== null && (
                      <>
                        {'. Better: '}
                        <MentionText text={m.better} skip={game.mine !== null && game.theirs !== null ? [game.mine, game.theirs] : []} passive />
                      </>
                    )}
                    .
                  </span>
                </button>
              </li>
            ))}
          </ol>
        </section>
      ))}
      {open && importedGame && (
        <Suspense fallback={null}>
          <ImportedReviewModal game={importedGame} onClose={close} {...(open.at !== undefined ? { at: open.at } : {})} />
        </Suspense>
      )}
      {open && replay && (
        <GameReviewModal
          src={{ replay, coach: [], persist: true, fromCostly: true, turns: open.game.turns || undefined, ...(open.at !== undefined ? { at: open.at } : {}) }}
          title={[gameName(open.game), formatRecorded(open.game.date)].filter(Boolean).join(' — ')}
          onClose={close}
        />
      )}
    </section>
  );
}
