// The Decks page's export for cyberpunk-tcg-sim.online (src/lib/simLink.ts, components/DeckExport.tsx): a deck-builder
// link in the form of the site's own links, read back by the importer's reader, plus the Official text. Nothing here
// requests the site: the recorded links are the `// Source:` lines of the imported decks.
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { CARDS } from '../src/engine/cards';
import { counts, exportOfficial, parseDeck } from '../src/engine/deck';
import type { DeckList } from '../src/engine/types';
import { BUILTIN } from '../src/lib/browserLibrary';
import { cleanText } from '../src/lib/cleanText';
import { buildDeck, decodeDeckBuilder, resolveRef } from '../src/lib/deckImport';
import { simCardRef, simDeckLink, SIM_NAME_MAX } from '../src/lib/simLink';
import { DeckExport } from '../src/ui/components/DeckExport';
import { importGraph, rel, ROOT } from './importGraph';
import { isFirstImport } from './steadyLibrary';

/** Every deck file, the custom, history and archive folders included. */
function deckFiles(dir = path.join(ROOT, 'data/decks')): string[] {
  return fs
    .readdirSync(dir, { withFileTypes: true })
    .flatMap((e) => (e.isDirectory() ? deckFiles(path.join(dir, e.name)) : e.name.endsWith('.txt') ? [path.join(dir, e.name)] : []));
}

const linkOf = (d: Pick<DeckList, 'name' | 'legends' | 'main' | 'sideboard'>): string => {
  const made = simDeckLink(d);
  if (!made.ok) throw new Error(`${d.name}: ${made.why}`);
  return made.link;
};

/** A link read as the importer reads one: the deck, with nothing unmatched and nothing left over. */
function readBack(link: string): DeckList {
  const r = decodeDeckBuilder(new URL(link));
  if (!('deck' in r)) throw new Error(r.why);
  expect(r.deck.notes).toEqual([]);
  const built = buildDeck(r.deck);
  expect(built.unmatched).toEqual([]);
  return built.deck;
}

const tally = (ids: string[]) => Object.fromEntries([...counts(ids)].sort(([a], [b]) => (a < b ? -1 : 1)));

/** A parameter of a link exactly as it is written there. */
const written = (link: string, key: string) => new RegExp(`[?&]${key}=([^&]*)`).exec(link)?.[1];

const some = BUILTIN[0]!.deck;

describe('the link reads back as the deck', () => {
  it('every deck file, the retired lists included: the same Legends in order, main deck and sideboard', () => {
    const decks = [...BUILTIN.map((d) => ({ at: d.file, deck: d.deck })), ...deckFiles().map((f) => ({ at: rel(f), deck: parseDeck(fs.readFileSync(f, 'utf8'), path.basename(f, '.txt')).deck }))];
    expect(BUILTIN.length).toBeGreaterThan(60);
    expect(decks.length).toBeGreaterThan(BUILTIN.length * 2);
    let withSideboard = 0;
    for (const { at, deck } of decks) {
      const link = linkOf(deck);
      const back = readBack(link);
      expect(back.legends, at).toEqual(deck.legends);
      expect(tally(back.main), at).toEqual(tally(deck.main));
      expect(tally(back.sideboard), at).toEqual(tally(deck.sideboard));
      // a deck without a sideboard carries no sideboard at all, as in the recorded links
      expect(link.includes('&sideboard='), at).toBe(deck.sideboard.length > 0);
      expect(written(link, 'deck')!.split(',').slice(0, 3), at).toEqual(deck.legends.map((id) => `${simCardRef(id)}:1`));
      if (deck.sideboard.length) withSideboard++;
    }
    expect(withSideboard).toBeGreaterThan(0);
  });
});

describe('against the links the site wrote', () => {
  // the links read on 2026-11-16, as the site wrote them that day; a list the weekly job adds later keeps its link as it is, in
  // whatever form (its cards were read from it when it was found), so it is not held to them here
  const recorded = BUILTIN.filter((d) => isFirstImport(d) && d.prov.source?.startsWith('https://cyberpunk-tcg-sim.online/deck-builder/?deck='));

  it('every imported deck: the same card counts, each card written the same way', () => {
    expect(recorded).toHaveLength(18);
    for (const d of recorded) {
      const source = d.prov.source!;
      const link = linkOf(d.deck);
      for (const key of ['deck', 'sideboard']) {
        const list = (l: string) => (written(l, key) ?? '').split(',').filter(Boolean);
        const [ours, theirs] = [list(link), list(source)];
        expect([...ours].sort(), `${d.file} ${key}`).toEqual([...theirs].sort());
        // the first three are the Legends
        if (key === 'deck') expect(ours.slice(0, 3).sort(), d.file).toEqual(theirs.slice(0, 3).sort());
        for (const part of theirs) {
          const ref = part.slice(0, part.lastIndexOf(':'));
          const res = resolveRef({ ref, by: 'id' });
          expect(res.ok && simCardRef(res.card.id), `${d.file} ${ref}`).toBe(ref);
        }
      }
    }
  });

  it('a recorded link’s own deck, name included, gives that link character for character', () => {
    for (const d of recorded) {
      const r = decodeDeckBuilder(new URL(d.prov.source!));
      expect(linkOf({ ...buildDeck((r as { deck: Parameters<typeof buildDeck>[0] }).deck).deck, name: new URL(d.prov.source!).searchParams.get('name')! }), d.file).toBe(d.prov.source);
    }
  });
});

describe('cards', () => {
  it('every card has its own reference, and the reader gives that card back', () => {
    expect(new Set(CARDS.map((c) => simCardRef(c.id))).size).toBe(CARDS.length);
    for (const c of CARDS) {
      const ref = simCardRef(c.id);
      expect(ref).toMatch(/^cb-[a-z0-9-]+$/);
      const res = resolveRef({ ref, by: 'id' });
      expect(res.ok && res.card.id, ref).toBe(c.id);
    }
  });

  it('a card is written by its id, not by the card database’s accented one', () => {
    const reyes = CARDS.find((c) => c.name === 'Muamar Reyes')!;
    expect(simCardRef(reyes.id)).toBe('cb-muamar-reyes-el-capitan');
    expect(reyes.eid).not.toBe(simCardRef(reyes.id));
  });
});

describe('names', () => {
  const nameIn = (name: string) => new URL(linkOf({ ...some, name })).searchParams.get('name');

  it('come back exactly, whatever they hold', () => {
    for (const name of ['A + B & C', '100% #1?', "Mama's \"best\" <deck>", 'deck=cb-x:1&sideboard=y', 'a=b;c,d:e/f\\g', 'Judy Álvarez – Ünï', '♡ 🤖 日本語', '%41%zz', 'RRG (1st)!*~'])
      expect(nameIn(name), name).toBe(name);
    // and through the importer's reader
    expect(readBack(linkOf({ ...some, name: "Jackie's 50% & more + #1" })).name).toBe("Jackie's 50% & more + #1");
  });

  it('the rest of the link is untouched by the name', () => {
    const at = (name: string) => linkOf({ ...some, name }).split('&name=')[0];
    expect(at('x&deck=cb-a:1#frag')).toBe(at('plain'));
    expect(linkOf({ ...some, name: "Mama's (best)" })).toMatch(/&type=cyberpunk&name=Mama%27s%20\(best\)$/);
  });

  it('are cleaned, cut and left out when empty', () => {
    expect(nameIn('  two\nlines\tand​  spaces ')).toBe('two lines and spaces');
    expect(nameIn('n'.repeat(200))).toBe('n'.repeat(SIM_NAME_MAX));
    // never cut inside a character, and no space left at the cut
    expect(nameIn('🤖'.repeat(100))).toBe('🤖'.repeat(SIM_NAME_MAX));
    expect(nameIn(`${'n'.repeat(SIM_NAME_MAX - 1)} tail`)).toBe('n'.repeat(SIM_NAME_MAX - 1));
    // half of a character pair cannot be encoded: it is dropped, never thrown on
    expect(nameIn('bad \ud83d name \udd16')).toBe('bad name');
    for (const empty of ['', '   ', '\n', '\ud83d']) expect(linkOf({ ...some, name: empty })).toMatch(/&type=cyberpunk$/);
    for (const d of BUILTIN) expect(nameIn(d.deck.name), d.file).toBe(cleanText(d.deck.name, SIM_NAME_MAX).trim());
  });
});

describe('decks that get no link, and why', () => {
  const why = (d: Partial<DeckList>) => {
    const r = simDeckLink({ ...some, ...d });
    return r.ok ? r.link : r.why;
  };

  it('not three different Legends, an empty main deck, or an unknown card', () => {
    const [a, b, c] = some.legends as [string, string, string];
    const fourth = CARDS.find((x) => x.type === 'Legend' && !some.legends.includes(x.id))!.id;
    for (const legends of [[], [a], [a, b], [a, b, c, fourth], [a, b, b]]) expect(why({ legends })).toBe('No link: the deck needs exactly three different Legends.');
    expect(why({ main: [] })).toBe('No link: the main deck is empty.');
    expect(why({ main: [...some.main, 'no_such_card'] })).toBe('No link: “no_such_card” is not a card this trainer knows.');
    expect(why({ sideboard: ['constructor'] })).toBe('No link: “constructor” is not a card this trainer knows.');
    expect(why({ legends: [a, b, '__proto__'] })).toMatch(/^No link: “__proto__”/);
  });
});

describe('the Export panel', () => {
  const decode = (s: string) => s.replace(/&quot;/g, '"').replace(/&#x27;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');

  it('offers the two texts and the sim’s link, no JSON', () => {
    const html = renderToStaticMarkup(<DeckExport deck={some} />);
    expect([...html.matchAll(/<option value="(\w+)"/g)].map((m) => m[1])).toEqual(['official', 'choom', 'sim']);
    expect(html).not.toMatch(/json/i);
    // no link until that option is picked
    expect(html).not.toContain('deck-builder/?');
    expect(html).toContain('>Copy</button>');
  });

  it('the sim option: the link to copy and to open, and the Official text below it', () => {
    const html = renderToStaticMarkup(<DeckExport deck={some} initialFormat="sim" />);
    const link = linkOf(some);
    const a = html.match(/<a [^>]*>Open in the sim<\/a>/)![0];
    expect(decode(a.match(/href="([^"]*)"/)![1]!)).toBe(link);
    expect(a).toContain('target="_blank"');
    expect(a).toContain('rel="noopener noreferrer"');
    expect(html).not.toMatch(/<(img|iframe|script|link|form)\b/);
    expect(decode(html.match(/<pre class="export-link">([^<]*)<\/pre>/)![1]!)).toBe(link);
    expect(decode(html)).toContain(exportOfficial(some));
    for (const label of ['Copy link', 'Copy text', 'Download']) expect(html).toContain(`>${label}</button>`);
    expect(html.indexOf('Copy link')).toBeLessThan(html.indexOf('Copy text'));
  });

  it('says why when there is no link, and still shows the text', () => {
    const deck = { ...some, legends: some.legends.slice(0, 2) };
    const html = renderToStaticMarkup(<DeckExport deck={deck} initialFormat="sim" />);
    expect(html).toContain('No link: the deck needs exactly three different Legends.');
    expect(html).not.toContain('<a ');
    expect(html).not.toContain('Copy link');
    expect(decode(html)).toContain(exportOfficial(deck));
    expect(html).toContain('>Copy text</button>');
  });

  it('a long link wraps anywhere, so it cannot widen the page', () => {
    expect(fs.readFileSync(path.join(ROOT, 'src/ui/deckprofile.css'), 'utf8')).toMatch(/\.export-link \{[^}]*white-space: pre-wrap;[^}]*overflow-wrap: anywhere;/);
  });

  it('brings no import code with it, and nothing here asks another site for anything', () => {
    const files = ['src/lib/simLink.ts', 'src/ui/components/DeckExport.tsx'];
    const graph = [...importGraph(files.map((f) => path.join(ROOT, f)))].map(rel);
    expect(graph).toContain('src/lib/cleanText.ts');
    expect(graph).not.toContain('src/lib/deckImport.ts');
    for (const f of files) expect(fs.readFileSync(path.join(ROOT, f), 'utf8')).not.toMatch(/\bfetch\(|XMLHttpRequest|sendBeacon|window\.open/);
  });
});
