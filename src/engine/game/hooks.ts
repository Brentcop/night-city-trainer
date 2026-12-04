// Which card definitions have each script hook, and whether a game holds any of them: lets a walk over the active
// sources (power and keywords in game/mods.ts, the attack restrictions and permissions in game/combat.ts, cost
// modifiers in game/economy.ts, event triggers in game/pending.ts) be skipped when no card of the game has that hook,
// which is most games for most hooks (4 cards have a `power` hook, 1 a `keywords` hook). Same answers, fewer calls.
//
// The invariant it rests on: the multiset of card definitions (defIds) a game holds never changes once play starts. No
// card is made or destroyed, and the bots' hidden-information re-deal (hideInfo in src/ai/heuristic.ts) only permutes
// defIds among a seat's cards, blank Eddies included. A game and every copy clone() / probeCopy() make of it share a
// lineage (Game.lineage), so they share one table, kept beside the state in a WeakMap, never in it (state stays plain
// data).
//
// The guard: a table records the state's `nextUid` when it was made and every query compares it (one read). Every card
// is made with `nextUid++` (Game.create; the tutorial's buildPosition, src/lib/tutorial.ts, which lays a position out
// after create; the tests' helpers), so a card added after a query has run makes the next query start a new table
// instead of answering for the old set of cards. A defId rewritten to another card's (only tests do that, never the
// game) is not seen by the guard; the power and keyword walks still check each source's own definition, so a stale
// table can only make a walk skip a hook that no card had when the table was made. Make cards with `nextUid++`.
import type { Game } from '../engine';
import { SCRIPTS } from '../scripts';
import type { EventName } from '../types';

/** The hooks whose source walks are indexed (the `CardScript` fields of the same names; `on` is per event, below). */
export type IndexedHook = 'power' | 'keywords' | 'attackBan' | 'attackAllow' | 'costMod';

const DEFS = new Map<IndexedHook, ReadonlySet<string>>();
const ON_DEFS = new Map<string, ReadonlySet<string>>();

/** Every card definition whose script has this hook (SCRIPTS never changes, so built once per hook). */
export function defsWithHook(kind: IndexedHook): ReadonlySet<string> {
  let s = DEFS.get(kind);
  if (s === undefined) {
    s = new Set(Object.keys(SCRIPTS).filter((id) => !!SCRIPTS[id]![kind]));
    DEFS.set(kind, s);
  }
  return s;
}

/** Every card definition whose script triggers on this event (`on[event]`). */
export function defsWithTrigger(event: EventName): ReadonlySet<string> {
  let s = ON_DEFS.get(event);
  if (s === undefined) {
    s = new Set(Object.keys(SCRIPTS).filter((id) => !!SCRIPTS[id]!.on?.[event]));
    ON_DEFS.set(event, s);
  }
  return s;
}

interface HookTable {
  /** the state's nextUid when the table was made: the guard */
  nextUid: number;
  hook: Partial<Record<IndexedHook, boolean>>;
  on: Map<string, boolean>;
}
const TABLES = new WeakMap<object, HookTable>();

function tableOf(game: Game): HookTable {
  const lineage = game.lineage();
  let t = TABLES.get(lineage);
  if (t === undefined || t.nextUid !== game.s.nextUid) TABLES.set(lineage, (t = { nextUid: game.s.nextUid, hook: {}, on: new Map() }));
  return t;
}

function anyCardIn(game: Game, defs: ReadonlySet<string>): boolean {
  if (!defs.size) return false;
  const cards = game.s.cards;
  for (const u in cards) if (defs.has(cards[u]!.defId)) return true;
  return false;
}

/** Does any card of this game (in any zone) have this hook? False: a walk for it would call nothing. */
export function hookInGame(game: Game, kind: IndexedHook): boolean {
  const t = tableOf(game);
  let has = t.hook[kind];
  if (has === undefined) t.hook[kind] = has = anyCardIn(game, defsWithHook(kind));
  return has;
}

/** Does any card of this game (in any zone) trigger on this event? False: emit's walk of the sources would enqueue nothing. */
export function triggerInGame(game: Game, event: EventName): boolean {
  const t = tableOf(game);
  let has = t.on.get(event);
  if (has === undefined) t.on.set(event, (has = anyCardIn(game, defsWithTrigger(event))));
  return has;
}
