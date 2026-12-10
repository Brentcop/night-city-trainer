// Research runner (2026-12-09): an option of the Hard bot against a base bot in paired duplicate best-of-three matches,
// with a match memory carried between the games of each match (src/ai/matchMemory.ts). Opt-in research; adopts nothing.
//   npx tsx scripts/match-memory.ts --arm '<spec>' [--base '<spec>'] --seed N [--per 1] [--per-trio 2] [--shard i/n] --out <file.jsonl> [--force]
//   npx tsx scripts/match-memory.ts --report <file.jsonl> [<file.jsonl> ...]
// A spec is `cpf` (the base: Hard with the round-2 weights engineGear 10, engineCall 20, heldTrick 10, valueFix 1,
// planFix 1, sellState 3, payEngine and freeCallFirst), `cpf+{json}` (that, then the JSON's keys), or any config
// scripts/botcheck.ts takes (`hard`, `hard+{json}`, a JSON AgentSpec).
// The field: the `--per-trio` best-rated lists (src/data/ratings.json) of each of the six main colour trios (RRG, RGG,
// BBG, RYY, RRY, RRB), every unordered pairing, `--per` deals each. Deal k has the seeds seed + 10k + game index. Each
// deal is played twice with the same seeds: the arm piloting the first list against the base, then the base piloting it
// against the arm. Bo3 as the tournaments play it (src/lib/eventFormats.ts firstPlayer: game 1 a coin flip from the
// deal's seed, then the loser goes first). Every game is traced (GameOptions.trace, which records and changes nothing in
// play); after each game the runner adds what each seat saw of its rival's cards to that seat's memory
// (observeGame: public events and public zones only) and gives the next game's bots their own seat's memory. A bot
// without memSeen / memCounter / memSold ignores it, so in game 1 (no memory) the two bots of a memory arm play alike, and game 1 is
// then played once per deal and shared by its two matches (same code, same seed, same game).
// Observe-only, in every game 2-3: how much weight a few candidate priors (CALIB) put on the rival's true hand against its
// unseen pool, read by the runner from the true state at each seat's first decision of a turn (no bot reads it).
// --shard i/n: play only the deals with k % n = i (run n processes for n threads). --out: one JSON line per deal;
//   refuses to overwrite without --force.
// --report: pools the files and prints the arm's match win rate (pair score = the arm's match wins in the deal's two
//   matches, halved), its game win rate in games 1 and in games 2-3, with 95% intervals by deal (games 2-3 as a ratio
//   with a deal-clustered standard error), and the arm's decide time per game against the base's.
import fs from 'node:fs';
import { bool, cli, int, str } from './lib-node';
import { loadLibrary } from './lib-node';
import { fromSpec, TIER_SPECS, VARIANT_SPECS, type AgentSpec } from './agent-spec';
import { parseConfig } from './deck-sensitivity-run';
import { Game } from '../src/engine/engine';
import type { Agent, DeckList, PlayerId } from '../src/engine/types';
import { firstPlayer, gameDeck } from '../src/lib/tournament';
import { comboOf } from '../src/lib/colorSplit';
import { emptyMemory, memoryPrior, observeGame, type MatchMemory } from '../src/ai/matchMemory';
import ratings from '../src/data/ratings.json';

const MAIN_TRIOS = ['RRG', 'RGG', 'BBG', 'RYY', 'RRY', 'RRB'] as const;
const CPF: AgentSpec = {
  ...TIER_SPECS.hard,
  weights: { engineGear: 10, engineCall: 20, heldTrick: 10, valueFix: 1, planFix: 1, sellState: 3 },
  payEngine: true,
  freeCallFirst: true,
};

const { values: V, positionals } = cli(import.meta.url, {
  arm: str(),
  base: str('cpf'),
  seed: int(undefined, { min: 0 }),
  per: int(1, { min: 1 }),
  'per-trio': int(2, { min: 1, max: 10 }),
  shard: str('0/1', (v) => (/^\d+\/\d+$/.test(v) && +v.split('/')[0] < +v.split('/')[1] ? undefined : 'i/n with 0 ≤ i < n')),
  out: str(),
  force: bool(),
  report: bool(),
}, { maxPositionals: 1000 });

function spec(text: string): AgentSpec {
  const t = text.trim();
  if (t === 'cpf') return { ...CPF };
  const plus = t.match(/^cpf\s*\+\s*(\{.*\})$/s);
  if (plus) return { ...CPF, ...JSON.parse(plus[1]!) };
  const c = parseConfig(t);
  return 'spec' in c ? c.spec : { ...{ ...TIER_SPECS, ...VARIANT_SPECS }[c.bot as 'hard']! };
}

interface GameRec {
  first: 0 | 1;
  winner: 0 | 1 | 'tie' | null;
  turns: number;
}
interface MatchRec {
  /** the seat the arm piloted (seat 0 = the deal's first list) */
  armSeat: PlayerId;
  games: GameRec[];
  /** decide time, ms, of the arm's and the base's seat over the match */
  armMs: number;
  baseMs: number;
  /**
   * Observe-only (the runner reads the true state; no bot does): in games 2-3, at each seat's first main-phase decision of
   * a turn, how much weight each candidate prior (CALIB) puts on the rival's true hand against its whole unseen pool
   * (mean weight of the hand's cards over the pool's; 1 = no better than uniform). Summed log-lift and count.
   */
  calib: Record<string, [number, number]>;
}
interface DealRec {
  k: number;
  x: string;
  y: string;
  seed: number;
  m: [MatchRec, MatchRec];
}

/** Candidate priors measured observe-only in every game 2-3: [memSeen, memCounter, memSold]. */
const CALIB: Record<string, [number, number, number]> = {
  seen3: [3, 0, 0],
  'seen-0.3': [-0.3, 0, 0],
  'seen-0.6': [-0.6, 0, 0],
  ctr6: [0, 6, 0],
  'sold+1': [0, 0, 1],
  'sold-0.3': [0, 0, -0.3],
  'sold-0.5': [0, 0, -0.5],
  'sold-0.8': [0, 0, -0.8],
  'sold-0.5seen-0.3': [-0.3, 0, -0.5],
};

/** log(mean prior weight of the rival's true unknown hand / mean over its unseen pool) from `v`'s seat; null with no unknown card in hand. */
function logLift(g: Game, v: PlayerId, prior: Record<string, number> | null): number | null {
  const R = g.P((1 - v) as PlayerId);
  const shown = R.shown ?? [];
  const hand = R.hand.filter((u) => !shown.includes(u));
  if (!hand.length) return null;
  const w = (u: number) => prior?.[g.c(u).defId] ?? 1;
  const mean = (xs: number[]) => xs.reduce((a, u) => a + w(u), 0) / xs.length;
  return Math.log(mean(hand) / mean([...hand, ...R.deck]));
}

/** Count the time an agent spends deciding, without wrapping it (a wrapper would hide its own fields, e.g. choosesPayment). */
function timed(a: Agent, acc: { ms: number }, onTurn?: (g: Game, p: PlayerId) => void): Agent {
  const inner = a.decide.bind(a);
  let lastTurn = -1;
  a.decide = async (g, d) => {
    if (onTurn && d.kind === 'action' && g.s.turn !== lastTurn) {
      lastTurn = g.s.turn;
      onTurn(g, d.player);
    }
    const t0 = performance.now();
    const r = await inner(g, d);
    acc.ms += performance.now() - t0;
    return r;
  };
  return a;
}

/** A played game 1 and what each seat saw in it: the second match of a deal reuses it when the two bots play game 1 alike. */
interface Game1 {
  rec: GameRec;
  mem: [MatchMemory, MatchMemory];
  ms: [number, number];
}

async function playMatch(x: DeckList, y: DeckList, seedBase: number, armSeat: PlayerId, arm: AgentSpec, base: AgentSpec, reuse?: Game1): Promise<{ m: MatchRec; g1: Game1 }> {
  const mem: [MatchMemory, MatchMemory] = [emptyMemory(), emptyMemory()];
  const games: GameRec[] = [];
  const wins = [0, 0];
  const t = [{ ms: 0 }, { ms: 0 }];
  const calib: Record<string, [number, number]> = {};
  let g1: Game1 | undefined = reuse;
  if (reuse) {
    games.push(reuse.rec);
    if (reuse.rec.winner === 0 || reuse.rec.winner === 1) wins[reuse.rec.winner]++;
    [mem[0], mem[1]] = reuse.mem;
    t[0].ms += reuse.ms[0];
    t[1].ms += reuse.ms[1];
  }
  for (let gi = games.length; gi < 3 && wins[0] < 2 && wins[1] < 2; gi++) {
    const prev = games[gi - 1];
    const first = firstPlayer({ gi, prev: prev && prev.winner !== null ? { first: prev.first, winner: prev.winner } : undefined, seedBase });
    const seed = seedBase + gi;
    const specOf = (seat: PlayerId) => (seat === armSeat ? arm : base);
    const priors = mem.map((m) => Object.entries(CALIB).map(([k, [a, b, c]]) => [k, memoryPrior(m, a, b, c)] as const));
    const onTurn =
      gi > 0
        ? (g: Game, p: PlayerId) => {
            for (const [k, pr] of priors[p]!) {
              const l = logLift(g, p, pr);
              if (l === null) continue;
              const c = (calib[k] ??= [0, 0]);
              c[0] += l;
              c[1]++;
            }
          }
        : undefined;
    const A = timed(fromSpec(specOf(0), seed, gi > 0 ? mem[0] : null), t[0], onTurn);
    const B = timed(fromSpec(specOf(1), seed + 7777, gi > 0 ? mem[1] : null), t[1], onTurn);
    const g = Game.create([x, y], [A, B], { seed, first, log: false, trace: true });
    const s = await g.run();
    games.push({ first, winner: s.winner, turns: s.turn });
    if (s.winner === 0 || s.winner === 1) wins[s.winner]++;
    mem[0] = observeGame(s, 0, mem[0]);
    mem[1] = observeGame(s, 1, mem[1]);
    if (gi === 0) g1 = { rec: games[0]!, mem: [mem[0], mem[1]], ms: [t[0].ms, t[1].ms] };
  }
  return { m: { armSeat, games, armMs: t[armSeat].ms, baseMs: t[1 - armSeat].ms, calib }, g1: g1! };
}

/** Do the two bots play game 1 alike (the arm differs from the base only in what it does with a match memory)? */
const sameGame1 = (arm: AgentSpec, base: AgentSpec) => {
  const { memSeen: _a, memCounter: _b, memSold: _c, ...rest } = arm;
  return JSON.stringify(rest) === JSON.stringify(base);
};

function field(perTrio: number) {
  const lib = loadLibrary();
  const byFile = new Map(lib.map((d) => [d.file, d]));
  const out: { file: string; deck: DeckList }[] = [];
  for (const trio of MAIN_TRIOS) {
    const rows = (ratings as { decks: { file: string; rating: number }[] }).decks
      .filter((r) => byFile.has(r.file) && comboOf(byFile.get(r.file)!.deck.legends) === trio)
      .sort((a, b) => b.rating - a.rating || (a.file < b.file ? -1 : 1))
      .slice(0, perTrio);
    for (const r of rows) out.push({ file: r.file, deck: gameDeck({ ...byFile.get(r.file)!.deck, name: r.file }) });
  }
  return out;
}

// ---------------------------------------------------------------- report

const z = 1.96;
const pct = (x: number) => (100 * x).toFixed(1);
function meanCi(xs: number[]) {
  const n = xs.length;
  const m = xs.reduce((a, b) => a + b, 0) / n;
  const sd = Math.sqrt(xs.reduce((a, b) => a + (b - m) ** 2, 0) / Math.max(1, n - 1));
  return { m, lo: m - (z * sd) / Math.sqrt(n), hi: m + (z * sd) / Math.sqrt(n), n };
}
/** Σw / Σn with a deal-clustered standard error. */
function ratioCi(parts: { w: number; n: number }[]) {
  const P = parts.filter((p) => p.n > 0);
  const W = P.reduce((a, p) => a + p.w, 0);
  const N = P.reduce((a, p) => a + p.n, 0);
  const r = W / N;
  const k = P.length;
  const se = Math.sqrt((P.reduce((a, p) => a + (p.w - r * p.n) ** 2, 0) * k) / Math.max(1, k - 1)) / N;
  return { m: r, lo: r - z * se, hi: r + z * se, n: N, deals: k };
}
const gameScore = (g: GameRec, seat: PlayerId) => (g.winner === 'tie' || g.winner === null ? 0.5 : g.winner === seat ? 1 : 0);
function matchScore(m: MatchRec) {
  let a = 0;
  let b = 0;
  for (const g of m.games) {
    a += gameScore(g, m.armSeat);
    b += 1 - gameScore(g, m.armSeat);
  }
  return a > b ? 1 : a < b ? 0 : 0.5;
}

function report(files: string[]) {
  const deals: DealRec[] = [];
  for (const f of files) for (const line of fs.readFileSync(f, 'utf8').split('\n')) if (line.trim()) deals.push(JSON.parse(line));
  const seen = new Set<string>();
  const uniq = deals.filter((d) => (seen.has(`${d.seed}`) ? false : (seen.add(`${d.seed}`), true)));
  if (uniq.length !== deals.length) console.log(`note: ${deals.length - uniq.length} repeated deals dropped`);
  const match = meanCi(uniq.map((d) => (matchScore(d.m[0]) + matchScore(d.m[1])) / 2));
  const late = ratioCi(uniq.map((d) => ({ w: d.m.reduce((a, m) => a + m.games.slice(1).reduce((s, g) => s + gameScore(g, m.armSeat), 0), 0), n: d.m.reduce((a, m) => a + m.games.length - 1, 0) })));
  const g1 = meanCi(uniq.map((d) => (gameScore(d.m[0].games[0], d.m[0].armSeat) + gameScore(d.m[1].games[0], d.m[1].armSeat)) / 2));
  const armMs = uniq.reduce((a, d) => a + d.m[0].armMs + d.m[1].armMs, 0);
  const baseMs = uniq.reduce((a, d) => a + d.m[0].baseMs + d.m[1].baseMs, 0);
  const nGames = uniq.reduce((a, d) => a + d.m[0].games.length + d.m[1].games.length, 0);
  const split = uniq.filter((d) => matchScore(d.m[0]) + matchScore(d.m[1]) === 1).length;
  console.log(`deals ${uniq.length} (${2 * uniq.length} matches, ${nGames} games; ${split} deals split)`);
  console.log(`match win rate   ${pct(match.m)}% [${pct(match.lo)}, ${pct(match.hi)}]`);
  console.log(`games 2-3        ${pct(late.m)}% [${pct(late.lo)}, ${pct(late.hi)}] over ${late.n} games`);
  console.log(`game 1           ${pct(g1.m)}% [${pct(g1.lo)}, ${pct(g1.hi)}]`);
  const cal: Record<string, [number, number]> = {};
  for (const d of uniq) for (const m of d.m) for (const [k, [a, n]] of Object.entries(m.calib ?? {})) ((cal[k] ??= [0, 0])[0] += a), (cal[k]![1] += n);
  const calText = Object.entries(cal).map(([k, [a, n]]) => `${k} ×${Math.exp(a / n).toFixed(3)}`).join(', ');
  if (calText) console.log(`prior lift       ${calText} (mean weight on the rival's true hand over its unseen pool, geometric mean over ${Object.values(cal)[0]![1]} turns; 1 = uniform)`);
  console.log(`decide time      arm ${(armMs / nGames / 1000).toFixed(3)} s a game, base ${(baseMs / nGames / 1000).toFixed(3)} s (×${(armMs / baseMs).toFixed(2)})`);
}

// ---------------------------------------------------------------- main

if (V.report) {
  if (!positionals.length) {
    console.error('error: --report needs the result files\nRun with --help for usage.');
    process.exit(2);
  }
  report(positionals);
} else if (positionals.length) {
  console.error(`error: unexpected argument "${positionals[0]}" (files are read only with --report)\nRun with --help for usage.`);
  process.exit(2);
} else {
  if (V.arm === undefined || V.seed === undefined || V.out === undefined) {
    console.error('error: --arm, --seed and --out are needed (or --report <files>)\nRun with --help for usage.');
    process.exit(2);
  }
  let arm: AgentSpec;
  let base: AgentSpec;
  try {
    arm = spec(V.arm);
    base = spec(V.base);
  } catch (e) {
    console.error(`error: ${(e as Error).message}`);
    process.exit(2);
  }
  if (fs.existsSync(V.out) && !V.force) {
    console.error(`error: ${V.out} exists; pass --force to overwrite`);
    process.exit(2);
  }
  const [si, sn] = V.shard.split('/').map(Number) as [number, number];
  const F = field(V['per-trio']);
  const jobs: { k: number; i: number; j: number }[] = [];
  let k = 0;
  for (let i = 0; i < F.length; i++) for (let j = i + 1; j < F.length; j++) for (let r = 0; r < V.per; r++) jobs.push({ k: k++, i, j });
  const mine = jobs.filter((x) => x.k % sn === si);
  // game 1 played once per deal when the arm is the base plus a memory option (same code, same seed, same game)
  const share = sameGame1(arm, base);
  if (share) console.error('game 1 is shared by the two matches of a deal');
  fs.writeFileSync(V.out, '');
  const t0 = Date.now();
  let done = 0;
  for (const { k: dk, i, j } of mine) {
    const seed = V.seed + 10 * dk;
    const r0 = await playMatch(F[i]!.deck, F[j]!.deck, seed, 0, arm, base);
    const r1 = await playMatch(F[i]!.deck, F[j]!.deck, seed, 1, arm, base, share ? r0.g1 : undefined);
    const rec: DealRec = { k: dk, x: F[i]!.file, y: F[j]!.file, seed, m: [r0.m, r1.m] };
    fs.appendFileSync(V.out, JSON.stringify(rec) + '\n');
    done++;
    if (done % 10 === 0) process.stderr.write(`  ${done}/${mine.length} deals, ${((Date.now() - t0) / 1000).toFixed(0)} s\n`);
  }
  process.stderr.write(`done: ${done} deals in ${((Date.now() - t0) / 1000).toFixed(0)} s\n`);
}
