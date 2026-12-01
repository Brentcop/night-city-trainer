// picks the changes of RULE.md from committed data (no game is played); writes changes.json
import fs from 'node:fs';
import os from 'node:os';
os.setPriority(os.constants.priority.PRIORITY_BELOW_NORMAL);
process.chdir(new URL('./copy/', import.meta.url).pathname.slice(1));
const B = new URL('./copy/', import.meta.url).href;
const { loadLibrary } = await import(B + 'scripts/lib-node.ts');
const { forgeSwaps } = await import(B + 'scripts/builder-moves.ts');
const { loadImpactTables } = await import(B + 'scripts/breed-data.ts');
const { listFingerprint, validateDeck, parseDeck } = await import(B + 'src/engine/deck.ts');
const split = await import(B + 'src/lib/colorSplit.ts');
const { applyCardChange } = await import(B + 'scripts/remeasure-run.ts');
const lib = loadLibrary();
const meta = lib.filter((d: any) => d.kind === 'meta');
const ratings = JSON.parse(fs.readFileSync('src/data/ratings.json', 'utf8'));
const t = loadImpactTables('hard');
console.log('impact', t.match, t.read);
const rows = ratings.decks.slice().sort((a: any, b: any) => b.rating - a.rating);
console.log('rating keys', Object.keys(ratings.decks[0]).join(','));
const combo = (d: any) => split.comboOf(d.deck.legends);
const cand: any[] = [];
for (const r of rows) {
  const d = lib.find((x: any) => x.file === r.file);
  if (!d || d.kind === 'meta') continue;
  const id = listFingerprint(d.deck);
  const f = `src/data/analysis/decks/${id}.json`;
  if (!fs.existsSync(f)) continue;
  cand.push({ d, id, pill: combo(d), rep: JSON.parse(fs.readFileSync(f, 'utf8')), r });
}
const picked: any[] = [];
for (let round = 0; picked.length < 8; round++) {
  const seen = new Set<string>();
  let any = false;
  for (const c of cand) {
    if (picked.length >= 8) break;
    if (picked.includes(c) || seen.has(c.pill)) continue;
    seen.add(c.pill);
    picked.push(c);
    any = true;
  }
  if (!any) break;
}
const parse = (base: string[], to: string[]) => {
  const left = [...to]; const cuts: string[] = [];
  for (const x of base) { const i = left.indexOf(x); if (i < 0) cuts.push(x); else left.splice(i, 1); }
  return { cut: cuts[0], add: left[0] };
};
const out: any = { decks: [], opponents: meta.map((m: any) => m.deck) };
picked.forEach((c, i) => {
  const all = forgeSwaps(c.d.deck, c.rep, t.impact, 100).map((m: any) => ({ ...m, ...parse(c.d.deck.main, m.deck.main) }));
  const chosen = [all[0]];
  for (const m of all) if (chosen.length < 3 && chosen.every((x) => x.cut !== m.cut && x.add !== m.add)) chosen.push(m);
  const ch: any[] = chosen.slice(0, 2).map((m: any) => ({ label: m.label, n: 1, main: m.deck.main }));
  const multi = (k: number) => {
    const ms = chosen.slice(0, k);
    const d = applyCardChange(c.d.deck, { cuts: ms.map((m: any) => m.cut), adds: ms.map((m: any) => m.add), legendCuts: [], legendAdds: [] });
    if (validateDeck({ ...d, sideboard: [] }).length) throw new Error('illegal ' + c.d.deck.name);
    ch.push({ label: ms.map((m: any) => m.label).join(' + '), n: ms.length, main: d.main });
  };
  if (i < 4) multi(2);
  else if (i < 6) multi(Math.min(3, chosen.length));
  out.decks.push({ name: c.d.deck.name, file: c.d.file, pill: c.pill, listId: c.id, seed0: 20_000_000 + 100_000 * i, deck: c.d.deck, changes: ch });
  console.log(i, c.d.deck.name, c.pill, ch.map((x) => `\n    [${x.n}] ${x.label}`).join(''));
});
fs.writeFileSync(new URL('./changes.json', import.meta.url), JSON.stringify(out));
// the pipeline check: the ledger's Medium one-card swaps whose base list the library (or archive) still holds
const led: any[] = [];
for (const f of fs.readdirSync('data/ledger')) {
  const id = f.replace('.jsonl', '');
  const lines = fs.readFileSync('data/ledger/' + f, 'utf8').trim().split('\n').map((l) => JSON.parse(l));
  const H = 'data/decks/custom/history/';
  const hist = fs.readdirSync(H).map((x) => { const p: any = parseDeck(fs.readFileSync(H + x, 'utf8')); return { file: x, deck: p.deck ?? p }; });
  const d: any = lib.find((x: any) => listFingerprint(x.deck) === id) ?? hist.find((x) => listFingerprint(x.deck) === id);
  const keys = [...new Set(lines.filter((l) => l.kind === 'heldout').map((l) => l.change + '|' + l.bot))];
  console.log(id, d?.deck.name ?? 'NOT IN LIBRARY', keys.length);
  if (!d) continue;
  const ch: any[] = [];
  for (const k of [...new Set(lines.filter((l) => l.kind === 'heldout').map((l) => l.change))] as string[]) {
    const cuts = [...k.matchAll(/ -main:(\S+)/g)].map((m) => m[1]);
    const adds = [...k.matchAll(/ \+main:(\S+)/g)].map((m) => m[1]);
    if (cuts.length !== 1 || adds.length !== 1) continue;
    const dd = applyCardChange(d.deck, { cuts, adds, legendCuts: [], legendAdds: [] });
    ch.push({ label: `-${cuts} +${adds}`, n: 1, main: dd.main });
  }
  if (ch.length) led.push({ name: d.deck.name, file: d.file, listId: id, seed0: 30_000_000 + 100_000 * led.length, deck: d.deck, changes: ch });
}
fs.writeFileSync(new URL('./changes-ledger.json', import.meta.url), JSON.stringify({ decks: led, opponents: out.opponents }));
console.log(led.map((x) => x.name + ' ' + x.changes.length));
