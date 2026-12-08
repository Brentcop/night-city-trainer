# Review: the code itself — style, use, modularity and where it is heading (2026-12-07)

Requested by the owner on 2026-12-07, as piece 1 of the overnight list: an overall code review of the repository. Four questions:
- code syntax and style;
- how functions are used, and how often: dead exports, duplicated helpers, oversized modules;
- modularity: the layers (engine / ai / sim / lib / ui / scripts), import direction, cycles, the Game facade, the entry chunk;
- sustainability: where the codebase has gone and where it is heading.

**How it was done.**
- One reviewer (an agent) measured; nothing was guessed where a script could count it.
- Throwaway scripts, kept outside the repository, used the TypeScript compiler's parser on every tracked `.ts` / `.tsx` / `.mts` / `.mjs` file (970 code files): each export and the files that import it, the import graph and its cycles, the static closure of `src/main.tsx`, duplicated function bodies, the largest functions, line lengths and casts.
- History: `git log --numstat` over all 445 commits (2026-11-10 to 2026-12-07), grouped by week and folder; `CLAUDE.md` and `tools/size-budget.ts` read at each day's last commit.
- Test time: the per-file durations of two CI runs of `pages.yml` (2026-12-01 12:14, run 46644131445, and 2026-12-07 04:55, run 47752598716).
- A production build (`npx vite build`, 2026-12-07) for chunk and worker sizes.
- A full knowledge-pack build (`buildFromSources`) timed twice on this machine.

**What it could not see.**
- Line coverage: the full suite was not run with coverage on the shared machine. "Reached by a test" below means imported, directly or through other modules, by a test file.
- Phones and browsers: sizes are bytes, not load times.
- The history starts at the public release of 2026-11-10, so the first week's figures include code written before it.
- Dynamic use by name. An export reached through `import()` or `import * as` counts as used, which makes the dead-export count a floor.

## Short version

The code is in good health for its age and pace: strict TypeScript everywhere, no `@ts-ignore`, lint clean, the engine stable, few cycles, a thin and honest Game facade, and an entry chunk that is guarded. What is not sustainable is the rate at which three things grow with every feature and every deck: **the test suite's time, the bundled data, and `CLAUDE.md`.** None of the first two needs the owner; the third does.

| # | Finding | Evidence | Behaviour identical? | Rank |
|---|---|---|---|---|
| 1 | The test suite's time tripled in six days | CI's vitest step 2.6 → 8.4 min; summed per-file time 362 → 1,174 s; 20 files take 72% | Yes (tests only) | P1 |
| 2 | The card table rides in every worker, though only the coach and `hard-v1` read it | 79 kB of the 350 kB game worker (22%); worker budgets raised five times since 2026-11-24 (game 275 → 370 kB) | Yes, with a guard | P1 |
| 3 | `CLAUDE.md` is 192 kB and grows about 7 kB a day | 4.4 kB on 2026-11-10, 191.9 kB on 2026-12-04 (43×); 27,860 words, about 48,000 tokens, read by every agent session | Not code | P1, owner's call |
| 4 | Three edges against the layers, two runtime cycles | `lib → ui` (practiceSession → HumanAgent); engine ↔ card scripts through `other`; `evidence ↔ groupSequential` | Yes | P2 |
| 5 | Small helpers copied many times | `isObj` 25 copies, a storage getter 7 identical copies, `σ` 9 identical, base64url 3 | Yes | P2 |
| 6 | Dead and needless exports, and no guard against them | 27 dead; 922 exports used only in their own file; 687 imported only by tests | Yes | P2 |
| 7 | A few very large components and functions, at the churn hotspots | 16 functions over 300 lines (Board 891, TournamentRunnerPage 879, playDeal 856); Play.tsx 42 commits | Yes, with care | P2 |
| 8 | The first load has no budget, and grows with seasons and decks | 174 kB gzip in 14 chunks; `seasons.json` (161 kB, Season 4 alone 85 kB) and every deck list load on Home | Yes | P2 |
| 9 | Tracked data grows by megabytes a week | 109 MB tracked: rating runs 24.6 MB in 15 runs, reports 25 MB, evidence 18 MB served | Not code | P2, owner's call |
| 10 | Style: consistent, long lines, history kept in comments | 7.9% of lines over 120 characters; 533 dates in comments of 121 `src` files | Yes | P3 |
| 11 | Tests: flat folder, many walk the whole library, a few UI files never reached | 283 entries in `tests/`; 90 test files read the library; 8 `src` files no test reaches | Yes | P3 |

**To apply now** (piece 2, a later PR) is at the end: test speed, dead exports, the cycles and the `lib → ui` edge, one module for the copied helpers, an unused-export check, a split of `scripts/evidence-build.ts`, and, last and optional, the card table out of the game workers.

## 1. Where the code is and where it is heading

**Size today** (tracked files, lines):

| Area | Files | Lines |
|---|---|---|
| `tests/` | 294 | 69,040 |
| `src/lib` | 198 | 50,807 |
| `src/ui` (including 7,400 lines of CSS) | 178 | 45,420 |
| `scripts/` | 123 | 25,430 |
| `src/ai` | 19 | 7,405 |
| `src/content` | 30 | 6,990 |
| `src/engine` | 24 | 6,562 |
| `src/net` | 17 | 6,274 |
| `tools/` | 24 | 5,800 |
| `src/analysis` | 9 | 3,014 |
| `src/sim` | 12 | 836 |

The `src` TypeScript files have a median of 156 lines; 93 files are over 500 lines and 15 over 1,000.

**Growth by week** (lines added, gross; the first week holds the public release):

| Week of | Commits | engine | ai | lib | ui | scripts | tests | tools | reports |
|---|---|---|---|---|---|---|---|---|---|
| 2026-11-09 | 197 | 7,847 | 5,951 | 30,679 | 42,757 | 17,227 | 43,102 | 331 | 391,357 |
| 2026-11-16 | 65 | 108 | 621 | 6,846 | 4,498 | 3,662 | 9,594 | 2,988 | 19,236 |
| 2026-11-23 | 110 | 55 | 1,707 | 3,504 | 757 | 4,292 | 6,180 | 23 | 681,967 |
| 2026-11-30 | 72 | 226 | 555 | 12,698 | 5,354 | 3,977 | 12,400 | 2,874 | 731,525 |

What it says:
- **The engine is settled.** 108, 55 and 226 lines in the three weeks since the release, and `src/ai` about 1,000 a week. The rules and the bots are no longer where the work is.
- **The work is in `src/lib` and the tests.** Statistics pipelines, imports, game records, the knowledge pack, events: 12,700 lines of `lib` and 12,400 of tests in the last week alone. Tests grow as fast as the code, which is right, but their time grows faster (finding 1).
- **Generated data dwarfs the code.** `reports/` took 1.4 million lines in two weeks (finding 9).

**The churn hotspots** (commits since 2026-11-10, code files):

| Commits | File | Lines now |
|---|---|---|
| 42 | `src/ui/pages/Play.tsx` | 1,548 |
| 35 | `src/ai/heuristic.ts` | 2,019 |
| 30 | `scripts/season.ts` | 810 |
| 29 | `scripts/forge.ts` | 868 |
| 28 | `src/ui/pages/DeckLab.tsx` | 1,150 |
| 27 | `src/lib/siteConfig.ts` | 1,078 (+1,131 / −54: every feature adds to it) |
| 27 | `src/ai/coach.ts` | 953 |
| 25 | `tools/size-budget.ts` | its header is a log of raised budgets |

A file that is both large and often changed is where bugs and merge conflicts collect. `siteConfig.ts` is the clearest case: every new page or feature flag edits it, so parallel agents (five are building features tonight) all touch it.

## 2. P1: pressing

### 1. The test suite's time tripled in six days

**Evidence.**
- CI's `npx vitest run` step: 2.6 min on 2026-12-01, 8.4 min on 2026-12-07. The whole check job went from about 4 to about 12 minutes.
- Vitest's own duration: 153 s (251 files, 3,889 tests) → 505 s (278 files, 4,763 tests). Tests rose by 22%; time by 230%.
- Summed per-file time: 362 → 1,174 s. The 10 slowest files take 55% of it, the 20 slowest 72%.

The slowest files on 2026-12-07 (seconds, then on 2026-12-01):

| Now | Dec 1 | File |
|---|---|---|
| 87.9 | 34.8 | `tests/kb-site.test.ts` |
| 86.5 | 32.3 | `tests/kb-synonyms.test.ts` |
| 68.2 | new | `tests/kb-site-flow.test.ts` |
| 64.6 | 12.5 | `tests/game-review-replay.test.tsx` |
| 62.4 | 6.9 | `tests/replay-bot-answers.test.tsx` |
| 61.9 | 23.4 | `tests/game-review.test.ts` |
| 60.7 | new | `tests/game-review-sequential.test.ts` |
| 59.0 | 22.6 | `tests/kb-dense.test.ts` |
| 55.5 | 13.5 | `tests/series-cli.test.ts` |
| 42.4 | 8.0 | `tests/kb-cli.test.ts` |

**Two causes, both measured.**
- **The knowledge pack is rebuilt from scratch in many test files.** One `buildFromSources(ROOT, { raw: false })` took 17.0 to 20.7 s here (29,946 records). It is called at least 12 times across `kb-site` (3), `kb-build` (3, two of them on purpose to check the build is deterministic), `kb-site-flow`, `kb-synonyms`, `kb-text`, `kb-eval`, and through the CLI that `kb-dense` and `kb-cli` spawn. The pack grows with every deck, event and matchup, so each build gets slower as the library grows. The eight `kb-*` files take about 400 s of the 1,174.
- **Review tests run the full production review.** For example `tests/replay-bot-answers.test.tsx` asks `runGameReview` for `rollouts: 1, confirm: 0` but leaves the Hard check (`GAME_REVIEW_HARD` 16 worlds with Hard on both seats) and the check to the end (`GAME_REVIEW_TO_END` 32 worlds) at their defaults, though its assertions are about version and replay rules. Both were added to the review on 2026-11-25 and 2026-12-01; that file went from 6.9 to 62.4 s.

**Why it matters.** Every agent waits for CI before it merges, and six run at once. A 12-minute check that keeps tripling turns into the bottleneck of the whole workflow; locally, a full run on the shared machine already times tests out (the memory note on Vitest timeouts).

**Fix (tests only, every assertion kept).**
- Review tests: pass `hard: 0, toEnd: 0` (and `chance: 0` where `runWinChance` is called) wherever the assertion is not about the Hard check or the check to the end. Keep the default in the tests that are about them (`game-review-sequential`, the to-end tests).
- The pack: build it once per test file where a file builds it more than once for the same options, and share a build across files through a cache keyed on the sources (the same key `scripts/kb.ts` uses for `.cache/kb/`), keeping the two builds that test determinism. Measure first: if the files all start together, a shared cache saves less than it looks.
- Add a line to `docs/BOT_TOOLKIT.md` or the test folder: a test plays the least that shows its claim.

### 2. The card table rides in every worker

**Evidence.**
- `src/data/impact.json` (82.5 kB, 122 lists) is imported statically by `src/ai/impact.ts`, which `src/ai/heuristic.ts` imports. So every bundle with a bot carries it: in the built `game.worker` its literal spans 78.8 kB of 350.1 kB (22%), and the same in the bot, playout, watch, coach, review and recordReview workers.
- Easy, Medium and Hard read none of it: their `impact` is 0 (`src/ai/tiers.ts`; since SIM_VERSION 6 for Hard). The readers are the coach (`impact: 40`), `hard-v1` (`tiers.ts:105`), and the Deck Lab, which imports the JSON itself (`src/lib/deckLab.ts:19`).
- The worker budgets (`tools/size-budget.ts`) were raised five times since 2026-11-24 for this table alone: game 275 → 315 → 326 → 337 → 348 → 370 kB. Each rated deck adds about 0.66 kB to every worker. The file's own comments say twice that "the lasting fix is to load the card table only where the coach or hard-v1 reads it".
- Headroom today: game 19.9 kB, review 10.4 kB, coach 17.6 kB, recordReview 15.8 kB. At the weekly import's 16 decks, that is about one to two runs before the next raise.

**Why it matters.** A first game or a first Watch downloads a table it never reads, and every deck the weekly job adds makes it worse. The raises are on purpose each time, but they are the same decision made again and again.

**Fix (behaviour identical, with a guard).** `heuristic.ts` reads card impact through a small provider that returns the table's value once a table is registered, and a bot whose `impact`, `impactSell` or `impactCards` is above 0 refuses to be built before it is (a loud error, never a silent 0). Node scripts and the coach worker register the table statically; the game, bot and watch workers load it with `import()` only for a spec that needs it (`hard-v1`, the coach's config). A bot with impact 0 computes `0 × cardImpact(…)` today, so returning 0 there changes no number. Check with the game corpus, the benchmark, `tests/impact-uses.test.ts`, `tests/coach-cache.test.ts`, and a seeded `hard-v1` game before and after; then lower the budgets by what was saved, so the room is not used up quietly. The game cache restarts once (its key hashes the worker's files); no recorded game moves.

### 3. `CLAUDE.md` is 192 kB and grows about 7 kB a day

**Evidence.**
- 82 lines, 191,914 characters, 27,860 words on 2026-12-04 (last change). That is about 48,000 tokens, which every agent session reads before its first step.
- Its size at each day's end: 4.4 kB (2026-11-10), 32 kB (11-12), 104 kB (11-16), 141 kB (11-24), 181 kB (12-01), 192 kB (12-04). It is the most committed file in the repository: 182 commits.
- The bullets average 2.3 kB; the longest are Play UI (13.3 kB), Game review (11.6 kB), Deck import (10.4 kB), Tournaments (10.4 kB), Breeder's gate (9.9 kB), Rating runs (9.4 kB).
- Much of it is history, not instruction: 176 dates, and about 150 "since", "until", "was" and "were". For example the size-budget figures of each raise, or the scores of past measurements.
- The same facts are often in `docs/` too (`BOT_TOOLKIT.md` 178 kB, `SYNERGIES.md` 160 kB, `ROADMAP2.md` 143 kB), and the knowledge pack indexes both.

**Why it matters.**
- Cost: every agent pays about 48,000 tokens before it starts, and six run at once tonight.
- Attention: a rule that matters ("no `SIM_VERSION` bump", "never open melee.gg") sits in the same wall as the history of a size budget. The longer the file, the easier a rule is missed.
- Conflicts: every PR is asked to add a bullet, so parallel PRs collide in this one file.

**Fix (the owner's call).** Keep `CLAUDE.md` as a short index, under about 15 kB: the stack, the hard rules (determinism, `SIM_VERSION`, privacy, the sites no agent opens, serverless), the commands before committing, and one line per system naming its doc and its entry files. Move each long bullet, as it is, into the doc it already cites (or a new `docs/systems/<name>.md`), and its history into that doc's own dated section. The kb already indexes `docs/`, so `npm run kb -- search` finds the detail. Do it in one quiet window (no other agent open), since every open PR edits this file.

**Done 2026-12-07.** `CLAUDE.md` is a 14 kB index (stack, hard rules, one line per system). Every bullet moved, as written, into one of 36 files in `docs/systems/`, with some dated history in a History section at each file's end; the pack indexes them (`docFiles` in `scripts/kb-sources.ts`), `tests/doc-identifiers.test.ts` checks their identifiers, and the question set's `doc:CLAUDE.md#…` expectations name the records that now hold the text.

## 3. P2: worth doing soon

### 4. Three edges against the layers, two runtime cycles

The intended direction is engine ← ai ← sim / lib ← ui, with scripts on top. Measured over every import statement between `src` areas (runtime, then type-only):

| From | To |
|---|---|
| engine | lib 0 + 1 type |
| ai | engine 20 + 16t, lib 7 + 1t, analysis 1 + 1t, content 1 + 1t |
| lib | engine 74 + 75t, ai 12 + 7t, analysis 7 + 9t, content 10 + 1t, sim 2 + 4t, data 3 + 1t, net 1, **ui 1** |
| sim | ai 13 + 7t, engine 3 + 7t, lib 11 + 4t, analysis 1 |
| net | engine 5 + 9t, lib 11 + 3t |
| ui | lib 415 + 79t, engine 37 + 39t, ai 24 + 6t, data 32 + 6t, content 17 + 1t, net 16, sim 11 + 8t, analysis 2 + 7t |

Against the direction:
- **`lib → ui`, runtime:** `src/lib/practiceSession.ts:9` imports `HumanAgent` from `src/ui/HumanAgent.ts`. `HumanAgent` (51 lines) has no DOM in it; it belongs in `src/lib`.
- **`engine → lib`, type only:** `src/engine/deck.ts` imports a type from `src/lib/playFormat.ts`. Harmless at run time, but the engine should own the types it takes.
- **`lib → ai`, 12 runtime imports** (for example `coachGrading → ai/coach`, `deckLab → ai/breeder`, `tournament → ai/tiers`, `watchGame → ai/reviewer`). `src/lib` is two layers at once: pure helpers that `ai` uses (7 imports the other way) and application logic that drives the bots. No file-level cycle comes of it today, but it is why `src/lib` has 141 files at its top level.

Runtime cycles (strongly connected sets of runtime imports in `src`; type-only imports left out):
- **The engine and its card scripts, 12 files:** `engine.ts` imports `scripts/index.ts`, and `scripts/helpers.ts` and `scripts/yellow.ts` import `other` back from `../engine` (which only re-exports it from `game/common.ts`). Importing it from `../game/common` breaks the cycle with no change to any game.
- **`src/lib/evidence.ts` ↔ `src/lib/groupSequential.ts`:** `groupSequential` imports `normalQuantile` from `evidence`. Moving `normalQuantile` into its own small module breaks it. Editing `evidence.ts` restarts the game cache once (its type is imported by `runManifest.ts`), and nothing else.

The Game facade is healthy: `engine.ts` is 990 lines, of which 85 calls hand over to `src/engine/game/*` as CLAUDE.md describes.

### 5. Small helpers copied many times

Identical or equivalent function bodies, measured across files:

| Helper | Copies | Where |
|---|---|---|
| `isObj` (a plain object, not an array) | 25, five spellings of the same test | `ai/packageEffect`, `ai/packageLift`, `lib/boardSettings`, `lib/changeLedger`, `lib/clips/clip`, `lib/deckImport`, `lib/gameRecord/simFile`, `lib/importedGames`, … |
| localStorage or null | 7 identical | `lib/boardSettings` (`localStore`), `lib/multiDay`, `lib/tutorialProgress`, `net/corr`, `net/session`, `ui/components/board/prefs`, `ui/useSiteConfig` |
| `σ` (the logistic) | 9 identical | `lib/anchoredRating`, `forecast`, `forPeople`, `h2hModel`, `luck`, `ratingModel`, `seriesPlan`, `scripts/evidence-build`, `scripts/ratings` |
| `isNum` / `isInt` / `isStr` | 5 / 4 / 3 identical | `lib/coachedReplay`, `gameReviewStore`, `savedGames`, `teamRecord`, `net/corrStore`, `net/hostGame`, … |
| base64url to and from bytes | 3 and 2 | `lib/profileShare`, `net/packet`, `net/webrtc` |
| `seededRandom` | 2 identical | `lib/kb/eval`, `lib/ratingModel` |

Names reused with different bodies are not a problem in themselves (`pct` has 23 definitions and 15 bodies: each formats its own figure), and some copies are on purpose:
- `src/lib/rateInterval.ts` writes the Wilson interval out again so `src/analysis/decisions.ts` and the game cache's code hash stay untouched;
- `scripts/series-push.mjs` and `scripts/deck-import-push.mjs` are deliberately self-contained (Node alone, no repository code on the machine with the write token).

**Why it matters.** The validators guard untrusted input (shared profiles, saves, imports, online messages). Twenty-five copies of one check are twenty-five places for a later fix to miss.

**Fix (behaviour identical).** One `src/lib/guards.ts` (`isObj`, `isNum`, `isInt`, `isStr`), one storage getter, one `σ` (from `ratingModel.ts`), one base64url module. Keep the intended copies, with a comment saying why where there is none.

### 6. Dead and needless exports, with no guard

Of 5,583 exports of `src`, `scripts` and `tools` (counting each file's own, not re-exports):
- **27 are dead:** no file imports them and their own file does not use them. 18 are in `src/lib`. The list is in the appendix; each was checked by a whole-word search of the repository.
- **922 are exported but used only in their own file.** The `export` keyword is not needed. TypeScript's `noUnusedLocals` does not see this.
- **687 are imported only by tests.** Most are fine (tests check internals), but a few are helpers kept alive only by their test: `src/lib/gameRecord/hide.ts` (52 lines) is imported by `tests/game-record-sample.test.ts` alone.
- Of the 4,956 exports in `src`, 1,341 have no importer outside tests, 2,069 exactly one, 1,098 two or three, and 61 more than ten.

**Why it matters.** Dead code is read, kept up to date and searched by every agent that passes. Without a check the count only grows.

**Fix.** Remove the 27 now. Add a small check (a test or a `tools/` script on the compiler's parser, about the script used here) that fails on a new dead export, with an allow list for the rare one kept on purpose. Leave the 922 alone except in files a PR already edits: dropping the keyword everywhere would touch about 300 files for little gain.

### 7. A few very large components and functions, at the hotspots

- 16 functions are over 300 lines and 31 over 200 (of 6,675). The largest:

| Lines | Function | File |
|---|---|---|
| 891 | `Board` | `src/ui/pages/Play.tsx` |
| 879 | `TournamentRunnerPage` | `src/ui/pages/TournamentRunner.tsx` |
| 856 | `playDeal` | `src/lib/gameRecord/sample.ts` |
| 621 | `TunePanel` | `src/ui/pages/DeckLab.tsx` |
| 498 | `AdminPage` | `src/ui/pages/Admin.tsx` |
| 438 | `forge` | `scripts/forge.ts` |
| 406 | `main` | `scripts/season.ts` |
| 392 | `PlayOnline` | `src/ui/pages/PlayOnline.tsx` |
| 387 | `ProfileView` | `src/ui/pages/DeckProfile.tsx` |
| 358 | `runTournament` | `src/lib/tournament.ts` |

- The largest files: `src/ai/heuristic.ts` 2,019, `scripts/evidence-build.ts` 1,983, `src/ui/pages/Play.tsx` 1,548, `src/lib/forecast.ts` 1,370, `src/lib/gameReview.ts` 1,347.
- `Play.tsx` is both the most changed code file (42 commits) and holds the largest function. `heuristic.ts` is second on both counts, but it is the bot: any split there must replay the game corpus exactly, and it is better left until a change needs it.
- The live and multi-day online code run in parallel with modest overlap (`net/session.ts` and `net/corrSession.ts` share 44 non-trivial lines, `PlayOnline.tsx` and `PlayCorr.tsx` 74). Not worth merging now.

**Fix.** Split where a change is already planned, and where the output can be checked byte for byte. The best first case is `scripts/evidence-build.ts`: split by finding kind into a folder; `npm run evidence` must write identical files and `check:data` must pass. `playDeal` (one closure of 856 lines) wants a class or a state object, checked by `tests/game-record-sample.test.ts`; that is a longer job. The React pages are better split when a feature next opens them.

### 8. The first load has no budget, and grows with seasons and decks

- The entry chunk and the chunks it imports statically: 14 chunks, 747 kB raw, **174 kB gzip**. The largest: `index` 81.9 kB gzip, `data` 41.3, `browserLibrary` 22.8, `cards` 14.5.
- `data` is `ratings.json`, `review.json` and `seasons.json`, through `src/data/index.ts`, which Home imports. `seasons.json` is 161 kB as JSON; Season 4's entry alone is 85 kB (its gate and screen records), against 7 to 35 kB for Seasons 1 to 3. Home reads only the seasons' manifests, the last season's date and the leaderboard.
- `browserLibrary` carries every library deck's list, so it grows with each deck the weekly job adds.
- The workers and the site search have budgets (`tools/size-budget.ts`); the first load does not. `tests/home-data.test.tsx` checks which large files Home must not import, not how big the load is.

**Fix.** Add a first-load budget to the build's checks, set a little above today's 174 kB gzip, so growth becomes a decision as it does for the workers. Then give Home a slim seasons view (each season's number, date and manifest, and the leaderboard) and load the full file on the Seasons page only. Behaviour identical; Home's figures do not change.

### 9. Tracked data grows by megabytes a week (the owner's call)

- 2,062 tracked files, 108.7 MB in the working tree; the git pack is 21.5 MB, because JSON compresses well.
- `data/series/`: 15 rating runs, 24.6 MB, all since 2026-11-22 (the largest run 3.8 MB).
- `reports/`: 25.3 MB; `reports/decisions-latest.json` alone is 11.5 MB and is rewritten by every whole-library analysis.
- `public/data/evidence/`: 155 files, 18.2 MB, served with the site; most of them are rewritten whenever ratings or events change (33 commits each).
- `public/tournaments/`: 9.6 MB.

**Why it matters.** Clones, CI checkouts and every agent worktree copy all of it. At the current pace (about 6 MB of runs a week, plus the rewrites) the working tree passes 200 MB in a few months, and each rewrite of an 11 MB report adds to the history for good.

**Fix (the owner's call).** Decide what must be tracked. Options, all serverless: keep `-latest` reports that are only read by Node tools gzipped or out of git (they can be rebuilt); keep only the fields the readers need in each run file; keep per-deck evidence files but stop rewriting the ones whose findings did not change. None of these changes a game.

## 4. P3: later, or the owner's call

### 10. Style

- **Types are strict and kept that way.** 46 matches of `any` in `src` and `scripts` (some of them in comments), 58 `as unknown as`, no `@ts-ignore` or `@ts-expect-error` anywhere, and `npm run lint` reports nothing. Eleven `eslint-disable` lines, each with a reason (`no-control-regex` for input cleaners, `exhaustive-deps` where state changes in place and a version counter says when).
- **Line length is hand-kept and wide.** 7.9% of the lines in `src` and `scripts` are over 120 characters, 1,524 over 200, 281 over 300; the longest code line is 1,076 characters (`scripts/`). The deck notes in `src/content` hold single lines of up to 13,575 characters of prose.
- **Comments carry the history.** 16% of non-blank lines are comments (21% in `src/lib`, 24% in `src/ai`), which is good for a project read mostly by agents. But 533 dates sit in comments across 121 `src` files, and some headers have become logs (the header of `tools/size-budget.ts` is 40 lines of past raises). A dated decision belongs in a doc; the code comment should say what is true now and point there.
- No formatter since 2026-11-18. That is fine while agents keep the style; introducing one now would touch every file and collide with every open PR.

**Fix.** Nothing now. If the owner wants a formatter, run it once in a quiet window, with a print width near today's (about 160).

### 11. Tests

- `tests/` is one flat folder of 283 entries (plus `faq/`). 90 test files read the whole library, so their time grows with each deck; `tests/steadyLibrary.ts` already keeps their facts from breaking on a new deck.
- Every `src` file except 8 is reached by some test. The 8: `App.tsx`, `main.tsx`, `ui/components/MainNav.tsx`, the pages `Arena`, `Cards`, `Credits` and `Meta`, and `content/choomTable.ts`. `MainNav` has its fitting rule tested apart (`src/lib/navFit.ts`); a render smoke test of the four pages would close the rest.
- Of the pure modules in `src/lib`, `src/ai`, `src/engine` and `src/analysis`, 25 are imported by no test directly (all are reached through others). The ones worth a test of their own: `src/lib/workPool.ts` (195 lines: the crash policy both pools share), `src/lib/teamRecord.ts` (355), `src/lib/clips/adapters.ts` (197), `src/lib/botClient.ts` (90).

### 12. The game cache's key shapes the code

The game cache (`scripts/game-cache.ts`) is keyed on a hash of every file the game worker loads. That is right for correctness, but it makes a shared helper costly: editing one restarts the cache. Several modules were placed or copied to stay out of the worker's graph (`rateInterval.ts`, `pairedSplit.ts`, the slim `noteSynergies.ts`). It is a fair trade, but it rewards duplication. Fixing finding 2 shrinks the worker's graph and with it this pressure.

### 13. What works well

- The engine is small (6,562 lines), stable since the first week, and its facade does what CLAUDE.md says.
- Only two runtime cycles in 477 `src` files, both easy to break.
- The entry chunk is guarded and light in code: its static closure is 46 files, 6,989 lines.
- Every script is referenced: of 119 files in `scripts/`, none is unknown to `package.json`, a workflow, a doc, CLAUDE.md or another script (the three `*-boot.mjs` are loaded by name). One-offs live in `scripts/archive/` (14).
- Guards that hold the important invariants are tests, not prose: the game corpus, the import-graph walks (`tests/importGraph.ts`), the size budgets, `check:data`.

## To apply now (piece 2)

Every item keeps behaviour identical: same seeds, same games, the game corpus, the benchmark and the replayed events unchanged, no `SIM_VERSION` bump. Run the affected tests per item and `npm run check:data`.

**Stay out of these files tonight**, which the other agents are building in: the deck builder (`src/ui/components/DeckEditors.tsx`, `CardBrowser.tsx`, `src/ui/pages/Decks.tsx`), the Profile area (`src/ui/pages/Profile.tsx`, `components/ProfileParts.tsx`, `src/lib/profileShare.ts`, the practice log), and where new pages are registered (`src/App.tsx`, `src/lib/siteConfig.ts`, `components/MainNav.tsx`, `src/ui/pages/Home.tsx`). Keep CLAUDE.md edits to a line or two.

In order:
1. **Test time (finding 1).** In the review tests whose assertions are not about the Hard check or the check to the end, pass `hard: 0, toEnd: 0` (and `chance: 0`) to `runGameReview` / `runWinChance`. Build the knowledge pack once per file where a file builds it more than once for the same options (keep the two determinism builds). Then, measured, a shared pack cache across files. Report the ten slowest files before and after, from CI.
2. **Remove the 27 dead exports** (appendix). Skip any in a file another agent has open.
3. **Break the cycles and the `lib → ui` edge (finding 4).** `src/engine/scripts/helpers.ts` and `yellow.ts` import `other` from `../game/common`; `normalQuantile` moves to a small module of its own; `HumanAgent` moves from `src/ui/` to `src/lib/humanAgent.ts`. Run the game corpus, `tests/replay-events.test.ts` and `tests/play-session.test.ts`.
4. **One module for the copied helpers (finding 5):** `src/lib/guards.ts` (`isObj`, `isNum`, `isInt`, `isStr`), one storage getter, one `σ`, one base64url (leave `profileShare.ts` for another night). Check the entry chunk test and the worker budgets after.
5. **An unused-export check (finding 6):** a test that parses the repository and fails on an export no file imports and its own file does not use, with a short allow list. It should take a few seconds, not tens.
6. **Split `scripts/evidence-build.ts` (finding 7)** by finding kind into `scripts/evidence/`. `npm run evidence` must write byte-identical files; `check:data` and `tests/build-evidence.test.ts` must pass.
7. **Optional, last: the card table out of the game workers (finding 2),** with the guard described there, then lower the worker budgets by what was saved. Only if the rest is merged and there is time left for the corpus, the benchmark and a `hard-v1` game before and after.

Left for the owner: `CLAUDE.md` (finding 3), tracked data (finding 9), a formatter (finding 10). Left for later: the first-load budget and the slim seasons view (finding 8, which needs `Home.tsx`), and the large React components (finding 7), best split when a feature next opens them.

## Appendix: the 27 dead exports

No file imports them and their own file does not use them (whole-word search over `src`, `scripts`, `tests` and `tools`, 2026-12-07):

- `scripts/package-effects-run.ts:26` `PACKAGE_EFFECTS_SCRIPT`
- `src/ai/benchmark.ts:108` `askAt`
- `src/ai/coach.ts:718` `FINE_VERDICTS`
- `src/lib/changeLedger.ts:109` `LEDGER_BOTS`
- `src/lib/cutRanking.ts:401` `addText`
- `src/lib/deckSearch.ts:37` `depthProblems`
- `src/lib/eventPlaces.ts:42` `NOT_COUNTED_WORDS`
- `src/lib/evidenceView.ts:363` `screenCurseOf`
- `src/lib/findingWords.ts:339` `gamesWords`
- `src/lib/findings.ts:33` `FINDING_KINDS`
- `src/lib/findings.ts:396` `expectedByChance`
- `src/lib/forecast.ts:1326` `ratingPrediction`
- `src/lib/hiddenDecks.ts:65` `isHidden`
- `src/lib/kb/build/prose.ts:141` `docId`
- `src/lib/kb/names.ts:93` `deckShortNames` (the function; the tuning switch of the same name in `kb/search.ts` is a different thing and stays)
- `src/lib/multiDay.ts:58` `newBotEntry`
- `src/lib/outsideMeta.ts:22` `RAW_FILE`
- `src/lib/playedEvent.ts:53` `isPlayedEvent`
- `src/lib/playedEvent.ts:369` `byYou`
- `src/lib/simTier.ts:170` `simTierRank`
- `src/lib/tournament.ts:754` `isStandardEvent`
- `src/net/view.ts:33` `isHiddenUid`
- `src/net/view.ts:288` `emptyView`
- `src/net/webrtc.ts:178` `trimSdp`
- `src/sim/practiceReview.ts:94` `conceding`
- `src/ui/components/board/useNarrow.ts:9` `COMPACT_QUERY` (a comment in `board/layout.ts` names it; keep the query text in that comment if the constant goes)
- `src/ui/components/evidence/parts.tsx:36` `FlagChips`

Before removing one, read it: a few may be documentation of a rule (`NOT_COUNTED_WORDS`, `FINDING_KINDS`) that a doc or a test should then cite another way.

## Second review

A second reader (an agent, piece 3 of the overnight list) checked main at `1fe2201`, after PRs #3 to #9 and #11 had merged, against the code itself. PR #10 (a deck review) was still open and was not read.

**How it was done.**
- The first review's scripts (the import graph and the duplicated bodies, on the compiler's parser) were run again on main.
- Test time: the per-file durations of the two CI runs of `pages.yml` on either side of #8 (run 47772615387, after #11; run 47774491738, after #8).
- A production build (`npx vite build`) for the first load and the worker sizes.
- Each feature PR's diff read whole, and the files that several PRs touched (`src/lib/siteConfig.ts`, `src/App.tsx`, `public/site-config.json`, `docs/SITE_CONFIG.md`, `CLAUDE.md`) read on main.

### What landed

| Item of "To apply now" | Status | Measured on main |
|---|---|---|
| 1. Test time | Landed (#8) | CI's vitest 494 → 294 s; the step 8.3 → 4.9 min; the whole check job 12.0 → 7.8 min. Summed per-file time 1,140 → 660 s. `replay-bot-answers` 61.7 → 5.8 s, `game-review-replay` 64.0 → 16.1, `kb-text` 24.8 → 5.7, `kb-eval` 20.2 → 4.2 |
| 2. Dead exports | Landed (#9) | 0 dead (was 27); the graph script and the new test agree |
| 3. Cycles and the `lib → ui` edge | Landed (#9) | 0 runtime cycles in `src` (was 2); no `lib → ui` import. Left, as planned: the type-only `engine/deck.ts → lib/playFormat.ts` |
| 4. Copied helpers | Mostly (#9), finished here | See below |
| 5. Unused-export check | Landed (#9) | `tests/unused-exports.test.ts`, 3.5 s in CI |
| 6. Split of `scripts/evidence-build.ts` | Landed (#11) | 10 files under `scripts/evidence/`, the largest 436 lines; the old file re-exports them. The PR shows byte-identical output (155 files) |
| 7. Card table out of the game workers | Not done | Worker sizes unchanged: game 350.1 of 370 kB, coach 367.4 of 385, review 379.6 of 390, recordReview 413.2 of 429 |

Behaviour: the game corpus, the benchmark, the replayed events and the event pins are in the suite, and both CI runs passed them unchanged.

**The copied helpers.** After #9, `isObj` was still written out in four places: `matchJournal.ts` (merged in parallel), `profileShare.ts` and `siteConfig.ts` (other agents' files that night), and `net/packet.ts` under the name `isPlain`, beside an import of `isObj` from `guards.ts`. A storage getter was still inline in `net/corrStore.ts`. All five bodies are the same test as the shared one, so this PR folds them in. Left on purpose, each a different function or a rule: `forPeople.ts`'s σ (the module must import nothing, its test checks), the guarded σ inside `logistic.ts`, `teamRecord.ts`'s σ(d/100), `copyState.ts`'s `isPlainObject` (it also checks the constructor), and `profileShare.ts`'s base64url (its decoder pads and returns null on bad input).

**The unused-export check.** It works and is cheap. Two gaps, both small: it counts a name's uses in its own file by a whole-word search of the text, so a dead export named in a comment of its own file passes; and it does not read `.mjs` / `.js` files.

**The kb tests are still the slowest.** Of the 660 s, the five slowest kb files take 220 s: `kb-site` 61.9, `kb-synonyms` 50.5, `kb-dense` 42.3, `kb-site-flow` 39.1, `kb-cli` 27.0. `kb-dense` and `kb-cli` spawn the CLI, which builds its own pack in `.cache/kb/` and does not read the shared test build.

### What the night cost

- **The first load:** 174 → 175 kB gzip, 14 → 17 chunks. The three new chunks are `guards.ts`, `browserStorage.ts` and `dataStamp.ts`, 0.1 to 0.6 kB gzip each: a module shared by the entry and a lazy chunk becomes a chunk of its own. Three more requests on a first visit, about 1 kB. Harmless now, but every small shared helper will do the same.
- **`CLAUDE.md`:** 191.9 → 199.5 kB in one night (the four feature bullets are 6.5 kB of it).
- **Exports:** 5,583 → 5,776; exported but used only in their own file 922 → 953. The check keeps the dead count at 0; nothing keeps the unneeded `export` keyword down.
- **The entry chunk's static closure:** 46 → 48 files, the two new ones being the shared helpers. None of the four new pages is in it.

### The four new features

All four keep the project's shape: pure logic in `src/lib/`, a lazy page or section, a feature flag (on by default), a CLAUDE.md bullet and their own tests (each well under a second in CI). Their functions are small: the largest is `SideboardTool`, 172 lines.

- **Meta overlay (#4).** Pure `metaOverlay.ts`; the section loads lazily from Power ratings only. Honest words: the best list's rating is shown beside the median, because the best of several noisy figures reads high, and the Showdown counts carry their own precision (about ±13 points on 38 lists). Outside figures are never mixed into ours.
- **Match journal (#5).** A strict reader (`readJournal`: caps, `cleanText`, unknown card ids kept apart and counted nowhere, a newer schema refused). Opponents' names stay in the browser and are left out of an export unless asked. Players' text is shown as text; cards are linked by id. The summary gives counts only and says why.
- **Card search (#6).** It removed more duplication than it added: the Cards page and the deck editor now share one filter (`cardFilter.ts`), and the Cards page is now reached by a test.
- **Sideboard guide (#7).** The data is a tracked file written by `scripts/build-sideboard.ts` and checked by `check:data`; reports of another simulator version are left out with a reason. Only held-out figures are shown, and the words say "could not tell" and "estimate" (close or loose) where they should. Today it rests on 8 runs, so most answers are estimates, and the page says so.

**Duplication between them, and with older code** (none fixed here: each fix changes a behaviour or a name):
- **Two models of "the opponent's Legends".** The journal keeps the Legends seen in each round; the guide takes the Legends seen as its question. Each has its own Legend picker (`LegendPicker` in `JournalParts.tsx`, plain selects in `Sideboard.tsx`), and nothing links a journal round to the guide.
- **A third key for a Legend trio.** `trioKey` is exported by both `sideboardAdvice.ts` (any list of Legends) and `outsideMeta.ts` (a trio, null unless all three matched), beside `outsideMeta.ts`'s `legendsKey`. One idea, two signatures under one name.
- **Card-name search and folding.** The journal's `cardMatches` is a plain substring search; #6's `foldText` folds accents and marks, and is nearly `nameKey` in `cardNameKey.ts`. Six functions now fold text with `normalize('NFKD')`.
- **Small copies in the guide.** `canonicalBot` restates `ledgerBot` / `impactBot`; `isBuild` is `isTournamentBuild` without its `custom:` exemption; `median` is copied again in `metaOverlay.ts` (7 definitions, 5 bodies).
- `loadJournal` tells a newer schema by matching the refusal's text (`/newer version/`). A flag on the read result would not break when the sentence is reworded.

### Merge damage

None found.
- `FEATURES` holds `metaOverlay`, `sideboardGuide` and `matchJournal` once each, with one `FEATURE_INFO` entry each. The Tournaments tab's pages, `PAGE_LABEL` and `PAGE_FEATURES` name `sideboard` and `journal` once each.
- `App.tsx` has each route once, and `journal` in `NESTED`.
- `docs/SITE_CONFIG.md` has one row per feature, and its nav line names both pages.
- `CLAUDE.md` has each feature bullet once, and the one-line edits of #8, #9 and #11 are all there.
- Two cosmetic differences, left alone: `public/site-config.json` lists `sideboard` but not `journal` (the parser appends a page the file leaves out, so the journal shows last in its tab, as by default), and the features table in `docs/SITE_CONFIG.md` is not in the order of `FEATURES`.

### Fixed in this PR (behaviour identical)
- `isObj` from `guards.ts` in `matchJournal.ts`, `profileShare.ts` and `siteConfig.ts`; `net/packet.ts`'s `isPlain` replaced by the `isObj` it already imported.
- `net/corrStore.ts` takes `localStorageOrNull()` from `browserStorage.ts`.
- `tests/shared-helpers.test.ts` pins the shared helpers (`guards`, `sigmoid`, `normalQuantile`, `localStorageOrNull`, base64url). No test imported them directly, so a change to one would have shown only through its readers.

### Direction

Better than this morning. CI takes about two thirds of its time, the import graph has no cycle and no edge against the layers, there is no dead export and a test keeps it so, untrusted input goes through one set of guards, and the largest script is in ten files. The four features came in well shaped and cheap to test. What did not change is the growth: the workers still carry the card table, `CLAUDE.md` grew 4% in a night, the first load still has no budget, and the kb tests still grow with the library.

### For next time, ranked
1. **The card table out of the game workers** (finding 2, item 7 above). The budgets have not moved, and the weekly import will use the room.
2. **The kb tests.** Let `kb-dense` and `kb-cli` start the CLI on a pack built once (seed `.cache/kb/` from the shared test build, or point the CLI at it), and compare `kb-site`'s determinism build against the shared build instead of building twice. Measure first; about 220 s are at stake.
3. **`CLAUDE.md` as a short index** (finding 3, the owner's call). It is now 199.5 kB.
4. **A first-load budget** (finding 8), set just above today's 175 kB gzip, then the slim seasons view.
5. **One opponent model.** One Legend picker for the journal and the guide, one trio key in `src/lib`, and a link from a journal round to the guide with its Legends filled in.
6. **One text fold for card names** (`cardNameKey.ts`) for the card filter and the journal's search; `ledgerBot` in place of `canonicalBot`; `isTournamentBuild` in the guide, after deciding the `custom:` case.
7. **The unused-export check:** strip comments before counting a name's own uses, and read `.mjs` files.
8. **The tiny shared chunks:** if more helpers follow `guards.ts`, keep the small pure ones in one module, or tell the bundler to keep them in the entry chunk, and measure.
