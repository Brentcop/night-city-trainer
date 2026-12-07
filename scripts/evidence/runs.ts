// Run records: the forge reports and the ledger batches.
// Part of the findings builder (scripts/evidence-build.ts, docs/EVIDENCE.md), split from that one file by kind of
// finding on 2026-12-07; the code is as it was there.
import { entryKey, fieldFingerprint, type LedgerBatch, type LedgerEntry, type LedgerGame } from '../../src/lib/changeLedger';
import { pooledGain, pooledGames, swapOfKey } from '../../src/lib/shortlist';
import { ANY_GAIN_RULE, adoptionRule, describeRule } from '../../src/lib/evidence';
import { detect, perGameSd } from '../../src/lib/deckSearch';
import { isStale, Z95, type RunRecord, type TrialRecord } from '../../src/lib/findings';
import { type ReportJoin, changeKeyOf, parseChangeLabel } from './changeKeys';
import { plainOf, soleEntry } from './changes';
import { byStr, canonicalBot } from './common';
import type { ForgeReport } from './inputs';
import type { Ctx } from './results';

// ---------------------------------------------------------------- runs

export const pct = (x: number) => x / 100;

export function forgeRuns(ctx: Ctx, reports: { file: string; report: ForgeReport }[], entries: LedgerEntry[], joins: readonly ReportJoin[] = []): RunRecord[] {
  const byKey = new Map(entries.map((e) => [entryKey(e.id), e]));
  return reports.map(({ file, report }) => {
    const join = joins.find((j) => j.report === file);
    const m = report.manifest;
    const a = report.adoption;
    const rule = a ? adoptionRule({ minGainPp: a.minGainPp, packageMinGainPp: a.packageMinGainPp, alpha: a.alpha, boundary: a.correction === 'obrien-fleming' ? 'obrien-fleming' : 'bonferroni', capStages: a.capStages, minGames: a.minGames, futilityAfterStages: a.futilityAfterStages ?? 0, futilityMaxGainPp: a.futilityMaxGainPp ?? 0 }) : ANY_GAIN_RULE;
    const det = a ? detect({ rule, firstStage: a.firstStage, nominees: a.nominees, sd: perGameSd() }) : null;
    const perTest = Number(/(\d+) games per test/.exec(report.field)?.[1] ?? NaN);
    const base = m.decks[0]?.id ?? '';
    const field = fieldFingerprint(m.field.deckIds);
    const bot = canonicalBot(m.bot.level);
    const confirmBot = a?.confirmBot ? canonicalBot(a.confirmBot) : null;
    const trials: TrialRecord[] = [];
    for (const g of report.gens) {
      const noms = new Map((g.nominees ?? []).map((n) => [n.label, n]));
      // a Season 1 (any-gain) confirmation names no nominee: it confirmed the best screened swap
      const s1 = !a && /^\((\d+) fresh games\): baseline ([\d.]+)% vs swap ([\d.]+)%/.exec(g.confirm ?? '');
      g.swaps.forEach((s, si) => {
        const parsed = parseChangeLabel(s.swap);
        const key = parsed ? changeKeyOf(base, parsed) : undefined;
        const nom = noms.get(s.swap);
        // every game of the change over all runs, screening included: none for a change another bot confirmed
        const e = soleEntry(entries, key ? byKey.get(`${key}#v${m.simVersion}#${bot}#${field}`) : undefined);
        const pooled = e ? pooledGain(pooledGames(e)) : null;
        const confirmed = s1 && si === 0;
        trials.push({
          label: s.swap,
          kind: s.package ? 'package' : 'card',
          ...(key ? { key } : {}),
          screen: nom ? { games: nom.screen.games, mean: nom.screen.mean, lower: nom.screen.lower, upper: nom.screen.upper } : { games: Number.isFinite(perTest) ? perTest : null, mean: pct(s.delta), lower: null, upper: null },
          heldOut: nom?.heldOut
            ? { games: nom.heldOut.games, mean: nom.heldOut.mean, lower: nom.heldOut.lower, upper: nom.heldOut.upper, z: nom.heldOut.z, looks: nom.heldOut.looks }
            : confirmed && s1
              ? { games: Number(s1[1]), mean: pct(Number(s1[3]) - Number(s1[2])), lower: null, upper: null, z: null, looks: 1 }
              : null,
          outcome: nom?.outcome ? outcomeText(nom.outcome) : confirmed ? (g.verdict === 'adopted' ? 'adopted' : g.verdict === 'rejected' ? 'rejected' : g.verdict) : 'not nominated',
          ...(pooled && pooled.games ? { pooled: { games: pooled.games, mean: pooled.mean, se: Number.isFinite(pooled.se) ? pooled.se : 0 } } : {}),
        });
      });
    }
    return {
      id: m.runId,
      tool: 'forge',
      date: report.date,
      bot,
      ...(confirmBot && confirmBot !== bot ? { confirmBot } : {}),
      simVersion: m.simVersion,
      rule: a ? describeRule(rule, { firstStage: a.firstStage, nominees: a.nominees }) : describeRule(ANY_GAIN_RULE),
      games: m.sample.completedGames,
      detect: det && a ? { card: Number.isFinite(det.card) ? det.card : null, package: Number.isFinite(det.package) ? det.package : null, firstStage: a.firstStage, nominees: a.nominees, sdCard: det.sd.card, sdPackage: det.sd.package } : null,
      source: { file, path: 'gens' },
      ...(join ? { ledgerRun: join.run } : {}),
      stale: isStale(m.simVersion, ctx.current),
      trials,
    };
  });
}

const outcomeText = (o: string) => (o === 'adopt' ? 'adopted' : o === 'reject' ? 'rejected' : 'could not tell');

/**
 * Runs the ledger holds games of for this list (grouped by run id), each change it screened or held out; a run joined
 * to a recorded report (`joined`: its labels in this file) is that report's run and is not listed again.
 */
export function ledgerRuns(ctx: Ctx, batches: LedgerBatch[], entries: LedgerEntry[], file: string, joined: ReadonlySet<string> = new Set()): RunRecord[] {
  const byKey = new Map(entries.map((e) => [entryKey(e.id), e]));
  const runs = new Map<string, LedgerBatch[]>();
  for (const b of batches) {
    if (joined.has(b.run)) continue;
    const xs = runs.get(b.run) ?? [];
    xs.push(b);
    runs.set(b.run, xs);
  }
  return [...runs.entries()]
    .map(([run, bs]): RunRecord => {
      const first = bs[0]!;
      // a run whose confirmation another bot played keeps its screening under one bot and its held-out games under another
      const screenBot = bs.find((b) => b.kind === 'screen')?.entry.bot ?? first.entry.bot;
      const heldBot = bs.find((b) => b.kind === 'heldout')?.entry.bot;
      const changes = new Map<string, { screen?: LedgerGame[]; heldout?: LedgerGame[]; label: string; entry: string }>();
      for (const b of bs) {
        const c = changes.get(b.entry.change) ?? { label: b.label, entry: entryKey(b.entry) };
        c[b.kind === 'screen' ? 'screen' : 'heldout'] = [...(c[b.kind === 'screen' ? 'screen' : 'heldout'] ?? []), ...b.games];
        changes.set(b.entry.change, c);
      }
      const trials: TrialRecord[] = [...changes.entries()]
        .sort(([a], [b]) => byStr(a, b))
        .map(([key, c]) => {
          const sc = c.screen && c.screen.length >= 2 ? plainOf(c.screen) : null;
          const ho = c.heldout && c.heldout.length >= 2 ? plainOf(c.heldout) : null;
          // every game of the change over all runs: none for a change whose held-out games another bot played
          const e = soleEntry(entries, byKey.get(c.entry));
          const pooled = e ? pooledGain(pooledGames(e)) : null;
          return {
            label: c.label,
            kind: swapOfKey(key) ? 'card' : 'package',
            key,
            screen: sc ? { games: sc.games, mean: sc.mean, lower: sc.lower, upper: sc.upper } : null,
            heldOut: ho ? { games: ho.games, mean: ho.mean, lower: ho.lower, upper: ho.upper, z: Z95, looks: null } : null,
            outcome: ho ? 'nominated' : 'screened',
            ...(pooled && pooled.games ? { pooled: { games: pooled.games, mean: pooled.mean, se: Number.isFinite(pooled.se) ? pooled.se : 0 } } : {}),
          };
        });
      return {
        id: run,
        tool: run.split(' ')[0] ?? 'run',
        date: bs.map((b) => b.date).sort()[0] ?? first.date,
        bot: screenBot,
        ...(heldBot && heldBot !== screenBot ? { confirmBot: heldBot } : {}),
        simVersion: first.entry.simVersion,
        rule: null,
        games: bs.reduce((a, b) => a + b.games.length, 0),
        detect: null,
        source: { file: `${ctx.inputs.paths.ledgerDir}/${file}`, path: `run ${run}` },
        stale: isStale(first.entry.simVersion, ctx.current),
        trials,
      };
    })
    .sort((a, b) => byStr(a.date, b.date) || byStr(a.id, b.id));
}
