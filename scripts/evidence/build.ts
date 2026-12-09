// The whole build: every deck, the families, the index and the tools’ health.
// Part of the findings builder (scripts/evidence-build.ts, docs/EVIDENCE.md), split from that one file by kind of
// finding on 2026-12-07; the code is as it was there.
import { listFingerprint } from '../../src/engine/deck';
import type { DeckList } from '../../src/engine/types';
import { fitRatings, type RatingFit } from '../../src/lib/ratingModel';
import { mergeBatches, type LedgerBatch } from '../../src/lib/changeLedger';
import { aggregateManifest, type RecordedEventInput, type RunManifest } from '../../src/lib/runManifest';
import { bhPass, EVIDENCE_INDEX_KIND, EVIDENCE_KIND, evidenceIdsOf, EVIDENCE_RUNS_KIND, idProblems, shortIdsOf, FLAG_CODES, GAME_THRESHOLDS, BH_Q, MIN_EFFECT, NO_DIFFERENCE_HALF_WIDTH, plain95, pValueOf, isStale, STRENGTHS, Z95, type DeckEvidence, type DeckRuns, type EvidenceIds, type EvidenceIndex, type Finding, type FindingRef, type FlagCode, type GapNote, type Method, type MethodClass, type OpenQuestion, type RunRecord, type Strength, type ToolHealth, type TopList } from '../../src/lib/findings';
import { currentListGate } from '../event-pool';
import { cards, packages } from './cards';
import { type ReportJoin, changeKeyOf, joinReports, parseChangeLabel } from './changeKeys';
import { forgeChanges, ledgerChanges, nomineesInLedger, plainOf, remeasured } from './changes';
import { type Draft, byStr, canonicalBot, finalize, roundDeep } from './common';
import { eventPool, lengthCuts } from './games';
import type { BuiltEvidence, EvidenceInputs, ForgeReport } from './inputs';
import { eventMatches, matchupCheck, pairSpread } from './matchupInterval';
import { type Ctx, deckStrength, directMatchups, endings, length, matchups, seat } from './results';
import { forgeRuns, ledgerRuns, pct } from './runs';

// ---------------------------------------------------------------- the whole build

const zOf = (f: Finding) => {
  const [lo, hi] = plain95(f);
  const se = (hi - lo) / (2 * Z95);
  return se > 0 ? Math.abs(f.estimate - f.baseline) / se : 0;
};
const STRENGTH_RANK: Readonly<Record<Strength, number>> = { strong: 0, moderate: 1, weak: 2, 'no-difference': 3, 'not-enough': 4 };

const TOP_N = 15;
/** At most this many of one kind in the results and patterns lists, so one kind (the matchups) cannot fill them. */
const PER_KIND = 5;
/** And at most this many of one deck, so the strongest deck cannot fill them either. */
const PER_DECK = 3;

/**
 * One of the overview's lists from its whole candidate pool (the pool is the family): effects whose strength is strong or
 * moderate (a change keeps its tool's own correction, so no second test is added), results and associations that pass
 * Benjamini–Hochberg over the pool; strongest first, then by |estimate − baseline| / standard error.
 */
/** A finding as the index carries it: what a row and its sentence read, without the detail. */
function refOf(f: Finding, listId: string, deck: string, poolCorrected: boolean, others: number): FindingRef {
  return {
    id: f.id,
    short: f.short,
    question: f.question,
    kind: f.kind,
    nature: f.nature,
    claim: f.claim,
    estimate: f.estimate,
    lower: f.lower,
    upper: f.upper,
    level: f.level,
    ...(f.sequential ? { sequential: f.sequential } : {}),
    baseline: f.baseline,
    games: f.games,
    method: f.method,
    corrected: f.corrected,
    strength: f.strength,
    bot: f.bot,
    simVersion: f.simVersion,
    flags: f.flags,
    listId,
    deck,
    ...(f.detail?.raw ? { detail: { raw: f.detail.raw } } : {}),
    poolCorrected,
    others,
  };
}

function topList(key: TopList['key'], pool: { f: Finding; listId: string; deck: string }[]): TopList {
  const pass = bhPass(pool.map((x) => pValueOf(x.f)));
  // every current measurement of a question in the pool: the effects list names a question once and counts the rest
  const measured = new Map<string, number>();
  for (const x of pool) measured.set(x.f.question, (measured.get(x.f.question) ?? 0) + 1);
  type Entry = { x: (typeof pool)[number]; pass: boolean };
  const order = (a: Entry, b: Entry) => STRENGTH_RANK[a.x.f.strength] - STRENGTH_RANK[b.x.f.strength] || zOf(b.x.f) - zOf(a.x.f) || byStr(a.x.f.id, b.x.f.id);
  let listed: Entry[] = pool
    .map((x, i) => ({ x, pass: pass[i]! }))
    .filter(({ x, pass }) => (key === 'effects' ? x.f.strength === 'strong' || x.f.strength === 'moderate' : pass))
    .sort(order);
  if (key === 'effects') {
    // one row per question: its Hard measurement when that is strong or moderate (the recorded events are played by
    // Hard), else its best-supported one
    const byQuestion = new Map<string, Entry>();
    for (const e of listed) {
      const cur = byQuestion.get(e.x.f.question);
      if (!cur || (e.x.f.bot === 'hard' && cur.x.f.bot !== 'hard')) byQuestion.set(e.x.f.question, e);
    }
    listed = [...byQuestion.values()].sort(order);
  }
  const items: FindingRef[] = listed
    .filter(({ x }, i, xs) => key === 'effects' || xs.slice(0, i).filter((y) => y.x.f.kind === x.f.kind).length < PER_KIND)
    .filter(({ x }, i, xs) => key === 'effects' || xs.slice(0, i).filter((y) => y.x.listId === x.listId).length < PER_DECK)
    .slice(0, TOP_N)
    .map(({ x, pass }) => refOf(x.f, x.listId, x.deck, pass, key === 'effects' ? (measured.get(x.f.question) ?? 1) - 1 : 0));
  return { key, family: { size: pool.length, correction: 'bh' }, items };
}

/** A tool record's context: one simulator version, the screening bot and the held-out bot (sorting key and grouping key). */
type HealthCtx = { simVersion: number; bot: string; heldBot: string };
const ctxKeyOf = (c: HealthCtx) => `${c.simVersion}\u0001${c.bot}\u0001${c.heldBot}`;
/** Records in a fixed order: the newest simulator version first, then by bot, a same-bot record before a cross-bot one. */
const ctxOrder = (a: HealthCtx, b: HealthCtx) => b.simVersion - a.simVersion || byStr(a.bot, b.bot) || Number(a.heldBot !== a.bot) - Number(b.heldBot !== b.bot) || byStr(a.heldBot, b.heldBot);
const ctxFields = (c: HealthCtx) => ({ simVersion: c.simVersion, bot: c.bot, ...(c.heldBot !== c.bot ? { confirmBot: c.heldBot } : {}) });
function groupByCtx<T>(xs: readonly T[], ctxOf: (x: T) => HealthCtx): { ctx: HealthCtx; xs: T[] }[] {
  const m = new Map<string, { ctx: HealthCtx; xs: T[] }>();
  for (const x of xs) {
    const c = ctxOf(x);
    const g = m.get(ctxKeyOf(c)) ?? { ctx: c, xs: [] };
    g.xs.push(x);
    m.set(ctxKeyOf(c), g);
  }
  return [...m.values()].sort((a, b) => ctxOrder(a.ctx, b.ctx));
}
const meanOf = (xs: readonly number[]) => (xs.length ? { mean: xs.reduce((a, x) => a + x, 0) / xs.length, n: xs.length } : null);

/**
 * The tools' record (docs/EVIDENCE.md "The index"), one record per tool, simulator version and pair of bots (screening,
 * held-out): figures of different versions, or of same-bot and cross-bot runs, are never averaged together. Each nominee
 * is counted once: a ledger run joined to a recorded report (`joins`) is the report's, and its batches are left out of
 * the ledger's record.
 */
function health(decks: DeckEvidence[], forge: { file: string; report: ForgeReport }[], ledger: EvidenceInputs['ledger'], joins: readonly ReportJoin[], current: number): ToolHealth[] {
  const out: ToolHealth[] = [];
  // a later re-measurement of an adopted change: on fresh games with the same bot under the current simulator version,
  // the one with the most games
  const later = decks.flatMap((d) => d.findings.filter((f) => f.kind === 'change' && f.method === 'paired' && f.simVersion === current));
  const laterOf = (key: string, bot: string) => later.filter((f) => f.subject.change?.key === key && f.bot === bot).sort((a, b) => b.games - a.games || byStr(a.id, b.id))[0];
  // the forge (Season 2 on: a staged rule with nominees), screened by the run's bot and confirmed by it or by --confirm-bot
  const noms = forge.flatMap(({ report }) => {
    const a = report.adoption;
    if (!a) return [];
    const bot = canonicalBot(report.manifest.bot.level);
    const ctx: HealthCtx = { simVersion: report.manifest.simVersion, bot, heldBot: canonicalBot(a.confirmBot ?? report.manifest.bot.level) };
    return report.gens.flatMap((g) => (g.nominees ?? []).map((n) => ({ n, base: report.manifest.decks[0]?.id ?? '', ctx })));
  });
  for (const { ctx, xs } of groupByCtx(noms, (x) => x.ctx)) {
    const withBoth = xs.filter((x) => x.n.heldOut);
    const diffs: number[] = [];
    for (const { n, base } of xs) {
      if (n.outcome !== 'adopt' || !n.heldOut) continue;
      const parsed = parseChangeLabel(n.label);
      if (!parsed) continue;
      const re = laterOf(changeKeyOf(base, parsed), ctx.heldBot);
      if (re) diffs.push(n.heldOut.mean - re.estimate);
    }
    out.push({
      tool: 'forge',
      ...ctxFields(ctx),
      nominees: xs.length,
      adopted: xs.filter((x) => x.n.outcome === 'adopt').length,
      rejected: xs.filter((x) => x.n.outcome === 'reject').length,
      couldNotTell: xs.filter((x) => x.n.outcome === 'inconclusive').length,
      screenMinusHeldOut: meanOf(withBoth.map((x) => x.n.screen.mean - x.n.heldOut!.mean)),
      adoptedMinusLater: meanOf(diffs),
      repeatNominated: null,
    });
  }
  // the forge under the old any-gain rule (Season 1): confirmations without an interval, by the run's bot
  const s1 = forge
    .filter(({ report }) => !report.adoption)
    .flatMap(({ report }) => {
      const bot = canonicalBot(report.manifest.bot.level);
      return report.gens.filter((g) => g.confirm).map((g) => ({ g, ctx: { simVersion: report.manifest.simVersion, bot, heldBot: bot } }));
    });
  for (const { ctx, xs } of groupByCtx(s1, (x) => x.ctx)) {
    const gaps = xs.flatMap(({ g }) => {
      const c = /^\((\d+) fresh games\): baseline ([\d.]+)% vs swap ([\d.]+)%/.exec(g.confirm ?? '');
      const top = g.swaps[0];
      return c && top ? [pct(top.delta) - pct(Number(c[3]) - Number(c[2]))] : [];
    });
    out.push({
      tool: 'forge (any-gain)',
      ...ctxFields(ctx),
      nominees: xs.length,
      adopted: xs.filter(({ g }) => g.verdict === 'adopted').length,
      rejected: xs.filter(({ g }) => g.verdict === 'rejected').length,
      couldNotTell: 0,
      screenMinusHeldOut: meanOf(gaps),
      adoptedMinusLater: null,
      repeatNominated: null,
    });
  }
  // the ledger's runs, without those joined to a recorded report: a run on a list is its batches in one ledger file.
  // nominated = held-out games in the run; repeat = a later run on the list (same simulator version, field and screening
  // bot) nominated a change an earlier run had tested. A run is counted under its screening bot and the bot of its
  // held-out games (a run with none: its screening bot).
  const joined = new Set(joins.map((j) => `${j.file}\u0001${j.run}`));
  const runsOn = new Map<string, { file: string; run: string; bs: LedgerBatch[] }>();
  for (const f of ledger)
    for (const b of f.batches) {
      const k = `${f.file}\u0001${b.run}`;
      if (joined.has(k)) continue;
      const r = runsOn.get(k) ?? { file: f.file, run: b.run, bs: [] };
      r.bs.push(b);
      runsOn.set(k, r);
    }
  if (runsOn.size) {
    type Tally = { nominated: number; gaps: number[]; later: number; repeat: number };
    const tallies = new Map<string, { ctx: HealthCtx; t: Tally }>();
    const tallyOf = (ctx: HealthCtx) => {
      const k = ctxKeyOf(ctx);
      const x = tallies.get(k) ?? { ctx, t: { nominated: 0, gaps: [], later: 0, repeat: 0 } };
      tallies.set(k, x);
      return x.t;
    };
    const runs = [...runsOn.values()].map((r) => {
      const first = r.bs[0]!;
      const bot = r.bs.find((b) => b.kind === 'screen')?.entry.bot ?? first.entry.bot;
      const heldBot = r.bs.find((b) => b.kind === 'heldout')?.entry.bot ?? bot;
      return { ...r, ctx: { simVersion: first.entry.simVersion, bot, heldBot }, field: first.entry.field, date: first.date };
    });
    const lists = new Map<string, typeof runs>();
    for (const r of runs) {
      const k = `${r.file}\u0001${r.ctx.simVersion}\u0001${r.field}\u0001${r.ctx.bot}`;
      lists.set(k, [...(lists.get(k) ?? []), r]);
    }
    for (const rs of lists.values()) {
      rs.sort((a, b) => byStr(a.date, b.date) || byStr(a.run, b.run));
      const tested = new Set<string>();
      rs.forEach((r, i) => {
        const t = tallyOf(r.ctx);
        const nom = [...new Set(r.bs.filter((b) => b.kind === 'heldout' && b.games.length).map((b) => b.entry.change))];
        t.nominated += nom.length;
        for (const c of nom) {
          const sc = r.bs.filter((b) => b.kind === 'screen' && b.entry.change === c).flatMap((b) => b.games);
          const ho = r.bs.filter((b) => b.kind === 'heldout' && b.entry.change === c).flatMap((b) => b.games);
          if (sc.length >= 2 && ho.length >= 2) t.gaps.push(plainOf(sc).mean - plainOf(ho).mean);
        }
        if (i > 0 && nom.length) {
          t.later++;
          if (nom.some((c) => tested.has(c))) t.repeat++;
        }
        for (const b of r.bs) tested.add(b.entry.change);
      });
    }
    for (const { ctx, t } of [...tallies.values()].sort((a, b) => ctxOrder(a.ctx, b.ctx)))
      out.push({
        tool: 'ledger runs',
        ...ctxFields(ctx),
        nominees: t.nominated,
        adopted: null,
        rejected: null,
        couldNotTell: null,
        screenMinusHeldOut: meanOf(t.gaps),
        adoptedMinusLater: null,
        repeatNominated: t.later ? { share: t.repeat / t.later, runs: t.later } : null,
      });
  }
  return out;
}

/** Build every deck's evidence and the index from the inputs. */
export function buildEvidence(inputs: EvidenceInputs): BuiltEvidence {
  const current = inputs.simVersion;
  const gate = currentListGate(inputs.library);
  const pool = eventPool(inputs.events, inputs.runs ?? [], gate);
  const ratingRow = new Map((inputs.ratings?.decks ?? []).map((row, i) => [row.name, { i, row }]));
  const lists = new Map<string, Pick<DeckList, 'legends' | 'main'>>();
  for (const l of inputs.history) lists.set(listFingerprint(l), l);
  for (const d of inputs.library) lists.set(listFingerprint(d.deck), d.deck);
  const idOf = new Map(inputs.library.map((d) => [d.deck.name, listFingerprint(d.deck)]));
  const spread = pairSpread(inputs.h2h);
  const check = matchupCheck(pool.events.map((e) => eventMatches(e, gate)), spread.priorGames);
  // the h2h file's fit, rebuilt from the same games (as scripts/build-h2h.ts fits it) for its covariance
  let fit: RatingFit | null = null;
  let fitOk = false;
  if (inputs.h2h?.model && pool.games.length) {
    fit = fitRatings(pool.games);
    const at = new Map(fit.names.map((n, k) => [n, k]));
    fitOk = inputs.h2h.decks.every((n, k) => {
      const j = at.get(n);
      return j !== undefined && Math.abs(fit!.r[j]! - (inputs.h2h!.model!.ratings[k] ?? NaN)) < 2e-4;
    });
  }
  const ctx: Ctx = { inputs, current, pool, ratingRow, lists, lengthCut: lengthCuts(pool.all.map((g) => g.turns)), check, spread, fit, fitOk };
  // recorded forge reports whose games the ledger also keeps: each nominee and each run is shown once
  const joins = joinReports(inputs.forge, inputs.ledger, inputs.paths.ledgerDir);

  const drafts = new Map<string, Draft[]>();
  const extras = new Map<string, { open: OpenQuestion[]; runs: RunRecord[]; gaps: GapNote[] }>();
  for (const d of inputs.library) {
    const listId = listFingerprint(d.deck);
    const gaps: GapNote[] = [];
    const played = pool.lists.get(d.deck.name);
    const other = !!played && [...played].some((x) => x !== listId);
    // games recorded with another list of this deck are left out of the pool (the gate), so the findings are this list's
    // alone; the gap says that games were left out
    if (other) gaps.push({ code: 'other-list-events' });
    const evFlags: FlagCode[] = [];
    const ds: Draft[] = [];
    const strength = deckStrength(ctx, d, listId, evFlags);
    if (strength) ds.push(strength);
    ds.push(...matchups(ctx, d, listId, idOf, evFlags));
    ds.push(...directMatchups(ctx, d, listId, idOf));
    const st = seat(ctx, d, listId, evFlags);
    if (st) ds.push(st);
    const ln = length(ctx, d, listId, evFlags);
    if (ln) ds.push(ln);
    ds.push(...endings(ctx, d, listId, evFlags));
    ds.push(...cards(ctx, d, listId, gaps));
    ds.push(...packages(ctx, d, listId, gaps));
    // changes: the ledger's entries of this list, the recorded forge reports for its file, re-measurements
    const ledgerFile = inputs.ledger.find((f) => f.file === `${listId}.jsonl`);
    const batches = ledgerFile?.batches ?? [];
    const entries = [...mergeBatches(batches).values()].sort((a, b) => byStr(a.key, b.key));
    const reports = inputs.forge.filter((f) => f.report.file === d.file).sort((a, b) => byStr(a.file, b.file));
    const inLedger = nomineesInLedger(listId, reports, entries, batches, joins);
    const lc = ledgerChanges(ctx, d, listId, entries, ledgerFile?.file ?? `${listId}.jsonl`, inLedger.onEntry);
    ds.push(...lc.drafts);
    ds.push(...forgeChanges(ctx, d, listId, reports, inLedger.skip));
    ds.push(...remeasured(ctx, d, listId, idOf));
    // a ledger run joined to one of this deck's reports is that report's run
    const joinedRuns = new Set(joins.filter((j) => j.file === `${listId}.jsonl` && reports.some((r) => r.file === j.report)).map((j) => j.run));
    const runs = [...forgeRuns(ctx, reports, entries, joins), ...ledgerRuns(ctx, batches, entries, ledgerFile?.file ?? `${listId}.jsonl`, joinedRuns)];
    if (reports.some((r) => !r.report.adoption)) gaps.push({ code: 'season1-no-interval' });
    const changes = ds.filter((x) => x.kind === 'change');
    if (!changes.length && !runs.length) gaps.push({ code: 'no-changes' });
    else if (changes.length && changes.every((x) => canonicalBot(x.bot) !== 'hard')) gaps.push({ code: 'no-hard-changes' });
    drafts.set(listId, ds);
    extras.set(listId, { open: lc.open, runs, gaps });
  }

  const all = finalize([...drafts.values()].flat(), current);
  // What Hard says about a change measured with Medium: "Medium only" until the same question has a Hard measurement
  // under the current simulator version, then what that measurement (the one with the most games) shows on its own:
  // it finds no difference of a point or more, or does not settle it yet, or its range excludes no difference: then it
  // confirms the Medium finding's direction or reads the other way, or, where the Medium finding has no direction of its
  // own (its plain range includes no difference), it decides the question
  const hardOf = new Map<string, Finding>();
  for (const f of all) {
    if (f.kind !== 'change' || f.bot !== 'hard' || isStale(f.simVersion, current)) continue;
    const cur = hardOf.get(f.question);
    if (!cur || f.games > cur.games) hardOf.set(f.question, f);
  }
  const hardFlag = (f: Finding): FlagCode => {
    const h = hardOf.get(f.question);
    if (!h) return 'medium-only';
    if (h.strength === 'no-difference') return 'hard-no-difference';
    if (h.strength !== 'strong' && h.strength !== 'moderate') return 'hard-unsettled';
    const [lo, hi] = plain95(f);
    if (!(lo > f.baseline || hi < f.baseline)) return 'hard-decides';
    return Math.sign(h.estimate - h.baseline) === Math.sign(f.estimate - f.baseline) ? 'hard-confirms' : 'hard-opposite';
  };
  for (const f of all) if (f.kind === 'change' && f.bot === 'medium') f.flags = [...f.flags, hardFlag(f)].sort((a, b) => FLAG_CODES.indexOf(a) - FLAG_CODES.indexOf(b));

  // each short id is the id's first 8 hex digits, longer where two findings share those 8 (shortIdsOf); a repeated id
  // or two ids with one short id stop the build (the cite line and the links need both unique)
  const shorts = shortIdsOf(all.map((f) => f.id));
  for (const f of all) f.short = shorts.get(f.id) ?? f.short;
  const problems = idProblems(all);

  const kindOrder = (f: Finding) => ['deck-strength', 'matchup', 'seat', 'length', 'ending', 'card-assoc', 'package-assoc', 'change'].indexOf(f.kind);
  const decks: DeckEvidence[] = inputs.library
    .map((d) => {
      const listId = listFingerprint(d.deck);
      const findings = all
        .filter((f) => f.subject.listId === listId)
        .sort((a, b) => kindOrder(a) - kindOrder(b) || byStr(a.subject.opponent?.deck ?? '', b.subject.opponent?.deck ?? '') || byStr(a.method, b.method) || byStr(a.subject.card?.name ?? a.subject.package?.name ?? a.subject.ending ?? '', b.subject.card?.name ?? b.subject.package?.name ?? b.subject.ending ?? '') || byStr(a.id, b.id));
      const x = extras.get(listId)!;
      const ev: DeckEvidence = { kind: EVIDENCE_KIND, schema: 1, simVersion: current, listId, deck: d.deck.name, file: d.file, findings, open: x.open, gaps: x.gaps };
      return roundDeep(ev);
    })
    .sort((a, b) => byStr(a.file, b.file));
  const runs: DeckRuns[] = decks.flatMap((d) => {
    const r = extras.get(d.listId)!.runs;
    return r.length ? [roundDeep<DeckRuns>({ kind: EVIDENCE_RUNS_KIND, schema: 1, simVersion: current, listId: d.listId, deck: d.deck, file: d.file, runs: r })] : [];
  });
  const runCount = new Map(runs.map((r) => [r.listId, r.runs.length]));
  const ids: EvidenceIds = evidenceIdsOf(decks);

  const tagged = decks.flatMap((d) => d.findings.map((f) => ({ f, listId: d.listId, deck: d.deck })));
  const fresh = tagged.filter((x) => !x.f.flags.includes('stale'));
  // a matchup and its mirror are one fact: the pool keeps the side that is favoured (the first list id on an even one)
  const oneSide = (f: Finding) => {
    if (f.kind === 'matchup') return f.estimate > 0.5 || (f.estimate === 0.5 && f.subject.listId < (f.subject.opponent?.listId ?? ''));
    // an ending and its complement are one fact: the pool keeps the one above the field's share
    if (f.kind === 'ending') return f.estimate >= f.baseline;
    return true;
  };
  const top = [topList('effects', fresh.filter((x) => x.f.nature === 'effect')), topList('results', fresh.filter((x) => x.f.nature === 'result' && oneSide(x.f))), topList('patterns', fresh.filter((x) => x.f.nature === 'association'))];
  // each deck's strength finding, so the overview can state it without fetching 47 deck files
  const strengthRef = (d: DeckEvidence): FindingRef | null => {
    const f = d.findings.find((x) => x.kind === 'deck-strength');
    return f ? refOf(f, d.listId, d.deck, f.corrected, 0) : null;
  };
  const counts = (fs: Finding[]) => Object.fromEntries(STRENGTHS.map((s) => [s, fs.filter((f) => f.strength === s).length])) as Record<Strength, number>;
  const thresholds = (k: 'min' | 'strong') => Object.fromEntries((Object.keys(GAME_THRESHOLDS) as MethodClass[]).map((c) => [c, GAME_THRESHOLDS[c][k]])) as Record<MethodClass, number>;
  const inputsList = [
    { file: inputs.paths.ratings, runId: inputs.ratings?.manifest ? ((inputs.ratings.manifest as RunManifest).runId ?? null) : null },
    { file: inputs.paths.h2h, runId: (inputs.h2h?.manifest as RunManifest | undefined)?.runId ?? null },
    { file: inputs.paths.analysis, runId: inputs.analysis?.manifest?.runId ?? null },
    { file: inputs.paths.synergies, runId: inputs.synergies?.manifest?.runId ?? null },
    ...(inputs.decisions ? [{ file: inputs.paths.decisions ?? 'public/data/decisions.json', runId: inputs.decisions.manifest?.runId ?? null }] : []),
    ...pool.events.map((e) => ({ file: `${inputs.paths.events}/event-${e.id}.json`, runId: (e.manifest as RunManifest | undefined)?.runId ?? null })),
    ...pool.runs.map((e) => ({ file: `${inputs.paths.series ?? 'data/series'}/${e.id}.json`, runId: (e.manifest as RunManifest | undefined)?.runId ?? null })),
    ...inputs.forge.map((f) => ({ file: f.file, runId: f.report.manifest.runId })),
    ...inputs.remeasure.map((f) => ({ file: f.file, runId: null })),
    ...inputs.ledger.map((f) => ({ file: `${inputs.paths.ledgerDir}/${f.file}`, runId: null })),
    ...(inputs.adjusted ? [{ file: inputs.adjusted.file, runId: inputs.adjusted.data.manifest?.runId ?? null }] : []),
  ];
  const index: EvidenceIndex = roundDeep({
    kind: EVIDENCE_INDEX_KIND,
    schema: 1 as const,
    simVersion: current,
    decks: decks.map((d) => ({ file: d.file, deck: d.deck, listId: d.listId, path: `evidence/${d.listId}.json`, findings: d.findings.length, strength: strengthRef(d), counts: counts(d.findings), stale: d.findings.filter((f) => f.flags.includes('stale')).length, runs: runCount.get(d.listId) ?? 0, runsPath: runCount.has(d.listId) ? `evidence/${d.listId}.runs.json` : null })),
    top,
    health: health(decks, inputs.forge, inputs.ledger, joins, current),
    rules: {
      strength: { minimum: thresholds('min'), strong: thresholds('strong'), minEffect: MIN_EFFECT, noDifferenceHalfWidth: NO_DIFFERENCE_HALF_WIDTH, bhQ: BH_Q },
      length: ctx.lengthCut,
      matchup: {
        spreadSd: spread.sd,
        spreadMeasured: spread.measured,
        spreadPairings: spread.pairings,
        spreadGames: spread.games,
        chi2: spread.chi2,
        df: spread.df,
        heldOutMatches: check.matches,
        heldOutGames: check.games,
        slope: check.slope,
        slopeSe: check.slopeSe,
        favouredWins: check.favouredWins,
        favouredExpected: check.favouredExpected,
        squaredDistance: check.squaredDistance,
        squaredDistanceSe: check.squaredDistanceSe,
        claimedVariance: check.claimedVariance,
        claimedWithoutSpread: check.claimedWithoutSpread,
      },
    },
    gaps: [{ code: 'no-bot-transfer' }, { code: 'no-rank-stability' }, { code: 'no-ablations' }],
    inputs: inputsList,
    manifest: aggregateManifest('evidence', [...pool.events, ...pool.runs] as unknown as RecordedEventInput[], { games: pool.all.length }),
  });
  return { decks, runs, ids, index, problems };
}

/** The kinds' methods, for the checks (an effect must be paired). */
export const PAIRED_METHODS: readonly Method[] = ['paired-pooled', 'paired-staged', 'paired'];
