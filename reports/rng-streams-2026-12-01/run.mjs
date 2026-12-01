// node run.mjs <arm> <bot> <slots> <out.json> [changes.json]   plays every base list and change of changes.json, 8 threads
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { Worker } from 'node:worker_threads'; import { buildSync } from 'esbuild';
os.setPriority(os.constants.priority.PRIORITY_BELOW_NORMAL);
const [arm, bot, slotsS, outFile, chFile = 'changes.json'] = process.argv.slice(2); const SLOTS = +slotsS;
const HERE = path.dirname(new URL(import.meta.url).pathname.slice(1));
fs.copyFileSync(`${HERE}/entry.ts`, `${HERE}/${arm}/entry.ts`);
const bundle = `${HERE}/build/${arm}-${process.pid}.mjs`;
buildSync({ entryPoints: [`${HERE}/${arm}/entry.ts`], bundle: true, platform: 'node', format: 'esm', outfile: bundle, logLevel: 'error', loader: { '.txt': 'text' } });
const C = JSON.parse(fs.readFileSync(`${HERE}/${chFile}`, 'utf8'));
const decks = [...C.opponents]; const nOpp = decks.length; const lists = [];
C.decks.forEach((d, di) => { lists.push({ di, ci: -1, a: decks.push(d.deck) - 1, seed0: d.seed0 }); d.changes.forEach((c, ci) => lists.push({ di, ci, a: decks.push({ ...d.deck, main: c.main }) - 1, seed0: d.seed0 })); });
const BLOCK = 14; const chunks = [];
for (let s = 0; s < SLOTS; s += BLOCK) for (let l = 0; l < lists.length; l++) chunks.push({ l, s });
const W = lists.map(() => new Uint8Array(SLOTS).fill(9)); const T = lists.map(() => new Uint8Array(SLOTS));
const t0 = Date.now(); let next = 0, done = 0, games = 0, busy = 0;
const save = (complete) => fs.writeFileSync(`${HERE}/${outFile}`, JSON.stringify({ arm, bot, slots: SLOTS, complete, games, busyMs: busy, wallMs: Date.now() - t0, lists: lists.map((x, i) => ({ di: x.di, ci: x.ci, w: Buffer.from(W[i]).toString('hex').replace(/0(.)/g, '$1'), t: Buffer.from(T[i]).toString('base64') })) }));
await new Promise((res, rej) => {
  for (let k = 0; k < 8; k++) {
    const w = new Worker(bundle); w.postMessage({ decks });
    const give = () => { if (next >= chunks.length) return w.terminate(); const id = next++; const { l, s } = chunks[id];
      const jobs = []; for (let i = s; i < Math.min(SLOTS, s + BLOCK); i++) jobs.push({ a: lists[l].a, b: i % nOpp, seed: lists[l].seed0 + i, first: Math.floor(i / nOpp) % 2 });
      w.postMessage({ id, jobs, bot }); };
    w.on('message', (m) => { const { l, s } = chunks[m.id]; m.out.forEach(([win, t], i) => { W[l][s + i] = win; T[l][s + i] = t; }); games += m.out.length; busy += m.ms; if (++done % 600 === 0) { save(false); console.log(arm, bot, games, ((Date.now() - t0) / 1000).toFixed(0) + 's'); } if (done === chunks.length) res(); give(); });
    w.on('error', rej); give();
  }
});
save(true); fs.rmSync(bundle); console.log(arm, bot, 'done', games, 'games', ((Date.now() - t0) / 1000).toFixed(1) + 's', (games / ((Date.now() - t0) / 1000)).toFixed(1) + '/s');
