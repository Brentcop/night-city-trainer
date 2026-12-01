// Played measurements (Medium bot, one thread). arg 1: lab | botnoise | mirror ; arg 2: first deck index, arg 3: how many decks
import fs from 'node:fs';
import os from 'node:os';
import { pathToFileURL } from 'node:url';
const R = process.cwd().split(String.fromCharCode(92)).join('/') + '/';
const imp = (p: string) => import(pathToFileURL(R + p).href);
try { os.setPriority(19); } catch {}
const { Game } = await imp('src/engine/engine.ts');
const { makeTierBot } = await imp('src/ai/tiers.ts');
const { gameDeck } = await imp('src/lib/tournament.ts');
const names: string[] = [];
const decks: any[] = [];
const ev = JSON.parse(fs.readFileSync(R + 'public/tournaments/event-30.json', 'utf8'));
for (const [k, d] of Object.entries<any>(ev.decks)) {
  names.push(k);
  decks.push(gameDeck({ name: k, legends: d.legends, main: d.main }));
}
async function play(a: any, b: any, seed: number, first: 0 | 1, bsA = seed, bsB = seed + 7777) {
  const g = Game.create([a, b], [makeTierBot('medium', bsA), makeTierBot('medium', bsB)], { seed, first, log: false });
  const s = await g.run();
  return { s: s.winner === 0 ? 1 : s.winner === 1 ? 0 : 0.5, rng: s.rng, open: null as any };
}
const mode = process.argv[2];
const from = Number(process.argv[3] ?? 0);
const count = Number(process.argv[4] ?? 4);
const out: any[] = [];
const t0 = Date.now();
if (mode === 'lab') {
  // the Matchup Lab's seeds (src/ui/pages/Arena.tsx:102): deck A against every other deck, n games each
  const n = 20;
  for (let d = from; d < from + count; d++) {
    const opp = decks.map((_, i) => i).filter((i) => i !== d);
    for (let k = 0; k < opp.length; k++)
      for (let i = 0; i < n; i++) {
        const seed = 10_000 + i * 7 + (k + 1);
        const r = await play(decks[d], decks[opp[k]!], seed, (i % 2) as 0 | 1, seed, seed + 999);
        out.push([d, opp[k], seed, i % 2, r.s]);
      }
    console.error(d, (Date.now() - t0) / 1000);
  }
} else if (mode === 'botnoise') {
  // the same deal (decks, seed, seat) played with other bot seeds: how often the winner changes
  for (let k = 0; k < count; k++) {
    const a = (k * 13 + from) % decks.length;
    const b = (k * 29 + 7 + from) % decks.length;
    if (a === b) continue;
    const seed = 3_300_000_000 % 2 ** 31 + k;
    const rs = [];
    for (const s of [0, 1, 2, 3]) rs.push((await play(decks[a], decks[b], seed, (k % 2) as 0 | 1, s ? 500_000 + 1000003 * s + k * 7 : seed, s ? 900_000 + 2000003 * s + k * 11 : seed + 7777)).s);
    out.push([a, b, seed, k % 2, ...rs]);
  }
}
fs.writeFileSync(new URL(`./${mode}-${from}.json`, import.meta.url), JSON.stringify(out));
console.error('done', (Date.now() - t0) / 1000, 's', out.length);
