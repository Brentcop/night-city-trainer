// Finding deck lists and line-up tables in any clip, whatever the site: we know every card's name, so a "3 Card name" is
// recognised wherever it stands (rows of separate elements, tables, lines of text). Names are matched by the deck
// import's rule (resolveRef in src/lib/deckImport.ts: exactly, or the name alone when one card has it); nothing is
// guessed: a line that matches no card is listed, and a number is the number of copies only when the layout leaves one
// reading. No player names: a list is never named after a heading or a title, and a line that matched no card is kept
// only from inside a list (see `assemble`). Pure.
import { CARD_BY_ID, CARDS, cardLabel } from '../../engine/cards';
import { listFingerprint, validateDeck } from '../../engine/deck';
import type { CardDef } from '../../engine/types';
import { resolveRef } from '../deckImport';
import { legendMatcher } from '../outsideMeta';
import type { Clip, ClipRow, ClipTable } from './clip';

export interface FoundDeck {
  legends: string[];
  main: { id: string; n: number }[];
  sideboard: { id: string; n: number }[];
  /** lines inside the list that matched no card, as printed */
  unmatched: string[];
  /** why the list is not complete, in sentences (validateDeck's, and what could not be read) */
  problems: string[];
  complete: boolean;
  listId: string;
  from: 'tables' | 'rows' | 'text' | 'link';
}

export interface FoundLineup {
  /** the three Legends: our names where matched, else as printed */
  names: string[];
  ids: (string | null)[];
  /** the numbers as printed, under what the page calls them where it does */
  count?: string;
  share?: string;
  winRate?: string;
  record?: string;
  games?: string;
  printed: string[];
}

// ---------------------------------------------------------------- one text

const cache = new Map<string, CardDef | null>();
/** The card a text names exactly, or null. A set code in brackets after it ("Name (WNC)") is set aside. */
export function cardNamed(text: string): CardDef | null {
  if (text.length < 1 || text.length > 120 || !/\p{L}/u.test(text)) return null;
  const known = cache.get(text);
  if (known !== undefined) return known;
  const hit = (t: string) => {
    const r = resolveRef({ ref: t, by: 'name' });
    return r.ok ? r.card : null;
  };
  const bare = text.replace(/\s*[([](?!\s*[x×]?\s*\d+\s*[)\]])[A-Za-z0-9 _-]{1,24}[)\]]\s*$/, '');
  const card = hit(text) ?? (bare && bare !== text ? hit(bare) : null);
  if (cache.size > 50_000) cache.clear();
  cache.set(text, card);
  return card;
}

type Section = 'legends' | 'main' | 'typed' | 'side' | 'ignore';
type Tok =
  | { t: 'section'; s: Section }
  | { t: 'entry'; card: CardDef; n: number }
  | { t: 'name'; card: CardDef }
  | { t: 'num'; n: number; x: boolean }
  | { t: 'miss'; text: string }
  | { t: 'skip' }
  | { t: 'other' };

const COUNT_TAIL = String.raw`\s*[:–-]?\s*\(?\s*\d*\s*(?:\/\s*\d+)?\s*\)?`;
// ("Legend" alone is a card's type, printed beside its name)
const SECTIONS: [Section, RegExp][] = [
  ['legends', new RegExp(`^legends${COUNT_TAIL}$`, 'i')],
  ['side', new RegExp(`^(?:side\\s*-?\\s*(?:board|deck)?|sb)${COUNT_TAIL}$`, 'i')],
  ['ignore', new RegExp(`^(?:maybe\\s*board|maybe|considering|pool|tokens?)${COUNT_TAIL}$`, 'i')],
  ['typed', new RegExp(`^(?:units?|gears?|programs?)${COUNT_TAIL}$`, 'i')],
  ['main', new RegExp(`^(?:main\\s*-?\\s*(?:deck|board)?|deck\\s*list|deck|cards)${COUNT_TAIL}$`, 'i')],
];
/** The section a heading names, or null. */
export const sectionOf = (text: string): Section | null => (text.length > 40 ? null : (SECTIONS.find(([, r]) => r.test(text))?.[0] ?? null));

const MAX_COPIES = 50;

/** What one printed text is. */
function token(text: string): Tok {
  const whole = cardNamed(text);
  if (whole) return { t: 'name', card: whole };
  const s = sectionOf(text);
  if (s) return { t: 'section', s };
  if (/^[x×]$/i.test(text)) return { t: 'skip' };
  let m = text.match(/^([x×]?)\s*(\d{1,3})\s*([x×]?)$/i);
  if (m) return +m[2]! >= 1 && +m[2]! <= MAX_COPIES ? { t: 'num', n: +m[2]!, x: !!(m[1] || m[3]) } : { t: 'other' };
  m = text.match(/^(\d{1,2})\s*cop(?:y|ies) of (.+?) in deck/i);
  let n = 0;
  let name = '';
  if (m) [n, name] = [+m[1]!, m[2]!];
  else if ((m = text.match(/^[-*•]?\s*[x×]?\s*(\d{1,2})\s*[x×]?\s+(.+)$/i))) [n, name] = [+m[1]!, m[2]!];
  else if ((m = text.match(/^(.+?)\s*\(\s*[x×]?\s*(\d{1,2})\s*\)$/i)) || (m = text.match(/^(.+?)\s*[x×]\s*(\d{1,2})$/i))) [n, name] = [+m[2]!, m[1]!];
  if (!m || n < 1 || n > MAX_COPIES) return { t: 'other' };
  const card = cardNamed(name);
  if (card) return { t: 'entry', card, n };
  return /\p{L}{2,}/u.test(name) && name.length <= 80 ? { t: 'miss', text } : { t: 'other' };
}

/** Whether a heading may start another list: not a part of one ("Units"), and not a card (some pages write each card as a heading). */
const endsList = (heading: string): boolean => !!heading && !sectionOf(heading) && !['name', 'entry'].includes(token(heading).t);

// ---------------------------------------------------------------- what a page says, in order

/** n: null when the copies could not be told */
type Event = { e: 'section'; s: Section } | { e: 'break' } | { e: 'card'; card: CardDef; n: number | null; sure: boolean } | { e: 'miss'; text: string; near: boolean } | { e: 'gap' };

const isLegend = (c: CardDef) => c.type === 'Legend';
const copies = (n: number | undefined): n is number => n !== undefined && n >= 1 && n <= 3;

/** Cards with a number before or after them (or both), and where to write the copies once they can be told. */
interface Column {
  before?: number;
  after?: number;
  set(n: number | null): void;
}

/**
 * Which numbers are the copies, for the groups of one reading of a page (a table, the rows of the page, the lines of a
 * section): the side where every number is there and is 1, 2 or 3, the copies a list may have. A group where both sides
 * could be (a section of cheap cards beside their costs) follows the other groups when they all agree; else its copies
 * are not told. A group with no number at all on one side may show more than three (opened cards).
 */
function settle(groups: readonly (readonly Column[])[]): void {
  const sides = groups.map((g): 'before' | 'after' | 'both' | null => {
    const b = g.every((x) => copies(x.before));
    const a = g.every((x) => copies(x.after));
    if (a && b) return 'both';
    if (a || b) return b ? 'before' : 'after';
    if (g.every((x) => x.before !== undefined && x.after === undefined)) return 'before';
    if (g.every((x) => x.after !== undefined && x.before === undefined)) return 'after';
    return null;
  });
  const told = new Set(sides.filter((s) => s === 'before' || s === 'after'));
  const agreed = told.size === 1 ? [...told][0]! : null;
  groups.forEach((g, i) => {
    const s = sides[i] === 'both' ? agreed : sides[i];
    for (const x of g) x.set((s === 'before' ? x.before : s === 'after' ? x.after : undefined) ?? null);
  });
}

/** A run of texts in reading order (the page's lines, or a flat box of cells) as events. */
function streamEvents(texts: readonly string[], headings: ReadonlySet<string>, groups: Column[][]): Event[] {
  const toks = texts.map((x) => ({ text: x, tok: token(x) }));
  // "3 | copies of X in deck" in two pieces is one text
  for (let i = 0; i + 1 < toks.length; i++) {
    const a = toks[i]!.tok;
    if (a.t !== 'num' || !/^cop(?:y|ies) of .+ in deck/i.test(toks[i + 1]!.text)) continue;
    toks[i] = { text: '', tok: token(`${a.n} ${toks[i + 1]!.text}`) };
    toks.splice(i + 1, 1);
  }
  const explicit = toks.filter((x) => x.tok.t === 'entry').length >= 4;
  // for the names that stand alone: the numbers right before and after them, a group a section or heading
  const near = (i: number, step: number) => {
    let j = i + step;
    while (toks[j]?.tok.t === 'skip') j += step;
    const t = toks[j]?.tok;
    return t?.t === 'num' ? t : undefined;
  };
  let group: Column[] = [];
  groups.push(group);
  const out: Event[] = [];
  toks.forEach(({ text, tok }, i) => {
    if (tok.t === 'section' || headings.has(text)) groups.push((group = []));
    if (tok.t === 'section') out.push({ e: 'section', s: tok.s });
    else if (tok.t === 'entry') out.push({ e: 'card', card: tok.card, n: tok.n, sure: true });
    else if (tok.t === 'name') {
      if (isLegend(tok.card)) out.push({ e: 'card', card: tok.card, n: 1, sure: false });
      else if (!explicit && (near(i, -1) || near(i, 1))) {
        const ev: Event & { e: 'card' } = { e: 'card', card: tok.card, n: null, sure: true };
        const [b, a] = [near(i, -1), near(i, 1)];
        const marked = [b, a].filter((x) => x?.x);
        if (marked.length === 1) ev.n = marked[0]!.n;
        else group.push({ ...(b ? { before: b.n } : {}), ...(a ? { after: a.n } : {}), set: (n) => void (ev.n = n) });
        out.push(ev);
      }
    } else if (headings.has(text)) out.push({ e: 'break' });
    else if (tok.t === 'miss') {
      const last = out[out.length - 1];
      out.push({ e: 'miss', text: tok.text, near: last?.e === 'card' || last?.e === 'miss' });
    } else if (tok.t === 'other') out.push({ e: 'gap' });
  });
  return out;
}

interface RowItem {
  /** which heading it stands under (an index into the page's headings, -1: before the first) */
  h: number;
  /** the texts in the row, in order, and beside them the number under a "Qty" heading when the table has one */
  texts: string[];
  qty?: number;
}

const namesIn = (texts: readonly string[]) => {
  const at: { i: number; card: CardDef; n?: number }[] = [];
  texts.forEach((x, i) => {
    const t = token(x);
    if (t.t === 'name' || t.t === 'entry') at.push({ i, card: t.card, ...(t.t === 'entry' ? { n: t.n } : {}) });
    else {
      const num = x.match(/^cop(?:y|ies) of (.+) in deck/i) ? token(`1 ${x}`) : null;
      const before = token(texts[i - 1] ?? '');
      if (num?.t === 'entry' && before.t === 'num') at.push({ i, card: num.card, n: before.n });
    }
  });
  return at;
};

/** A group of rows (one table, or the page's rows) as events: one card a row, the copies by column. `at`: the heading the reading has come to. */
function rowEvents(rows: readonly RowItem[], all: readonly string[], at: { h: number }, groups: Column[][]): Event[] {
  const headings = new Set(all.filter(endsList));
  const out: Event[] = [];
  const group: Column[] = [];
  groups.push(group);
  for (const r of rows) {
    // every heading since the last row, also one with no row of its own (Legends shown as pictures)
    for (; at.h < r.h; at.h++) {
      const heading = all[at.h + 1] ?? '';
      const s = sectionOf(heading);
      if (s) out.push({ e: 'section', s });
      else if (headings.has(heading)) out.push({ e: 'break' });
      else {
        const named = cardNamed(heading);
        if (named && isLegend(named)) out.push({ e: 'card', card: named, n: 1, sure: false });
      }
    }
    at.h = r.h;
    const found = namesIn(r.texts);
    const cards = new Set(found.map((f) => f.card.id));
    if (cards.size === 0) {
      const toks = r.texts.map(token);
      const s = r.texts.length <= 2 ? r.texts.map(sectionOf).find(Boolean) : null;
      if (s) out.push({ e: 'section', s });
      else if (toks.length === 1 && toks[0]!.t === 'miss') out.push({ e: 'miss', text: r.texts[0]!, near: true });
      else if (toks.length === 2 && toks[0]!.t === 'num' && /\p{L}{2,}/u.test(r.texts[1]!)) out.push({ e: 'miss', text: r.texts.join(' '), near: true });
      else out.push({ e: 'gap' });
      continue;
    }
    if (cards.size > 1) {
      // three Legends and nothing else is a line-up, not a list; anything else is a box of several cards
      if (![...cards].every((id) => isLegend(CARD_BY_ID[id]!)) || r.texts.some((x) => sectionOf(x) === 'legends')) out.push(...streamEvents(r.texts, headings, groups));
      else out.push({ e: 'gap' });
      continue;
    }
    const { card } = found[0]!;
    const told = found.find((f) => f.n !== undefined)?.n ?? r.qty;
    if (isLegend(card)) {
      out.push({ e: 'card', card, n: told ?? 1, sure: told !== undefined });
      continue;
    }
    const toks = r.texts.map(token);
    const nums = toks.flatMap((t, i) => (t.t === 'num' ? [{ ...t, i }] : []));
    const marked = nums.filter((t) => t.x);
    const n = told ?? (marked.length === 1 ? marked[0]!.n : undefined);
    const ev: Event & { e: 'card' } = { e: 'card', card, n: n ?? null, sure: true };
    if (n === undefined) {
      const first = found[0]!.i;
      const last = found[found.length - 1]!.i;
      const before = nums.filter((t) => t.i < first).pop()?.n;
      const after = nums.find((t) => t.i > last)?.n;
      // a row that names a card and no number at all is a mention, not a line of a list
      if (before === undefined && after === undefined) continue;
      group.push({ ...(before !== undefined ? { before } : {}), ...(after !== undefined ? { after } : {}), set: (x) => void (ev.n = x) });
    }
    out.push(ev);
  }
  return out;
}

const QTY_HEAD = /^(?:qty|quantity|copies|amount|count|#|no\.?)$/i;

function tableItems(t: ClipTable): RowItem[] {
  const head = t.rows.find((r) => r.head);
  const qtyAt = head ? head.cells.findIndex((c) => QTY_HEAD.test(c)) : -1;
  return t.rows
    .filter((r) => r !== head)
    .map((r) => {
      const texts = r.parts ? r.cells.flatMap((c, i) => (r.parts![i]?.length ? (cardNamed(c) ? [c] : r.parts![i]!) : [c])) : r.cells;
      const q = qtyAt >= 0 ? token(r.cells[qtyAt] ?? '') : null;
      const heading = r.head && r.cells.length === 1;
      return { h: t.h, texts: (heading ? r.cells : texts).filter(Boolean), ...(q?.t === 'num' ? { qty: q.n } : {}) };
    });
}

// ---------------------------------------------------------------- lists

interface Building {
  legends: { id: string; sure: boolean }[];
  main: Map<string, number>;
  side: Map<string, number>;
  unclear: Set<string>;
  twice: Set<string>;
  unmatched: string[];
  /** a Legends heading stood in it; its Legends came after its cards */
  headed: boolean;
  legendsLast: boolean;
}
const fresh = (): Building => ({ legends: [], main: new Map(), side: new Map(), unclear: new Set(), twice: new Set(), unmatched: [], headed: false, legendsLast: false });
const total = (m: ReadonlyMap<string, number>) => [...m.values()].reduce((a, b) => a + b, 0);

/**
 * The lists an order of events holds. A list ends where the next one starts: at a Legends heading, or a Legend, once it
 * has Legends and cards; at a "Main deck" heading once it has both; at another heading once it has enough cards. A line
 * that matched no card belongs to a list only from inside it (a card of the same list, or a heading of one of its parts,
 * follows): a line between two lists ("2 <somebody>") is never kept.
 */
function assemble(events: readonly Event[], from: FoundDeck['from'], names: ReadonlySet<string>): FoundDeck[] {
  const decks: FoundDeck[] = [];
  let cur = fresh();
  let section: Section = 'main';
  let pending: { text: string; near: boolean }[] = [];
  const keep = () => {
    if (pending.length > 5) {
      // a run of lines that match nothing is as likely another part of the page (standings) as cards we do not know
      cur.unclear.add(`${pending.length} lines in a row matched no card.`);
      pending = [];
    }
    for (const p of pending) if (![...names].some((x) => p.text.toLowerCase().includes(x)) && cur.unmatched.length < 60) cur.unmatched.push(p.text);
    pending = [];
  };
  const flush = () => {
    pending = [];
    const d = finish(cur, from);
    if (d) decks.push(d);
    cur = fresh();
  };
  for (const ev of events) {
    if (ev.e === 'break') {
      pending = [];
      if ((cur.legends.length && total(cur.main) >= 10) || total(cur.main) >= 30) flush();
      section = 'main';
    } else if (ev.e === 'section') {
      if (ev.s === 'legends') {
        pending = [];
        if (cur.main.size && (cur.legends.length || (cur.headed && total(cur.main) >= 30))) flush();
        cur.headed = true;
        section = 'legends';
      } else if (ev.s === 'main') {
        pending = [];
        if (cur.legends.length && cur.main.size) flush();
        section = 'main';
      } else {
        keep();
        // "Units" under "Sideboard" is still the sideboard
        if (ev.s === 'typed') section = section === 'side' ? 'side' : 'main';
        else section = ev.s;
      }
    } else if (ev.e === 'miss') {
      if (cur.main.size && section !== 'ignore') pending.push(ev);
    } else if (ev.e === 'card') {
      if (section === 'ignore') continue;
      const { card } = ev;
      if (isLegend(card)) {
        const has = cur.legends.find((l) => l.id === card.id);
        if (section === 'side') {
          if (ev.sure) cur.unclear.add(`${cardLabel(card)} is a Legend and stands in the sideboard.`);
          continue;
        }
        const sure = ev.sure || section === 'legends';
        if ((has || cur.legends.length >= 3) && total(cur.main) >= 20) {
          flush();
          section = 'main';
        } else if (has) {
          has.sure ||= sure;
          continue;
        }
        if (cur.main.size) pending = [];
        cur.legendsLast ||= total(cur.main) >= 30;
        cur.legends.push({ id: card.id, sure });
        continue;
      }
      const into = section === 'side' ? cur.side : cur.main;
      const had = into.get(card.id);
      if (into === cur.main && (cur.legendsLast || (had !== undefined && total(cur.main) >= 40))) flush();
      keep();
      const target = section === 'side' ? cur.side : cur.main;
      const now = target.get(card.id);
      if (ev.n === null) cur.unclear.add(`The copies of ${cardLabel(card)} could not be told from the page.`);
      else if (now === undefined) target.set(card.id, ev.n);
      else if (now === ev.n) cur.twice.add(cardLabel(card));
      else target.set(card.id, now + ev.n);
    }
    if (ev.e === 'gap' && pending.length) pending = pending.filter((p) => p.near);
  }
  if (pending.length && pending.every((p) => p.near) && events[events.length - 1]?.e === 'miss') keep();
  flush();
  return decks;
}

function finish(b: Building, from: FoundDeck['from']): FoundDeck | null {
  const distinct = b.main.size + [...b.unclear].length;
  if (distinct < 8 && !(b.legends.length === 3 && distinct >= 4)) return null;
  const problems: string[] = [];
  let legends = b.legends;
  if (legends.length > 3) {
    const sure = legends.filter((l) => l.sure);
    if (sure.length === 3) legends = sure;
    else problems.push(`${legends.length} Legends are named near this list; which three are its own is not clear.`);
  }
  const deck = {
    name: '',
    legends: legends.map((l) => l.id),
    main: [...b.main].flatMap(([id, n]) => Array<string>(n).fill(id)),
    sideboard: [...b.side].flatMap(([id, n]) => Array<string>(n).fill(id)),
  };
  problems.push(...b.unclear);
  for (const x of b.twice) problems.push(`${x} is listed twice with the same number; counted once.`);
  if (b.unmatched.length) problems.push(`${b.unmatched.length} line${b.unmatched.length === 1 ? '' : 's'} matched no card.`);
  problems.push(...validateDeck(deck));
  return {
    legends: deck.legends,
    main: [...b.main].map(([id, n]) => ({ id, n })),
    sideboard: [...b.side].map(([id, n]) => ({ id, n })),
    unmatched: b.unmatched,
    problems,
    complete: !problems.length,
    listId: listFingerprint(deck),
    from,
  };
}

/** A list as a set of ids, for a deck read another way (a link). */
export function foundFrom(deck: { legends: string[]; main: string[]; sideboard: string[] }, unmatched: string[], from: FoundDeck['from']): FoundDeck {
  const tally = (ids: readonly string[]) => {
    const m = new Map<string, number>();
    for (const id of ids) m.set(id, (m.get(id) ?? 0) + 1);
    return [...m].map(([id, n]) => ({ id, n }));
  };
  const problems = [...unmatched.map((u) => u), ...validateDeck({ name: '', ...deck })];
  return { legends: deck.legends, main: tally(deck.main), sideboard: tally(deck.sideboard), unmatched: [], problems, complete: !problems.length, listId: listFingerprint(deck), from };
}

/**
 * The deck lists on a clip. The same list often stands on a page in more than one form (cells, hidden copies, text): the
 * reading with the most complete lists (then the most cards) is taken, and complete lists only another reading has are
 * added. `names`: lower-case names of players on the page (an adapter's), never kept in a line that matched no card.
 */
export function findDecks(clip: Clip, names: ReadonlySet<string> = new Set()): FoundDeck[] {
  const headings = new Set(clip.headings.filter(endsList));
  // a row inside a larger one ("3", "Card" within "3", "Card", "4") says nothing the larger one does not
  const rowsOf = (hidden: boolean): RowItem[] => {
    const rows = clip.rows.filter((r) => hidden || !r.hidden);
    const partOf = (a: ClipRow | undefined, b: ClipRow | undefined) => !!a && !!b && a.h === b.h && a.cells.length < b.cells.length && `\n${b.cells.join('\n')}\n`.includes(`\n${a.cells.join('\n')}\n`);
    return rows.filter((r, i) => !partOf(r, rows[i + 1]) && !partOf(r, rows[i - 1])).map(rowItem);
  };
  const rowItem = (r: ClipRow): RowItem => ({ h: r.h, texts: r.cells.some((c) => namesIn([c]).length || /^cop(?:y|ies) of /i.test(c)) ? r.cells : [...r.cells, ...r.alts] });
  const tablesOf = (hidden: boolean, groups: Column[][]) => {
    const at = { h: -1 };
    return clip.tables.filter((t) => hidden || !t.hidden).flatMap((t) => [{ e: 'gap' } as Event, ...rowEvents(tableItems(t), clip.headings, at, groups)]);
  };
  // Legends are often pictures with a label only: on a page of one list they count when the reading found none
  const pictured = [...new Set([...clip.labels, ...clip.images].flatMap((x) => {
    const c = cardNamed(x.replace(/,\s*RAM \d+$/i, ''));
    return c && isLegend(c) ? [c.id] : [];
  }))];
  const read = (say: (groups: Column[][]) => readonly Event[], from: FoundDeck['from']) => {
    const groups: Column[][] = [];
    const events = say(groups);
    settle(groups.filter((g) => g.length));
    const decks = assemble(events, from, names);
    const only = decks[0];
    if (decks.length === 1 && only && !only.legends.length && pictured.length === 3) {
      const deck = { name: '', legends: pictured, main: only.main.flatMap((m) => Array<string>(m.n).fill(m.id)), sideboard: only.sideboard.flatMap((m) => Array<string>(m.n).fill(m.id)) };
      const before = new Set(validateDeck({ ...deck, legends: [] }));
      const problems = [...only.problems.filter((p) => !before.has(p)), ...validateDeck(deck)];
      return [{ ...only, legends: pictured, problems, complete: !problems.length, listId: listFingerprint(deck) }];
    }
    return decks;
  };
  const readings = [
    read((g) => rowEvents(rowsOf(false), clip.headings, { h: -1 }, g), 'rows'),
    read((g) => tablesOf(false, g), 'tables'),
    read((g) => streamEvents(clip.lines, headings, g), 'text'),
    read((g) => rowEvents(rowsOf(true), clip.headings, { h: -1 }, g), 'rows'),
    read((g) => tablesOf(true, g), 'tables'),
  ];
  const worth = (ds: readonly FoundDeck[]) => ds.reduce((s, d) => s + (d.complete ? 1000 : 0) + d.legends.length + d.main.reduce((a, m) => a + m.n, 0) + d.sideboard.reduce((a, m) => a + m.n, 0) - d.unmatched.length, 0);
  let best = readings[0]!;
  for (const r of readings) if (worth(r) > worth(best)) best = r;
  const out: FoundDeck[] = [];
  const add = (d: FoundDeck) => {
    const same = out.findIndex((x) => x.listId === d.listId);
    if (same < 0) out.push(d);
    else if (d.sideboard.length > out[same]!.sideboard.length && d.complete) out[same] = d;
  };
  for (const d of best) add(d);
  for (const r of readings) for (const d of r) if (d.complete) add(d);
  // a list read in part where another reading has it whole says nothing new
  const inside = (a: FoundDeck, b: FoundDeck) => a !== b && !a.complete && b.complete && a.main.every((m) => b.main.some((x) => x.id === m.id));
  return out.filter((d) => !out.some((o) => inside(d, o)));
}

// ---------------------------------------------------------------- line-ups

const matchLegend = legendMatcher(CARDS.filter(isLegend));
/** How a site may write three Legends in one text; only with the first three may one of them be a name we do not know. */
const SEPARATORS: [RegExp, least: number][] = [[/\s*\/\s*/, 2], [/\s*\|\s*/, 2], [/\s*\+\s*/, 2], [/\s*[•·]\s*/, 3], [/\s+&\s+/, 3], [/\s*;\s*/, 3], [/,\s*/, 3], [/\s+[–—-]\s+/, 3]];

function trioOf(pieces: readonly string[], least: number): Pick<FoundLineup, 'names' | 'ids'> | null {
  if (pieces.length !== 3) return null;
  const got = pieces.map((p) => (p.length <= 80 ? matchLegend(p) : { ok: false as const, why: '' }));
  const ids = got.map((m) => (m.ok ? m.id : null));
  const known = ids.filter(Boolean);
  if (known.length < least || new Set(known).size !== known.length) return null;
  return { ids, names: ids.map((id, i) => (id ? cardLabel(CARD_BY_ID[id]!) : pieces[i]!)) };
}

/** Three Legends in one text ("A / B / C"). */
function trioIn(text: string): Pick<FoundLineup, 'names' | 'ids'> | null {
  for (const [s, least] of SEPARATORS) {
    const t = trioOf(text.split(s).map((x) => x.trim()).filter(Boolean), least);
    if (t) return t;
  }
  return null;
}

const NUMBER = /^(?:\d{1,7}(?:[.,]\d+)?\s*%?|\d+\s*[-–/]\s*\d+(?:\s*[-–/]\s*\d+)?)$/;
const RECORD = /^\d+\s*[-–]\s*\d+(?:\s*[-–]\s*\d+)?$/;
const LABELS: [keyof Pick<FoundLineup, 'count' | 'share' | 'winRate' | 'record' | 'games'>, RegExp][] = [
  ['winRate', /\bwin\s*(?:rate|%|pct|percentage)|\bwin%|^wr$|\bmatch win|\bgame win/i],
  ['share', /\bshare\b|\bmeta\s*%|% of (?:field|meta|decks)|\bof (?:field|meta)\b|\bplay rate|^%$|\bfield %/i],
  ['record', /\brecord\b|^w\s*[-–/]\s*l/i],
  ['games', /\b(?:games|matches)\b/i],
  ['count', /\b(?:players?|decks?|count|entries|copies|total|pilots)\b|^#$/i],
];
const labelOf = (s: string) => LABELS.find(([, r]) => r.test(s))?.[0] ?? null;

function put(row: FoundLineup, value: string, label: string) {
  const k = labelOf(label) ?? (RECORD.test(value) ? 'record' : null);
  if (k && row[k] === undefined) row[k] = value;
  if (row.printed.length < 12) row.printed.push(value);
}

/** Line-up rows: three Legends with numbers beside them, the numbers as printed. Not looked for on a deck's own page. */
export function findLineups(clip: Clip): FoundLineup[] {
  if (clip.kind === 'deck') return [];
  const withNumbers = (rows: FoundLineup[]) => rows.filter((r) => r.printed.length > 0).slice(0, 500);
  const fromTables = withNumbers(
    clip.tables.flatMap((t) => {
      const head = t.rows.find((r) => r.head);
      return t.rows.flatMap((r) => {
        if (r === head) return [];
        let trio: Pick<FoundLineup, 'names' | 'ids'> | null = null;
        let used = -1;
        r.cells.forEach((c, i) => {
          const t = trio ? null : (trioIn(c) ?? trioOf(r.parts?.[i] ?? [], 3));
          if (!t) return;
          trio = t;
          used = i;
        });
        if (!trio) trio = trioOf(r.cells.filter((c) => matchLegend(c).ok), 3) ?? trioOf((r.parts ?? []).flat().filter((c) => matchLegend(c).ok), 3);
        if (!trio) return [];
        const row: FoundLineup = { ...(trio as Pick<FoundLineup, 'names' | 'ids'>), printed: [] };
        r.cells.forEach((c, i) => {
          if (i !== used && NUMBER.test(c)) put(row, c, head?.cells[i] ?? '');
        });
        return [row];
      });
    }),
  );
  if (fromTables.length) return fromTables;
  const fromRows = withNumbers(
    clip.rows.flatMap((r) => {
      const texts = [...r.cells, ...r.alts];
      const trio = r.cells.map(trioIn).find(Boolean) ?? trioOf([...new Set(texts.filter((c) => matchLegend(c).ok))], 3);
      if (!trio) return [];
      const row: FoundLineup = { ...trio, printed: [] };
      r.cells.forEach((c, i) => {
        if (!NUMBER.test(c)) return;
        const label = [r.cells[i + 1], r.cells[i - 1]].find((x) => x !== undefined && !NUMBER.test(x) && labelOf(x));
        // a label belongs to a number when it stands beside no other number
        put(row, c, label !== undefined && [r.cells[i - 2], r.cells[i + 2]].every((x) => x === undefined || !NUMBER.test(x) || x === c) ? label : '');
      });
      return [row];
    }),
  );
  if (fromRows.length) return fromRows;
  const rows: FoundLineup[] = [];
  const lines = clip.lines;
  for (let i = 0; i < lines.length; i++) {
    let trio = trioIn(lines[i]!);
    let after = i + 1;
    if (!trio && i + 2 < lines.length) {
      trio = trioOf(lines.slice(i, i + 3), 3);
      after = i + 3;
    }
    if (!trio) continue;
    const row: FoundLineup = { ...trio, printed: [] };
    const next = lines.slice(after, after + 8);
    if (next.filter((l) => ['entry', 'name'].includes(token(l).t)).length >= 2) continue; // a deck's Legends
    for (const l of next) {
      if (trioIn(l) || matchLegend(l).ok) break;
      if (NUMBER.test(l)) put(row, l, '');
      else {
        const m = l.match(/^([^\d]{0,30}?)[:\s]*(\d[\d.,]*\s*%?|\d+\s*[-–]\s*\d+(?:\s*[-–]\s*\d+)?)\s*([^\d]{0,30})$/);
        if (m && labelOf(`${m[1]} ${m[3]}`)) put(row, m[2]!.trim(), `${m[1]} ${m[3]}`);
      }
    }
    rows.push(row);
    i = after - 1;
  }
  return withNumbers(rows);
}
