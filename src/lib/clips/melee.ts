// melee.gg's deck pages (docs/CLIPS.md "Melee's deck pages"): what such a page says beyond its list, read as the page
// prints it. Written from 62 clips the owner saved of winning lists' pages on 2026-12-03 (the shapes are described below
// with made-up figures; no clip's words are copied here). Pure, and never a player's name in what it returns: names are
// read only to tell who won a round, and dropped.
//
// A deck page, as clipped:
//   - a line "Nov 2nd 2026 • Cyberpunk TCG • Constructed • Deck: 40 cards • Sideboard: 7 cards" (day, game, format);
//   - a link to the event, /Tournament/View/<number>, whose text is the event's name;
//   - the list as lines under "Legends (3)", "Deck (40)" and "Sideboard (7)", and again as rows of copies and a card link,
//     whose section titles are not headings: read as rows, the sideboard joins the main deck, so the rows are not read;
//   - under "Tournament Path", the player's name, then "Rank: 3 • Record: 4-1-1 • Points: 13", then a table Round /
//     Opponent / Decklist / Result: the opponent's name, the opponent's deck (its colour pill as link text, "B B G", when
//     they published it) and "<name> won 2-1-0" (games won, lost, drawn by the winner), "0-0-1 Draw", "<name> was
//     assigned a bye" or "Not reported";
//   - a table Rank / Player / Decklist / Match Record / Game Record / Points (the event's top places; Melee leaves the
//     player and deck cells empty there);
//   - a hidden copy of the list for the clipboard ("MainDeck 2 Card 2 Card …" with the sideboard folded in), which the
//     clipper keeps as one long line: it is not the list (its line breaks are gone and it is cut at a line's length).
//
// Records ("Record", "Match Record", "Game Record") are wins-draws-losses: on 34 of the 57 pages whose every round was
// read the rounds add up to the record that way and not the other, on 1 the other way, 17 either way, 5 neither (a
// round counted differently). The results' game scores are wins-losses-draws. On a few events the results name players
// otherwise than the Opponent cells and the path do; their rounds are read from the record when it settles them.
import { comboOf } from '../colorSplit';
import type { ClipFacts } from './adapters';
import type { Clip, ClipTable } from './clip';

const EVENT_LINK = /^https:\/\/(?:www\.)?melee\.gg\/Tournament\/View\/(\d{1,12})$/i;
const DECK_LINK = /^https:\/\/(?:www\.)?melee\.gg\/Decklist\/View\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
const DAY_LINE = /^([A-Za-z]{3})[a-z]* (\d{1,2})(?:st|nd|rd|th)? (\d{4}) • ([^•]{1,60}) • ([^•]{1,40})(?: •|$)/;
const RANK_LINE = /^Rank: (\d{1,4}) • Record: (\d{1,3}-\d{1,3}-\d{1,3}) • Points: (\d{1,4})$/;
/** Melee's colour pill: one letter per Legend, spaced ("G R R"). */
const PILL = /^[RBGY](?: [RBGY]){2}$/;
const RECORD = /^\d{1,3}-\d{1,3}-\d{1,3}$/;
/** The hidden clipboard copy of the list. */
const CLIPBOARD = /^MainDeck \d/;

/** A pill in this trainer's form: the letters in Red, Blue, Green, Yellow order ("G R R" → "RRG", as `comboOf` writes it). */
export function pillOf(printed: string): string {
  if (!PILL.test(printed)) return '';
  return printed
    .split(' ')
    .sort((a, b) => 'RBGY'.indexOf(a) - 'RBGY'.indexOf(b))
    .join('');
}

const ordinal = (n: number) => `${n}${n % 100 >= 11 && n % 100 <= 13 ? 'th' : (['th', 'st', 'nd', 'rd'][n % 10] ?? 'th')}`;

function isoDay(mon: string, day: string, year: string): string {
  const m = MONTHS.indexOf(mon.toLowerCase());
  const d = +day;
  if (m < 0 || d < 1 || d > 31) return '';
  const iso = `${year}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
  return Number.isNaN(Date.parse(`${iso}T00:00:00Z`)) || new Date(`${iso}T00:00:00Z`).getUTCDate() !== d ? '' : iso;
}

/** The event link of a deck page: one event, linked by its number (the page links it twice). */
function eventLink(clip: Clip): { url: string; name: string } | null {
  const found = new Map<string, string>();
  for (const l of clip.links) {
    const m = l.href.match(EVENT_LINK);
    if (m && !found.has(m[1]!)) found.set(m[1]!, '');
    if (m && l.text && l.text !== 'View All' && !found.get(m[1]!)) found.set(m[1]!, l.text);
  }
  const [one] = [...found];
  if (found.size !== 1 || !one) return null;
  return { url: `https://melee.gg/Tournament/View/${one[0]}`, name: one[1] };
}

export interface MeleeDeckFacts extends ClipFacts {
  eventUrl: string;
  format: string;
  record: string;
  points: number | null;
}

/** What a Melee deck page says about its event and the list's place in it; null when it is not such a page. */
export function meleeDeckFacts(clip: Clip): MeleeDeckFacts | null {
  if (clip.kind !== 'deck') return null;
  const ev = eventLink(clip);
  const day = clip.lines.map((l) => l.match(DAY_LINE)).find(Boolean);
  const rank = clip.lines.map((l) => l.match(RANK_LINE)).find(Boolean);
  if (!ev && !day && !rank) return null;
  return {
    event: ev?.name ?? '',
    eventUrl: ev?.url ?? '',
    day: day ? isoDay(day[1]!, day[2]!, day[3]!) : '',
    players: null,
    format: day ? day[5]!.trim() : '',
    placement: rank ? ordinal(+rank[1]!) : '',
    record: rank?.[2] ?? '',
    points: rank ? +rank[3]! : null,
  };
}

/** A deck page as its list is read: its lines, without the hidden clipboard copy, and not its rows (see the top). */
export function meleeReadable(clip: Clip): Clip {
  if (clip.kind !== 'deck') return clip;
  return { ...clip, rows: [], lines: clip.lines.filter((l) => !CLIPBOARD.test(l)) };
}

/** A record as printed, in Melee's order: wins-draws-losses. */
export function recordOf(printed: string): { wins: number; draws: number; losses: number } | null {
  if (!RECORD.test(printed)) return null;
  const [wins, draws, losses] = printed.split('-').map(Number) as [number, number, number];
  return { wins, draws, losses };
}

// ---------------------------------------------------------------- results

export type RoundOutcome = 'win' | 'loss' | 'draw' | 'bye' | 'not reported' | 'not read';

export interface RoundResult {
  /** as printed: "1", "2", … */
  round: string;
  /** the opponent's deck page, when they published their list */
  opponentDeck: string;
  /** the opponent's colour pill in this trainer's form ("RRG"), when the page shows one */
  opponentPill: string;
  /** for the list of the page */
  outcome: RoundOutcome;
  /** games won, lost and drawn by the list of the page; null when not printed */
  games: [number, number, number] | null;
  /** the outcome was told by the list's record, not by the names in the result (see the top) */
  byRecord?: true;
}

export interface StandingRow {
  rank: number;
  /** a colour pill and a deck page, when the page shows them (Melee leaves them empty on deck pages) */
  pill: string;
  deck: string;
  matchRecord: string;
  gameRecord: string;
  points: number | null;
}

export interface MeleeResults {
  /** the list's points, from the line over its rounds */
  points: number | null;
  rounds: RoundResult[];
  standings: StandingRow[];
}

const headOf = (t: ClipTable) => t.rows.find((r) => r.head);
const columns = (t: ClipTable, names: readonly string[]): number[] | null => {
  const head = headOf(t);
  if (!head) return null;
  const at = names.map((n) => head.cells.findIndex((c) => c.toLowerCase() === n));
  return at.every((i) => i >= 0) ? at : null;
};
const games = (s: string): [number, number, number] => s.split('-').map(Number) as [number, number, number];
const flip = ([w, l, d]: [number, number, number]): [number, number, number] => [l, w, d];
const deckIn = (hrefs: readonly string[]) => hrefs.find((h) => DECK_LINK.test(h)) ?? '';

/** The name over the path's rank line: the player whose path it is (read here only to tell who won). */
function pathOwner(clip: Clip): string {
  const i = clip.lines.findIndex((l) => RANK_LINE.test(l));
  return i > 0 ? clip.lines[i - 1]! : '';
}

/** One round's result, for the list of the page. `owner` and `opponent` are names, compared and never kept. */
export function outcomeOf(printed: string, owner: string, opponent: string): Pick<RoundResult, 'outcome' | 'games'> {
  const same = (a: string, b: string) => !!a && a.toLowerCase() === b.toLowerCase();
  const won = printed.match(/^(.+) won (\d{1,2}-\d{1,2}-\d{1,2})$/);
  if (won) {
    // a player named like the other one, or a name the path does not show: not read (the score kept as the winner's
    // until the record settles it; dropped if it does not)
    if (same(won[1]!, owner) && !same(won[1]!, opponent)) return { outcome: 'win', games: games(won[2]!) };
    if (same(won[1]!, opponent) && !same(won[1]!, owner)) return { outcome: 'loss', games: flip(games(won[2]!)) };
    return { outcome: 'not read', games: games(won[2]!) };
  }
  const draw = printed.match(/^(\d{1,2}-\d{1,2}-\d{1,2}) Draw$/);
  if (draw) return { outcome: 'draw', games: games(draw[1]!) };
  const bye = printed.match(/^(.+) was assigned a bye$/);
  // a bye in a player's path is that player's, however the result names them
  if (bye) return { outcome: 'bye', games: null };
  if (/^not reported$/i.test(printed)) return { outcome: 'not reported', games: null };
  return { outcome: 'not read', games: null };
}

/** The rounds of the page's list and the standings the page shows; null when it shows neither. */
export function meleeResults(clip: Clip): MeleeResults | null {
  if (clip.kind !== 'deck') return null;
  const owner = pathOwner(clip);
  const rounds: RoundResult[] = [];
  const standings: StandingRow[] = [];
  for (const t of clip.tables) {
    const path = columns(t, ['round', 'opponent', 'decklist', 'result']);
    if (path) {
      const [r, o, d, res] = path as [number, number, number, number];
      for (const row of t.rows) {
        if (row.head || !row.cells[r]) continue;
        rounds.push({ round: row.cells[r]!, opponentDeck: deckIn(row.hrefs), opponentPill: pillOf(row.cells[d] ?? ''), ...outcomeOf(row.cells[res] ?? '', owner, row.cells[o] ?? '') });
      }
      continue;
    }
    const stand = columns(t, ['rank', 'decklist', 'match record', 'game record', 'points']);
    if (stand) {
      const [r, d, m, g, p] = stand as [number, number, number, number, number];
      for (const row of t.rows) {
        const rank = row.cells[r] ?? '';
        if (row.head || !/^\d{1,4}$/.test(rank)) continue;
        const points = row.cells[p] ?? '';
        standings.push({
          rank: +rank,
          pill: pillOf(row.cells[d] ?? ''),
          deck: deckIn(row.hrefs),
          matchRecord: RECORD.test(row.cells[m] ?? '') ? row.cells[m]! : '',
          gameRecord: RECORD.test(row.cells[g] ?? '') ? row.cells[g]! : '',
          points: /^\d{1,4}$/.test(points) ? +points : null,
        });
      }
    }
  }
  const rank = clip.lines.map((l) => l.match(RANK_LINE)).find(Boolean);
  if (rank) settleByRecord(rounds, rank[2]!);
  for (const r of rounds) if (r.outcome === 'not read') r.games = null;
  return rounds.length || standings.length ? { points: rank ? +rank[3]! : null, rounds, standings } : null;
}

/**
 * Rounds whose winner's name matched neither player ("not read", with a game score) told by the record: when what the
 * record leaves after the rounds that were read is exactly that many wins and nothing else, they are wins; exactly that
 * many losses and nothing else, losses. Anything else stays not read. A bye counts as a win.
 */
function settleByRecord(rounds: RoundResult[], printed: string): void {
  const rec = recordOf(printed);
  const open = rounds.filter((r) => r.outcome === 'not read' && r.games);
  if (!rec || !open.length) return;
  const n = (o: RoundOutcome) => rounds.filter((r) => r.outcome === o).length;
  const wins = rec.wins - n('win') - n('bye');
  const losses = rec.losses - n('loss');
  if (rec.draws !== n('draw')) return;
  const as = wins === open.length && losses === 0 ? 'win' : losses === open.length && wins === 0 ? 'loss' : null;
  if (!as) return;
  for (const r of open) {
    r.outcome = as;
    // a winner's score: the list's own when it won
    if (as === 'loss') r.games = flip(r.games!);
    r.byRecord = true;
  }
}

/** A list's colour pill in the form `pillOf` gives ("" without three Legends). */
export const listPill = (legends: readonly string[]): string => (legends.length === 3 ? comboOf(legends) : '');
