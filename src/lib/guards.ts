// Type guards for reading untrusted input (saves, shared links, imports, online messages, data files). One copy of each:
// until 2026-12-07 `isObj` alone was written out in 25 files (REVIEW_2026-12-07-code finding 5). Pure, no imports.

/** A plain object: not null, not an array. */
export const isObj = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);

/** A finite number (not NaN, not ±Infinity). */
export const isNum = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x);

/** A whole number. */
export const isInt = (x: unknown): x is number => Number.isInteger(x);

/** A string. */
export const isStr = (x: unknown): x is string => typeof x === 'string';
