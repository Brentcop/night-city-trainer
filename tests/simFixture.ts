// Invented replay files in the shape cyberpunk-tcg-sim.online saves (docs/GAME_RECORD.md "A game from
// cyberpunk-tcg-sim.online"), made from games our own bots play, so a test knows every card the file hides. The board
// after each action is written the way that site writes it (the file's player's hand by card, the rival's face down,
// face-down Legends without a card), with log lines in its grammar ("<name> sold X into Eddies.", "<name> drew a
// card."). The names, ids and times are made up.
import { makeTierBot } from '../src/ai/tiers';
import { CARD_BY_ID } from '../src/engine/cards';
import { Game } from '../src/engine/engine';
import type { Agent, Decision, DeckList, GameState, PlayerId } from '../src/engine/types';
import { optionEvent } from '../src/lib/gameRecord/describe';
import { instrument, type Instrument } from '../src/lib/gameRecord/instrument';

export const NAMES: [string, string] = ['Alice Example', 'Bob Sample'];
const PID = ['player1', 'player2'] as const;
const disp = (id: string) => CARD_BY_ID[id]!.displayName;

/** Each Legend's place in its row as laid out at the start (the other site keeps a Legend's slot when one leaves the row). */
let slots = new Map<number, number>();

function sideOf(s: GameState, p: PlayerId, me: PlayerId, final: boolean) {
  const c = (u: number) => s.cards[u]!;
  const ps = s.players[p];
  const gear = (u: number) => c(u).gear.map((x) => ({ cardId: c(x).defId }));
  return {
    label: NAMES[p],
    deckName: p === me ? 'My # test deck' : null,
    hand: ps.hand.map((u, i) => (p === me ? { cardId: c(u).defId, zone: 'hand' } : { faceDown: true, id: `${PID[p]}:hand:hidden:${i}` })),
    handCount: ps.hand.length,
    deckCount: ps.deck.length,
    deck: final && p === me ? ps.deck.map((u) => ({ cardId: c(u).defId })) : [],
    field: ps.field.map((u) => ({ cardId: c(u).defId, exhausted: c(u).spent, attachments: gear(u), imageUrl: '/media/never-requested.webp' })),
    trash: ps.trash.map((u) => ({ cardId: c(u).defId })),
    eddies: ps.eddies.map(() => ({ faceDown: true })).map((e, i) => ({ ...e, exhausted: s.cards[ps.eddies[i]!]!.spent })),
    legends: ps.legends.map((u, i) => ({ slotIndex: slots.get(u) ?? i, faceDown: !c(u).faceUp, exhausted: c(u).spent, attachments: gear(u), ...(c(u).faceUp ? { cardId: c(u).defId } : {}) })),
    gigDice: ps.gigs.map((id) => ({ sides: s.gigs[id]!.sides, value: s.gigs[id]!.value, label: `d${s.gigs[id]!.sides}`, originalOwnerId: PID[s.gigs[id]!.owner] })),
    dicePool: ps.fixer.map((id) => ({ sides: s.gigs[id]!.sides, label: `d${s.gigs[id]!.sides}`, available: true })),
  };
}

export interface Invented {
  file: Record<string, unknown>;
  /** every answer of the game: turn, seat, the decision's kind and the option's label */
  answers: string[];
  final: GameState;
  me: PlayerId;
}

/** Play a bot game and write it as that site's replay file seen from seat `me`. */
export async function inventReplay(decks: [DeckList, DeckList], seed: number, me: PlayerId, bot = 'easy', o: { drawLine?: (who: string, card: string) => string } = {}): Promise<Invented> {
  const frames: Record<string, unknown>[] = [];
  const answers: string[] = [];
  let hist = 0;
  let buffer: string[] = [];
  let pending: { actor: PlayerId; label: string } | null = { actor: 0, label: 'Chose turn order' };
  let g!: Game;
  let inst: Instrument | null = null;
  const snap = (final = false) => {
    const s = g.s;
    return [
      { op: 'set', path: ['players', 'player1'], value: sideOf(s, 0, me, final) },
      { op: 'set', path: ['players', 'player2'], value: sideOf(s, 1, me, final) },
      { op: 'set', path: ['game'], value: { turnNumber: s.turn, activePlayerId: PID[s.active], firstPlayerId: PID[s.first], winnerId: s.winner === 0 || s.winner === 1 ? PID[s.winner] : null } },
    ];
  };
  const flush = (final = false) => {
    if (!pending) return;
    const values = buffer.map((message) => ({ id: `h${hist++}`, message })).reverse();
    frames.push({ seq: frames.length + 1, at: '2026-01-02T03:04:05Z', elapsedMs: frames.length * 1000, action: { actorPlayerId: PID[pending.actor], kind: 'player_action', label: pending.label, turnNumber: g.s.turn }, patch: [...snap(final), ...(values.length ? [{ op: 'splice', path: ['history'], index: 0, deleteCount: 0, values }] : [])] });
    buffer = [];
    pending = null;
  };
  const say = (p: PlayerId, text: string) => buffer.push(`${NAMES[p]} ${text}`);
  const wrap = (p: PlayerId, inner: Agent): Agent => ({
    name: inner.name,
    confirmsEndTurn: true,
    async decide(game: Game, d: Decision) {
      flush();
      // the hooks are off while a bot looks at (and copies) the state
      inst?.pause();
      let k: number;
      try {
        k = d.kind === 'action' && d.options.length === 1 ? 0 : (await inner.decide(game, d))[0]!;
      } finally {
        inst?.resume();
      }
      const ev = optionEvent(game, d, d.options[k]!, k);
      answers.push(`T${game.s.turn} p${p + 1} ${d.kind}${d.tag ? `/${d.tag}` : ''}: ${d.options[k]!.label} (${k} of ${d.options.length})`);
      const card = 'card' in ev && ev.card ? disp(ev.card.id) : '';
      let label = 'Resolved an action';
      if (ev.k === 'mulligan') label = ev.yes ? 'Mulliganed their opening hand' : 'Kept their opening hand';
      else if (ev.k === 'roll') label = 'Rolled a Gig die';
      else if (ev.k === 'pass') label = 'Ended the turn';
      else if (ev.k === 'sell') {
        label = 'Sold a card into Eddies';
        say(p, `sold ${card} into Eddies.`);
      } else if (ev.k === 'play') label = `Played ${card}`;
      else if (ev.k === 'call') label = `Called ${card}`;
      else if (ev.k === 'solo') label = `Went solo with ${card}`;
      else if (ev.k === 'use') say(p, `used ${card} to do something.`);
      else if (ev.k === 'attack') {
        label = 'Declared an attack';
        say(p, ev.target === 'gigs' ? `declared a Gig attack with ${card}.` : `declared ${card} against ${ev.target ? disp(ev.target.id) : 'a Unit'}.`);
      }
      if (ev.k === 'mulligan') say(p, ev.yes ? 'mulliganed.' : 'kept the opening hand.');
      if (ev.k === 'choose' && ev.verb === 'discards' && ev.what.c === 'card' && ev.what.card) say(p, `discarded ${disp(ev.what.card.id)}.`);
      pending = { actor: p, label };
      return [k];
    },
  });
  g = Game.create(decks, [wrap(0, makeTierBot(bot, seed)), wrap(1, makeTierBot(bot, seed + 7777))], { seed, first: (seed % 2) as PlayerId, trace: true });
  slots = new Map(([0, 1] as PlayerId[]).flatMap((p) => g.s.players[p].legends.map((u, i) => [u, i] as [number, number])));
  const initial = { players: { player1: sideOf(g.s, 0, me, false), player2: sideOf(g.s, 1, me, false) }, game: { turnNumber: 0 }, history: [{ id: 'h-start', message: `${NAMES[0]} must choose whether to go first or second.` }] };
  inst = instrument(g, {
    afterRead(p, kind, uids) {
      if (kind !== 'draw' || g.s.turn === 0) return;
      for (const u of uids) {
        const card = disp(g.s.cards[u]!.defId);
        if (p === me && o.drawLine) buffer.push(o.drawLine(NAMES[p], card));
        else say(p, p === me ? `drew ${card}.` : 'drew a card.');
      }
    },
    die(gig) {
      say(gig.owner, `rolled d${gig.sides} for ${gig.value} and finished the Start Phase.`);
    },
  });
  const final = await g.run();
  inst.uninstall();
  if (final.winner === 0 || final.winner === 1) say(final.winner, 'wins.');
  pending ??= { actor: final.active, label: 'Ended the turn' };
  flush(true);
  const w = final.winner === 0 || final.winner === 1 ? final.winner : null;
  return {
    me,
    final,
    answers,
    file: {
      exportedAt: '2026-01-02T05:00:00.000Z',
      format: 'cyberpunk-tcg-replay',
      integrity: { algorithm: 'sha256', digest: '0'.repeat(64) },
      match: {
        matchId: 'made-up-match-id',
        players: [
          { label: NAMES[0], playerId: 'player1' },
          { label: NAMES[1], playerId: 'player2' },
        ],
        perspective: { kind: 'player', label: NAMES[me], playerId: PID[me] },
        result: { winnerId: w === null ? null : PID[w], loserId: w === null ? null : PID[1 - w], reason: w === null ? 'A draw.' : `${NAMES[w]} wins.` },
        startedAt: '2026-01-02T03:04:00.000Z',
        finishedAt: '2026-01-02T04:00:00.000Z',
      },
      schemaVersion: 2,
      timeline: { frameCount: frames.length, initialSnapshot: initial, frames },
    },
  };
}
