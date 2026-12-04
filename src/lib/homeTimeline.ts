// Home's data timeline (2026-12-04): when each figure Home leans on was last measured, newest first, with the next event
// ahead of them, so a reader sees at a glance how fresh the pick, the ratings, the card statistics and the latest event
// are, and whether the pick was made before the ratings it rests on last changed. Pure: Home hands in what it has (the
// ratings and the recommendation's facts in the entry chunk, then what it loads after the first paint) and the words are
// made here. Days are calendar days in the reader's time zone (a full timestamp is read in it; a bare YYYY-MM-DD is kept).
import { botWord, CURRENT_SIM_VERSION } from './playedRecord';

/** What scripts/plan.ts records beside the recommendation (src/content/recommendation.ts RECOMMENDATION_FACTS). */
export interface RecommendationFacts {
  /** the day the pick was made (YYYY-MM-DD) */
  generated: string;
  pick: string;
  /** why this deck, in plain words */
  reason: string;
  /** the power ratings it was made from: the day they last changed (`updated`), how they were measured and on what */
  ratings?: { updated: string; simVersion: number | null; bot: string | null; games: number; events: number; runs: number };
  /** the pick's finals vs the meta decks, when there were some on the current simulator */
  finals?: { date: string; games: number; bot: string | null };
  /** the pick's dedicated head-to-heads on the current simulator */
  h2h?: { from: string; to: string; opponents: number; games: number };
}

/** One line of the timeline. */
export interface TimelineEntry {
  /** a stable key */
  id: string;
  /** YYYY-MM-DD */
  day: string;
  what: string;
  detail: string;
  href?: string;
  /** a day still ahead (the next event) */
  ahead?: boolean;
  /** a warning: another simulator's figures, or a pick made before its ratings changed */
  note?: string;
}

/** How the figures were measured. */
export interface Measured {
  bot?: string | null;
  simVersion?: number | null;
}

/** What Home has for the timeline; anything absent is left out (or not loaded yet). */
export interface TimelineInput {
  now: number;
  event?: { name: string; start: number; started: boolean } | null;
  ratings?: (Measured & { updated: string; games: number; events: number; runs?: number }) | null;
  facts?: RecommendationFacts | null;
  pickFinals?: (Measured & { date: string; games: number }) | null;
  pickH2H?: (Measured & { days: string[]; games: number; opponents: number }) | null;
  cardStats?: (Measured & { date: string; games: number; lists: number }) | null;
  latestEvent?: (Measured & { id: number; date: string; format?: string; entrants?: number }) | null;
  newestDecks?: { day: string; count: number; unrated: number } | null;
  season?: (Measured & { n: number; date: string }) | null;
}

const pad = (n: number) => String(n).padStart(2, '0');
/** The calendar day of a time in the reader's time zone (YYYY-MM-DD). */
export const localDay = (ms: number): string => {
  const d = new Date(ms);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};
/** A day from a stored date: a bare YYYY-MM-DD as it is, a timestamp as the reader's day; '' when it cannot be read. */
export function dayOf(date: string | null | undefined): string {
  if (!date) return '';
  if (/^\d{4}-\d{2}-\d{2}$/.test(date)) return date;
  const t = Date.parse(date);
  return Number.isNaN(t) ? '' : localDay(t);
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
/** "Dec 4" */
export function shortDay(day: string): string {
  const [, , mm, dd] = day.match(/^(\d{4})-(\d{2})-(\d{2})$/) ?? [];
  return mm && dd ? `${MONTHS[+mm - 1] ?? mm} ${+dd}` : day;
}
/** Whole days from `day` to the reader's today: positive in the past. */
export function daysAgo(day: string, now: number): number {
  const a = Date.UTC(+day.slice(0, 4), +day.slice(5, 7) - 1, +day.slice(8, 10));
  const t = localDay(now);
  const b = Date.UTC(+t.slice(0, 4), +t.slice(5, 7) - 1, +t.slice(8, 10));
  return Math.round((b - a) / 86_400_000);
}
/** "today", "yesterday", "3 days ago", "tomorrow", "in 7 days" */
export function relativeDay(day: string, now: number): string {
  const n = daysAgo(day, now);
  if (n === 0) return 'today';
  if (n === 1) return 'yesterday';
  if (n === -1) return 'tomorrow';
  return n > 0 ? `${n} days ago` : `in ${-n} days`;
}

/** "Hard bot · simulator v13" (what is not recorded is left out). */
export function measuredWords(m: Measured): string {
  const bot = m.bot ? (botWord(m.bot) ?? m.bot) : null;
  return [bot ? `${bot} bot` : '', typeof m.simVersion === 'number' ? `simulator v${m.simVersion}` : ''].filter(Boolean).join(' · ');
}
/** The note for figures of another simulator than the current one (none when the version is current or not recorded). */
function olderNote(m: Measured, current: number): string | undefined {
  return typeof m.simVersion === 'number' && m.simVersion < current ? `older simulator (v${m.simVersion}; the current one is v${current})` : undefined;
}
const plural = (n: number, one: string, many = `${one}s`) => `${n.toLocaleString('en-US')} ${n === 1 ? one : many}`;
const joinDetail = (...xs: (string | false | null | undefined)[]) => xs.filter(Boolean).join(' · ');

/**
 * The pick's note, when it was made before the ratings it rests on last changed: the ratings move as games are added,
 * so the generated recommendation may no longer be the deck its rule would pick.
 */
export function pickStaleNote(facts: RecommendationFacts | null | undefined, ratingsUpdated: string | null | undefined): string | undefined {
  if (!facts?.ratings || !ratingsUpdated) return undefined;
  const made = dayOf(facts.ratings.updated);
  const now = dayOf(ratingsUpdated);
  return made && now && made !== now ? `made from the ratings of ${shortDay(made)}; they have changed since (${shortDay(now)})` : undefined;
}

/** The timeline's lines: the next event first (when it is ahead), then every dated figure, newest first. */
export function homeTimeline(input: TimelineInput, current = CURRENT_SIM_VERSION): TimelineEntry[] {
  const { now } = input;
  const out: TimelineEntry[] = [];
  const add = (e: TimelineEntry) => {
    if (e.day) out.push(e);
  };
  const r = input.ratings;
  if (r)
    add({
      id: 'ratings',
      day: dayOf(r.updated),
      what: 'Power ratings and ranks',
      detail: joinDetail(`${plural(r.games, 'game')} from ${plural(r.events, 'event')}${r.runs ? ` and ${plural(r.runs, 'rating run')}` : ''}`, measuredWords(r)),
      href: '#/ratings',
      note: olderNote(r, current),
    });
  const f = input.facts;
  if (f)
    add({
      id: 'pick',
      day: dayOf(f.generated),
      what: `Recommended deck: ${f.pick}`,
      detail: joinDetail(f.ratings ? `picked from the power ratings of ${shortDay(dayOf(f.ratings.updated))}` : 'picked by the tournament plan', 'with the tournament plan'),
      href: '#/guides',
      note: pickStaleNote(f, r?.updated),
    });
  const pf = input.pickFinals;
  if (pf && f)
    add({
      id: 'finals',
      day: dayOf(pf.date),
      what: `${f.pick}: finals vs the meta decks`,
      detail: joinDetail(plural(pf.games, 'game'), measuredWords(pf)),
      note: olderNote(pf, current),
    });
  const ph = input.pickH2H;
  if (ph && f && ph.days.length) {
    const days = [...ph.days].map(dayOf).filter(Boolean).sort();
    add({
      id: 'h2h',
      day: days[days.length - 1]!,
      what: `${f.pick}: head-to-heads`,
      detail: joinDetail(`${plural(ph.opponents, 'opponent')}, ${plural(ph.games, 'game')}`, measuredWords(ph), days.length > 1 && days[0] !== days[days.length - 1] ? `played ${shortDay(days[0]!)} to ${shortDay(days[days.length - 1]!)}` : ''),
      note: olderNote(ph, current),
    });
  }
  const c = input.cardStats;
  if (c)
    add({
      id: 'cards',
      day: dayOf(c.date),
      what: 'Card statistics (how the bot used each card)',
      detail: joinDetail(`${plural(c.games, 'game')} on ${plural(c.lists, 'list')}`, measuredWords(c)),
      href: '#/insights',
      note: olderNote(c, current),
    });
  const e = input.latestEvent;
  if (e)
    add({
      id: 'event',
      day: dayOf(e.date),
      what: `Latest event recorded: Event ${e.id}`,
      detail: joinDetail(e.format ?? '', typeof e.entrants === 'number' ? plural(e.entrants, 'entrant') : '', measuredWords(e)),
      href: `#/tournaments?e=${encodeURIComponent(String(e.id))}`,
      note: olderNote(e, current),
    });
  const d = input.newestDecks;
  if (d)
    add({
      id: 'decks',
      day: d.day,
      what: `Newest decks: ${plural(d.count, 'list')} added`,
      detail: d.unrated ? `${plural(d.unrated, 'library deck')} not rated yet` : 'every library deck is rated',
      href: '#/decks',
    });
  const s = input.season;
  if (s)
    add({
      id: 'season',
      day: dayOf(s.date),
      what: `Breeding season ${s.n}`,
      detail: joinDetail('bred decks and their test', measuredWords(s)),
      href: '#/seasons',
      note: olderNote(s, current),
    });
  // newest first; on one day, in the order above (the ratings before what was made from them)
  const order = new Map(out.map((x, i) => [x.id, i]));
  out.sort((a, b) => (a.day === b.day ? order.get(a.id)! - order.get(b.id)! : a.day < b.day ? 1 : -1));
  const ev = input.event;
  if (ev) {
    const day = localDay(ev.start);
    out.unshift({ id: 'next', day, what: `Next event: ${ev.name}`, detail: ev.started ? 'underway' : `starts ${relativeDay(day, now)}`, ahead: !ev.started });
  }
  return out;
}
