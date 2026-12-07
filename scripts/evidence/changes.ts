// Change findings: the ledger, the recorded forge reports and the re-measurements.
// Part of the findings builder (scripts/evidence-build.ts, docs/EVIDENCE.md), split from that one file by kind of
// finding on 2026-12-07; the code is as it was there.
import { entryKey, fieldFingerprint, gamesToSettle, ledgerVerdict, mergeBatches, summarize, type LedgerBatch, type LedgerEntry, type LedgerGame } from '../../src/lib/changeLedger';
import { changeStatus, pooledGain, pooledGames, SHORTLIST_DEFAULTS, swapOfKey, type ShortlistRule } from '../../src/lib/shortlist';
import { ADOPTION_DEFAULTS, pairedInterval, type AdoptionRule } from '../../src/lib/evidence';
import { heterogeneity } from '../../src/lib/pairedSplit';
import { findingIds, Z95, type ChangeSubject, type FindingDetail, type FlagCode, type OpenQuestion, type SequentialKind, type Source } from '../../src/lib/findings';
import { type ReportJoin, changeKeyOf, joinReports, parseChangeKey, parseChangeLabel, relationOf } from './changeKeys';
import { type Draft, byStr, canonicalBot } from './common';
import type { EvidenceDeck, EvidenceInputs, ForgeReport } from './inputs';
import type { Ctx } from './results';

// ---------------------------------------------------------------- changes

/** The rule the ledger's changes are judged by today: the builders' defaults, one nominee, the forge's 2-point nomination bar. */
export const LEDGER_RULE: AdoptionRule = { ...ADOPTION_DEFAULTS };
const shortlistRule = (minGainPp: number): ShortlistRule => ({ rule: LEDGER_RULE, nominees: 1, minGainPp, nominateBar: 0.02, shortlist: { ...SHORTLIST_DEFAULTS } });
const barOf = (key: string) => (swapOfKey(key) ? LEDGER_RULE.minGainPp : LEDGER_RULE.packageMinGainPp);

const scoresOf = (gs: readonly LedgerGame[]) => ({ cand: gs.map((g) => g.cand), base: gs.map((g) => g.base) });
export function plainOf(gs: readonly LedgerGame[]) {
  const s = scoresOf(gs);
  return pairedInterval(s.cand, s.base, Z95);
}

function changeSubject(key: string, label: string, listId: string, ctx: Ctx, cand?: string): ChangeSubject {
  const p = parseChangeKey(key);
  return {
    key,
    base: p.base,
    cuts: p.cuts,
    adds: p.adds,
    ...(p.legendCuts.length ? { legendCuts: p.legendCuts } : {}),
    ...(p.legendAdds.length ? { legendAdds: p.legendAdds } : {}),
    label,
    relation: relationOf(listId, p.base, p, ctx.lists, cand),
  };
}

/** The entries that hold games of the same change (same simulator version and field) under another bot: a change screened
 *  by one bot and confirmed by another. Games of two bots never pool. */
const otherBots = (entries: readonly LedgerEntry[], e: LedgerEntry) => entries.filter((x) => x !== e && x.id.change === e.id.change && x.id.simVersion === e.id.simVersion && x.id.field === e.id.field);
/** A change's figure over all its games, screening included: only where one bot played them all. */
export const soleEntry = (entries: readonly LedgerEntry[], e: LedgerEntry | undefined) => (e && otherBots(entries, e).length === 0 ? e : undefined);

/** What a joined report's nominee adds to the ledger finding of the same games: the run's own verdict, its flags and the report as a source. */
interface FromReport {
  confirmation?: NonNullable<FindingDetail['confirmation']>;
  flags: FlagCode[];
  source: Source;
}

/**
 * The nominees of this deck's recorded reports that the ledger finding already shows: the report is joined to a ledger
 * run in this deck's ledger file (joinReports), the nominee's change has an entry there in the nominee's context (its
 * simulator version, held-out bot and field) with a finding (2 or more held-out games), and that run holds held-out
 * games of it. Those nominees give no finding of their own (`skip`, by "<report>#<gen index>#<nominee index>"). When
 * every held-out game of the entry comes from that run and they are exactly the nominee's games, the ledger finding also
 * carries the run's own verdict, look and corrected range, and its `first-look` and `stopped-futility` flags (`onEntry`,
 * by entry key); otherwise the run's verdict stays in its run record.
 */
export function nomineesInLedger(listId: string, reports: readonly { file: string; report: ForgeReport }[], entries: readonly LedgerEntry[], batches: readonly LedgerBatch[], joins: readonly ReportJoin[]): { skip: Set<string>; onEntry: Map<string, FromReport> } {
  const skip = new Set<string>();
  const onEntry = new Map<string, FromReport>();
  const byKey = new Map(entries.map((e) => [entryKey(e.id), e]));
  for (const { file, report } of reports) {
    const join = joins.find((j) => j.report === file && j.file === `${listId}.jsonl`);
    const a = report.adoption;
    if (!join || !a) continue;
    const base = report.manifest.decks[0]?.id ?? '';
    const field = fieldFingerprint(report.manifest.field.deckIds);
    const bot = canonicalBot(a.confirmBot ?? report.manifest.bot.level);
    report.gens.forEach((g, gi) =>
      (g.nominees ?? []).forEach((nom, ni) => {
        const h = nom.heldOut;
        const parsed = parseChangeLabel(nom.label);
        if (!h || !nom.outcome || !parsed) return;
        const key = entryKey({ change: changeKeyOf(base, parsed), simVersion: report.manifest.simVersion, bot, field });
        const e = byKey.get(key);
        if (!e || e.heldout.length < 2) return;
        const held = batches.filter((b) => b.kind === 'heldout' && entryKey(b.entry) === key);
        if (!held.some((b) => b.run === join.run)) return;
        skip.add(`${file}#${gi}#${ni}`);
        if (!held.every((b) => b.run === join.run) || e.heldout.length !== h.games || onEntry.has(key)) return;
        const flags: FlagCode[] = [];
        if (h.looks === 1) flags.push('first-look');
        if (nom.stopped === 'futility') flags.push('stopped-futility');
        onEntry.set(key, {
          confirmation: {
            outcome: nom.outcome,
            looks: h.looks,
            cap: a.capStages,
            ...(nom.stopped ? { stopped: nom.stopped === 'futility' ? 'futility' : 'stop' } : {}),
            lower: h.lower,
            upper: h.upper,
            sequential: a.correction === 'obrien-fleming' ? 'obrien-fleming' : 'bonferroni',
            run: report.manifest.runId,
          },
          flags,
          source: { file, path: `gens[${gi}].nominees[${ni}].heldOut` },
        });
      }),
    );
  }
  return { skip, onEntry };
}

/**
 * For `npm run ledger -- stats`: each ledger entry whose held-out games all come from one recorded forge run (the same
 * join and the same test as the evidence pages', nomineesInLedger, on the ledger file of the entry's base list), that
 * run's own verdict by its staged rule, by entry key. The ledger's pooled always-valid verdict on the same games may
 * differ; both are right under their own rules.
 */
export function stagedVerdicts(forge: readonly { file: string; report: ForgeReport }[], ledger: EvidenceInputs['ledger'], ledgerDir: string): Map<string, NonNullable<FindingDetail['confirmation']>> {
  const joins = joinReports(forge, ledger, ledgerDir);
  const out = new Map<string, NonNullable<FindingDetail['confirmation']>>();
  for (const f of ledger) {
    const base = f.file.replace(/\.jsonl$/, '');
    const entries = [...mergeBatches(f.batches).values()];
    const reports = forge.filter((r) => (r.report.manifest.decks[0]?.id ?? '') === base);
    for (const [key, rep] of nomineesInLedger(base, reports, entries, f.batches, joins).onEntry) if (rep.confirmation) out.set(key, rep.confirmation);
  }
  return out;
}

export function ledgerChanges(ctx: Ctx, d: EvidenceDeck, listId: string, entries: LedgerEntry[], file: string, fromReport: ReadonlyMap<string, FromReport> = new Map()): { drafts: Draft[]; open: OpenQuestion[] } {
  const drafts: Draft[] = [];
  const open: OpenQuestion[] = [];
  // A change screened by one bot and confirmed by another keeps its screening games in one entry and its held-out games
  // in another (the same change, simulator version and field). Games of two bots never pool, so the held-out finding
  // takes its screening figure from the other entry, named by its bot, and the screening-only entry raises no question
  // of its own.
  for (const e of entries) {
    const siblings = otherBots(entries, e);
    const screenFrom = e.screen.length >= 2 ? e : siblings.filter((x) => x.screen.length >= 2).sort((a, b) => b.screen.length - a.screen.length || byStr(a.id.bot, b.id.bot))[0];
    const screenBot = screenFrom && screenFrom !== e ? screenFrom.id.bot : undefined;
    const heldElsewhere = e.heldout.length < 2 && siblings.some((x) => x.heldout.length >= 2);
    const bar = barOf(e.id.change);
    const status = changeStatus(e, shortlistRule(bar));
    const pooled = pooledGain(pooledGames(e));
    const subject = changeSubject(e.id.change, e.label, listId, ctx);
    const where = `entry ${entryKey(e.id)}`;
    let findingId: string | undefined;
    let verdict: 'adopt' | 'reject' | 'undecided' = 'undecided';
    let toSettle: number | null = null;
    if (e.heldout.length >= 2) {
      const judged = ledgerVerdict(e.heldout, LEDGER_RULE, { nominees: 1, minGainPp: bar });
      verdict = judged.verdict;
      const plain = plainOf(e.heldout);
      const t = gamesToSettle(e.heldout, LEDGER_RULE, { nominees: 1, minGainPp: bar });
      toSettle = Number.isFinite(t) ? t : null;
      const sum = summarize(e.heldout);
      const screen = screenFrom ? plainOf(screenFrom.screen) : null;
      const het = heterogeneity(sum.byOpp);
      // a recorded forge run whose held-out games these all are: its own verdict, look and flags (nomineesInLedger)
      const rep = fromReport.get(entryKey(e.id));
      const draft: Draft = {
        test: { corrected: judged.iv.lower > 0 || judged.iv.upper < 0 },
        kind: 'change',
        subject: { listId, deck: d.deck.name, file: d.file, change: subject },
        estimate: judged.iv.mean,
        lower: judged.iv.lower,
        upper: judged.iv.upper,
        level: 0.95,
        sequential: 'always-valid',
        p95: [plain.lower, plain.upper],
        baseline: 0,
        games: e.heldout.length,
        n: e.heldout.length,
        method: 'paired-pooled',
        simVersion: e.id.simVersion,
        bot: e.id.bot,
        field: e.id.field,
        sources: [{ file: `${ctx.inputs.paths.ledgerDir}/${file}`, path: `${where} heldout` }, ...(rep ? [rep.source] : [])],
        family: { key: `${listId}:change:${entryKey(e.id)}`, size: 1, correction: 'always-valid' },
        flags: [...(het && het.p < 0.05 ? (['depends-on-opponent'] as const) : []), ...(rep?.flags ?? [])],
        detail: {
          ...(screen ? { screen: { games: screen.games, mean: screen.mean, lower: screen.lower, upper: screen.upper, flag: 'screening' as const, ...(screenBot ? { bot: screenBot } : {}) } } : {}),
          verdict,
          ...(rep?.confirmation ? { confirmation: rep.confirmation } : {}),
          runs: e.runs.length,
          status: status.kind,
          ...(status.kind === 'dropped' ? { dropped: status.why } : {}),
          toSettle,
          byOpp: sum.byOpp.map((o) => ({ opp: o.opp, games: o.games, mean: o.mean, se: o.se })),
          bySeat: sum.bySeat.map((o) => ({ first: o.first, games: o.games, mean: o.mean, se: o.se })),
          ...(het ? { heterogeneity: het } : {}),
          date: e.lastDate,
        },
      };
      drafts.push(draft);
      findingId = findingIds({ kind: 'change', subject: draft.subject, method: draft.method, bot: draft.bot, simVersion: draft.simVersion, field: draft.field }).id;
    }
    if (!heldElsewhere && (status.kind === 'live' || status.kind === 'untested') && verdict === 'undecided') {
      open.push({
        ...(findingId ? { finding: findingId } : {}),
        change: subject,
        simVersion: e.id.simVersion,
        bot: e.id.bot,
        field: e.id.field,
        heldout: e.heldout.length,
        // screened by another bot: its screening games are counted and named apart, never read together with these
        screen: screenFrom ? screenFrom.screen.length : e.screen.length,
        ...(screenBot ? { screenBot } : {}),
        pooled: { games: pooled.games, mean: pooled.mean, se: Number.isFinite(pooled.se) ? pooled.se : 0 },
        toSettle,
        more: toSettle === null ? null : Math.max(0, toSettle - e.heldout.length),
        runs: e.runs.length,
      });
    }
  }
  return { drafts, open };
}

/** A recorded report's nominees as findings, except those the ledger's findings already show (`skip`, nomineesInLedger). */
export function forgeChanges(ctx: Ctx, d: EvidenceDeck, listId: string, reports: { file: string; report: ForgeReport }[], skip: ReadonlySet<string> = new Set()): Draft[] {
  const out: Draft[] = [];
  for (const { file, report } of reports) {
    const a = report.adoption;
    if (!a) continue;
    const base = report.manifest.decks[0]?.id ?? '';
    const field = fieldFingerprint(report.manifest.field.deckIds);
    // the held-out figure is the confirmation's: its bot, when another bot than the run's confirmed (--confirm-bot)
    const bot = canonicalBot(a.confirmBot ?? report.manifest.bot.level);
    // the screening figure is then the run's bot's, and named
    const screenBot = canonicalBot(report.manifest.bot.level);
    report.gens.forEach((g, gi) => {
      const noms = g.nominees ?? [];
      noms.forEach((nom, ni) => {
        const h = nom.heldOut;
        if (!h || !nom.outcome || skip.has(`${file}#${gi}#${ni}`)) return;
        const parsed = parseChangeLabel(nom.label);
        const key = parsed ? changeKeyOf(base, parsed) : `${base} ?${nom.label}`;
        const half = h.z > 0 ? (h.upper - h.lower) / 2 / h.z : 0;
        const flags: FlagCode[] = [];
        if (h.looks === 1) flags.push('first-look');
        if (nom.stopped === 'futility') flags.push('stopped-futility');
        // a report that kept its held-out games by opponent and seat (older reports did not)
        const het = nom.heterogeneity;
        if (het && het.p < 0.05) flags.push('depends-on-opponent');
        const seq: SequentialKind = a.correction === 'obrien-fleming' ? 'obrien-fleming' : 'bonferroni';
        const subject: ChangeSubject = parsed ? { ...changeSubject(key, nom.label, listId, ctx), relation: gi > 0 ? 'other-list' : relationOf(listId, base, parsed, ctx.lists) } : { key, base, cuts: [], adds: [], label: nom.label, relation: 'other-list' };
        out.push({
          test: { corrected: h.lower > 0 || h.upper < 0 },
          kind: 'change',
          subject: { listId, deck: d.deck.name, file: d.file, change: subject },
          estimate: h.mean,
          lower: h.lower,
          upper: h.upper,
          level: 0.95,
          sequential: seq,
          p95: [Math.max(-1, h.mean - Z95 * half), Math.min(1, h.mean + Z95 * half)],
          baseline: 0,
          games: h.games,
          n: h.games,
          method: 'paired-staged',
          simVersion: report.manifest.simVersion,
          bot,
          field,
          sources: [{ file, path: `gens[${gi}].nominees[${ni}].heldOut` }],
          family: { key: `${listId}:forge:${report.manifest.runId}:gen${g.gen}`, size: noms.length, correction: seq },
          flags,
          detail: {
            screen: { games: nom.screen.games, mean: nom.screen.mean, lower: nom.screen.lower, upper: nom.screen.upper, flag: 'screening', ...(screenBot !== bot ? { bot: screenBot } : {}) },
            verdict: nom.outcome,
            looks: h.looks,
            ...(nom.byOpp ? { byOpp: nom.byOpp.map((o) => ({ opp: o.opp, games: o.games, mean: o.mean, se: o.se })) } : {}),
            ...(nom.bySeat ? { bySeat: nom.bySeat.map((o) => ({ first: o.first, games: o.games, mean: o.mean, se: o.se })) } : {}),
            ...(het ? { heterogeneity: { chi2: het.chi2, df: het.df, p: het.p } } : {}),
            date: report.date,
          },
        });
      });
    });
  }
  return out;
}

export function remeasured(ctx: Ctx, d: EvidenceDeck, listId: string, idOf: ReadonlyMap<string, string>): Draft[] {
  const out: Draft[] = [];
  for (const { file, data } of ctx.inputs.remeasure)
    data.measurements.forEach((m, mi) => {
      if (m.deck !== d.file) return;
      const key = changeKeyOf(m.baseListId, m);
      const het = m.byOpp ? heterogeneity(m.byOpp) : null;
      const oppIds = (m.byOpp ?? []).map((o) => o.oppListId ?? idOf.get(o.opp ?? '') ?? '');
      const field = oppIds.length && oppIds.every((x) => x) ? fieldFingerprint(oppIds) : m.opponents?.length ? fieldFingerprint(m.opponents) : 'unknown';
      const subject = changeSubject(key, m.label, listId, ctx, m.candListId);
      out.push({
        test: { corrected: m.mean - Z95 * m.se > 0 || m.mean + Z95 * m.se < 0 },
        rowId: m.id,
        kind: 'change',
        subject: { listId, deck: d.deck.name, file: d.file, change: subject },
        estimate: m.mean,
        lower: m.mean - Z95 * m.se,
        upper: m.mean + Z95 * m.se,
        level: 0.95,
        baseline: 0,
        games: m.games,
        n: m.games,
        method: 'paired',
        simVersion: m.simVersion,
        bot: canonicalBot(m.bot),
        field,
        sources: [{ file, path: `measurements[${mi}].mean` }],
        family: { key: `${listId}:remeasure:${m.id}`, size: 1, correction: 'none' },
        flags: het && het.p < 0.05 ? ['depends-on-opponent'] : [],
        detail: {
          ...(m.byOpp ? { byOpp: m.byOpp.map((o) => ({ opp: o.opp ?? o.oppListId ?? '?', games: o.games, mean: o.mean, se: o.se })) } : {}),
          ...(m.bySeat ? { bySeat: m.bySeat.map((o) => ({ first: o.first ?? 0, games: o.games, mean: o.mean, se: o.se })) } : {}),
          ...(het ? { heterogeneity: het } : {}),
          date: m.date,
          script: m.script,
          ...(m.record ? { record: m.record } : {}),
        },
      });
    });
  return out;
}
