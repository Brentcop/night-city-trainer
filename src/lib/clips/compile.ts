// What all stored clips hold together (docs/CLIPS.md): the index of clips, the deck lists, the line-up rows, the round
// results and standings Melee's deck pages show, the deck-import document for the sites whose lists may be imported,
// and the plain-words report `npm run clips` prints. No
// player's name is in any of it: lists are named by their Legends, addresses and placements are kept, titles of deck
// pages are not. Pure.
import { CARD_BY_ID, cardLabel } from '../../engine/cards';
import { importDocument, legendsName, safeLink, siteOf, type ImportDoc, type RawDeck } from '../deckImport';
import { trioKey } from '../outsideMeta';
import { listOf } from '../listTwin';
import type { LibraryDeck } from '../library';
import { adapterFor, PLACE, type ClipFacts } from './adapters';
import { clipDay, type Clip, type ClipSites } from './clip';
import { findDecks, findLineups, type FoundDeck, type FoundLineup } from './extract';
import { listPill, type MeleeResults, type RoundOutcome } from './melee';

export interface StoredClip {
  /** "<site>/<file>" under the clips folder */
  file: string;
  clip: Clip;
}

/** One clip read: what it holds. */
export interface ReadClip extends StoredClip {
  facts: ClipFacts;
  decks: { found: FoundDeck; link: string; placement: string; raw: RawDeck | null }[];
  lineups: FoundLineup[];
  /** the rounds and standings a deck page shows (Melee), none elsewhere */
  results: MeleeResults | null;
}

export interface DeckRow {
  clip: string;
  site: string;
  url: string;
  saved: string;
  event: string;
  eventUrl: string;
  eventDay: string;
  players: number | null;
  placement: string;
  /** the event's format as printed ("Constructed"), where a page says it */
  format: string;
  /** the list's match record as printed ("5-1-0"), where its page says it */
  record: string;
  name: string;
  legends: string[];
  main: { id: string; n: number }[];
  sideboard: { id: string; n: number }[];
  listId: string;
  library: { file: string; name: string } | null;
  complete: boolean;
  problems: string[];
  unmatched: string[];
}

export type FieldRow = FoundLineup & { clip: string; site: string; url: string; saved: string; event: string; eventDay: string; key: string | null };

/**
 * What one deck page says about how its list did (Melee): its place, record and points, every round it played against
 * whom (the opponent's deck page and colour pill, never their name), and the event's top places as the page shows them.
 * One row per page, the latest clip's. The list's side is the list of the page; a pill is in this trainer's form
 * ("RRG").
 */
export interface ResultRow {
  clip: string;
  site: string;
  url: string;
  saved: string;
  event: string;
  eventUrl: string;
  eventDay: string;
  format: string;
  /** the list of the page ('' when no complete list was read from it) and its pill */
  listId: string;
  legends: string[];
  pill: string;
  placement: string;
  record: string;
  points: number | null;
  rounds: MeleeResults['rounds'];
  standings: MeleeResults['standings'];
}

export interface IndexRow {
  file: string;
  site: string;
  kind: Clip['kind'];
  url: string;
  saved: string;
  settled: boolean;
  cut: string[];
  event: string;
  eventDay: string;
  players: number | null;
  decks: number;
  completeDecks: number;
  lineups: number;
  deckLinks: number;
  deckLinksSaved: number;
}

export interface Compiled {
  index: IndexRow[];
  decks: DeckRow[];
  field: FieldRow[];
  results: ResultRow[];
  imports: ImportDoc;
  /** event and list pages with deck pages still to open, the pages that list them first */
  toOpen: { url: string; event: string; listed: number; saved: number; next: string[] }[];
}

/** What one clip holds. */
export function readOne(s: StoredClip): ReadClip {
  const a = adapterFor(s.clip.site);
  const names = new Set(a.playerNames(s.clip));
  const linked = a.linkDecks?.(s.clip) ?? [];
  const facts = a.facts(s.clip);
  const page = a.publicUrl(s.clip.url);
  const fromPage = findDecks(a.readable?.(s.clip) ?? s.clip, names)
    .filter((d) => !linked.some((l) => l.found.listId === d.listId))
    .map((found) => ({ found, link: page, placement: facts.placement, raw: null }));
  const lineups = findLineups(s.clip).map((l) => ({ ...l, names: l.names.map((n, i) => (l.ids[i] || ![...names].some((x) => n.toLowerCase().includes(x)) ? n : '(not matched)')) }));
  return { ...s, facts, decks: [...linked.map((l) => ({ found: l.found, link: l.link, placement: l.placement, raw: l.raw })), ...fromPage], lineups, results: a.results?.(s.clip) ?? null };
}

/** Where an event page says a deck stands: the place in its row, under a place heading or written as an ordinal. */
function placesOn(clip: Clip, sites: ClipSites): Map<string, string> {
  const out = new Map<string, string>();
  const note = (hrefs: readonly string[], place: string | undefined) => {
    if (!place) return;
    for (const h of hrefs) if (sites.kindOf(h) === 'deck' && !out.has(sites.pageKey(h))) out.set(sites.pageKey(h), place.replace(/^#|\.$/g, ''));
  };
  for (const t of clip.tables) {
    const head = t.rows.find((r) => r.head);
    const at = head ? head.cells.findIndex((c) => /^(?:rank|place|placement|standing|position|pos\.?|finish|#)$/i.test(c)) : -1;
    for (const r of t.rows) {
      const cell = at >= 0 ? r.cells[at] : r.cells.find((c) => /^\d{1,4}(?:st|nd|rd|th)$/i.test(c));
      if (r !== head && cell && PLACE.test(cell)) note(r.hrefs, cell);
    }
  }
  for (const r of clip.rows) note(r.hrefs, r.cells.find((c) => /^\d{1,4}(?:st|nd|rd|th)$/i.test(c)));
  return out;
}

const bySaved = (a: StoredClip, b: StoredClip) => (a.clip.savedAt < b.clip.savedAt ? -1 : a.clip.savedAt > b.clip.savedAt ? 1 : a.file < b.file ? -1 : 1);

export function compileClips(stored: readonly StoredClip[], library: readonly Pick<LibraryDeck, 'file' | 'deck'>[], sites: ClipSites): Compiled {
  const read = [...stored].sort(bySaved).map(readOne);
  const libraryLists = new Map<string, { file: string; name: string }>();
  for (const d of library) if (!libraryLists.has(listOf(d.deck))) libraryLists.set(listOf(d.deck), { file: d.file, name: d.deck.name });

  // pages that list decks: which deck pages each links to, its event, and the places it gives them
  const savedKeys = new Set(read.map((r) => r.clip.key));
  const listing = read.filter((r) => r.clip.kind !== 'deck');
  const eventOf = new Map<string, { facts: ClipFacts; url: string; place: string }>();
  const deckLinksOf = (r: ReadClip) => {
    const seen = new Map<string, string>();
    for (const l of r.clip.links) {
      const site = sites.siteOf(l.href);
      if (site?.id === r.clip.site && !sites.denied(l.href) && sites.kindOf(l.href) === 'deck' && !sites.inAddress(l.href) && !seen.has(sites.pageKey(l.href))) seen.set(sites.pageKey(l.href), l.href);
    }
    return seen;
  };
  const deckLinks = new Map(listing.map((r) => [r.file, deckLinksOf(r)]));
  for (const r of listing) {
    if (r.clip.kind !== 'event' && r.clip.kind !== 'standings') continue;
    const places = placesOn(r.clip, sites);
    for (const key of deckLinks.get(r.file)!.keys()) {
      const before = eventOf.get(key);
      const place = places.get(key) ?? '';
      // an event's own page before its standings, the latest clip of either; a place is kept when the later one has none
      if (!before || r.clip.kind === 'event' || place) eventOf.set(key, { facts: before && r.clip.kind !== 'event' ? before.facts : r.facts, url: before && r.clip.kind !== 'event' ? before.url : r.clip.url, place: place || before?.place || '' });
    }
  }

  const decks = new Map<string, DeckRow>();
  const raws = new Map<string, RawDeck>();
  const field: FieldRow[] = [];
  for (const r of read) {
    const { clip, facts } = r;
    const a = adapterFor(clip.site);
    const page = a.publicUrl(clip.url);
    // a deck page that names its event itself (Melee); a saved event page says more (its players) and comes first
    const self = clip.kind === 'deck' && facts.eventUrl ? facts : null;
    for (const d of r.decks) {
      const own = clip.kind === 'deck' ? eventOf.get(clip.key) : undefined;
      const ev = own?.facts ?? self ?? (clip.kind === 'deck' ? null : facts);
      const name = legendsName(d.found.legends);
      const row: DeckRow = {
        clip: r.file,
        site: clip.site,
        url: d.link,
        saved: clip.savedAt,
        event: ev?.event ?? '',
        eventUrl: own ? a.publicUrl(own.url) : self ? a.publicUrl(self.eventUrl) : clip.kind === 'deck' ? '' : page,
        eventDay: ev?.day || self?.day || '',
        players: ev?.players ?? null,
        placement: d.placement || own?.place || '',
        format: ev?.format || self?.format || '',
        record: clip.kind === 'deck' ? facts.record : '',
        name,
        legends: d.found.legends,
        main: d.found.main,
        sideboard: d.found.sideboard,
        listId: d.found.listId,
        library: libraryLists.get(d.found.listId) ?? null,
        complete: d.found.complete,
        problems: d.found.problems,
        unmatched: d.found.unmatched,
      };
      // one row per page and list, the latest clip's; a later, whole reading of a page replaces an earlier one in part
      const key = `${sites.pageKey(d.link)} ${row.listId}`;
      if (row.complete && clip.kind === 'deck') for (const [k, x] of decks) if (!x.complete && sites.pageKey(x.url) === sites.pageKey(d.link)) decks.delete(k);
      if (!row.complete && clip.kind === 'deck' && [...decks.values()].some((x) => x.complete && sites.pageKey(x.url) === sites.pageKey(d.link))) continue;
      decks.set(key, row);
      if (a.imports && row.complete) raws.set(key, rawOf(row, d.raw, page));
    }
    for (const l of r.lineups) field.push({ ...l, clip: r.file, site: clip.site, url: page, saved: clip.savedAt, event: facts.event, eventDay: facts.day, key: trioKey(l) });
  }
  // one result row per deck page, the latest clip's (`read` is oldest first)
  const results = new Map<string, ResultRow>();
  for (const r of read) {
    if (!r.results) continue;
    const { clip, facts } = r;
    const a = adapterFor(clip.site);
    const list = r.decks.find((d) => d.found.complete)?.found;
    results.set(clip.key, {
      clip: r.file,
      site: clip.site,
      url: a.publicUrl(clip.url),
      saved: clip.savedAt,
      event: facts.event,
      eventUrl: facts.eventUrl ? a.publicUrl(facts.eventUrl) : '',
      eventDay: facts.day,
      format: facts.format,
      listId: list?.listId ?? '',
      legends: list?.legends ?? [],
      pill: list ? listPill(list.legends) : '',
      placement: facts.placement,
      record: facts.record,
      points: r.results.points,
      rounds: r.results.rounds.map((x) => ({ ...x, opponentDeck: x.opponentDeck && a.publicUrl(x.opponentDeck) })),
      standings: r.results.standings.map((x) => ({ ...x, deck: x.deck && a.publicUrl(x.deck) })),
    });
  }

  // the same line-up row in two clips of one page and day (pages of a paged table overlap) once, the latest clip's
  const rows = new Map<string, FieldRow>();
  for (const f of field) rows.set(JSON.stringify([f.url, f.saved.slice(0, 10), f.key ?? f.names, f.printed]), f);

  const index = read.map((r): IndexRow => {
    const links = deckLinks.get(r.file);
    return {
      file: r.file,
      site: r.clip.site,
      kind: r.clip.kind,
      url: adapterFor(r.clip.site).publicUrl(r.clip.url),
      saved: r.clip.savedAt,
      settled: r.clip.settled,
      cut: r.clip.cut,
      event: r.facts.event,
      eventDay: r.facts.day,
      players: r.facts.players,
      decks: r.decks.length,
      completeDecks: r.decks.filter((d) => d.found.complete).length,
      lineups: r.lineups.length,
      deckLinks: links?.size ?? 0,
      deckLinksSaved: links ? [...links.keys()].filter((k) => savedKeys.has(k)).length : 0,
    };
  });
  const last = read[read.length - 1];
  const keep = [...decks.keys()].filter((k) => raws.has(k));
  const imports = importDocument(keep.map((k) => raws.get(k)!), last?.clip.savedAt ?? '');

  // one entry per listing page (its latest clip)
  const toOpen = new Map<string, Compiled['toOpen'][number]>();
  for (const r of listing) {
    const links = deckLinks.get(r.file)!;
    if (!links.size) continue;
    const open = [...links].filter(([k]) => !savedKeys.has(k)).map(([, href]) => adapterFor(r.clip.site).publicUrl(href));
    toOpen.set(r.clip.key, { url: adapterFor(r.clip.site).publicUrl(r.clip.url), event: r.facts.event, listed: links.size, saved: links.size - open.length, next: open.slice(0, 3) });
  }
  return { index, decks: [...decks.values()], field: [...rows.values()], results: [...results.values()], imports, toOpen: [...toOpen.values()] };
}

/** A list as the deck import reads one: cards by this trainer's id, no player, no name but the Legends'. */
function rawOf(row: DeckRow, raw: RawDeck | null, page: string): RawDeck {
  const ref = (id: string, n: number) => ({ ref: id, by: 'id' as const, count: n });
  const link = safeLink(row.url);
  const site = link ? (siteOf(new URL(link)) ?? '') : '';
  return {
    name: row.name,
    author: '',
    source: {
      site,
      link,
      page: row.event,
      pageLink: safeLink(row.eventUrl || page),
      placement: row.placement,
      date: row.eventDay,
      ...(row.players ? { players: row.players } : {}),
      ...(row.event ? { event: row.event } : {}),
      ...(row.eventDay ? { eventDay: row.eventDay } : {}),
    },
    legends: raw ? raw.legends : row.legends.map((id) => ref(id, 1)),
    main: raw ? raw.main : row.main.map((m) => ref(m.id, m.n)),
    sideboard: raw ? raw.sideboard : row.sideboard.map((m) => ref(m.id, m.n)),
    notes: [],
  };
}

// ---------------------------------------------------------------- words

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;
const copies = (xs: readonly { n: number }[]) => xs.reduce((s, x) => s + x.n, 0);
const legendsWords = (ids: readonly string[]) => ids.map((id) => cardLabel(CARD_BY_ID[id]!)).join(' / ') || 'no Legends found';

/** One list in a line or two. */
export function deckWords(d: Pick<FoundDeck, 'legends' | 'main' | 'sideboard' | 'complete' | 'problems' | 'unmatched'>, extra = ''): string[] {
  const side = copies(d.sideboard);
  const out = [`${d.complete ? 'complete list' : 'list, not complete'}: ${legendsWords(d.legends)}; main deck ${copies(d.main)}${side ? `, sideboard ${side}` : ''}${extra}`];
  for (const p of d.problems) out.push(`  ${p}`);
  for (const u of d.unmatched) out.push(`  matched no card: ${u}`);
  return out;
}

export function lineupWords(l: FoundLineup): string {
  const named = (['count', 'share', 'winRate', 'record', 'games'] as const).flatMap((k) => (l[k] !== undefined ? [`${k === 'winRate' ? 'win rate' : k} ${l[k]}`] : []));
  return `${l.names.join(' / ')}: ${named.length ? named.join(', ') : l.printed.join(', ')}`;
}

const KIND_WORDS: Record<Clip['kind'], string> = { deck: 'deck page', event: 'event page', standings: 'standings', report: 'report', list: 'list of pages', other: 'other page' };

const OUTCOMES: readonly RoundOutcome[] = ['win', 'loss', 'draw', 'bye', 'not reported', 'not read'];

/** A count of rounds by outcome: "6 rounds: 5 wins, 1 draw". */
function roundsWords(rounds: readonly { outcome: RoundOutcome }[]): string {
  const n = (o: RoundOutcome) => rounds.filter((x) => x.outcome === o).length;
  const word = (o: RoundOutcome, k: number) => (o === 'loss' ? `${k} ${k === 1 ? 'loss' : 'losses'}` : o === 'win' || o === 'draw' || o === 'bye' ? plural(k, o) : `${k} ${o}`);
  const parts = OUTCOMES.filter((o) => n(o)).map((o) => word(o, n(o)));
  return `${plural(rounds.length, 'round')}${parts.length ? `: ${parts.join(', ')}` : ''}`;
}

function resultWords(r: MeleeResults): string {
  const pills = r.rounds.filter((x) => x.opponentPill).length;
  return [r.rounds.length && `${roundsWords(r.rounds)} (${pills} of the opponents' pills shown)`, r.standings.length && plural(r.standings.length, 'standings row')].filter(Boolean).join('; ');
}

/** What one clip holds, in lines. */
export function clipWords(r: ReadClip): string[] {
  const { clip, facts } = r;
  const what = [facts.event, facts.day, facts.format, facts.players !== null && plural(facts.players, 'player'), facts.placement && `placed ${facts.placement}`, facts.record && `record ${facts.record}`].filter(Boolean).join(', ');
  const out = [`${r.file} (${clip.siteName}, ${KIND_WORDS[clip.kind]}, saved ${clipDay(clip)})${what ? `: ${what}` : ''}`];
  if (!clip.settled) out.push('  the page had not settled when it was saved: it may be in part');
  if (clip.cut.length) out.push(`  cut short by the clipper (too large): ${clip.cut.join(', ')}`);
  for (const d of r.decks) out.push(...deckWords(d.found, d.placement ? `; placed ${d.placement}` : '').map((l) => `  ${l}`));
  if (r.results) out.push(`  ${resultWords(r.results)}`);
  if (r.lineups.length) out.push(`  ${plural(r.lineups.length, 'line-up row')}: ${r.lineups.slice(0, 3).map(lineupWords).join('; ')}${r.lineups.length > 3 ? '; …' : ''}`);
  if (!r.decks.length && !r.lineups.length) out.push('  no deck list and no line-up row recognised');
  return out;
}

/** The totals, and what to open next. */
export function reportWords(c: Compiled): string[] {
  const done = c.decks.filter((d) => d.complete);
  const held = done.filter((d) => d.library).length;
  const out = [
    `In all: ${plural(c.index.length, 'clip')}, ${plural(c.decks.length, 'list')} (${done.length} complete, ${held} of them in the library already), ${plural(c.field.length, 'line-up row')}.`,
  ];
  if (c.imports.decks.length) out.push(`${plural(c.imports.decks.length, 'list')} from choom.gg and the simulator site can be read by: npx tsx scripts/import-links.ts data/raw/clips/deck-import.json`);
  for (const t of c.toOpen) {
    out.push(`${t.event || t.url}: lists ${plural(t.listed, 'deck page')}; ${t.saved === t.listed ? 'all saved' : `${t.saved} saved`}.`);
    for (const u of t.next) out.push(`  next: ${u}`);
  }
  if (c.results.length) {
    const rounds = c.results.flatMap((r) => r.rounds);
    const pills = rounds.filter((x) => x.opponentPill).length;
    out.push(`Results from ${plural(c.results.length, 'deck page')}: ${roundsWords(rounds)}, ${pills} with the opponent's pill; ${plural(c.results.reduce((s, r) => s + r.standings.length, 0), 'standings row')}. In data/raw/clips/results.json (a winner's rounds say how the winner got there, not how a deck does against another).`);
  }
  const noEvent = c.decks.filter((d) => !d.event).length;
  if (noEvent) out.push(`${plural(noEvent, 'list')} without an event: save the event’s own page too, and its name, day and places are read from there.`);
  return out;
}
