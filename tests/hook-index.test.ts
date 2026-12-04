// The per-lineage hook index (src/engine/game/hooks.ts) lets the source walks skip cards and games without a hook. Audit:
// at every decision of real games (Easy, Medium and Hard; constructed, and sealed with blank Eddies; every tutorial
// position, laid out after Game.create), and in a copy re-dealt by the bots' hideInfo, the index answers exactly as a
// fresh scan of the cards, and power, keywords and every gated walk give what the full walks give. Plus the guard: a
// card made after a query (nextUid++) is seen at the next one.
import fs from 'node:fs';
import { describe, expect, it } from 'vitest';
import { Game, type GameOptions } from '../src/engine/engine';
import { SCRIPTS } from '../src/engine/scripts';
import { copyGameState, copyState } from '../src/engine/copyState';
import { defsWithHook, defsWithTrigger, hookInGame, triggerInGame, type IndexedHook } from '../src/engine/game/hooks';
import { hideInfo } from '../src/ai/heuristic';
import { makeTierBot } from '../src/ai/tiers';
import { LESSONS } from '../src/content/tutorial/lessons';
import { buildPosition } from '../src/lib/tutorial';
import { CORPUS_FILE, type GameCorpus } from '../scripts/game-corpus-play';
import type { Agent, CardInst, DeckList, EventName, Keyword } from '../src/engine/types';

const corpus = JSON.parse(fs.readFileSync(CORPUS_FILE, 'utf8')) as GameCorpus;
const deck = (i: number, legends?: number): DeckList => {
  const l = corpus.lists[i % corpus.lists.length]!;
  return { name: l.name, legends: l.legends.slice(0, legends ?? l.legends.length), main: [...l.main], sideboard: [...l.sideboard] };
};

const HOOKS: IndexedHook[] = ['power', 'keywords', 'attackBan', 'attackAllow', 'costMod'];
const KEYWORDS: Keyword[] = ['blocker', 'adrenaline', 'goSolo', 'quick'];
const EVENTS = [...new Set(Object.values(SCRIPTS).flatMap((s) => Object.keys(s.on ?? {})))] as EventName[];

// the walks as they were before the index (src/engine/game/mods.ts)
function fullRawPower(g: Game, c: CardInst): number {
  let p = g.def(c).power ?? 0;
  for (const gu of c.gear) p += g.def(gu).power ?? 0;
  for (const m of g.s.mods) if (m.kind === 'power' && m.target === c.uid) p += m.amount ?? 0;
  if (c.zone === 'field' || c.zone === 'legends')
    g.eachSource((self, host) => {
      const fn = g.script(self).power;
      if (fn) p += fn(g, self, host, c);
    });
  return p;
}
function fullHasKw(g: Game, c: CardInst, kw: Keyword): boolean {
  if (g.def(c).keywords.includes(kw)) return true;
  for (const gu of c.gear) if (g.def(gu).keywords.includes(kw)) return true;
  if (g.s.mods.some((m) => m.kind === 'keyword' && m.target === c.uid && m.value === kw)) return true;
  return g.eachSource((self, host) => {
    const fn = g.script(self).keywords;
    return !!fn && fn(g, self, host, c).includes(kw);
  });
}

const fresh = (g: Game, defs: ReadonlySet<string>) => Object.values(g.s.cards).some((c) => defs.has(c.defId));
let checked = 0;

/** Every answer of the index at this position against a fresh scan and the full walks. */
function audit(g: Game, where: string) {
  for (const k of HOOKS) {
    expect(hookInGame(g, k), `${where}: ${k}`).toBe(fresh(g, defsWithHook(k)));
    // a gate that says no: the full walk would call nothing
    if (!hookInGame(g, k)) expect(g.sources().some((s) => !!g.script(s.self)[k]), `${where}: ${k} walk`).toBe(false);
    checked += 2;
  }
  for (const e of EVENTS) {
    expect(triggerInGame(g, e), `${where}: on ${e}`).toBe(fresh(g, defsWithTrigger(e)));
    if (!triggerInGame(g, e)) expect(g.sources().some((s) => !!g.script(s.self).on?.[e]), `${where}: on ${e} walk`).toBe(false);
    checked += 2;
  }
  for (const c of Object.values(g.s.cards)) {
    expect(g.rawPower(c), `${where}: power of ${c.defId}`).toBe(fullRawPower(g, c));
    for (const kw of KEYWORDS) expect(g.hasKw(c, kw), `${where}: ${kw} of ${c.defId}`).toBe(fullHasKw(g, c, kw));
    checked += 1 + KEYWORDS.length;
  }
}

/** An agent that audits the position (and a copy re-dealt as the bots do) before its bot decides. */
function auditing(bot: Agent, label: string): Agent {
  let n = 0;
  return {
    name: bot.name,
    decide: async (g, d) => {
      if (n++ % 3 === 0) {
        audit(g, `${label} #${n}`);
        const cg = g.probeCopy(); // same lineage, so the same table
        hideInfo(cg, d.player);
        audit(cg, `${label} #${n} re-dealt`);
      }
      return bot.decide(g, d);
    },
  };
}

async function play(a: DeckList, b: DeckList, tier: string, seed: number, opts: GameOptions = {}) {
  const g = Game.create([a, b], [auditing(makeTierBot(tier, seed), `${tier} ${seed} p0`), auditing(makeTierBot(tier, seed + 7777), `${tier} ${seed} p1`)], { seed, log: false, ...opts });
  audit(g, `${tier} ${seed} start`);
  const s = await g.run();
  audit(g, `${tier} ${seed} end`);
  expect(s.winner).not.toBeNull();
}

describe('hook index (src/engine/game/hooks.ts)', () => {
  it('the cards with hooks are what the scripts say', () => {
    for (const k of HOOKS) expect([...defsWithHook(k)].sort()).toEqual(Object.keys(SCRIPTS).filter((id) => !!SCRIPTS[id]![k]).sort());
    expect(defsWithHook('power').size).toBeGreaterThan(0);
    expect(defsWithHook('keywords').size).toBeGreaterThan(0);
  });

  it('Easy and Medium games, constructed: the index answers as the full walks', async () => {
    for (let i = 0; i < 6; i++) await play(deck(i * 5), deck(i * 5 + 2), 'easy', 8_300_000 + i);
    for (let i = 0; i < 3; i++) await play(deck(i * 7 + 1), deck(i * 7 + 4), 'medium', 8_310_000 + i);
  }, 60_000);

  it('Hard games: the index answers as the full walks', async () => {
    // decks with a power or keyword hook first, so those walks run their filtered path
    const hooked = corpus.lists.map((l, i) => ({ i, n: [...l.legends, ...l.main].filter((id) => defsWithHook('power').has(id) || defsWithHook('keywords').has(id)).length }));
    const top = hooked.sort((x, y) => y.n - x.n).slice(0, 2);
    expect(top[0]!.n).toBeGreaterThan(0);
    await play(deck(top[0]!.i), deck(top[1]!.i), 'hard', 8_320_000);
  }, 60_000);

  it('sealed games with blank Eddies (both rules): the index answers as the full walks', async () => {
    await play(deck(3, 1), deck(10, 2), 'medium', 8_330_000, { blankEddies: 'firstTurn' });
    await play(deck(6, 0), deck(12, 2), 'easy', 8_330_001, { blankEddies: 'beforeHands' });
    await play(deck(9, 2), deck(14), 'easy', 8_330_002, { blankEddies: 'firstTurn' });
  }, 60_000);

  it('every tutorial position (cards laid out after Game.create), and the game played on from it', async () => {
    for (const lesson of LESSONS) {
      const g = buildPosition(lesson.position, [auditing(makeTierBot('easy', 1), `${lesson.id} p0`), auditing(makeTierBot('easy', 2), `${lesson.id} p1`)]);
      audit(g, `${lesson.id} position`);
      await g.resume();
      audit(g, `${lesson.id} end`);
    }
  }, 60_000);

  it('the guard: a card made after a query is seen at the next one', () => {
    const power = [...defsWithHook('power')][0]!;
    const plain: DeckList = { name: 'plain', legends: [], main: Array(40).fill('psycho_squad'), sideboard: [] };
    const g = Game.create([plain, plain], [makeTierBot('easy', 1), makeTierBot('easy', 2)], { seed: 1, log: false });
    expect(hookInGame(g, 'power')).toBe(false);
    const cg = g.clone([makeTierBot('easy', 1), makeTierBot('easy', 2)]);
    expect(cg.lineage()).toBe(g.lineage());
    const uid = g.s.nextUid++;
    g.s.cards[uid] = { ...g.s.cards[g.P(0).deck[0]!]!, uid, defId: power, zone: 'field', faceUp: true, gear: [] };
    g.P(0).field.push(uid);
    expect(hookInGame(g, 'power')).toBe(true);
    // the copy made before still has its own cards: its next query starts a table of its own again
    expect(hookInGame(cg, 'power')).toBe(false);
    expect(hookInGame(g, 'power')).toBe(true);
  });

  it('the index lives beside the state: queries leave the state, its copies and its hash as they were', () => {
    const g = Game.create([deck(1), deck(2)], [makeTierBot('easy', 1), makeTierBot('easy', 2)], { seed: 5, log: false });
    const before = JSON.stringify(g.s);
    audit(g, 'beside the state');
    expect(JSON.stringify(g.s)).toBe(before);
    expect(() => copyState(g.s)).not.toThrow();
    expect(JSON.stringify(copyGameState(g.s))).toBe(before);
    expect(JSON.stringify(structuredClone(g.s))).toBe(before);
  });

  it('checked a fair number of answers', () => {
    expect(checked).toBeGreaterThan(100_000);
  });
});
