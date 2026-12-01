// The parts the sealed players' panel (SealedPanel.tsx) and the teams' panel (../teams/TeamPanel.tsx) share that need no packs:
// card names, colours, the cards left out. The packs themselves are Packs.tsx.
import { CARD_BY_ID, cardLabel } from '../../../engine/cards';
import { counts } from '../../../engine/deck';
import { groupDeck } from '../../../lib/deckCards';
import { CardMention } from '../CardMention';

export const known = (ids: readonly string[]) => ids.filter((id) => Object.hasOwn(CARD_BY_ID, id));
export const cardName = (id: string) => cardLabel(CARD_BY_ID[id]!);
export const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

export const Colors = ({ colors }: { colors: readonly string[] }) => (
  <>
    {colors.map((c) => (
      <span key={c} className="color-name">
        <span className={`dot ${c}`} aria-hidden="true" /> {c}{' '}
      </span>
    ))}
  </>
);

/** "2 Card · Card": mentions with their copies (card names have commas of their own). */
export function Cards({ cards }: { cards: readonly { id: string; n: number }[] }) {
  const list = cards.filter((c) => Object.hasOwn(CARD_BY_ID, c.id));
  if (!list.length) return <>nothing</>;
  return (
    <>
      {list.map((c, i) => (
        <span key={c.id}>
          {i > 0 && ' · '}
          {c.n > 1 && `${c.n} `}
          <CardMention id={c.id}>{cardName(c.id)}</CardMention>
        </span>
      ))}
    </>
  );
}

/** The cards opened and not in the deck, by type. */
export function Unused({ opened, played }: { opened: string[]; played: string[] }) {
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
