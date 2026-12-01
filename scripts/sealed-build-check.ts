// How good is the sealed deck builder (src/lib/sealedBuild.ts; docs/SEALED.md "The deck builder")? Plays its decks and other
// decks out of the same seeded pools, on the same games. Prints; writes only --out.
//
//   npx tsx scripts/sealed-build-check.ts [--format six-pack] [--bot medium] [--pairs 500] [--versus random,primer]
//     [--seed 270000000] [--threads N] [--out FILE]
//   npx tsx scripts/sealed-build-check.ts --teams [--pairs 500] ...
//
// --format   six-pack (default), prerelease, chroming-up (all eight packs) or chooms-sealed (one player alone with the pool)
// --bot      easy, medium (default) or hard, on both sides
// --pairs    pairs of pools (default 500; 4 games per pair and deck)
// --versus   the decks the builder is compared with, by comma (default random): random, first, value, primer, formula,
//            drop-legends, two-legends, one-legend, no-legends, size-32, size-35
// --teams    Chooms sealed instead: whole matches (three best-of-one games, random matchups) with the two plans of splitTeam
// --seed     the first pool seed (default 270,000,000, the held-out block; development used 260,000,000 and the fit
//            250,000,000 to 252,000,000, so never tune on 270,000,000 and up)
// --threads  worker threads (default 12 at most), at below-normal priority
// --out      write the results as JSON (refuses to overwrite)
//
// Design: pair k opens two pools, P and Q. Each deck under test built from P plays the builder's deck of Q, going first and
// going second, on the same two seeds whatever the deck; then the same with P and Q swapped. A pair's figure is the mean of
// its 4 games, and the interval is over the pairs (each is independent of the others).
//
// The rule, written before the held-out run: the builder is clearly stronger than a random legal deck when, for 6-Pack on
// held-out pools, the 95% interval of the paired difference (builder minus random, points of win rate) lies wholly at +10
// or more with Medium and with Hard.
//
// Exits 0, 1 on a failed game, 2 on a bad flag.
import fs from 'node:fs';
import os from 'node:os';
import { shuffleInPlace } from '../src/engine/rng';
import type { DeckList } from '../src/engine/types';
import { SEALED_FORMATS } from '../src/content/sealed/packContents';
import { splitTeam, type TeamPlan } from '../src/lib/sealedBuild';
import { chromingUpPool, openChromingUp, openKit, openSixPack, openTeamPool, type SealedFormat, type SealedPool } from '../src/lib/sealedPools';
import { SIM_VERSION } from '../src/lib/tournament';
import { ARMS, blankEddiesOf } from './sealed-baselines';
import { bool, cli, int, oneOf, Refusal, runMain, str, workerPool } from './lib-node';
import type { SealedJob, SealedResult } from './sealed-worker';

const VERSUS = Object.keys(ARMS).filter((a) => a !== 'builder');
const { values: V } = cli(import.meta.url, {
  format: oneOf(SEALED_FORMATS, 'six-pack'),
  bot: oneOf(['easy', 'medium', 'hard'], 'medium'),
  pairs: int(500, { min: 10, max: 100_000 }),
  versus: str('random', (v) => (v.split(',').every((x) => VERSUS.includes(x)) ? undefined : `must be of ${VERSUS.join(', ')}, got "${v}"`)),
  teams: bool(),
  seed: int(270_000_000, { min: 0, max: 2 ** 31 - 1_000_000 }),
  threads: int(Math.min(12, os.cpus().length - 1), { min: 1, max: 64 }),
  out: str(),
});

const open = (f: SealedFormat, seed: number, who: string): SealedPool =>
  f === 'prerelease' ? openKit(seed, who) : f === 'six-pack' ? openSixPack(seed, who) : f === 'chroming-up' ? chromingUpPool(openChromingUp(seed, who), 2) : openTeamPool(seed, who);

/** Mean of the pairs' figures with its 95% interval, in points. */
function interval(xs: readonly number[]) {
  const n = xs.length;
  const mean = xs.reduce((a, b) => a + b, 0) / n;
  const sd = Math.sqrt(xs.reduce((a, x) => a + (x - mean) ** 2, 0) / (n - 1));
  const half = (1.96 * sd) / Math.sqrt(n);
  return { mean: 100 * mean, lo: 100 * (mean - half), hi: 100 * (mean + half) };
}
type Interval = ReturnType<typeof interval>;
const rate = (i: Interval) => `${i.mean.toFixed(1)}% [${i.lo.toFixed(1)}, ${i.hi.toFixed(1)}]`;
const points = (i: Interval) => `${i.mean >= 0 ? '+' : ''}${i.mean.toFixed(1)} [${i.lo.toFixed(1)}, ${i.hi.toFixed(1)}]`;

runMain(async () => {
  if (V.out && fs.existsSync(V.out)) throw new Refusal(`${V.out} exists; choose another file or remove it first`);
  try {
    os.setPriority(os.constants.priority.PRIORITY_BELOW_NORMAL);
  } catch {
    /* not allowed here: run at the usual priority */
  }
  const pool = workerPool<SealedJob, SealedResult>(new URL('./sealed-boot.mjs', import.meta.url), V.threads);
  const t0 = Date.now();
  let games = 0;
  let turns = 0;
  const reasons: Record<string, number> = {};
  /** seat A's score of a game */
  const play = async (job: SealedJob): Promise<number> => {
    const r = await pool.run(job);
    if (r.error) throw new Error(r.error);
    games++;
    turns += r.turns;
    reasons[r.reason || 'none'] = (reasons[r.reason || 'none'] ?? 0) + 1;
    if (games % 100 === 0) process.stderr.write(`\r  ${games} games  ${((Date.now() - t0) / 1000).toFixed(0)}s`);
    return r.winner === 0 ? 1 : r.winner === 1 ? 0 : 0.5;
  };
  const chunked = async <R>(one: (k: number) => Promise<R>): Promise<R[]> => {
    const out: R[] = [];
    for (let from = 0; from < V.pairs; from += 250) out.push(...(await Promise.all(Array.from({ length: Math.min(250, V.pairs - from) }, (_, i) => one(from + i)))));
    return out;
  };

  let result: object;
  const lines: string[] = [];
  if (V.teams) {
    const plans: TeamPlan[] = ['total', 'in-turn'];
    const rows = await chunked(async (k) => {
      const seed = V.seed + k;
      const pools = ['P', 'Q'].map((who) => openTeamPool(seed, who));
      const opp = pools.map((p) => splitTeam(p.cards));
      const by: Record<string, { match: number; games: number }> = {};
      for (const plan of plans) {
        let match = 0;
        let won = 0;
        for (const side of [0, 1]) {
          const mine = splitTeam(pools[side]!.cards, { plan });
          const vs = shuffleInPlace({ rng: seed * 2 + side }, [0, 1, 2]);
          const s = await Promise.all(
            mine.decks.map((d, i) => play({ a: d.deck, b: opp[1 - side]!.decks[vs[i]!]!.deck, seed: V.seed + 8 * k + 3 * side + i, first: ((k + i + side) % 2) as 0 | 1, bot: V.bot, blankEddies: 'beforeHands' })),
          );
          const total = s.reduce((a, b) => a + b, 0);
          won += total / 6;
          match += (total > 1.5 ? 1 : total < 1.5 ? 0 : 0.5) / 2;
        }
        by[plan] = { match, games: won };
      }
      return by;
    });
    const of = (plan: string, what: 'match' | 'games') => rows.map((r) => r[plan]![what]);
    const match = interval(rows.map((r) => r.total!.match - r['in-turn']!.match));
    const game = interval(rows.map((r) => r.total!.games - r['in-turn']!.games));
    for (const p of plans) lines.push(`  ${p.padEnd(8)} matches ${rate(interval(of(p, 'match')))}, games ${rate(interval(of(p, 'games')))} against teams built by "total"`);
    lines.push(`  total minus in-turn: matches ${points(match)}, games ${points(game)}`);
    result = { teams: true, match, game, plans: Object.fromEntries(plans.map((p) => [p, { match: interval(of(p, 'match')), games: interval(of(p, 'games')) }])) };
  } else {
    const arms = ['builder', ...V.versus.split(',')];
    const blankEddies = blankEddiesOf(V.format);
    const rows = await chunked(async (k) => {
      const seed = V.seed + k;
      const pools = ['P', 'Q'].map((who) => open(V.format, seed, who));
      const opp = pools.map((p) => ARMS.builder!.build(p, 0));
      const mean: Record<string, number> = {};
      const played = new Map<string, number>();
      for (const arm of arms) {
        const s: number[] = [];
        for (const side of [0, 1]) {
          const a: DeckList = ARMS[arm]!.build(pools[side]!, seed * 2 + side);
          for (const first of [0, 1] as const) {
            // two ways of building that give one deck play one game
            const key = `${side}${first}${a.legends.join()}|${a.main.join()}`;
            const score = played.get(key) ?? (await play({ a, b: opp[1 - side]!, seed: V.seed + 4 * k + 2 * side + first, first, bot: V.bot, blankEddies }));
            played.set(key, score);
            s.push(score);
          }
        }
        mean[arm] = s.reduce((a, b) => a + b, 0) / s.length;
      }
      return mean;
    });
    const armRate = Object.fromEntries(arms.map((a) => [a, interval(rows.map((r) => r[a]!))]));
    const diff = Object.fromEntries(arms.slice(1).map((a) => [a, interval(rows.map((r) => r.builder! - r[a]!))]));
    for (const a of arms) lines.push(`  ${ARMS[a]!.line.padEnd(48)} wins ${rate(armRate[a]!)}${a === 'builder' ? '' : `; the builder is ${points(diff[a]!)} points better`}`);
    if (diff.random && V.format === 'six-pack') lines.push(`Rule: the interval against a random legal deck is ${diff.random.lo >= 10 ? 'wholly at +10 or more: clearly stronger' : 'not wholly at +10 or more'} (${V.bot}).`);
    result = { format: V.format, arms: armRate, builderMinus: diff };
  }
  process.stderr.write('\n');
  await pool.close();
  console.log(`${V.teams ? 'Chooms sealed, whole teams' : V.format}, ${V.bot}, SIM_VERSION ${SIM_VERSION}: ${V.pairs} pairs of pools from seed ${V.seed}, ${games} games (${(turns / games).toFixed(1)} turns each, ${((Date.now() - t0) / 1000).toFixed(0)} s). 95% intervals over the pairs.`);
  console.log(lines.join('\n'));
  console.log(`How the games ended: ${Object.entries(reasons).sort((a, b) => b[1] - a[1]).map(([r, n]) => `${r} ${n}`).join('; ')}.`);
  if (V.out) fs.writeFileSync(V.out, JSON.stringify({ kind: 'nct-sealed-build-check', schema: 1, simVersion: SIM_VERSION, bot: V.bot, pairs: V.pairs, seed: V.seed, games, reasons, ...result }, null, 2) + '\n');
});
