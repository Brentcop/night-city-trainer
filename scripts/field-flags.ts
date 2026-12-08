// The field a tool measures a change against, as one flag: --field (docs/SYNERGIES.md "The regional field").
//
//   --field meta                the 7 meta decks (every tool's default, unchanged)
//   --field all                 every library deck but the custom ones (the forge only, as before)
//   --field regional            one library list per common Legend trio (src/lib/tuningField.ts regionalField: the
//                               library's Showdown winners and src/data/outsideMeta.json say which trios, ratings.json
//                               which list of each); printed with the rule and why each list
//   --field a.txt,b.txt,...     the lists named, by library file; an unknown file or two with the same list is refused
//
// Used by the forge, the optimizer, npm run remeasure, npm run gate and the season. The change ledger keys its entries on
// the field's lists (fieldFingerprint), so another field starts new entries: games never pool across fields.
import fs from 'node:fs';
import type { LibraryDeck } from '../src/lib/library';
import { OUTSIDE_FILE } from '../src/lib/outsideMeta';
import { namedField, namedFieldWords, outsideSources, regionalField, regionalFieldLines, regionalFieldWords, showdownSource, type FieldPreset, type TrioSource } from '../src/lib/tuningField';
import { ratingsVersionWarning } from '../src/lib/parentStrength';
import { readRatedDecks } from './breed-data';
import { str } from './lib-node';

/** What --field names. */
export type FieldSpec = { kind: 'meta' } | { kind: 'all' } | { kind: 'regional' } | { kind: 'named'; files: string[] };

/** Read --field's value (a word or a comma list of files). */
export function parseFieldSpec(v: string): FieldSpec {
  const t = v.trim();
  if (t === 'meta' || t === 'all' || t === 'regional') return { kind: t };
  return {
    kind: 'named',
    files: t
      .split(',')
      .map((f) => f.trim())
      .filter(Boolean),
  };
}

/** The --field flag: `meta`, `regional`, a comma list of files, and `all` where the tool takes it. Default meta. */
export const fieldFlag = (o: { all?: boolean } = {}) => ({
  field: str('meta', (v) => {
    const s = parseFieldSpec(v);
    if (s.kind === 'all' && !o.all) return 'all is not a field of this tool: give meta, regional or a comma list of library deck files';
    if (s.kind === 'named' && !s.files.length) return 'give meta, regional or a comma list of library deck files';
    return undefined;
  }),
});

/** What players bring, from the repository's own files: the library's Showdown winners and the outside reports when present. */
export function trioSources(lib: readonly LibraryDeck[], outsideFile = OUTSIDE_FILE): TrioSource[] {
  let outside: TrioSource[] = [];
  if (fs.existsSync(outsideFile)) {
    try {
      outside = outsideSources(JSON.parse(fs.readFileSync(outsideFile, 'utf8')));
    } catch {
      outside = [];
    }
  }
  const sd = showdownSource(lib);
  return [...(sd ? [sd] : []), ...outside];
}

export interface ChosenField {
  field: LibraryDeck[];
  /** the manifest's field mode: regional, or named */
  mode: FieldPreset;
  preset: FieldPreset;
  /** "the regional field (7 lists, one per common Legend trio)" */
  words: string;
  /** what to print before playing: the rule and the lists */
  lines: string[];
}

/**
 * A regional or named field from the library (null for meta and all, which each tool builds as before), or the problems
 * in words (exit 2). `ratingsFile` is read for the regional field's lists.
 */
export function chooseField(spec: FieldSpec, lib: readonly LibraryDeck[], ratingsFile = 'src/data/ratings.json'): ChosenField | { problems: string[] } | null {
  if (spec.kind === 'meta' || spec.kind === 'all') return null;
  if (spec.kind === 'named') {
    const n = namedField(lib, spec.files);
    if (n.problems.length) return { problems: n.problems };
    return { field: n.field, mode: 'named', preset: 'named', words: namedFieldWords(n.field.length), lines: [`Field: ${namedFieldWords(n.field.length)}: ${n.field.map((d) => d.deck.name).join(', ')}.`] };
  }
  const R = readRatedDecks(ratingsFile);
  if (!R) return { problems: [`the regional field needs ${ratingsFile} (the power ratings pick each trio's list)`] };
  const r = regionalField(lib, R.decks, trioSources(lib));
  if (!r.field.length) return { problems: ['the regional field found no Legend trio with a rated library list'] };
  const stale = ratingsVersionWarning(R, ratingsFile);
  return { field: r.field, mode: 'regional', preset: 'regional', words: regionalFieldWords(r.field.length), lines: [...(stale ? [stale] : []), ...regionalFieldLines(r)] };
}

/** chooseField for a command line: prints the problems and exits 2. */
export function chooseFieldOrExit(spec: FieldSpec, lib: readonly LibraryDeck[]): ChosenField | null {
  const c = chooseField(spec, lib);
  if (c && 'problems' in c) {
    console.error(`error: --field: ${c.problems.join('; ')}.\nRun with --help for usage.`);
    process.exit(2);
  }
  return c;
}
