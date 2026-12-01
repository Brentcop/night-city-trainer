// A cyberpunk-tcg-sim.online deck-builder link for a deck (the Decks page's export, components/DeckExport.tsx), written
// in the form of the site's own links, as recorded on the `// Source:` lines of data/decks/import-*.txt:
//   https://cyberpunk-tcg-sim.online/deck-builder/?deck=cb-<id>:<n>,…&sideboard=cb-<id>:<n>,…&type=cyberpunk&name=…
// The first three entries are the Legends. Pure text: nothing here requests the site, and whether the site opens a link
// made here has not been checked. The reader of such links is decodeDeckBuilder (src/lib/deckImport.ts), which this
// module does not import, so the Decks page stays free of it; tests/sim-link.test.tsx holds the two together.
import { CARD_BY_ID } from '../engine/cards';
import { counts } from '../engine/deck';
import type { DeckList } from '../engine/types';
import { cleanText } from './cleanText';

const DECK_BUILDER = 'https://cyberpunk-tcg-sim.online/deck-builder/';

/** The longest name a link carries: the recorded links cut theirs at 60 characters. */
export const SIM_NAME_MAX = 60;

/** A card as the site's links write it: "cb-" and this project's id with dashes (not the card's `eid`, which differs for accented names). */
export const simCardRef = (id: string): string => `cb-${id.replace(/_/g, '-')}`;

/** The name as the link carries it: cleaned as the reader cleans it, cut, and without half of a broken character pair (it cannot be encoded). */
const linkName = (name: string): string => cleanText(name.replace(/[\ud800-\udfff]/gu, ''), SIM_NAME_MAX).trim();

/** encodeURIComponent, with the apostrophe written %27 as in the recorded links. */
const encode = (s: string): string => encodeURIComponent(s).replace(/'/g, '%27');

const entries = (ids: string[]): string => [...counts(ids)].map(([id, n]) => `${simCardRef(id)}:${n}`).join(',');

export type SimLink = { ok: true; link: string } | { ok: false; why: string };

/** The deck's link, or one plain sentence saying why it has none. */
export function simDeckLink(deck: Pick<DeckList, 'name' | 'legends' | 'main' | 'sideboard'>): SimLink {
  const unknown = [...deck.legends, ...deck.main, ...deck.sideboard].find((id) => !Object.prototype.hasOwnProperty.call(CARD_BY_ID, id));
  if (unknown !== undefined) return { ok: false, why: `No link: “${unknown}” is not a card this trainer knows.` };
  // the first three entries are read as the Legends, so with any other number a card would change places
  if (deck.legends.length !== 3 || new Set(deck.legends).size !== 3) return { ok: false, why: 'No link: the deck needs exactly three different Legends.' };
  if (!deck.main.length) return { ok: false, why: 'No link: the main deck is empty.' };
  const name = linkName(deck.name);
  const parts = [`deck=${entries(deck.legends)},${entries(deck.main)}`];
  if (deck.sideboard.length) parts.push(`sideboard=${entries(deck.sideboard)}`);
  parts.push('type=cyberpunk');
  if (name) parts.push(`name=${encode(name)}`);
  return { ok: true, link: `${DECK_BUILDER}?${parts.join('&')}` };
}
