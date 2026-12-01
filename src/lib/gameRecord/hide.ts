// A full-information record with what a camera over the table does not see written `?` (docs/GAME_RECORD.md "Hidden
// cards"): opening hands, draws, looks at the deck, sold cards, Legends before they are called
// and blank Eddies. Plays, attacks, Calls, discards, mills, reveals, dice and every other choice stay. Used to measure the
// sampler (tests/game-record-sample.test.ts) against games whose hidden cards are known. Pure.
import type { PlayerId } from '../../engine/types';
import type { GameRecord, RecordEvent, RecordLine } from './notation';

export interface HideOptions {
  /** the seats whose hidden cards are hidden (default both) */
  seats?: readonly PlayerId[];
  /** a Sell is shown to both players by the rules; a camera may still miss the card (default true: hidden) */
  sells?: boolean;
  legends?: boolean;
  /** hide what is taken from a look too (default false: many effects show it, or put it where both players see it) */
  taken?: boolean;
}

export function hideRecord(rec: GameRecord, o: HideOptions = {}): GameRecord {
  const seats = o.seats ?? ([0, 1] as PlayerId[]);
  const none = (ev: RecordEvent & { cards: unknown[] }): RecordEvent => ({ ...ev, cards: ev.cards.map(() => null) }) as RecordEvent;
  let looked: { p: PlayerId; ids: Set<string> } | null = null;
  const hide = (ev: RecordEvent): RecordEvent => {
    if (!('p' in ev) || ev.p === null || ev.p === undefined || !seats.includes(ev.p)) return ev;
    switch (ev.k) {
      case 'hand':
      case 'draw':
      case 'blank':
        looked = null;
        return none(ev);
      case 'look':
        looked = { p: ev.p, ids: new Set(ev.cards.flatMap((c) => (c ? [c.id] : []))) };
        return none(ev);
      case 'legends':
        return o.legends === false ? ev : none(ev);
      case 'sell':
        return o.sells === false ? ev : { ...ev, card: null };
      case 'choose':
        return o.taken && ev.what.c === 'card' && ev.what.card && looked?.p === ev.p && looked.ids.has(ev.what.card.id) ? { ...ev, what: { c: 'card', card: null } } : ev;
      case 'turn':
      case 'play':
      case 'attack':
      case 'pass':
        looked = null;
        return ev;
      default:
        return ev;
    }
  };
  const lines: RecordLine[] = rec.lines.map((l) => ({ ...l, ev: hide(l.ev) }));
  return { header: { ...rec.header }, lines };
}
