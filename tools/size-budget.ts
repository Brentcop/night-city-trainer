// Size budget for the Web Worker bundles (APP-14). Each worker (src/sim/*.worker.ts) loads on first use (the coach,
// Game review, the Matchup Lab and the tournament runner), so its size is a first-load cost on phones. The budgets sit
// just above the sizes when they were set (2026-11-13: game 337 kB, coach 346 kB, review 351 kB), so growth fails the
// build (vite.config.ts) and becomes a decision: trim the bundle, or raise the number here on purpose.
// Added 2026-11-16: the watch worker ("Watch", src/sim/watch.worker.ts: a game played out for a spectator), 355.9 kB
// when added (the engine, the bots and the Game review's strict replay), with the same headroom as the others.
// Lowered 2026-11-16: every worker carried the deck notes' text (src/content/deckObjectives, about 95 kB of it), because
// src/ai/packages.ts imported the whole note table to read the packages each list is built around. It now reads the
// generated slim table (src/content/deckObjectives/noteSynergies.ts, scripts/note-synergies.ts), and the workers went
// from game 356.1, coach 365.0, review 372.9 and watch 359.4 kB to 261.2, 270.2, 278.0 and 264.5 kB. The budgets are
// set about 15 kB above those sizes again (rounded to 5), so the room the notes took is not quietly used up.
// The slim table is all a note still costs a worker: when the 18 player lists' notes were drafted the same day and
// named their packages (19 to 37 lists in the table), each worker grew by 1.0 kB (262.3, 271.2, 279.0, 265.5 kB).

/** kB (1000 bytes, as Vite prints them) per worker, by the name before ".worker". */
// Raised 2026-11-24 on purpose, a deliberate cost accepted the same day (REVIEW_2026-11-24 B.2; about +9 kB gzip per
// worker): src/data/impact.json, the card table src/ai/impact.ts reads and
// so every worker carries, went from the deep bot's 7 meta lists (5.8 kB, 2.7 kB gzip) to the breeder's table of all 71
// library lists (46.7 kB, 11.5 kB gzip), so the coach covers every library list instead of pooling for 64 of them.
// Each worker grew by about 40 kB (game 265.1 → 304.6, coach 279.3 → 318.7, review 285.1 → 324.5, watch 268.3 → 307.8,
// bot 262.8 → 302.2, playout 262.4 → 301.8); the budgets moved by 40 kB, keeping the headroom they had. Easy, Medium and
// Hard read none of the table, so a later trim could load it only where the coach or hard-v1 needs it.
// The coach's raised 325 → 330 on 2026-11-25 on purpose (REVIEW_2026-11-25 row 6): its grades are worded in win chance
// from src/lib/ratingCost.ts (the measured cost of each rating band, and the sentences that say it), which took it to
// 325.3 kB; the confirmation of its costly grades (rows 2, 3) had already used most of its headroom.
// All raised by 11 kB on 2026-12-01 on purpose (ROADMAP3 SRC-2, logged there for the owner): a newly rated deck adds its
// row of the card table to every worker (about 0.66 kB), the review worker had 1.4 kB left (333.6), so the weekly
// deck-finding job could have added two decks before the rating series' commit failed the build. 11 kB is room for the 16
// decks a run may add; the job itself stops where the next deck would not fit (scripts/deck-import-add-run.ts).
// Added 2026-12-02: the record review worker (src/sim/recordReview.worker.ts: the Game review of a game imported from
// cyberpunk-tcg-sim.online), 373.3 kB when added: the review worker's oracle plus the game record's parser and replay
// (src/lib/gameRecord/), which the practice review worker no longer carries (it stays at 339.7 kB). It loads only when
// an imported game is reviewed; its budget has the 11 kB of room the others were given for new decks on 2026-12-01.
// All raised by 11 kB again on 2026-12-02 on purpose: the 14 decks added that day (six Night City Showdown lists the
// owner asked for, then Season 4's eight bred decks) used the room of 2026-12-01 (each worker grew by about 10 kB:
// game 321.8, coach 339.1, review 349.6, watch 327.7, bot 319.5, playout 319.2, recordReview 383.1 kB). 11 kB is room
// for about 16 more rated decks; the lasting fix is to load the card table only where the coach or hard-v1 reads it.
// All raised by 11 kB again on 2026-12-03 with the site search's budget (the owner: "Fix the limit again for us to allow
// for those additional decks"; REVIEW_2026-12-03 A1): five decks imported that day wait for their ratings (about
// 3.3 kB a worker), which left the review worker room for about six more, not a weekly run's 16.
// All raised by 22 kB on 2026-12-03 for the 32 Night City Showdown winning lists the owner asked to add that evening
// (data/decks/import-showdown-week-dec-3-*.txt): with the five already waiting, 37 decks wait for their ratings, about
// 24 kB a worker once rated, and the review worker had 15.6 kB left (352.4). 22 kB fits them and keeps room for most
// of a weekly run.
// All raised by 20 kB on 2026-12-08 for the 28 community decks the owner exported from cyberpunktcg.com that evening
// (data/decks/import-community-*.txt, scripts/import-text-lists.ts): 30 decks then waited for their ratings (152 in
// the library, 122 rated), about 20 kB a worker once rated, and the review worker had 16.7 kB left (373.3; game 344.5,
// coach 361.3, watch 350.2, bot 342.1, playout 341.8, recordReview 406.1 kB).
// All raised by 77 kB on 2026-12-10 for the SIM_VERSION 14 re-rating: it rated all 246 library lists where version
// 13's table held 122, so src/data/impact.json went from 82.5 to 165.5 kB and each worker by about 80 kB (measured:
// with the old table the review worker is 395.3 kB, with the new 475.5). 94 of those 124 lists are the community decks
// imported on 2026-12-09 (scripts/import-text-lists.ts), about 61 kB a worker; the other 30 waited since 2026-12-08,
// and the code merged since 2026-12-08 (SIM_VERSION 14 among it) had already used 22 kB of the review
// worker's room. 77 kB keeps the review worker 11.5 kB of room (game 446.0, coach 463.1, review 475.5, watch 451.9,
// bot 443.6, playout 443.1, recordReview 509.0 kB).
// All raised by 37 kB on 2026-12-16 for the SIM_VERSION 16 re-rating (rating runs 26 to 31): it rated all 303 library
// lists where version 14's table held 246 (the 57 Chicago EOR lists imported since then among them), so
// src/data/impact.json went from 165.5 to 202.7 kB and each worker by 35.8 kB (measured: game 447.3 → 483.1, coach
// 464.5 → 500.3, review 476.8 → 512.6, watch 453.2 → 489.0, bot 445.0 → 480.7, playout 444.5 → 480.3, recordReview
// 510.4 → 546.2 kB). 37 kB keeps the review worker the 11.4 kB of room it was given on 2026-12-10.
export const WORKER_BUDGET_KB: Readonly<Record<string, number>> = { game: 504, coach: 519, review: 524, watch: 509, bot: 504, playout: 504, recordReview: 563 };

/** "game.worker-CqcC5VWM.js" → "game"; null for a file that is not a worker bundle. */
export function workerName(file: string): string | null {
  const m = /(?:^|[\\/])([\w-]+)\.worker-[\w-]+\.js$/.exec(file);
  return m ? m[1]! : null;
}

/**
 * What is wrong with the built workers: one over its budget, one with no budget (a new worker: give it one), or a
 * budgeted worker that was not built (renamed or removed: update the list). Empty when all is well.
 */
export function budgetProblems(files: readonly { name: string; bytes: number }[], budget: Readonly<Record<string, number>> = WORKER_BUDGET_KB): string[] {
  const out: string[] = [];
  const seen = new Set<string>();
  for (const f of files) {
    const w = workerName(f.name);
    if (!w) continue;
    seen.add(w);
    const kb = f.bytes / 1000;
    const max = budget[w];
    if (max === undefined) out.push(`${f.name}: a worker with no size budget (${kb.toFixed(1)} kB); add it to WORKER_BUDGET_KB in tools/size-budget.ts`);
    else if (kb > max) out.push(`${f.name}: ${kb.toFixed(1)} kB is over its budget of ${max} kB (tools/size-budget.ts): trim it, or raise the budget on purpose`);
  }
  for (const w of Object.keys(budget)) if (!seen.has(w)) out.push(`the ${w} worker was not built; update WORKER_BUDGET_KB in tools/size-budget.ts`);
  return out;
}

// Size budget for the site search (docs/RAG_PLAN.md step 3). The knowledge-pack files (now part files,
// assets/kb-<group>-<part>-<hash>.json, tools/kb-site.ts) and the search page's chunk load only when a visitor opens #/search and types, so their gzip size
// is what a search costs. Set 2026-11-14 a little above the sizes then (gzip, level 9: core 79.4 kB, events 33.0 kB,
// cardstat 81.9 kB, pkgstat 86.9 kB; the page chunk 11.8 kB): growth fails the build and becomes a decision.
// Decided 2026-11-14: `events` raised from 37 to 84 when events 8 to 14 were recorded (seven more, each with all 47
// decks: the shard went from 33.0 to 77.0 kB). The shard grows with every recorded event, about 6 kB for one with the
// whole library; if that becomes too much for a first search, split it (rounds by event) rather than raise it again.
// Decided 2026-11-16: `events` raised once more, from 84 to 90, for event 15 (all 53 decks: 84.4 kB), which gives the
// Season 3 decks their first ratings. That is room for this one event only: the split is the next step (docs/ROADMAP2.md
// §11 item 19), and the next recorded event fails here until it is done.
// Decided 2026-11-16: `core` raised from 88 to 93 when 18 lists imported from players joined the library (kind
// `shared`: each a deck record and a placeholder note; the shard went from 84.2 to 90.9 kB). It grows by about 0.37 kB
// for each library deck with its note.
// Decided 2026-11-16 (docs/ROADMAP2.md §11 item 19): the files now grow in number, not in size. The pack is a plan of
// groups (src/lib/kb/site.ts SITE_GROUPS), each cut into part files under one per-file cap, and the per-shard budgets
// above are replaced by two numbers: that cap, which the packing keeps to (checked again here as a guard), and a
// budget for everything that loads with the first search (every part of the core, decks, events and ratings groups).
// The first-search sum is 175.9 kB with events 1 to 15 and 185.2 kB with event 16 (71 decks), each group in one part.
// Measured on that data by taking records away: one more event with the whole library adds about 4.6 kB to the events
// group (event 15, 53 decks: 3.1 kB), and the refitted ratings about 0.05 kB for each matchup record that reaches its
// games (event 16 added 37 of them, and first ratings for 18 decks at about 0.15 kB each): about 5 to 7 kB an event.
// One more library deck with its note adds about 0.56 kB (0.23 to 1.15, over every deck and its note; the 0.37 kB
// above was for lists with placeholder notes) to the decks group, and once rated about
// 0.15 kB plus its matchups. So 300 kB is room for about 15 to 20 more full-field events. Raising it is a decision: the
// alternative, loading older events only when asked, needs the keyword ranker's word counts shipped apart from the
// records (every first-search kind counts in them, search.ts STATS_FREE_KINDS), which is a larger change.
// Measured again 2026-11-16 on events 17 to 19 (71 decks each): the sum went from 185.2 to 209.9 kB, 8.2 kB an event
// and more than the 5 to 7 estimated above. The events group took 4.4 kB an event as expected (46.0 to 59.3 kB); the
// ratings group took 3.8 kB an event (47.3 to 58.7 kB), because 169 more pairings got a matchup record in those three
// events (551 to 720 of the 2,485 possible; one is written once a pairing has 6 games, MATCHUP_MIN_GAMES in
// src/lib/kb/build/events.ts). So 300 kB is room for about 11 more full-field events at that rate, not 15 to 20,
// and the ratings group keeps growing until most pairings have their record.
// Measured again 2026-11-16 when the 18 player lists' placeholder notes became drafted notes (each 3,200 to 3,700
// characters, longer than the older notes' 1,800 to 3,000): the decks group went from 46.8 to 59.3 kB and the sum
// from 209.9 to 222.3 kB, 0.69 kB a note. A library deck with a note of that length adds about 1.1 kB, and the room
// left is about 9 full-field events.
// Decided by the owner on 2026-11-24 (REVIEW_2026-11-24 B.9): raised from 300 to 330 kB. The rating series' matchup
// block (every pair among the top 16 at 100 games) gives pairs their matchup records: run 2 took the sum from 298.8 to
// 303.4 kB (4.7 kB, all in the ratings group), and the next runs add records for pairs that join the top 16. On the
// merged data of that day it was 298.9 kB; 330 leaves room for about six more such refreshes. Site search is off by
// default (feature `search`); the per-file cap is unchanged.
// Decided by the owner on 2026-11-26 ("Yes, four more"): raised from 330 to 360 kB, to record events 27 to 30 on
// SIM_VERSION 13 beside event 26 (five full-field events, as events 20 to 24 were on version 9). After the re-rating
// on version 13 the sum was 314.3 kB; event 26 took it to 321.5 (7.2 kB, its rounds and the pairings it gave records).
// Raised from 360 to 400 kB on 2026-12-01 (ROADMAP3 section 4: the owner allows up to 450, as needed, each raise logged):
// 345.5 kB that day, and a new deck takes about 0.4 kB when it joins and up to 2.5 kB once it is rated, so 16 decks (one
// run of the weekly deck-finding job) need about 40 kB.
// Raised from 400 to 450 kB on 2026-12-03 (the owner: "Fix the limit again for us to allow for those additional decks";
// REVIEW_2026-12-03 A1, the last raise ROADMAP3 section 4 allows): 385.6 kB that day with 90 lists, five of them imported
// that day and not rated yet. A rated deck now costs about 3 to 3.5 kB (its matchup records about 2.3 of it), so
// this is room for about 15 to 20 more decks. The lasting fix is to load the matchup records only for matchup questions.
// Done 2026-12-03 (REVIEW_2026-12-03 A1; docs/RAG_PLAN.md step 3): the matchup records are a late group (`matchups`,
// 2,292 records in two parts, 149.4 kB gzip), loaded only for a matchup question; the keyword ranker's word counts for
// them load with the first search in the `words` group (one part, 3.5 kB gzip), so every ranking is what it was. The
// first search went from 385.6 to 239.7 kB (ratings-1 13.9 kB with the 86 rating records). The budget stays at 450: a
// rated deck now costs the first search its rating record (about 0.16 kB) and a few words in `words`, not its matchups.

/** gzip kB: the most one knowledge-pack part file may weigh (the packing in src/lib/kb/site.ts cuts to it). */
export const KB_FILE_CAP_KB = 90;
/** gzip kB: every part that loads with the first search, together. */
export const KB_FIRST_SEARCH_BUDGET_KB = 450;
/**
 * gzip kB of the search page's chunk (Search-<hash>.js: the page, the search core and the manifest; 12.26 kB since
 * RAG_PLAN step 4.9). Raised from 13 to 14 on 2026-12-03 with the late matchup group: the chunk was 12,980 bytes, 20
 * under the old budget, and the change adds 478 (403 of code: the stand-in statistics in the index, reading them from
 * the `words` part, the matchup cue; 75 for two more parts in the manifest), 13,457 bytes in all, against the 145.9 kB
 * it takes off the first search. Each part file adds about 40 bytes here (its manifest entry). Raised from 14 to 15 on
 * 2026-12-04 with the card statistics measured on all 122 lists: the late `cardstat`, `pkgstat` and `finding` groups grew
 * by about 14 parts, and the chunk went from 13,457 to 14,006 bytes, all of it manifest entries for parts that load only
 * when a question asks for them (the first search was 343.3 kB of its 450). Raised from 15 to 17 on 2026-12-10 with the
 * SIM_VERSION 14 re-rating: it rated 246 lists where version 13's rated 122 (94 of them community decks imported on
 * 2026-12-09), the evidence holds a matchup finding per pair of rated lists (14,762 to 60,270), and the late `finding`
 * group went to 57 parts, 84 in all; the chunk is 15.3 kB gzip, all of the growth manifest entries for late parts (the
 * first search was 413.8 kB of its 450). 17 leaves room for about 40 more parts.
 */
export const SEARCH_CHUNK_BUDGET_KB = 17;

/** "kb-events-2-0123abcd.json" → { group: 'events', part: 2 }; null for any other name (an older shard name too). */
export function kbPartName(file: string): { group: string; part: number } | null {
  const m = /(?:^|[\\/])kb-([a-z]+)-([1-9]\d*)-[0-9a-f]+\.json$/.exec(file);
  return m ? { group: m[1]!, part: Number(m[2]) } : null;
}

/** Whether a file is the knowledge pack's (assets/kb-*.json), whatever its name says after that. */
export const isKbFile = (file: string): boolean => /(?:^|[\\/])kb-[^\\/]*\.json$/.test(file);

/** "Search-CqcC5VWM.js" → true: the search page's chunk. */
export const isSearchChunk = (file: string): boolean => /(?:^|[\\/])Search-[\w-]+\.js$/.test(file);

export interface SearchBudget {
  fileCapKb: number;
  firstSearchKb: number;
  chunkKb: number;
}
export const SEARCH_BUDGET: SearchBudget = { fileCapKb: KB_FILE_CAP_KB, firstSearchKb: KB_FIRST_SEARCH_BUDGET_KB, chunkKb: SEARCH_CHUNK_BUDGET_KB };

/**
 * What is wrong with the search's files, by gzip size, against the plan of groups (`groups`: name and whether it loads
 * late): a part file over the per-file cap, the first-search parts together over their budget, a knowledge-pack file
 * the plan does not know, a planned group with no part, the page chunk over its budget or not built. Empty when all is
 * well.
 */
export function searchBudgetProblems(files: readonly { name: string; gzipBytes: number }[], groups: readonly { name: string; late: boolean }[], budget: SearchBudget = SEARCH_BUDGET): string[] {
  const out: string[] = [];
  const late = new Map(groups.map((g) => [g.name, g.late]));
  const built = new Set<string>();
  let first = 0;
  let chunk = false;
  for (const f of files) {
    const kb = f.gzipBytes / 1000;
    if (isSearchChunk(f.name)) {
      chunk = true;
      if (kb > budget.chunkKb) out.push(`${f.name}: ${kb.toFixed(1)} kB gzip is over the search page's budget of ${budget.chunkKb} kB (tools/size-budget.ts): trim it, or raise the budget on purpose`);
      continue;
    }
    if (!isKbFile(f.name)) continue;
    const p = kbPartName(f.name);
    if (!p || !late.has(p.group)) {
      out.push(`${f.name}: a knowledge-pack file that is not a part of any group in the plan (SITE_GROUPS in src/lib/kb/site.ts)`);
      continue;
    }
    built.add(p.group);
    if (kb > budget.fileCapKb) out.push(`${f.name}: ${kb.toFixed(1)} kB gzip is over the per-file cap of ${budget.fileCapKb} kB (tools/size-budget.ts); the packing in src/lib/kb/site.ts should have cut it smaller`);
    if (!late.get(p.group)) first += f.gzipBytes;
  }
  for (const g of groups) if (!built.has(g.name)) out.push(`the ${g.name} group of the knowledge pack built no part file`);
  if (first / 1000 > budget.firstSearchKb)
    out.push(`the parts that load with the first search weigh ${(first / 1000).toFixed(1)} kB gzip together, over the first-search budget of ${budget.firstSearchKb} kB (tools/size-budget.ts): trim the pack, or raise the budget on purpose`);
  if (!chunk) out.push('the search page chunk (Search-*.js) was not built; update SEARCH_CHUNK_BUDGET_KB in tools/size-budget.ts');
  return out;
}
