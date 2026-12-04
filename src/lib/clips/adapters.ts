// What one site's clips say beyond what any clip says (docs/CLIPS.md "How to add a site"): an adapter adds only what the
// site-agnostic code (extract.ts) cannot know. A site without one is read by GENERIC. Which addresses are decks, events
// and so on is the extension's table (tools/clipper/sites.js). Pure.
import { cleanText } from '../cleanText';
import { buildDeck, decodeDeckBuilder, legendsName, type RawDeck } from '../deckImport';
import { isoDay } from '../outsideMeta';
import type { Clip } from './clip';
import { foundFrom, type FoundDeck } from './extract';
import { meleeDeckFacts, meleeReadable, meleeResults, type MeleeResults } from './melee';

/** What a page says about itself, as printed ('' where it does not say, or says it in a way we do not read). */
export interface ClipFacts {
  /** the event's name (event, standings and report pages only: a deck page's title may name its player) */
  event: string;
  day: string;
  players: number | null;
  /** deck pages: the list's placement ("2nd") */
  placement: string;
  /** the event's page, where a deck page links it (Melee) */
  eventUrl: string;
  /** the event's format as printed ("Constructed"), where a page says it (Melee's deck pages) */
  format: string;
  /** deck pages: the list's match record as printed ("5-1-0"), where the page says it (Melee) */
  record: string;
}

/** A list read from a link's address rather than from the page. */
export interface LinkDeck {
  found: FoundDeck;
  raw: RawDeck;
  link: string;
  placement: string;
}

export interface Adapter {
  id: string;
  facts(clip: Clip): ClipFacts;
  /** names of players the clip shows where the site puts them: never written anywhere, only used to drop lines */
  playerNames(clip: Clip): string[];
  /** lists that links on the page carry in their address */
  linkDecks?(clip: Clip): LinkDeck[];
  /** an address as it may be written to an output (a site that puts a player's name in its addresses drops it here) */
  publicUrl(url: string): string;
  /** whether its lists may go to a deck-import file (Melee's may not: nothing of it enters the library) */
  imports: boolean;
  /** the clip as its lists are read, when the site puts something on its pages that is not the list (Melee) */
  readable?(clip: Clip): Clip;
  /** the rounds a deck page's list played and the standings it shows (Melee), without a player's name */
  results?(clip: Clip): MeleeResults | null;
}

// ---------------------------------------------------------------- what most sites share

const EVENT_LIKE = new Set(['event', 'standings', 'report']);

function eventName(clip: Clip): string {
  if (!EVENT_LIKE.has(clip.kind)) return '';
  // the page's own heading, else its title up to the site's name
  const h = clip.headings.find(Boolean) ?? '';
  return cleanText(h.length >= 4 ? h : (clip.title.split(/\s+[|·•–—]\s+/)[0] ?? ''), 160);
}

function playersOf(clip: Clip): number | null {
  const seen = new Set<number>();
  clip.lines.forEach((l, i) => {
    const m = l.match(/^(?:players|participants|entrants|attendance)\s*:?\s*(\d{1,5})$/i) ?? l.match(/(?:^|[^\d.,])(\d{1,5})\s+(?:players|participants|entrants)\b/i);
    if (m) seen.add(+m[1]!);
    else if (/^(?:players|participants|entrants)$/i.test(l) && /^\d{1,5}$/.test(clip.lines[i + 1] ?? '')) seen.add(+clip.lines[i + 1]!);
  });
  // two different numbers: which one is the event's is not clear
  return seen.size === 1 ? [...seen][0]! : null;
}

function dayOfPage(clip: Clip): string {
  if (!EVENT_LIKE.has(clip.kind)) return '';
  const days = new Set(clip.times.map((t) => isoDay(t.datetime)).filter(Boolean));
  return days.size === 1 ? [...days][0]! : days.size === 0 ? isoDay(clip.published) : '';
}

export const PLACE = /^#?(\d{1,4})(?:st|nd|rd|th)?\.?$/i;
const ORDINAL = /^(\d{1,4})(st|nd|rd|th)(?:\s+place)?$/i;

function placementOf(clip: Clip): string {
  if (clip.kind !== 'deck') return '';
  const seen = new Set<string>();
  for (const l of clip.lines) {
    const m = l.match(ORDINAL) ?? l.match(/^(?:placed|finished|finish|rank|place|placement|standing)\s*:?\s*#?(\d{1,4})(st|nd|rd|th)?$/i) ?? l.match(/ · finished (\d{1,4})(st|nd|rd|th)$/i);
    if (m) seen.add(m[2] ? `${m[1]}${m[2].toLowerCase()}` : m[1]!);
  }
  return seen.size === 1 ? [...seen][0]! : '';
}

const PERSON_PATH = /\/(?:profile|profiles|user|users|player|players|u|member|members)(?:\/|$)|\/@/i;
const PERSON_HEAD = /^(?:player|players|name|user|pilot|deck ?builder|author|team)$/i;

function namesOn(clip: Clip): string[] {
  const out = new Set<string>();
  const add = (s: string | undefined) => {
    const x = cleanText(s ?? '', 80).toLowerCase();
    if (x.length >= 2) out.add(x);
  };
  for (const l of clip.links) {
    try {
      if (PERSON_PATH.test(new URL(l.href).pathname)) add(l.text);
    } catch {
      // not an address
    }
  }
  for (const t of clip.tables) {
    const head = t.rows.find((r) => r.head);
    head?.cells.forEach((c, i) => {
      if (PERSON_HEAD.test(c)) for (const r of t.rows) if (r !== head) add(r.cells[i]);
    });
  }
  for (const l of clip.lines) {
    const m = l.match(/^(?:by|deck by|piloted by|player|author)\s*:?\s+(.{2,60})$/i) ?? l.match(/^(.{2,60}?) · finished /i);
    if (m) add(m[1]);
  }
  return [...out];
}

export const GENERIC: Adapter = {
  id: '',
  facts: (clip) => ({ event: eventName(clip), day: dayOfPage(clip), players: EVENT_LIKE.has(clip.kind) ? playersOf(clip) : null, placement: placementOf(clip), eventUrl: '', format: '', record: '' }),
  playerNames: namesOn,
  publicUrl: (url) => url,
  imports: false,
};

// ---------------------------------------------------------------- melee.gg

/**
 * Melee: the generic reading, and on a deck page what melee.ts reads (written from the owner's clips of winning lists'
 * pages, 2026-12-03): the event, its day and format, the list's place and record, its rounds, the standings, and the
 * hidden clipboard copy of the list left out of the reading. Event pages are read generically: none has been clipped
 * yet. Nothing from it goes into a deck-import file or the library.
 */
const MELEE: Adapter = {
  ...GENERIC,
  id: 'melee',
  facts(clip) {
    const g = GENERIC.facts(clip);
    const m = meleeDeckFacts(clip);
    return m ? { ...g, event: m.event || g.event, day: m.day || g.day, placement: m.placement || g.placement, eventUrl: m.eventUrl, format: m.format, record: m.record } : g;
  },
  readable: meleeReadable,
  results: meleeResults,
};

// ---------------------------------------------------------------- choom.gg

const CHOOM: Adapter = { ...GENERIC, id: 'choom', imports: true };

// ---------------------------------------------------------------- cyberpunk-tcg-sim.online

/** A deck-builder link without its name parameter ("PLAYER - EVENT (1st)"). */
function withoutName(url: string): string {
  try {
    const u = new URL(url);
    if (u.searchParams.has('name')) u.searchParams.delete('name');
    return u.href;
  } catch {
    return url;
  }
}

const SIM: Adapter = {
  ...GENERIC,
  id: 'sim',
  imports: true,
  publicUrl: withoutName,
  linkDecks(clip) {
    const out: LinkDeck[] = [];
    for (const href of [clip.url, ...clip.links.map((l) => l.href)]) {
      let u: URL;
      try {
        u = new URL(href);
      } catch {
        continue;
      }
      if (u.pathname.replace(/\/+$/, '') !== '/deck-builder' || u.search.length < 2) continue;
      const r = decodeDeckBuilder(u);
      if ('why' in r) continue;
      const { deck, unmatched } = buildDeck(r.deck);
      const link = withoutName(href);
      const raw: RawDeck = { ...r.deck, name: legendsName(deck.legends), author: '', source: { ...r.deck.source, link } };
      out.push({ found: foundFrom(deck, unmatched, 'link'), raw, link, placement: raw.source.placement });
    }
    return out;
  },
};

const ADAPTERS: readonly Adapter[] = [MELEE, CHOOM, SIM];

/** The adapter of a site (GENERIC when it has none: a site needs one only for what the generic code cannot know). */
export const adapterFor = (site: string): Adapter => ADAPTERS.find((a) => a.id === site) ?? GENERIC;
