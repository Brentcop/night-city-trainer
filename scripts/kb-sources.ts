// Knowledge pack sources (docs/RAG_PLAN.md step 1.2): reads every input file and hands the data to the pure builders
// in src/lib/kb/build/. The content modules are imported only when a build runs, so `npm run kb -- search` on a fresh
// cache loads none of them. Paths in records and in the manifest use forward slashes, from the repository root.
// data/raw/ is read only when present and only into `local` records (rule M6); nothing here writes a file.
// Measured records (plan step 2.2) come from the recorded events, the event index, the ratings and the head-to-heads;
// `loadCompetitive` also feeds `npm run kb -- fact`. The evidence cells (plan step 2.4: cardstat, pkgstat) come from the
// decision, synergy, deck-analysis and impact reports (`loadStats`, which also feeds `fact card` and `fact package`).
// The archived events (data/events/archive, ARCHIVED_EVENTS_DIR: events 1 to 19 since 2026-11-17) stay searchable
// (RAG_PLAN D9, option 1): `loadArchived` reads them and their head-to-heads are pooled in memory exactly as
// scripts/build-h2h.ts pooled them while they were active, so their event, round and matchup records keep the ids and
// text they had (their event and round records add the field `archived: true`, so the site links them to no page). They are judged on their own (upsets against earlier archived events only) and never reach the
// active ratings or head-to-heads; an archived pairing that the active head-to-heads also record keeps the active record.
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { LIBRARY_DIRS, libraryDeck } from '../src/lib/library';
import { h2hOf } from './build-h2h';
import { currentListGate, selectEvents, type GateDeck } from './event-pool';
import { isConstructedEvent } from '../src/lib/playFormat';
import { ARCHIVED_EVENTS_DIR, runFiles, SERIES_DIR, type RecordedEvent } from './lib-node';
import { DECISION_REPORT_FILE, decisionReportFiles, readDecisionReport } from './decision-report';
import type { UpsetRun } from '../src/lib/eventUpsets';
import { buildCards, cardDataVersion, type CardInput } from '../src/lib/kb/build/cards';
import { buildDecks, buildObjectives, deckRecordId, type DeckInput, type ObjectiveDeck } from '../src/lib/kb/build/decks';
import { buildCompetitive, type CompetitiveSources } from '../src/lib/kb/build/events';
import { buildErrata, buildFaq, buildRules, buildTournamentRules, type FaqItemInput } from '../src/lib/kb/build/local';
import { mentionLinker } from '../src/lib/kb/build/mentions';
import { assemblePack } from '../src/lib/kb/build/pack';
import { buildLessons, type LessonInput } from '../src/lib/kb/build/lessons';
import { buildGlossary, buildPackages, buildVocabulary, termId } from '../src/lib/kb/build/packages';
import { buildCodeHeader, buildDocPassages, buildGuides } from '../src/lib/kb/build/prose';
import { buildRulings, rulingId, type RulingInput } from '../src/lib/kb/build/rulings';
import { buildStats, type StatsSources } from '../src/lib/kb/build/stats';
import { buildFindings, type DeckEvidenceInput } from '../src/lib/kb/build/findings';
import type { KbBuildReport, KbRecord } from '../src/lib/kb/types';

export const RAW_FILES = {
  rules: 'data/raw/official_comprehensive_rules.txt',
  faq: 'data/raw/official_rules_faq.json',
  tournament: 'data/raw/official_tournament_rules.txt',
  errata: 'data/raw/official_errata.txt',
} as const;

const CARDS_FILE = 'src/data/cards.json';
/** Recorded tournaments and what is pooled from them (measured records, plan step 2.2). */
export const EVENTS_DIR = 'public/tournaments';
export const INDEX_FILE = 'src/data/tournaments.json';
export const RATINGS_FILE = 'src/data/ratings.json';
export const H2H_FILE = 'public/data/h2h.json';
/** The measured reports behind the evidence cells (plan step 2.4). */
export const STATS_FILES = {
  // the decision report's index; its parts sit beside it (scripts/decision-report.ts puts the report together)
  decisions: DECISION_REPORT_FILE,
  synergies: 'public/data/synergies.json',
  analysis: 'src/data/analysis.json',
  impact: 'src/data/impact.json',
} as const;
/** Evidence findings (ROADMAP2 §11 D27). */
export const EVIDENCE_DIR = 'public/data/evidence';
export const EVIDENCE_INDEX_FILE = 'public/data/evidence/index.json';
const FAQ_ENTRIES_DIR = 'tests/faq/entries';
const OBJECTIVES_DIR = 'src/content/deckObjectives';
const CODE_DIRS = ['src', 'scripts', 'tools'];
/**
 * Not read as code headers: the tutorial helpers (the lessons themselves are indexed by buildLessons), generated modules, unmaintained one-off scripts, and the pack's own
 * code (rule M12; the site pack's build tool and manifest type since step 3). The `insights`
 * arrays of src/data/analysis.json are not read either (they come with the measured cells, plan step 2.4), and neither
 * are archived decks (D9).
 */
const CODE_SKIP = [/^src\/content\/tutorial\//, /^src\/content\/(tournamentPlan|recommendation)\.ts$/, /^scripts\/archive\//, /^src\/lib\/kb\//, /^scripts\/kb(-[a-z]+)?\.ts$/, /^tools\/kb-site\.ts$/, /^src\/ui\/kbSite\.d\.ts$/];
/**
 * The pack does not index material about itself (docs/RAG_PLAN.md rule M12): its plan and its own code headers quote
 * example questions and everyday words ("tap", "graveyard"), so they would compete with the records those questions
 * are looking for. CLAUDE.md's "Knowledge pack" bullet stays, so the tool can still be found.
 */
const DOC_SKIP = new Set(['docs/RAG_PLAN.md']);
/** Guides whose text is generated (by scripts/plan.ts), not written. */
const GUIDE_SKIP = new Set(['tournament-plan']);

function walk(root: string, dir: string, keep: (rel: string) => boolean): string[] {
  const abs = path.join(root, dir);
  if (!fs.existsSync(abs)) return [];
  const out: string[] = [];
  for (const e of fs.readdirSync(abs, { withFileTypes: true })) {
    const rel = `${dir}/${e.name}`;
    if (e.isDirectory()) out.push(...walk(root, rel, keep));
    else if (keep(rel)) out.push(rel);
  }
  return out;
}

const listDir = (root: string, dir: string, ext: string) =>
  fs.existsSync(path.join(root, dir)) ? fs.readdirSync(path.join(root, dir)).filter((f) => f.endsWith(ext)).sort().map((f) => `${dir}/${f}`) : [];

export const rawPresent = (root: string): boolean => Object.values(RAW_FILES).some((f) => fs.existsSync(path.join(root, f)));

/** The source files with a header comment record (.ts / .tsx under src/, scripts/, tools/, minus CODE_SKIP), sorted. */
export function codeFiles(root: string): string[] {
  return CODE_DIRS.flatMap((d) => walk(root, d, (rel) => /\.tsx?$/.test(rel) && !CODE_SKIP.some((re) => re.test(rel)))).sort();
}

/** CLAUDE.md, README.md, docs/*.md (minus DOC_SKIP) and docs/systems/*.md (the detail CLAUDE.md's index points to). */
export function docFiles(root: string): string[] {
  return [
    ...['CLAUDE.md', 'README.md'].filter((f) => fs.existsSync(path.join(root, f))),
    ...listDir(root, 'docs', '.md').filter((f) => !DOC_SKIP.has(f)),
    ...listDir(root, 'docs/systems', '.md'),
  ];
}

/** The library deck files (LIBRARY_DIRS: the top level of data/decks and custom/), as paths from the root. */
export function deckFiles(root: string): string[] {
  return LIBRARY_DIRS.flatMap((sub) => listDir(root, sub ? `data/decks/${sub}` : 'data/decks', '.txt'));
}

/** The recorded event files (public/tournaments/event-*.json), as paths from the root. */
export function eventFiles(root: string): string[] {
  return listDir(root, EVENTS_DIR, '.json').filter((f) => /\/event-[^/]+\.json$/.test(f));
}

/** The archived event files (data/events/archive/event-*.json), as paths from the root. */
export function archivedEventFiles(root: string): string[] {
  return listDir(root, ARCHIVED_EVENTS_DIR, '.json').filter((f) => /\/event-[^/]+\.json$/.test(f));
}

/** The competitive inputs that exist: the event files (active and archived), the index, the ratings and the head-to-heads. */
export function competitiveFiles(root: string): string[] {
  return [...eventFiles(root), ...archivedEventFiles(root), ...[INDEX_FILE, RATINGS_FILE, H2H_FILE].filter((f) => fs.existsSync(path.join(root, f)))];
}

const byEventId = (a: { event: { id: unknown } }, b: { event: { id: unknown } }) =>
  typeof a.event.id === 'number' && typeof b.event.id === 'number' ? a.event.id - b.event.id : String(a.event.id) < String(b.event.id) ? -1 : 1;

/**
 * The archived events, with the head-to-heads pooled from them in memory (scripts/build-h2h.ts `h2hOf`, the default
 * pool: the newest archived event's sim version and bot), as the competitive sources of their own build. No ratings:
 * the archive feeds no rating. The h2h `file` names the archive folder, since no such file is written.
 */
export function loadArchived(root: string): CompetitiveSources {
  const events = archivedEventFiles(root)
    .map((file) => ({ file, event: JSON.parse(fs.readFileSync(path.join(root, file), 'utf8')) as CompetitiveSources['events'][number]['event'] }))
    .filter((x) => isConstructedEvent(x.event))
    .sort(byEventId);
  const h2h = events.length ? h2hOf(selectEvents(events.map((e) => e.event as unknown as RecordedEvent))) : null;
  return {
    events,
    index: { file: INDEX_FILE, data: { events: [] } },
    ratings: null,
    h2h: h2h ? { file: ARCHIVED_EVENTS_DIR, data: h2h } : null,
  };
}

/** The rating run files (data/series/run-N.json), as paths from the root: read only into the upset yardstick's pool. */
export function seriesFiles(root: string): string[] {
  return runFiles(path.join(root, SERIES_DIR)).map((f) => `${SERIES_DIR}/${f}`);
}

/** The library's decks as the list gate reads them (scripts/event-pool.ts currentListGate). */
function libraryGateDecks(root: string): GateDeck[] {
  return deckFiles(root).flatMap((rel) => {
    const d = libraryDeck(rel.slice('data/decks/'.length), fs.readFileSync(path.join(root, rel), 'utf8'));
    return d ? [d] : [];
  });
}

/**
 * Read the recorded tournaments and the files pooled from them (missing pooled files are null). The upset yardstick
 * pools as the ratings do (`upsetPool`): the rating runs dated before an event, and games on the library's current lists.
 * Events of another format than constructed (src/lib/playFormat.ts) are left out: the pack has no record of them.
 */
export function loadCompetitive(root: string): CompetitiveSources {
  const json = <T,>(f: string): T => JSON.parse(fs.readFileSync(path.join(root, f), 'utf8')) as T;
  const maybe = <T,>(f: string): { file: string; data: T } | null => (fs.existsSync(path.join(root, f)) ? { file: f, data: json<T>(f) } : null);
  const events = eventFiles(root)
    .map((file) => ({ file, event: json<CompetitiveSources['events'][number]['event']>(file) }))
    .filter((x) => isConstructedEvent(x.event))
    .sort(byEventId);
  const index = maybe<CompetitiveSources['index']['data']>(INDEX_FILE) ?? { file: INDEX_FILE, data: { events: [] } };
  return {
    events,
    index: { ...index, data: { ...index.data, events: index.data.events.filter(isConstructedEvent) } },
    ratings: maybe(RATINGS_FILE),
    h2h: maybe(H2H_FILE),
    upsetPool: { runs: seriesFiles(root).map((f) => json<UpsetRun>(f)), gate: currentListGate(libraryGateDecks(root)) },
  };
}

/** The measured reports that exist (decisions with its parts, synergies, deck analysis, impact). */
export function statsFiles(root: string): string[] {
  return [...Object.values(STATS_FILES).filter((f) => fs.existsSync(path.join(root, f))), ...decisionReportFiles(root).slice(1)];
}

/** The evidence files that exist (the index plus each deck file). */
export function evidenceFiles(root: string): string[] {
  const dir = path.join(root, EVIDENCE_DIR);
  if (!fs.existsSync(dir)) return [];
  return [EVIDENCE_INDEX_FILE, ...fs.readdirSync(dir).filter((f) => /^[0-9a-f]{16}\.json$/.test(f)).sort().map((f) => `${EVIDENCE_DIR}/${f}`)];
}

/** Read the evidence index and return a function that reads each deck's evidence file on demand. */
export function loadEvidence(root: string): { index: import('../src/lib/findings').EvidenceIndex; readDeck: (listId: string) => DeckEvidenceInput | null } | null {
  const idxPath = path.join(root, EVIDENCE_INDEX_FILE);
  if (!fs.existsSync(idxPath)) return null;
  const index = JSON.parse(fs.readFileSync(idxPath, 'utf8')) as import('../src/lib/findings').EvidenceIndex;
  const readDeck = (listId: string): DeckEvidenceInput | null => {
    const f = path.join(root, EVIDENCE_DIR, `${listId}.json`);
    if (!fs.existsSync(f)) return null;
    const data = JSON.parse(fs.readFileSync(f, 'utf8')) as { listId: string; deck: string; file: string; findings: import('../src/lib/findings').Finding[] };
    return { listId: data.listId, deck: data.deck, file: data.file, findings: data.findings };
  };
  return { index, readDeck };
}

/** Read the measured reports (a missing one is null). `catalogueVersion`: the current package catalogue's. */
export function loadStats(root: string, catalogueVersion: string): StatsSources {
  const maybe = <T,>(f: string): { file: string; data: T } | null => (fs.existsSync(path.join(root, f)) ? { file: f, data: JSON.parse(fs.readFileSync(path.join(root, f), 'utf8')) as T } : null);
  return {
    decisions: ((r) => (r ? { file: STATS_FILES.decisions, data: r } : null))(readDecisionReport(root)),
    synergies: maybe(STATS_FILES.synergies),
    analysis: maybe(STATS_FILES.analysis),
    impact: maybe(STATS_FILES.impact),
    catalogueVersion,
  };
}

/** Every file a build reads, sorted: what the manifest hashes to know when the pack is stale. */
export function inputFiles(root: string, o: { raw: boolean }): string[] {
  const TUTORIAL_FILE = 'src/content/tutorial/lessons.ts';
  const files = new Set<string>([CARDS_FILE, TUTORIAL_FILE, 'tests/faq/matrix.ts', ...listDir(root, FAQ_ENTRIES_DIR, '.ts'), ...deckFiles(root), ...docFiles(root), ...codeFiles(root), ...competitiveFiles(root), ...seriesFiles(root), ...statsFiles(root), ...evidenceFiles(root)]);
  if (o.raw) for (const f of Object.values(RAW_FILES)) if (fs.existsSync(path.join(root, f))) files.add(f);
  return [...files].sort();
}

export function hashInputs(root: string, files: readonly string[]): Record<string, string> {
  const out: Record<string, string> = {};
  for (const f of files) out[f] = createHash('sha256').update(fs.readFileSync(path.join(root, f))).digest('hex').slice(0, 16);
  return out;
}

export interface SourceBuild {
  records: KbRecord[];
  report: KbBuildReport;
  local: boolean;
  /** the tracked versions (src/lib/rulesVersions.ts); a local record carries the version its own file shows */
  rulesVersion: string | null;
  faqVersion: string | null;
  cardDataVersion: string;
}

/** 1-based line of the first line of `text` that contains `needle`. */
const lineOf = (text: string, needle: string): number | undefined => {
  const i = text.indexOf(needle);
  return i < 0 ? undefined : text.slice(0, i).split('\n').length;
};

/** Build every record from the files under `root`. With `raw: false` (or no data/raw) only public records are made. */
export async function buildFromSources(root: string, o: { raw?: boolean } = {}): Promise<SourceBuild> {
  const read = (f: string) => fs.readFileSync(path.join(root, f), 'utf8');
  const [{ FAQ_MATRIX }, { FAQ_VERSION, RULES_VERSION }, objectivesModule, synergiesModule, { GLOSSARY }, { GUIDES }, { listFingerprint, deckColors }] = await Promise.all([
    import('../tests/faq/matrix'),
    import('../src/lib/rulesVersions'),
    import('../src/content/deckObjectives/index'),
    import('../src/content/synergies/index'),
    import('../src/content/glossary'),
    import('../src/content/guides'),
    import('../src/engine/deck'),
  ]);
  const skipped: Record<string, number> = {};
  const skip = (why: string) => (skipped[why] = (skipped[why] ?? 0) + 1);

  // cards
  const cards = JSON.parse(read(CARDS_FILE)) as CardInput[];
  const cardById = new Map(cards.map((c) => [c.id, c]));
  const cardName = (id: string) => cardById.get(id)?.displayName;
  const linker = mentionLinker(cards);
  const cdv = cardDataVersion(cards);
  const records: KbRecord[] = buildCards(cards, { file: CARDS_FILE, cardDataVersion: cdv });

  // rulings: our paraphrases, with the file and line each is written on
  const entryTexts = listDir(root, FAQ_ENTRIES_DIR, '.ts').map((f) => ({ f, text: read(f) }));
  const rulings: RulingInput[] = FAQ_MATRIX.map((e) => {
    const at = entryTexts.find((x) => x.text.includes(e.id));
    return { ...e, file: at?.f ?? 'tests/faq/matrix.ts', line: at ? lineOf(at.text, e.id) : undefined };
  });
  records.push(...buildRulings(rulings, { cardName, linker, faqVersion: FAQ_VERSION, rulesVersion: RULES_VERSION }));

  // synergy packages, with their resolved members
  const { SYNERGIES, membersOf, synergiesIn, CATALOGUE_VERSION, CONDITION_TERMS } = synergiesModule;
  const packageName = new Map(SYNERGIES.map((s) => [s.id, s.name]));
  records.push(...buildPackages(SYNERGIES.map((s) => ({ ...s, members: membersOf(s) })), { cardName, linker, file: 'src/content/synergies/catalogue.ts', catalogueVersion: CATALOGUE_VERSION }));

  // library decks
  const decks: DeckInput[] = [];
  for (const rel of deckFiles(root)) {
    const d = libraryDeck(rel.slice('data/decks/'.length), read(rel));
    if (!d) continue;
    decks.push({
      file: d.file,
      path: rel,
      name: d.deck.name,
      kind: d.kind,
      legends: d.deck.legends,
      main: d.deck.main,
      sideboard: d.deck.sideboard,
      prov: d.prov,
      tier: d.tier,
      idea: d.idea,
      listId: listFingerprint(d.deck),
      deckId: d.deckId ?? '',
      colors: deckColors(d.deck),
      packages: synergiesIn(d.deck).filter((x) => x.builtAround).map((x) => x.synergy.id),
    });
  }
  records.push(...buildDecks(decks, { cardName, packageName: (id) => packageName.get(id) }));

  // deck notes, each traced to the table file that holds it
  const objectiveDecks = new Map<string, ObjectiveDeck>(decks.map((d) => [d.file, { name: d.name, listId: d.listId, cards: [...d.legends, ...d.main, ...d.sideboard] }]));
  const objectiveTexts = listDir(root, OBJECTIVES_DIR, '.ts').map((f) => ({ f, text: read(f) }));
  records.push(
    ...buildObjectives(objectivesModule.DECK_OBJECTIVES, {
      decks: objectiveDecks,
      cardName,
      linker,
      skipped,
      file: (deckFile) => objectiveTexts.find((x) => x.text.includes(`'${deckFile}'`))?.f ?? `${OBJECTIVES_DIR}/index.ts`,
    }),
  );

  // vocabularies and glossary
  records.push(...buildVocabulary(objectivesModule.VOCABULARY, { family: 'signal', file: `${OBJECTIVES_DIR}/vocabulary.ts` }));
  records.push(...buildVocabulary(CONDITION_TERMS, { family: 'condition', file: 'src/content/synergies/vocabulary.ts' }));
  records.push(...buildGlossary(GLOSSARY, { linker, file: 'src/content/glossary.ts' }));

  // guides
  const guideFile = (slug: string) => (slug.startsWith('nc-') ? 'src/content/ncGuides.ts' : slug === 'fundamentals' ? 'src/content/fundamentals.ts' : slug === 'deck-forge' ? 'src/content/forgeProcess.ts' : 'src/content/guides.ts');
  const guideDecks = new Map(decks.map((d) => [d.file, { id: deckRecordId(d.file), cards: [...d.legends, ...d.main, ...d.sideboard] }]));
  const guides = GUIDES.filter((g) => !GUIDE_SKIP.has(g.slug)).map((g) => ({ ...g, file: guideFile(g.slug) }));
  records.push(...buildGuides(guides, { decks: guideDecks, linker, skipped }));

  // tutorial lessons (LessonText = string | function; only strings go into the pack)
  const { LESSONS } = await import('../src/content/tutorial/lessons');
  const str = (t: unknown): string | undefined => (typeof t === 'string' ? t : undefined);
  const strs = (ts: unknown): string[] | undefined => (Array.isArray(ts) ? (ts.map(str).filter(Boolean) as string[]) : undefined);
  const lessonInputs: LessonInput[] = LESSONS.map((l) => ({
    id: l.id,
    title: l.title,
    teaches: l.teaches,
    goal: l.goal,
    minutes: l.minutes,
    steps: l.steps.map((s) => ({ read: strs(s.read), do: str(s.do) ?? '', after: str(s.after), hint: s.hint })),
    done: typeof l.done === 'string' ? l.done : '',
  }));
  records.push(...buildLessons(lessonInputs, { linker, file: 'src/content/tutorial/lessons.ts' }));

  // measured: recorded events and their rounds, power ratings, head-to-heads (numbers from src/lib/eventFacts.ts)
  const deckIds = new Set(decks.map((d) => deckRecordId(d.file)));
  const deckId = (file: string) => (deckIds.has(deckRecordId(file)) ? deckRecordId(file) : undefined);
  const active = buildCompetitive(loadCompetitive(root), { deckId, skipped });
  records.push(...active);
  // the archived events (D9, option 1): their own build; a pairing the active head-to-heads hold keeps the active record
  const activeIds = new Set(active.map((r) => r.id));
  records.push(...buildCompetitive(loadArchived(root), { deckId, skipped, archived: true }).filter((r) => !activeIds.has(r.id)));

  // measured: the evidence cells (numbers from src/lib/cardFacts.ts), for library lists matched by fingerprint; one deck
  // per list, the first in the library's order (a tournament build, <deck>-eor.txt, has its parent's list: the parent keeps
  // the statistics, as in src/lib/distinctLists.ts)
  const deckByList = new Map<string, { file: string; name: string }>();
  for (const d of decks) if (!deckByList.has(d.listId)) deckByList.set(d.listId, { file: d.file, name: d.name });
  records.push(
    ...buildStats(loadStats(root, CATALOGUE_VERSION), {
      deckOf: (listId) => deckByList.get(listId),
      cardName,
      hasCard: (id) => cardById.has(id),
      hasPackage: (id) => packageName.has(id),
      skipped,
    }),
  );

  // measured: evidence findings (ROADMAP2 §11 D27), from public/data/evidence/
  const evidence = loadEvidence(root);
  if (evidence) {
    const listToFile = new Map([...deckByList].map(([listId, d]) => [listId, d.file]));
    records.push(
      ...buildFindings(evidence.index, evidence.readDeck, {
        hasDeck: (file) => deckIds.has(deckRecordId(file)),
        hasCard: (id) => cardById.has(id),
        hasPackage: (id) => packageName.has(id),
        skipped,
        opponentFile: (listId) => listToFile.get(listId),
      }),
    );
  }

  // docs and code headers
  for (const f of docFiles(root)) records.push(...buildDocPassages(f, read(f), { linker, bulletLeads: f === 'CLAUDE.md' }));
  for (const f of codeFiles(root)) {
    const r = buildCodeHeader(f, read(f), { linker });
    if (r) records.push(r);
    else skip('code: no header comment');
  }

  // local only: data/raw
  const has = (f: string) => o.raw !== false && fs.existsSync(path.join(root, f));
  let local = false;
  if (has(RAW_FILES.rules)) {
    const citations = GLOSSARY.filter((t) => t.rule?.startsWith('CR ')).map((t) => ({ id: termId(t.term), cite: t.rule! }));
    records.push(...buildRules(read(RAW_FILES.rules), { file: RAW_FILES.rules, citations }));
    local = true;
  }
  if (has(RAW_FILES.faq)) {
    const faq = JSON.parse(read(RAW_FILES.faq)) as { updated_at?: string; items?: FaqItemInput[] };
    const rulingCard = new Map(FAQ_MATRIX.map((e) => [rulingId(e.id), e.cardId]));
    records.push(...buildFaq(faq.items ?? [], { file: RAW_FILES.faq, version: faq.updated_at ?? null, rulingCard }));
    local = true;
  }
  if (has(RAW_FILES.tournament)) {
    records.push(...buildTournamentRules(read(RAW_FILES.tournament), { file: RAW_FILES.tournament }));
    local = true;
  }
  if (has(RAW_FILES.errata)) {
    records.push(...buildErrata(read(RAW_FILES.errata), { file: RAW_FILES.errata, linker }));
    local = true;
  }

  const { records: out, report } = assemblePack(records, { mentions: linker.report(), skipped });
  return { records: out, report, local, rulesVersion: RULES_VERSION, faqVersion: FAQ_VERSION, cardDataVersion: cdv };
}

