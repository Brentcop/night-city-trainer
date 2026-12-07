// Power ratings: a Bradley–Terry model (with a going-first term) fitted to every game of the pooled tournament events.
//
//   npx tsx scripts/ratings.ts [--sim-version latest|all|N] [--bot latest|all|NAME] [--diagonal]
//
// P(A beats B | A on the play) = σ(rA − rB + h·[A first] − h·[B first]); ties count half a win for each side.
// A Gaussian prior keeps decks with few games near average; its sd is fitted to the pooled games by empirical Bayes
// (since 2026-11-24; it was 1) and stored as `priorSd`, which the anchored "Your decks" ratings read. The model and its maths are in
// src/lib/ratingModel.ts. 90% intervals on the expected win rate come from the full covariance of the fit (the inverse of
// the whole Hessian, so the opponents' own uncertainty counts; SIM-6, 2026-11-12); --diagonal draws them the old way
// (the deck's own diagonal information only, every other rating fixed) and only prints, for comparison (writes nothing). Each deck also gets:
//   • expected win rate vs the whole field (the mean over every other deck of the model's prediction averaged over both
//     seats: `expectedVs`) and vs the choom.gg meta archetypes;
//   • a 90% rank range (`rankLo`–`rankHi`: the places it could really hold, given luck in the games so far;
//     src/lib/rankRanges.ts, 4,000 seeded draws from the full covariance; the file's `ranks` names the draws and the seed);
//   • tournament results: events played, titles, top-8s, average Swiss finish percentile, match record.
// Which events are pooled (SIM-7): by default only those with the sim version and bot of the newest recorded event, so
// games from another simulator version or bot never mix in silently; --sim-version / --bot pick another group or `all`
// (pooled, with a warning line). Left-out events are listed in the file's `pool` field.
// Every pooled event's games feed the fit, whatever its format or pairing method. Tournament results (events, titles,
// top 8s, finishes, match records) come only from standard events: an event flagged `custom` (another format, or
// pairings or seeds set by hand: src/lib/eventFormats.ts) is skipped there. A deck entered twice ("X #2") plays as X,
// and its games against its own copy are left out of the fit.
// Rating runs (data/series/run-N.json, the rating series of docs/SERIES.md) are pooled beside the events: their games
// count, they have no titles or finishes; the file's `runs` field counts them (absent when there are none).
// Pooled by list: a game counts only when both seats played the library's current list of their deck
// (scripts/event-pool.ts currentListGate), so a deck whose list was edited is unrated until it plays again.
// Output: src/data/ratings.json (site) and reports/ratings-latest.md. ratings.json carries a manifest naming the input
// events, their sim versions and run ids (src/lib/runManifest.ts aggregateManifest).
import fs from 'node:fs';
import { bool, cli, loadLibrary, readPooled, str, writeJsonStamped } from './lib-node';
import { aggregateManifest, type RecordedEventInput } from '../src/lib/runManifest';
import { checkSimVersionFlag, currentListGate, parsePoolFilter, poolEvents, poolRecord, selectEvents } from './event-pool';
import { expectedVs, fieldInterval, fitRatings } from '../src/lib/ratingModel';
import { RANK_DRAWS, RANK_LEVEL, RANK_SEED, rankRanges } from '../src/lib/rankRanges';
import { ordinal } from '../src/lib/playedRecord';
import { sigmoid } from '../src/lib/sigmoid';
/** A local binding, so a hot loop calls it directly (through the import it was 30% slower under the test runner). */
const σ = sigmoid;

const { values: V } = cli(import.meta.url, { 'sim-version': str('latest', checkSimVersionFlag), bot: str('latest'), diagonal: bool() });

const lib = loadLibrary();
const metaNames = new Set(lib.filter((d) => d.kind === 'meta').map((d) => d.deck.name));

const recorded = readPooled();
const selection = selectEvents(recorded, parsePoolFilter(V));
for (const w of selection.warnings) console.log(w);
const events = selection.kept;
const { games, results, customEvents, runs } = poolEvents(events, currentListGate(lib));
if (customEvents) console.log(`note: ${customEvents} custom event(s) (another format, or pairings or seeds set by hand): their games count, their titles and finishes don't`);
if (!games.length) {
  console.log('No tournament games yet (run scripts/tournament.ts).');
  process.exit(0);
}

const fit = fitRatings(games);
const { names, r, h, played } = fit;
const MODE = V.diagonal ? 'diagonal' : 'full';
const all = names.map((_, k) => k);
const metaIdx = names.map((n, k) => (metaNames.has(n) ? k : -1)).filter((k) => k >= 0);
const ranks = V.diagonal ? null : rankRanges(fit);
const rows = names
  .map((n, k) => {
    const iv = fieldInterval(fit, k, all, { mode: MODE });
    const se = iv.sdRating;
    const L = lib.find((d) => d.deck.name === n);
    const res = results[n];
    return {
      name: n,
      file: L?.file ?? '',
      origin: L?.prov.origin ?? '',
      rating: r[k],
      se,
      games: played[k],
      wrField: iv.wr,
      wrFieldLo: iv.lo,
      wrFieldHi: iv.hi,
      ...(ranks ? { rankLo: ranks[k].lo, rankHi: ranks[k].hi } : {}),
      wrMeta: metaIdx.length ? expectedVs(r, k, r[k], metaIdx, h) : null,
      events: res?.events ?? 0,
      titles: res?.titles ?? 0,
      top8: res?.top8 ?? 0,
      avgFinish: res ? res.finishes.reduce((a, x) => a + x, 0) / res.finishes.length : null,
      matches: res ? `${res.mw}-${res.ml}` : '',
      gamesRecord: res ? `${res.gw}-${res.gl}` : '',
    };
  })
  .sort((a, b) => b.rating - a.rating);
// derived from the events only (no clock), so an unchanged rebuild leaves ratings.json byte-identical
const manifest = aggregateManifest('ratings', events as unknown as RecordedEventInput[], { games: games.length });
if (manifest.inputs?.mixedSimVersions) console.log(`note: these events span sim versions ${manifest.inputs.simVersions.map((v) => v ?? 'none').join(', ')} (see manifest.inputs)`);
const pool = poolRecord(selection);
// `intervals` says how the 90% ranges were drawn ('full-covariance' since SIM-6; files without it used the diagonal)
const nEvents = events.length - runs;
const out = { updated: '', events: nEvents, ...(runs ? { runs } : {}), games: games.length, firstPlayerEdge: σ(h) - 0.5, priorSd: fit.prior, intervals: V.diagonal ? 'diagonal' : 'full-covariance', ...(ranks ? { ranks: { level: RANK_LEVEL, draws: RANK_DRAWS, seed: RANK_SEED } } : {}), decks: rows, ...(pool ? { pool } : {}), manifest };
if (!V.diagonal) writeJsonStamped('src/data/ratings.json', out, { indent: 1 });
const pct = (x: number | null) => (x === null ? '—' : `${(x * 100).toFixed(1)}%`);
const md = [
  `# Power ratings (${nEvents} events${runs ? ` and ${runs} rating run${runs === 1 ? '' : 's'}` : ''}, ${games.length} games)`,
  '',
  `Bradley–Terry fit over every pooled tournament game (sim v${selection.simVersion === 'all' ? 'all' : (selection.simVersion ?? '?')}, ${selection.bot} bot; 90% ranges from the ${V.diagonal ? 'diagonal information' : 'full covariance'}). Between two even decks the one going first wins ${(100 * σ(h)).toFixed(1)}% of games (${(200 * (σ(h) - 0.5)).toFixed(1)} points between the seats). The ratings' prior sd, fitted to the same games (empirical Bayes): ${fit.prior.toFixed(3)}.`,
  '',
  '| # | 90% rank range | Deck | Exp. win % vs field (90% CI) | vs meta | Titles | Top 8 | Avg finish | Matches | Games |',
  '|---|---|---|---|---|---|---|---|---|---|',
  ...rows.map((x, i) => `| ${i + 1} | ${x.rankLo === undefined ? '—' : `${x.rankLo}–${x.rankHi}`} | ${x.name} | ${pct(x.wrField)} (${pct(x.wrFieldLo)}–${pct(x.wrFieldHi)}) | ${pct(x.wrMeta)} | ${x.titles} | ${x.top8}/${x.events} | ${x.avgFinish === null ? '—' : `${ordinal(Math.round(x.avgFinish * 100))} pct`} | ${x.matches} | ${x.games} |`),
].join('\n');
if (!V.diagonal) fs.writeFileSync('reports/ratings-latest.md', md);
console.log(md.split('\n').slice(0, 25).join('\n'));
