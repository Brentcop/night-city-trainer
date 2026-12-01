// The teams of a Chooms event (docs/CHOOMS.md): each team with its match record, its three players with their decks and their
// own game records, and what the captains judged by. Used by the runner's result and the Tournaments page, loaded by them only
// for a team event; a sealed event's packs (TeamPool.tsx) load when a team is opened. The event is untrusted: a record that
// cannot be read shows one sentence.
import { lazy, Suspense, useMemo, useState } from 'react';
import { listFacts } from '../../../lib/listFacts';
import { playerRecords, readTeams, teamFormatOf, type TeamBlock, type TeamMatch } from '../../../lib/teamRecord';
import { tierLabel } from '../../../ai/tiers';
import type { TourneyEvent } from '../../../lib/tournament';
import { CardMention } from '../CardMention';
import { DeckListCompact } from '../DeckCards';
import { cardName, Colors, known, plural } from '../sealed/parts';
import '../../sealed.css';

const TeamPool = lazy(() => import('./TeamPool'));

export interface TeamPanelEvent {
  decks: TourneyEvent['decks'];
  rounds: readonly { round: number; matches: readonly TeamMatch[] }[];
  bracket: readonly { matches: readonly TeamMatch[] }[];
  config?: { seed?: unknown };
}
type Standing = { deck?: unknown; mw?: unknown; ml?: unknown };
type Records = ReturnType<typeof playerRecords>;
/** A player's deck page, when the deck has one. */
export type DeckLink = (player: string) => string | undefined;

export default function TeamPanel({ ev, deckLink }: { ev: TeamPanelEvent; deckLink: DeckLink }) {
  const block = readTeams(ev);
  const records = useMemo<Records>(() => (block ? playerRecords(block, ev) : new Map()), [block, ev]);
  if (!teamFormatOf(ev)) return null;
  return (
    <div className="panel sealed-panel">
      <h3 style={{ marginTop: 0 }}>Teams</h3>
      {block ? (
        <>
          <Basis b={block} />
          {ranked(ev, block).map(({ team, record }) => (
            <Team key={team} team={team} record={record} ev={ev} b={block} records={records} deckLink={deckLink} />
          ))}
        </>
      ) : (
        <p className="small muted">This event’s record of its teams can’t be read, so they are not shown.</p>
      )}
    </div>
  );
}

/** The teams in standings order, with their match record when there is one. */
function ranked(ev: TeamPanelEvent, b: TeamBlock): { team: string; record: string | null }[] {
  const s = (ev as { standings?: unknown }).standings;
  const rows = (Array.isArray(s) ? (s as Standing[]) : []).filter((r) => r && typeof r.deck === 'string' && Object.hasOwn(b.teams, r.deck));
  const seen = new Map(rows.map((r) => [r.deck as string, Number.isInteger(r.mw) && Number.isInteger(r.ml) ? `${String(r.mw)}–${String(r.ml)}` : null]));
  for (const t of Object.keys(b.teams)) if (!seen.has(t)) seen.set(t, null);
  return [...seen].map(([team, record]) => ({ team, record }));
}

/** What the captains judged by, once, and what is our reading of the rules. */
function Basis({ b }: { b: TeamBlock }) {
  const e = b.estimates;
  const judged =
    'pairs' in e
      ? `${
          e.from
            ? `The captains judged a game by our head-to-heads: ${e.from.games.toLocaleString('en-US')} recorded games${e.from.bot ? ` of the ${tierLabel(e.from.bot)} bots` : ''}${e.from.simVersion !== null ? ` on simulator v${e.from.simVersion}` : ''}, shrunk toward the power ratings, as they were when the event was made.`
            : 'The captains had no head-to-heads, so they took every game to be even.'
        }${e.from && e.unknown?.length ? ` Without a rating, taken as average: ${e.unknown.join(', ')}.` : ''} A captain is taken to know a rival’s deck by its Legends.`
      : 'The captains judged a game by the deck builder’s scores: their own players’ decks whole, a rival’s by its Legends only (all that is shown), with an average main deck under them.';
  return (
    <p className="small muted" style={{ marginTop: 0 }}>
      {judged} Our reading of “take turns picking”: the first captain picks one pairing of the nine, the other one of the four left, and the last follows.
    </p>
  );
}

function Team({ team, record, ev, b, records, deckLink }: { team: string; record: string | null; ev: TeamPanelEvent; b: TeamBlock; records: Records; deckLink: DeckLink }) {
  const [open, setOpen] = useState(false);
  const players = b.teams[team]!;
  const score = (p: string) => `${records.get(p)!.won}–${records.get(p)!.lost}`;
  return (
    <details className="sealed-player" onToggle={(e) => setOpen(e.currentTarget.open)}>
      <summary className="small">
        <b>{team}</b>
        {record && <> · {record}</>} · <span className="muted">{players.map((p) => `${b.sealed ? p.replace(`${team} · `, '') : p} ${score(p)}`).join(' · ')}</span>
      </summary>
      {open && (
        <div className="sealed-cards">
          {players.map((p, k) => (
            <Player key={p} player={p} captain={k === 0} list={ev.decks[p]!} score={score(p)} href={deckLink(p)} blanks={!!b.sealed} />
          ))}
          {b.sealed && (
            <Suspense fallback={<p className="small muted">Loading the packs…</p>}>
              <TeamPool ev={ev} b={b} team={team} />
            </Suspense>
          )}
        </div>
      )}
    </details>
  );
}

function Player({ player, captain, list, score, href, blanks }: { player: string; captain: boolean; list: { legends: string[]; main: string[] }; score: string; href?: string; blanks: boolean }) {
  const f = listFacts(list);
  const missing = blanks ? Math.max(0, 3 - f.legends.length) : 0;
  return (
    <section aria-label={player}>
      <h4 className="dp-section-title">
        {href ? <a href={href}>{player}</a> : player} {captain && <span className="tag">captain</span>}
      </h4>
      <p className="small" style={{ margin: '0 0 4px' }}>
        Games {score} · <Colors colors={f.colors} />·{' '}
        {known(f.legends).map((id, i) => (
          <span key={id}>
            {i > 0 && ' / '}
            <CardMention id={id}>{cardName(id)}</CardMention>
          </span>
        ))}
        {missing > 0 && `${f.legends.length ? ' / ' : ''}${plural(missing, 'blank Eddie')}`}
        <span className="muted">
          {' '}
          · {plural(f.units, 'Unit')}, {f.gear} Gear, {plural(f.programs, 'Program')}, average cost {f.averageCost}
        </span>
      </p>
      <details>
        <summary className="small">Deck list</summary>
        <DeckListCompact deck={{ legends: known(list.legends), main: known(list.main) }} />
      </details>
    </section>
  );
}
