// Community decks exported as text from the game's own site (docs/DECK_IMPORT.md "Community decks from
// cyberpunktcg.com"): the owner opens a deck there, presses Export → Text List, and downloads or copies the text into a
// file. scripts/import-text-lists.ts reads a folder of such files through this module and hands the decks to the usual
// library step (scripts/import-links-run.ts writeImport: every card matched, the list legal, never a list the library
// has). Nothing here fetches anything, and nothing reads the site: the files are the owner's. Pure.
//
// The format, as the site writes it (seen 2026-12-08):
//
//   # Arasaka Nines
//
//   // Legends (3)
//   1 Saburo Arasaka: Stubborn Patriarch
//   ...
//   // Units (17)      // Gears (6)      // Programs (17)      // Sideboard (7)
//
// One file may hold several decks, each starting with its "# Name" line. The site's text names no author and no link,
// so the owner may add, anywhere in a deck, "// Author: <name>" and "// Source: <the deck's page>" (or the page's
// address on a line of its own); only a deck page on cyberpunktcg.com is kept as the link. Every other line must be a
// card line or a section heading: a line not understood refuses the deck, so a list is never read short.
import { cleanText } from './cleanText';
import { EXPORT_SITE, IMPORT_LIMITS, type CardRef, type RawDeck } from './deckImport';

/** The community decks page, named as the page each deck was found on. */
export const COMMUNITY_PAGE = 'https://cyberpunktcg.com/decks?tab=community';
export const COMMUNITY_TITLE = 'cyberpunktcg.com Community Decks';
/** How an imported community deck's name starts. */
export const COMMUNITY_NAME = 'Community: ';
/** The most text one file may hold, and the most decks one file may hold. */
export const TEXT_EXPORT_LIMITS = { chars: 200_000, decks: 60 } as const;

const DECK_PAGE = /^https:\/\/(?:www\.)?cyberpunktcg\.com\/decks\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\/?$/i;
const CARD_LINE = /^(\d{1,2})\s*x?\s+(\S.*)$/i;
const HEADING = /^\/\/\s*(.*)$/;
const SECTION = /^(legends?|units?|gears?|programs?|main(?: deck)?|other|cards|side ?board)\s*(?:\(\s*\d{1,3}\s*\))?$/i;
const META = /^(author|source|link|format)\s*:\s*(.*)$/i;

/** A deck page's address on the site, cleaned, or '' when the text is not one. */
export function communityLink(text: string): string {
  const s = cleanText(text, IMPORT_LIMITS.link).trim();
  return DECK_PAGE.test(s) ? s.replace(/^https:\/\/www\./i, 'https://').replace(/\/$/, '') : '';
}

/** One deck of a file: the deck as the library step reads it, or why it was refused. */
export type TextDeck = { ok: true; deck: RawDeck } | { ok: false; name: string; why: string };

/** A name from a file name: "arasaka-nines.txt" is "Arasaka Nines". */
const nameFromFile = (file: string) =>
  file
    .replace(/\.[a-z0-9]{1,5}$/i, '')
    .replace(/[-_]+/g, ' ')
    .replace(/\b[a-z]/g, (c) => c.toUpperCase())
    .trim();

/**
 * The decks of one exported text file. `file` is the file's name, used as the deck's name when the text has no
 * "# Name" line. A deck whose text has a line that is neither a card, a section heading nor one of the owner's lines
 * (Author, Source, a deck page's address), more than IMPORT_LIMITS.refs cards in a section, a count over
 * IMPORT_LIMITS.count, or a Format other than constructed is refused, with the reason.
 */
export function readTextExport(text: string, file: string): TextDeck[] {
  if (text.length > TEXT_EXPORT_LIMITS.chars) return [{ ok: false, name: file, why: `the file is longer than ${TEXT_EXPORT_LIMITS.chars.toLocaleString('en-US')} characters` }];
  // split into decks at each "# Name" line ("## …" is not a deck's name)
  const parts: { title: string; lines: string[] }[] = [];
  for (const raw of text.replace(/^﻿/, '').split(/\r?\n/)) {
    const line = raw.trim();
    const title = line.match(/^#(?!#)\s*(.*)$/);
    if (title) parts.push({ title: title[1]!.trim(), lines: [] });
    else if (line) {
      if (!parts.length) parts.push({ title: '', lines: [] });
      parts[parts.length - 1]!.lines.push(line);
    }
  }
  const out = parts
    .filter((p) => p.title || p.lines.length)
    .slice(0, TEXT_EXPORT_LIMITS.decks)
    .map((p) => readOne(p.title, p.lines, file));
  if (parts.length > TEXT_EXPORT_LIMITS.decks) out.push({ ok: false, name: file, why: `the file holds more than ${TEXT_EXPORT_LIMITS.decks} decks: the rest were not read` });
  return out;
}

function readOne(title: string, lines: readonly string[], file: string): TextDeck {
  const own = cleanText(title || nameFromFile(file), IMPORT_LIMITS.name - COMMUNITY_NAME.length).trim();
  const name = own ? `${COMMUNITY_NAME}${own}` : '';
  const shown = own || file;
  const refuse = (why: string): TextDeck => ({ ok: false, name: shown, why });
  const deck: RawDeck = {
    name,
    author: '',
    source: { site: EXPORT_SITE, link: '', page: COMMUNITY_TITLE, pageLink: COMMUNITY_PAGE, placement: '', date: '' },
    legends: [],
    main: [],
    sideboard: [],
    notes: [],
  };
  let into: CardRef[] | null = null;
  for (const line of lines) {
    const heading = line.match(HEADING);
    if (heading) {
      const h = heading[1]!.trim();
      const section = h.match(SECTION);
      if (section) {
        const k = section[1]!.toLowerCase();
        into = k.startsWith('legend') ? deck.legends : /^side ?board$/.test(k) ? deck.sideboard : deck.main;
        continue;
      }
      const meta = h.match(META);
      if (!meta) return refuse(`a heading it does not know: “${cleanText(h, 60)}”`);
      const key = meta[1]!.toLowerCase();
      const value = meta[2]!.trim();
      if (key === 'author') deck.author = cleanText(value, IMPORT_LIMITS.author).trim();
      else if (key === 'format') {
        if (!/^constructed$/i.test(value)) return refuse(`its format is “${cleanText(value, 40)}”: only constructed decks are imported`);
      } else {
        const link = communityLink(value);
        if (!link) return refuse(`its ${key} is not a deck page on ${EXPORT_SITE}: “${cleanText(value, 80)}”`);
        deck.source.link = link;
      }
      continue;
    }
    const link = communityLink(line);
    if (link) {
      deck.source.link = link;
      continue;
    }
    const card = line.match(CARD_LINE);
    if (!card) return refuse(`a line that is not a card: “${cleanText(line, 80)}”`);
    if (!into) return refuse(`a card before any section heading: “${cleanText(line, 80)}”`);
    const count = Number(card[1]);
    if (count < 1 || count > IMPORT_LIMITS.count) return refuse(`a count of ${count}: “${cleanText(line, 80)}”`);
    if (into.length >= IMPORT_LIMITS.refs) return refuse(`more than ${IMPORT_LIMITS.refs} different cards in a section`);
    into.push({ ref: cleanText(card[2]!, IMPORT_LIMITS.refText).trim(), by: 'name', count });
  }
  if (!deck.legends.length && !deck.main.length) return refuse('no cards');
  return { ok: true, deck };
}
