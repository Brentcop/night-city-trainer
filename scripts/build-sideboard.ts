// Write public/data/sideboard.json, the data of the Sideboard guide (#/sideboard; src/lib/sideboardAdvice.ts), from the
// tracked reports: the per-matchup optimizer runs (reports/optimize-*-latest.json, `optimize.ts <deck> --vs <opp>`) and
// the sideboard runs (reports/sideboard/optimize-*-latest.json, `--sideboard`), their nominees' held-out figures only
// (screening only nominates), and, for every card, the drawn-or-not association of src/data/analysis.json.
// A run is kept only on the current simulator, when the deck it names still has the list it measured and so does its
// opponent (each by its deckFingerprint in the run's manifest); the others are listed in the file's `leftOut` with why.
// Reads nothing that a scheduled job writes (the rating series, the deck import), so those jobs never make it stale.
// Deterministic: an unchanged file is not rewritten; `npm run check:data` fails when the stored file is not this rebuild.
//   npx tsx scripts/build-sideboard.ts
// Exits 2 on a bad flag.
import fs from 'node:fs';
import path from 'node:path';
import { cli, runMain, writeIfChanged } from './lib-node';
import { findCard } from '../src/engine/cards';
import { deckFingerprint, listFingerprint, parseDeck } from '../src/engine/deck';
import type { DeckList } from '../src/engine/types';
import { CURRENT_SIM_VERSION } from '../src/lib/playedRecord';
import { canonicalBot, cardAssociations, runKindOf, SIDEBOARD_FILE, SIDEBOARD_KIND, SIDEBOARD_SCHEMA, swapsOf, type AssocCard, type OptimizeReport, type SbRun, type SideboardData } from '../src/lib/sideboardAdvice';

const REPORT_DIRS = ['reports', 'reports/sideboard'];
const ANALYSIS = 'src/data/analysis.json';
const DECK_DIRS = ['data/decks', 'data/decks/custom'];

function readDeck(root: string, file: string, first?: string): DeckList | null {
  for (const dir of [...(first ? [first] : []), ...DECK_DIRS]) {
    const p = path.join(root, dir, file);
    if (fs.existsSync(p)) return parseDeck(fs.readFileSync(p, 'utf8'), file.replace(/\.txt$/, '')).deck;
  }
  return null;
}

const findId = (name: string): string | null => {
  const c = findCard(name);
  return c && c.type !== 'Legend' ? c.id : null;
};

/** The data file as it should be in a checkout. */
export function buildSideboard(root = '.'): SideboardData {
  const sources: string[] = [];
  const leftOut: SideboardData['leftOut'] = [];
  const runs: SbRun[] = [];
  for (const dir of REPORT_DIRS) {
    const at = path.join(root, dir);
    if (!fs.existsSync(at)) continue;
    for (const f of fs.readdirSync(at).filter((x) => /^optimize-.+-vs-.+-latest\.json$/.test(x)).sort()) {
      const file = `${dir}/${f}`;
      const r = JSON.parse(fs.readFileSync(path.join(at, f), 'utf8')) as OptimizeReport;
      const kind = runKindOf(r);
      if (!kind) continue; // not a run against one deck
      sources.push(file);
      const why = (w: string) => void leftOut.push({ file, why: w });
      const sim = r.manifest?.simVersion;
      if (sim !== CURRENT_SIM_VERSION) {
        why(`measured on simulator v${sim ?? '?'}, not v${CURRENT_SIM_VERSION}`);
        continue;
      }
      if (!r.file || !r.vsFile) {
        why('the report names no deck file or no opponent file');
        continue;
      }
      const deck = readDeck(root, r.file, kind === 'between' ? dir : undefined);
      const opp = readDeck(root, r.vsFile);
      if (!deck || !opp) {
        why(`${!deck ? r.file : r.vsFile} is not in the library`);
        continue;
      }
      if (r.manifest?.decks?.[0]?.id !== deckFingerprint(deck)) {
        why(`${r.file} no longer has the list the run measured`);
        continue;
      }
      if (r.manifest?.field?.deckIds?.[0] !== deckFingerprint(opp)) {
        why(`${r.vsFile} no longer has the list the run met`);
        continue;
      }
      runs.push({
        file,
        kind,
        list: listFingerprint(deck),
        deck: r.deck ?? deck.name,
        opp: r.vs ?? opp.name,
        oppFile: r.vsFile,
        oppList: listFingerprint(opp),
        bot: canonicalBot(r.bot),
        simVersion: sim,
        date: r.date ?? String(r.manifest?.createdAt ?? '').slice(0, 10),
        minGain: r.manifest?.adoption?.minGainPp ?? 1,
        pool: kind === 'between' ? [...new Set(deck.sideboard)] : [],
        swaps: swapsOf(r, findId),
      });
    }
  }
  const analysis = fs.existsSync(path.join(root, ANALYSIS))
    ? (JSON.parse(fs.readFileSync(path.join(root, ANALYSIS), 'utf8')) as { manifest?: { simVersion?: number; createdAt?: string; bot?: { level?: string } }; decks: { games: number; cards: AssocCard[] }[] })
    : null;
  if (analysis) sources.push(ANALYSIS);
  return {
    kind: SIDEBOARD_KIND,
    schema: SIDEBOARD_SCHEMA,
    simVersion: CURRENT_SIM_VERSION,
    sources,
    leftOut,
    runs,
    cards: {
      file: ANALYSIS,
      bot: analysis?.manifest?.bot?.level ? canonicalBot(analysis.manifest.bot.level) : null,
      simVersion: analysis?.manifest?.simVersion ?? null,
      asOf: analysis?.manifest?.createdAt ? String(analysis.manifest.createdAt).slice(0, 10) : null,
      byCard: analysis ? cardAssociations(analysis.decks.map((d) => ({ games: d.games, cards: d.cards ?? [] }))) : {},
    },
  };
}

/** The file's text: one run, one swap, one card per line, so a diff reads. */
export function sideboardText(d: SideboardData): string {
  const lines = [
    '{',
    `"kind": ${JSON.stringify(d.kind)}, "schema": ${d.schema}, "simVersion": ${d.simVersion},`,
    `"sources": ${JSON.stringify(d.sources)},`,
    `"leftOut": ${JSON.stringify(d.leftOut)},`,
    '"runs": [',
    d.runs
      .map((r) => {
        const { swaps, ...head } = r;
        return `${JSON.stringify(head).slice(0, -1)}, "swaps": [\n${swaps.map((s) => `  ${JSON.stringify(s)}`).join(',\n')}\n]}`;
      })
      .join(',\n'),
    '],',
    `"cards": {"file": ${JSON.stringify(d.cards.file)}, "bot": ${JSON.stringify(d.cards.bot)}, "simVersion": ${JSON.stringify(d.cards.simVersion)}, "asOf": ${JSON.stringify(d.cards.asOf)}, "byCard": {`,
    Object.entries(d.cards.byCard)
      .map(([id, a]) => `${JSON.stringify(id)}: ${JSON.stringify(a)}`)
      .join(',\n'),
    '}}',
    '}',
  ];
  return `${lines.join('\n')}\n`;
}

const REBUILD = 'rebuild it with npx tsx scripts/build-sideboard.ts';

/** Whether the stored file is the rebuild (check:data). */
export function sideboardCheck(root = '.'): { failures: string[]; passed: string[] } {
  const d = buildSideboard(root);
  const p = path.join(root, SIDEBOARD_FILE);
  if (!fs.existsSync(p)) return { failures: [`${SIDEBOARD_FILE} is missing; ${REBUILD}`], passed: [] };
  if (fs.readFileSync(p, 'utf8') !== sideboardText(d)) return { failures: [`${SIDEBOARD_FILE} is not the rebuild from the optimizer reports and ${ANALYSIS}; ${REBUILD}`], passed: [] };
  return { failures: [], passed: [`${SIDEBOARD_FILE} is the rebuild (${d.runs.length} matchup run(s), ${d.leftOut.length} left out, ${Object.keys(d.cards.byCard).length} cards)`] };
}

if (process.argv[1]?.endsWith('build-sideboard.ts')) {
  cli(import.meta.url, {});
  runMain(async () => {
    const d = buildSideboard();
    const changed = writeIfChanged(SIDEBOARD_FILE, sideboardText(d));
    console.log(`${SIDEBOARD_FILE}: ${d.runs.length} run(s), ${d.runs.reduce((s, r) => s + r.swaps.length, 0)} swaps with held-out games, ${d.leftOut.length} left out, ${Object.keys(d.cards.byCard).length} cards (${changed ? 'written' : 'unchanged'})`);
    for (const l of d.leftOut) console.log(`  left out ${l.file}: ${l.why}`);
  });
}
