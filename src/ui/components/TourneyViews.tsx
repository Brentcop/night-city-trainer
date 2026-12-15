// Shared tournament views: bracket (with TBD slots while an event runs), standings, round lists and the match modal with replay playback.
// Every view finds an entrant's deck through one resolver (`useEventLib`, src/ui/deckLookup.ts `eventLib`): a deck entered
// twice keeps its own label ("X #2") but links to X's page and shows X's colours, tier and list. An event with such copies
// also gets a "By deck" summary (src/lib/eventByDeck.ts), with games between two entries of one deck counted apart.
import { Fragment, lazy, Suspense, useId, useMemo, useState } from 'react';
import { allDecks } from '../../lib/browserLibrary';
import { LegendStrip, OriginBadge } from './DeckIdentity';
import { gameDeck, type BlankEddies, type GameRec, type StandingRow } from '../../lib/tournament';
import { errorText } from '../../sim/pool';
import { useReplayWorker } from '../useReplayWorker';
import { byName, eventLib, PLAYERS_LIB, TEAMS_LIB, type EventLib } from '../deckLookup';
import type { TeamGame } from '../../lib/teamRecord';
import type { EntrantName } from '../../lib/entrants';
import { byDeck, recordText, type ByDeckEvent, type BestFinish } from '../../lib/eventByDeck';
import { ordinal } from '../../lib/playedRecord';
import { byHand } from '../../lib/playedEvent';
import type { TwoDayFacts } from '../../lib/eventFacts';
import { twoDayNote } from '../../lib/twoDay';
import type { ReviewRequest } from '../../sim/review.worker';
import { ReviewPanel } from './ReviewPanel';
import type { ReplayData } from './ReplayBoard';
import { WatchButton, WatchHost } from './watch/WatchEntry';
import type { WatchTarget } from '../../lib/watchMatch';
import { Wr } from './Num';
import { Modal } from './Modal';
import { DeckListCompact } from './DeckCards';
import { SimTierBadge, simTierFor } from './TierBadges';
import '../tourney.css';

export type Lib = EventLib;
/**
 * An event's decks for its views: entrant name → the deck it plays (a built-in deck wins over a saved deck with the same
 * name). `setup` is the event's recorded setup when it has one (its copies decide); without it only the narrow
 * "X #k" fallback applies (src/lib/entrants.ts `entrantDeckName`). `players`: the event's entrants are players with decks
 * of their own (src/lib/sealedRecord.ts hasPlayers), and no name is looked up at all; `'teams'`: they are teams.
 */
export function useEventLib(setup?: { entrants?: readonly EntrantName[] } | null, players: boolean | 'teams' = false): Lib {
  const names = useMemo(() => byName(allDecks()), []);
  return useMemo(() => (players === 'teams' ? TEAMS_LIB : players ? PLAYERS_LIB : eventLib(names, setup)), [names, setup, players]);
}
/** What a hover title says about an entrant: its full name, and for a copy which entry of which deck it is. */
export function entrantTitle(lib: Lib, name: string): string {
  const copy = lib.copyText(name);
  return copy ? `${name}: ${copy}` : name;
}
/** A copy's words for a screen reader, after its visible name (nothing for an original entry). */
function CopyNote({ name, lib }: { name: string; lib: Lib }) {
  const copy = lib.copyText(name);
  return copy ? <span className="sr-only"> ({copy})</span> : null;
}
export const short = (s: string, n = 26) => (s.length > n ? s.slice(0, n - 1) + '…' : s);
/**
 * A long name shortened in the middle, keeping its start and its end: deck names that share a start ("Ladder: V /
 * Smasher / Padre" and "… / Saburo") differ at the end, so the end must show (UX-16). The full name goes in a title.
 */
export const midShort = (s: string, n = 44) => (s.length > n ? `${s.slice(0, Math.ceil((n - 1) / 2)).trimEnd()}…${s.slice(s.length - Math.floor((n - 1) / 2)).trimStart()}` : s);

/** Minimal match shape: history index entries have no games, live/full ones do. */
export interface MatchView {
  a: string;
  b: string | null;
  score: [number, number];
  winner: string;
  live?: boolean;
  games?: GameRec[];
  /** paired by hand ("set by you") */
  set?: boolean;
  /** best-of when it differs from the event's */
  bestOf?: number;
}

/** "set by you", "Bo5" and "by hand" marks for a match. */
function MatchMarks({ m }: { m: MatchView }) {
  return (
    <>
      {m.set && (
        <span className="tag ev-set" title="Paired by hand">
          set by you
        </span>
      )}
      {m.bestOf && <span className="tag">Bo{m.bestOf}</span>}
      <HandMark m={m} />
    </>
  );
}
/** A played event's match whose result was recorded by hand (src/lib/playedEvent.ts): no games to watch. */
function HandMark({ m }: { m: MatchView }) {
  return byHand(m) ? (
    <span className="tag ev-hand" title={HAND_TITLE}>
      by hand
    </span>
  ) : null;
}
const HAND_TITLE = 'Result recorded by hand: played away from this device, or not played (a forfeit)';

function DeckName({ name, lib, label }: { name: string; lib: Lib; label?: string }) {
  const d = lib.deck(name);
  const copy = lib.copyText(name) !== null;
  return d ? (
    <a href={`#/deck?d=${encodeURIComponent(d.file)}`} title={entrantTitle(lib, name)}>
      {label ?? name}
      <CopyNote name={name} lib={lib} />
    </a>
  ) : (
    <span title={copy ? entrantTitle(lib, name) : label && label !== name ? name : undefined}>
      {label ?? name}
      <CopyNote name={name} lib={lib} />
    </span>
  );
}

/** The event's champion. `list` is the list it played (from the event file), shown with card images on request. */
export function Champion({ name, lib, note, noteTitle, list, team }: { name: string; lib: Lib; note?: string; /** the note's long form (a tooltip) */ noteTitle?: string; list?: { legends: string[]; main: string[] }; /** a team's players with their lists, and their decks' pages */ team?: { player: string; list: { legends: string[]; main: string[] }; href?: string }[] }) {
  const d = lib.deck(name);
  return (
    <div className="champion">
      {d && (
        <div style={{ width: 240, maxWidth: '100%' }}>
          <LegendStrip legends={d.deck.legends} height={90} />
        </div>
      )}
      <div>
        <div className="muted small">CHAMPION</div>
        <h3 style={{ margin: '2px 0' }}>
          🏆 <DeckName name={name} lib={lib} />
        </h3>
        <div className="row small">
          {d && <OriginBadge deck={d} />}
          {note && (
            <span className="muted" title={noteTitle}>
              {note}
            </span>
          )}
        </div>
        {team?.map((p) => (
          <details key={p.player} className="champion-list">
            <summary className="small">{p.player}</summary>
            {p.href && (
              <p className="small" style={{ margin: '4px 0' }}>
                <a href={p.href}>Deck page</a>
              </p>
            )}
            <DeckListCompact deck={p.list} />
          </details>
        ))}
        {list && !lib.teams && (
          <details className="champion-list">
            <summary className="small">Winning decklist</summary>
            <DeckListCompact deck={list} />
          </details>
        )}
      </div>
    </div>
  );
}

const roundTitle = (alive: number) => (alive === 2 ? 'Final' : alive === 4 ? 'Semifinals' : alive === 8 ? 'Quarterfinals' : `Round of ${alive}`);

/** Single-elimination bracket. Columns that have not been played yet show TBD slots. */
export function Bracket({
  rounds,
  size,
  seeds,
  champion,
  lib,
  onOpen,
}: {
  rounds: { name: string; matches: MatchView[] }[];
  size: number;
  seeds: string[];
  champion: string | null;
  lib: Lib;
  onOpen: (m: MatchView) => void;
}) {
  const seedOf = (name: string) => seeds.indexOf(name) + 1;
  const cols: { name: string; slots: (MatchView | null)[] }[] = [];
  for (let alive = size, i = 0; alive > 1; alive /= 2, i++) cols.push({ name: rounds[i]?.name ?? roundTitle(alive), slots: Array.from({ length: alive / 2 }, (_, k) => rounds[i]?.matches[k] ?? null) });
  return (
    <div className="bracket">
      {cols.map((col) => (
        <div key={col.name} className="bracket-col">
          <div className="bracket-title">{col.name}</div>
          {col.slots.map((m, k) =>
            m ? (
              <button key={k} className={`bracket-match ${m.live ? 'live' : ''}`} onClick={() => onOpen(m)} disabled={!m.b || (!m.games?.length && m.live)}>
                {[m.a, m.b].map((side, si) =>
                  side === null ? (
                    <div key={si} className="bracket-side lose">
                      <span className="seed" />
                      <span className="bname muted">bye</span>
                      <b />
                    </div>
                  ) : (
                    <div key={si} className={`bracket-side ${!m.winner ? '' : m.winner === side ? 'win' : 'lose'}`}>
                      <span className="seed">{seedOf(side) || ''}</span>
                      <span className="bname" title={entrantTitle(lib, side)}>
                        {midShort(side)}
                        <CopyNote name={side} lib={lib} />
                      </span>
                      <b>{m.b === null || (!m.games?.length && !m.winner && !m.live) ? '' : m.score[si]}</b>
                    </div>
                  ),
                )}
                {m.bestOf && <span className="bracket-bo muted">Bo{m.bestOf}</span>}
                {byHand(m) && (
                  <span className="bracket-bo muted" title={HAND_TITLE}>
                    by hand
                  </span>
                )}
              </button>
            ) : (
              <div key={k} className="bracket-match tbd">
                {[0, 1].map((si) => (
                  <div key={si} className="bracket-side">
                    <span className="seed" />
                    <span className="bname muted">TBD</span>
                    <b />
                  </div>
                ))}
              </div>
            ),
          )}
        </div>
      ))}
      <div className="bracket-col">
        <div className="bracket-title">Champion</div>
        <div className={`bracket-match champ ${champion ? '' : 'tbd'}`}>
          <div className={`bracket-side ${champion ? 'win' : ''}`}>
            <span className="seed">🏆</span>
            <span className="bname" title={champion ?? undefined}>
              {champion ? <DeckName name={champion} lib={lib} label={midShort(champion)} /> : <span className="muted">TBD</span>}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}


/**
 * Swiss standings. With `full`, adds game win %, play/draw splits and average game length. With `tiers`, each deck's
 * current Sim tier (from all recorded events, not this one) beside its name. `day2`: the decks that made day 2 of a
 * two-day event, marked.
 */
export function StandingsTable({ rows, cut, lib, full, tiers, day2 }: { rows: (StandingRow | { deck: string; mp: number; record: string; games: string; omw: number })[]; cut: number; lib: Lib; full?: boolean; tiers?: boolean; day2?: ReadonlySet<string> | null }) {
  return (
    <table className="small">
      <thead>
        <tr>
          <th>#</th>
          <th>{lib.teams ? 'Team' : lib.players ? 'Player' : 'Deck'}</th>
          <th>Pts</th>
          <th>Matches</th>
          <th>Games</th>
          <th title="Opponents' match-win % (tiebreak)">OMW</th>
          {full && (
            <>
              <th>Game win%</th>
              <th>On the play</th>
              <th>On the draw</th>
              <th>Avg turns</th>
            </>
          )}
        </tr>
      </thead>
      <tbody>
        {rows.map((s, i) => {
          const x = s as StandingRow;
          const rec = 'mw' in s ? `${x.mw}-${x.ml}` : s.record;
          const games = 'gw' in s ? `${x.gw}-${x.gl}` : (s as { games: string }).games;
          return (
            <tr key={s.deck} className={i < cut ? 'top-cut' : ''}>
              <td>{i + 1}</td>
              <td>
                <DeckName name={s.deck} lib={lib} />
                {tiers && (
                  <>
                    {' '}
                    <SimTierBadge tier={simTierFor(lib.base(s.deck))} />
                  </>
                )}
                {day2?.has(s.deck) && (
                  <>
                    {' '}
                    <span className="tag" title="Reached the points line on day 1 and played day 2">
                      day 2
                    </span>
                  </>
                )}
              </td>
              <td>{s.mp}</td>
              <td>{rec}</td>
              <td>{games}</td>
              <td>{Math.round(s.omw * 100)}%</td>
              {full && 'playG' in s && (
                <>
                  <td>
                    <Wr v={x.games ? (x.playW + x.drawW) / x.games : null} n={x.games} strong />
                  </td>
                  <td>
                    <Wr v={x.playG ? x.playW / x.playG : null} n={x.playG} />
                  </td>
                  <td>
                    <Wr v={x.drawG ? x.drawW / x.drawG : null} n={x.drawG} />
                  </td>
                  <td>{x.games ? (x.turns / x.games).toFixed(1) : '—'}</td>
                </>
              )}
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

const matches = (n: number) => `${n} match${n === 1 ? '' : 'es'}`;

/**
 * Rounds and their matches, newest last. `openLast` opens the latest round, `openFirst` the first (a plan before play);
 * `upcoming` labels rounds with no game played yet as planned. Hand-set pairings are marked "set by you". `day1`: a
 * two-day event's number of day-1 rounds; the rounds then show under "Day 1" and "Day 2".
 */
export function RoundList({
  rounds,
  onOpen,
  openLast,
  openFirst,
  lib,
  day1,
}: {
  rounds: { round: number; matches: MatchView[] }[];
  onOpen: (m: MatchView) => void;
  openLast?: boolean;
  openFirst?: boolean;
  /** the event's decks: a copy's name gets a title and screen-reader words saying which entry it is */
  lib?: Lib;
  day1?: number;
}) {
  // only a copy gets a title here, so an event without copies renders as before
  const title = (name: string) => (lib?.copyText(name) ? entrantTitle(lib, name) : undefined);
  const note = (name: string) => lib && <CopyNote name={name} lib={lib} />;
  return (
    <>
      {rounds.map((r, ri) => {
        const done = r.matches.filter((m) => m.winner && (!m.b || m.games?.length)).length;
        const started = r.matches.some((m) => m.games?.length || m.live);
        const set = r.matches.filter((m) => m.set).length;
        const row = (
          <details key={r.round} open={(openLast && ri === rounds.length - 1) || (openFirst && ri === 0)}>
            <summary className="small">
              Round {r.round} · {!started && done < r.matches.length ? `${matches(r.matches.length)} planned` : done < r.matches.length ? `${done}/${matches(r.matches.length)} done` : matches(r.matches.length)}
              {set > 0 && ` · ${set} set by you`}
            </summary>
            <div className="round-list">
              {r.matches.map((m, k) => (
                <button key={k} className={`match-row ${m.live ? 'live' : ''}`} onClick={() => onOpen(m)} disabled={!m.b || !m.games?.length}>
                  <span className={m.winner && m.b && m.games?.length && m.winner === m.a ? 'win' : ''} title={title(m.a)}>
                    {short(m.a)}
                    {note(m.a)}
                  </span>
                  <b>{m.b ? (m.games?.length || m.winner ? `${m.score[0]}–${m.score[1]}` : 'vs') : 'bye'}</b>
                  <span className={m.winner && m.winner === m.b ? 'win' : ''} title={m.b ? title(m.b) : undefined}>
                    {m.b ? short(m.b) : ''}
                    {m.b && note(m.b)}
                    {(m.set || m.bestOf || byHand(m)) && (
                      <span className="match-marks">
                        <MatchMarks m={m} />
                      </span>
                    )}
                  </span>
                </button>
              ))}
            </div>
          </details>
        );
        if (day1 === undefined || (ri !== 0 && r.round !== day1 + 1)) return row;
        return (
          <Fragment key={r.round}>
            <h4 className="dp-section-title" style={{ margin: '6px 0 2px' }}>
              Day {ri === 0 ? 1 : 2}
            </h4>
            {row}
          </Fragment>
        );
      })}
    </>
  );
}

/**
 * A two-day event's line, once day 1 is over: who made day 2 and where the lines fell (from the event's own matches,
 * src/lib/eventFacts.ts). How it runs is the header's format line already, so the long form is the line's title.
 * Nothing for any other event, or before day 1 is over.
 */
export function TwoDayLine({ setup, facts }: { setup: unknown; facts: TwoDayFacts | null }) {
  const note = twoDayNote(setup);
  const q = facts?.qualified;
  if (!note || !facts || !q) return null;
  const missed = facts.cutLine?.missedOnTiebreak.length ?? 0;
  return (
    <p className="small muted two-day-line" style={{ margin: '4px 0 0' }} title={note}>
      <b>
        {q.length} of {facts.entrants} made day 2
      </b>
      {q.length < 2
        ? ': no day 2 or top cut, the standings leader won.'
        : facts.nearest.length
          ? `; nearest miss ${facts.nearest[0]!.mp} points (${plural(facts.nearest.length, 'deck')}).`
          : '.'}
      {facts.cutLine && ` Top ${facts.cutLine.made.length} cut at ${facts.cutLine.last.mp} points${missed ? `; ${plural(missed, 'deck')} missed on tiebreakers` : ''}.`}
    </p>
  );
}

/** One standings table per round-robin group (rows keep the overall order, which ranks within each group too). */
export function GroupTables({ groups, rows, advance, lib }: { groups: { name: string; decks: string[] }[]; rows: Parameters<typeof StandingsTable>[0]['rows']; advance: number; lib: Lib }) {
  return (
    <div className="grid">
      {groups.map((g) => (
        <div key={g.name}>
          <h4 className="dp-section-title" style={{ margin: '4px 0' }}>
            {g.name}
          </h4>
          <StandingsTable rows={rows.filter((r) => g.decks.includes(r.deck))} cut={advance} lib={lib} />
        </div>
      ))}
    </div>
  );
}

/** What an event's standings table is called in its format. */
export function standingsTitle(kind: string | undefined, done: boolean): string {
  if (kind === 'matches') return 'Results';
  if (kind === 'round-robin') return done ? 'Final table' : 'Table';
  if (kind === 'single-elim') return 'Results by deck';
  return done ? 'Final standings' : 'Standings';
}

type EvDecks = Record<string, { legends: string[]; main: string[] }>;

// the visual replay (the board and the engine around a frame) loads when a game is replayed, not with the page
const ReplayBoard = lazy(() => import('./ReplayBoard').then((x) => ({ default: x.ReplayBoard })));

/** Match details: every game, with an exact re-simulation and turn-by-turn playback. */
export function MatchModal({
  m,
  decks,
  bot,
  lib,
  onClose,
  simVersion,
  bestOf,
  person,
  blankEddies,
  refused,
  games,
  deckLink,
}: {
  m: MatchView & { games: GameRec[] };
  /** the lists this match was played with, by name (src/lib/sealedRecord.ts matchPlay) */
  decks: EvDecks;
  bot: string;
  lib: Lib;
  onClose: () => void;
  /** the event's simulator version and best-of (Watch: a game of another version is refused) */
  simVersion?: number;
  bestOf?: number;
  /** a person plays or records this match (a played event): there is no bot game to watch, even before a game is in */
  person?: boolean;
  /** the event's games were played with this blank-Eddie rule (sealed play) */
  blankEddies?: BlankEddies;
  /** why the games of this event cannot be played again: shown instead of Watch, Replay, Review and the lists */
  refused?: string;
  /** a team match: who played each game, and where a player's deck is (its page, when it has one) */
  games?: TeamGame[];
  deckLink?: (player: string) => string | undefined;
}) {
  // "Watch": the match (or one game of it) as a spectator, played again in a worker and shown move by move
  const [watch, setWatch] = useState<WatchTarget | null>(null);
  // Watch plays an event game again with the event's bots, so it is never offered for a match a person decides
  const personMatch = !!person || m.games.some((g) => g.by);
  /** the two decks of a game, by name: the match's own sides, or the two players of a team match */
  const side = (i: number): [string, string] => (games?.[i] ? [games[i].a, games[i].b] : [m.a, m.b!]);
  const all = games ? games.flatMap((_, i) => side(i)) : m.b ? [m.a, m.b] : [m.a];
  const listed = !refused && !!m.b && all.every((n) => !!decks[n]);
  const watchTarget = (only?: number): WatchTarget | null =>
    listed && !personMatch && m.b
      ? {
          kind: 'match',
          names: [m.a, m.b],
          lists: [decks[side(0)[0]]!, decks[side(0)[1]]!],
          ...(games ? { sides: (i: number) => (games[i] ? { names: side(i), lists: [decks[side(i)[0]]!, decks[side(i)[1]]!] } : null) } : {}),
          bot,
          ...(blankEddies ? { blankEddies } : {}),
          ...(simVersion !== undefined ? { simVersion } : {}),
          // a team match has no early end: all its games are played
          ...(!games && (m.bestOf ?? bestOf) ? { bestOf: m.bestOf ?? bestOf } : {}),
          recorded: () => m.games,
          complete: () => !m.live && !!m.winner,
          live: () => !!m.live,
          ...(only !== undefined ? { only } : {}),
        }
      : null;
  const [replay, setReplay] = useState<{ i: number; data?: ReplayData; busy?: boolean; error?: string } | null>(null);
  const [review, setReview] = useState<{ i: number; req: ReviewRequest } | null>(null);
  const reviewGameAt = (i: number) => {
    const gm = m.games[i];
    const [a, b] = side(i);
    replayer.cancel();
    setReplay(null);
    setReview({ i, req: { kind: 'bots', decks: [gameDeck({ name: a, ...decks[a]! }), gameDeck({ name: b, ...decks[b]! })], seed: gm.seed, first: gm.first, bot, ...(blankEddies ? { blankEddies } : {}), rollouts: 8, withCoach: false } });
  };
  // The re-simulation runs in a worker: Close/Escape stay responsive, and closing the modal terminates it
  // (a cancelled run resolves to null and is ignored).
  const replayer = useReplayWorker();
  const play = async (i: number) => {
    const gm = m.games[i];
    const [a, b] = side(i);
    setReplay({ i, busy: true });
    try {
      const data = await replayer.start({ a: gameDeck({ name: a, ...decks[a]! }), b: gameDeck({ name: b, ...decks[b]! }), seed: gm.seed, seedB: gm.seed + 7777, first: gm.first, bot, ...(blankEddies ? { blankEddies } : {}) });
      if (data) setReplay({ i, data });
    } catch (e) {
      setReplay({ i, error: errorText(e) });
    }
  };
  const titleId = useId();
  const rec = replay ? m.games[replay.i] : null;
  const fin = replay?.data?.final;
  const same = fin && rec && (fin.winner === rec.winner || (fin.winner === null && rec.winner === 'tie'));
  return (
    <Modal labelledBy={titleId} onClose={onClose} className={replay?.data ? 'modal-wide' : undefined}>
      <h2 id={titleId} style={{ marginTop: 0 }}>
        <DeckName name={m.a} lib={lib} /> <span className="muted">vs</span> <DeckName name={m.b!} lib={lib} />
      </h2>
      <div className="stat" style={{ fontSize: '1.4rem' }}>
        {m.score[0]} – {m.score[1]}
        {m.winner ? ` · ${m.winner} wins` : ' · in progress'}
      </div>
      {games && <PickWords a={m.a} b={m.b!} games={games} />}
      {m.b && lib.base(m.a) === lib.base(m.b) && (
        <p className="small muted" style={{ margin: '4px 0 0' }}>
          A mirror match: both entries play {lib.base(m.a)}, so its games say nothing about the deck’s strength. Records and ratings by deck leave them out.
        </p>
      )}
      {refused && <p className="small muted">{refused}</p>}
      {watchTarget() && <WatchButton label="👁 Watch the match" onWatch={() => setWatch(watchTarget())} title="Watch every game of the match play out as a spectator, both hands face up; the result shows only when the game reaches it" />}
      <table className="small" style={{ marginTop: 8 }}>
        <thead>
          <tr>
            <th>Game</th>
            {games && <th>Players</th>}
            <th>On the play</th>
            <th>Winner</th>
            <th>Turns</th>
            <th>How</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {m.games.map((g, i) => (
            <tr key={g.seed}>
              <td>{i + 1}</td>
              {games && (
                <td>
                  <PlayerName name={side(i)[0]} href={deckLink?.(side(i)[0])} /> <span className="muted">vs</span> <PlayerName name={side(i)[1]} href={deckLink?.(side(i)[1])} />
                </td>
              )}
              <td>{g.first === 0 ? m.a : m.b}</td>
              <td>
                <b>{g.winner === 'tie' ? 'Draw' : g.winner === 0 ? m.a : m.b}</b>
              </td>
              <td>{g.by === 'hand' ? '—' : g.turns}</td>
              <td className="muted">{g.reason}</td>
              <td>
                {g.by ? (
                  // a person's game: no bot re-simulation (yours is in your practice history, with its Game review)
                  <span className="tag ev-hand">{g.by === 'hand' ? 'by hand' : 'played by you'}</span>
                ) : refused ? null : (
                <div className="row" style={{ gap: 4, flexWrap: 'nowrap' }}>
                  <WatchButton onWatch={() => setWatch(watchTarget(i))} ariaLabel={`Watch game ${i + 1} as a spectator`} />
                  <button onClick={() => (setReview(null), play(i))} disabled={replay?.busy} title="Replay this game with its whole log: click any line to see the board then">
                    ▶ Replay
                  </button>
                  <button className="ghost" onClick={() => reviewGameAt(i)} title="Score every decision both bots made">
                    🔍 Review
                  </button>
                </div>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {listed && (
        <details className="match-lists">
          <summary className="small">Decklists</summary>
          <div className="grid cols-2">
            {all.map((n, i) => (
              <div key={n}>
                <h3 className="dp-section-title rule-head">
                  {games && <span className="muted">{i % 2 ? m.b : m.a}: </span>}
                  {n}
                </h3>
                <DeckListCompact deck={decks[n]} noDialog />
              </div>
            ))}
          </div>
        </details>
      )}
      {review && <ReviewPanel key={review.i} req={review.req} title={`Game ${review.i + 1} review`} expect={m.games[review.i].winner} />}
      {replay?.busy && <p className="muted">Re-simulating game {replay.i + 1} with the same seed and bots…</p>}
      {replay?.error && (
        <p className="small" style={{ color: 'var(--red)' }}>
          ⚠ Game {replay.i + 1} could not be re-simulated: {replay.error}
        </p>
      )}
      {replay?.data && (
        <>
          <h3 style={{ marginBottom: 4 }}>
            Game {replay.i + 1}{' '}
            <span className="muted small">({same ? 'replay matches the recorded result' : 'replay differs from the record: bot settings changed since'}) · click any line of the log to see the board at that moment</span>
          </h3>
          <Suspense fallback={<p className="muted small">Loading the board…</p>}>
            <ReplayBoard data={replay.data} names={side(replay.i)} />
          </Suspense>
        </>
      )}
      {watch && <WatchHost target={watch} onClose={() => setWatch(null)} />}
    </Modal>
  );
}

const PlayerName = ({ name, href }: { name: string; href?: string }) => (href ? <a href={href}>{name}</a> : <>{name}</>);

/** A team match's coin flip and picks, in words. */
function PickWords({ a, b, games }: { a: string; b: string; games: TeamGame[] }) {
  const team = (by: 0 | 1) => (by === 0 ? a : b);
  const first = games[0]!.by!;
  const pair = (g: TeamGame, by: 0 | 1) => (by === 0 ? `${g.a} against ${g.b}` : `${g.b} against ${g.a}`);
  return (
    <p className="small muted" style={{ margin: '4px 0 0' }}>
      The coin flip let {team(first)} pick first: {pair(games[0]!, first)}. {team((1 - first) as 0 | 1)} then picked {pair(games[1]!, (1 - first) as 0 | 1)}. {games[2]!.a} and {games[2]!.b} were left over. All three games are played.
    </p>
  );
}

const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? '' : w.endsWith('ch') ? 'es' : 's'}`;

function finishWords(b: BestFinish | null): string {
  if (!b) return '—';
  if (b.kind === 'champion') return 'Won the event';
  if (b.kind === 'bracket') return `Reached the ${b.round.toLowerCase()}`;
  return `${ordinal(b.place)} of ${b.of}`;
}

/**
 * "By deck": for an event where a deck was entered more than once, each such deck's entries with their results put
 * together (every finished match, bracket included), the mirror games between its own entries counted apart, and its
 * best finish. Nothing for an event without copies.
 */
export function ByDeckSummary({ ev, lib }: { ev: ByDeckEvent; lib: Lib }) {
  const titleId = useId();
  if (!lib.hasCopies) return null;
  const rows = byDeck(ev, lib.base);
  if (!rows.length) return null;
  return (
    <section className="by-deck" aria-labelledby={titleId}>
      <h4 id={titleId} className="dp-section-title" style={{ margin: '12px 0 4px' }}>
        By deck
      </h4>
      <p className="small muted" style={{ margin: '0 0 4px' }}>
        Decks entered more than once, with the results of their entries put together (bracket matches included). Games between two entries of the same deck are
        mirror games: they are counted apart, because they say nothing about the deck’s strength.
      </p>
      <div className="scroll-x">
        <table className="small">
          <thead>
            <tr>
              <th>Deck</th>
              <th>Entries</th>
              <th title="Matches won and lost against other decks">Matches</th>
              <th title="Games won and lost (and tied) against other decks">Games</th>
              <th title="Games between two entries of this deck, not counted in its record">Mirror games</th>
              <th>Best finish</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.deck}>
                <td>
                  <DeckName name={r.deck} lib={lib} />
                </td>
                <td title={r.entries.join(', ')}>{r.entries.length}</td>
                <td>
                  {recordText(r.matches.won, r.matches.lost)}
                  {r.byes > 0 && <span className="muted"> (+{plural(r.byes, 'bye')})</span>}
                </td>
                <td>{recordText(r.games.won, r.games.lost, r.games.tied)}</td>
                <td>{r.mirror.matches ? `${plural(r.mirror.games, 'game')} in ${plural(r.mirror.matches, 'match')}` : 'none'}</td>
                <td>
                  {finishWords(r.best)}
                  {r.best && <span className="muted"> ({r.best.entry})</span>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
