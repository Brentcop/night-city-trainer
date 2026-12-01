// The deck editor's "Import a deck list" box (src/lib/pasteDeck.ts): a cyberpunk-tcg-sim.online deck-builder link is read
// from its own text (every recorded Source link gives its deck back), any other link is refused with the reason, and a
// deck list or sim JSON goes to parseDeck as before. Nothing is requested.
import fs from 'node:fs';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CARDS } from '../src/engine/cards';
import { counts, exportChoom, exportOfficial, exportSimJson, parseDeck } from '../src/engine/deck';
import { BUILTIN } from '../src/lib/browserLibrary';
import { IMPORT_LIMITS } from '../src/lib/deckImport';
import { pastedLinks, readPaste } from '../src/lib/pasteDeck';
import { simDeckLink } from '../src/lib/simLink';
import { byIdLink, OWNER_COMPACT } from './deckImportFixtures';
import { importGraph, rel, ROOT } from './importGraph';
import { isFirstImport } from './steadyLibrary';

const fetched = vi.fn();
beforeEach(() => {
  vi.stubGlobal('fetch', fetched);
});
afterEach(() => {
  expect(fetched).not.toHaveBeenCalled();
  vi.unstubAllGlobals();
});

const deckOf = async (text: string) => {
  const r = await readPaste(text);
  if (!r.ok) throw new Error(r.why);
  return r;
};
const why = async (text: string) => {
  const r = await readPaste(text);
  return r.ok ? `imported ${r.deck.name}` : r.why;
};
const tally = (ids: string[]) => Object.fromEntries([...counts(ids)].sort(([a], [b]) => (a < b ? -1 : 1)));
// the links read on 2026-11-16, as the site wrote them that day; a list the weekly job adds later keeps its link as it is, in
// whatever form (its cards were read from it when it was found), so it is not held to them here
const recorded = BUILTIN.filter((d) => isFirstImport(d) && d.prov.source?.startsWith('https://cyberpunk-tcg-sim.online/deck-builder/?'));

describe('a deck-builder link', () => {
  it('every recorded Source link gives its deck back, with the link and a credit line to save with it', async () => {
    expect(recorded).toHaveLength(18);
    for (const d of recorded) {
      const { deck, said } = await deckOf(d.prov.source!);
      expect(deck.legends, d.file).toEqual(d.deck.legends);
      expect(tally(deck.main), d.file).toEqual(tally(d.deck.main));
      expect(tally(deck.sideboard), d.file).toEqual(tally(d.deck.sideboard));
      expect(deck.name, d.file).toBe(new URL(d.prov.source!).searchParams.get('name'));
      expect(deck.source, d.file).toBe(d.prov.source);
      expect(deck.notes, d.file).toMatch(/^Imported from cyberpunk-tcg-sim\.online.*\.$/);
      expect(said).toBe(`Imported "${deck.name}" from the link.`);
    }
  });

  it('a link this trainer made, and the compact form (named after its Legends)', async () => {
    const d = BUILTIN[0]!.deck;
    const made = simDeckLink(d);
    expect(made.ok).toBe(true);
    const back = (await deckOf(made.ok ? made.link : '')).deck;
    expect([back.legends, tally(back.main), tally(back.sideboard)]).toEqual([d.legends, tally(d.main), tally(d.sideboard)]);

    const compact = (await deckOf(OWNER_COMPACT)).deck;
    expect(compact.name).toBe('Adam Smasher / Padre / V: Streetkid');
    expect([compact.legends.length, compact.main.length, compact.sideboard.length]).toEqual([3, 40, 7]);
    const { deck } = await deckOf(byIdLink('Player One - Made Up Cup (1st)'));
    expect(deck.notes).toBe('Imported from cyberpunk-tcg-sim.online, by Player One, placed 1st.');
    expect([deck.legends, tally(deck.main), tally(deck.sideboard)]).toEqual([compact.legends, tally(compact.main), tally(compact.sideboard)]);
  });

  it('with space or a line break around it, without a scheme, with www., or with words on its line', async () => {
    const link = byIdLink('Made Up');
    for (const text of [`\n  ${link}  \r\n`, link.replace('https://', ''), link.replace('https://', 'www.'), link.replace('https://', 'HTTPS://www.'), `My deck: ${link}`, `​${link}​`])
      expect(await why(text), text.slice(0, 50)).toBe('imported Made Up');
  });

  it('an illegal or partly unknown list still loads, with what was not recognised', async () => {
    const link = byIdLink('Odd').replace('&sideboard=', ',cb-not-a-card:2,cb-detonate:99&sideboard=');
    const { deck, said } = await deckOf(link);
    expect(deck.main.length).toBe(40);
    expect(said).toBe('Imported "Odd" from the link. Not recognised (2): cb-not-a-card is not a card this trainer knows. | part not understood: cb-detonate:99');
    const short = await deckOf(`https://cyberpunk-tcg-sim.online/deck-builder/?deck=cb-${CARDS[0]!.id.replace(/_/g, '-')}:1&name=Short`);
    expect(short.deck.legends.length + short.deck.main.length).toBe(1);
  });

  it('a link’s text is other people’s: cleaned and capped wherever it is shown', async () => {
    const name = `A‮B\n<b>${'x'.repeat(200)}</b>`;
    const { deck, said } = await deckOf(byIdLink(name).replace('&sideboard=', ',cb-%E2%80%AEbad%0Aname:1&sideboard='));
    expect(deck.name.startsWith('A B <b>xxx')).toBe(true);
    expect(deck.name.length).toBe(IMPORT_LIMITS.name);
    expect(said).toContain('cb- bad name is not a card');
    expect(`${said}${deck.name}${deck.notes}`).not.toMatch(/[\u0000-\u001f‮]/);
  });
});

describe('a link this box cannot read is refused with the reason', () => {
  it('without a list, with no known card, or malformed', async () => {
    for (const q of ['?deck=saved-00000000-0000-4000-8000-000000000000', '?name=x', ''])
      expect(await why(`https://cyberpunk-tcg-sim.online/deck-builder/${q}`), q).toMatch(/^This deck-builder link carries no list .*Ask for a link with the list in it\.$/);
    expect(await why('https://cyberpunk-tcg-sim.online/deck-builder/?deck=cb-:')).toBe('This deck-builder link has no cards in it.');
    expect(await why('https://cyberpunk-tcg-sim.online/deck-builder/?deck=cb-nope:3,cb-constructor:1')).toBe(
      'No card in this link was recognised. Not recognised (2): cb-nope is not a card this trainer knows. | cb-constructor is not a card this trainer knows.',
    );
    expect(await why('http://[bad')).toBe('This is not a link.');
    expect(await why('ftp://choom.gg/decks')).toMatch(/not a web link/);
  });

  it('another site, or a page of the two sites, which needs the admin page', async () => {
    for (const link of ['https://example.com/decks/1', 'example.com/decks/1', 'https://cyberpunk-tcg-sim.online.example.com/deck-builder/?deck=cb-x:1'])
      expect(await why(link), link).toMatch(/^This box reads a pasted deck list, or one cyberpunk-tcg-sim\.online deck-builder link that has the list in it\. It opens no pages\. This link is on [a-z.-]*example\.com\.$/);
    for (const link of ['https://choom.gg/decks/d9688e23-eb69-4bc0-b52e-bc9e728d9d15', 'choom.gg/events/tournaments/made-up-cup/decklists/d9688e23-eb69-4bc0-b52e-bc9e728d9d15', 'https://cyberpunk-tcg-sim.online/meta/season-1'])
      expect(await why(link), link).toMatch(/^This box reads .*“Import decks” on the admin page \(#\/admin\); or copy the list/);
    expect(await why('choom.gg/decks')).toBe('choom.gg builds this page in the browser from its private data, so no list is on the page. Open the deck there, copy its list and paste that here.');
    expect(await why('https://choom.gg/api/decks')).toMatch(/stay out of/);
    // the section has that name there
    expect(fs.readFileSync(path.join(ROOT, 'src/ui/pages/Admin.tsx'), 'utf8')).toContain('<legend>Import decks</legend>');
  });

  it('several links, or one so long that the reader would cut it', async () => {
    expect(await why(`${byIdLink('A')}\n${byIdLink('B')}`)).toBe('Paste one link at a time.');
    expect(await why(`${byIdLink('A')} and ${byIdLink('B')}`)).toBe('Paste one link at a time.');
    expect(await why(`${byIdLink('A')}${'x'.repeat(20_000)}`)).toMatch(/too long to be read \(over 2,000 characters\)/);
    expect(await why(`https://${'a.'.repeat(10_000)}`)).toMatch(/too long/);
  });
});

describe('anything else goes to parseDeck as before', () => {
  it('a deck list in each format, sim JSON, and junk', async () => {
    const d = BUILTIN.find((x) => x.deck.sideboard.length)!.deck;
    const texts = [
      exportOfficial(d),
      exportChoom(d),
      JSON.stringify(exportSimJson(d)),
      JSON.stringify({ ...exportSimJson(d), name: `From ${OWNER_COMPACT}` }), // JSON, whatever it holds
      `// My deck\n// Source: ${OWNER_COMPACT}\n3 Psycho Squad`, // a list that quotes a link is a list
      `${OWNER_COMPACT}\n3 Psycho Squad`,
      '3 Psycho Squad',
      'javascript:alert(1)',
      'z'.repeat(20_000),
      'a.'.repeat(10_000),
      'junk line\n'.repeat(2_000),
    ];
    for (const text of texts) {
      expect(pastedLinks(text), text.slice(0, 40)).toEqual([]);
      const { deck, errors } = parseDeck(text, 'Imported deck');
      const r = await deckOf(text);
      expect(r.deck, text.slice(0, 40)).toEqual(deck);
      expect(r.said).toBe(errors.length ? `Imported with ${errors.length} unrecognized line(s): ${errors.slice(0, 5).join(' | ')}` : `Imported "${deck.name}".`);
    }
  });

  it('no card name or id is taken for a link', () => {
    for (const c of CARDS) for (const n of [c.name, c.displayName, c.id, `3 ${c.displayName}`]) expect(pastedLinks(n), n).toEqual([]);
  });
});

describe('the bundle', () => {
  it('the Decks page loads the import code only when a link is pasted', () => {
    const page = [...importGraph([path.join(ROOT, 'src/ui/pages/Decks.tsx')])].map(rel);
    expect(page).toContain('src/lib/pasteDeck.ts');
    expect(page).not.toContain('src/lib/deckImport.ts');
    const pasteFile = path.join(ROOT, 'src/lib/pasteDeck.ts');
    expect([...importGraph([pasteFile], { dynamic: true })].map(rel)).toContain('src/lib/deckImport.ts');
    expect([...importGraph([path.join(ROOT, 'src/main.tsx')])].map(rel)).not.toContain('src/lib/pasteDeck.ts');
    expect(fs.readFileSync(pasteFile, 'utf8')).not.toMatch(/\bfetch\(|XMLHttpRequest|sendBeacon|window\.open/);
  });
});
