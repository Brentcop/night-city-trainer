// The card search's filters (src/lib/cardFilter.ts), shared by the Cards page and the deck editor's card search: the
// text matches every word anywhere in a card's name, rules text, tags and keywords; within a group the choices are
// alternatives, across groups they all hold; cost buckets end at "7 or more"; Clear counts what is set.
import { describe, expect, it } from 'vitest';
import { CARDS, CARD_BY_ID } from '../src/engine/cards';
import { ramLimits } from '../src/engine/deck';
import type { CardDef } from '../src/engine/types';
import {
  activeFilters,
  costBucket,
  costLabelOf,
  countText,
  filterCards,
  fitsRam,
  foldText,
  matchesFilter,
  NO_FILTER,
  searchWords,
  sortCards,
  toggle,
  type CardFilter,
} from '../src/lib/cardFilter';
import { costCurve, curveStepText } from '../src/lib/deckTypes';

const f = (patch: Partial<CardFilter>): CardFilter => ({ ...NO_FILTER, ...patch });
const ids = (list: CardDef[]) => list.map((c) => c.id).sort();

describe('card filter: text', () => {
  it('no filter keeps every card, cheapest first', () => {
    const all = filterCards(CARDS, NO_FILTER);
    expect(all).toHaveLength(CARDS.length);
    const costs = all.map((c) => c.cost ?? Infinity);
    expect(costs).toEqual([...costs].sort((a, b) => a - b));
  });

  it('folds case, accents, apostrophes and braces', () => {
    expect(foldText('{Go Solo} Jackie’s')).toBe('go solo jackies');
    expect(searchWords('  BLOCKER   quick ')).toEqual(['blocker', 'quick']);
    expect(searchWords('   ')).toEqual([]);
  });

  it('finds a card by part of its name, any case', () => {
    const c = CARDS.find((x) => x.type === 'Unit')!;
    const word = c.name.split(' ')[0]!.toUpperCase();
    expect(filterCards(CARDS, f({ text: word })).map((x) => x.id)).toContain(c.id);
  });

  it('searches the rules text, and keywords written in braces read as words', () => {
    const blockers = CARDS.filter((c) => c.keywords.includes('blocker'));
    expect(blockers.length).toBeGreaterThan(0);
    const found = filterCards(CARDS, f({ text: 'blocker' }));
    for (const c of blockers) expect(found.map((x) => x.id)).toContain(c.id);
    // every card found says it somewhere
    for (const c of found) expect(foldText([c.displayName, c.text, c.tags.join(' '), c.keywords.join(' '), c.type].join(' '))).toContain('blocker');
  });

  it('every word must match (not any)', () => {
    const one = filterCards(CARDS, f({ text: 'draw' }));
    const two = filterCards(CARDS, f({ text: 'draw blocker' }));
    expect(two.length).toBeLessThanOrEqual(one.length);
    for (const c of two) expect(one).toContain(c);
  });

  it('extra words per card (the Cards page passes roles) are searched too', () => {
    const c = CARDS[0]!;
    expect(matchesFilter(c, f({ text: 'zzqx' }))).toBe(false);
    expect(matchesFilter(c, f({ text: 'zzqx' }), ['zzqx-role'])).toBe(true);
    expect(filterCards(CARDS, f({ text: 'zzqx' }), { extra: { [c.id]: ['zzqx'] } }).map((x) => x.id)).toEqual([c.id]);
  });
});

describe('card filter: groups', () => {
  it('colours are alternatives', () => {
    const red = filterCards(CARDS, f({ colors: ['Red'] }));
    const blue = filterCards(CARDS, f({ colors: ['Blue'] }));
    expect(red.every((c) => c.color === 'Red')).toBe(true);
    expect(filterCards(CARDS, f({ colors: ['Red', 'Blue'] }))).toHaveLength(red.length + blue.length);
  });

  it('groups combine: a Red Unit costing 2', () => {
    const got = filterCards(CARDS, f({ colors: ['Red'], types: ['Unit'], costs: [2] }));
    expect(ids(got)).toEqual(ids(CARDS.filter((c) => c.color === 'Red' && c.type === 'Unit' && c.cost === 2)));
  });

  it('the top cost bucket holds 7 or more, and a card with no cost is in none', () => {
    expect(costBucket({ cost: 9 })).toBe(7);
    expect(costBucket({ cost: 3 })).toBe(3);
    expect(costBucket({ cost: null })).toBeNull();
    expect(costLabelOf(7)).toBe('7+');
    const top = filterCards(CARDS, f({ costs: [7] }));
    expect(ids(top)).toEqual(ids(CARDS.filter((c) => c.cost !== null && c.cost >= 7)));
    const any = filterCards(CARDS, f({ costs: [1, 2, 3, 4, 5, 6, 7] }));
    expect(any).toHaveLength(CARDS.filter((c) => c.cost !== null && c.cost >= 1).length);
  });

  it('keywords are alternatives too', () => {
    const got = filterCards(CARDS, f({ keywords: ['quick', 'blocker'] }));
    expect(ids(got)).toEqual(ids(CARDS.filter((c) => c.keywords.includes('quick') || c.keywords.includes('blocker'))));
  });

  it('a further test (the deck editor: fits RAM) narrows the result', () => {
    const legends = CARDS.filter((c) => c.type === 'Legend' && c.color === 'Red').slice(0, 3);
    const deck = { name: 't', legends: legends.map((c) => c.id), main: [], sideboard: [] };
    const lim = ramLimits(deck);
    const fit = filterCards(CARDS, NO_FILTER, { also: (c) => fitsRam(c, 3, lim) });
    expect(fit.length).toBeLessThan(CARDS.length);
    for (const c of fit) expect(c.type === 'Legend' || c.ram <= lim[c.color]).toBe(true);
    // with fewer than three Legends the limits are not known yet: everything fits
    expect(CARDS.every((c) => fitsRam(c, 2, lim))).toBe(true);
  });
});

describe('card filter: sort, toggles, counts', () => {
  it('sorts by name and by power (ties by name), and does not change its input', () => {
    const copy = [...CARDS];
    const byName = sortCards(CARDS, 'name').map((c) => c.displayName);
    expect(byName).toEqual([...byName].sort((a, b) => a.localeCompare(b)));
    const byPower = sortCards(CARDS, 'power').map((c) => c.power ?? -1);
    expect(byPower).toEqual([...byPower].sort((a, b) => b - a));
    expect(CARDS).toEqual(copy);
  });

  it('toggle adds and removes a choice', () => {
    expect(toggle(['Red'], 'Blue')).toEqual(['Red', 'Blue']);
    expect(toggle(['Red', 'Blue'], 'Red')).toEqual(['Blue']);
  });

  it('counts what is set, the text as one', () => {
    expect(activeFilters(NO_FILTER)).toBe(0);
    expect(activeFilters(f({ text: '  ' }))).toBe(0);
    expect(activeFilters(f({ text: 'draw', colors: ['Red', 'Blue'], costs: [7], keywords: ['quick'] }))).toBe(5);
    expect(countText(24, 150)).toBe('24 of 150 cards');
  });
});

describe('cost curve by type (the deck profile and both editor views)', () => {
  it('splits each cost by type and folds the top into "8 or more"', () => {
    const unit = CARDS.find((c) => c.type === 'Unit' && c.cost === 2)!;
    const prog = CARDS.find((c) => c.type === 'Program' && c.cost === 2)!;
    const big = CARDS.find((c) => c.cost !== null && c.cost >= 8) ?? CARDS.find((c) => c.cost === 7)!;
    const steps = costCurve([unit.id, unit.id, prog.id, big.id, 'not-a-card'], 8);
    expect(steps).toHaveLength(9);
    expect(steps[2]!.total).toBe(3);
    expect(Object.fromEntries(steps[2]!.split.types)).toMatchObject({ Unit: 2, Program: 1, Gear: 0 });
    expect(steps.reduce((a, s) => a + s.total, 0)).toBe(4);
    expect(curveStepText(steps[2]!)).toBe('3 cards at cost 2: 2 Units, 1 Program');
    expect(curveStepText(steps[8]!)).toMatch(/at cost 8 or more/);
    expect(curveStepText(steps[0]!)).toBe('0 cards at cost 0');
    expect(CARD_BY_ID[big.id]).toBeDefined();
  });
});
