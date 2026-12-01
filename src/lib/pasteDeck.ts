// What the deck editor's "Import a deck list" box makes of a pasted text (src/ui/pages/Decks.tsx): a deck list or sim JSON
// goes to parseDeck, and one cyberpunk-tcg-sim.online deck-builder link, which carries its list in the address, to the
// import code's reader (src/lib/deckImport.ts), which is loaded only then. No link is ever opened: one this box cannot read
// is refused with the reason. A link's text is untrusted: cleaned and capped, shown as plain text only.
import { parseDeck } from '../engine/deck';
import type { DeckList } from '../engine/types';
import { cleanText } from './cleanText';

export type Pasted = { ok: true; deck: DeckList; said: string } | { ok: false; why: string };

/** "https://…", or a host and a slash ("cyberpunk-tcg-sim.online/deck-builder/…"): no card name or list line looks like it. */
const LINK = /^(?:[a-z][a-z0-9+.-]*:\/\/|(?:[a-z0-9-]+\.)+[a-z]{2,}\/)\S*$/i;

const READS = 'This box reads a pasted deck list, or one cyberpunk-tcg-sim.online deck-builder link that has the list in it. It opens no pages.';
const PAGES = 'A page on choom.gg or cyberpunk-tcg-sim.online is read through “Import decks” on the admin page (#/admin); or copy the list from the page and paste that here.';

/**
 * The links a pasted text is about, when it is about links and not a list: one line with a link in it (words around it
 * are ignored), or nothing but links. Empty for a deck list or sim JSON.
 */
export function pastedLinks(text: string): string[] {
  const t = text.trim();
  if (t.startsWith('{')) return [];
  const tokens = t.split(/\s+/).map((w) => cleanText(w, Infinity)).filter(Boolean);
  const links = tokens.filter((w) => LINK.test(w));
  return links.length === tokens.length || !/[\r\n]/.test(t) ? links : [];
}

/** The deck a pasted text describes, or why there is none, each in plain words. */
export async function readPaste(text: string): Promise<Pasted> {
  const links = pastedLinks(text);
  if (!links.length) {
    const { deck, errors } = parseDeck(text, 'Imported deck');
    return { ok: true, deck, said: errors.length ? `Imported with ${errors.length} unrecognized line(s): ${errors.slice(0, 5).join(' | ')}` : `Imported "${deck.name}".` };
  }
  if (links.length > 1) return { ok: false, why: 'Paste one link at a time.' };
  let reader: typeof import('./deckImport');
  try {
    reader = await import('./deckImport');
  } catch {
    return { ok: false, why: 'The part of the site that reads links could not be loaded. Check your connection and try again, or reload the page.' };
  }
  return readLink(links[0]!, reader);
}

function readLink(link: string, { buildDeck, CHOOM_BUILT_WORDS, creditLine, decodeDeckBuilder, IMPORT_LIMITS, SITES_WORDS, sortLink }: typeof import('./deckImport')): Pasted {
  // the reader cuts a longer link, and half a list must not look like a whole one
  if (link.length > IMPORT_LIMITS.link) return { ok: false, why: `This link is too long to be read (over ${IMPORT_LIMITS.link.toLocaleString('en')} characters). Paste the list itself instead.` };
  const s = sortLink(link);
  if (s.why.startsWith(CHOOM_BUILT_WORDS)) return { ok: false, why: `${CHOOM_BUILT_WORDS} Open the deck there, copy its list and paste that here.` };
  if (s.kind === 'refused') return { ok: false, why: s.why.replace(SITES_WORDS, READS) };
  if (s.kind === 'script') {
    const u = new URL(s.link);
    const bare = /^\/deck-builder\/*$/.test(u.pathname) ? decodeDeckBuilder(u) : null;
    return { ok: false, why: bare && 'why' in bare ? bare.why : `${READS} ${PAGES}` };
  }
  const built = buildDeck(s.deck);
  const missed = [...built.unmatched, ...s.deck.notes].map((m) => cleanText(m, IMPORT_LIMITS.note));
  const list = missed.length ? ` Not recognised (${missed.length}): ${missed.slice(0, 5).join(' | ')}` : '';
  const { legends, main, sideboard } = built.deck;
  if (!legends.length && !main.length && !sideboard.length) return { ok: false, why: `No card in this link was recognised.${list}` };
  const deck: DeckList = { ...built.deck, notes: creditLine(s.deck) };
  return { ok: true, deck, said: `Imported "${deck.name}" from the link.${list}` };
}
