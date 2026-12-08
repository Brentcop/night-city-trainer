// The field a season tests and tunes bred decks against (docs/REVIEW_2026-11-24.md B.6, finding R1 and row 13): the 7 meta
// decks (every season until 2026-11-24, and the forge's own default) or the meta decks plus the library's top N lists by
// rating (the season's default since 2026-11-24: the top 7, SEASON_FIELD_TOP), one entry per list (src/lib/distinctLists.ts's rule: two decks with the same Legends and main deck are one).
// "By rating" is parent strength's order (src/lib/parentStrength.ts: the power rating's estimate, decks with 100 or more
// games on their current list), so the field's top lists and the breeder's parents are ranked by one definition.
//
// One function for the season's screen and gate (scripts/season.ts --field-top N) and the forge (scripts/forge.ts
// --field-top N, which the season passes on). The change ledger keys an entry on the field's lists, so a forge run with
// another field starts new entries: games played against the 7 meta decks never pool with games against a wider field.
// Pure: the ranked list comes in.
//
// Since 2026-12-07 two more fields, for any tool that measures a change (docs/SYNERGIES.md "The regional field"): the
// regional field (regionalField: one library list per common Legend trio, the rule is above that function) and lists
// named one by one (namedField). A tool takes them as --field regional or --field a.txt,b.txt; without the flag its field
// is what it was.
import type { DeckList } from '../engine/types';
import { distinctLists, type SameList } from './distinctLists';
import { isTournamentBuild, listOf } from './listTwin';
import { parentRated, type RatedDeck } from './parentStrength';
import { isShowdownWinner } from './importedOrigin';
import { legendsKey, trioKey, type OutsideFieldRow } from './outsideMeta';
import { comboOf } from './colorSplit';

/** The forge's own default: the meta decks alone (top 0). */
export const DEFAULT_FIELD_TOP = 0;
/**
 * The season's default since 2026-11-24, the owner's choice ("Meta 7 + top 7"): the screen, the gate and the season's
 * forge step play the 7 meta decks and the library's top 7 lists. The gate's stages keep their size (about 280 games:
 * scripts/gate-run.ts seasonGateRounds halves the rounds), so the gate's cost and power stay near the 7-deck field's.
 */
export const SEASON_FIELD_TOP = 7;

export interface TuningField<L> {
  /** the meta decks (library order), then the top lists in rating order */
  field: L[];
  /** the top lists added to the meta decks */
  added: L[];
  /** decks passed over because their list was already in the field */
  left: SameList<L>[];
  /** absent: the meta decks (and the top lists); else a field that replaces them (presetField) */
  preset?: FieldPreset;
}

/** The fields that replace the meta decks: the regional field, or lists named one by one. */
export type FieldPreset = 'regional' | 'named';

/** A regional or named field in the season's shape (no meta decks, nothing added, nothing passed over). */
export const presetField = <L>(field: readonly L[], preset: FieldPreset): TuningField<L> => ({ field: [...field], added: [], left: [], preset });

/**
 * The meta decks, then the first `top` decks of `ranked` (strongest first, as rankParents gives them) that are not meta
 * decks and whose list is not in the field yet, each looked up in `lib` by name. With `top` 0, the meta decks alone.
 */
export function tuningField<L extends { file: string; kind: string; deck: DeckList }>(lib: readonly L[], ranked: readonly { deck: Pick<DeckList, 'name'> }[], top: number = DEFAULT_FIELD_TOP): TuningField<L> {
  const meta = lib.filter((d) => d.kind === 'meta');
  const owner = new Map<string, L>();
  for (const d of meta) if (!owner.has(listOf(d.deck))) owner.set(listOf(d.deck), d);
  const added: L[] = [];
  const left: SameList<L>[] = [];
  if (top > 0) {
    const byName = new Map<string, L>();
    for (const d of lib) if (!byName.has(d.deck.name)) byName.set(d.deck.name, d);
    for (const r of ranked) {
      if (added.length >= top) break;
      const d = byName.get(r.deck.name);
      if (!d || d.kind === 'meta') continue;
      const first = owner.get(listOf(d.deck));
      if (first) {
        left.push({ deck: d, sameAs: first });
        continue;
      }
      owner.set(listOf(d.deck), d);
      added.push(d);
    }
  }
  return { field: [...meta, ...added], added, left };
}

/** "the 7 meta decks" or "the 7 meta decks and the library's top 8 lists by rating (one entry per list)". */
export function tuningFieldWords(f: Pick<TuningField<unknown>, 'field' | 'added' | 'preset'>): string {
  if (f.preset === 'regional') return regionalFieldWords(f.field.length);
  if (f.preset === 'named') return namedFieldWords(f.field.length);
  const meta = f.field.length - f.added.length;
  const base = `the ${meta} meta deck${meta === 1 ? '' : 's'}`;
  return f.added.length ? `${base} and the library's top ${f.added.length} list${f.added.length === 1 ? '' : 's'} by rating (one entry per list)` : base;
}

// ---------------------------------------------------------------- the regional field (2026-12-07)
//
// docs/REVIEW_2026-12-07-decks.md §1.1: the 7 meta decks hold no Smasher / River / Viktor list, the trio players bring
// most, and four of them rate under 46%. The regional field (§5 item 3, the owner's "do all of those suggestions") is one
// library list for each of the most common Legend trios, chosen by this rule from data the repository has:
//
//   1. Sources of what players bring: the library's Night City Showdown winning lists (each list one win;
//      isShowdownWinner), and each report in src/data/outsideMeta.json when the file is there (each trio's share of the
//      report's field, as the site gives it).
//   2. A trio's weight is the mean of its share over the sources, a source that does not list it counting 0: one vote a
//      source, whatever its size (a 37-player event weighs as much as a 4,059-player season; an assumption).
//   3. The trios by weight (ties by key), and for each the library's best-rated list that plays exactly those three
//      Legends: rated is 100 or more games on its current list (parentRated, as the breeder's parents), best is the
//      highest power rating (wrField), ties by name; never a tournament build (-eor: its parent's list) or a deck saved in
//      a browser. A trio with no rated list is passed over and named.
//   4. The first REGIONAL_FIELD_SIZE (7) trios that have one. Distinct trios are distinct lists, so each list is in once.
//
// Every list plays the same games (the tools' layout: game k plays field[k mod n]): the weights choose the lists, they do
// not weight the games. The adoption rule, the change ledger and "until settled" judge an unweighted mean of per-game
// differences, so weighted opponents would need weights in each of them; not done. The outside figures choose trios
// only: no figure of ours is computed from them. The field follows its inputs: when the ratings or the library change, a
// trio's best list may change, and the change ledger then keys a new field.

/** How many lists the regional field holds: as many as the meta decks, so a tool's games divide as before. */
export const REGIONAL_FIELD_SIZE = 7;

/** One source of what players bring: each Legend trio's share (a fraction of 1) by trio key (legendsKey). */
export interface TrioSource {
  /** "showdown", or the outside report's id */
  id: string;
  /** in words, e.g. "the library's 38 Night City Showdown winning lists (one list one win)" */
  words: string;
  shares: ReadonlyMap<string, number>;
}

/** The library's Showdown winning lists as a source (each trio's share of the winning lists), or null when there are none. */
export function showdownSource(lib: readonly { deck: Pick<DeckList, 'legends'>; prov?: { origin?: string } }[]): TrioSource | null {
  const winners = lib.filter((d) => isShowdownWinner(d.prov?.origin));
  if (!winners.length) return null;
  const n = new Map<string, number>();
  for (const d of winners) {
    const k = legendsKey(d.deck.legends);
    if (k) n.set(k, (n.get(k) ?? 0) + 1);
  }
  return { id: 'showdown', words: `the library's ${winners.length} Night City Showdown winning list${winners.length === 1 ? '' : 's'} (one list one win)`, shares: new Map([...n].map(([k, c]) => [k, c / winners.length])) };
}

/** The outside reports (src/data/outsideMeta.json) as sources, each trio's share of the report's field; none without the file. */
export function outsideSources(file: { sources: readonly { id: string; title: string; collected: string; field: readonly OutsideFieldRow[] }[] } | null | undefined): TrioSource[] {
  return (file?.sources ?? []).map((s) => {
    const shares = new Map<string, number>();
    for (const r of s.field) {
      const k = trioKey(r.trio);
      if (k) shares.set(k, (shares.get(k) ?? 0) + r.share / 100);
    }
    return { id: s.id, words: `${s.title} (collected ${s.collected})`, shares };
  });
}

export interface RegionalTrio<L> {
  /** the trio's key: its Legend ids sorted, joined by "+" */
  key: string;
  /** its colour pill, e.g. "RYY" */
  pill: string;
  /** the mean share over the sources (a fraction) */
  weight: number;
  /** its share in each source, in the sources' order */
  bySource: number[];
  /** the trio's best-rated library list, or null (passed over: no rated list) */
  deck: L | null;
  /** that list's power rating (wrField) */
  wr?: number;
  /** how many rated library lists play the trio */
  rated: number;
}

export interface RegionalField<L> {
  /** the chosen lists, heaviest trio first */
  field: L[];
  /** the trios down to the last one chosen, by weight: the chosen ones and the ones passed over */
  trios: RegionalTrio<L>[];
  sources: readonly TrioSource[];
}

const byText = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);

/**
 * The regional field (the rule is above): `lib` the library, `ratings` the ratings rows (src/data/ratings.json),
 * `sources` what players bring (showdownSource, outsideSources). Pure: the same inputs give the same field.
 */
export function regionalField<L extends { file: string; deck: DeckList }>(lib: readonly L[], ratings: readonly Pick<RatedDeck, 'name' | 'games' | 'wrField'>[], sources: readonly TrioSource[], size: number = REGIONAL_FIELD_SIZE): RegionalField<L> {
  const rated = new Map<string, number>();
  for (const r of ratings) if (parentRated(r) && !rated.has(r.name)) rated.set(r.name, r.wrField);
  const pool = distinctLists(lib.filter((d) => !d.file.startsWith('custom:') && !isTournamentBuild(d.file))).kept;
  const byTrio = new Map<string, { d: L; wr: number }[]>();
  for (const d of pool) {
    const k = legendsKey(d.deck.legends);
    const wr = rated.get(d.deck.name);
    if (!k || wr === undefined) continue;
    byTrio.set(k, [...(byTrio.get(k) ?? []), { d, wr }]);
  }
  const keys = new Set(sources.flatMap((s) => [...s.shares.keys()]));
  const weighed = [...keys].map((key) => {
    const bySource = sources.map((s) => s.shares.get(key) ?? 0);
    return { key, bySource, weight: bySource.reduce((a, b) => a + b, 0) / Math.max(1, sources.length) };
  });
  weighed.sort((a, b) => b.weight - a.weight || byText(a.key, b.key));
  const trios: RegionalTrio<L>[] = [];
  const field: L[] = [];
  for (const t of weighed) {
    if (field.length >= size) break;
    const lists = [...(byTrio.get(t.key) ?? [])].sort((a, b) => b.wr - a.wr || byText(a.d.deck.name, b.d.deck.name));
    const best = lists[0];
    trios.push({ ...t, pill: comboOf(t.key.split('+')), deck: best?.d ?? null, ...(best ? { wr: best.wr } : {}), rated: lists.length });
    if (best) field.push(best.d);
  }
  return { field, trios, sources };
}

const pc = (x: number) => `${(x * 100).toFixed(1)}%`;

/** The regional field in lines: the rule, the sources, each chosen list and why, the trios passed over, how the weights are used. */
export function regionalFieldLines<L extends { deck: Pick<DeckList, 'name'> }>(r: RegionalField<L>): string[] {
  const out = [
    `Regional field: the ${r.field.length} most common Legend trios that have a rated library list, the best-rated list of each (src/lib/tuningField.ts).`,
    `A trio's weight is its mean share over ${r.sources.length} source${r.sources.length === 1 ? '' : 's'}, one vote each: ${r.sources.map((s) => s.words).join('; ') || 'none'}.`,
  ];
  for (const t of r.trios)
    out.push(
      t.deck
        ? `  ${t.pill} ${pc(t.weight)} (${t.bySource.map(pc).join(', ')}): ${t.deck.deck.name}, power rating ${pc(t.wr ?? 0)}, the best of ${t.rated} rated list${t.rated === 1 ? '' : 's'} of the trio`
        : `  ${t.pill} ${pc(t.weight)} (${t.bySource.map(pc).join(', ')}): passed over, no library list of ${t.key.replace(/\+/g, ' / ')} has 100 or more games`,
    );
  out.push('Each list plays the same number of games: the weights choose the lists, they do not weight the games.');
  return out;
}

/** "the regional field (7 lists, one per common Legend trio)" */
export const regionalFieldWords = (n: number): string => `the regional field (${n} list${n === 1 ? '' : 's'}, one per common Legend trio)`;

/**
 * Lists named one by one (a tool's --field a.txt,b.txt): each a library deck by its file name (".txt" may be left off),
 * and no two with the same list (src/lib/distinctLists.ts's rule; a file named twice is that too). The lists in the
 * order named, or the problems in words.
 */
export function namedField<L extends { file: string; deck: DeckList }>(lib: readonly L[], files: readonly string[]): { field: L[]; problems: string[] } {
  const problems: string[] = [];
  const byFile = new Map(lib.map((d) => [d.file, d] as const));
  const field: L[] = [];
  if (!files.length) problems.push('name at least one deck file');
  for (const f of files) {
    const d = byFile.get(f) ?? byFile.get(`${f}.txt`);
    if (d) field.push(d);
    else problems.push(`${f} is not a library deck file (data/decks or data/decks/custom)`);
  }
  for (const s of distinctLists(field).left) problems.push(s.deck.file === s.sameAs.file ? `${s.deck.file} is named twice` : `${s.deck.file} has the same list as ${s.sameAs.file} (one entry per list)`);
  return problems.length ? { field: [], problems } : { field, problems: [] };
}

/** "the 3 named lists" */
export const namedFieldWords = (n: number): string => `the ${n} named list${n === 1 ? '' : 's'}`;
