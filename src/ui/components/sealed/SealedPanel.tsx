// A sealed event's players (docs/SEALED.md "Events"): record, colours, Legends and counts of each, and on request the deck,
// the cards left out, the packs as they were opened and, for Chroming Up, what each rebuild changed. Used by the runner's
// result and the Tournaments page, and loaded by them only for a sealed event (it brings the packs and the deck builder).
// The event is untrusted (a saved run, an opened file): a record that cannot be read shows one sentence.
import { useMemo, useState } from 'react';
import { CARD_BY_ID, cardLabel } from '../../../engine/cards';
import { counts } from '../../../engine/deck';
import { PACK_CONTENTS, SOURCES, type SourceKey } from '../../../content/sealed/packContents';
import { groupDeck } from '../../../lib/deckCards';
import { deckChange } from '../../../lib/sealedBuild';
import { decksOf, listFacts, readSealed, reopen, sealedFormatOf, storedCards, type SealedEventFormat, type SealedPlayer, type StoredList } from '../../../lib/sealedEvent';
import { poolIds, type OpenedPack, type Printing } from '../../../lib/sealedPools';
import type { DeckList } from '../../../engine/types';
import { CardMention } from '../CardMention';
import { DeckListCompact } from '../DeckCards';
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

const known = (ids: readonly string[]) => ids.filter((id) => Object.hasOwn(CARD_BY_ID, id));
const name = (id: string) => cardLabel(CARD_BY_ID[id]!);
const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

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

/** What is published about the packs and what is assumed, once, with the sources. */
function ContentsLine({ format }: { format: SealedEventFormat }) {
  const { slots, cards } = PACK_CONTENTS.booster;
  const of = (f: object) => ('source' in f ? [(f as { source: SourceKey }).source, ...((f as { also?: readonly SourceKey[] }).also ?? [])] : []);
  const keys = [...new Set([...of(PACK_CONTENTS.boosters[format]), ...(format === 'prerelease' ? of(PACK_CONTENTS.kit.legendPool) : []), ...of(slots)])];
  return (
    <p className="small muted" style={{ marginTop: 0 }}>
      A deck builder (a bot) built every deck. Published: the packs a player gets, what a pack of {cards.value} holds ({slots.value.Common} Commons, {slots.value.Uncommon} Uncommons, {slots.value.rarePlus} Rares or better) and
      roughly how often the best Rares come. Our assumption: how those better cards are drawn, that a Legend comes like any card of its rarity, and that packs do not depend on each other. Sources:{' '}
      {keys.map((k, i) => (
        <span key={k}>
          {i > 0 && '; '}
          <a href={SOURCES[k].url} target="_blank" rel="noreferrer">
            {SOURCES[k].title}
          </a>
        </span>
      ))}
      .
    </p>
  );
}

const Colors = ({ colors }: { colors: readonly string[] }) => (
  <>
    {colors.map((c) => (
      <span key={c} className="color-name">
        <span className={`dot ${c}`} aria-hidden="true" /> {c}{' '}
      </span>
    ))}
  </>
);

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
              {name(id)}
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

/** "2 Card · Card": mentions with their copies (card names have commas of their own). */
function Cards({ cards }: { cards: readonly { id: string; n: number }[] }) {
  const list = cards.filter((c) => Object.hasOwn(CARD_BY_ID, c.id));
  if (!list.length) return <>nothing</>;
  return (
    <>
      {list.map((c, i) => (
        <span key={c.id}>
          {i > 0 && ' · '}
          {c.n > 1 && `${c.n} `}
          <CardMention id={c.id}>{name(c.id)}</CardMention>
        </span>
      ))}
    </>
  );
}

/** The cards opened and not in the deck, by type. */
function Unused({ opened, played }: { opened: string[]; played: string[] }) {
  const left = counts(opened);
  for (const [id, n] of counts(played)) left.set(id, (left.get(id) ?? 0) - n);
  const rest = [...left].flatMap(([id, n]) => (n > 0 ? Array<string>(n).fill(id) : []));
  const legends = rest.filter((id) => CARD_BY_ID[id]!.type === 'Legend');
  const groups = groupDeck({ legends: [], main: rest.filter((id) => CARD_BY_ID[id]!.type !== 'Legend') }).filter((g) => g.total > 0);
  return (
    <section aria-label="Cards not played">
      <h4 className="dp-section-title">Not played ({rest.length})</h4>
      <ul className="small">
        {legends.length > 0 && (
          <li>
            Legends: <Cards cards={[...counts(legends)].map(([id, n]) => ({ id, n }))} />
          </li>
        )}
        {groups.map((g) => (
          <li key={g.key}>
            {g.label}: <Cards cards={g.cards} />
          </li>
        ))}
      </ul>
    </section>
  );
}

/** The printings worth a word: everything but a Common and an Uncommon. */
const PRINTED: Readonly<Partial<Record<Printing, string>>> = { Rare: 'Rare', Epic: 'Epic Rare', Secret: 'Secret Rare', Iconic: 'Iconic Rare', 'Kit Legend': 'kit Legend', Promo: 'promo' };

function Pack({ pack }: { pack: OpenedPack }) {
  const title = pack.kind === 'booster' ? `Pack ${pack.n}${pack.afterRound ? ` (after round ${pack.afterRound})` : ''}` : pack.kind === 'promo' ? 'Promo' : 'Kit Legends';
  return (
    <li>
      <b>{title}:</b>{' '}
      {pack.cards.map((c, i) => {
        const as = PRINTED[c.as];
        return (
          <span key={i}>
            {i > 0 && ' · '}
            <CardMention id={c.id}>{name(c.id)}</CardMention>
            {as && pack.kind === 'booster' && <span className="muted"> ({as})</span>}
          </span>
        );
      })}
    </li>
  );
}
