// A sealed event's players (docs/SEALED.md "Events"): record, colours, Legends and counts of each, and on request the deck,
// the cards left out, the packs as they were opened and, for Chroming Up, what each rebuild changed. Used by the runner's
// result and the Tournaments page, and loaded by them only for a sealed event (it brings the packs and the deck builder).
// The event is untrusted (a saved run, an opened file): a record that cannot be read shows one sentence.
import { useMemo, useState } from 'react';
import { deckChange } from '../../../lib/sealedBuild';
import { decksOf, listFacts, readSealed, reopen, sealedFormatOf, storedCards, type SealedPlayer, type StoredList } from '../../../lib/sealedEvent';
import { poolIds } from '../../../lib/sealedPools';
import type { DeckList } from '../../../engine/types';
import { CardMention } from '../CardMention';
import { DeckListCompact } from '../DeckCards';
import { Cards, cardName, Colors, known, plural, Unused } from './parts';
import { ContentsLine, Pack } from './Packs';
import '../../sealed.css';

/** The parts of a sealed event (recorded, saved or running) the panel reads. */
export interface SealedPanelEvent {
  decks: Record<string, StoredList>;
  rounds: readonly { round: number }[];
  /** absent on a recorded event (it is over) */
  phase?: string;
  config?: { seed?: unknown; rounds?: unknown };
}
type Standing = { deck?: unknown; mw?: unknown; ml?: unknown };

export default function SealedPanel({ ev }: { ev: SealedPanelEvent }) {
  const format = sealedFormatOf(ev);
  const block = useMemo(() => readSealed(ev), [ev]);
  if (!format) return null;
  return (
    <div className="panel sealed-panel">
      <h3 style={{ marginTop: 0 }}>Players, packs and decks</h3>
      {block ? (
        <>
          <ContentsLine format={format} />
          {ranked(ev).map(({ player, record }) => (
            <Player key={player} who={player} record={record} ev={ev} p={block.players[player]!} blanks={!!block.blankEddies} />
          ))}
        </>
      ) : (
        <p className="small muted">This event’s record of its packs and decks can’t be read, so they are not shown.</p>
      )}
    </div>
  );
}

/** The players in standings order, with their match record when there is one. */
function ranked(ev: SealedPanelEvent): { player: string; record: string | null }[] {
  const s = (ev as { standings?: unknown }).standings;
  const rows = (Array.isArray(s) ? (s as Standing[]) : []).filter((r) => r && typeof r.deck === 'string' && Object.hasOwn(ev.decks, r.deck));
  const seen = new Map(rows.map((r) => [r.deck as string, Number.isInteger(r.mw) && Number.isInteger(r.ml) ? `${String(r.mw)}–${String(r.ml)}` : null]));
  for (const n of Object.keys(ev.decks)) if (!seen.has(n)) seen.set(n, null);
  return [...seen].map(([player, record]) => ({ player, record }));
}

function Player({ who, record, ev, p, blanks }: { who: string; record: string | null; ev: SealedPanelEvent; p: SealedPlayer; blanks: boolean }) {
  const [open, setOpen] = useState(false);
  // while the event runs, only the decks it has come to: round 3 is not given away in round 1
  const over = ev.phase === undefined || ev.phase === 'done';
  const decks = decksOf(ev.decks[who]!, p).filter((d) => over || d.afterRound === 0 || d.afterRound < ev.rounds.length);
  const last = decks[decks.length - 1]!;
  const f = listFacts(last.list);
  const missing = blanks ? Math.max(0, 3 - f.legends.length) : 0;
  return (
    <details className="sealed-player" onToggle={(e) => setOpen(e.currentTarget.open)}>
      <summary className="small">
        <b>{who}</b>
        {record && <> · {record}</>} · <Colors colors={f.colors} />·{' '}
        {known(f.legends).map((id, i) => (
          <span key={id}>
            {i > 0 && ' / '}
            <CardMention id={id} passive>
              {cardName(id)}
            </CardMention>
          </span>
        ))}
        {missing > 0 && `${f.legends.length ? ' / ' : ''}${plural(missing, 'blank Eddie')}`}{' '}
        <span className="muted">
          · {plural(f.units, 'Unit')}, {f.gear} Gear, {plural(f.programs, 'Program')}, average cost {f.averageCost}
        </span>
      </summary>
      {open && <PlayerCards who={who} ev={ev} p={p} decks={decks} over={over} />}
    </details>
  );
}

type Stage = ReturnType<typeof decksOf>[number];

function PlayerCards({ who, ev, p, decks, over }: { who: string; ev: SealedPanelEvent; p: SealedPlayer; decks: Stage[]; over: boolean }) {
  const again = useMemo(() => reopen(ev, who), [ev, who]);
  const last = decks[decks.length - 1]!;
  const pool = again.stages?.filter((s) => s.afterRound <= last.afterRound).pop()?.pool;
  // without the packs, the stored cards are everything opened by the end
  const opened = pool ? poolIds(pool) : over ? storedCards(ev.decks[who]!, p) : null;
  const built = (s: Stage) => ({ deck: s.list as Pick<DeckList, 'legends' | 'main'>, colors: listFacts(s.list).colors });
  const shown = (list: Stage['list']) => ({ legends: known(list.legends), main: known(list.main) });
  return (
    <div className="sealed-cards">
      <section aria-label={`${who}’s deck`}>
        <h4 className="dp-section-title">{decks.length > 1 ? `Deck after round ${last.afterRound}` : 'Deck'}</h4>
        <DeckListCompact deck={shown(last.list)} />
      </section>
      {decks.length > 1 && (
        <section aria-label={`${who}’s earlier decks`}>
          <h4 className="dp-section-title">What changed</h4>
          <ul className="small">
            {decks.slice(1).map((s, i) => {
              const c = deckChange(built(decks[i]!), built(s));
              return (
                <li key={s.afterRound}>
                  After round {s.afterRound}:{' '}
                  {!c.in.length && !c.out.length ? (
                    'no change.'
                  ) : (
                    <>
                      <b>in</b> <Cards cards={c.in} />; <b>out</b> <Cards cards={c.out} />
                      {c.colors[0].join() !== c.colors[1].join() && (
                        <>
                          ; colours {c.colors[0].join(', ')} to {c.colors[1].join(', ')}
                        </>
                      )}
                      .
                    </>
                  )}
                </li>
              );
            })}
          </ul>
          {decks.slice(0, -1).map((s) => (
            <details key={s.afterRound}>
              <summary className="small">{s.afterRound ? `Deck after round ${s.afterRound}` : 'Deck before round 1'}</summary>
              <DeckListCompact deck={shown(s.list)} />
            </details>
          ))}
        </section>
      )}
      {opened && <Unused opened={known(opened)} played={[...last.list.legends, ...last.list.main]} />}
      {again.stages === null ? (
        <p className="small muted">The packs: {again.why.charAt(0).toLowerCase() + again.why.slice(1)}</p>
      ) : (
        pool && (
          <section aria-label={`${who}’s packs`}>
            <h4 className="dp-section-title">Packs as opened</h4>
            <ul className="small sealed-packs">
              {pool.packs.map((x) => (
                <Pack key={x.n} pack={x} />
              ))}
            </ul>
          </section>
        )
      )}
    </div>
  );
}
