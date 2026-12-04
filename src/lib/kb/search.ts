// Knowledge pack: the index over a set of records and the retrieval ladder of docs/RAG_PLAN.md rule M2. Cheapest
// first: (1) exact id or name, (2) records one link away from those, (3) BM25 keywords; later rankers add one entry to
// RANKERS. The ranked lists are merged by reciprocal rank fusion: score = sum of weight / (60 + rank). A neighbour of a
// kind the question asks for by name ("rulings on X", "decks that play X") also joins the exact list (KIND_CUES; kept
// after the step 1.4 question set showed it helps on held-out questions). Measured records (events, rounds, ratings,
// matchups; step 2.2) are named inside a question like decks are, and join the keyword and linked lists only when the
// question asks for their kind (CUE_ONLY_KINDS): kept after the number questions showed it helps on held-out questions.
// The evidence cells (cardstat, pkgstat; step 2.4) are gated the same way, cued by "stats", "statistics" and
// "telemetry", and since step 4.7b also by a question that names a card or package and asks how often, how it went,
// when, or whether the coach may name it (STAT_WORDS, statKinds); the best-matched of them join the exact list
// (rankStats). Since step 4.7b decks are also found by their short names ("Wakako Midrange", "Static Shock") and
// packages by theirs ("High Gigs", "Spend then punish"), and two decks named together ask for their matchup.
// A question with no exact hit whose best keyword hit holds under half of its words is "no match", not the nearest noise.
// Rung 4, `dense` (step 4.1, dense.ts), runs only when the caller passes a dense index and the question's vector; it is
// gated like the keyword list and can only lift a "no match" when its best similarity reaches `denseFloor`.
// The synonym table (step 4.6, synonyms.ts) adds this game's terms to the keyword list's question at `synonymWeight`
// (0: off) and, with `synonymCoverage`, lets them hold a question word for the floor; the linked list's order and the
// exact names never use it. A deck's own text (its note, its guide's sections; step 4.9, `deckTextOnCue`) joins the
// keyword and linked lists only when the question is about a deck (deckAsked), so notes that restate a card's effect
// do not rank above the card.
import { bm25Search, buildBm25, coverage, type Bm25Index, type Bm25Stats, type Scored } from './bm25';
import { rankDense, type DenseIndex } from './dense';
import { buildNameIndex, deckNameForms, findNameHits, lookupName, packageNameForms, shortNames, type NameHit, type NameIndex } from './names';
import { expandQuestion } from './synonyms';
import { stem as stemWord, STEM_MODES, words, type StemMode } from './text';
import { byString, type KbKind, type KbRecord, type KbRel, type KbScope } from './types';

export const RANKERS = ['exact', 'linked', 'keyword', 'dense'] as const;
export type Ranker = (typeof RANKERS)[number];
/** The rankers a search runs when the caller names none: the lexical ladder (dense is opt-in, step 4.1). */
export const DEFAULT_RANKERS: readonly Ranker[] = ['exact', 'linked', 'keyword'];

/** Fusion weights (tuned only on the question set's `dev` split, docs/RAG_PLAN.md step 1.4); dense: SearchTuning.denseWeight. */
export const RANK_WEIGHTS: Readonly<Record<Ranker, number>> = { exact: 2, linked: 1, keyword: 1, dense: 1 };
/** The reciprocal-rank constant. */
export const RRF_K = 60;
/** Without an exact hit, the best keyword hit must hold at least this share of the question's words. */
export const MATCH_FLOOR = 0.5;
/** How deep each ranker's list goes before fusion. */
export const RANK_DEPTH = 100;
/** Kinds a part of a question may name (doc and code titles are headings and paths, not names people use). */
export const PHRASE_KINDS: readonly KbKind[] = ['card', 'deck', 'package', 'term', 'rule', 'trule', 'objective', 'event', 'round', 'rating', 'matchup'];

/**
 * Settings of the ladder that the step 1.6 experiments vary (docs/RAG_PLAN.md rule M9). SEARCH_TUNING is the default
 * search; `scripts/kb-eval.ts --tune` runs another setting over the question set. A setting is changed here only after
 * it helped on the held-out questions. Measured in step 1.6 (held-out `test` split, paired bootstrap), none kept:
 * floor 0.34 found no more answers and refused 1 of 5 unanswerable public questions instead of 4; no links from
 * one-word term hits changed nothing for rules questions; the deck-pair matchup found 2 more number questions, none
 * lost, but its interval reached zero (recall at 5 +3.7 points [0, +9.3]): could not tell.
 * Step 4.1 (dense): denseWeight 0.5 and denseFloor 0.75 were chosen on `dev` from 0.5, 1, 2 and 0.72, 0.75, 1; the
 * dense ranker stays opt-in (DEFAULT_RANKERS) until a measurement keeps it.
 * Step 4.6 (synonym table): synonymWeight 1 with synonymCoverage on was chosen on `dev` from 0.5 and 1, coverage on and
 * off, and kept after one look at `test` (answerable questions, paired bootstrap): MRR at 10 +0.027 [+0.005, +0.058]
 * with all records, +0.037 [+0.006, +0.078] public only; recall at 5 +4.5 points [0, +10.6]; paraphrase questions
 * MRR +0.082 [+0.018, +0.159]; no other type moved; unanswerable questions refused unchanged.
 * Step 4.7a (word forms, text.ts StemMode): `porter` was chosen on `dev` over `light` (both +2 to +3 points recall at
 * 5 there; porter kept the unanswerable refusals that light lost one of) and not kept after one look at `test`
 * (answerable questions, paired bootstrap): recall at 5 ±0 [−4.8, +4.8] points and MRR at 10 −0.002 [−0.043, +0.041]
 * with all records; public only +2.9 [0, +7.4] and −0.002 [−0.049, +0.047]. Could not tell: `stem` stays `s`, and
 * `light` and `porter` stay available for `--tune stem=…`.
 * Step 4.7b (fresh blind questions q227–q286; one look at `test` each, answerable questions with all records, paired
 * bootstrap). Deck pair: deckShortNames with deckPairMatchup (revised to also cue matchups) was kept: recall at 5
 * +5.6 points [+1.9, +10.2], MRR at 10 +0.066 [+0.025, +0.114]; number questions +31.6 [+10.5, +52.6]; no type
 * worse; wrongly refused 6 to 5. Statistics: statsIntent was kept, measured on top of the deck pair: recall at 5
 * +9.3 [+3.7, +15.7], MRR +0.093 [+0.037, +0.157]; statistics questions 0 to 10 of 16 (each one first); every other
 * type and the ten "counting words, other answer" questions unchanged; refusals unchanged.
 * Step 4.9 (a deck's own text, deckTextOnCue). Hypothesis: a game-plan note restates what its cards do, and the notes
 * of like decks restate the same cards, so a question that describes a card without naming it found notes before the
 * card, and every note added made it worse (the 18 drafted notes of 2026-11-16 cost the site scope 2.6 points of
 * recall at 5). Notes and deck guide sections answer questions about a deck; held back from the keyword and linked
 * lists until a question is about one, their number can no longer move a card question. Tried on `dev` only (210
 * questions: 171 earlier and 39 fresh paraphrases written blind; paired bootstrap against the setting off, all records
 * / public / site): holding notes alone, recall at 5 +3.5 [+1.0, +6.0] / +4.6 / +7.8 points, MRR at 10 +0.022 / +0.029
 * / +0.038; notes and deck guide sections (chosen) +5.5 [+2.5, +8.5] / +6.3 [+2.9, +10.3] / +10.4 [+5.8, +15.6], MRR
 * +0.030 [+0.015, +0.048] / +0.041 [+0.022, +0.064] / +0.053 [+0.031, +0.081], both halves up (earlier +2.5 / +2.9 /
 * +7.8 points, fresh +17.9 on every scope), only paraphrase questions moved, none of them down, refusals unchanged. Every
 * guide held back instead did no better (the general guides answer questions without a deck cue). Dropped: notes'
 * keyword scores halved or quartered (the same as holding them here, but still a crowd once there are more notes); at
 * most one or two notes in the keyword list before everything else (+2.5 / +2.0 points, all records); more cue words
 * (build, strategy, idea, archetype: no gain); the floor on the list after notes are held back (4 to 6 more answerable
 * questions refused); the cards that the best-matching notes link to as a fused list (rules −0.085, cross −0.179,
 * statistics −0.087 MRR, all significant); a card-only keyword list when the question holds a card type (paraphrase
 * +0.139 but rules −0.179, significant), and the same at weight 0.5 only when a card type is followed by that, which,
 * who, whose or where (on top of the chosen setting, all records: +3.5 points [+1.0, +6.0], MRR +0.026 [+0.005,
 * +0.048], cross −0.048 on one question; a second mechanism, left for its own experiment). Project docs crowd card questions too in the local pack, but holding them
 * without a cue of their own costs every dev question (−76 points), so they would need their own cue words.
 * Kept after one look at `test` (2026-11-16; 142 held-out questions, 27 of them from the fresh blind set; answerable
 * questions, paired bootstrap against the search without it; the rule was written before the look): with all records
 * recall at 5 +5.2 points [+1.5, +8.9] and MRR at 10 +0.027 [+0.013, +0.044]; paraphrase questions +13.2 [+3.8, +22.6]
 * and +0.067 [+0.033, +0.105]; no type worse (rules MRR +0.006 [0, +0.019], the others unmoved); refusals unchanged
 * (1 of 7 unanswerable refused, 6 of 135 answerable wrongly refused). Public only: +6.7 [+2.5, +11.8] and +0.041
 * [+0.021, +0.064]; the site's pack: +10.3 [+4.7, +15.9] and +0.066 [+0.036, +0.100]. With it the 18 notes no longer
 * cost the held-out questions anything (all records: recall at 5 −0.7 [−3.0, +1.5], MRR ±0.000 [−0.003, +0.005];
 * without it they had cost −3.0 [−6.7, 0] and −0.014 [−0.029, −0.002]).
 */
export interface SearchTuning {
  /** the "no match" floor: without an exact hit, the share of the question's words a keyword hit must hold (MATCH_FLOOR) */
  floor: number;
  /** the floor is met by any of the first `floorHits` keyword hits (1: the best hit only) */
  floorHits: number;
  /** expand links from a glossary term named by a single word of the question (the hit still counts as exact) */
  singleWordTermLinks: boolean;
  /**
   * when the question names two different decks that have a matchup record, that record joins the exact list and the
   * question counts as asking for matchups (KIND_CUES 'vs'), so the matchup records join the keyword and linked lists
   */
  deckPairMatchup: boolean;
  /** decks are also found by the short names players use (names.ts deckNameForms: "Wakako Midrange", "Static Shock") */
  deckShortNames: boolean;
  /**
   * statistics wanted without the word "stats" (step 4.7b): packages are also found by their short names
   * (names.ts packageNameForms); a question that names a card or package and holds a word of STAT_WORDS cues that card's
   * or package's statistics kind; and the statistics records linked to what the question names lead the exact list's
   * cued records (rankStats)
   */
  statsIntent: boolean;
  /** the dense list's weight in the fusion (used only when a dense index is passed) */
  denseWeight: number;
  /** without an exact hit or a keyword hit over the floor, a best dense similarity at least this high still answers */
  denseFloor: number;
  /** the weight of the terms the synonym table adds to the keyword ranker's question (synonyms.ts; 0: the table is off) */
  synonymWeight: number;
  /** for the floor, a question word with an expansion is held by a hit that holds the word or one of its expansions */
  synonymCoverage: boolean;
  /**
   * how the keyword ranker folds word forms (text.ts StemMode). It belongs to the index: buildIndex takes it, and a
   * search whose tuning names another mode than its index's is refused.
   */
  stem: StemMode;
  /**
   * a deck's own text (isDeckText: its note, its guide's sections) joins the keyword, linked and dense lists only when
   * the question is about a deck (deckAsked); named exactly it is always found, and the "no match" floors read the lists
   * before it is held back (step 4.9)
   */
  deckTextOnCue: boolean;
}

export const SEARCH_TUNING: Readonly<SearchTuning> = { floor: MATCH_FLOOR, floorHits: 1, singleWordTermLinks: true, deckPairMatchup: true, deckShortNames: true, statsIntent: true, denseWeight: 0.5, denseFloor: 0.75, synonymWeight: 1, synonymCoverage: true, stem: 's', deckTextOnCue: true };

/** A link as the index sees it: both directions. `dir: 'in'` means `other` links to this record. */
export interface Edge {
  rel: KbRel;
  other: string;
  dir: 'out' | 'in';
}

export interface KbIndex {
  records: readonly KbRecord[];
  byId: Map<string, KbRecord>;
  names: NameIndex;
  /** the decks' short names only (names.ts deckNameForms), for the phrase scan when SearchTuning.deckShortNames is on */
  deckNames: NameIndex;
  /** the packages' short names only (names.ts packageNameForms), for the phrase scan when SearchTuning.statsIntent is on */
  packageNames: NameIndex;
  bm25: Bm25Index;
  edges: Map<string, Edge[]>;
}

/**
 * Build the index. Links to records that are not in the set are left out of `edges`. `stem`: how the keyword ranker
 * folds word forms (default SEARCH_TUNING.stem); names are never stemmed. `standIns`: the keyword ranker's statistics of
 * records left out of the set (bm25Stats, in the same stem mode), counted as if they were in it, so the records in the
 * set score exactly as in an index with them (the site search's late matchup group, src/lib/kb/site.ts).
 */
export function buildIndex(records: readonly KbRecord[], o: { stem?: StemMode; standIns?: readonly Bm25Stats[] } = {}): KbIndex {
  const mode = o.stem ?? SEARCH_TUNING.stem;
  if (!STEM_MODES.includes(mode)) throw new Error(`unknown stem mode ${String(mode)}`);
  const sorted = [...records].sort((a, b) => byString(a.id, b.id));
  const byId = new Map(sorted.map((r) => [r.id, r]));
  const edges = new Map<string, Edge[]>(sorted.map((r) => [r.id, []]));
  for (const r of sorted)
    for (const l of r.links) {
      if (!byId.has(l.to)) continue;
      edges.get(r.id)!.push({ rel: l.rel, other: l.to, dir: 'out' });
      edges.get(l.to)!.push({ rel: l.rel, other: r.id, dir: 'in' });
    }
  const kindOf = new Map(sorted.map((r) => [r.id, r.kind]));
  const inStats = (d: { id: string }) => !STATS_FREE_KINDS.includes(kindOf.get(d.id)!);
  const names = buildNameIndex(sorted);
  const taken = (key: string) => names.byName.has(key);
  const extra = (kind: KbKind, forms: (title: string) => string[]) => buildNameIndex(shortNames(sorted.filter((r) => r.kind === kind), forms, taken).map((s) => ({ id: s.id, title: s.name })));
  return { records: sorted, byId, names, deckNames: extra('deck', deckNameForms), packageNames: extra('package', packageNameForms), bm25: buildBm25(sorted, mode, { inStats, ...(o.standIns?.length ? { standIns: o.standIns } : {}) }), edges };
}

/** The records named `q` exactly (id, title or alias). */
export const lookup = (ix: KbIndex, q: string): KbRecord[] => lookupName(ix.names, q).map((id) => ix.byId.get(id)!);

export interface SearchOptions {
  /** results wanted (default 5) */
  k?: number;
  /** only these kinds in the results */
  kinds?: readonly KbKind[];
  /** 'all' (default) or one scope */
  scope?: KbScope | 'all';
  /** which rankers run (default DEFAULT_RANKERS); `dense` runs only with `dense` below */
  rankers?: readonly Ranker[];
  /** experiments only: settings other than SEARCH_TUNING */
  tuning?: Partial<SearchTuning>;
  /** the dense index (aligned to this index's records) and the question's unit vector from the same model */
  dense?: { index: DenseIndex; query: ArrayLike<number> };
}

export interface SearchHit {
  record: KbRecord;
  /** fused score */
  score: number;
  /** the rank in each list that found it (1 = first) */
  ranks: Partial<Record<Ranker, number>>;
}

export interface SearchResult {
  query: string;
  hits: SearchHit[];
  /** true when nothing passed the floor (hits is then empty) */
  noMatch: boolean;
  /** how many records passed the filters before the cut to k */
  total: number;
}

/** Merge ranked id lists by reciprocal rank fusion; ties by id. A weight not given is RANK_WEIGHTS'. */
export function fuse(lists: Partial<Record<Ranker, readonly string[]>>, given: Readonly<Partial<Record<Ranker, number>>> = RANK_WEIGHTS): { id: string; score: number; ranks: Partial<Record<Ranker, number>> }[] {
  const weights = { ...RANK_WEIGHTS, ...given };
  const acc = new Map<string, { score: number; ranks: Partial<Record<Ranker, number>> }>();
  for (const r of RANKERS) {
    const list = lists[r];
    if (!list) continue;
    list.forEach((id, i) => {
      const e = acc.get(id) ?? { score: 0, ranks: {} };
      if (e.ranks[r] !== undefined) return;
      e.score += weights[r] / (RRF_K + i + 1);
      e.ranks[r] = i + 1;
      acc.set(id, e);
    });
  }
  return [...acc].map(([id, e]) => ({ id, ...e })).sort((a, b) => b.score - a.score || byString(a.id, b.id));
}

/** Records named in the question: ranker 1. */
export function rankExact(ix: KbIndex, q: string): string[] {
  return rankExactHits(ix, q).map((h) => h.id);
}

/** rankExact, with how many words of the question named each record. */
export function rankExactHits(ix: KbIndex, q: string, o: { deckShortNames?: boolean; packageShortNames?: boolean } = {}): NameHit[] {
  const sets = [ix.names, ...(o.deckShortNames ? [ix.deckNames] : []), ...(o.packageShortNames ? [ix.packageNames] : [])];
  return findNameHits(sets, q, (id) => PHRASE_KINDS.includes(ix.byId.get(id)!.kind));
}

/** The matchup records of every two different decks among `ids` (in the order the decks were named), when there is one. */
export function deckPairMatchups(ix: KbIndex, ids: readonly string[]): string[] {
  const decks = ids.filter((id) => ix.byId.get(id)?.kind === 'deck');
  const out: string[] = [];
  for (let i = 0; i < decks.length; i++)
    for (let j = i + 1; j < decks.length; j++) {
      const id = `matchup:${[decks[i]!, decks[j]!].map((d) => d.slice(d.indexOf(':') + 1)).sort(byString).join('~')}`;
      if (ix.byId.has(id) && !out.includes(id)) out.push(id);
    }
  return out;
}

/**
 * Words that ask for a kind of record ("rulings on …", "packages with …", "decks that play …", "the game plan for …").
 * Matched against the question's tokens (plurals already stripped).
 */
export const KIND_CUES: Readonly<Record<string, readonly KbKind[]>> = {
  ruling: ['ruling', 'faq'],
  faq: ['faq', 'ruling'],
  package: ['package'],
  synergy: ['package'],
  deck: ['deck'],
  list: ['deck'],
  plan: ['objective'],
  note: ['objective'],
  guide: ['guide'],
  pilot: ['guide'],
  piloted: ['guide'],
  // measured records (plan step 2.2)
  event: ['event'],
  tournament: ['event'],
  champion: ['event'],
  won: ['event'],
  winner: ['event'],
  entered: ['event'],
  round: ['round'],
  final: ['round'],
  semifinal: ['round'],
  quarterfinal: ['round'],
  standing: ['round'],
  leading: ['round'],
  leader: ['round'],
  sweep: ['round'],
  bye: ['round'],
  rating: ['rating'],
  tier: ['rating'],
  strong: ['rating'],
  // step 1.6: the superlative asks for the ratings table (the tokenizer strips only a plural "s")
  strongest: ['rating'],
  rank: ['rating'],
  ranking: ['rating'],
  title: ['rating'],
  cut: ['rating'],
  matchup: ['matchup'],
  vs: ['matchup'],
  versus: ['matchup'],
  head: ['matchup'],
  // step 2.4: the evidence cells, only by words that no earlier question uses for anything else ("stats" and
  // "statistics" reach these keys with their plural stripped). Broader words cue them only beside a named card or
  // package (STAT_WORDS, statKinds; step 4.7b, measured on questions written blind).
  stat: ['cardstat', 'pkgstat'],
  statistic: ['cardstat', 'pkgstat'],
  telemetry: ['cardstat', 'pkgstat'],
  // evidence findings (ROADMAP2 §11 D27)
  finding: ['finding'],
  evidence: ['finding'],
  change: ['finding'],
  effect: ['finding'],
  gain: ['finding'],
  cost: ['finding'],
  association: ['finding'],
};

/**
 * Measured kinds that are many and look alike (a matchup or round record per pairing or round): they join the keyword
 * and linked lists only when the question asks for their kind (KIND_CUES); named exactly, they are always found.
 */
export const CUE_ONLY_KINDS: readonly KbKind[] = ['round', 'matchup', 'event', 'rating', 'cardstat', 'pkgstat', 'finding'];

/**
 * Kinds left out of the keyword ranker's corpus statistics (document count, document frequencies, mean length): they
 * are still scored, against the statistics of the other records, so adding them moves no other record's score. The
 * evidence cells (step 2.4) are many, long and full of the words every question uses ("games", "won", card names);
 * counted, they moved the earlier questions' rankings although they never appear unless asked for. The older measured
 * kinds stay counted. Leaving them out too was tried (docs/RAG_PLAN.md step 4.8, 2026-11-14) and stopped on the `dev`
 * questions, before any look at `test`: one more answerable question was refused and one fell out of the first five,
 * with nothing gained, so the list stays as it is.
 */
export const STATS_FREE_KINDS: readonly KbKind[] = ['cardstat', 'pkgstat', 'finding'];

/** The statistics kinds (step 2.4): what STAT_WORDS cues and rankStats orders. */
export const STAT_KINDS: readonly KbKind[] = ['cardstat', 'pkgstat'];

/**
 * A deck's own text (step 4.9, SearchTuning.deckTextOnCue): its game-plan note and the sections of its guide, the
 * records of these kinds that link to a deck. They restate what the deck's cards do, and the notes of like decks restate
 * the same cards, so a question that describes a card without naming it found several notes before the card. The
 * general guides (fundamentals, the deck forge) link to no deck and are not a deck's text.
 */
export const DECK_TEXT_KINDS: readonly KbKind[] = ['objective', 'guide'];
export const isDeckText = (r: KbRecord): boolean => DECK_TEXT_KINDS.includes(r.kind) && r.links.some((l) => l.rel === 'deck');

/**
 * Whether a question is about a deck: it asks for a deck, a plan or a guide by the existing cue words (KIND_CUES: deck,
 * list, plan, note, guide, pilot), or it names a deck or a deck's note (an exact hit, short names included).
 */
export function deckAsked(ix: KbIndex, exact: readonly string[], cued: ReadonlySet<KbKind>): boolean {
  return (['deck', ...DECK_TEXT_KINDS] as const).some((k) => cued.has(k)) || exact.some((id) => ['deck', 'objective'].includes(ix.byId.get(id)!.kind));
}

/**
 * Words that ask how something went in the bot's games (step 4.7b, SearchTuning.statsIntent), read from the plain mode
 * `s` tokens. Grouped by what the statistics records measure: how often (frequency), how it went (outcome), when
 * (stage), whether a package came together (assembly), whether the coach may name it (the coach's gate), and words
 * that name the source (the bot's own games). Action words ("play", "attack", "sell", "turn") are left out: rules and
 * card questions use them about what a card does.
 */
export const STAT_WORDS: ReadonlySet<string> = new Set([
  // frequency
  'often', 'usually', 'mostly', 'typically', 'frequently', 'rarely',
  // outcome
  'win', 'won', 'winning', 'rate', 'chance', 'result', 'lift', 'improve', 'help', 'worth', 'difference', 'better', 'worse', 'matter',
  // stage
  'early', 'late',
  // assembly
  'online', 'together', 'assembled',
  // the coach's gate, the source, and the words that already cue these kinds
  'coach', 'bot', 'stat', 'statistic', 'telemetry',
]);

/**
 * The statistics kinds a question asks for without saying "stats" (SearchTuning.statsIntent): `cardstat` when it names
 * a card and `pkgstat` when it names a package, and only when it also holds a word of STAT_WORDS. A question naming
 * only decks, rules or terms never asks for them this way.
 */
export function statKinds(ix: KbIndex, query: string, exact: readonly string[]): KbKind[] {
  if (!words(query).some((w) => STAT_WORDS.has(stemWord(w, 's')))) return [];
  const named = new Set(exact.map((id) => ix.byId.get(id)!.kind));
  return [...(named.has('card') ? (['cardstat'] as const) : []), ...(named.has('package') ? (['pkgstat'] as const) : [])];
}

/**
 * The statistics records of the cued kinds that best match what the question names: among those linked to a card or
 * package it names, the ones linked to the most of what it names (the card and the deck, the package and the deck);
 * at equal count the pooled record (no deck) before a list's; ties of both are all returned, by keyword score, then id.
 */
export function rankStats(ix: KbIndex, exact: readonly string[], kinds: ReadonlySet<KbKind>, keyword: readonly Scored[]): string[] {
  const score = new Map(keyword.map((s) => [s.id, s.score]));
  const named = new Set(exact.filter((id) => ['card', 'package', 'deck'].includes(ix.byId.get(id)!.kind)));
  const found = new Set<string>();
  for (const id of named) {
    const kind = ix.byId.get(id)!.kind;
    if (kind === 'deck') continue;
    for (const e of ix.edges.get(id) ?? []) if (kinds.has(ix.byId.get(e.other)!.kind)) found.add(e.other);
  }
  const links = (id: string) => ix.byId.get(id)!.links.map((l) => l.to);
  const covers = (id: string) => links(id).filter((to) => named.has(to)).length;
  const pooled = (id: string) => (links(id).some((to) => to.startsWith('deck:')) ? 0 : 1);
  const sorted = [...found].sort((a, b) => covers(b) - covers(a) || pooled(b) - pooled(a) || (score.get(b) ?? 0) - (score.get(a) ?? 0) || byString(a, b));
  const top = sorted[0];
  return top === undefined ? [] : sorted.filter((id) => covers(id) === covers(top) && pooled(id) === pooled(top));
}

/** The kinds a question asks for by name (read from the plain, mode `s` tokens whatever the index's stem mode). */
export function cuedKinds(q: string): Set<KbKind> {
  return new Set(words(q).map((w) => stemWord(w, 's')).flatMap((t) => (Object.prototype.hasOwnProperty.call(KIND_CUES, t) ? [...KIND_CUES[t]!] : [])));
}

/**
 * Records one link away from the exact hits, either direction: ranker 2. For each exact hit, its neighbours of a kind
 * the question asks for come first; then by keyword score, then by id. `from` limits which exact hits are expanded
 * (default all); every exact hit is still left out of the list.
 */
export function rankLinked(ix: KbIndex, exact: readonly string[], keyword: readonly Scored[], cued: ReadonlySet<KbKind> = new Set(), from: readonly string[] = exact): string[] {
  const score = new Map(keyword.map((s) => [s.id, s.score]));
  const seen = new Set(exact);
  const out: string[] = [];
  const cue = (id: string) => (cued.has(ix.byId.get(id)!.kind) ? 1 : 0);
  for (const id of from) {
    const near = [...new Set((ix.edges.get(id) ?? []).map((e) => e.other))].filter((o) => !seen.has(o));
    near.sort((a, b) => cue(b) - cue(a) || (score.get(b) ?? 0) - (score.get(a) ?? 0) || byString(a, b));
    for (const o of near) {
      seen.add(o);
      out.push(o);
    }
  }
  return out;
}

export function search(ix: KbIndex, query: string, o: SearchOptions = {}): SearchResult {
  const k = o.k ?? 5;
  if (o.tuning?.stem !== undefined && o.tuning.stem !== ix.bm25.stem) throw new Error(`this index folds word forms with stem mode ${ix.bm25.stem}, not ${o.tuning.stem}: build one with buildIndex(records, { stem: '${o.tuning.stem}' })`);
  const t: SearchTuning = { ...SEARCH_TUNING, ...o.tuning, stem: ix.bm25.stem };
  const use = new Set<Ranker>(o.rankers ?? DEFAULT_RANKERS);
  const exactHits = use.has('exact') || use.has('linked') ? rankExactHits(ix, query, { deckShortNames: t.deckShortNames, packageShortNames: t.statsIntent }) : [];
  const exact = exactHits.map((h) => h.id);
  const pairs = t.deckPairMatchup ? deckPairMatchups(ix, exact) : [];
  const cued = cuedKinds(query);
  // two decks named together ask for their matchup, whatever the words (step 4.7b): as if the question said "vs"
  if (pairs.length) cued.add('matchup');
  // a question naming a card or package with a word of STAT_WORDS asks for its statistics (step 4.7b)
  if (t.statsIntent) for (const kind of statKinds(ix, query, exact)) cued.add(kind);
  const gated = (id: string) => CUE_ONLY_KINDS.includes(ix.byId.get(id)!.kind) && !cued.has(ix.byId.get(id)!.kind);
  // a deck's own text waits for a question about a deck (step 4.9, SearchTuning.deckTextOnCue); the floors below read
  // the lists before it is held back, so whether a question is answered does not change
  const holdDeckText = t.deckTextOnCue && !deckAsked(ix, exact, cued);
  const held = (id: string) => holdDeckText && isDeckText(ix.byId.get(id)!);
  const plain = use.has('keyword') || use.has('linked') ? bm25Search(ix.bm25, query).filter((s) => !gated(s.id)) : [];
  // the synonym table (step 4.6): only the keyword list and the floor read it
  // phrases are matched on the plain tokens; the terms and the words they hold are in the index's stem mode
  const raw = t.synonymWeight > 0 || t.synonymCoverage ? words(query) : [];
  const syn = t.synonymWeight > 0 || t.synonymCoverage ? expandQuestion(raw.map((w) => stemWord(w, 's')), t.stem, raw.map((w) => stemWord(w, t.stem))) : undefined;
  const scored = use.has('keyword') && syn?.terms.length && t.synonymWeight > 0 ? bm25Search(ix.bm25, query, { terms: syn.terms, weight: t.synonymWeight }).filter((s) => !gated(s.id)) : plain;
  const keyword = holdDeckText ? scored.filter((s) => !held(s.id)) : scored;
  const from = t.singleWordTermLinks ? exact : exactHits.filter((h) => !(h.words === 1 && ix.byId.get(h.id)!.kind === 'term')).map((h) => h.id);
  const lists: Partial<Record<Ranker, string[]>> = {};
  const linked = use.has('linked') ? rankLinked(ix, exact, plain, cued, from).filter((id) => !gated(id) && !held(id)) : [];
  // a neighbour of a kind the question asks for ("rulings on X") is named by the question too: it joins the exact list
  // after the exact hits (with the linked ranker only). Measured in docs/RAG_PLAN.md step 1.4: test MRR at 10 +0.08.
  const asked = linked.filter((id) => cued.has(ix.byId.get(id)!.kind));
  const statsCued = new Set(STAT_KINDS.filter((kind) => cued.has(kind)));
  const stats = t.statsIntent && statsCued.size && use.has('linked') ? rankStats(ix, exact, statsCued, plain) : [];
  // the best-matched statistics records stand for their kind in the exact list; their siblings (the same card on other
  // lists) are left to the linked and keyword lists
  const rest = stats.length ? asked.filter((id) => !statsCued.has(ix.byId.get(id)!.kind)) : asked;
  if (use.has('exact')) lists.exact = [...new Set([...exact, ...pairs, ...stats, ...rest])].slice(0, RANK_DEPTH);
  if (use.has('linked')) lists.linked = linked.slice(0, RANK_DEPTH);
  if (use.has('keyword')) lists.keyword = keyword.slice(0, RANK_DEPTH).map((s) => s.id);
  // the dense list scans every vector; gated kinds are left out before the cut to RANK_DEPTH, as in the keyword list
  const dense = use.has('dense') && o.dense ? rankDense(o.dense.index, o.dense.query, Infinity).filter((s) => ix.byId.has(s.id) && !gated(s.id)) : [];
  const denseList = dense.filter((s) => !held(s.id)).slice(0, RANK_DEPTH);
  if (denseList.length) lists.dense = denseList.map((s) => s.id);
  const alt = t.synonymCoverage ? syn?.held : undefined;
  const floorMet = scored.slice(0, Math.max(1, t.floorHits)).some((s) => coverage(ix.bm25, s.id, query, alt) >= t.floor);
  const denseMet = (dense[0]?.score ?? -Infinity) >= t.denseFloor;
  const noMatch = !exact.length && !floorMet && !denseMet;
  if (noMatch) return { query, hits: [], noMatch: true, total: 0 };
  const scope = o.scope ?? 'all';
  const keep = (r: KbRecord) => (scope === 'all' || r.scope === scope) && (!o.kinds?.length || o.kinds.includes(r.kind));
  const fused = fuse(lists, { dense: t.denseWeight })
    .map((f) => ({ record: ix.byId.get(f.id)!, score: f.score, ranks: f.ranks }))
    .filter((h) => keep(h.record));
  return { query, hits: fused.slice(0, k), noMatch: fused.length === 0, total: fused.length };
}
