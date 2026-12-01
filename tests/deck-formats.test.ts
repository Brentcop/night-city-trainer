// MOD-2 (docs/ROADMAP3.md wave 5): validateDeck(deck, format, pool) for constructed, each sealed variant and Chooms
// (tournament rules D.1 and D.2.1 to D.2.4). Constructed is what it always was, whatever the messages' order.
import { describe, expect, it } from 'vitest';
import { CARDS } from '../src/engine/cards';
import { cardLabel } from '../src/engine/cards';
import { validateDeck } from '../src/engine/deck';
import { PLAY_FORMATS, type PlayFormat } from '../src/lib/playFormat';
import { loadLibrary } from '../scripts/lib-node';
import type { Color, DeckList } from '../src/engine/types';

const main = (color: Color) => CARDS.filter((c) => c.type !== 'Legend' && c.color === color).map((c) => c.id);
const COLORS: Color[] = ['Red', 'Blue', 'Green', 'Yellow'];
const LEGENDS = CARDS.filter((c) => c.type === 'Legend');
/** Legends with different names. */
const three = [...new Map(LEGENDS.map((c) => [c.name, c.id])).values()].slice(0, 3);
const twins = LEGENDS.filter((c) => c.name === 'V').slice(0, 2);
/** A 30-card deck: ten copies of one card in each of three colours, the dearest RAM of each. */
const heavy = (color: Color) => CARDS.filter((c) => c.type !== 'Legend' && c.color === color).sort((a, b) => b.ram - a.ram)[0]!.id;
const copies = (id: string, n: number) => Array<string>(n).fill(id);
const sealed = (over: Partial<DeckList> = {}): DeckList => ({ name: 'Sealed', legends: three, main: [...copies(heavy('Red'), 10), ...copies(heavy('Blue'), 10), ...copies(heavy('Green'), 10)], sideboard: [], ...over });
const SEALED: Exclude<PlayFormat, 'chooms'>[] = ['prerelease', 'six-pack', 'chroming-up', 'chooms-sealed'];
const label = (id: string) => cardLabel(CARDS.find((c) => c.id === id)!);

describe('constructed', () => {
  const library = loadLibrary('data/decks').map((d) => d.deck);
  const broken: DeckList[] = [
    sealed(),
    sealed({ legends: [] }),
    { name: 'x', legends: [...twins.map((c) => c.id), 'nobody', main('Red')[0]!], main: [...copies(main('Red')[0]!, 5), three[0]!, 'nothing'], sideboard: [main('Blue')[0]!, three[1]!] },
  ];
  it('is the default, the explicit format and Chooms alike, and a pool changes nothing', () => {
    for (const d of [...library, ...broken]) {
      const want = validateDeck(d);
      expect(validateDeck(d, 'constructed')).toEqual(want);
      expect(validateDeck(d, 'chooms')).toEqual(want);
      expect(validateDeck(d, 'constructed', [])).toEqual(want);
    }
    for (const d of library) expect(validateDeck({ ...d, sideboard: [] })).toEqual([]);
  });
  it('keeps its messages, in their order', () => {
    expect(validateDeck(broken[2]!)).toEqual([
      'Unknown card id: nobody.',
      'Unknown card id: nothing.',
      'Needs exactly 3 Legends (has 4).',
      `${label(main('Red')[0]!)} is not a Legend.`,
      'Legends must have different names.',
      'Main deck must be 40–50 cards (has 7).',
      'Tournament sideboard must be exactly 7 (has 2).',
      `Max 3 copies: ${label(main('Red')[0]!)} ×5.`,
      ...validateDeck(broken[2]!).slice(8),
    ]);
    expect(validateDeck(broken[2]!).slice(8).join('\n')).toMatch(/RAM|is a Legend and can't be in the main deck/);
  });
});

describe('sealed', () => {
  it('the deck rules all four variants share: 30 cards or more, any copies, RAM ignored, any sideboard', () => {
    for (const f of SEALED) {
      expect(validateDeck(sealed(), f)).toEqual([]);
      expect(validateDeck(sealed({ main: [...sealed().main, ...copies(heavy('Red'), 60)] }), f)).toEqual([]);
      expect(validateDeck(sealed({ sideboard: [...copies(heavy('Yellow'), 11), ...main('Blue')] }), f)).toEqual([]);
      expect(validateDeck(sealed({ main: sealed().main.slice(1) }), f)).toEqual(['Main deck must be at least 30 cards (has 29).']);
    }
  });
  it('up to three colours in the main deck; the Legends and the sideboard may be any', () => {
    for (const f of SEALED) {
      expect(validateDeck(sealed({ main: [...sealed().main, heavy('Yellow')] }), f)).toEqual(['Main deck can use at most 3 colors (has Blue, Green, Red, Yellow).']);
      expect(validateDeck(sealed({ main: copies(heavy('Yellow'), 30) }), f)).toEqual([]);
    }
    expect(new Set(LEGENDS.map((c) => c.color)).size).toBe(COLORS.length);
  });
  it('Legends: exactly 3 in a Pre-Release, 0 to 3 elsewhere, with different names, and in no other part of the deck', () => {
    for (const n of [0, 1, 2]) {
      expect(validateDeck(sealed({ legends: three.slice(0, n) }), 'prerelease')).toEqual([`Needs exactly 3 Legends (has ${n}).`]);
      for (const f of SEALED.slice(1)) expect(validateDeck(sealed({ legends: three.slice(0, n) }), f)).toEqual([]);
    }
    const four = [...new Map(LEGENDS.map((c) => [c.name, c.id])).values()].slice(0, 4);
    expect(validateDeck(sealed({ legends: four }), 'prerelease')).toEqual(['Needs exactly 3 Legends (has 4).']);
    expect(validateDeck(sealed({ legends: four }), 'six-pack')).toEqual(['At most 3 Legends (has 4).']);
    for (const f of SEALED) {
      expect(validateDeck(sealed({ legends: [...twins.map((c) => c.id), three.find((id) => !twins.some((t) => t.name === CARDS.find((c) => c.id === id)!.name))!] }), f)).toEqual(['Legends must have different names.']);
      expect(validateDeck(sealed({ legends: [heavy('Red'), ...three.slice(0, 2)] }), f)).toEqual([`${label(heavy('Red'))} is not a Legend.`]);
      expect(validateDeck(sealed({ main: [...sealed().main, three[0]!] }), f)).toEqual([`${label(three[0]!)} is a Legend and can't be in the main deck.`]);
      expect(validateDeck(sealed({ sideboard: [three[0]!] }), f)).toEqual([`${label(three[0]!)} is a Legend and can't be in the sideboard.`]);
      expect(validateDeck(sealed({ main: [...sealed().main, 'nothing'] }), f)).toEqual(['Unknown card id: nothing.']);
    }
  });
  it('with the opened cards, every card and Legend comes from them, as often as it was opened', () => {
    const d = sealed({ sideboard: [heavy('Yellow')] });
    const pool = [...d.legends, ...d.main, ...d.sideboard, heavy('Red')];
    for (const f of SEALED) {
      expect(validateDeck(d, f, pool)).toEqual([]);
      // main deck and sideboard together
      expect(validateDeck({ ...d, sideboard: [...d.sideboard, ...copies(heavy('Red'), 2)] }, f, pool)).toEqual([`${label(heavy('Red'))}: 12 used, 11 opened.`]);
      expect(validateDeck({ ...d, sideboard: [heavy('Yellow'), heavy('Yellow')] }, f, pool)).toEqual([`${label(heavy('Yellow'))}: 2 used, 1 opened.`]);
      expect(validateDeck(d, f, pool.filter((id) => id !== three[0]))).toEqual([`${label(three[0]!)}: 1 used, 0 opened.`]);
    }
    expect(validateDeck(d, 'six-pack', [])).toHaveLength(3 + 3 + 1);
  });
  it('every format of the list is known, and no other', () => {
    for (const f of Object.keys(PLAY_FORMATS) as PlayFormat[]) expect(validateDeck(sealed({ main: [] }), f).join()).not.toContain('Unknown format');
    for (const f of ['draft', 'toString', '']) expect(validateDeck(sealed(), f as PlayFormat)).toEqual([`Unknown format: ${f}.`]);
  });
});
