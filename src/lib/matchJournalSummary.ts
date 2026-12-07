// The match journal's summary (src/lib/matchJournal.ts): my record over one event or several, by opponent colour pill,
// by opponent Legend, by my deck, going first or second, and the opponents' cards seen most often. Pure; counts only,
// no estimate: a journal is a handful of matches, so the page shows them as counts and says so.
//
// The words, defined once here:
//   - A match's result comes from its games: more wins than losses is a win, more losses a loss, else a draw (a match
//     with no game yet is open and not counted). A bye counts as a match win in the event record and nowhere else; an
//     intentional draw counts as a match draw in the event record and under its opponent.
//   - The opponent's pill is `opponentPill` ("RR?" when one Legend was not seen); a match counts under each Legend seen
//     (a deck of three Legends counts under all three).
//   - A card seen counts once per match it was seen in, whatever the number of games.
import { CARD_BY_ID } from '../engine/cards';
import { isCardId, isLegendId, opponentPill, type GameResult, type JournalEvent, type JournalRound } from './matchJournal';

export interface Tally {
  win: number;
  loss: number;
  draw: number;
}
export const emptyTally = (): Tally => ({ win: 0, loss: 0, draw: 0 });
export const tallyTotal = (t: Tally) => t.win + t.loss + t.draw;
/** "3-1-0" (wins, losses, draws) */
export const tallyText = (t: Tally) => `${t.win}-${t.loss}-${t.draw}`;

export type MatchResult = GameResult | 'bye' | null;

/** A round's match result (null while it has no game and is not a bye or an intentional draw). */
export function matchResult(r: Pick<JournalRound, 'games' | 'kind'>): MatchResult {
  if (r.kind === 'bye') return 'bye';
  if (r.kind === 'intentionalDraw') return 'draw';
  if (!r.games.length) return null;
  let w = 0;
  let l = 0;
  for (const g of r.games) {
    if (g.result === 'win') w++;
    else if (g.result === 'loss') l++;
  }
  return w > l ? 'win' : l > w ? 'loss' : 'draw';
}

export interface GroupRow {
  key: string;
  /** what the page shows for the key (a pill, a Legend's name, a deck's name) */
  label: string;
  matches: Tally;
  games: Tally;
}

export interface SeenRow {
  id: string;
  name: string;
  /** matches it was seen in */
  matches: number;
  /** of those, matches I won */
  won: number;
}

export interface JournalSummary {
  events: number;
  /** match results, byes counted as wins */
  matches: Tally;
  byes: number;
  /** matches without a result yet */
  open: number;
  games: Tally;
  /** games by who went first (games where it was not noted are left out) */
  onPlay: Tally;
  onDraw: Tally;
  byPill: GroupRow[];
  byLegend: GroupRow[];
  byMyDeck: GroupRow[];
  seen: SeenRow[];
}

const add = (t: Tally, r: GameResult) => void t[r]++;

function group(map: Map<string, GroupRow>, key: string, label: string): GroupRow {
  let g = map.get(key);
  if (!g) map.set(key, (g = { key, label, matches: emptyTally(), games: emptyTally() }));
  return g;
}

/** Most matches first, then most wins, then the label. */
const byWeight = (a: GroupRow, b: GroupRow) => tallyTotal(b.matches) - tallyTotal(a.matches) || b.matches.win - a.matches.win || a.label.localeCompare(b.label);

const legendName = (id: string) => CARD_BY_ID[id]?.displayName ?? id;

/** The summary of the given events (one event, or the whole journal). */
export function summarize(events: readonly JournalEvent[]): JournalSummary {
  const s: JournalSummary = {
    events: events.length,
    matches: emptyTally(),
    byes: 0,
    open: 0,
    games: emptyTally(),
    onPlay: emptyTally(),
    onDraw: emptyTally(),
    byPill: [],
    byLegend: [],
    byMyDeck: [],
    seen: [],
  };
  const pills = new Map<string, GroupRow>();
  const legends = new Map<string, GroupRow>();
  const decks = new Map<string, GroupRow>();
  const seen = new Map<string, SeenRow>();
  for (const e of events)
    for (const r of e.rounds) {
      const m = matchResult(r);
      if (m === null) {
        s.open++;
        continue;
      }
      if (m === 'bye') {
        s.byes++;
        s.matches.win++;
        continue;
      }
      add(s.matches, m);
      const rows: GroupRow[] = [];
      const known = r.opponent.legends.filter(isLegendId);
      // an opponent of whom nothing was noted counts in the record only
      if (known.length) {
        const pill = opponentPill(known);
        rows.push(group(pills, pill, pill));
        for (const id of known) rows.push(group(legends, id, legendName(id)));
      }
      const deckKey = r.myDeck.file ? `f:${r.myDeck.file}` : r.myDeck.name ? `n:${r.myDeck.name}` : '';
      if (deckKey) rows.push(group(decks, deckKey, r.myDeck.name || r.myDeck.file || ''));
      for (const g of rows) add(g.matches, m);
      for (const game of r.games) {
        add(s.games, game.result);
        if (game.first === 'me') add(s.onPlay, game.result);
        else if (game.first === 'them') add(s.onDraw, game.result);
        for (const g of rows) add(g.games, game.result);
      }
      for (const id of new Set(r.opponent.seen)) {
        if (!isCardId(id) || isLegendId(id)) continue;
        let row = seen.get(id);
        if (!row) seen.set(id, (row = { id, name: CARD_BY_ID[id]!.displayName, matches: 0, won: 0 }));
        row.matches++;
        if (m === 'win') row.won++;
      }
    }
  s.byPill = [...pills.values()].sort(byWeight);
  s.byLegend = [...legends.values()].sort(byWeight);
  s.byMyDeck = [...decks.values()].sort(byWeight);
  s.seen = [...seen.values()].sort((a, b) => b.matches - a.matches || a.name.localeCompare(b.name));
  return s;
}

/** One event's line: "3-1-0 in matches (1 bye) · 7-3-0 in games". */
export function recordLine(s: Pick<JournalSummary, 'matches' | 'byes' | 'games' | 'open'>): string {
  const parts = [`${tallyText(s.matches)} in matches${s.byes ? ` (${s.byes} bye${s.byes === 1 ? '' : 's'})` : ''}`, `${tallyText(s.games)} in games`];
  if (s.open) parts.push(`${s.open} match${s.open === 1 ? '' : 'es'} without a result`);
  return parts.join(' · ');
}
