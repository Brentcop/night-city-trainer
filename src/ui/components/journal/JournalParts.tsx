// The match journal's parts (page src/ui/pages/Journal.tsx): a text field that keeps what is typed while it has focus,
// the deck, Legend and card pickers, one round's editor and the summary tables. Everything a player typed (deck names,
// notes, an opponent's name) is shown as text only, never through the card-name matcher; cards are linked by id.
import { useEffect, useMemo, useRef, useState } from 'react';
import { CARDS, CARD_BY_ID } from '../../../engine/cards';
import { allDecks } from '../../../lib/browserLibrary';
import { deckSource, SOURCES } from '../../../lib/deckSource';
import { loadHidden } from '../../../lib/hiddenDecks';
import type { LibraryDeck } from '../../../lib/library';
import {
  GAME_END_LABEL,
  GAME_ENDS,
  JOURNAL_LIMITS,
  opponentPill,
  RESULT_LABEL,
  RESULTS,
  type GameEnd,
  type GameResult,
  type JournalGame,
  type JournalRound,
  type RoundKind,
} from '../../../lib/matchJournal';
import { matchResult, tallyText, type GroupRow, type JournalSummary } from '../../../lib/matchJournalSummary';
import { useLibraryVersion } from '../../useLibrary';
import { CardMention } from '../CardMention';
import { ColorPips } from '../DeckIdentity';

// ---------------------------------------------------------------- text fields

/**
 * A text input (or textarea) that saves as you type, a moment after the last key, and on leaving it. The saved value is
 * cleaned (trimmed, capped), so while the field has focus it keeps showing exactly what was typed.
 */
export function JournalText({
  value,
  onCommit,
  label,
  multiline,
  max,
  placeholder,
  className,
}: {
  value: string;
  onCommit: (v: string) => void;
  label: string;
  multiline?: boolean;
  max: number;
  placeholder?: string;
  className?: string;
}) {
  const [draft, setDraft] = useState(value);
  const focused = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const latest = useRef(onCommit);
  latest.current = onCommit;
  useEffect(() => {
    if (!focused.current) setDraft(value);
  }, [value]);
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );
  const change = (v: string) => {
    setDraft(v);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => latest.current(v), 300);
  };
  const blur = () => {
    focused.current = false;
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    latest.current(draft);
  };
  const common = {
    value: draft,
    'aria-label': label,
    placeholder,
    maxLength: max,
    className,
    onFocus: () => void (focused.current = true),
    onBlur: blur,
  };
  return multiline ? <textarea {...common} rows={3} onChange={(e) => change(e.target.value)} /> : <input type="text" {...common} onChange={(e) => change(e.target.value)} />;
}

// ---------------------------------------------------------------- pickers

const COLOR_ORDER = ['Red', 'Blue', 'Green', 'Yellow'];
/** The card data's Legends, by colour then name. */
export const LEGENDS = CARDS.filter((c) => c.type === 'Legend').sort((a, b) => COLOR_ORDER.indexOf(a.color) - COLOR_ORDER.indexOf(b.color) || a.displayName.localeCompare(b.displayName));
const NON_LEGENDS = CARDS.filter((c) => c.type !== 'Legend').sort((a, b) => a.displayName.localeCompare(b.displayName));

/** Cards (not Legends) whose name holds every word typed, at most `max`. */
export function cardMatches(query: string, exclude: readonly string[], max = 8): { id: string; name: string }[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  const out: { id: string; name: string }[] = [];
  for (const c of NON_LEGENDS) {
    if (exclude.includes(c.id)) continue;
    const n = c.displayName.toLowerCase();
    if (words.every((w) => n.includes(w))) out.push({ id: c.id, name: c.displayName });
    if (out.length >= max) break;
  }
  return out;
}

/** My deck: a library or saved deck by picker, or a name typed. */
export function MyDeckPicker({ value, onPick }: { value: JournalRound['myDeck']; onPick: (d: { file: string | null; name: string; legends: string[] }) => void }) {
  useLibraryVersion();
  const hidden = loadHidden();
  const decks = allDecks().filter((d) => !hidden.has(d.file) || d.file === value.file);
  const groups: [string, LibraryDeck[]][] = SOURCES.map((s) => [s.label, decks.filter((d) => deckSource(d) === s.key)]);
  const missing = !!value.file && !decks.some((d) => d.file === value.file);
  return (
    <div className="jr-mydeck">
      <select
        aria-label="My deck"
        value={value.file ?? ''}
        onChange={(e) => {
          const d = decks.find((x) => x.file === e.target.value);
          onPick(d ? { file: d.file, name: d.deck.name, legends: [...d.deck.legends] } : { file: null, name: value.file ? '' : value.name, legends: [] });
        }}
      >
        <option value="">Type the name below</option>
        {missing && (
          <option value={value.file!} disabled>
            {value.name || value.file} (no longer here)
          </option>
        )}
        {groups.map(([g, ds]) =>
          ds.length ? (
            <optgroup key={g} label={g}>
              {ds.map((d) => (
                <option key={d.file} value={d.file}>
                  {opponentPill(d.deck.legends)} · {d.deck.name.slice(0, 60)}
                </option>
              ))}
            </optgroup>
          ) : null,
        )}
      </select>
      {!value.file && <JournalText label="My deck's name" value={value.name} max={JOURNAL_LIMITS.deckName} placeholder="My deck's name" onCommit={(name) => onPick({ file: null, name, legends: [] })} />}
    </div>
  );
}

/** Three Legend selects, one per slot. */
export function LegendPicker({ legends, onSet }: { legends: readonly string[]; onSet: (slot: number, id: string | null) => void }) {
  return (
    <div className="jr-legends">
      {[0, 1, 2].map((slot) => (
        <select key={slot} aria-label={`Opponent's Legend ${slot + 1}`} value={legends[slot] ?? ''} onChange={(e) => onSet(slot, e.target.value || null)}>
          <option value="">Legend {slot + 1}: not seen</option>
          {LEGENDS.map((c) => (
            <option key={c.id} value={c.id} disabled={legends.includes(c.id) && legends[slot] !== c.id}>
              {c.color} · {c.displayName}
            </option>
          ))}
        </select>
      ))}
    </div>
  );
}

/** The cards seen: a search box that offers matching cards to tap, and the cards picked as chips. */
export function SeenPicker({ seen, unknown, onAdd, onRemove }: { seen: readonly string[]; unknown: readonly string[]; onAdd: (id: string) => void; onRemove: (id: string) => void }) {
  const [q, setQ] = useState('');
  const hits = useMemo(() => cardMatches(q, seen), [q, seen]);
  const full = seen.length >= JOURNAL_LIMITS.seen;
  return (
    <div className="jr-seen">
      <input
        type="search"
        aria-label="Add a card seen"
        placeholder={full ? 'The list is full' : 'Add a card seen: type part of its name'}
        disabled={full}
        value={q}
        onChange={(e) => setQ(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && hits[0]) {
            onAdd(hits[0].id);
            setQ('');
          }
        }}
      />
      {hits.length > 0 && (
        <div className="jr-hits" role="group" aria-label="Matching cards">
          {hits.map((h) => (
            <button
              type="button"
              key={h.id}
              onClick={() => {
                onAdd(h.id);
                setQ('');
              }}
            >
              + {h.name}
            </button>
          ))}
        </div>
      )}
      {q.trim() && !hits.length && <p className="muted small">No card name holds “{q.trim()}”.</p>}
      {seen.length > 0 && (
        <ul className="jr-chips" aria-label="Cards seen">
          {seen.map((id) => (
            <li key={id} className="jr-chip">
              <CardMention id={id} />
              <button type="button" className="ghost" aria-label={`Remove ${CARD_BY_ID[id]?.displayName ?? id}`} onClick={() => onRemove(id)}>
                ×
              </button>
            </li>
          ))}
        </ul>
      )}
      {unknown.length > 0 && <p className="muted small">Not in the card data (kept apart, not counted): {unknown.join(', ')}</p>}
    </div>
  );
}

// ---------------------------------------------------------------- one round

export const MATCH_LABEL = { win: 'Won', loss: 'Lost', draw: 'Draw', bye: 'Bye' } as const;

/** "Won 2-1" / "Bye" / "No result yet". */
export function matchWords(r: JournalRound): string {
  const m = matchResult(r);
  if (m === null) return 'No result yet';
  if (m === 'bye') return 'Bye';
  if (r.kind === 'intentionalDraw') return 'Intentional draw';
  const w = r.games.filter((g) => g.result === 'win').length;
  const l = r.games.filter((g) => g.result === 'loss').length;
  const d = r.games.length - w - l;
  return `${MATCH_LABEL[m]} ${w}-${l}${d ? `-${d}` : ''}`;
}

export interface RoundActions {
  setNumber: (n: number) => void;
  setMyDeck: (d: { file: string | null; name: string; legends: string[] }) => void;
  setLegend: (slot: number, id: string | null) => void;
  setDeckName: (name: string) => void;
  setOpponentName: (name: string) => void;
  addSeen: (id: string) => void;
  removeSeen: (id: string) => void;
  setKind: (k: RoundKind | null) => void;
  addGame: (r: GameResult) => void;
  updateGame: (i: number, patch: Partial<JournalGame>) => void;
  removeGame: (i: number) => void;
  setNotes: (notes: string) => void;
  remove: () => void;
}

const gigsValue = (v: string): number | null => {
  if (v === '') return null;
  const n = Number(v);
  return Number.isInteger(n) && n >= 0 && n <= JOURNAL_LIMITS.gigs ? n : null;
};

function GameRow({ g, i, act }: { g: JournalGame; i: number; act: RoundActions }) {
  return (
    <li className={`jr-game jr-${g.result}`}>
      <span className="jr-game-n">G{i + 1}</span>
      <div className="seg" role="group" aria-label={`Game ${i + 1} result`}>
        {RESULTS.map((r) => (
          <button type="button" key={r} className={g.result === r ? 'on' : ''} aria-pressed={g.result === r} onClick={() => act.updateGame(i, { result: r })}>
            {RESULT_LABEL[r]}
          </button>
        ))}
      </div>
      <div className="seg" role="group" aria-label={`Game ${i + 1}: who went first`}>
        <button type="button" className={g.first === 'me' ? 'on' : ''} aria-pressed={g.first === 'me'} onClick={() => act.updateGame(i, { first: g.first === 'me' ? null : 'me' })}>
          I went first
        </button>
        <button type="button" className={g.first === 'them' ? 'on' : ''} aria-pressed={g.first === 'them'} onClick={() => act.updateGame(i, { first: g.first === 'them' ? null : 'them' })}>
          They did
        </button>
      </div>
      <label className="jr-gigs">
        <span className="small muted">My Gigs</span>
        <input type="number" inputMode="numeric" min={0} max={JOURNAL_LIMITS.gigs} value={g.myGigs ?? ''} aria-label={`Game ${i + 1}: my Gigs at the end`} onChange={(e) => act.updateGame(i, { myGigs: gigsValue(e.target.value) })} />
      </label>
      <label className="jr-gigs">
        <span className="small muted">Their Gigs</span>
        <input type="number" inputMode="numeric" min={0} max={JOURNAL_LIMITS.gigs} value={g.theirGigs ?? ''} aria-label={`Game ${i + 1}: their Gigs at the end`} onChange={(e) => act.updateGame(i, { theirGigs: gigsValue(e.target.value) })} />
      </label>
      <select aria-label={`Game ${i + 1}: how it ended`} value={g.end ?? ''} onChange={(e) => act.updateGame(i, { end: (e.target.value || null) as GameEnd | null })}>
        <option value="">How it ended</option>
        {GAME_ENDS.map((k) => (
          <option key={k} value={k}>
            {GAME_END_LABEL[k]}
          </option>
        ))}
      </select>
      <button type="button" className="ghost jr-x" aria-label={`Delete game ${i + 1}`} onClick={() => act.removeGame(i)}>
        ×
      </button>
    </li>
  );
}

/** One round's editor. */
export function RoundEditor({ r, act, open, onToggle }: { r: JournalRound; act: RoundActions; open: boolean; onToggle: (open: boolean) => void }) {
  const pill = opponentPill(r.opponent.legends);
  const [showName, setShowName] = useState(!!r.opponentName);
  const full = r.games.length >= JOURNAL_LIMITS.games;
  return (
    <details className="panel jr-round" open={open} onToggle={(e) => onToggle((e.currentTarget as HTMLDetailsElement).open)}>
      <summary>
        <b>Round {r.round}</b> · <span className={`jr-result jr-m-${matchResult(r) ?? 'open'}`}>{matchWords(r)}</span>
        {r.kind !== 'bye' && (
          <>
            {' '}
            · vs <ColorPips legends={r.opponent.legends} /> <span className="tag">{pill}</span>
            {r.opponent.deckName && <span className="muted"> {r.opponent.deckName}</span>}
          </>
        )}
      </summary>
      <div className="jr-round-body">
        <div className="jr-line">
          <label className="row">
            <span className="small muted">Round</span>
            <input type="number" inputMode="numeric" min={1} max={99} value={r.round} className="jr-num" aria-label="Round number" onChange={(e) => act.setNumber(Number(e.target.value))} />
          </label>
          <select aria-label="Round type" value={r.kind ?? ''} onChange={(e) => act.setKind((e.target.value || null) as RoundKind | null)}>
            <option value="">Played</option>
            <option value="bye">Bye</option>
            <option value="intentionalDraw">Intentional draw</option>
          </select>
        </div>
        <h4 className="jr-h">My deck</h4>
        <MyDeckPicker value={r.myDeck} onPick={act.setMyDeck} />
        {r.kind !== 'bye' && (
          <>
            <h4 className="jr-h">Their deck</h4>
            <LegendPicker legends={r.opponent.legends} onSet={act.setLegend} />
            <JournalText label="Their deck's name or archetype" placeholder="Deck name or archetype (optional)" value={r.opponent.deckName} max={JOURNAL_LIMITS.deckName} onCommit={act.setDeckName} />
            {showName || r.opponentName ? (
              <div>
                <JournalText label="Opponent's name" placeholder="Opponent's name (optional)" value={r.opponentName ?? ''} max={JOURNAL_LIMITS.opponentName} onCommit={act.setOpponentName} />
                <p className="muted small">Stays in this browser. An export leaves names out unless you tick “Include opponents’ names”.</p>
              </div>
            ) : (
              <button type="button" className="ghost small" onClick={() => setShowName(true)}>
                + Opponent’s name
              </button>
            )}
            {!r.kind && (
              <>
                <h4 className="jr-h">Games</h4>
                {r.games.length > 0 && (
                  <ol className="jr-games">
                    {r.games.map((g, i) => (
                      <GameRow key={i} g={g} i={i} act={act} />
                    ))}
                  </ol>
                )}
                <div className="jr-add-game" role="group" aria-label={`Add game ${r.games.length + 1}`}>
                  <span className="small muted">Game {r.games.length + 1}:</span>
                  <button type="button" className="jr-win" disabled={full} onClick={() => act.addGame('win')}>
                    Won
                  </button>
                  <button type="button" className="jr-loss" disabled={full} onClick={() => act.addGame('loss')}>
                    Lost
                  </button>
                  <button type="button" disabled={full} onClick={() => act.addGame('draw')}>
                    Draw
                  </button>
                </div>
                <p className="muted small">The Gigs are each player’s Gigs when the game ended (7 at the start of a turn wins). From game 2 the loser of the game before is marked as going first; change it if not.</p>
              </>
            )}
            <h4 className="jr-h">Cards seen</h4>
            <SeenPicker seen={r.opponent.seen} unknown={r.opponent.unknown} onAdd={act.addSeen} onRemove={act.removeSeen} />
          </>
        )}
        <h4 className="jr-h">Notes</h4>
        <JournalText multiline label="Round notes" placeholder="What happened, what to remember" value={r.notes} max={JOURNAL_LIMITS.notes} onCommit={act.setNotes} />
        <div className="jr-line jr-end">
          <button type="button" className="pb-danger small" onClick={act.remove}>
            Delete round {r.round}
          </button>
        </div>
      </div>
    </details>
  );
}

// ---------------------------------------------------------------- summary

function GroupTable({ rows, caption, head, legendIds }: { rows: GroupRow[]; caption: string; head: string; legendIds?: boolean }) {
  if (!rows.length) return null;
  return (
    <div className="scroll-x">
      <table className="jr-table">
        <caption>{caption}</caption>
        <thead>
          <tr>
            <th scope="col">{head}</th>
            <th scope="col">Matches (W-L-D)</th>
            <th scope="col">Games (W-L-D)</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((g) => (
            <tr key={g.key}>
              <th scope="row">{legendIds && CARD_BY_ID[g.key] ? <CardMention id={g.key} /> : g.label}</th>
              <td className="num">{tallyText(g.matches)}</td>
              <td className="num">{tallyText(g.games)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** The summary of one event or the whole journal. */
export function SummaryView({ s, title }: { s: JournalSummary; title: string }) {
  const played = s.matches.win + s.matches.loss + s.matches.draw;
  return (
    <section className="panel jr-summary" aria-label={title}>
      <h3 className="rule-head">{title}</h3>
      {played === 0 && !s.open ? (
        <p className="muted">No match with a result yet.</p>
      ) : (
        <>
          <div className="jr-tiles">
            <div className="stat">
              <span className="small muted">Matches (W-L-D)</span>
              <b className="num">{tallyText(s.matches)}</b>
              {s.byes > 0 && <span className="small muted">with {s.byes} bye{s.byes === 1 ? '' : 's'}</span>}
            </div>
            <div className="stat">
              <span className="small muted">Games (W-L-D)</span>
              <b className="num">{tallyText(s.games)}</b>
            </div>
            <div className="stat">
              <span className="small muted">Going first</span>
              <b className="num">{tallyText(s.onPlay)}</b>
            </div>
            <div className="stat">
              <span className="small muted">Going second</span>
              <b className="num">{tallyText(s.onDraw)}</b>
            </div>
          </div>
          {s.open > 0 && (
            <p className="muted small">
              {s.open} match{s.open === 1 ? '' : 'es'} without a result yet {s.open === 1 ? 'is' : 'are'} not counted.
            </p>
          )}
          <p className="muted small">Counts only: a few matches say little about a matchup. A match counts under each Legend of the opponent’s that you noted; “?” in a pill is a Legend not seen.</p>
          <GroupTable rows={s.byPill} caption="By the opponent’s colour pill" head="Pill" />
          <GroupTable rows={s.byLegend} caption="By the opponent’s Legend" head="Legend" legendIds />
          <GroupTable rows={s.byMyDeck} caption="By my deck" head="My deck" />
          {s.seen.length > 0 && (
            <div className="scroll-x">
              <table className="jr-table">
                <caption>Cards seen most often (matches they were seen in)</caption>
                <thead>
                  <tr>
                    <th scope="col">Card</th>
                    <th scope="col">Matches</th>
                    <th scope="col">Of those won</th>
                  </tr>
                </thead>
                <tbody>
                  {s.seen.slice(0, 20).map((c) => (
                    <tr key={c.id}>
                      <th scope="row">
                        <CardMention id={c.id} />
                      </th>
                      <td className="num">{c.matches}</td>
                      <td className="num">{c.won}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </section>
  );
}
