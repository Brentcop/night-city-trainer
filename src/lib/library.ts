// Built-in deck library (data/decks/*.txt), bundled for both the web app (Vite) and Node scripts.
import { deckFingerprint, parseDeck } from '../engine/deck';
import type { DeckList } from '../engine/types';
import type { RunManifest } from './runManifest';
import { importedSite, isImportedOrigin, isNoAuthor } from './importedOrigin';

export { EXPORT_NO_AUTHOR, IMPORT_NO_AUTHOR, IMPORT_ORIGIN, importedSite, isImportedOrigin, isNoAuthor } from './importedOrigin';

/** Where a list came from and who made it (see scripts/tag-provenance.ts). */
export interface Provenance {
  origin?: string; // e.g. "choom.gg community guide", "Night City Trainer bred deck (season 2, explorer)"
  author?: string;
  source?: string; // URL
  via?: string; // site it was collected from
  credits?: string;
  parents?: string;
  added?: string; // YYYY-MM-DD
  forged?: string;
}

export interface LibraryDeck {
  file: string;
  /** Immutable identity of the current card list; legacy synthetic entries may omit it. */
  deckId?: string;
  deck: DeckList;
  source?: string;
  author?: string;
  tier?: string;
  /**
   * meta: choom.gg's meta lists (`meta-`); ladder: the owner's sim-ladder lists (`ladder-`); original: Trainer originals
   * and bred decks (`nc-`, `s<N>-`); shared: lists players shared, imported by link (Origin "Imported from …",
   * isImportedOrigin); custom: data/decks/custom/ and decks saved in the browser; guide: every other top-level file
   * (the choom.gg community guide lists).
   */
  kind: 'meta' | 'ladder' | 'guide' | 'original' | 'shared' | 'custom';
  idea?: string;
  prov: Provenance;
  /** browser custom decks saved from a Deck Lab run: what that run measured (src/lib/runManifest.ts) */
  manifest?: RunManifest;
  /** a Deck Lab tuned list's record (src/lib/tuneRecord.ts), custom decks only */
  tuned?: import('./tuneRecord').TunedDeckRecord;
  /** custom decks: when first saved in this browser (ISO), if known */
  added?: string;
  /** custom decks from the deck editor: imported or built here, if known */
  saved?: 'imported' | 'created';
}

/**
 * The deck library is the .txt lists in these folders of data/decks: the top level and custom/. Nothing deeper is part
 * of it (custom/history/ keeps superseded lists, archive/ the retired bred and optimized ones). The Node loader
 * (scripts/lib-node.ts loadLibrary) and the browser bundle (src/lib/browserLibrary.ts) both go by libraryDeck().
 */
export const LIBRARY_DIRS = ['', 'custom'] as const;

/** The library entry for the deck text at `rel` ('/'-separated, relative to data/decks), or null when it isn't one. */
export function libraryDeck(rel: string, text: string): LibraryDeck | null {
  const parts = rel.split('/');
  const file = parts.pop() ?? '';
  const dir = parts.join('/');
  if (!file.endsWith('.txt') || !(LIBRARY_DIRS as readonly string[]).includes(dir)) return null;
  return deckFromText(file, text, dir === 'custom' ? 'custom' : undefined);
}

const field = (text: string, key: string) => text.match(new RegExp(`^// ${key}: (.+)$`, 'm'))?.[1]?.trim();

/**
 * The library kind of a deck file (see LibraryDeck.kind): Trainer originals and bred decks by their prefix first, then
 * the folder's kind (`custom` for data/decks/custom/), then a deck imported from a shared link by its Origin (not by the
 * file name: the import step's prefix can be changed), then `meta-` and `ladder-`, else a guide list.
 */
function kindOf(file: string, origin: string | undefined, folderKind: LibraryDeck['kind'] | undefined): LibraryDeck['kind'] {
  if (/^(nc|s\d+)-/.test(file) && !/-eor\.txt$/.test(file)) return 'original';
  if (folderKind) return folderKind;
  if (isImportedOrigin(origin)) return 'shared';
  return file.startsWith('meta-') ? 'meta' : file.startsWith('ladder-') ? 'ladder' : 'guide';
}

export function deckFromText(file: string, text: string, kind?: LibraryDeck['kind']): LibraryDeck {
  const { deck } = parseDeck(text, file.replace(/\.txt$/, ''));
  const prov: Provenance = {
    origin: field(text, 'Origin'),
    author: field(text, 'Author'),
    source: field(text, 'Source')?.split(' ')[0],
    via: field(text, 'Via'),
    credits: field(text, 'Credits'),
    parents: field(text, 'Parents'),
    added: field(text, 'Added'),
    forged: field(text, 'Forged'),
  };
  const tier = field(text, 'Tier')?.match(/^\w/)?.[0];
  const idea = field(text, 'Idea');
  deck.source = prov.source;
  return {
    file,
    deckId: deckFingerprint(deck),
    deck,
    source: prov.source,
    author: prov.author,
    tier,
    idea,
    prov,
    kind: kindOf(file, prov.origin, kind),
  };
}

/** Short one-line credit, e.g. "choom.gg guide · Cacheira", "cyberpunk-tcg-sim.online · TrueDuelist" or "NC bred S2 explorer". */
export function shortCredit(d: Pick<LibraryDeck, 'prov' | 'kind'>): string {
  const p = d.prov;
  const author = (p.author ?? '').replace(/ \(.*\)$/, '').replace(/ — "The Cyberpunk Primer".*$/, ' (Cyberpunk Primer)');
  const o = p.origin ?? '';
  // a list a player shared: the site it came from and its author (the site alone when it names none)
  if (isImportedOrigin(o)) return [importedSite(o), isNoAuthor(p.author) ? '' : author].filter(Boolean).join(' · ') || 'Player list';
  if (o.startsWith('choom.gg meta')) return `choom.gg meta · ${author}`;
  if (o.startsWith('choom.gg community')) return `choom.gg guide · ${author}`;
  if (o.startsWith('Night City Trainer bred')) return `NC bred ${o.match(/season (\d+), (\w+)/)?.slice(1).join(' ') ?? ''}`.replace(/^NC bred (\d+)/, 'NC bred S$1');
  if (o.startsWith('Night City Trainer original')) return 'NC original';
  if (o.startsWith('Night City Trainer optimizer')) return 'NC optimizer variant';
  if (o.startsWith('Night City Trainer tournament')) return 'NC tournament build';
  return author || o || d.kind;
}
