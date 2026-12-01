// A deck list in short, for the sealed and team panels and their command line. Pure.
import { CARD_BY_ID } from '../engine/cards';
import type { CardType, Color, DeckList } from '../engine/types';

/** A list in short: colors of the main deck, counts by type, average cost. */
export interface ListFacts {
  colors: Color[];
  cards: number;
  units: number;
  gear: number;
  programs: number;
  averageCost: number;
  legends: string[];
}
const COLORS: readonly Color[] = ['Red', 'Blue', 'Green', 'Yellow'];

export function listFacts(list: Pick<DeckList, 'legends' | 'main'>): ListFacts {
  const main = list.main.flatMap((id) => (Object.hasOwn(CARD_BY_ID, id) ? [CARD_BY_ID[id]!] : []));
  const type = (t: CardType) => main.filter((c) => c.type === t).length;
  return {
    colors: COLORS.filter((k) => main.some((c) => c.color === k)),
    cards: list.main.length,
    units: type('Unit'),
    gear: type('Gear'),
    programs: type('Program'),
    averageCost: main.length ? Math.round((10 * main.reduce((a, c) => a + (c.cost ?? 0), 0)) / main.length) / 10 : 0,
    legends: list.legends,
  };
}
