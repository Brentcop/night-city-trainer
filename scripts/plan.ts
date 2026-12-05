// Generate the tournament plan + home recommendation from the latest data
// (src/data/ratings.json, src/data/review.json, src/data/analysis.json, src/data/meta.json, and in reports/ the finals
// test-<deck>-latest.json, the head-to-heads vs-<a>-<b>-latest.json and optimize-*-latest.md). Finals and head-to-heads
// count only when they were played on the current simulator (their manifest's simVersion).
//   npx tsx scripts/plan.ts
import fs from 'node:fs';
import review from '../src/data/review.json';
import analysis from '../src/data/analysis.json';
import meta from '../src/data/meta.json';
import { classify, PLAN_TEXT, type ProfileKey } from '../src/ai/archetype';
import type { DeckReport } from '../src/analysis/analyze';
import { hFromEdge } from '../src/lib/anchoredRating';
import { seatAverage } from '../src/lib/ratingModel';
import { SIM_VERSION } from '../src/lib/tournament';
import { counts, listFingerprint, parseDeck } from '../src/engine/deck';
import { CARD_BY_ID, cardLabel, findCard } from '../src/engine/cards';
import { botWord, finalsGamesWords } from '../src/lib/playedRecord';
import { localDay, type RecommendationFacts } from '../src/lib/homeTimeline';
import { cli, loadLibrary } from './lib-node';
import { daysUntil, EVENT } from '../src/content/event';

cli(import.meta.url, {});

const R = review as { date: string; games: number; bot: string; decks: { name: string; file: string; winRate: number; games: number }[]; matrix: Record<string, Record<string, number>>; firstPlayerWinRate: number };
const A = analysis as unknown as { decks: DeckReport[] };
const M = meta as { title: string; tier: string; power: number }[];
const lib = loadLibrary();
const arch = (name: string) => {
  const d = lib.find((x) => x.deck.name === name);
  return d ? classify(d.deck.main).arch : 'midrange';
};
const pct = (x: number) => `${Math.round(x * 100)}%`;
// In-app deck profile links (the app's Markdown renderer supports [text](#/deck?d=file)); keep links outside **bold**.
const fileOfName = (name: string) => lib.find((x) => x.deck.name === name)?.file;
const link = (name: string) => {
  const f = fileOfName(name);
  return f ? `[${name}](#/deck?d=${encodeURIComponent(f)})` : name;
};
const metaNames = M.map((m) => m.title);

// Score each deck against the expected tournament field: choom.gg meta decks weighted by tier power.
const weights: Record<string, number> = Object.fromEntries(M.map((m) => [m.title, m.power / 100]));
function fieldScore(name: string) {
  let s = 0;
  let w = 0;
  for (const opp of metaNames) {
    if (opp === name) continue;
    const v = R.matrix[name]?.[opp];
    if (v === undefined) continue;
    s += v * weights[opp];
    w += weights[opp];
  }
  return w ? s / w : 0;
}
const ranked = R.decks.map((d) => ({ ...d, field: fieldScore(d.name), worst: Math.min(...metaNames.filter((o) => o !== d.name && R.matrix[d.name]?.[o] !== undefined).map((o) => R.matrix[d.name][o])) }));
ranked.sort((a, b) => b.field - a.field);
// Finals: large-sample `sim test` results (reports/test-<file>-latest.json) override the round-robin estimate. Only a
// report played on the current simulator counts (until 2026-12-04 the test was "written after the round robin").
interface Finals {
  overall: number;
  games: number;
  /** the bot that played them, as the report names it */
  bot?: string;
  /** the day they were played (YYYY-MM-DD) */
  date: string;
}
function finalsOf(file: string): Finals | undefined {
  const f = `reports/test-${file.replace(/\.txt$/, '')}-latest.json`;
  if (!fs.existsSync(f)) return undefined;
  const t = JSON.parse(fs.readFileSync(f, 'utf8'));
  if (t.manifest?.simVersion !== SIM_VERSION) return undefined; // another simulator's finals
  const date = typeof t.date === 'string' ? t.date : fs.statSync(f).mtime.toISOString();
  return { overall: t.overall, games: t.rows.reduce((a: number, r: { games: number }) => a + r.games, 0), ...(typeof t.bot === 'string' && t.bot ? { bot: t.bot as string } : {}), date: date.slice(0, 10) };
}
const finals: Record<string, Finals> = {};
for (const d of lib) {
  const x = finalsOf(d.file);
  if (x) finals[d.deck.name] = x;
}
/** "420 Hard-bot games, played 2026-12-04" */
const finalsWords = (f: Finals) => `${finalsGamesWords(f.games, f.bot)} vs the meta archetypes, played ${f.date}`;
const hasFinals = ranked.filter((d) => finals[d.name]).length >= 3;
if (hasFinals) ranked.sort((a, b) => (finals[b.name]?.overall ?? -1) - (finals[a.name]?.overall ?? -1) || b.field - a.field);
// Among decks statistically tied with the best finals result (within 2 points), prefer robustness:
// the highest worst-meta-matchup, then the best overall result against the whole (strong) field.
const bestFinal = hasFinals ? finals[ranked[0].name]?.overall ?? 0 : 0;
const tied = hasFinals ? ranked.filter((d) => finals[d.name] && bestFinal - finals[d.name].overall <= 0.02) : [ranked[0]];
let pick = [...tied].sort((a, b) => b.worst + b.winRate - (a.worst + a.winRate))[0];
let pickReason =
  hasFinals && tied.length > 1
    ? `Chosen among ${tied.length} decks tied within 2 points in the finals (${tied.map((d) => d.name).join(', ')}) for robustness: worst meta matchup ${pct(pick.worst)}, ${pct(pick.winRate)} against the whole field.`
    : '';
// Power ratings (Bradley–Terry over every tournament game) are the most complete measure: when present they decide the pick.
interface RatingRow {
  name: string;
  file: string;
  rating: number;
  wrField: number;
  wrFieldLo: number;
  wrFieldHi: number;
  wrMeta: number | null;
  games: number;
  titles: number;
  top8: number;
  events: number;
}
const RT: { updated?: string; events: number; games: number; runs?: number; firstPlayerEdge?: number; manifest?: { simVersion?: number; bot?: { level?: string } }; decks: RatingRow[] } | null = fs.existsSync('src/data/ratings.json') ? JSON.parse(fs.readFileSync('src/data/ratings.json', 'utf8')) : null;
const useRatings = !!RT && RT.decks.length > 10;
const ratingOf = new Map((RT?.decks ?? []).map((d) => [d.name, d]));
const planH = hFromEdge(RT?.firstPlayerEdge ?? 0);
/** Expected win rate of a vs b from the ratings, both seats averaged (falls back to the round-robin matrix). */
const expWr = (a: string, b: string) => {
  const ra = ratingOf.get(a);
  const rb = ratingOf.get(b);
  return useRatings && ra && rb ? seatAverage(ra.rating - rb.rating, planH) : R.matrix[a]?.[b];
};
/** The ratings' events and rating runs, in words. */
function ratingsSource() {
  const runs = RT?.runs ?? 0;
  return `${RT!.events} tournament events${runs ? ` and ${runs} rating run${runs === 1 ? '' : 's'}` : ''}`;
}
/** The round robin's measurement, when it is older than the ratings' (another simulator or bot): said wherever it is shown. */
const reviewVersion = (review as { manifest?: { simVersion?: number } }).manifest?.simVersion;
const reviewOlder = useRatings && (reviewVersion !== RT!.manifest?.simVersion || R.bot !== RT!.manifest?.bot?.level);
const reviewWords = `${R.decks.length} decks × ${R.games} games per pairing (${R.bot} bot${reviewVersion !== undefined ? `, simulator v${reviewVersion}` : ''}, ${R.date.slice(0, 10)})`;
const pct1 = (x: number) => `${(100 * x).toFixed(1)}%`;
/** The meta decks the ratings know. */
const ratedMeta = metaNames.filter((o) => ratingOf.has(o));
/**
 * A deck's expected record against every one of the meta decks, the same opponents for every deck: a meta deck's mirror
 * counts as an even match. The ratings' own row (`wrMeta`) leaves a meta deck itself out, so a meta deck met one opponent
 * fewer, and the strongest meta deck the weakest set of them. Until 2026-12-04 the tie below compared those rows as they
 * were, which gave RRG Dexter Midrange (a meta deck) the pick over a deck rated above it: 70.9% against 68.8%, where on
 * the same opponents it was 67.9%.
 */
const metaRecord = (name: string) => ratedMeta.reduce((s, o) => s + (o === name ? 0.5 : (expWr(name, o) ?? 0.5)), 0) / Math.max(1, ratedMeta.length);
if (useRatings) {
  const top = RT!.decks.filter((d) => lib.find((x) => x.deck.name === d.name));
  const best = top[0];
  // statistically tied with the leader (point estimate within 1.5 pts) → prefer the better record against the meta decks
  const close = top.filter((d) => best.wrField - d.wrField <= 0.015);
  const r = [...close].sort((a, b) => metaRecord(b.name) - metaRecord(a.name))[0];
  const L = lib.find((x) => x.deck.name === r.name)!;
  const worst = Math.min(...metaNames.filter((o) => o !== r.name).map((o) => expWr(r.name, o) ?? 1));
  pick = { name: r.name, file: L.file, winRate: r.wrField, games: r.games, field: metaRecord(r.name), worst } as any;
  const others = close.filter((d) => d !== r);
  pickReason = [
    r === best
      ? `Highest power rating from ${ratingsSource()} (${RT!.games.toLocaleString()} games): ${pct1(r.wrField)} expected against the whole field, 90% range ${pct(r.wrFieldLo)}–${pct(r.wrFieldHi)}, on ${r.games.toLocaleString()} games of its own.`
      : `Power rating ${pct1(r.wrField)} expected against the whole field (90% range ${pct(r.wrFieldLo)}–${pct(r.wrFieldHi)}, on ${r.games.toLocaleString()} games of its own), within 1.5 points of the highest, ${best.name} (${pct1(best.wrField)}), from ${ratingsSource()} (${RT!.games.toLocaleString()} games).`,
    `${r.titles} event title${r.titles === 1 ? '' : 's'}, top 8 in ${r.top8} of ${r.events}.`,
    others.length
      ? `Statistically tied with ${others.map((d) => `${d.name} (${pct1(d.wrField)})`).join(', ')}, so the tie goes to the better expected record against choom.gg's ${ratedMeta.length} meta decks, every deck against all of them: ${[r, ...others].map((d) => `${pct1(metaRecord(d.name))} for ${d.name}`).join(', ')}.`
      : '',
  ]
    .filter(Boolean)
    .join(' ');
}
let backup = ranked.find((d) => d.name !== pick.name && arch(d.name) !== arch(pick.name)) ?? ranked[1];
if (useRatings) {
  const b = RT!.decks.find((d) => d.name !== pick.name && arch(d.name) !== arch(pick.name) && lib.find((x) => x.deck.name === d.name));
  if (b) backup = { name: b.name, file: lib.find((x) => x.deck.name === b.name)!.file, winRate: b.wrField, games: b.games, field: metaRecord(b.name), worst: 0 } as any;
}
const rep = A.decks.find((d) => d.deck === pick.name);
interface OptRow {
  change: string;
  /** the held-out paired gain, points */
  gain: number;
  /** "adopted" or "could not tell" */
  word: string;
}
/**
 * An optimizer report's changes that held up on held-out games with at least `min` points of gain: adopted, or not
 * rejected (reports/optimize-<name>-latest.json, the JSON twin; a report made before it, its Markdown's old four-column
 * table, until 2026-12-04 the only one read, which no longer matched any report the optimizer writes). With the bot.
 */
function optimizerRows(name: string, min: number): { rows: OptRow[]; bot?: string } | null {
  const json = `reports/optimize-${name}-latest.json`;
  if (fs.existsSync(json)) {
    const j = JSON.parse(fs.readFileSync(json, 'utf8')) as { bot?: string; rows: { change: string; s2: number | null; delta: number; outcome?: string }[] };
    const rows = j.rows.filter((r) => r.s2 !== null && r.outcome !== 'reject' && r.delta >= min).map((r) => ({ change: r.change, gain: r.delta, word: r.outcome === 'inconclusive' ? 'could not tell' : 'adopted' }));
    return { rows, ...(j.bot ? { bot: j.bot } : {}) };
  }
  const md = `reports/optimize-${name}-latest.md`;
  if (!fs.existsSync(md)) return null;
  const rows = fs
    .readFileSync(md, 'utf8')
    .split('\n')
    .filter((l) => /^\| [^|]+ \| [\d.]+% \| [\d.]+% \| [+-][\d.]+ \|$/.test(l))
    .map((l) => l.split('|').map((x) => x.trim()))
    .filter((c) => parseFloat(c[4]!) >= min)
    .map((c) => ({ change: c[1]!, gain: parseFloat(c[4]!), word: 'adopted' }));
  return { rows };
}
const gainWords = (r: OptRow) => `${r.gain >= 0 ? '+' : ''}${r.gain.toFixed(1)} points held out, ${r.word}`;
const optFound = optimizerRows(pick.file.replace(/\.txt$/, ''), 3);
const optRows = optFound?.rows ?? [];

const matchupLines = metaNames
  .filter((o) => o !== pick.name && expWr(pick.name, o) !== undefined)
  .map((o) => {
    const v = expWr(pick.name, o)!;
    const plan = PLAN_TEXT[`${arch(pick.name)}>${arch(o)}` as ProfileKey];
    const mr = rep?.matchups.find((m) => m.opp === o);
    const seat = mr && Number.isFinite(mr.wrFirst) && Number.isFinite(mr.wrSecond) ? (mr.wrFirst - mr.wrSecond >= 0.06 ? 'go first' : mr.wrSecond - mr.wrFirst >= 0.06 ? 'go second' : 'either') : '—';
    const keys = mr?.topCards.slice(0, 2).map((c) => c.name).join(', ') ?? '';
    return `| ${link(o)} (${arch(o)}) | **${pct(v)}** | ${seat} | ${keys} | ${plan} |`;
  });

// Head-to-heads: dedicated runs of the pick against one deck (`sim vs`, reports/vs-<a>-<b>-latest.json, the pick on
// either side), on the current simulator only, worst first, and per-matchup optimizer reports.
const pickSlug = pick.file.replace(/\.txt$/, '');
interface PickH2H {
  opp: string;
  games: number;
  w: number;
  play: number;
  draw: number;
  bot?: string;
  date: string;
}
const pickH2H: PickH2H[] = [];
for (const f of fs.readdirSync('reports').filter((x) => /^vs-.+-latest\.json$/.test(x)).sort()) {
  const t = JSON.parse(fs.readFileSync(`reports/${f}`, 'utf8'));
  if (t.manifest?.simVersion !== SIM_VERSION || !t.games || t.a === t.b || (t.a !== pick.name && t.b !== pick.name)) continue;
  const flip = t.b === pick.name;
  const ties = t.ties ?? 0;
  // B's own seat wins when the report has them; older reports only have A's
  const fw = flip ? (t.bFirstWins ?? t.aSecondGames - t.aSecondWins) : t.aFirstWins;
  const fg = flip ? t.aSecondGames : t.aFirstGames;
  const sw = flip ? (t.bSecondWins ?? t.aFirstGames - t.aFirstWins) : t.aSecondWins;
  const sg = flip ? t.aFirstGames : t.aSecondGames;
  pickH2H.push({
    opp: flip ? t.a : t.b,
    games: t.games,
    w: ((flip ? t.bWins : t.aWins) + ties / 2) / t.games,
    play: fw / Math.max(1, fg),
    draw: sw / Math.max(1, sg),
    ...(t.manifest?.bot?.level ? { bot: t.manifest.bot.level as string } : {}),
    date: String(t.manifest?.createdAt ?? fs.statSync(`reports/${f}`).mtime.toISOString()).slice(0, 10),
  });
}
pickH2H.sort((a, b) => a.w - b.w || a.opp.localeCompare(b.opp));
const h2hDays = [...new Set(pickH2H.map((r) => r.date))].sort();
const h2hBots = [...new Set(pickH2H.map((r) => botWord(r.bot) ?? r.bot ?? 'an unrecorded'))];
const problemLines: string[] = [];
if (pickH2H.length)
  problemLines.push(
    `Dedicated runs of ${pick.name} against one deck at a time (${h2hBots.join(' and ')} bot, simulator v${SIM_VERSION}, played ${h2hDays.length > 1 ? `${h2hDays[0]} to ${h2hDays[h2hDays.length - 1]}` : h2hDays[0]}), worst matchup first. With 400 games a run's 95% range is about ±5 points; with 1,000, about ±3.`,
    '',
  );
for (const h of pickH2H) {
  const opp = h.opp;
  const oppSlug = (fileOfName(opp) ?? opp).replace(/\.txt$/, '');
  problemLines.push(
    `### vs ${link(opp)}`,
    `Head-to-head: **${pct1(h.w)}** over ${h.games.toLocaleString()} games (${pct(h.play)} on the play, ${pct(h.draw)} on the draw). Plan: ${PLAN_TEXT[`${arch(pick.name)}>${arch(opp)}` as ProfileKey]}`,
  );
  const found = optimizerRows(`${pickSlug}-vs-${oppSlug}`, 2);
  if (found) {
    const rows = found.rows;
    const bw = botWord(found.bot);
    // Legends can't be sideboarded (tournament rules), so report Legend swaps as deck-choice notes.
    const sb = rows.filter((c) => !c.change.startsWith('Legend'));
    const leg = rows.filter((c) => c.change.startsWith('Legend'));
    problemLines.push(
      sb.length
        ? `**Sideboard candidates for this matchup** (paired test on held-out games against the stock list${bw ? `, ${bw} bot` : ''}): ${sb.map((c) => `${c.change} (${gainWords(c)})`).join('; ')}.`
        : `No single-card swap gained 2 points or more on held-out games in this matchup${bw ? ` (${bw} bot)` : ''}; win it with play, not sideboarding.`,
    );
    if (leg.length)
      problemLines.push(
        `*Deck-choice note:* ${leg.map((c) => `${c.change.replace('Legend: ', '')} (${gainWords(c)})`).join('; ')}. Legends can't be sideboarded, so this only matters if you expect a lot of this deck when you register.`,
      );
  }
  problemLines.push('');
}

// Ready-to-register build: <slug>-eor.txt (scripts/eor-build.ts; the hand-made rrg-eor-build.txt was archived on 2026-11-11)
const eorFile = pick.file.replace(/\.txt$/, '-eor.txt');
const eorDeck = lib.find((x) => x.file === eorFile);

// Between games: the sideboard runs kept in reports/sideboard/ (optimize.ts --sideboard on a copy of the pick with its
// sideboard pool, the copy beside them), matched to the pick by list (its Legends and main deck), on the current
// simulator; per opponent, the swaps that bring in a card of the build's sideboard and gained 2 points or more on
// held-out games without a rejection. A sideboard swap's games are those of the main deck it makes, so a run on a
// larger pool measures the build's swaps exactly.
const SIDE_DIR = 'reports/sideboard';
const betweenLines: string[] = [];
const betweenMeta = { bots: new Set<string>(), days: new Set<string>() };
if (eorDeck && fs.existsSync(SIDE_DIR)) {
  const side = new Set(eorDeck.deck.sideboard);
  const main = new Set(eorDeck.deck.main);
  const pickList = listFingerprint(eorDeck.deck);
  for (const f of fs.readdirSync(SIDE_DIR).filter((x) => x.endsWith('-latest.json')).sort()) {
    const j = JSON.parse(fs.readFileSync(`${SIDE_DIR}/${f}`, 'utf8')) as { file?: string; vs?: string; bot?: string; date?: string; manifest?: { simVersion?: number; field?: { mode?: string } }; rows: { change: string; s2: number | null; delta: number; outcome?: string }[] };
    if (!j.manifest?.field?.mode?.endsWith(':sideboard') || j.manifest.simVersion !== SIM_VERSION || !j.file || !j.vs) continue;
    const own = `${SIDE_DIR}/${j.file}`;
    if (!fs.existsSync(own) || listFingerprint(parseDeck(fs.readFileSync(own, 'utf8'), j.file).deck) !== pickList) continue; // another deck's run
    const kept = j.rows
      .map((r) => ({ r, m: r.change.match(/^-1 (.+?) \/ \+1 (.+)$/) }))
      .filter(({ r, m }) => m && r.s2 !== null && r.outcome !== 'reject' && r.delta >= 2 && main.has(findCard(m[1]!)?.id ?? '') && side.has(findCard(m[2]!)?.id ?? ''))
      .sort((a, b) => b.r.delta - a.r.delta)
      .map(({ r }) => `${r.change} (${gainWords({ change: r.change, gain: r.delta, word: r.outcome === 'inconclusive' ? 'could not tell' : 'adopted' })})`);
    betweenLines.push(`  - vs ${link(j.vs)}: ${kept.length ? kept.join('; ') : 'no swap gained 2 points or more: keep the main deck'}.`);
    if (j.bot) betweenMeta.bots.add(botWord(j.bot) ?? j.bot);
    if (j.date) betweenMeta.days.add(j.date);
  }
}
const betweenDays = [...betweenMeta.days].sort();

const today = new Date();
// The site recomputes this count when the plan is shown (withLiveCountdown, src/content/event.ts), so the number
// written here is only right on the day this runs; keep the "(N days to Chicago)" wording that it replaces.
const days = daysUntil(EVENT.start, today);

const plan = `
> Generated ${localDay(today.getTime())}. ${useRatings ? `The pick, the power ratings and the matchup plan: ${ratingsSource()}, ${RT!.games.toLocaleString()} games (${RT!.manifest?.bot?.level ?? 'unknown'} bot, simulator v${RT!.manifest?.simVersion ?? '?'}). The ranking against the meta decks: ${reviewWords}${reviewOlder ? ', an older measurement' : ''}. Plus telemetry.` : `From ${reviewWords} plus telemetry.`}

## Register: ${link(pick.name)}
- **Full stats:** [${pick.name} deck profile](#/deck?d=${encodeURIComponent(pick.file)}) — lineage, finals per opponent, head-to-heads, forge history and the visual decklist.
- ${finals[pick.name] ? `**Finals: ${pct(finals[pick.name].overall)} over ${finalsWords(finals[pick.name])}.** ` : ''}${useRatings ? `**Power rating: ${pct(pick.winRate)} expected against the whole tournament field**, and ${pct(pick.field)} expected against the choom.gg meta decks (the same model, every one of them, a mirror counted as even); worst meta matchup: ${pct(pick.worst)}.` : `**Meta-weighted score: ${pct(pick.field)}**: the round-robin win rate against choom.gg's meta archetypes, weighted by their tier power. Round-robin win rate against every deck: ${pct(pick.winRate)}; worst meta matchup: ${pct(pick.worst)}.`}
${pickReason ? `- **Why this one:** ${pickReason}` : ''}
${rep ? `- **Why (from ${rep.games} telemetry games):**
${rep.insights.map((x) => `  - ${x}`).join(String.fromCharCode(10))}` : '- **Telemetry:** this deck is not in the analysed field (`src/data/analysis.json`), so there are no card insights for it yet.'}
- **Ready-to-register list:** ${eorDeck ? `${link(eorDeck.deck.name)} (\`${eorFile}\`, Decks page → Tournament builds): the list plus a data-chosen 7-card sideboard: ${[...counts(eorDeck.deck.sideboard)].map(([id, n]) => `${n} ${cardLabel(CARD_BY_ID[id]!)}`).join(', ')}.` : 'the list on the Decks page.'}${betweenLines.length ? `\n- **Between games** (sideboard swaps on held-out games, ${[...betweenMeta.bots].join(' and ') || 'bot not recorded'} bot, played ${betweenDays.length > 1 ? `${betweenDays[0]} to ${betweenDays[betweenDays.length - 1]}` : (betweenDays[0] ?? 'on a day not recorded')}):\n${betweenLines.join('\n')}` : ''}
- **Backup / sideboard partner:** ${link(backup.name)} (${arch(backup.name)}, ${useRatings ? `expected ${pct(backup.field)} against the meta decks` : `meta-weighted score ${pct(backup.field)}`}). Practise it second, in case the room skews hard against ${arch(pick.name)} decks.

${
  useRatings
    ? `## Power ratings (all decks, ${ratingsSource()})
Expected win rate against the whole field, from a Bradley–Terry fit over every tournament game. Overlapping ranges do not mean two decks are equal, and they do not show which is better. The full table is on Tournaments → Power ratings.

| # | Deck | vs field (90% range) | vs meta decks | Titles | Top 8 |
|---|---|---|---|---|---|
${RT!.decks
  .slice(0, 10)
  .map((d, i) => {
    const L = lib.find((x) => x.deck.name === d.name);
    return `| ${i + 1} | ${L ? `[${d.name}](#/deck?d=${encodeURIComponent(L.file)})` : d.name} | **${pct(d.wrField)}** (${pct(d.wrFieldLo)}–${pct(d.wrFieldHi)}) | ${pct(metaRecord(d.name))} | ${d.titles} | ${d.top8}/${d.events} |`;
  })
  .join(String.fromCharCode(10))}
`
    : ''
}
## Ranking against the meta decks (finals and round robin)
${reviewOlder ? `From the round robin of ${reviewWords}: an older measurement than the power ratings above, kept for the archetypes' finals and worst matchups.
` : ''}| # | Deck | Archetype | Finals vs meta (games) | Round-robin vs meta field | Overall | Worst meta matchup |
|---|---|---|---|---|---|---|
${ranked
  .slice(0, 8)
  .map((d, i) => `| ${i + 1} | ${link(d.name)} | ${arch(d.name)} | ${finals[d.name] ? `**${pct(finals[d.name].overall)}** (${finals[d.name].games})` : '—'} | ${pct(d.field)} | ${pct(d.winRate)} | ${pct(d.worst)} |`)
  .join('\n')}

${hasFinals ? `Ranking uses the **finals** (\`sim test\` vs the meta archetypes, ${[...new Set(ranked.flatMap((d) => (finals[d.name] ? [finals[d.name].games] : [])))].sort((a, b) => a - b).join(' or ')} games per deck). That is more reliable than the round-robin estimate (${R.games} games per pairing).` : ''}

## Matchup plan with ${pick.name}
| Opponent | Sim win % | Seat | Key cards | Plan |
|---|---|---|---|---|
${matchupLines.join('\n')}

${optRows.length ? `## List tuning (optimizer)\nThese single-card changes held up against the stock list on held-out games (paired, the same seeds):\n${optRows.map((c) => `- ${c.change}: ${gainWords(c)}`).join('\n')}` : optFound ? '## List tuning\nThe optimizer found no single-card change that clearly beats the stock list, so register it as-is.' : '## List tuning\nThe optimizer has not been run on this list against the meta decks.'}

${problemLines.length ? `## Head-to-heads with ${pick.name}\n${problemLines.join('\n')}` : ''}

## Bo3 notes (tournament rules)
- The **loser of each game chooses who goes first**. Use the seat column above. Across all sim games, going first won ${pct(R.firstPlayerWinRate)}; choom.gg's human games show 57% for going first.
- Swiss rounds are 50 minutes for a Bo3. When time is called, each player gets one more turn, then the player with 7+ Gigs wins; otherwise the game is a draw. ${rep ? `Average sim game length for this deck is ${rep.avgTurns.toFixed(1)} turns, so play at a steady pace.` : 'Play at a steady pace.'}
- The sideboard is exactly 7 cards. Build it for your worst matchups first. Then test the post-board list in the Matchup Lab.

## Practice schedule (${days} days to Chicago)
1. **This week:** 10+ games a day in **Play vs Bot** with ${pick.name} on Hard, Coach on. Read every Coach line where you disagreed with it.
2. **Next week:** play the three worst matchups from the table above on both seats, and log the results (the Play page keeps a practice log).
3. **Final week:** best-of-3 sets against the top two meta decks; finalise the 7-card sideboard; refresh the meta data (choom.gg) and re-run the sims.

## Caveats
- The bots are strong heuristic players. Control decks (BBG Econ) gain the most from expert piloting, so treat their sim numbers as a floor.
- choom.gg's tier list is expert opinion. Where it disagrees with the sim (see the Meta page), test that matchup yourself.
`;

const recommendation = `## Recommended deck
**${pick.name}** — ${finals[pick.name] ? `${pct(finals[pick.name].overall)} in the finals (${finalsWords(finals[pick.name])})` : useRatings ? `${pct(pick.field)} expected against the meta decks` : `${pct(pick.field)} against the weighted meta field`}, ${useRatings ? `${pct(pick.winRate)} expected against the whole field (power ratings, ${RT!.games.toLocaleString()} tournament games)` : `${pct(pick.winRate)} overall across ${R.decks.length} decks`}. Backup: **${backup.name}**. ${eorDeck ? `Ready-to-register list with sideboard: ${link(eorDeck.deck.name)}. ` : ''}Full stats: [${pick.name}](#/deck?d=${encodeURIComponent(pick.file)}).

${rep ? rep.insights.slice(0, 2).map((s) => `- ${s}`).join('\n') : ''}
`;

fs.writeFileSync('src/content/tournamentPlan.ts', `// Generated by scripts/plan.ts — do not edit by hand. Refresh: npm run sim -- analyze --field all --bot deep, then npx tsx scripts/plan.ts.\nexport const TOURNAMENT_PLAN = ${JSON.stringify(plan)};\n`);
// What Home shows beside the pick: when it was made, from which ratings, why, and the pick's own finals and head-to-heads
// (src/lib/homeTimeline.ts reads it; it flags a pick made before the ratings last changed)
const facts: RecommendationFacts = {
  generated: localDay(today.getTime()), // the day where the plan was made (the ISO day would be tomorrow's in an American evening)
  pick: pick.name,
  reason: pickReason,
  ...(useRatings
    ? {
        ratings: {
          updated: (RT!.updated ?? '').slice(0, 10),
          simVersion: RT!.manifest?.simVersion ?? null,
          bot: RT!.manifest?.bot?.level ?? null,
          games: RT!.games,
          events: RT!.events,
          runs: RT!.runs ?? 0,
        },
      }
    : {}),
  ...(finals[pick.name] ? { finals: { date: finals[pick.name].date, games: finals[pick.name].games, bot: finals[pick.name].bot ?? null } } : {}),
  ...(pickH2H.length ? { h2h: { from: h2hDays[0], to: h2hDays[h2hDays.length - 1], opponents: pickH2H.length, games: pickH2H.reduce((a, r) => a + r.games, 0) } } : {}),
};
fs.writeFileSync(
  'src/content/recommendation.ts',
  `// Generated by scripts/plan.ts — do not edit by hand.\nimport type { RecommendationFacts } from '../lib/homeTimeline';\n\nexport const RECOMMENDATION = ${JSON.stringify(recommendation)};\n\nexport const RECOMMENDATION_FACTS: RecommendationFacts = ${JSON.stringify(facts, null, 2)};\n`,
);
fs.writeFileSync('docs/TOURNAMENT_PLAN.md', `# Tournament plan — EOR Chicago\n${plan}`);
console.log(plan);
