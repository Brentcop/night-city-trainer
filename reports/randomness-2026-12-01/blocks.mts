// Every seed block as [lo, hi): what is used today, and what a block can reach. Prints every overlap between two tools.
import { games } from './games.mts';
interface B { tool: string; lo: number; hi: number; hard: 'rated' | 'evidence' | 'screen' | 'dev' | 'browser' }
const used: B[] = [];
const add = (tool: string, lo: number, hi: number, hard: B['hard']) => used.push({ tool, lo, hi, hard });
// recorded: one block per event and stage (rounds / cut) and per run, from the games themselves
const by = new Map<string, number[]>();
for (const g of games) {
  const k = `${g.src}${g.kind === 'event' && g.src !== 'event-25' ? (g.round[0] === 'k' ? ' cut' : ' rounds') : ''}`;
  (by.get(k) ?? by.set(k, []).get(k)!).push(g.seed);
}
for (const [k, s] of by) {
  if (k === 'event-25') continue; // keyed seeds: scattered; checked game by game in seeds.mts
  add(k, Math.min(...s), Math.max(...s) + 1, 'rated');
}
for (const s of [1, 2, 3]) add(`season ${s} round robin`, s * 1e6, s * 1e6 + 45_000, 'rated');
add('season 3 gate', 3_700_000, 3_702_000, 'screen');
add('season 3 gate confirm', 3_800_000, 3_802_000, 'screen');
add('sim analyze (telemetry, card table)', 1, 19_881, 'evidence');
add('package effects', 9_000_000, 9_001_120, 'evidence');
add('remeasure', 5_000_000, 5_004_120, 'evidence');
add('remeasure E2', 2_000_000, 2_002_800, 'evidence');
// forge: seed0 = 100,000·gen + [0, 90,000) (screening), + 50,000 (confirmation, up to 50,000 seeds)
for (const gen of [1, 2]) add(`forge gen ${gen} (screen + confirm)`, 100_000 * gen, 100_000 * gen + 190_000, 'screen');
add('optimizer screen', 424_242, 424_242 + 2_000, 'screen');
add('optimizer confirm', 777_777, 827_777, 'evidence');
add('Deck Lab, gens 1-3 and vs-original', 510_000, 559_000, 'browser');
add('Deck Lab breed test', 77_000, 78_000, 'browser');
add('Matchup Lab', 10_001, 10_700, 'browser');
add('tune weights train', 90_000, 490_000, 'dev');
add('tune weights held-out', 590_000, 990_000, 'dev');
add('tune profiles train', 5_000, 805_000, 'dev');
add('tune profiles held-out', 1_005_000, 3_005_000, 'dev');
add('botcheck', 31_337, 31_337 + 19_880, 'dev');
add('rank stability / deck sensitivity', 61_001, 61_001 + 9_940, 'dev');
add('eval calibrate', 70_001, 72_500, 'dev');
add('eval refit', 80_001, 90_000, 'dev');
add('benchmark build', 52_001, 52_201, 'dev');
add('mulligan check', 50_001, 55_000, 'dev');
add('rating plan --play', 81_001, 86_000, 'dev');
add('package scoring train', 3_000_000, 3_100_000, 'dev');
add('package scoring test', 3_500_000, 3_600_000, 'dev');
add('game corpus', 7_200_000, 7_207_980, 'dev');
add('gate CLI', 7_000_000, 7_002_000, 'screen');
add('gate CLI confirm', 7_100_000, 7_101_000, 'screen');
add('review.ts', 700_000, 701_000, 'dev');
add('game-review-check', 811_000, 812_000, 'dev');
add('review-validity', 930_000, 931_000, 'dev');
const pairs: string[] = [];
let rr = 0, re = 0;
for (let i = 0; i < used.length; i++)
  for (let j = i + 1; j < used.length; j++) {
    const a = used[i]!, b = used[j]!;
    const lo = Math.max(a.lo, b.lo), hi = Math.min(a.hi, b.hi);
    if (lo >= hi) continue;
    const kind = [a.hard, b.hard].sort().join('+');
    if (a.hard === 'rated' && b.hard === 'rated') rr++;
    else if (a.hard !== 'dev' && b.hard !== 'dev') re++;
    pairs.push(`${kind.padEnd(18)} ${a.tool}  x  ${b.tool}: ${lo}..${hi - 1}`);
  }
console.log('blocks', used.length, 'overlapping pairs', pairs.length, 'rated x rated', rr, 'others without a development tool', re);
for (const p of pairs.sort()) console.log(p);

// the future: first point where each formula meets another
console.log('--- formulas');
const MOD = 2 ** 32;
const ev = (e: number) => [e * 1e6 + 10_000, e * 1e6 + 1_000_000] as const;
for (const e of [4, 26, 31, 99, 999, 1000, 1001, 1010, 1099, 4294, 4295, 5295]) {
  const [lo, hi] = ev(e);
  const hits: string[] = [];
  for (let n = 1; n <= 60; n++) {
    const a = 1e9 + n * 1e5, b = a + 1e5;
    if (lo % MOD < b && a < (lo % MOD) + (hi - lo)) hits.push('run ' + n);
  }
  console.log('event seed', e, 'seeds mod 2^32', lo % MOD, '..', (hi - 1) % MOD, hits.length ? 'meets ' + hits.slice(0, 3).join(', ') + (hits.length > 3 ? ` … ${hits.at(-1)} (${hits.length})` : '') : '');
}
// event 31..40 against season 31..40: never both near; season s against event s
for (const s of [4, 5, 6, 7]) {
  const field = s === 4 ? 79 : 79 + 8 * (s - 4);
  const n = ((field * (field - 1)) / 2) * 16;
  console.log(`season ${s} round robin, about ${field} decks x 16: ${s}000000..${s * 1e6 + n - 1}`, s * 1e6 + n > s * 1e6 + 10_000 ? `meets event ${s} rounds 1-${Math.floor(n / 10_000)} (archived, version 9)` : '', n > 600_000 ? 'MEETS ITS OWN SCREEN' : '');
}
let f = 2;
while (((f * (f - 1)) / 2) * 16 <= 600_000) f++;
console.log('season round robin reaches its own breed screen (600,000 games) at', f, 'decks at 16 games a pair; reaches 10,000 games (event round 1) at', Math.ceil((1 + Math.sqrt(1 + (8 * 10_000) / 16)) / 2), 'decks');
console.log('table scheme: round r block holds 1,000 tables (10,000/10); a round with over 1,000 tables (2,000 players) runs into the next round; round 90 runs into the top cut (900,000); cut round i 10,000 apart; cut round 10 = next event (1,024 slots)');
console.log('series: run number at which seeds pass 2^31:', Math.floor((2 ** 31 - 1e9) / 1e5), ' run at which run n meets event (1000 + n/10):  every 10 runs');
// keyed seeds: chance that an event-25-like match list of m matches has two with the same base
for (const m of [100, 1000, 2485, 10_000]) console.log('keyed bases: chance of any collision among', m, 'matches', (1 - Math.exp((-m * (m - 1)) / 2 / 99_999_989)).toFixed(5));
// chance that two Deck Lab runs (random base in 500,000..508,999) overlap in a confirmation of n seeds
for (const n of [140, 560, 1120, 5000]) console.log('two Lab runs, same generation, share held-out seeds when bases are within', n, ':', (1 - (1 - Math.min(1, n / 9000)) ** 2).toFixed(2));
// Matchup Lab: distinct seeds in an all-decks run
for (const [n, k] of [[10, 70], [40, 70], [40, 7], [100, 70]] as const) {
  const s = new Set<number>();
  for (let i = 0; i < n; i++) for (let q = 0; q < k; q++) s.add(10_000 + i * 7 + q + 1);
  console.log(`Matchup Lab ${k} opponents x ${n} games = ${n * k} games on ${s.size} distinct seeds`);
}
