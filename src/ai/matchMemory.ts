// Match memory (research, 2026-12-09; opt-in, off in every tier): what a seat has legitimately seen of its rival's cards in
// the earlier games of a best-of-three, and the hand prior a bot may draw from it (HeuristicOptions.matchMemory,
// memSeen, memCounter; docs/BOT_TOOLKIT.md §6).
//
// How it stays legal. Bots never read the log or the trace, and they still don't: the MATCH RUNNER builds this record,
// after a game is over, from what a human opponent saw in it, and hands it to the next game's bot as plain data:
//  - public trace events of the rival (the game made with `trace: true`, which records and changes nothing in play):
//    a card played (from any zone), a card sold (Sell for Turn names the card, CR 8.11; the online view keeps that line
//    named for the same reason), a Legend Called, gone Solo or played. Draws, opening hands and mulligans are in the
//    trace too and are private: they are never read here (`PUBLIC_KINDS`).
//  - the rival's cards in public zones when the game ended: the trash, the field, face-up Legends, face-up removed cards.
// Never the rival's hand, deck or face-down Eddies (an effect that puts a deck card face down among the Eddies, a Yellow
// script, stays unseen).
//
// What it holds is a count per card id. It is plain data (no Map or Set), so a spec or a worker message can carry it.
import type { GameState, PlayerId, TraceKind } from '../engine/types';

export interface MatchMemory {
  /** earlier games of this match observed */
  games: number;
  /** card id → in how many of those games the rival was seen with at least one copy */
  seen: Record<string, number>;
  /** card id → times the rival played it from hand on the viewer's turn (a counter, a trick in a reaction window) */
  counters: Record<string, number>;
  /** card id → times the rival sold it */
  sold: Record<string, number>;
}

export const emptyMemory = (): MatchMemory => ({ games: 0, seen: {}, counters: {}, sold: {} });

/** The trace kinds a human opponent sees named; every other kind (draw, open, mulligan, ...) is never read. */
const PUBLIC_KINDS: ReadonlySet<TraceKind> = new Set<TraceKind>(['play', 'sell', 'call', 'solo', 'legend']);

/**
 * Add one finished game, seen from `viewer`'s seat, to `prev` (a new record; `prev` is not changed). The game must have
 * been made with `trace: true` (the sells are named only there).
 */
export function observeGame(s: GameState, viewer: PlayerId, prev: MatchMemory = emptyMemory()): MatchMemory {
  if (!s.trace) throw new Error('observeGame: the game was not traced (GameOptions.trace)');
  const r = (1 - viewer) as PlayerId;
  const out: MatchMemory = { games: prev.games + 1, seen: { ...prev.seen }, counters: { ...prev.counters }, sold: { ...prev.sold } };
  const now = new Set<string>();
  // turn t's active seat: the first player on odd turns (turns strictly alternate, engine.ts startPhase / endPhase)
  const activeAt = (t: number): PlayerId => (t % 2 === 1 ? s.first : ((1 - s.first) as PlayerId));
  for (const e of s.trace) {
    if (e.p !== r || !e.id || !PUBLIC_KINDS.has(e.k)) continue;
    now.add(e.id);
    if (e.k === 'sell') out.sold[e.id] = (out.sold[e.id] ?? 0) + 1;
    if (e.k === 'play' && e.x === 'hand' && activeAt(e.t) === viewer) out.counters[e.id] = (out.counters[e.id] ?? 0) + 1;
  }
  for (const c of Object.values(s.cards)) {
    if (c.owner !== r) continue;
    const pub = c.zone === 'trash' || c.zone === 'field' || ((c.zone === 'legends' || c.zone === 'removed') && c.faceUp);
    if (pub) now.add(c.defId);
  }
  for (const id of now) out.seen[id] = (out.seen[id] ?? 0) + 1;
  return out;
}

/** The least weight a prior gives a card (a negative weight can't take a card out of the deal altogether). */
export const MIN_PRIOR = 0.05;

/**
 * The hand prior a bot draws from a match memory: a weight per rival card id (1 = as now) for the rival's hand when it
 * re-deals hidden information (hideInfo): 1 + seenW × the share of earlier games in which the card was seen + counterW ×
 * its counter plays per earlier game + soldW × its sells per earlier game, at least MIN_PRIOR. A weight may be negative
 * (a card seen is then less likely in hand). null (no earlier game, or every weight 0) = the uniform re-deal, exactly as
 * now.
 */
export function memoryPrior(m: MatchMemory | null | undefined, seenW: number, counterW: number, soldW = 0): Record<string, number> | null {
  if (!m || m.games <= 0 || (!seenW && !counterW && !soldW)) return null;
  const out: Record<string, number> = {};
  const ids = new Set([...Object.keys(m.seen), ...Object.keys(m.counters), ...Object.keys(m.sold)]);
  for (const id of [...ids].sort()) {
    const w = 1 + (seenW * (m.seen[id] ?? 0) + counterW * (m.counters[id] ?? 0) + soldW * (m.sold[id] ?? 0)) / m.games;
    if (w !== 1) out[id] = Math.max(MIN_PRIOR, w);
  }
  return Object.keys(out).length ? out : null;
}
