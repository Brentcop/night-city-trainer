// Which lists of a finder run join the library, and under which names (docs/DECK_IMPORT.md, "New tournament decks,
// weekly"): the pure half of the weekly job (.github/workflows/deck-import.yml). tools/find_decks.py collects the lists
// of recent tournaments; scripts/deck-import-add.ts hands the checked decks here and writes what this picks. The rules:
// every card matched and the list legal; a top-8 place in an event of at least MIN_EVENT_PLAYERS players, at most
// MAX_EVENT_AGE_DAYS old; a list no deck file holds yet (library, retired and superseded lists, by listFingerprint), nor
// an earlier list of the run; newest events first, best placed first, at most MAX_NEW_DECKS a run. Anything left out is
// said with why. Never a guess: a list whose place or whose event's size is not known is left out.
import { CARD_BY_ID } from '../engine/cards';
import { deckColors } from '../engine/deck';
import { COLOR_KEYS } from './colorSplit';
import { cleanText } from './cleanText';
import { deckFileName, type DeckSourceInfo, type ImportedDeck } from './deckImport';

/**
 * The smallest event whose top 8 counts: the top 8 of fewer than 16 players is more than half the field, so a place in
 * it says little. (choom.gg's one finished tournament on 2026-12-01 had 4 players.) tools/find_decks.py holds the same
 * number and the next one, to ask for no list that would be left out here.
 */
export const MIN_EVENT_PLAYERS = 16;
/** Older events are left out when their day is known, so a first run (or one after a pause) does not bring in old formats. */
export const MAX_EVENT_AGE_DAYS = 60;
/** The places taken from an event. */
export const TOP_PLACES = 8;
/** The most decks one run adds; the rest are found again the next week. */
export const MAX_NEW_DECKS = 16;
/** The longest event name in a deck's name. */
export const EVENT_NAME_MAX = 28;

/** A deck file the project already has (data/decks and every folder under it). */
export interface HeldDeck {
  /** the file's name without its folder */
  file: string;
  name: string;
  listId: string;
  /** the Via line of its provenance (an imported deck's names the page it was found on) */
  via?: string;
}

export interface FoundDeck {
  /** the deck under its library name */
  d: ImportedDeck;
  file: string;
  rank: number;
  /** the event as its page names it, and its day when known */
  event: string;
  day: string;
}

/** A list that was not picked, and why, in words. */
export interface LeftDeck {
  d: ImportedDeck;
  why: string;
}

export interface Selection {
  /** the decks to add, in order (newest event first, best placed first) */
  picked: FoundDeck[];
  /** lists that qualify but are over MAX_NEW_DECKS: they wait for the next run */
  waiting: number;
  left: LeftDeck[];
}

/** The place of a list in its event: the rank the page gave, else an ordinal placement ("3rd"); "Season-1 #2" is none. */
export function placeOf(s: Pick<DeckSourceInfo, 'rank' | 'placement'>): number | null {
  if (s.rank !== undefined) return s.rank;
  const m = s.placement.match(/^(\d{1,4})(?:st|nd|rd|th)$/);
  return m && Number(m[1]) >= 1 ? Number(m[1]) : null;
}

/** The day of a list's event (else the day its page was published), or '' when neither is known. */
export const eventDayOf = (s: Pick<DeckSourceInfo, 'eventDay' | 'date'>): string => s.eventDay ?? (s.date ? new Date(Date.parse(s.date)).toISOString().slice(0, 10) : '');

/** Which event a list is of: the page it was found on. */
const eventKey = (d: ImportedDeck) => d.raw.source.pageLink;

const DAY_MS = 86_400_000;

/** Why a deck can't join, by itself (its event and its list); '' when it can. */
function whyNot(d: ImportedDeck, today: string): string {
  const s = d.raw.source;
  if (d.unmatched.length) return `${d.unmatched.length === 1 ? 'a card was' : `${d.unmatched.length} cards were`} not matched (${d.unmatched[0]})`;
  if (d.illegal.length) return `the list is not legal (${d.illegal[0]})`;
  if (!s.link || !s.pageLink) return 'its source or its event’s page is not known';
  const place = placeOf(s);
  if (place === null) return 'its place in the event is not known';
  if (place > TOP_PLACES) return `placed ${place}, outside the top ${TOP_PLACES}`;
  if (s.players === undefined) return 'how many played in the event is not known';
  if (s.players < MIN_EVENT_PLAYERS) return `an event of ${s.players} player${s.players === 1 ? '' : 's'}, under ${MIN_EVENT_PLAYERS}`;
  const day = eventDayOf(s);
  if (day && Date.parse(today) - Date.parse(day) > MAX_EVENT_AGE_DAYS * DAY_MS) return `the event was on ${day}, more than ${MAX_EVENT_AGE_DAYS} days ago`;
  return '';
}

/** Text with accents and apostrophes taken off. */
const plain = (t: string) =>
  t
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/['‘’]/g, '');

/** Words of an event's title that say nothing about which event it is. */
const FILLER = /\b(?:cyberpunk tcg|meta report|top \d{1,3}(?: deck ?lists?)?|deck ?lists?|results?|tournament|online)\b/gi;

const ENDS = /^[ .-]+|[ .-]+$/g;

/**
 * An event's title cut to a short, plain name: letters, digits, dots and dashes only, the filler words out, at most
 * EVENT_NAME_MAX characters, cut at a word's end. '' when nothing readable is left (a title in another script).
 */
export function shortEvent(title: string): string {
  const words = plain(cleanText(title, 400))
    .replace(/<[^<>]*>/g, ' ')
    .replace(/\s\|\s.*$/, '')
    .replace(/[^A-Za-z0-9.\- ]+/g, ' ')
    .replace(/\s+/g, ' ');
  const kept = words.replace(FILLER, ' ').replace(/\s+/g, ' ').replace(ENDS, '');
  // "Online Tournament": then its filler words are its name
  const name = /[A-Za-z0-9]{2}/.test(kept) ? kept : words.replace(ENDS, '');
  if (!/[A-Za-z0-9]{2}/.test(name)) return '';
  if (name.length <= EVENT_NAME_MAX) return name;
  const cut = name.slice(0, EVENT_NAME_MAX + 1);
  const at = cut.lastIndexOf(' ');
  return (at >= 8 ? cut.slice(0, at) : cut.slice(0, EVENT_NAME_MAX)).replace(ENDS, '');
}

/** The Legends players call by their second name; the others go by their first. */
const SECOND_NAME = new Set(['Adam Smasher', 'Muamar Reyes']);

const cardName = (id: string): string => (Object.prototype.hasOwnProperty.call(CARD_BY_ID, id) ? CARD_BY_ID[id]!.name : id);

/** A Legend as deck names write it ("Smasher", "V", "Dum Dum"). */
export function legendShort(id: string): string {
  const words = plain(cardName(id))
    .replace(/[^A-Za-z0-9.\- ]+/g, ' ')
    .trim()
    .split(/\s+/);
  if (SECOND_NAME.has(words.join(' '))) return words[1]!;
  return words[0] === words[1] ? `${words[0]} ${words[1]}` : words[0]!;
}

/** "Smasher / River / Reyes (RYY)": the Legends in the colour pill's order (the list's own within a colour), and the pill. */
export function legendsShort(legends: readonly string[]): string {
  const colour = (id: string) => COLOR_KEYS.findIndex((k) => k === CARD_BY_ID[id]?.color[0]);
  const order = legends.map((id, i) => ({ id, i })).sort((a, b) => colour(a.id) - colour(b.id) || a.i - b.i);
  return `${order.map((x) => legendShort(x.id)).join(' / ')} (${deckColors({ name: '', legends: [...legends], main: [], sideboard: [] })})`;
}

const siteShort = (site: string) => (site === 'choom.gg' ? 'Choom' : 'Sim');

/**
 * The names of a run's decks, in the style of the first imports: "Discord 5k #1: Smasher / River / Reyes (RYY)". An event
 * keeps one short name: the one its decks in the library carry already (found by the page they came from), else the
 * cut title, with the event's month and day or a number after it when another event has that name. A deck's name and file
 * are unique among every deck file here, whatever the case of the letters; a player's name is never part of them.
 */
class Names {
  private names: Set<string>;
  private files: Set<string>;
  /** event page → its short name */
  private events = new Map<string, string>();
  /** short names in use, lower case */
  private used = new Set<string>();

  constructor(held: readonly HeldDeck[]) {
    this.names = new Set(held.map((h) => h.name.toLowerCase()));
    this.files = new Set(held.map((h) => h.file.toLowerCase()));
    for (const h of held) {
      const short = h.name.match(/^(.+?) #\d+[a-z]?: /)?.[1];
      if (!short) continue;
      this.used.add(short.toLowerCase());
      const page = h.via?.match(/https?:\/\/\S+/)?.[0];
      if (page && !this.events.has(page)) this.events.set(page, short);
    }
  }

  private event(d: ImportedDeck): string {
    const key = eventKey(d);
    const known = this.events.get(key);
    if (known !== undefined) return known;
    const s = d.raw.source;
    const day = eventDayOf(s);
    const base = shortEvent(s.event ?? s.page) || `${siteShort(s.site)} ${day || 'event'}`;
    let name = base;
    if (this.used.has(name.toLowerCase()) && day) name = `${base} ${day.slice(5)}`;
    for (let k = 2; this.used.has(name.toLowerCase()); k++) name = `${base} ${k}`;
    this.used.add(name.toLowerCase());
    this.events.set(key, name);
    return name;
  }

  give(d: ImportedDeck, place: number): { name: string; file: string } {
    const event = this.event(d);
    const tail = legendsShort(d.deck.legends);
    let name = `${event} #${place}: ${tail}`;
    // two lists at one place (a tie, a team): "#3b", "#3c"
    for (let k = 1; this.names.has(name.toLowerCase()); k++) name = `${event} #${place}${String.fromCharCode(97 + Math.min(k, 25))}${k > 25 ? k : ''}: ${tail}`;
    this.names.add(name.toLowerCase());
    const whole = deckFileName(name);
    let file = whole;
    // a long name's end is cut off its file name, so a number keeps two of them apart
    for (let k = 2; this.files.has(file); k++) file = `${whole.slice(0, -'.txt'.length)}-${k}.txt`;
    this.files.add(file);
    return { name, file };
  }
}

/** The decks of a run that join the library (see the header). `today` is YYYY-MM-DD. */
export function selectDecks(decks: readonly ImportedDeck[], held: readonly HeldDeck[], today: string): Selection {
  const left: LeftDeck[] = [];
  const able: { d: ImportedDeck; place: number; day: string }[] = [];
  for (const d of decks) {
    const why = whyNot(d, today);
    if (why) left.push({ d, why });
    else able.push({ d, place: placeOf(d.raw.source)!, day: eventDayOf(d.raw.source) });
  }
  // an event whose day is not known comes last; events of one day go by their pages' addresses
  const byText = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);
  able.sort((a, b) => byText(b.day, a.day) || byText(eventKey(a.d), eventKey(b.d)) || a.place - b.place || byText(a.d.listId, b.d.listId));
  const holder = new Map<string, string>();
  for (const h of held) if (!holder.has(h.listId)) holder.set(h.listId, `${h.name} (${h.file})`);
  const names = new Names(held);
  const perEvent = new Map<string, number>();
  const picked: FoundDeck[] = [];
  let waiting = 0;
  for (const { d, place, day } of able) {
    const who = holder.get(d.listId);
    if (who !== undefined) {
      left.push({ d, why: `the list is here already: ${who}` });
      continue;
    }
    const n = (perEvent.get(eventKey(d)) ?? 0) + 1;
    if (n > TOP_PLACES) {
      left.push({ d, why: `its event has ${TOP_PLACES} lists already` });
      continue;
    }
    perEvent.set(eventKey(d), n);
    if (picked.length >= MAX_NEW_DECKS) {
      waiting++;
      continue;
    }
    const { name, file } = names.give(d, place);
    holder.set(d.listId, name);
    picked.push({ d: { ...d, deck: { ...d.deck, name } }, file, rank: place, event: d.raw.source.event ?? d.raw.source.page, day });
  }
  return { picked, waiting, left };
}

// ---------------------------------------------------------------- what the job's commit may hold

/** A placeholder note line exactly as placeholderNote (src/lib/deckImport.ts) writes one for a file of this job. */
export const PLACEHOLDER_LINE = /^ {2}'(import-[a-z0-9-]{1,80}\.txt)': importedPlaceholder\('[0-9a-f]{16}', \['[a-z0-9_]{1,80}'(?:, '[a-z0-9_]{1,80}'){0,2}\]\),$/;
