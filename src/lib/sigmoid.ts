// The logistic function σ(x) = 1 / (1 + e^-x), in the plain form the rating fits use. One copy: until 2026-12-07 the
// same line was written out in nine files (REVIEW_2026-12-07-code finding 5); the display-only module that must import
// nothing keeps its own. Pure, no imports. Not the guarded form inside logistic.ts's regression, which stays its own,
// so neither changes a figure.

/** σ(x) = 1 / (1 + e^-x). */
export const sigmoid = (x: number): number => 1 / (1 + Math.exp(-x));
