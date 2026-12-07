// Change keys and labels, a recorded run that is also in the ledger, and how a change relates to a list.
// Part of the findings builder (scripts/evidence-build.ts, docs/EVIDENCE.md), split from that one file by kind of
// finding on 2026-12-07; the code is as it was there.
import { cardLabel, CARDS } from '../../src/engine/cards';
import { listFingerprint } from '../../src/engine/deck';
import type { DeckList } from '../../src/engine/types';
import type { LedgerBatch } from '../../src/lib/changeLedger';
import type { ChangeSubject } from '../../src/lib/findings';
import { byStr, canonicalBot } from './common';
import type { EvidenceInputs, ForgeReport } from './inputs';

// ---------------------------------------------------------------- change keys and labels

/** A change key in changeKey's canonical form (src/lib/changeLedger.ts), from the base fingerprint and the card lists. */
export function changeKeyOf(base: string, c: { cuts: readonly string[]; adds: readonly string[]; legendCuts?: readonly string[]; legendAdds?: readonly string[] }): string {
  const parts = [base];
  const add = (sign: '-' | '+', section: 'main' | 'legend', ids: readonly string[] | undefined) => {
    if (ids?.length) parts.push(`${sign}${section}:${[...ids].sort().join(',')}`);
  };
  add('-', 'main', c.cuts);
  add('+', 'main', c.adds);
  add('-', 'legend', c.legendCuts);
  add('+', 'legend', c.legendAdds);
  return parts.join(' ');
}

/** A change key read back into its parts. */
export function parseChangeKey(key: string): { base: string; cuts: string[]; adds: string[]; legendCuts: string[]; legendAdds: string[] } {
  const [base = '', ...rest] = key.split(' ');
  const out = { base, cuts: [] as string[], adds: [] as string[], legendCuts: [] as string[], legendAdds: [] as string[] };
  for (const p of rest) {
    const m = /^([-+])(main|legend):(.+)$/.exec(p);
    if (!m) continue;
    const ids = m[3]!.split(',');
    if (m[2] === 'main') (m[1] === '-' ? out.cuts : out.adds).push(...ids);
    else (m[1] === '-' ? out.legendCuts : out.legendAdds).push(...ids);
  }
  return out;
}

const NAME_TO_ID = (() => {
  const m = new Map<string, string>();
  for (const c of CARDS) {
    if (!m.has(cardLabel(c))) m.set(cardLabel(c), c.id);
  }
  return m;
})();

/**
 * The cuts and adds a forge label names, by card id: "-1 A → +1 B" (a swap) or "<move> <package…>: +3 A, +2 B / -2 C"
 * (a package move). Null when a name is not a card (the trial then has no key).
 */
export function parseChangeLabel(label: string): { cuts: string[]; adds: string[] } | null {
  const items = (text: string) => text.split(/, (?=[+-]\d+ )/).map((s) => /^([+-])(\d+) (.+)$/.exec(s.trim()));
  let parts: (RegExpExecArray | null)[];
  const swap = /^-(\d+) (.+?) → \+(\d+) (.+)$/.exec(label);
  if (swap) parts = [/^(-)(\d+) (.+)$/.exec(`-${swap[1]} ${swap[2]}`), /^(\+)(\d+) (.+)$/.exec(`+${swap[3]} ${swap[4]}`)];
  else {
    const at = label.search(/: [+-]\d+ /);
    if (at < 0) return null;
    parts = label
      .slice(at + 2)
      .split(' / ')
      .flatMap(items);
  }
  const cuts: string[] = [];
  const adds: string[] = [];
  for (const p of parts) {
    if (!p) return null;
    const id = NAME_TO_ID.get(p[3]!);
    if (!id) return null;
    for (let i = 0; i < Number(p[2]); i++) (p[1] === '-' ? cuts : adds).push(id);
  }
  return cuts.length || adds.length ? { cuts: cuts.sort(), adds: adds.sort() } : null;
}

// ---------------------------------------------------------------- a recorded run that is also in the ledger

/**
 * A recorded forge report joined to the run of the change ledger that holds its games (docs/EVIDENCE.md "When a recorded
 * run is also in the ledger"): the same forge process, so its nominees and its run are shown once.
 */
export interface ReportJoin {
  /** the report's file (reports/forge/<deck>.json) */
  report: string;
  /** the ledger file that holds the run's games on the report's starting list, and the run label its batches carry */
  file: string;
  run: string;
  /** 'label': the report names the run (forge --ledger from 2026-11-16 on); 'content': matched by content */
  how: 'label' | 'content';
}

/** A ledger directory as written in a report or given to the builder, in one spelling ("./data/ledger/" = "data/ledger"). */
const normDir = (d: string) => d.replace(/\\/g, '/').replace(/^(\.\/)+/, '').replace(/\/+$/, '');

/** The change keys of every change a report screened (its trials), on the report's starting list. */
function trialKeys(report: ForgeReport, base: string): Set<string> {
  const out = new Set<string>();
  for (const g of report.gens)
    for (const s of g.swaps) {
      const parsed = parseChangeLabel(s.swap);
      if (parsed) out.add(changeKeyOf(base, parsed));
    }
  return out;
}

/**
 * Which ledger run holds a recorded report's games. A report takes part only when it has a `ledger` record whose
 * directory is the builder's ledger directory; its candidates are the runs in the ledger file of its starting list
 * (`manifest.decks[0].id`).
 * - By label: the report's `ledger.run` names a run in that file.
 * - By content (a report without the label): every batch of the run in that file has the report's date, simulator
 *   version and ledger field, its screening batches the report's screening bot and its held-out batches the report's
 *   held-out bot (`heldoutBot`, else the same bot), and every change it holds is one of the report's trials by change
 *   key; the report must have exactly one such run.
 * A (file, run) pair claimed by more than one report (by label or as a candidate) joins none of them: nothing is merged
 * and nothing hidden.
 */
export function joinReports(forge: readonly { file: string; report: ForgeReport }[], ledger: EvidenceInputs['ledger'], ledgerDir: string): ReportJoin[] {
  const pairKey = (file: string, run: string) => `${file}\u0001${run}`;
  const claims = new Map<string, number>();
  const claim = (k: string) => claims.set(k, (claims.get(k) ?? 0) + 1);
  const wanted: { report: string; file: string; runs: string[]; how: ReportJoin['how'] }[] = [];
  for (const { file: rf, report } of forge) {
    const l = report.ledger;
    if (!l || normDir(l.dir) !== normDir(ledgerDir)) continue;
    const base = report.manifest.decks[0]?.id ?? '';
    const lf = ledger.find((f) => f.file === `${base}.jsonl`);
    if (!lf) continue;
    const runs = new Map<string, LedgerBatch[]>();
    for (const b of lf.batches) runs.set(b.run, [...(runs.get(b.run) ?? []), b]);
    let found: string[];
    let how: ReportJoin['how'];
    if (l.run !== undefined) {
      found = runs.has(l.run) ? [l.run] : [];
      how = 'label';
    } else {
      const keys = trialKeys(report, base);
      const screenBot = canonicalBot(l.bot);
      const heldBot = canonicalBot(l.heldoutBot ?? l.bot);
      found = [...runs.entries()]
        .filter(([, bs]) => bs.every((b) => b.date === report.date && b.entry.simVersion === report.manifest.simVersion && b.entry.field === l.field && b.entry.bot === (b.kind === 'screen' ? screenBot : heldBot) && keys.has(b.entry.change)))
        .map(([run]) => run)
        .sort(byStr);
      how = 'content';
    }
    for (const run of found) claim(pairKey(lf.file, run));
    wanted.push({ report: rf, file: lf.file, runs: found, how });
  }
  return wanted.flatMap((w) => (w.runs.length === 1 && claims.get(pairKey(w.file, w.runs[0]!)) === 1 ? [{ report: w.report, file: w.file, run: w.runs[0]!, how: w.how }] : []));
}

/** Apply a change to a list (null when a cut is not in it). */
function applyChange(list: Pick<DeckList, 'legends' | 'main'>, c: { cuts: readonly string[]; adds: readonly string[]; legendCuts?: readonly string[]; legendAdds?: readonly string[] }): Pick<DeckList, 'legends' | 'main'> | null {
  const take = (from: string[], ids: readonly string[] | undefined) => {
    for (const id of ids ?? []) {
      const i = from.indexOf(id);
      if (i < 0) return false;
      from.splice(i, 1);
    }
    return true;
  };
  const main = [...list.main];
  const legends = [...list.legends];
  if (!take(main, c.cuts) || !take(legends, c.legendCuts)) return null;
  return { main: [...main, ...c.adds], legends: [...legends, ...(c.legendAdds ?? [])] };
}

/** How a change from `base` relates to the current list `listId`: starts from it, leads to it, or another list. */
export function relationOf(listId: string, base: string, c: Parameters<typeof applyChange>[1], lists: ReadonlyMap<string, Pick<DeckList, 'legends' | 'main'>>, cand?: string): ChangeSubject['relation'] {
  if (base === listId) return 'from-this-list';
  if (cand !== undefined) return cand === listId ? 'to-this-list' : 'other-list';
  const b = lists.get(base);
  const after = b ? applyChange(b, c) : null;
  return after && listFingerprint(after) === listId ? 'to-this-list' : 'other-list';
}
