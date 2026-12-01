// Sealed packs as opened, and what is published and assumed about them (docs/SEALED.md). Brings the pack contents: loaded with a
// sealed event's panel only.
import { PACK_CONTENTS, SOURCES, type SealedFormat, type SourceKey } from '../../../content/sealed/packContents';
import type { OpenedPack, Printing } from '../../../lib/sealedPools';
import { CardMention } from '../CardMention';
import { cardName } from './parts';

/** What is published about the packs and what is assumed, once, with the sources. */
export function ContentsLine({ format }: { format: SealedFormat }) {
  const { slots, cards } = PACK_CONTENTS.booster;
  const of = (f: object) => ('source' in f ? [(f as { source: SourceKey }).source, ...((f as { also?: readonly SourceKey[] }).also ?? [])] : []);
  const keys = [...new Set([...of(PACK_CONTENTS.boosters[format]), ...(format === 'prerelease' ? of(PACK_CONTENTS.kit.legendPool) : []), ...of(slots)])];
  return (
    <p className="small muted" style={{ marginTop: 0 }}>
      A deck builder (a bot) built every deck. Published: the packs a {format === 'chooms-sealed' ? 'team' : 'player'} gets, what a pack of {cards.value} holds ({slots.value.Common} Commons, {slots.value.Uncommon} Uncommons, {slots.value.rarePlus} Rares or better) and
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

/** The printings worth a word: everything but a Common and an Uncommon. */
export const PRINTED: Readonly<Partial<Record<Printing, string>>> = { Rare: 'Rare', Epic: 'Epic Rare', Secret: 'Secret Rare', Iconic: 'Iconic Rare', 'Kit Legend': 'kit Legend', Promo: 'promo' };

export function Pack({ pack }: { pack: OpenedPack }) {
  const title = pack.kind === 'booster' ? `Pack ${pack.n}${pack.afterRound ? ` (after round ${pack.afterRound})` : ''}` : pack.kind === 'promo' ? 'Promo' : 'Kit Legends';
  return (
    <li>
      <b>{title}:</b>{' '}
      {pack.cards.map((c, i) => {
        const as = PRINTED[c.as];
        return (
          <span key={i}>
            {i > 0 && ' · '}
            <CardMention id={c.id}>{cardName(c.id)}</CardMention>
            {as && pack.kind === 'booster' && <span className="muted"> ({as})</span>}
          </span>
        );
      })}
    </li>
  );
}
