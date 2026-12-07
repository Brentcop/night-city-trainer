// The browser's localStorage, or null where it is missing (Node, a worker) or blocked (a privacy setting throws on
// access). One copy: until 2026-12-07 the same seven lines were written out in seven files (REVIEW_2026-12-07-code
// finding 5; an eighth, inline in net/corrStore.ts, joined on the same night). Pure, no imports; callers narrow the type to
// the methods they use.

/** localStorage, or null where it is missing or blocked. */
export function localStorageOrNull(): Storage | null {
  try {
    return typeof localStorage !== 'undefined' ? localStorage : null;
  } catch {
    return null;
  }
}
