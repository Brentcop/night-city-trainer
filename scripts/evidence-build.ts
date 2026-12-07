// The findings builder behind scripts/build-evidence.ts (docs/EVIDENCE.md): every kind of finding from the inputs it is
// handed, plain data in and plain data out, so tests build it from fixtures. Reading files and writing them is in
// build-evidence.ts.
//
// One definition per number: each figure comes from the function that already defines it (src/lib/eventFacts.ts,
// ratingGames.ts, ratingModel.ts, h2hModel.ts, cardFacts.ts, src/ai/packageLift.ts, changeLedger.ts, shortlist.ts,
// evidence.ts, deckSearch.ts); what is new here is the matchup interval, the seat residual and the length split, each
// documented where it is computed.
//
// Since 2026-12-07 the builder lives in scripts/evidence/, one file per kind of finding; this file re-exports it.
export * from './evidence/inputs';
export * from './evidence/common';
export * from './evidence/changeKeys';
export * from './evidence/games';
export * from './evidence/matchupInterval';
export * from './evidence/results';
export * from './evidence/cards';
export * from './evidence/changes';
export * from './evidence/runs';
export * from './evidence/build';
