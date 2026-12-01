// The words of the luck panels (src/lib/luck.ts; ROADMAP3 LUCK-2), one place so the deck page, the event page and Power
// ratings say the same thing. Pure: numbers in, sentences out.
import { ordinal } from './playedRecord';
import { LUCK_SEED, type DeckLuck, type EventLuck, type FieldChances, type FinishLuck, type MatchLuck, type Swing } from './luck';

/** "37%", "4.0%" under 10%, "under 0.1%": a chance, never "0%" for something that can happen. */
export function chanceText(p: number): string {
  if (!Number.isFinite(p)) return '—';
  const x = 100 * p;
  if (x < 0.1) return 'under 0.1%';
  if (x >= 9.95) return `${Math.round(x)}%`;
  return `${x.toFixed(1)}%`;
}

/** "about 1 time in 7" */
export const oneIn = (p: number): string => (p >= 0.75 ? 'most times' : `about 1 time in ${Math.max(2, Math.round(1 / p))}`);

const num = (x: number) => (Number.isInteger(x) ? `${x}` : x.toFixed(1));
/** "2.7 (1 to 4)": the mean, and the 5th to 95th percentile. */
export const swingText = (s: Swing): string => `${s.mean.toFixed(1)} (${num(s.lo)} to ${num(s.hi)})`;

/** What "how often the stronger deck loses" means, for a caption. */
export const LOSES_WORDS =
  'The stronger deck is the one the power ratings put ahead. A single game: which seat it gets is a coin flip. A best of three: the loser of a game goes first in the next. Bot games, with the ratings taken as exactly right.';

export function favouredWords(name: string, l: DeckLuck): string {
  const { pairs, of, loses } = l.favoured;
  if (!loses) return `The ratings put ${name} last, so it is never the stronger deck.`;
  return `${name} is the stronger deck in ${pairs} of its ${of} pairings, and there it still loses ${chanceText(loses.game)} of single games and ${chanceText(loses.match)} of best-of-threes on average.`;
}

export const KIND_WORDS = { best: 'best other deck', top16: 'middle of the top 16', middle: 'middle of the library' } as const;

/** How the expected finishes were made: the engine, the trials, the seed and which games the ratings left out. */
export const chancesWords = (c: Pick<FieldChances, 'trials' | 'seed'>, leftOut: readonly (number | string)[]): string =>
  `Chance alone: the same field played ${c.trials.toLocaleString('en-US')} times by the forecast engine (seed ${c.seed}), with the ratings taken as exactly right${
    leftOut.length ? `; ratings fitted without the games of ${eventsWords(leftOut)}` : '; these ratings include the event’s own games'
  }. In brackets: 9 times out of 10 the number is in that range.`;

/** "event 30", "events 26 to 30", "events 26, 28 and 30" */
export function eventsWords(ids: readonly (number | string)[]): string {
  if (ids.length === 1) return `event ${ids[0]}`;
  const n = ids.map(Number).sort((a, b) => a - b);
  if (n.every((x, i) => Number.isInteger(x) && (i === 0 || x === n[i - 1]! + 1))) return `events ${n[0]} to ${n[n.length - 1]}`;
  return `events ${ids.slice(0, -1).join(', ')} and ${ids[ids.length - 1]}`;
}

/** The finish panel's conclusion, for the three numbers together. */
export function finishWords(name: string, f: FinishLuck): string {
  const out: string[] = [];
  const say = (what: string, actual: number, s: Swing, better: 'more' | 'lower') => {
    if (actual > s.hi) out.push(better === 'more' ? `more ${what} than chance usually gives` : `a worse ${what} than chance usually gives`);
    else if (actual < s.lo) out.push(better === 'more' ? `fewer ${what} than chance usually gives` : `a better ${what} than chance usually gives`);
  };
  say('titles', f.actual.titles, f.titles, 'more');
  say(`top ${f.top}s`, f.actual.cuts, f.cuts, 'more');
  say('average place', f.actual.place, f.place, 'lower');
  const end = `9 times out of 10 its place in one such event is anywhere from ${ordinal(f.single.lo)} to ${ordinal(f.single.hi)} of ${f.players} (a swing of ±${Math.round(f.single.sd)} places).`;
  return `${out.length ? `${name} had ${out.join(' and ')}.` : `All three numbers are inside what chance gives a deck of ${name}’s rating.`} ${end}`;
}

/** "The stronger deck lost 122 of 322 matches (38%); by the ratings it should lose 109 (95 to 122)." */
export function matchLuckWords(m: MatchLuck): string {
  if (!m.matches) return 'No match of this event is between two decks the ratings tell apart.';
  const inside = m.lost >= m.expected.lo && m.lost <= m.expected.hi;
  return `The stronger deck lost ${m.lost} of ${m.matches} matches (${chanceText(m.lost / m.matches)}). By the ratings it should lose ${Math.round(m.expected.mean)} (${m.expected.lo} to ${m.expected.hi}), so that is ${
    inside ? 'what chance gives' : m.lost > m.expected.hi ? 'more than chance usually gives' : 'less than chance usually gives'
  }.${m.leftOut ? ` ${m.leftOut} match${m.leftOut === 1 ? ' is' : 'es are'} left out (a deck against its own copy, one the ratings do not know, or a tie).` : ''}`;
}

export const surpriseWords = (e: EventLuck): string => {
  const { champion: c, best: b } = e;
  const same = c && c.name === b.name;
  const champ = c
    ? `The champion, ${c.name}, had a ${chanceText(c.title)} chance to win before the event (${oneIn(c.title)})${same ? ', the best chance of the field' : ''}. `
    : '';
  const best = same ? '' : `Our best-rated deck, ${b.name}, had ${chanceText(b.title)} (${oneIn(b.title)}) and finished ${ordinal(b.place)} in the Swiss rounds. `;
  const unlikely = c && !same && e.championThisUnlikely !== null ? `An event like this one is won by a deck with that chance or less ${chanceText(e.championThisUnlikely)} of the time. ` : '';
  return `${champ}${best}${unlikely}${e.favourites.actual} of our ${e.top} best-rated decks made the top ${e.top}; chance gives ${swingText(e.favourites.expected)}.`;
};

/** "Our best-rated deck, X, wins an event like the last one (71 decks, Swiss 9 rounds (Bo3) + top 8) about 1 time in 7 …" */
export const bestDeckWords = (o: { name: string; players: number; format: string; top: number; title: number; cut: number; trials: number }): string =>
  `Our best-rated deck, ${o.name}, wins an event like the last one (${o.players} decks, ${o.format}) ${oneIn(o.title)} (${chanceText(o.title)}) and makes its top ${o.top} ${chanceText(o.cut)} of the time, by ${o.trials.toLocaleString('en-US')} simulated events (seed ${LUCK_SEED}) with the ratings taken as exactly right.`;

/** The format of a plain Swiss event from its label ("Swiss 9 rounds (Bo3) + top 8"), or null. */
export function plainFormat(label: string): { rounds: number; bestOf: 1 | 3 | 5; top: number } | null {
  const m = /^Swiss (\d+) rounds? \(Bo([135])\) \+ top (\d+)$/.exec(label.trim());
  return m ? { rounds: Number(m[1]), bestOf: Number(m[2]) as 1 | 3 | 5, top: Number(m[3]) } : null;
}
