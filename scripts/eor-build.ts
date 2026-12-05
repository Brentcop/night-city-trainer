// Build a ready-to-register list with a 7-card sideboard from per-matchup optimizer reports.
//   npx tsx scripts/eor-build.ts <deck> --vs <opponent,opponent…> [--between DIR] [--date YYYY-MM-DD] [--force]
// --between DIR: the between-games plan, from `optimize.ts <a copy of the deck with its sideboard pool> --vs <opp>
// --sideboard` reports in DIR (their JSON twins): per opponent, the swaps of a main card for a card of the final
// sideboard whose held-out games gained at least MIN_GAIN points without a rejection. A sideboard swap's games are
// those of the main deck it makes (a sideboard plays no part in a game), so a run on a larger pool measures the
// build's swaps exactly; the pool's other cards are left out of the plan.
// Refuses to replace an existing <deck>-eor.txt unless --force.
// Reads reports/optimize-<deck>-vs-<opp>-latest.json, the optimizer's JSON twin (since 2026-12-04; the Markdown of a
// report made before the twin, whose table had four columns, as a fallback). A one-card swap counts for the sideboard
// when its held-out games did not reject it and gained at least MIN_GAIN points (adopted, or "could not tell" with that
// mean); a Legend swap never does (Legends cannot be sideboarded). The sideboard: those swaps' added cards by their
// summed gain across the matchups, then the deck's own sideboard (a player list's, as registered), then the format's
// highest-value legal removal and protection, up to 3 copies of a card in main and side together and 7 cards in all.
// Writes data/decks/custom/<deck>-eor.txt with a provenance header (no person's name: the parent deck keeps its credit)
// and what each matchup's runs found as its Idea, in words (the deck page shows a figure only with its source: the
// figures stay in the runs' reports and the tournament plan). The main deck is the parent's, so the build is the same list
// (listFingerprint) and shares its ratings; it needs a game-plan note (src/content/deckObjectives/) like any deck.
import fs from 'node:fs';
import { CARD_BY_ID, CARDS, cardLabel, findCard } from '../src/engine/cards';
import { counts, exportChoom, ramLimits, validateDeck } from '../src/engine/deck';
import { ROLES, cardValue } from '../src/ai/knowledge';
import { bool, cli, resolveDeck, str } from './lib-node';
import { localDay } from '../src/lib/homeTimeline';

/** The least held-out gain, in points, for a swap's card to earn a sideboard slot. */
const MIN_GAIN = 2;

const { values: V, positionals } = cli(import.meta.url, { vs: str(''), date: str(''), between: str(''), force: bool() }, { minPositionals: 1, maxPositionals: 1 });
const base = resolveDeck(positionals[0]);
const opps = V.vs ? V.vs.split(',') : [];
if (!opps.length) {
  console.error('error: --vs <opponent,opponent…> is required');
  process.exit(2);
}
if (V.date && !/^\d{4}-\d{2}-\d{2}$/.test(V.date)) {
  console.error('error: --date takes YYYY-MM-DD');
  process.exit(2);
}
const slug = base.file.replace(/\.txt$/, '');
const OUT = `data/decks/custom/${slug}-eor.txt`;
if (fs.existsSync(OUT) && !V.force) {
  console.error(`error: ${OUT} already exists. Pass --force to rebuild it.`);
  process.exit(1);
}

interface Swap {
  cut: string;
  add: string;
  gain: number;
  outcome: string;
}
/** One matchup's one-card swaps from its optimizer report, with what its held-out games said. */
function swapsVs(oppSlug: string): { swaps: Swap[]; found: boolean; bot?: string; version?: number } {
  const json = `reports/optimize-${slug}-vs-${oppSlug}-latest.json`;
  if (fs.existsSync(json)) {
    const j = JSON.parse(fs.readFileSync(json, 'utf8')) as { bot?: string; manifest?: { simVersion?: number }; rows: { change: string; s2: number | null; delta: number; outcome?: string }[] };
    const swaps: Swap[] = [];
    for (const r of j.rows) {
      const m = r.change.match(/^-1 (.+?) \/ \+1 (.+)$/);
      if (!m || r.s2 === null) continue; // a Legend swap, or never confirmed on held-out games
      const cut = findCard(m[1]!);
      const add = findCard(m[2]!);
      if (cut && add) swaps.push({ cut: cut.id, add: add.id, gain: r.delta, outcome: r.outcome ?? 'adopt' });
    }
    return { swaps, found: true, bot: j.bot, version: j.manifest?.simVersion };
  }
  const md = `reports/optimize-${slug}-vs-${oppSlug}-latest.md`;
  if (!fs.existsSync(md)) return { swaps: [], found: false };
  const swaps: Swap[] = [];
  for (const line of fs.readFileSync(md, 'utf8').split('\n')) {
    const m = line.match(/^\| -1 (.+?) \/ \+1 (.+?) \| [\d.]+% \| [\d.]+% \| ([+-][\d.]+) \|$/);
    const cut = m && findCard(m[1]!);
    const add = m && findCard(m[2]!);
    if (m && cut && add) swaps.push({ cut: cut.id, add: add.id, gain: parseFloat(m[3]!), outcome: 'adopt' });
  }
  return { swaps, found: true };
}

const score = new Map<string, number>();
const notes: string[] = [];
const measured: string[] = [];
const mainBots = new Set<string>();
for (const o of opps) {
  const opp = resolveDeck(o);
  const r = swapsVs(opp.file.replace(/\.txt$/, ''));
  if (!r.found) {
    console.error(`warning: no optimizer report against ${opp.deck.name}; run: npx tsx scripts/optimize.ts ${base.file} --vs ${opp.file}`);
    continue;
  }
  measured.push(opp.deck.name);
  if (r.bot) mainBots.add(r.bot === 'lookahead' ? 'Medium' : r.bot === 'hard' ? 'Hard' : r.bot);
  const kept = r.swaps.filter((s) => s.outcome !== 'reject' && s.gain >= MIN_GAIN);
  for (const s of kept) score.set(s.add, (score.get(s.add) ?? 0) + s.gain);
  notes.push(
    kept.length
      ? `vs ${opp.deck.name}: ${kept.map((s) => `-1 ${cardLabel(CARD_BY_ID[s.cut]!)} / +1 ${cardLabel(CARD_BY_ID[s.add]!)} (${s.outcome === 'adopt' ? 'adopted' : 'could not tell'})`).join('; ')}`
      : `vs ${opp.deck.name}: no one-card swap gained ${MIN_GAIN} points or more on held-out games`,
  );
}
if (!measured.length) {
  console.error('error: no optimizer report for any of the opponents');
  process.exit(1);
}

// the between-games runs (--between DIR): each opponent's sideboard swaps with their held-out figures
interface SideRow {
  cut: string;
  add: string;
  gain: number;
  outcome: string;
}
const betweenRows: { opp: string; rows: SideRow[] }[] = [];
const betweenRuns: { bot?: string; date?: string }[] = [];
if (V.between) {
  for (const o of opps) {
    const opp = resolveDeck(o);
    const f = fs.existsSync(V.between) ? fs.readdirSync(V.between).find((x) => x.endsWith(`-vs-${opp.file.replace(/\.txt$/, '')}-latest.json`)) : undefined;
    if (!f) {
      console.error(`warning: no sideboard run against ${opp.deck.name} in ${V.between}`);
      continue;
    }
    const j = JSON.parse(fs.readFileSync(`${V.between}/${f}`, 'utf8')) as { bot?: string; date?: string; manifest?: { field?: { mode?: string } }; rows: { change: string; s2: number | null; delta: number; outcome?: string }[] };
    if (!j.manifest?.field?.mode?.endsWith(':sideboard')) {
      console.error(`warning: ${f} is not a sideboard run (optimize.ts --sideboard); left out`);
      continue;
    }
    const rows: SideRow[] = [];
    for (const r of j.rows) {
      const m = r.change.match(/^-1 (.+?) \/ \+1 (.+)$/);
      const cut = m && findCard(m[1]!);
      const add = m && findCard(m[2]!);
      if (m && cut && add && r.s2 !== null) rows.push({ cut: cut.id, add: add.id, gain: r.delta, outcome: r.outcome ?? 'adopt' });
    }
    betweenRows.push({ opp: opp.deck.name, rows });
    betweenRuns.push({ bot: j.bot, date: j.date });
  }
}
/** A sideboard card's held-out evidence in the between-games runs: the summed gain of every swap that brings it in. */
const sideEvidence = (id: string) => betweenRows.reduce((s, b) => s + b.rows.filter((r) => r.add === id).reduce((a, r) => a + r.gain, 0), 0);

const deck = structuredClone(base.deck);
const lim = ramLimits(deck);
const inMain = counts(deck.main);
const side: string[] = [];
const room = (id: string) => 3 - (inMain.get(id) ?? 0) - side.filter((x) => x === id).length;
const take = (id: string, most: number) => {
  for (let k = 0; k < most && side.length < 7 && room(id) > 0; k++) side.push(id);
};
const fromRuns = [...score.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
for (const [id] of fromRuns) take(id, 3);
const byRuns = side.length;
// then the deck's own sideboard (a player list's, as the player registered it); when it does not all fit, its cards
// with the best between-games evidence first (the list's own order otherwise)
const own = [...counts(base.deck.sideboard)];
const ownOrder = new Map(own.map(([id], i) => [id, i]));
for (const [id, n] of [...own].sort((a, b) => sideEvidence(b[0]) - sideEvidence(a[0]) || ownOrder.get(a[0])! - ownOrder.get(b[0])!)) take(id, n);
const byOwn = side.length - byRuns;
// then strong legal interaction not already maxed
const fillers = CARDS.filter((c) => c.type !== 'Legend' && c.ram <= lim[c.color] && (ROLES[c.id] ?? []).some((r) => r === 'removal' || r === 'protection')).sort((a, b) => cardValue(b.id) - cardValue(a.id) || a.id.localeCompare(b.id));
for (const c of fillers) take(c.id, 2);
const byFill = side.length - byRuns - byOwn;
deck.sideboard = side;
deck.name = `${base.deck.name} — EOR build`;
const problems = validateDeck(deck);
if (problems.length) {
  console.error(`error: the build is not legal: ${problems.join('; ')}`);
  process.exit(1);
}

// the between-games plan: per opponent, the swaps that bring in a card of this sideboard and held up
const inSide = new Set(side);
const mainIds = new Set(deck.main);
const between = betweenRows.map(({ opp, rows }) => {
  const kept = rows
    .filter((r) => r.outcome !== 'reject' && r.gain >= MIN_GAIN && mainIds.has(r.cut) && inSide.has(r.add)) // a card of the pool this build left out is not in the plan
    .sort((a, b) => b.gain - a.gain)
    .map((r) => `-1 ${cardLabel(CARD_BY_ID[r.cut]!)} / +1 ${cardLabel(CARD_BY_ID[r.add]!)} (${r.outcome === 'inconclusive' ? 'could not tell' : 'adopted'})`);
  return `vs ${opp}: ${kept.length ? kept.join('; ') : `no sideboard swap gained ${MIN_GAIN} points or more`}`;
});
/** "Hard bot, 2026-12-04": how the between-games runs were measured */
const betweenWords = [
  [...new Set(betweenRuns.map((r) => (r.bot === 'lookahead' ? 'Medium' : r.bot === 'hard' ? 'Hard' : (r.bot ?? 'an unrecorded'))))].join(' and ') + ' bot',
  [...new Set(betweenRuns.map((r) => r.date ?? 'date not recorded'))].sort().join(' to '),
].join(', ');
const sideWords = [
  byRuns ? `${byRuns} from the matchup runs` : '',
  byOwn ? `${byOwn} from the parent list's own sideboard` : '',
  byFill ? `${byFill} of the format's best legal removal and protection` : '',
]
  .filter(Boolean)
  .join(', ');
const header = [
  `// ${deck.name}`,
  '// Origin: Night City Trainer tournament build (list + data-chosen sideboard)',
  '// Author: Night City Trainer',
  `// Parents: ${base.deck.name} (the main deck unchanged; its credit is on that deck)`,
  `// Added: ${V.date || localDay(Date.now())}`,
  `// Idea: Ready-to-register list for EOR Chicago: ${base.deck.name}'s main deck with a 7-card sideboard (${sideWords}). Per-matchup optimizer runs (one-card swaps of the main deck, held-out games${mainBots.size ? `, ${[...mainBots].join(' and ')} bot` : ''}): ${notes.join('; ')}.${between.length ? ` Between games (swaps of a main card for a sideboard card, held-out games, ${betweenWords}): ${between.join('; ')}.` : ''} The figures are in the runs' reports (reports/optimize-${slug}-vs-*${V.between ? `, ${V.between}/` : ''}) and the tournament plan.`,
];
const body = exportChoom(deck).split('\n').slice(1).join('\n'); // the name line is the header's first
fs.writeFileSync(OUT, `${header.join('\n')}\n${body}\n`);
console.log(`${OUT}: ${deck.name}`);
console.log(`sideboard: ${[...counts(side)].map(([id, n]) => `${n} ${cardLabel(CARD_BY_ID[id]!)}`).join(', ')} (${sideWords})`);
for (const n of [...notes, ...between]) console.log(`  ${n}`);
