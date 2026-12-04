// Taking in page clips (npm run clips, docs/CLIPS.md): the untrusted reader, the deck lists and line-up rows found in
// invented clips of each kind for each site, what the outputs hold (and never hold: a player's name), and the command on
// a temporary folder (moves, copies, fullest wins, refusals, dry run, watch, the deck-import file read back). Every page
// is invented; nothing is fetched and nothing is written into the repository.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterAll, describe, expect, it, vi } from 'vitest';
import { CARD_BY_ID, CARDS, cardLabel } from '../src/engine/cards';
import { listFingerprint } from '../src/engine/deck';
import { heldBy, readClip, type Clip } from '../src/lib/clips/clip';
import { compileClips, readOne, reportWords } from '../src/lib/clips/compile';
import { listPill, meleeResults, pillOf, recordOf } from '../src/lib/clips/melee';
import { cardNamed, findDecks, findLineups, sectionOf } from '../src/lib/clips/extract';
import { buildDeck, readImport } from '../src/lib/deckImport';
import { CLIP_SITES, clipsCommand, SUPERSEDED, type ClipsIO } from '../scripts/clips-run';
import { importLinksCommand } from '../scripts/import-links-run';
import { byIdLink, fromLink, OWNER_COMPACT } from './deckImportFixtures';
import { clipOf, page } from './clipperDom';

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'nct-clips-'));
afterAll(() => fs.rmSync(tmp, { recursive: true, force: true }));

const DECK = buildDeck(fromLink(OWNER_COMPACT)).deck;
const LIST = listFingerprint(DECK);
const label = (id: string) => cardLabel(CARD_BY_ID[id]!);
const tally = (ids: readonly string[]) => {
  const m = new Map<string, number>();
  for (const id of ids) m.set(id, (m.get(id) ?? 0) + 1);
  return [...m];
};
const MAIN = tally(DECK.main);
const SIDE = tally(DECK.sideboard);
const cost = (id: string) => CARD_BY_ID[id]!.cost ?? 0;
const esc = (s: string) => s.replace(/&/g, '&amp;');
/** A second legal list with the same Legends: one copy fewer of one card, one more of another. */
const DECK2 = (() => {
  const i = MAIN.findIndex(([, n]) => n === 3);
  const main = [...DECK.main];
  main.splice(main.indexOf(MAIN[i]![0]), 1);
  main.push('detonate');
  return { ...DECK, main };
})();

const PLAYERS = ['Zebulon Quibble', 'Marigold Snark', 'xX_Fake_Player_Xx'];
const at = (h: number) => `2026-12-01T${String(h).padStart(2, '0')}:00:00.000Z`;
const MELEE_EVENT = 'https://melee.gg/Tournament/View/424242';
const MELEE_DECK = (n: number) => `https://melee.gg/Decklist/View/00000000-0000-4000-8000-00000000000${n}`;
const CHOOM_DECK = 'https://choom.gg/decks/01234567-89ab-4cde-8f01-23456789abcd';
const CHOOM_EVENT = 'https://choom.gg/events/tournaments/invented-cup';
const CHOOM_LIST = `${CHOOM_EVENT}/decklists/01234567-89ab-4cde-8f01-23456789abcd`;

/** A list as a table of two columns, with headings. */
const tableList = (d: typeof DECK) => `
  <h3>Legends (3)</h3><table>${d.legends.map((id) => `<tr><td>1</td><td><a href="/card/x">${esc(label(id))}</a></td></tr>`).join('')}</table>
  <h3>Main deck (${d.main.length})</h3><table>${tally(d.main).map(([id, n]) => `<tr><td>${n}</td><td><a href="/card/x">${esc(label(id))}</a></td></tr>`).join('')}</table>
  <h3>Sideboard (${d.sideboard.length})</h3><table>${tally(d.sideboard).map(([id, n]) => `<tr><td>${n}</td><td>${esc(label(id))}</td></tr>`).join('')}</table>`;
/** A list as rows of spans: copies, name, cost, the way choom.gg writes it. */
const spanList = (d: typeof DECK, sr = true) => `
  <h2>Legends</h2>${d.legends.map((id) => `<button aria-label="${esc(label(id))}, RAM 2"><img alt="">${''}</button>`).join('')}
  ${(['Unit', 'Gear', 'Program'] as const).map((t) => {
    const rows = tally(d.main).filter(([id]) => CARD_BY_ID[id]!.type === t);
    return `<h2>${t}s<span>${rows.reduce((s, [, n]) => s + n, 0)}</span></h2>${rows.map(([id, n]) => `<div><span>${n}${sr ? `<span> <!-- -->${n === 1 ? 'copy' : 'copies'} of ${esc(label(id))} in deck</span>` : ''}</span><span>${esc(label(id))}</span><span>${cost(id)}</span></div>`).join('')}`;
  }).join('')}
  <h2>Sideboard (7/7)</h2><div>Programs5</div>${tally(d.sideboard).map(([id, n]) => `<div><span>${n}</span><span>${esc(label(id))}</span><span>${cost(id)}</span></div>`).join('')}`;
const textList = (d: typeof DECK) => ['Legends', ...d.legends.map((id) => `1 ${label(id)}`), 'Main Deck', ...tally(d.main).map(([id, n]) => `${n}x ${label(id)}`), 'Sideboard', ...tally(d.sideboard).map(([id, n]) => `${n}x ${label(id)}`)].map((l) => `<p>${esc(l)}</p>`).join('');

const eventHtml = (decks: string[], extra = '') =>
  page(`<h1>Invented Regional</h1><p><time datetime="2026-11-29">29 November</time></p><p>128 players</p>
  <table><tr><th>Rank</th><th>Player</th><th>Record</th><th>Decklist</th></tr>${decks.map((u, i) => `<tr><td>${i + 1}</td><td><a href="/Profile/Index/${i}">${PLAYERS[i % 3]}</a></td><td>9-${i}-0</td><td><a href="${u}">${PLAYERS[i % 3]}'s deck</a></td></tr>`).join('')}</table>${extra}`, 'Invented Regional | Melee');

function clip(html: string, url: string, hour = 10): Clip {
  const r = readClip(JSON.stringify(clipOf(html, url, at(hour))), CLIP_SITES, { practice: true });
  if (!r.ok) throw new Error(r.why);
  return r.clip;
}
const only = (c: Clip) => {
  const d = findDecks(c);
  expect(d).toHaveLength(1);
  return d[0]!;
};

describe('the reader of one clip (untrusted)', () => {
  const good = clipOf(page(`<h1>x</h1>${tableList(DECK)}`), MELEE_DECK(1), at(10));
  const why = (v: unknown) => {
    const r = readClip(typeof v === 'string' ? v : JSON.stringify(v), CLIP_SITES);
    return r.ok ? 'read' : r.why;
  };

  it('reads a good one and cleans what it keeps', () => {
    expect(why(good)).toBe('read');
    const r = readClip(JSON.stringify({ ...good, title: 'a‮b\u0000c', text: `one​\ntwo\n\n${'x'.repeat(1000)}`, links: [{ text: 'l', href: 'javascript:alert(1)' }, { text: 'm', href: 'https://melee.gg/a?token=1#x' }, 7] }), CLIP_SITES);
    if (!r.ok) throw new Error(r.why);
    expect(r.clip.title).toBe('a b c');
    expect(r.clip.lines.map((l) => l.length)).toEqual([3, 3, 400]);
    expect(r.clip.links.map((l) => l.href)).not.toContain('https://melee.gg/a?token=1#x');
    expect(r.clip.links.map((l) => l.href)).toContain('https://melee.gg/a');
  });

  it.each([
    ['not JSON', '{"kind":', /not JSON/],
    ['a list', [], /no JSON object/],
    ['another kind', { ...good, kind: '<b>evil</b>' }, /not a page clip/],
    ['no schema', { ...good, schema: undefined }, /no readable schema/],
    ['a newer schema', { ...good, schema: 2 }, /newer clipper/],
    ['another site', { ...good, url: 'https://example.com/Decklist/View/1' }, /not on one of/],
    ['a site that does not agree', { ...good, site: 'choom' }, /do not agree/],
    ['a denied address', { ...good, url: 'https://melee.gg/Account/Manage' }, /never saves/],
    ['no time', { ...good, savedAt: 'yesterday' }, /when it was saved/],
    ['nothing on it', { ...good, text: '', tables: [], rows: [], links: [] }, /nothing on it/],
    ['a test page', { ...good, site: 'practice', url: 'http://localhost:8000/test/event.html' }, /own test pages/],
  ])('refuses %s', (_w, v, re) => {
    expect(why(v)).toMatch(re);
  });

  it('refuses a huge file unread and survives hostile shapes', () => {
    expect(why('x'.repeat(8_000_001))).toMatch(/too large/);
    const proto = JSON.stringify(good).replace(/^\{/, '{"__proto__":{"polluted":1},"constructor":{"prototype":{"polluted":1}},');
    expect(why(proto)).toBe('read');
    expect(({} as any).polluted).toBeUndefined();
    // the fields it needs are read as own ones only
    expect(why(`{"__proto__":${JSON.stringify(good)}}`)).toMatch(/kind is missing/);
    expect(why({ ...good, headings: 'x', tables: [null, { rows: [1, { cells: { length: 1e9 } }] }], rows: [{ cells: ['3', { toString: 1 }] }], times: {}, meta: [] })).toBe('read');
    const many = readClip(JSON.stringify({ ...good, rows: Array.from({ length: 9000 }, () => ({ cells: ['1', 'x'] })), text: 'a\n'.repeat(300_000) }), CLIP_SITES);
    expect(many.ok && [many.clip.rows.length, many.clip.lines.length]).toEqual([3000, 20_000]);
  });
});

describe('finding lists', () => {
  it('matches names exactly, with a set code set aside, and never guesses', () => {
    expect(cardNamed('V — Streetkid')?.id).toBe(cardNamed('V: Streetkid')?.id);
    expect(cardNamed('Detonate (WNC)')?.id).toBe('detonate');
    for (const x of ['V', 'Goro Takemura', 'Deton', 'detonates', 'constructor', '__proto__', '']) expect(cardNamed(x), x).toBeNull();
    expect(sectionOf('Legends (3/3)')).toBe('legends');
    expect(sectionOf('Units16')).toBe('typed');
    expect(sectionOf('Sideboard (7/7)')).toBe('side');
    expect(sectionOf('Legendary plays')).toBeNull();
  });

  it.each([
    ['a table', tableList(DECK)],
    ['rows of spans with a spoken text', spanList(DECK)],
    ['rows of spans', spanList(DECK, false)],
    ['lines of text', textList(DECK)],
    ['names before numbers', [...DECK.legends.map((id) => [id, 1] as const), ...MAIN].map(([id, n]) => `<div><span>${esc(label(id))}</span><span>x${n}</span></div>`).join('') + `<h3>Sideboard</h3>${SIDE.map(([id, n]) => `<div><span>${esc(label(id))}</span><span>x${n}</span></div>`).join('')}`],
    ['cost, name, copies in a table without a heading', `<h3>Legends</h3>${DECK.legends.map((id) => `<p>${esc(label(id))}</p>`).join('')}<h3>Main deck</h3><table>${MAIN.map(([id, n]) => `<tr><td>${cost(id)}</td><td>${esc(label(id))}</td><td>${n}</td></tr>`).join('')}</table>`],
    ['a table with a copies heading', `<h3>Legends</h3>${DECK.legends.map((id) => `<p>${esc(label(id))}</p>`).join('')}<table><tr><th>Cost</th><th>Card</th><th>Qty</th></tr>${MAIN.map(([id, n]) => `<tr><td>${cost(id)}</td><td>${esc(label(id))}</td><td>${n}</td></tr>`).join('')}</table>`],
    ['a page where each card is a heading', `<h2>Legends</h2>${DECK.legends.map((id) => `<h4>${esc(label(id))}</h4>`).join('')}<h2>Main deck</h2>${MAIN.map(([id, n]) => `<div><h4>${esc(label(id))}</h4><span>x${n}</span></div>`).join('')}`],
    ['pictures with the names in their texts', `<h3>Legends</h3>${DECK.legends.map((id) => `<img alt="${esc(label(id))}">`).join('')}<h3>Main deck</h3>${MAIN.map(([id, n]) => `<div><img alt="${esc(label(id))}"><span>${n}</span></div>`).join('')}`],
  ])('reads the list from %s', (_w, html) => {
    const d = only(clip(page(`<h1>A list</h1>${html}`), MELEE_DECK(1)));
    expect(d.problems).toEqual([]);
    expect(d.complete).toBe(true);
    expect(d.listId).toBe(LIST);
    expect([...d.legends].sort()).toEqual([...DECK.legends].sort());
  });

  it('keeps the sideboard apart, also under its own small headings', () => {
    for (const html of [tableList(DECK), spanList(DECK), textList(DECK)]) expect(new Map(only(clip(page(html), MELEE_DECK(1))).sideboard.map((x) => [x.id, x.n]))).toEqual(new Map(SIDE));
  });

  it('tells several lists on a page apart, in every form, and a list shown twice once', () => {
    for (const form of [tableList, spanList, textList] as ((d: typeof DECK) => string)[]) {
      const c = clip(page(`<h1>Two lists</h1>${form(DECK)}${form(DECK2)}${form === textList ? form(DECK) : ''}`), MELEE_EVENT);
      const lists = findDecks(c);
      // pictured Legends belong to no list on a page of two, so the spans' lists have none
      expect(lists.map((d) => [d.listId, d.complete]), form.name).toEqual(form === (spanList as unknown) ? [[expect.any(String), false], [expect.any(String), false]] : [[LIST, true], [listFingerprint(DECK2), true]]);
    }
  });

  it('keeps Legends with their own cards when they come after them', () => {
    const body = (d: typeof DECK) => [...tally(d.main), ...d.legends.map((id) => [id, 1] as const)].map(([id, n]) => `<p>${n} ${esc(label(id))}</p>`).join('');
    const other = { ...DECK2, legends: [...DECK2.legends].reverse() };
    expect(findDecks(clip(page(body(DECK) + body(other)), MELEE_EVENT)).map((d) => [d.listId, d.legends])).toEqual([[LIST, DECK.legends], [listFingerprint(DECK2), other.legends]]);
  });

  it('does not tell the copies where the layout leaves two readings', () => {
    const cheap = MAIN.filter(([id]) => cost(id) >= 1 && cost(id) <= 3);
    const rows = CARDS.filter((c) => c.type !== 'Legend' && c.cost !== null && c.cost >= 1 && c.cost <= 3).slice(0, 10);
    expect(cheap.length).toBeGreaterThan(0);
    const c = clip(page(`<h2>Main deck</h2><table>${rows.map((r, i) => `<tr><td>${(i % 3) + 1}</td><td>${esc(cardLabel(r))}</td><td>${r.cost}</td></tr>`).join('')}</table>`), MELEE_DECK(1));
    const d = findDecks(c);
    for (const x of d) {
      expect(x.complete).toBe(false);
      expect(x.main).toEqual([]);
      expect(x.problems.join(' ')).toMatch(/could not be told/);
    }
    // the same section beside another where the costs are too high to be copies is read like it
    const whole = only(clip(page(`<h1>x</h1>${spanList(DECK, false)}`), MELEE_DECK(1)));
    expect(whole.complete).toBe(true);
  });

  it('lists a line that matches no card from inside a list, and says a partial list is partial', () => {
    const lines = textList(DECK).replace('<p>Sideboard</p>', '<p>2x A Card From Tomorrow</p><p>Sideboard</p>');
    const d = only(clip(page(lines), MELEE_DECK(1)));
    expect(d.unmatched).toEqual(['2x A Card From Tomorrow']);
    expect(d.complete).toBe(false);
    const part = only(clip(page(`<p>Main Deck</p>${MAIN.slice(0, 10).map(([id, n]) => `<p>${n} ${esc(label(id))}</p>`).join('')}`), MELEE_DECK(1)));
    expect(part.complete).toBe(false);
    expect(part.problems.join(' ')).toMatch(/Needs exactly 3 Legends/);
  });

  it('is not put off by names with markup in them, or by cards named in running text', () => {
    const c = clip(page(`<p>We love <b>Detonate</b>.</p><p>3 &lt;img src=x onerror=1&gt;</p><p>Adam Smasher</p>${'<p>Detonate</p>'.repeat(3)}`), 'https://choom.gg/blog/x');
    expect(findDecks(c)).toEqual([]);
  });
});

describe('line-ups', () => {
  const [a, b, c3] = DECK.legends.map(label) as [string, string, string];
  it('reads the numbers as printed, under the headings the table has', () => {
    const html = `<table><tr><th>Legends</th><th>Players</th><th>Share</th><th>Win rate</th><th>Record</th></tr><tr><td>${a} / ${b} / ${c3}</td><td>12</td><td>9.4%</td><td>54,2 %</td><td>61-40-2</td></tr></table>`;
    expect(findLineups(clip(page(html), MELEE_EVENT))).toEqual([{ names: [a, b, c3], ids: DECK.legends, count: '12', share: '9.4%', winRate: '54,2 %', record: '61-40-2', printed: ['12', '9.4%', '54,2 %', '61-40-2'] }]);
  });

  it('reads three cells, three pictures in a cell, rows without a table, and lines of text', () => {
    const cells = findLineups(clip(page(`<table><tr><td>${a}</td><td>${b}</td><td>${c3}</td><td>7</td></tr></table>`), MELEE_EVENT));
    expect(cells).toEqual([{ names: [a, b, c3], ids: DECK.legends, printed: ['7'] }]);
    const pictures = findLineups(clip(page(`<table><tr><th>Deck</th><th>Meta share</th></tr><tr><td><img alt="${a}"><img alt="${b}"><img alt="${c3}"></td><td>8%</td></tr></table>`), MELEE_EVENT));
    expect(pictures[0]).toMatchObject({ ids: DECK.legends, share: '8%' });
    const rows = findLineups(clip(page(`<div><i>${a} / ${b} / ${c3}</i><b>14</b><span>players</span></div>`), MELEE_EVENT));
    expect(rows[0]).toMatchObject({ ids: DECK.legends, count: '14' });
    const text = findLineups(clip(page(`<p>${a}</p><p>${b}</p><p>${c3}</p><p>Win rate 51.3%</p><p>20 decks</p>`), MELEE_EVENT));
    expect(text[0]).toMatchObject({ ids: DECK.legends, winRate: '51.3%', count: '20' });
  });

  it('keeps an ambiguous Legend unmatched, and finds no line-up in a list or on a deck’s page', () => {
    const r = findLineups(clip(page(`<table><tr><td>${a} / ${b} / V</td><td>7</td></tr></table>`), MELEE_EVENT));
    expect(r[0]!.ids).toEqual([DECK.legends[0], DECK.legends[1], null]);
    expect(findLineups(clip(page(textList(DECK)), MELEE_EVENT))).toEqual([]);
    expect(findLineups(clip(page(tableList(DECK)), MELEE_DECK(1)))).toEqual([]);
  });
});

describe('what the clips hold together', () => {
  const stored = (...cs: Clip[]) => cs.map((c, i) => ({ file: `${c.site}/c${i}.json`, clip: c }));

  it('joins a deck page to its event: name, day, players and place', () => {
    const c = compileClips(stored(clip(eventHtml([MELEE_DECK(1), MELEE_DECK(2)]), MELEE_EVENT), clip(page(`<h1>${PLAYERS[0]} - list</h1>${tableList(DECK)}`, `${PLAYERS[0]} deck`), MELEE_DECK(2), 11)), [{ file: 'lib.txt', deck: { ...DECK, name: 'Lib' } as any }], CLIP_SITES);
    expect(c.decks).toHaveLength(1);
    expect(c.decks[0]).toMatchObject({ event: 'Invented Regional', eventUrl: MELEE_EVENT, eventDay: '2026-11-29', players: 128, placement: '2', complete: true, listId: LIST, library: { file: 'lib.txt', name: 'Lib' } });
    expect(c.toOpen).toEqual([{ url: MELEE_EVENT, event: 'Invented Regional', listed: 2, saved: 1, next: [MELEE_DECK(1)] }]);
    expect(c.index.map((x) => [x.kind, x.decks, x.deckLinks, x.deckLinksSaved])).toEqual([['event', 0, 2, 1], ['deck', 1, 0, 0]]);
    // nothing of Melee goes to the import file
    expect(c.imports.decks).toEqual([]);
  });

  it('takes the latest whole reading of a page for its list', () => {
    const part = clip(page(textList({ ...DECK, main: DECK.main.slice(0, 20) })), MELEE_DECK(1), 9);
    const whole = clip(page(textList(DECK)), MELEE_DECK(1), 12);
    for (const order of [[part, whole], [whole, part]]) {
      const c = compileClips(stored(...order), [], CLIP_SITES);
      expect(c.decks.map((d) => [d.listId, d.complete])).toEqual([[LIST, true]]);
    }
  });

  it('reads the simulator site’s lists from its links, without the players in them', () => {
    const report = page(`<h1>Invented Season Report</h1><p>by ${PLAYERS[1]}</p><a href="${esc(byIdLink(`${PLAYERS[0]} - Invented Cup (1st)`))}">Open in deck builder</a><a href="${esc(OWNER_COMPACT)}">again</a><table><tr><th>Deck</th><th>Share</th></tr><tr><td>${DECK.legends.map(label).join(' / ')}</td><td>11%</td></tr></table>`);
    const r = readOne({ file: 'sim/x.json', clip: clip(report, 'https://cyberpunk-tcg-sim.online/meta/season-1') });
    expect(r.decks.map((d) => [d.found.complete, d.found.listId, d.placement])).toEqual([[true, LIST, '1st'], [true, LIST, '']]);
    expect(r.lineups).toHaveLength(1);
  });

  it('writes the import file’s decks as the deck import reads them', () => {
    const c = compileClips(
      stored(
        clip(page(`<h1>Invented Cup</h1><time datetime="2026-11-30"></time><p>16 players</p><a href="${CHOOM_LIST}">1st ${PLAYERS[0]}</a>`), CHOOM_EVENT),
        clip(page(`<h1>A deck</h1><p>${PLAYERS[0]} · finished 1st</p>${spanList(DECK)}`), CHOOM_LIST, 11),
        clip(page(`<h1>Part</h1>${spanList({ ...DECK, main: DECK.main.slice(0, 20) })}`), CHOOM_DECK, 11),
      ),
      [],
      CLIP_SITES,
    );
    const back = readImport(JSON.stringify(c.imports));
    if (!back.ok) throw new Error(back.why);
    expect(back.warnings).toEqual([]);
    expect(back.doc.ran).toBe(at(11));
    expect(back.doc.decks).toHaveLength(1);
    const d = buildDeck(back.doc.decks[0]!);
    expect([d.ready, d.listId, d.deck.sideboard.length]).toEqual([true, LIST, 7]);
    expect(d.raw.author).toBe('');
    expect(d.raw.source).toMatchObject({ site: 'choom.gg', link: CHOOM_LIST, page: 'Invented Cup', pageLink: CHOOM_EVENT, placement: '1st', players: 16, event: 'Invented Cup', eventDay: '2026-11-30' });
  });
});

// ---------------------------------------------------------------- Melee's deck pages (src/lib/clips/melee.ts)

/** One round of a path: the opponent, their deck (pill and link, or none) and the result as Melee prints it. */
type PathRound = [opponent: string, deck: [pill: string, n: number] | null, result: string];
/**
 * An invented Melee deck page in the shape the owner's clips have: the event link and day line, the list as lines and
 * as rows (section titles that are not headings), the standings with empty player and deck cells, the path, and the
 * clipboard copy of the list on one line.
 */
function meleeDeckHtml(o: { owner?: string; rank?: string; rounds?: PathRound[]; deck?: typeof DECK } = {}) {
  const d = o.deck ?? DECK;
  const owner = o.owner ?? PLAYERS[0]!;
  const rows = (xs: [string, number][]) => xs.map(([id, n]) => `<div><span>${n}</span> <a href="https://melee.gg/Card/View/x">${esc(label(id))}</a></div>`).join('');
  const rounds: PathRound[] = o.rounds ?? [
    [PLAYERS[1]!, ['G B R', 3], `${owner} won 2-1-0`],
    [PLAYERS[2]!, null, `${PLAYERS[2]} won 2-0-0`],
    [PLAYERS[1]!, ['Y Y R', 4], '1-1-1 Draw'],
    ['', null, `${owner} was assigned a bye`],
    [PLAYERS[2]!, ['Decklist', 5], 'Not reported'],
  ];
  return page(
    `<nav><a href="https://melee.gg/Decklists">Decklists</a></nav>
     <div><a href="https://melee.gg/Profile/Index/zq">${owner}</a></div><div>G R R</div>
     <div><a href="${MELEE_EVENT}">Invented Showdown</a></div>
     <p>Nov 2nd 2026 • Cyberpunk TCG • Constructed • Deck: 40 cards • Sideboard: 7 cards</p>
     <div>Legends (3)</div>${rows(d.legends.map((id) => [id, 1]))}
     <div>Deck (${d.main.length})</div>${rows(tally(d.main))}
     <div>Sideboard (${d.sideboard.length})</div>${rows(tally(d.sideboard))}
     <div>Tournament Standings</div><a href="${MELEE_EVENT}">View All</a>
     <table><thead><tr><th>Rank</th><th>Player</th><th>Decklist</th><th>Match Record</th><th>Game Record</th><th>Points</th></tr></thead>
     <tbody>${[['1', '4-0-1', '8-1-2', '13'], ['2', '3-1-1', '7-1-3', '10']].map(([r, m, g, p]) => `<tr><td>${r}</td><td><a href="https://melee.gg/Profile/"></a></td><td><a href="https://melee.gg/Decklist/View/"></a></td><td>${m}</td><td>${g}</td><td>${p}</td></tr>`).join('')}</tbody></table>
     <div>Tournament Path</div><div><a href="https://melee.gg/Profile/Index/zq">${owner}</a></div><p>${o.rank ?? 'Rank: 2 • Record: 3-1-1 • Points: 10'}</p>
     <table><thead><tr><th>Round</th><th>Opponent</th><th>Decklist</th><th>Result</th></tr></thead>
     <tbody>${rounds.map(([opp, deck, res], i) => `<tr><td>${i + 1}</td><td>${opp ? `<a href="https://melee.gg/Profile/Index/o${i}">${opp}</a>` : ''}</td><td>${deck ? `<a href="${MELEE_DECK(deck[1])}">${deck[0]}</a>` : ''}</td><td>${res}</td></tr>`).join('')}</tbody></table>
     <pre>MainDeck ${tally([...d.main, ...d.sideboard]).map(([id, n]) => `${n} ${esc(label(id))}`).join(' ')}</pre>`,
    'G R R | Melee',
  );
}

describe('Melee’s deck pages', () => {
  const stored = (...cs: Clip[]) => cs.map((c, i) => ({ file: `${c.site}/m${i}.json`, clip: c }));

  it('reads one list, its sideboard apart: not the rows (no section headings) and not the clipboard copy', () => {
    const c = clip(meleeDeckHtml(), MELEE_DECK(1));
    // read as rows, or from the clipboard copy, the list has no sideboard (on the owner's clips it joined the main deck)
    const rowsOnly = findDecks({ ...c, lines: [] });
    const copyOnly = findDecks({ ...c, rows: [], tables: [], lines: c.lines.filter((l) => l.startsWith('MainDeck ') || l.startsWith('Legends') || /^1 /.test(l)) });
    for (const ds of [rowsOnly, copyOnly]) {
      expect(ds.length).toBeGreaterThan(0);
      for (const d of ds) expect(d.sideboard).toEqual([]);
    }
    const r = readOne({ file: 'melee/x.json', clip: c });
    expect(r.decks.map((d) => [d.found.complete, d.found.listId, d.found.sideboard.reduce((t, m) => t + m.n, 0)])).toEqual([[true, LIST, 7]]);
  });

  it('reads the event, its day and format, and the list’s place and record from the deck page alone', () => {
    const c = compileClips(stored(clip(meleeDeckHtml(), MELEE_DECK(1))), [], CLIP_SITES);
    expect(c.decks).toHaveLength(1);
    expect(c.decks[0]).toMatchObject({ event: 'Invented Showdown', eventUrl: MELEE_EVENT, eventDay: '2026-11-02', format: 'Constructed', placement: '2nd', record: '3-1-1', players: null, listId: LIST });
    expect(reportWords(c).join('\n')).not.toMatch(/without an event/);
    expect(c.imports.decks).toEqual([]);
  });

  it('reads every round for the list of the page, and the standings, without a name', () => {
    const c = compileClips(stored(clip(meleeDeckHtml(), MELEE_DECK(1))), [], CLIP_SITES);
    expect(c.results).toHaveLength(1);
    const r = c.results[0]!;
    expect(r).toMatchObject({ url: MELEE_DECK(1), event: 'Invented Showdown', eventUrl: MELEE_EVENT, eventDay: '2026-11-02', format: 'Constructed', listId: LIST, legends: DECK.legends, pill: listPill(DECK.legends), placement: '2nd', record: '3-1-1', points: 10 });
    expect(r.rounds).toEqual([
      { round: '1', opponentDeck: MELEE_DECK(3), opponentPill: 'RBG', outcome: 'win', games: [2, 1, 0] },
      { round: '2', opponentDeck: '', opponentPill: '', outcome: 'loss', games: [0, 2, 0] },
      { round: '3', opponentDeck: MELEE_DECK(4), opponentPill: 'RYY', outcome: 'draw', games: [1, 1, 1] },
      { round: '4', opponentDeck: '', opponentPill: '', outcome: 'bye', games: null },
      // a deck named otherwise than by its pill keeps its link only
      { round: '5', opponentDeck: MELEE_DECK(5), opponentPill: '', outcome: 'not reported', games: null },
    ]);
    expect(r.standings).toEqual([
      { rank: 1, pill: '', deck: '', matchRecord: '4-0-1', gameRecord: '8-1-2', points: 13 },
      { rank: 2, pill: '', deck: '', matchRecord: '3-1-1', gameRecord: '7-1-3', points: 10 },
    ]);
    expect(reportWords(c).join('\n')).toContain('Results from 1 deck page: 5 rounds: 1 win, 1 loss, 1 draw, 1 bye, 1 not reported, 2 with the opponent');
    const all = JSON.stringify(c).toLowerCase();
    for (const name of PLAYERS) expect(all.includes(name.toLowerCase()), name).toBe(false);
  });

  it('tells a round from the record when the result names the players otherwise, and only when the record settles it', () => {
    const named = (n: number) => `Someone Else ${n}`;
    const rounds: PathRound[] = [
      [PLAYERS[1]!, ['G B R', 3], `${named(0)} won 2-0-0`],
      [PLAYERS[2]!, null, `${named(1)} won 2-1-0`],
      [PLAYERS[1]!, null, '0-0-1 Draw'],
    ];
    // wins-draws-losses: two wins and the draw, nothing left over: both unread rounds are wins
    const won = meleeResults(clip(meleeDeckHtml({ rounds, rank: 'Rank: 1 • Record: 2-1-0 • Points: 7' }), MELEE_DECK(1)))!;
    expect(won.rounds.map((x) => [x.outcome, x.games, x.byRecord ?? false])).toEqual([['win', [2, 0, 0], true], ['win', [2, 1, 0], true], ['draw', [0, 0, 1], false]]);
    const lost = meleeResults(clip(meleeDeckHtml({ rounds, rank: 'Rank: 5 • Record: 0-1-2 • Points: 1' }), MELEE_DECK(1)))!;
    expect(lost.rounds.map((x) => [x.outcome, x.games])).toEqual([['loss', [0, 2, 0]], ['loss', [1, 2, 0]], ['draw', [0, 0, 1]]]);
    // one win and one loss: which is which the record cannot say
    const open = meleeResults(clip(meleeDeckHtml({ rounds, rank: 'Rank: 3 • Record: 1-1-1 • Points: 4' }), MELEE_DECK(1)))!;
    expect(open.rounds.map((x) => [x.outcome, x.games])).toEqual([['not read', null], ['not read', null], ['draw', [0, 0, 1]]]);
  });

  it('writes pills in this trainer’s order, and reads records as Melee prints them (wins-draws-losses)', () => {
    expect(['G R R', 'Y B G', 'R R R', 'GRR', 'G R', 'G R X', ''].map(pillOf)).toEqual(['RRG', 'BGY', 'RRR', '', '', '', '']);
    expect(pillOf(DECK.legends.map((id) => CARD_BY_ID[id]!.color![0]).join(' '))).toBe(listPill(DECK.legends));
    expect(recordOf('5-1-0')).toEqual({ wins: 5, draws: 1, losses: 0 });
    expect(recordOf('5-1')).toBeNull();
  });

  it('keeps the latest clip of a page, and leaves event pages and other sites as they were', () => {
    const early = clip(meleeDeckHtml({ rank: 'Rank: 4 • Record: 2-1-1 • Points: 7' }), MELEE_DECK(1), 9);
    const late = clip(meleeDeckHtml(), MELEE_DECK(1), 12);
    for (const order of [[early, late], [late, early]]) expect(compileClips(stored(...order), [], CLIP_SITES).results.map((r) => r.record)).toEqual(['3-1-1']);
    const c = compileClips(stored(clip(eventHtml([MELEE_DECK(1)]), MELEE_EVENT), clip(page(`<h1>x</h1>${spanList(DECK)}`), CHOOM_DECK)), [], CLIP_SITES);
    expect(c.results).toEqual([]);
    expect(c.decks.map((d) => [d.format, d.record])).toEqual([['', '']]);
  });
});

describe('no player’s name in any output', () => {
  it('from any site or kind of page, hostile layouts too', () => {
    const [p, q, r] = PLAYERS as [string, string, string];
    const clips = [
      clip(eventHtml([MELEE_DECK(1)], `<h2>Top decks</h2><p>1 ${p}</p>${textList(DECK)}<p>2 ${q}</p>${textList(DECK2)}<p>3 ${r}</p>`), MELEE_EVENT),
      // no headings between the lists, and the names written like cards
      clip(page(`<h1>Lists</h1>${[DECK, DECK2].map((d, i) => `<p>${i + 1} ${[p, q][i]}</p>${[...d.legends.map((id) => [id, 1] as const), ...tally(d.main)].map(([id, n]) => `<p>${n} ${esc(label(id))}</p>`).join('')}`).join('')}<p>3 ${r}</p><p>The end</p>`), MELEE_EVENT.replace('424242', '5'), 12),
      clip(page(`<h1>${p}</h1><p>by ${q}</p><p>2 ${q}</p>${tableList(DECK)}<p>1 ${r}</p>`, `${p} - Deck | Melee`), MELEE_DECK(1), 11),
      clip(page(`<h1>${p}’s list</h1><p>${p} · finished 2nd</p>${spanList(DECK)}<p>1 ${q}</p>`, `${p}`), CHOOM_LIST, 11),
      clip(page(`<h1>Invented Season</h1><a href="${esc(byIdLink(`${p} - Invented Cup (1st)`))}">${p}</a><table><tr><th>Player</th><th>Deck</th><th>Wins</th></tr><tr><td>${q}</td><td>${DECK.legends.slice(0, 2).map(label).join(' / ')} / ${q}</td><td>9</td></tr></table>`), 'https://cyberpunk-tcg-sim.online/meta/season-1', 11),
      clip(page(`<h1>x</h1>${textList(DECK)}`, p), byIdLink(`${p} - Invented Cup (1st)`).replace(/%3A/g, ':'), 12),
      clip(meleeDeckHtml({ owner: q }), MELEE_DECK(2), 13),
    ];
    const c = compileClips(clips.map((x, i) => ({ file: `${x.site}/${i}.json`, clip: x })), [], CLIP_SITES);
    expect(c.decks.length).toBeGreaterThan(4);
    const all = JSON.stringify(c).toLowerCase();
    for (const name of PLAYERS) for (const part of [name, ...name.split(' '), encodeURIComponent(name), name.replace(/ /g, '+')]) expect(all.includes(part.toLowerCase()), part).toBe(false);
  });
});

// ---------------------------------------------------------------- the command

function folders(name: string) {
  const from = path.join(tmp, name, 'downloads');
  const store = path.join(tmp, name, 'store');
  fs.mkdirSync(from, { recursive: true });
  const put = (file: string, v: unknown) => {
    const p = path.join(from, file);
    fs.mkdirSync(path.dirname(p), { recursive: true });
    fs.writeFileSync(p, typeof v === 'string' ? v : JSON.stringify(v));
    return p;
  };
  const run = (argv: string[] = [], io: Partial<ClipsIO> = {}) => {
    const out: string[] = [];
    const err: string[] = [];
    const code = clipsCommand(['--from', from, '--store', store, ...argv], { out: (l) => out.push(l), err: (l) => err.push(l), library: () => [], ...io });
    return { code, out: out.join('\n'), err: err.join('\n') };
  };
  const files = (dir: string): string[] => (fs.existsSync(dir) ? fs.readdirSync(dir, { recursive: true, withFileTypes: true }).filter((e) => e.isFile()).map((e) => path.relative(dir, path.join(e.parentPath, e.name)).split(path.sep).join('/')).sort() : []);
  const json = (f: string) => JSON.parse(fs.readFileSync(path.join(store, f), 'utf8'));
  return { from, store, put, run, kept: () => files(store).filter((f) => f.includes('/')), left: () => files(from), json };
}

describe('npm run clips', () => {
  const deckHtml = page(`<h1>A list</h1>${tableList(DECK)}`);

  it('moves clips in, says what they hold and what to open next, and a second run changes nothing', () => {
    const f = folders('basic');
    f.put('melee/20261201-100000-tournament-view-424242.json', clipOf(eventHtml([MELEE_DECK(1), MELEE_DECK(2)]), MELEE_EVENT, at(10)));
    f.put('melee/20261201-110000-decklist (1).json', clipOf(deckHtml, MELEE_DECK(1), at(11)));
    const r = f.run();
    expect(r.code).toBe(0);
    expect(f.left()).toEqual([]);
    expect(f.kept()).toEqual(['melee/20261201-100000-tournament-view-424242.json', 'melee/20261201-110000-decklist-view-00000000-0000-4000-8000-000000000001.json']);
    expect(r.out).toContain('Kept 2 new clips.');
    expect(r.out).toContain('complete list: ');
    expect(r.out).toContain('Invented Regional: lists 2 deck pages; 1 saved.');
    expect(r.out).toContain(`next: ${MELEE_DECK(2)}`);
    for (const name of PLAYERS) expect(r.out).not.toContain(name);
    expect(f.json('decks.json')).toHaveLength(1);
    expect(f.json('results.json')).toEqual([]);
    expect(f.json('deck-import.json').decks).toEqual([]);
    const before = fs.readFileSync(path.join(f.store, 'decks.json'), 'utf8');
    expect(f.run().out).toContain('No new clips.');
    expect(fs.readFileSync(path.join(f.store, 'decks.json'), 'utf8')).toBe(before);
    expect(f.run(['--list']).out).toContain('2 clips.');
    expect(f.run(['--show', 'decklist']).out).toContain('main: ');
    expect(f.run(['--show', 'nowhere']).code).toBe(1);
  });

  it('drops an exact copy, keeps the fullest of a page and day, and never a name twice', () => {
    const f = folders('fullest');
    const standings = (names: number, from = 0) => page(`<h1>Standings</h1><p>Some words</p>${'<p>around the table</p>'}<table><tr><th>Rank</th><th>Player</th></tr>${Array.from({ length: names }, (_, i) => `<tr><td>${from + i + 1}</td><td>Somebody ${from + i}</td></tr>`).join('')}</table>`);
    const url = `${MELEE_EVENT}/standings`;
    f.put('melee/20261201-100000-a.json', clipOf(standings(20), url, at(10)));
    f.run();
    // the same page again, with nothing new: dropped
    f.put('melee/20261201-103000-a.json', clipOf(standings(20), url, at(11)));
    expect(f.run().out).toContain('1 exact copy dropped');
    // after "load more": the fuller one is kept, the earlier one set aside, not deleted
    f.put('melee/20261201-100000-a.json', clipOf(standings(50), url, at(12)));
    expect(f.run().out).toContain('1 set aside');
    expect(f.kept()).toEqual(['melee/20261201-100000-a.json', `${SUPERSEDED}/melee/20261201-100000-a.json`]);
    expect(f.run(['--show', 'a.json']).out).toContain('1 table');
    // a lesser one that comes late is set aside
    f.put('melee/20261201-130000-a.json', clipOf(standings(30), url, at(13)));
    f.run();
    expect(f.kept().filter((x) => !x.startsWith(SUPERSEDED))).toEqual(['melee/20261201-100000-a.json']);
    // page 2 of the table at the same address, and the same page on another day: both kept
    f.put('melee/20261201-100000-a.json', clipOf(standings(50, 50), url, at(14)));
    f.put('melee/20261202-100000-a.json', clipOf(standings(40), url, '2026-12-02T10:00:00.000Z'));
    f.run();
    expect(f.kept().filter((x) => !x.startsWith(SUPERSEDED))).toEqual(['melee/20261201-100000-a-2.json', 'melee/20261201-100000-a.json', 'melee/20261202-100000-a.json']);
    expect(f.left()).toEqual([]);
    const a = clip(standings(20), url);
    expect([heldBy(a, clip(standings(50), url)), heldBy(clip(standings(50), url), a)]).toEqual([true, false]);
  });

  it('leaves what is not a clip where it is, with a sentence, and takes the rest', () => {
    const f = folders('refuse');
    f.put('melee/half.json', '{"kind":"nct-clip",');
    f.put('other.json', { kind: 'nct-deck-import', schema: 1 });
    f.put('melee/newer.json', { ...clipOf(deckHtml, MELEE_DECK(1)), schema: 9 });
    f.put('melee/account.json', { ...clipOf(deckHtml, MELEE_DECK(1)), url: 'https://melee.gg/account' });
    f.put('melee/huge.json', ' '.repeat(8_000_001));
    f.put('melee/deep/er/unseen.json', clipOf(deckHtml, MELEE_DECK(1)));
    f.put('melee/note.txt', 'x');
    f.put('melee/good.json', clipOf(deckHtml, MELEE_DECK(1)));
    const r = f.run();
    expect(r.code).toBe(0);
    expect(r.out.match(/Left where it is/g)).toHaveLength(5);
    expect(f.left()).toEqual(['melee/account.json', 'melee/deep/er/unseen.json', 'melee/half.json', 'melee/huge.json', 'melee/newer.json', 'melee/note.txt', 'other.json']);
    expect(f.kept()).toHaveLength(1);
    // a file dropped into the store by hand is judged the same
    fs.writeFileSync(path.join(f.store, 'melee', 'broken.json'), '[]');
    expect(f.run().out).toContain('Not read: melee/broken.json');
  });

  it('a dry run moves and writes nothing', () => {
    const f = folders('dry');
    f.put('melee/a.json', clipOf(deckHtml, MELEE_DECK(1)));
    const r = f.run(['--dry-run']);
    expect(r.out).toContain('Would keep 1 new clip.');
    expect(r.out).toContain('complete list');
    expect(f.left()).toEqual(['melee/a.json']);
    expect(fs.existsSync(f.store)).toBe(false);
  });

  it('writes a deck-import file that import-links reads', () => {
    const f = folders('import');
    f.put('choom/a.json', clipOf(page(`<h1>A deck</h1>${spanList(DECK)}`), CHOOM_DECK, at(10)));
    f.put('melee/b.json', clipOf(page(`<h1>A deck</h1>${tableList(DECK2)}`), MELEE_DECK(1), at(10)));
    expect(f.run().out).toContain('1 list from choom.gg and the simulator site');
    const decks = path.join(tmp, 'import', 'decks');
    fs.mkdirSync(decks);
    const out: string[] = [];
    const code = importLinksCommand([path.join(f.store, 'deck-import.json'), '--dir', decks], { out: (l) => out.push(l), err: (l) => out.push(l), library: () => [], now: () => new Date('2026-12-02T00:00:00Z') });
    expect(code).toBe(0);
    expect(out.join('\n')).toContain('Dated 2026-12-01 (the day the import ran).');
    expect(out.join('\n')).toContain('1 deck would be written');
  });

  it('reads the extension’s own test pages with --show only', () => {
    const f = folders('practice');
    const html = fs.readFileSync(path.resolve(__dirname, '../tools/clipper/test/deck-1.html'), 'utf8');
    const file = f.put('practice/a.json', clipOf(html, 'http://localhost:8000/test/deck-1.html'));
    expect(f.run().out).toContain('Left where it is: a.json: it is from the clipper’s own test pages');
    const shown = f.run(['--show', file]);
    expect(shown.out).toContain('complete list');
    expect(fs.readFileSync(file, 'utf8')).not.toContain('something typed here');
    const event = f.put('practice/b.json', clipOf(fs.readFileSync(path.resolve(__dirname, '../tools/clipper/test/event.html'), 'utf8'), 'http://localhost:8000/test/event.html'));
    expect(f.run(['--show', event]).out).toContain('count 12, share 37.5%, win rate 54.2%');
  });

  it('explains itself and refuses a bad command line', () => {
    const f = folders('usage');
    expect(f.run(['--help']).out).toContain('--watch');
    expect(f.run(['--nope']).code).toBe(2);
    expect(f.run(['--watch', '--dry-run']).code).toBe(2);
    const none = folders('none');
    fs.rmSync(none.from, { recursive: true });
    expect(none.run().out).toContain('does not exist yet');
  });

  it('--watch takes clips in as they arrive, until it is stopped', async () => {
    const f = folders('watch');
    const out: string[] = [];
    let stop = () => {};
    const code = clipsCommand(['--from', f.from, '--store', f.store, '--watch'], { out: (l) => out.push(l), err: (l) => out.push(l), library: () => [], debounceMs: 50, watching: (s) => (stop = s) });
    try {
      expect(code).toBe(0);
      expect(out.join('\n')).toContain('Ctrl+C stops');
      // a watch may need a moment to be in place: the file is written until it is seen
      const clipText = JSON.stringify(clipOf(deckHtml, MELEE_DECK(1)));
      await vi.waitFor(
        () => {
          if (!f.kept().length) f.put('a.json', clipText);
          expect(f.kept()).toHaveLength(1);
        },
        { timeout: 10_000, interval: 300 },
      );
    } finally {
      stop();
    }
  });
});

describe('the store is out of the repository', () => {
  it('data/raw/ is ignored by git', () => {
    expect(fs.readFileSync(path.resolve(__dirname, '../.gitignore'), 'utf8')).toMatch(/^data\/raw\/$/m);
  });
});
