// botcheck's deck sets and pairings (scripts/lib-node.ts deckSet / deckPairs): --decks as before (meta, all, a file-name
// prefix), a comma-separated list of those (their union), and --vs (since 2026-12-13): the --decks lists against another
// set, each in both seats, every ordered pair once. Without --vs the deals are exactly botcheck's old round robin.
import { describe, expect, it } from 'vitest';
import { deckPairs, deckSet } from '../scripts/lib-node';
import type { LibraryDeck } from '../src/lib/library';

const deck = (file: string, kind: LibraryDeck['kind']) => ({ file, kind }) as LibraryDeck;
const LIB = [deck('ladder-a.txt', 'ladder'), deck('meta-x.txt', 'meta'), deck('meta-y.txt', 'meta'), deck('s2-01-b.txt', 'original'), deck('custom/c.txt', 'custom')];
const files = (ds: LibraryDeck[]) => ds.map((d) => d.file);

describe('deckSet', () => {
  it('reads meta, all and a file-name prefix as before', () => {
    expect(files(deckSet(LIB, 'meta'))).toEqual(['meta-x.txt', 'meta-y.txt']);
    expect(deckSet(LIB, 'all')).toEqual(LIB);
    expect(files(deckSet(LIB, 's2-'))).toEqual(['s2-01-b.txt']);
    expect(files(deckSet(LIB, 'c.txt'))).toEqual(['custom/c.txt']); // the base name, also in custom/
    expect(deckSet(LIB, 'zzz')).toEqual([]);
  });
  it('a comma-separated list is the union, in library order, each deck once', () => {
    expect(files(deckSet(LIB, 's2-01-b.txt,ladder-a.txt'))).toEqual(['ladder-a.txt', 's2-01-b.txt']);
    expect(files(deckSet(LIB, 'meta,meta-x.txt,c.txt'))).toEqual(['meta-x.txt', 'meta-y.txt', 'custom/c.txt']);
  });
});

describe('deckPairs', () => {
  it("without vs: botcheck's round robin, in its old order", () => {
    const field = ['a', 'b', 'c'];
    const old: [string, string][] = [];
    for (const x of field) for (const y of field) if (x !== y) old.push([x, y]);
    expect(deckPairs(field)).toEqual(old);
  });
  it('with vs: each deck against each opponent in both seats, never itself, every ordered pair once', () => {
    expect(deckPairs(['a', 'm'], ['m', 'n'])).toEqual([
      ['a', 'm'],
      ['m', 'a'],
      ['a', 'n'],
      ['n', 'a'],
      ['m', 'n'],
      ['n', 'm'],
    ]);
    // the same set on both sides is the round robin, in another order
    expect(new Set(deckPairs(['m', 'n'], ['m', 'n']).map((p) => p.join()))).toEqual(new Set(['m,n', 'n,m']));
    expect(deckPairs(['m'], ['m'])).toEqual([]);
  });
  it('the counts of the modeFix runs: 35 lists (one of them a meta list) against the 7 meta lists', () => {
    const lists = [...Array.from({ length: 34 }, (_, i) => `l${i}`), 'm0'];
    const meta = Array.from({ length: 7 }, (_, i) => `m${i}`);
    expect(deckPairs(lists, meta)).toHaveLength(2 * (35 * 7 - 1));
  });
});
