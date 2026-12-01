// The regional two-day format (ROADMAP3 CHI-1): day 1 is Swiss rounds, the players with enough match points play more
// Swiss rounds on day 2 among themselves (points carry over), then the top cut from the standings. Pure and light: the
// format's numbers, its checks, its presets and its sentences, shared by the event setup (src/lib/eventFormats.ts), the
// runner (#/run), the command lines and the regionals forecast (src/lib/forecast.ts). Nothing here pairs or plays.
//
// What happens at the edges (runTournament in src/lib/tournament.ts and the forecast do the same):
//   - Fewer than two players reach the points line: no day 2 and no top cut. The event ends with the day-1 standings and
//     their leader is the champion.
//   - Fewer players than the top cut reach day 2: the cut is the largest power of two that fits among them. No one who
//     stopped after day 1 is ever in the cut (each has fewer points than everyone who went on, so the standings already
//     rank them below).
//   - Day 2 with few players: the Swiss rules as always, so a rematch (of either day) is paired only when no pairing
//     without one exists; two players play each other every round, then the final.
//   - An odd number on day 2: the bye goes to the lowest-ranked player without one, day 1's byes counted.
//   - Day-2 rounds and the top-cut seeds are never set by hand.

/** Day 2 of a two-day event: who plays it (match points after day 1) and how many Swiss rounds it adds. */
export interface DayTwo {
  /** players with at least this many match points after day 1 play day 2 (3 a win) */
  minPoints: number;
  /** Swiss rounds on day 2 */
  rounds: number;
}

/** Most Swiss rounds an event may play, both days together. */
export const MAX_SWISS_ROUNDS = 30;

const isObj = (x: unknown): x is Record<string, unknown> => !!x && typeof x === 'object' && !Array.isArray(x);
const whole = (x: unknown): x is number => typeof x === 'number' && Number.isInteger(x);

/** Problems with day 2 of a Swiss setup with `day1` rounds before it (empty when it is fine). */
export function dayTwoProblems(day2: unknown, day1: number | undefined): string[] {
  if (!isObj(day2)) return ['day 2 must give a points line and a number of rounds'];
  const out: string[] = [];
  const { minPoints, rounds } = day2;
  if (!whole(day1)) out.push('a two-day event needs its number of day-1 rounds');
  if (!whole(rounds) || rounds < 1) out.push('day 2 needs at least 1 Swiss round');
  else if (whole(day1) && day1 + rounds > MAX_SWISS_ROUNDS) out.push(`the two days together can have at most ${MAX_SWISS_ROUNDS} Swiss rounds`);
  if (!whole(minPoints) || minPoints < 1) out.push('the points to reach day 2 must be a whole number, 1 or more');
  else if (whole(day1) && minPoints > 3 * day1) out.push(`${minPoints} points can't be reached in ${day1} day-1 round${day1 === 1 ? '' : 's'} (3 a win, ${3 * day1} at most)`);
  return out;
}

/**
 * Day 2 of a setup, or null: no `day2`, another format, or numbers that are not day 2's. Reads its argument defensively
 * (stored runs and event files are untrusted), so a view can ask it of any setup.
 */
export function dayTwoOf(setup: unknown): (DayTwo & { day1: number }) | null {
  if (!isObj(setup) || (setup.format !== undefined && setup.format !== 'swiss') || !isObj(setup.day2)) return null;
  const { minPoints, rounds } = setup.day2;
  if (!whole(setup.rounds) || setup.rounds < 1 || !whole(minPoints) || !whole(rounds) || dayTwoProblems(setup.day2, setup.rounds).length) return null;
  return { minPoints, rounds, day1: setup.rounds };
}

/** Match wins a points line takes (3 points a win; draws are not modelled). */
export const winsForLine = (minPoints: number) => Math.ceil(minPoints / 3);

/** The share of an even field (every match a coin flip, no byes) that reaches the points line: the binomial tail. */
export function evenShare(day1: number, minPoints: number): number {
  let c = 1; // C(day1, k)
  let sum = 0;
  for (let k = 0; k <= day1; k++) {
    if (k >= winsForLine(minPoints)) sum += c;
    c = (c * (day1 - k)) / (k + 1);
  }
  return sum / 2 ** day1;
}

/** The most players that can reach the line: a round hands out one win a table (and one for the bye). */
export const maxQualifiers = (n: number, day1: number, minPoints: number) => Math.min(n, Math.floor((day1 * Math.ceil(n / 2)) / Math.max(1, winsForLine(minPoints))));
/** About how many of `n` players reach the line in an even field (the plan's estimate; a real field differs). */
export const expectedQualifiers = (n: number, day1: number, minPoints: number) => Math.min(maxQualifiers(n, day1, minPoints), Math.round(n * evenShare(day1, minPoints)));

// ---------------------------------------------------------------- presets

/** A two-day event's numbers. */
export interface TwoDayFormat {
  /** day-1 Swiss rounds */
  rounds: number;
  day2: DayTwo;
  top: number;
  bestOf: 1 | 3 | 5;
}
export interface RegionalPreset extends TwoDayFormat {
  key: 'chicago' | 'warsaw';
  label: string;
  players: number;
  /** what is published and what is ours, in words */
  note: string;
}

/**
 * The regionals whose numbers are published (cyberpunktcg.com/eor, read 2026-12-01; the facts, never the page's words).
 * San Diego (1,024 players) has no preset: its rounds are not published.
 */
export const REGIONAL_PRESETS: readonly RegionalPreset[] = [
  {
    key: 'chicago',
    label: 'Chicago (2,048 players): 8 + 3 rounds, 18 points, top 16',
    players: 2048,
    rounds: 8,
    day2: { minPoints: 18, rounds: 3 },
    top: 16,
    bestOf: 3,
    note: 'Published for Chicago (read 2026-12-01): 2,048 players, best of three, 8 Swiss rounds on day 1, 18 match points to reach day 2, 3 more Swiss rounds, then the top 16.',
  },
  {
    key: 'warsaw',
    label: 'Warsaw (1,536 players): 8 + 2 rounds, 18 points, top 16',
    players: 1536,
    rounds: 8,
    day2: { minPoints: 18, rounds: 2 },
    top: 16,
    bestOf: 3,
    note: 'Published for Warsaw (read 2026-12-01): 1,536 players and one Swiss round fewer on day 2 than Chicago. The points line and the top 16 are taken from the Chicago format.',
  },
];
export const regionalPreset = (key: string): RegionalPreset | undefined => REGIONAL_PRESETS.find((p) => p.key === key);

/** Swiss rounds and top cut by field size, from the tournament rules' table (§3.3; regionals may differ). */
export function tableFor(n: number): { rounds: number; top: number } {
  if (n <= 8) return { rounds: 3, top: 0 };
  return { rounds: Math.ceil(Math.log2(n)), top: n <= 16 ? 4 : n <= 256 ? 8 : 16 };
}

/**
 * The two-day format scaled to a small field. Our own assumption, not an official format: the rules table's total of
 * Swiss rounds, split as Chicago's 8 of 11 (rounded up, at least one round on day 2), the points line nearest to
 * Chicago's 18 of 24 (a 75% match record; half rounds up) and the table's top cut.
 */
export function scaledTwoDay(n: number): TwoDayFormat {
  const t = tableFor(n);
  const day1 = Math.max(1, Math.min(t.rounds - 1, Math.ceil((t.rounds * 8) / 11)));
  return { rounds: day1, day2: { minPoints: 3 * Math.max(1, Math.round(0.75 * day1)), rounds: t.rounds - day1 }, top: t.top, bestOf: 3 };
}
export const SCALED_NOTE =
  'Our own assumption, not an official format: the rules table’s number of Swiss rounds for this many players, split about 8 to 3 as in Chicago, a points line near Chicago’s 18 of 24 (a 75% match record) and the table’s top cut.';

// ---------------------------------------------------------------- words

const plural = (k: number, w: string) => `${k} ${w}${k === 1 ? '' : 's'}`;

/** "Day 1: 8 Swiss rounds. Players with 18 or more match points (3 a win) play 3 more on day 2 …" */
export const twoDayWords = (day1: number, d: DayTwo) =>
  `Day 1: ${plural(day1, 'Swiss round')}. Players with ${d.minPoints} or more match points (3 a win) play ${d.rounds} more on day 2 among themselves, with their points carried over.`;

/** What every simulated two-day event leaves out, said wherever one is set up or forecast. */
export const TWO_DAY_NOT_MODELLED =
  'Not modelled: intentional draws, the round clock (matches that run out of time, and real draws), the higher seed’s choice of going first in the top cut, and players who drop.';

/** The note of an event that was played in two days ('' for any other setup). */
export function twoDayNote(setup: unknown): string {
  const d = dayTwoOf(setup);
  return d ? `A two-day event. ${twoDayWords(d.day1, d)}` : '';
}
