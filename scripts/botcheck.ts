// Compare two bot configurations head-to-head in the duplicate format: every ordered pairing of the chosen decks, --per
// deals each, and every deal played twice with the same decks, seed and first player: A piloting the first deck against
// B, then B piloting it against A. What the deal favours cancels out of the difference.
//   npx tsx scripts/botcheck.ts '{"deep":3}' '{}' [--per 4] [--decks meta|all|<file prefix>[,...]] [--vs <deck set>] [--seed 31337] [--threads N]
// A config is a JSON AgentSpec, or (since 2026-11-25) a bot name or name+{json} as scripts/deck-sensitivity.ts takes them:
//   'hard' is Hard's spec (TIER_SETTINGS), 'hard+{"weightSet":"<name>"}' Hard with a named weight set.
// --decks: the meta lists (default), the whole library (data/decks and data/decks/custom), or the library files whose
//   name starts with the prefix (e.g. ladder-, s2-); a comma-separated list of these is their union (since 2026-12-13).
// --vs: a deck set as --decks takes one (since 2026-12-13): each --decks deck plays each --vs deck in both seats, instead
//   of every ordered pairing of --decks (e.g. --decks <the lists under test> --vs meta: those lists against the meta field).
// --seed: the first deal's seed; each deal after it takes the next seed.
// Prints A's win rate with the paired 95% interval (duplicateSummary, src/lib/evidence.ts), the pairs split (each config
// won one game) and swept, the per-pair SD of the difference, and the plain binomial interval on the same games for
// comparison. A pair with a game that throws is reported (first stack printed) and left out; the exit code is then 1.
// --cache: read games already played with the same code, decks, seeds and specs from .cache/games and store new ones
//   (scripts/game-cache.ts); prints how many games were hits.
// --cred-trace: also count each deck's Street Cred parity at every turn end (observe-only, the same games) and print C.1's
//   intended-effect metric for A against B (scripts/cred-trace.ts). Without it the jobs and the output are as before.
import { bool, cli, deckPairs, deckSet, int, loadLibrary, runJobsDetailed, str, threadsOpt } from './lib-node';
import { cliGameCache } from './game-cache';
import { duplicateSummary, scoreOf } from '../src/lib/evidence';
import type { AgentSpec, MatchJob, MatchResult } from './worker';
import { credGroup, credTraceLines, type PairedObs } from './cred-trace';
import { parseConfig } from './deck-sensitivity-run';
import { TIER_SPECS, VARIANT_SPECS } from './agent-spec';

const NAMED_SPECS: Readonly<Record<string, AgentSpec>> = { ...TIER_SPECS, ...VARIANT_SPECS };
const DECK_SET = /^[\w.-]+(,[\w.-]+)*$/;

const { values: V, positionals } = cli(
  import.meta.url,
  {
    per: int(4, { min: 1 }),
    decks: str('meta', (v) => (DECK_SET.test(v) ? undefined : 'a deck set: meta, all, or a file-name prefix, or a comma-separated list of these')),
    vs: str(undefined, (v) => (DECK_SET.test(v) ? undefined : 'a deck set: meta, all, or a file-name prefix, or a comma-separated list of these')),
    seed: int(31337),
    threads: threadsOpt(),
    cache: bool(),
    'cred-trace': bool(),
  },
  { maxPositionals: 2 },
);
const parseSpec = (s: string | undefined, which: string): AgentSpec => {
  // a bot name or name+{json}, as deck-sensitivity takes them ('hard+{"weightSet":"…"}': the tier's settings as a spec)
  if (s !== undefined && !s.trim().startsWith('{')) {
    try {
      const c = parseConfig(s);
      return 'spec' in c ? c.spec : { ...NAMED_SPECS[c.bot]! };
    } catch (e) {
      console.error(`error: bot config ${which}: ${(e as Error).message}`);
      process.exit(2);
    }
  }
  try {
    const v = JSON.parse(s ?? '{}');
    if (!v || typeof v !== 'object' || Array.isArray(v)) throw new Error('not an object');
    return v;
  } catch (e) {
    console.error(`error: bot config ${which} must be a JSON object, e.g. '{"deep":3}' (${(e as Error).message})`);
    process.exit(2);
  }
};
const [A, B] = [parseSpec(positionals[0], 'A'), parseSpec(positionals[1], 'B')];
const lib = loadLibrary();
const field = deckSet(lib, V.decks);
const opponents = V.vs === undefined ? undefined : deckSet(lib, V.vs);
const pairs = deckPairs(field, opponents);
if (!pairs.length) {
  const n = (k: number) => `${k} deck${k === 1 ? '' : 's'}`;
  console.error(`error: --decks ${V.decks} matches ${n(field.length)}${opponents ? ` and --vs ${V.vs} ${n(opponents.length)}, which make no pairing` : '; at least 2 are needed'}.\nRun with --help for usage.`);
  process.exit(2);
}

// One deal per (deck x, deck y, k): its seed is unique, so it keys the pair. In the worker, agentA pilots seat 0 (deck
// a, bot seeded with the game seed) and agentB seat 1 (deck b, seed + 7777); the swap changes only which config is which.
const deal: Omit<MatchJob, 'agentA' | 'agentB'>[] = [];
let seed = V.seed;
for (const [x, y] of pairs) for (let k = 0; k < V.per; k++) deal.push({ a: x.deck, b: y.deck, seed: seed++, first: (k % 2) as 0 | 1, bot: 'lookahead', ...(V['cred-trace'] ? { credTrace: true } : {}) });
// The two halves are two batches on the one game pool (they share its --threads workers), so each result is known to
// belong to its half.
const cache = cliGameCache(V.cache);
const [ab, ba] = await Promise.all([
  runJobsDetailed(deal.map((j) => ({ ...j, agentA: A, agentB: B })), { threads: V.threads, allowErrors: true, cache }),
  runJobsDetailed(deal.map((j) => ({ ...j, agentA: B, agentB: A })), { threads: V.threads, allowErrors: true, quiet: true, cache }),
]);
const bySeed = (rs: MatchResult[]) => new Map(rs.map((r) => [r.seed, r]));
const [withA, withB] = [bySeed(ab.results), bySeed(ba.results)];
const aSeat0: number[] = [];
const bSeat0: number[] = [];
for (const j of deal) {
  const ra = withA.get(j.seed);
  const rb = withB.get(j.seed);
  if (!ra || !rb) continue;
  aSeat0.push(scoreOf(ra.winner));
  bSeat0.push(scoreOf(rb.winner));
}
const errs = [...ab.errors, ...ba.errors];
const s = duplicateSummary(aSeat0, bSeat0);
const pc = (x: number) => (100 * x).toFixed(1);
const pairedHalf = (s.upper95 - s.lower95) / 2;
console.log(
  `A ${JSON.stringify(A)} vs B ${JSON.stringify(B)}: A wins ${pc(s.winRate)}% [${pc(s.lower95)}, ${pc(s.upper95)}] (95%, paired) over ${s.pairs} pairs (${2 * s.pairs} games, ${field.length} decks${opponents ? ` against ${opponents.length}` : ''})` +
    (errs.length ? `, ${errs.length} game errors (their pairs excluded): ${errs[0].error?.slice(0, 300)}` : ''),
);
console.log(`  pairs split ${s.split} (each config won one), swept ${s.swept} (A ${s.sweptByA}, B ${s.swept - s.sweptByA}), with a tie ${s.tied}`);
console.log(
  `  per-pair SD of the difference ${s.sdDiff.toFixed(2)} (about 0.71 if the two games were unrelated); half-width paired ±${pc(pairedHalf)}, unpaired binomial on the same games ±${pc(s.unpairedHalf95)}`,
);
if (V['cred-trace']) {
  // each deck of the metric's groups, in each deal: piloted by A in one half and by B in the other (agentA pilots seat 0 in `ab`)
  const obs: PairedObs[] = [];
  for (const j of deal) {
    const ra = withA.get(j.seed);
    const rb = withB.get(j.seed);
    if (!ra?.credEnds || !rb?.credEnds) continue;
    for (const seat of [0, 1] as const) {
      const d = seat === 0 ? j.a : j.b;
      const group = credGroup(d);
      if (!group) continue;
      const [byA, byB] = seat === 0 ? [ra, rb] : [rb, ra];
      obs.push({ deck: d.name, group, a: byA.credEnds![seat], b: byB.credEnds![seat] });
    }
  }
  for (const line of credTraceLines(obs)) console.log(line);
}
