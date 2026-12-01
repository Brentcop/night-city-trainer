// node analyze.mjs <out.json> <changes.json> <old arm file> <new arm file...>: the estimate of RULE.md
import fs from 'node:fs';
import os from 'node:os';
os.setPriority(os.constants.priority.PRIORITY_BELOW_NORMAL);
const [out, ch, ...files] = process.argv.slice(2);
const C = JSON.parse(fs.readFileSync(ch, 'utf8'));
const B = 2000;
const arms = files.map((f) => JSON.parse(fs.readFileSync(f, 'utf8')));
// whole double rounds every arm has finished
let n = Math.min(...arms.map((a) => a.slots));
for (const a of arms) for (const l of a.lists) { const i = l.w.indexOf('9'); if (i >= 0) n = Math.min(n, Math.floor(i / 14) * 14); }
const changes = arms[0].lists.map((l, i) => ({ ...l, i })).filter((l) => l.ci >= 0).map((l) => ({ li: l.i, di: l.di, base: arms[0].lists.findIndex((x) => x.di === l.di && x.ci < 0), n: C.decks[l.di].changes[l.ci].n, label: C.decks[l.di].changes[l.ci].label, deck: C.decks[l.di].name }));
const score = (c) => (c === '0' ? 1 : c === '1' ? 0 : 0.5);
const data = arms.map((a) => {
  const S = a.lists.map((l) => Float64Array.from([...l.w.slice(0, n)].map(score)));
  const T = a.lists.map((l) => Buffer.from(l.t, 'base64').subarray(0, n));
  const D = changes.map((c) => Float64Array.from(S[c.li], (x, k) => x - S[c.base][k]));
  return { a, S, T, D };
});
const bases = [...new Set(changes.map((c) => c.base))];
const first = Array.from({ length: n }, (_, k) => Math.floor(k / C.opponents.length) % 2);
const stat = (d, w) => { let m = 0, q = 0; for (let k = 0; k < n; k++) { const x = w ? w[k] * d[k] : d[k]; m += x; q += x * d[k]; } m /= n; return { m, v: (q / n - m * m) * (n / (n - 1)) }; };
const mean = (xs) => xs.reduce((s, x) => s + x, 0) / xs.length;
const groups = { pooled: changes.map((_, i) => i), oneCard: changes.map((_, i) => i).filter((i) => changes[i].n === 1), larger: changes.map((_, i) => i).filter((i) => changes[i].n > 1) };
const point = data.map((x) => x.D.map((d) => stat(d)));
let seed = 12345;
const rnd = () => { let t = (seed = (seed + 0x6d2b79f5) | 0); t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const nDecks = C.decks.length;
const firstWin = (S, w) => { let s = 0; for (let k = 0; k < n; k++) s += (w ? w[k] : 1) * (first[k] === 0 ? S[k] : 1 - S[k]); return s / n; };
const boot = [];
for (let b = 0; b < B; b++) {
  const W = Array.from({ length: nDecks }, () => { const w = new Uint8Array(n); for (let k = 0; k < n; k++) w[Math.floor(rnd() * n)]++; return w; });
  boot.push(data.map((x) => ({
    c: x.D.map((d, i) => stat(d, W[changes[i].di])),
    base: mean(bases.map((bi) => { const w = W[x.a.lists[bi].di]; let s = 0; for (let k = 0; k < n; k++) s += w[k] * x.S[bi][k]; return s / n; })),
    first: mean(bases.map((bi) => firstWin(x.S[bi], W[x.a.lists[bi].di]))),
  })));
}
const q = (xs, p) => { const s = [...xs].sort((a, b) => a - b); return s[Math.min(s.length - 1, Math.floor(p * s.length))]; };
const sdOf = (xs) => { const m = mean(xs); return Math.sqrt(mean(xs.map((x) => (x - m) ** 2))); };
const chiP = (x, k) => { const z = ((x / k) ** (1 / 3) - (1 - 2 / (9 * k))) / Math.sqrt(2 / (9 * k)); const t = 1 / (1 + 0.2316419 * Math.abs(z)); const p = 0.39894228 * Math.exp(-z * z / 2) * t * (0.31938153 + t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429)))); return z > 0 ? p : 1 - p; };
const solve = (M, y) => { const k = y.length; const A = M.map((r, i) => [...r, y[i]]); for (let i = 0; i < k; i++) { let p = i; for (let j = i; j < k; j++) if (Math.abs(A[j][i]) > Math.abs(A[p][i])) p = j; [A[i], A[p]] = [A[p], A[i]]; for (let j = 0; j < k; j++) if (j !== i) { const f = A[j][i] / A[i][i]; for (let c = i; c <= k; c++) A[j][c] -= f * A[i][c]; } } return A.map((r, i) => r[k] / r[i]); };
const res = { changesFile: ch, slots: n, pairs: n * changes.length, arms: [] };
data.forEach((x, ai) => {
  const r = { arm: x.a.arm, bot: x.a.bot, gamesPerSecond: +(x.a.games / (x.a.wallMs / 1000)).toFixed(1), msPerGame: +(x.a.busyMs / x.a.games).toFixed(2) };
  for (const [g, ix] of Object.entries(groups)) {
    if (!ix.length) continue;
    const v = mean(ix.map((i) => point[ai][i].v));
    const v0 = mean(ix.map((i) => point[0][i].v));
    const rb = boot.map((b) => mean(ix.map((i) => b[ai].c[i].v)) / mean(ix.map((i) => b[0].c[i].v)));
    r[g] = { variance: +v.toFixed(5), sd: +Math.sqrt(v).toFixed(4), ratio: +(v / v0).toFixed(4), ci: [+q(rb, 0.025).toFixed(4), +q(rb, 0.975).toFixed(4)], se: +sdOf(rb).toFixed(4) };
  }
  r.differ = +mean(x.D.map((d) => d.filter((y) => y !== 0).length / n)).toFixed(4);
  r.differOneCard = +mean(groups.oneCard.map((i) => x.D[i].filter((y) => y !== 0).length / n)).toFixed(4);
  r.courseDiffers = +mean(changes.map((c, i) => { let s = 0; for (let k = 0; k < n; k++) if (x.D[i][k] !== 0 || x.T[c.li][k] !== x.T[c.base][k]) s++; return s / n; })).toFixed(4);
  r.baseWr = +mean(bases.map((b) => mean([...x.S[b]]))).toFixed(4);
  r.firstWr = +mean(bases.map((b) => firstWin(x.S[b]))).toFixed(4);
  r.turns = +mean(x.T.map((t) => mean([...t]))).toFixed(3);
  r.meanEffect = +mean(point[ai].map((p) => p.m)).toFixed(5);
  r.meanEffectSe = +sdOf(boot.map((b) => mean(b[ai].c.map((c) => c.m)))).toFixed(5);
  r.effects = point[ai].map((p) => +(100 * p.m).toFixed(2));
  r.sds = point[ai].map((p) => +Math.sqrt(p.v).toFixed(3));
  if (ai > 0) {
    const db = r.baseWr - res.arms[0].baseWr;
    const sb = sdOf(boot.map((b) => b[ai].base - b[0].base));
    const df = r.firstWr - res.arms[0].firstWr;
    const sf = sdOf(boot.map((b) => b[ai].first - b[0].first));
    r.baseWrDiff = { pp: +(100 * db).toFixed(2), z: +(db / sb).toFixed(2) };
    r.firstWrDiff = { pp: +(100 * df).toFixed(2), z: +(df / sf).toFixed(2) };
    // new - old effects, with the bootstrap covariance within a deck
    let chi = 0;
    for (let d = 0; d < nDecks; d++) {
      const ix = changes.map((c, i) => i).filter((i) => changes[i].di === d);
      if (!ix.length) continue;
      const y = ix.map((i) => point[ai][i].m - point[0][i].m);
      const draws = boot.map((b) => ix.map((i) => b[ai].c[i].m - b[0].c[i].m));
      const mu = ix.map((_, k) => mean(draws.map((r2) => r2[k])));
      const M = ix.map((_, k) => ix.map((_, l) => mean(draws.map((r2) => (r2[k] - mu[k]) * (r2[l] - mu[l])))));
      const s = solve(M, y);
      chi += y.reduce((t, v, k) => t + v * s[k], 0);
    }
    r.effectsAgree = { chi2: +chi.toFixed(1), df: changes.length, p: +chiP(chi, changes.length).toFixed(4) };
    r.corrWithOld = undefined;
  }
  res.arms.push(r);
});
res.changes = changes.map((c, i) => ({ deck: c.deck, n: c.n, label: c.label, sd: data.map((_, a) => +Math.sqrt(point[a][i].v).toFixed(3)), effect: data.map((_, a) => +(100 * point[a][i].m).toFixed(2)), ratio: data.map((_, a) => +(point[a][i].v / point[0][i].v).toFixed(3)) }));
fs.writeFileSync(out, JSON.stringify(res, null, 1));
for (const r of res.arms) console.log(r.arm, r.bot, 'sd', r.pooled.sd, 'ratio', r.pooled.ratio, r.pooled.ci.join('–'), 'se', r.pooled.se, '| one', r.oneCard?.ratio, r.oneCard?.ci.join('–'), '| larger', r.larger?.ratio, r.larger?.ci.join('–'), '| differ', r.differ, r.differOneCard, 'course', r.courseDiffers, '| base', r.baseWr, 'first', r.firstWr, 'turns', r.turns, 'eff', r.meanEffect, '±', r.meanEffectSe, '| ms', r.msPerGame, JSON.stringify(r.baseWrDiff ?? ''), JSON.stringify(r.firstWrDiff ?? ''), JSON.stringify(r.effectsAgree ?? ''));
console.log('pairs', res.pairs, 'slots', n);
