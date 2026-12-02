// "Games from cyberpunk-tcg-sim.online" on Profile → Game history (docs/GAME_RECORD.md "A game from
// cyberpunk-tcg-sim.online"): pick a replay file saved there, and the game is converted here in this browser to a game
// record (src/lib/gameRecord/simImportGame.ts, loaded only when a file is picked), one sample of the rival's hidden cards
// dealt, and kept in this browser (src/lib/importedGames.ts: never in the practice log, a profile figure or a shared
// profile). Its Game review runs in its own worker on that record (src/sim/recordReview.worker.ts, src/sim/recordReviewRun.ts runRecordReview) and rates
// your seat only; the rival's hand was never seen, so their moves are not rated, and the screen says so. Nothing is
// requested from that site (the file's card pictures are never loaded); the rival's name is never read out of the file.
// Text from the file (your deck's name) is shown as text only; card names only where they are our card ids.
import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { BUILTIN } from '../../lib/browserLibrary';
import { costlyText, measuredAsNow, REVIEW_RULES, rerateRecord, reviewCounts, type GameReviewRecord } from '../../lib/gameReview';
import { addImported, deleteImported, IMPORTED_CHANGED, IMPORTED_KEY, keepImportedReview, loadImported, type ImportedGame } from '../../lib/importedGames';
import { toEndProgressText } from '../../lib/reviewWords';
import type { RecordReviewJob } from '../../sim/recordReviewRun';
import type { ReviewRequest } from '../../sim/review.worker';
import { makeRecordReviewWorker, ReviewWorkerHost } from '../reviewWorkerHost';
import { CardMention } from './CardMention';
import { ConfirmDialog } from './SavedGames';
import { Modal } from './Modal';
import { ReviewResult, type ChanceRun } from './GameReview';

/** The largest file the page reads (the reader checks again after parsing). */
const MAX_FILE_BYTES = 20_000_000;
/** The replay's seed (any seed replays the same game) and the review oracle's. */
const RECORD_SEED = 1;

export const IMPORT_INTRO =
  'Import a game you played on cyberpunk-tcg-sim.online from the replay file it saves, and get the Game review of your moves. The file is read in this browser and kept here: nothing is sent anywhere, and nothing is fetched from that site. Your hand and draws are in the file; the rival’s are not, so the review plays one possible hand for them (from the library decks that have the Legends they showed) and rates your moves only. Imported games count for nothing in your profile’s figures.';

const RIVAL_NOTE = 'not rated: their hand was never seen';
const RUNNING_TEXT = 'Each of your moves is compared with the alternatives by playing each out for about a turn, the rival’s hidden cards dealt again in every play-out.';

/** The record job for an imported game. */
const jobOf = (g: ImportedGame): RecordReviewJob => ({ id: g.id, record: g.record, decks: g.decks, me: g.me, seed: RECORD_SEED, made: new Date().toISOString() });

/** A stored review to show as it is (or rated again from what it kept), else null: run it again. */
function usable(rec: GameReviewRecord | undefined): GameReviewRecord | null {
  if (!rec || !measuredAsNow(rec)) return null;
  if ((rec.rules ?? 1) === REVIEW_RULES) return rec;
  const again = rerateRecord(rec);
  return again.ok ? again.rec : null;
}

function useImported(): [ImportedGame[], () => void] {
  const [games, setGames] = useState<ImportedGame[]>(() => loadImported());
  const reload = useCallback(() => setGames(loadImported()), []);
  useEffect(() => {
    const storage = (e: StorageEvent) => e.key === IMPORTED_KEY && reload();
    window.addEventListener(IMPORTED_CHANGED, reload);
    window.addEventListener('storage', storage);
    return () => {
      window.removeEventListener(IMPORTED_CHANGED, reload);
      window.removeEventListener('storage', storage);
    };
  }, [reload]);
  return [games, reload];
}

const RESULT_WORDS: Record<ImportedGame['result'], string> = { win: 'Win', loss: 'Loss', draw: 'Draw', unfinished: 'Not followed to the end' };

/** The section on Game history: the file picker and the imported games. */
export default function ImportedGames() {
  const [games] = useImported();
  const input = useRef<HTMLInputElement>(null);
  const id = useId();
  const [busy, setBusy] = useState<string | null>(null);
  const [why, setWhy] = useState<string | null>(null);
  const [open, setOpen] = useState<ImportedGame | null>(null);
  const [remove, setRemove] = useState<ImportedGame | null>(null);
  const pick = (f: File) => {
    if (f.size > MAX_FILE_BYTES) return setWhy(`${f.name} is larger than a replay file can be.`);
    setWhy(null);
    setBusy(`Reading ${f.name} and playing the game through…`);
    f.text()
      .then(async (text) => {
        const { importSimGame } = await import('../../lib/gameRecord/simImportGame');
        const breathe = () => new Promise<void>((r) => setTimeout(r, 0));
        const r = await importSimGame(text, BUILTIN.map((x) => x.deck), new Date().toISOString(), breathe);
        if (!r.ok) return setWhy(r.why);
        if (!addImported(r.game)) return setWhy('This browser refused to keep the game (its storage may be full); nothing was saved.');
        setOpen(r.game);
      })
      .catch((e: unknown) => setWhy(`The file could not be imported: ${e instanceof Error ? e.message.slice(0, 200) : 'an error'}.`))
      .finally(() => setBusy(null));
  };
  return (
    <section className="imported-games" aria-labelledby={`${id}-h`}>
      <h3 id={`${id}-h`}>Games from cyberpunk-tcg-sim.online</h3>
      <p className="small muted">{IMPORT_INTRO}</p>
      <div className="row">
        <button type="button" onClick={() => input.current?.click()} disabled={!!busy} aria-describedby={why ? `${id}-why` : undefined}>
          Import a game from cyberpunk-tcg-sim.online…
        </button>
        <input
          ref={input}
          type="file"
          accept=".json,application/json"
          hidden
          aria-label="Replay file saved on cyberpunk-tcg-sim.online"
          onChange={(e) => {
            const f = e.target.files?.[0];
            e.target.value = '';
            if (f) pick(f);
          }}
        />
        {busy && (
          <span className="small" role="status">
            <span className="spinner" /> {busy}
          </span>
        )}
      </div>
      {why && (
        <p id={`${id}-why`} className="small" role="alert" style={{ color: 'var(--red)' }}>
          {why}
        </p>
      )}
      {games.length > 0 && (
        <div className="table-scroll">
          <table className="small profile-table">
            <caption className="sr-only">Games imported from cyberpunk-tcg-sim.online, newest first</caption>
            <thead>
              <tr>
                <th scope="col">Played</th>
                <th scope="col">Your deck</th>
                <th scope="col">Rival's Legends</th>
                <th scope="col">Result</th>
                <th scope="col">Turns</th>
                <th scope="col">Review</th>
                <th scope="col">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {games.map((g) => {
                const counts = g.review ? reviewCounts(g.review) : null;
                return (
                  <tr key={g.id}>
                    <td className="nowrap">
                      {g.day ?? '—'} <span className="history-tag">imported</span>
                    </td>
                    <td>{g.deck}</td>
                    <td>
                      {g.rivalLegends.some((x) => x)
                        ? g.rivalLegends.map((l, i) => (
                            <span key={i}>
                              {i > 0 && ', '}
                              {l ? <CardMention id={l} /> : 'not called'}
                            </span>
                          ))
                        : '—'}
                    </td>
                    <td className={g.result === 'win' ? 'pos' : g.result === 'loss' ? 'neg' : ''}>
                      <b>{RESULT_WORDS[g.result]}</b>
                    </td>
                    <td>{g.turns || '—'}</td>
                    <td>{counts ? [counts.acc === null ? '' : `accuracy ${counts.acc}`, costlyText(counts.n) || 'no slips'].filter(Boolean).join(' · ') : '—'}</td>
                    <td className="nowrap">
                      <button type="button" className="ghost" onClick={() => setOpen(g)}>
                        Review
                      </button>{' '}
                      <button type="button" className="ghost danger-soft" onClick={() => setRemove(g)}>
                        Delete
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      {open && <ImportedReviewModal game={open} onClose={() => setOpen(null)} />}
      {remove && (
        <ConfirmDialog
          title="Delete this imported game?"
          text={<p>This removes the game and its review from this browser. You can import the file again. This can't be undone.</p>}
          confirm="Delete"
          danger
          onConfirm={() => {
            deleteImported(remove.id);
            setRemove(null);
          }}
          onCancel={() => setRemove(null)}
        />
      )}
    </section>
  );
}

type RunState =
  | { status: 'running'; decisions: number; turn: number; check?: [number, number] }
  | { status: 'stopped' }
  | { status: 'error'; error: string }
  | { status: 'refused'; why: string }
  | { status: 'done'; rec: GameReviewRecord };

/** The Game review of an imported game: kept with it once made, run again when the rating rules or measurement changed. */
export function ImportedReviewModal({ game, onClose, at }: { game: ImportedGame; onClose: () => void; /** the move shown first (ReviewMove.seq; Profile → Your costly moves) */ at?: number }) {
  const [host] = useState(() => new ReviewWorkerHost(makeRecordReviewWorker));
  useEffect(() => () => host.dispose(), [host]);
  const stored = useMemo(() => usable(game.review), [game]);
  const [st, setSt] = useState<RunState>(() => (stored ? { status: 'done', rec: stored } : { status: 'running', decisions: 0, turn: 0 }));
  const [chance, setChance] = useState<ChanceRun>(null);
  const [runs, setRuns] = useState(stored ? 0 : 1);
  const [chanceRuns, setChanceRuns] = useState(stored && !stored.chance ? 1 : 0);
  const cancel = useRef<(() => void) | null>(null);
  const phase = useRef<'ratings' | 'chance' | null>(null);
  const shown = useRef<GameReviewRecord | null>(stored);
  // a stored review rated again under newer rules: keep it as it now reads
  useEffect(() => {
    if (stored && stored !== game.review) keepImportedReview(game.id, stored);
  }, [stored, game]);
  const run = useCallback(
    (q: ReviewRequest, first: boolean) => {
      phase.current = first ? 'ratings' : 'chance';
      if (first) setSt({ status: 'running', decisions: 0, turn: 0 });
      setChance(first ? null : { k: 0, n: 0 });
      const failed = (error: string) => {
        if (phase.current === 'chance') setChance('stopped');
        else setSt({ status: 'error', error });
        phase.current = null;
      };
      const off = host.run(q, {
        reply: (m) => {
          if ('progress' in m) {
            if (m.chance) setChance({ k: m.chance[0], n: m.chance[1] });
            else setSt({ status: 'running', decisions: m.progress, turn: m.turn ?? 0, ...(m.check ? { check: m.check } : {}) });
          } else if ('rated' in m) {
            keepImportedReview(game.id, m.rated);
            shown.current = m.rated;
            phase.current = 'chance';
            setSt({ status: 'done', rec: m.rated });
            setChance({ k: 0, n: 0 });
          } else if ('game' in m) {
            keepImportedReview(game.id, m.game);
            shown.current = m.game;
            phase.current = null;
            setSt({ status: 'done', rec: m.game });
            setChance(null);
          } else if ('refused' in m) {
            phase.current = null;
            setSt({ status: 'refused', why: m.refused });
          } else if ('error' in m) failed(m.error);
        },
        fail: failed,
      });
      cancel.current = off;
      return () => {
        off();
        if (cancel.current === off) cancel.current = null;
      };
    },
    [host, game],
  );
  useEffect(() => {
    if (!runs) return;
    return run({ kind: 'record', job: jobOf(game) }, true);
  }, [runs, run, game]);
  useEffect(() => {
    const rec = shown.current;
    if (!chanceRuns || !rec || rec.chance) return;
    return run({ kind: 'recordChance', job: jobOf(game), rec }, false);
  }, [chanceRuns, run, game]);
  const stop = useCallback(() => {
    cancel.current?.();
    cancel.current = null;
    if (phase.current === 'chance') setChance('stopped');
    else setSt({ status: 'stopped' });
    phase.current = null;
  }, []);
  // the board at each move: the record replayed in this tab from the answers the review kept
  const loadFrames = useCallback(
    async (answers: NonNullable<GameReviewRecord['answers']>) => {
      const [{ parseRecord }, { recordFrames }] = await Promise.all([import('../../lib/gameRecord/notation'), import('../../lib/gameRecord/recordFrames')]);
      const rec = parseRecord(game.record).record;
      if (!rec) throw new Error('the record does not read');
      return recordFrames(rec, game.decks, RECORD_SEED, answers);
    },
    [game],
  );
  const title = `${game.deck} vs the rival${game.day ? ` — ${game.day}` : ''} (imported)`;
  const dialog = (
    <Modal label={title} onClose={onClose} className="gr-modal">
      <h3 className="gr-title">{title}</h3>
      <p className="small muted">
        A game played on cyberpunk-tcg-sim.online, imported from its replay file. Only your moves are rated: the rival’s hand was never seen, so the review plays one possible
        hand for them, and rating their moves would rate that guess.
      </p>
      <details className="small">
        <summary>How the file was read</summary>
        <ul>
          {game.notes.map((n, i) => (
            <li key={i}>{n}</li>
          ))}
        </ul>
      </details>
      {st.status === 'error' && <p className="small" style={{ color: 'var(--red)' }}>The review failed: {st.error.slice(0, 200)}</p>}
      {st.status === 'refused' && (
        <p className="small gr-refused" role="status">
          {st.why}
        </p>
      )}
      {st.status === 'stopped' && (
        <div className="review-busy">
          <span>Review stopped.</span>
          <div>
            <button type="button" onClick={() => setRuns((n) => n + 1)}>
              Start again
            </button>
          </div>
        </div>
      )}
      {st.status === 'running' && (
        <div className="review-busy" aria-live="polite">
          <span>
            <span className="spinner" />{' '}
            {st.check ? toEndProgressText(st.check[0], st.check[1]) : <>Reviewing… {st.decisions} decisions rated{st.turn ? `, turn ${st.turn}${game.turns ? ` of ${game.turns}` : ''}` : ''}</>}
          </span>
          {st.check ? <progress max={st.check[1]} value={st.check[0]} aria-label="Costly moves checked to the end" /> : game.turns ? <progress max={game.turns} value={Math.min(st.turn, game.turns)} aria-label="Review progress by turn" /> : null}
          <div className="small muted">{RUNNING_TEXT}</div>
          <div>
            <button type="button" className="ghost" onClick={stop}>
              Stop
            </button>
          </div>
        </div>
      )}
      {st.status === 'done' && (
        <ReviewResult rec={st.rec} loadFrames={loadFrames} rivalNote={RIVAL_NOTE} chance={chance} onChance={() => setChanceRuns((n) => n + 1)} onStopChance={stop} at={at} />
      )}
    </Modal>
  );
  return typeof document === 'undefined' ? dialog : createPortal(dialog, document.body);
}
