// The decision report (`sim analyze --decisions`, src/analysis/decisions.ts) as the Node tools read it. Since 2026-12-07
// it is stored only as the slices the site loads (src/lib/telemetrySlices.ts): the index public/data/decisions.json and
// one part per deck in public/data/decisions/. The index with each part put back is the whole report, as it was in
// reports/decisions-latest.json until then (11.5 MB pretty-printed, the same numbers twice; docs/GENERATED_DATA.md).
import fs from 'node:fs';
import path from 'node:path';
import type { DecisionReport, DeckDecisionReport } from '../src/analysis/decisions';
import { assembleDecisionReport, DECISION_PARTS_DIR, DECISIONS_INDEX_FILE, type DecisionIndex } from '../src/lib/telemetrySlices';

/** The file a reader names as the report's source: the index, with its parts beside it. */
export const DECISION_REPORT_FILE = DECISIONS_INDEX_FILE;

/** The report's files in a checkout: the index, then its parts sorted (none when there is no index). */
export function decisionReportFiles(root = '.'): string[] {
  if (!fs.existsSync(path.join(root, DECISIONS_INDEX_FILE))) return [];
  const dir = path.join(root, DECISION_PARTS_DIR);
  const parts = fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => f.endsWith('.json')).sort().map((f) => `${DECISION_PARTS_DIR}/${f}`) : [];
  return [DECISIONS_INDEX_FILE, ...parts];
}

/** The stored report put together, or null with why (no index, a part missing or not its stub's deck). */
export function readDecisionReportChecked(root = '.'): { report: DecisionReport | null; problems: string[] } {
  const idx = path.join(root, DECISIONS_INDEX_FILE);
  if (!fs.existsSync(idx)) return { report: null, problems: [] };
  const index = JSON.parse(fs.readFileSync(idx, 'utf8')) as DecisionIndex;
  const body = (listId: string): DeckDecisionReport | null => {
    const f = path.join(root, DECISION_PARTS_DIR, `${listId}.json`);
    return fs.existsSync(f) ? (JSON.parse(fs.readFileSync(f, 'utf8')) as DeckDecisionReport) : null;
  };
  return assembleDecisionReport(index, body);
}

/** The stored report, or null when there is none; throws when its files are not one report's slices. */
export function readDecisionReport(root = '.'): DecisionReport | null {
  const { report, problems } = readDecisionReportChecked(root);
  if (problems.length) throw new Error(`the decision report's slices do not fit together (${problems.slice(0, 3).join('; ')}); rebuild them with \`npm run sim -- analyze --decisions\``);
  return report;
}
