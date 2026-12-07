// The small shared helpers that replaced copied code on 2026-12-07 (REVIEW_2026-12-07-code finding 5): each is pinned
// here, so a later edit to one cannot change every reader of untrusted input at once without a test saying so.
import { describe, expect, it } from 'vitest';
import { isInt, isNum, isObj, isStr } from '../src/lib/guards';
import { localStorageOrNull } from '../src/lib/browserStorage';
import { sigmoid } from '../src/lib/sigmoid';
import { normalQuantile } from '../src/lib/normalQuantile';
import { b64url, unb64url } from '../src/net/base64url';

describe('guards', () => {
  it('isObj: a plain object, never null or an array', () => {
    expect([{}, { a: 1 }, Object.create(null)].map(isObj)).toEqual([true, true, true]);
    expect([null, undefined, [], [1], 'x', 1, true].map(isObj)).toEqual([false, false, false, false, false, false, false]);
  });
  it('isNum: finite numbers only', () => {
    expect([0, -1.5, 1e300].map(isNum)).toEqual([true, true, true]);
    expect([NaN, Infinity, -Infinity, '1', null].map(isNum)).toEqual([false, false, false, false, false]);
  });
  it('isInt and isStr', () => {
    expect([0, -3, 2 ** 40].map(isInt)).toEqual([true, true, true]);
    expect([1.5, NaN, Infinity, '1'].map(isInt)).toEqual([false, false, false, false]);
    expect(['', 'a'].map(isStr)).toEqual([true, true]);
    expect([1, null, ['a']].map(isStr)).toEqual([false, false, false]);
  });
});

describe('numbers', () => {
  it('sigmoid is the plain logistic', () => {
    expect(sigmoid(0)).toBe(0.5);
    expect(sigmoid(2) + sigmoid(-2)).toBeCloseTo(1, 15);
    expect(sigmoid(Math.log(3))).toBeCloseTo(0.75, 15);
  });
  it('normalQuantile inverts the normal distribution', () => {
    expect(normalQuantile(0.5)).toBeCloseTo(0, 9);
    expect(normalQuantile(0.975)).toBeCloseTo(1.959964, 5);
    expect(normalQuantile(0.05)).toBeCloseTo(-1.644854, 5);
  });
});

describe('storage and base64url', () => {
  it('localStorageOrNull is null where there is no storage (Node)', () => {
    expect(typeof localStorage === 'undefined' ? localStorageOrNull() : 'skip').toBe(typeof localStorage === 'undefined' ? null : 'skip');
  });
  it('base64url round-trips bytes without padding or + and /', () => {
    const bytes = new Uint8Array(Array.from({ length: 256 }, (_, i) => i));
    const text = b64url(bytes);
    expect(text).toMatch(/^[A-Za-z0-9_-]+$/);
    expect([...unb64url(text)]).toEqual([...bytes]);
  });
});
