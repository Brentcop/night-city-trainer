// Community decks exported from cyberpunktcg.com as text lists (src/lib/textExport.ts, scripts/import-text-lists.ts):
// the reader on made-up exports written in the site's text format from this library's own lists (never a real deck
// page's text), and the command on a temporary folder: the dry run, --write (the header, the name, the kind, the
// placeholder note), a list the library has, refusals. Never writes into the repository.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { importTextListsCommand, uniqueNames } from '../scripts/import-text-lists-run';
import { CARD_BY_ID } from '../src/engine/cards';
import { listFingerprint } from '../src/engine/deck';
import type { DeckList } from '../src/engine/types';
import { buildDeck, deckFileName, NOTE_MARKER } from '../src/lib/deckImport';
import { isTournamentBuild } from '../src/lib/listTwin';
import { EXPORT_NO_AUTHOR, libraryDeck, shortCredit } from '../src/lib/library';
import { communityLink, COMMUNITY_PAGE, readTextExport } from '../src/lib/textExport';

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'nct-text-lists-'));
afterAll(() => fs.rmSync(tmp, { recursive: true, force: true }));

const lib = (file: string) => libraryDeck(file, fs.readFileSync(path.join('data/decks', file), 'utf8'))!;
const A = lib('meta-bbg-cunningham-econ.txt');
const B = lib('meta-gry-trauma-team.txt');
const LINK = 'https://cyberpunktcg.com/decks/0a1b2c3d-0000-4000-8000-123456789abc';

/** A deck in the site's Text List format, as its Export dialog writes one. */
function siteText(d: DeckList, name: string, extra: string[] = []): string {
  const label = (id: string) => {
    const c = CARD_BY_ID[id]!;
    return c.subname ? `${c.name}: ${c.subname}` : c.name;
  };
  const block = (title: string, ids: readonly string[]) => {
    const n = new Map<string, number>();
    for (const id of ids) n.set(id, (n.get(id) ?? 0) + 1);
    return ids.length ? ['', `// ${title} (${ids.length})`, ...[...n].map(([id, k]) => `${k} ${label(id)}`)] : [];
  };
  const of = (type: string) => d.main.filter((id) => CARD_BY_ID[id]!.type === type);
  return [`# ${name}`, ...extra, ...block('Legends', d.legends), ...block('Units', of('Unit')), ...block('Gears', of('Gear')), ...block('Programs', of('Program')), ...block('Sideboard', d.sideboard)].join('\n') + '\n';
}

/** A's list one card different, so the library does not have it. */
function edited(d: DeckList): DeckList {
  const main = [...d.main];
  const out = main.findIndex((id) => main.filter((x) => x === id).length === 3);
  const spare = Object.values(CARD_BY_ID).find((c) => c.type === 'Unit' && c.color === CARD_BY_ID[main[out]!]!.color && !main.includes(c.id))!;
  main[out] = spare.id;
  return { ...d, main };
}

describe('readTextExport', () => {
  it('reads a deck as the site writes it, card for card', () => {
    const [d] = readTextExport(siteText(A.deck, 'Made Up Econ'), 'made-up.txt');
    expect(d!.ok).toBe(true);
    if (!d!.ok) return;
    expect(d.deck.name).toBe('Community: Made Up Econ');
    expect(d.deck.source).toMatchObject({ site: 'cyberpunktcg.com', link: '', pageLink: COMMUNITY_PAGE });
    const b = buildDeck(d.deck);
    expect(b.unmatched).toEqual([]);
    expect(b.ready).toBe(true);
    expect(b.listId).toBe(listFingerprint(A.deck));
    expect(b.deck.sideboard.length).toBe(A.deck.sideboard.length);
  });

  it('reads several decks of one file, and the owner’s Author and Source lines', () => {
    const text = siteText(A.deck, 'First', ['// Author: Made Up Player', `// Source: ${LINK}/`]) + '\n' + siteText(B.deck, 'Second', [LINK.replace('https://', 'https://www.')]);
    const ds = readTextExport(text, 'two.txt');
    expect(ds.map((d) => d.ok && d.deck.name)).toEqual(['Community: First', 'Community: Second']);
    expect(ds[0]!.ok && ds[0]!.deck.author).toBe('Made Up Player');
    expect(ds[0]!.ok && ds[0]!.deck.source.link).toBe(LINK);
    expect(ds[1]!.ok && ds[1]!.deck.source.link).toBe(LINK);
  });

  it('names a deck without a "# Name" line from its file', () => {
    const body = siteText(A.deck, 'x').split('\n').slice(1).join('\n');
    const [d] = readTextExport(body, 'cunning-econ_v2.txt');
    expect(d!.ok && d!.deck.name).toBe('Community: Cunning Econ V2');
  });

  it('refuses a deck with a line it does not understand, never reading a list short', () => {
    const good = siteText(A.deck, 'Bad');
    for (const [text, why] of [
      [good.replace('// Units', 'Some words a player wrote\n// Units'), /a line that is not a card/],
      [good.replace('// Units', '// Maybeboard (2)\n// Units'), /a heading it does not know/],
      [good.replace('// Legends', '// Format: Limited\n// Legends'), /only constructed decks/],
      [good.replace('// Legends', '// Source: https://example.com/decks/1\n// Legends'), /not a deck page on cyberpunktcg\.com/],
      [good.replace(/^\/\/ Legends \(3\)\n/m, ''), /a card before any section heading/],
      [good.replace(/\n1 /, '\n99 '), /a count of 99/],
      ['# Empty\n', /no cards/],
    ] as const) {
      const [d] = readTextExport(text, 'bad.txt');
      expect(d!.ok, String(why)).toBe(false);
      if (!d!.ok) expect(d!.why).toMatch(why);
    }
  });

  it('keeps only a deck page on the site as the link', () => {
    expect(communityLink(LINK)).toBe(LINK);
    expect(communityLink(`${LINK}/`)).toBe(LINK);
    for (const no of ['http://cyberpunktcg.com/decks/0a1b2c3d-0000-4000-8000-123456789abc', 'https://cyberpunktcg.com/decks?tab=community', 'https://evil.example/cyberpunktcg.com/decks/0a1b2c3d-0000-4000-8000-123456789abc', 'javascript:alert(1)'])
      expect(communityLink(no), no).toBe('');
  });
});

describe('deckFileName', () => {
  it('never names an imported deck like a tournament build (<deck>-eor.txt)', () => {
    expect(deckFileName('Community: YYR - EOR', 'import-')).toBe('import-community-yyr-eor-list.txt');
    expect(deckFileName('EOR', 'import-')).toBe('import-eor-list.txt');
    expect(isTournamentBuild(deckFileName('Community: YYR - EOR', 'import-'))).toBe(false);
    expect(deckFileName('Community: EOR Johnny', 'import-')).toBe('import-community-eor-johnny.txt');
  });
});

describe('uniqueNames', () => {
  it('gives a repeated name its Legends and colours, then a number, and leaves a unique name alone', () => {
    const raw = (text: string) => {
      const [d] = readTextExport(text, 'x.txt');
      if (!d!.ok) throw new Error(d!.why);
      return d!.deck;
    };
    const decks = [raw(siteText(A.deck, 'New Deck')), raw(siteText(edited(A.deck), 'New Deck')), raw(siteText(B.deck, 'Only One')), raw(siteText(B.deck, 'Taken'))];
    expect(uniqueNames(decks, [{ deck: { name: 'community: taken' } }])).toBe(3);
    const names = decks.map((d) => d.name);
    expect(names[0]).toMatch(/^Community: New Deck: .+ \/ .+ \/ .+ \([RBGY]{3}\)$/);
    expect(names[1]).toBe(`${names[0]} #2`);
    expect(names[2]).toBe('Community: Only One');
    expect(names[3]).toMatch(/^Community: Taken: .+\)$/);
  });
});

describe('scripts/import-text-lists.ts', () => {
  function setup(name: string, files: Record<string, string>) {
    const dir = path.join(tmp, name);
    fs.mkdirSync(path.join(dir, 'in'), { recursive: true });
    fs.mkdirSync(path.join(dir, 'decks'));
    for (const [f, t] of Object.entries(files)) fs.writeFileSync(path.join(dir, 'in', f), t);
    const notes = path.join(dir, 'imported.ts');
    fs.writeFileSync(notes, fs.readFileSync('src/content/deckObjectives/imported.ts', 'utf8'));
    return { input: path.join(dir, 'in'), decks: path.join(dir, 'decks'), notes };
  }
  const cmd = (argv: string[]) => {
    const out: string[] = [];
    const err: string[] = [];
    const code = importTextListsCommand(argv, { out: (l) => out.push(l), err: (l) => err.push(l), library: () => [A, B], now: () => new Date(2026, 11, 8, 21, 30) });
    return { code, out: out.join('\n'), err: err.join('\n') };
  };

  it('prints its usage and refuses a bad command line with exit 2', () => {
    expect(cmd(['--help']).out).toMatch(/^Write library deck files from community decks/);
    const { input } = setup('usage', { 'a.txt': siteText(A.deck, 'A') });
    for (const [argv, why] of [
      [[], /expected at least 1 argument/],
      [[input, '--nope'], /unknown option --nope/],
      [[path.join(tmp, 'missing')], /cannot read/],
      [[input, '--date', '8/12/2026'], /must be a date/],
    ] as const) {
      const r = cmd([...argv]);
      expect(r.code).toBe(2);
      expect(r.err).toMatch(why);
    }
  });

  it('only prints without --write, and leaves out a list the library has', () => {
    const s = setup('dry', { 'a.txt': siteText(A.deck, 'Same As A'), 'b.txt': siteText(edited(A.deck), 'New One'), 'notes.md': 'not read' });
    const r = cmd([s.input, '--dir', s.decks, '--notes', s.notes]);
    expect(r.code).toBe(0);
    expect(r.out).toMatch(/^Read 2 files: 2 decks\./);
    expect(r.out).toMatch(/BBG: 2 \(library 1\)/);
    expect(r.out).toMatch(/skipped: The library already has this list/);
    expect(r.out).toMatch(/would write .*import-community-new-one\.txt/);
    expect(fs.readdirSync(s.decks)).toEqual([]);
  });

  it('writes a deck file with its credit, and its placeholder note, with --write', () => {
    const s = setup('write', { 'export.txt': siteText(edited(A.deck), 'New One', ['// Author: Made Up Player', `// Source: ${LINK}`]) + siteText(B.deck, 'Same As B') + '# Broken\n// Legends (3)\nnot a card\n' });
    const r = cmd([s.input, '--dir', s.decks, '--notes', s.notes, '--write']);
    expect(r.code).toBe(0);
    expect(r.out).toMatch(/refused: export\.txt: Broken: a line that is not a card/);
    const files = fs.readdirSync(s.decks);
    expect(files).toEqual(['import-community-new-one.txt']);
    const text = fs.readFileSync(path.join(s.decks, files[0]!), 'utf8');
    expect(text).toMatch(/^\/\/ Community: New One\n\/\/ Origin: Imported from cyberpunktcg\.com\n\/\/ Author: Made Up Player\n/);
    expect(text).toContain(`// Source: ${LINK}\n`);
    expect(text).toContain(`// Via: cyberpunktcg.com Community Decks ${COMMUNITY_PAGE} (collected 2026-12-08)\n`);
    expect(text).toContain('// Added: 2026-12-08\n');
    const back = libraryDeck(files[0]!, text)!;
    expect(back.kind).toBe('shared');
    expect(listFingerprint(back.deck)).toBe(listFingerprint(edited(A.deck)));
    const notes = fs.readFileSync(s.notes, 'utf8');
    expect(notes).toContain(`'import-community-new-one.txt': importedPlaceholder('${listFingerprint(back.deck)}'`);
    expect(notes.indexOf('import-community-new-one.txt')).toBeLessThan(notes.indexOf(NOTE_MARKER));
    // a deck with no Author line says the export named none, and the gallery's credit is the site alone
    const plain = setup('plain', { 'p.txt': siteText(edited(A.deck), 'Plain') });
    expect(cmd([plain.input, '--dir', plain.decks, '--notes', plain.notes, '--write']).code).toBe(0);
    const p = libraryDeck('import-community-plain.txt', fs.readFileSync(path.join(plain.decks, 'import-community-plain.txt'), 'utf8'))!;
    expect(p.prov.author).toBe(EXPORT_NO_AUTHOR);
    expect(shortCredit(p)).toBe('cyberpunktcg.com');
    // never over the file without --force
    const again = cmd([s.input, '--dir', s.decks, '--notes', s.notes, '--write']);
    expect(again.code).toBe(1);
    expect(again.out).toMatch(/exists already/);
  });
});
