// The library's decks without the lists found since the first imports: what a test takes when it states a fact about the
// decks the library had ("11 decks are built around an even Street Cred", "no deck holds this package", "every player list
// has games"). The weekly job (.github/workflows/deck-import.yml, docs/DECK_IMPORT.md) adds legal lists of real players by
// itself, and a legal new list must never turn the suite red: rules that hold for any legal deck are tested on the whole
// library, facts about known decks on these.

/** The day the first 18 player lists joined (data/decks/import-*.txt). */
export const FIRST_IMPORTS = '2026-11-16';

type Deck = { kind: string; prov: { added?: string } };
export const isSteady = (d: Deck): boolean => d.kind !== 'shared' || d.prov.added === FIRST_IMPORTS;
/** One of the first 18 player lists. */
export const isFirstImport = (d: Deck): boolean => d.kind === 'shared' && d.prov.added === FIRST_IMPORTS;
export const steady = <T extends Deck>(lib: readonly T[]): T[] => lib.filter(isSteady);
