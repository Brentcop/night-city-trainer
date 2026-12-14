// How a deck imported from a shared link is recognised (docs/DECK_IMPORT.md): its provenance Origin starts "Imported
// from" (src/lib/deckImport.ts importOrigin writes it). The library gives such a file the kind `shared`
// (src/lib/library.ts), and the deck notes count it as one the owner writes (src/content/deckObjectives isOwnerImport).
// No imports, so the deck notes (read by the bots' package terms, src/ai/packages.ts) can use it without pulling the
// library into the game workers.

/** How the Origin of a deck imported from a shared link starts. */
export const IMPORT_ORIGIN = 'Imported from ';

/** The Author line of an imported deck whose page named no author. */
export const IMPORT_NO_AUTHOR = 'unknown (the page names no author)';

/** The Author line of a deck the owner exported from cyberpunktcg.com as a text list (src/lib/textExport.ts): the page names its author, the exported text does not. */
export const EXPORT_NO_AUTHOR = 'unknown (the exported list names no author)';

/** Whether an imported deck's Author line says no author was given (either wording). */
export const isNoAuthor = (author: string | undefined): boolean => author === IMPORT_NO_AUTHOR || author === EXPORT_NO_AUTHOR;

/** Whether a provenance Origin is that of a deck imported from a shared link: the one test of it. */
export const isImportedOrigin = (origin: string | undefined): boolean => (origin ?? '').startsWith(IMPORT_ORIGIN);

/** The site an imported deck's Origin names ("cyberpunk-tcg-sim.online"), or '' when it names none. */
export function importedSite(origin: string | undefined): string {
  if (!origin || !isImportedOrigin(origin)) return '';
  const site = origin.slice(IMPORT_ORIGIN.length).replace(/ \(.*$/, '').trim();
  return site === 'a shared link' ? '' : site;
}

/** The words every Night City Showdown winning list's Origin carries (data/decks/import-showdown-*.txt). */
export const SHOWDOWN_WORDS = 'Night City Showdown';

/**
 * Whether a deck is a Night City Showdown winning list the owner read off melee.gg and asked to add: an imported deck
 * whose Origin names the Showdown. The one test of it: the tournament command's `--field showdown` and the runner's
 * "Showdown winners" quick set read it.
 */
export const isShowdownWinner = (origin: string | undefined): boolean => isImportedOrigin(origin) && (origin ?? '').includes(SHOWDOWN_WORDS);

/** The words the Via line of every list of the Chicago Edgerunner Open Regional's top 64 carries. */
const EOR_CHICAGO_WORDS = 'Edgerunner Open Regional in Chicago';

/**
 * Whether a deck is a list of the Chicago Edgerunner Open Regional's top 64 (2026-12-11 to 13), which the owner saved from
 * melee.gg with the standings and asked to add on 2026-12-14: an imported deck whose Via line names that event
 * (data/decks/import-eor-chicago-*.txt, and the Showdown list four of the 64 played). The one test of it: the tournament
 * command's `--field eor-chicago` and the runner's "Chicago EOR top 64" quick set read it.
 */
export const isEorChicagoTop64 = (prov: { origin?: string; via?: string } | undefined): boolean => isImportedOrigin(prov?.origin) && (prov?.via ?? '').includes(EOR_CHICAGO_WORDS);

/**
 * The best place a list of the Chicago EOR's top 64 took: the lowest "<n>st/nd/rd/th" in its Via line ("Placed 1st (…).
 * The same main deck also placed 27th"; the Showdown list "placed 6th, 46th, 49th and 50th"), or null for any other deck.
 */
export function eorChicagoPlace(prov: { origin?: string; via?: string } | undefined): number | null {
  if (!isEorChicagoTop64(prov)) return null;
  const places = [...(prov?.via ?? '').matchAll(/\b(\d+)(?:st|nd|rd|th)\b/g)].map((m) => Number(m[1]));
  return places.length ? Math.min(...places) : null;
}
