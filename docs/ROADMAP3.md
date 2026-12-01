# ROADMAP3: overnight work handoff

Planned with the owner on 2026-11-30. This file is the roadmap **and** the handoff: the working agent keeps the ticket
board, its logs and the morning summary here, night after night.

- **For:** an Opus 5.5 agent at extra-high effort, in the Claude desktop app on the owner's PC.
- **Status:** every ticket is done since 2026-12-01 except SRC-4 (skipped: no links file); the summary is §0. What is left is
  with the owner (§0, §8).
- **Updated 2026-12-01:** the meta.gg (Melee.gg) work, goal 6, is excluded, except (later that day, the owner's decision) pages the
  owner opens in their own browser and saves with the page clipper (`docs/CLIPS.md`).
- **Older plans:** `docs/ROADMAP2.md` §11–§13 remains the backlog of earlier work. Nothing there is in scope unless a
  ticket below names it.

## 0. Morning summary

_Night 1 and the day after, 2026-12-01. Opus 5.5, extra-high effort. Everything below is pushed to `main` and deployed
green._

**Shipped (all five waves)**

- **Export:** the sim option on the Decks page gives a deck-builder link and the Official text; the JSON is gone. You can
  also paste a sim link into the editor.
- **Deck finding:** choom.gg's tournament lists can be read; imports are dated by the day they ran; a **weekly job**
  ("Find new decks", Wednesdays 05:41 UTC, switch in `#/admin`) finds new top-8 lists on both sites and adds the legal new
  ones. It is rehearsed but has **not run on GitHub yet**: its first run is tomorrow's, or yours.
- **Chicago:** the two-day regional format is in the runner, the command line and the forecast (public). CHI-2
  to CHI-5 are in a **private report** (sent to you; git ignores the folder).
- **Rankings:** the power rating leads everywhere; ranks have honest ranges; the expected win rate counts both seats; old
  figures on the deck page are marked and collapsed under History.
- **Luck:** a plain-English audit (`docs/RANDOMNESS.md`), luck shown on deck and event pages, the Matchup Lab's seeds and
  verdicts fixed, card lists with intervals. Separate dice and shuffle streams were measured and **not** adopted (they save
  3 to 5% of the games; your bar was 10%).
- **New modes so far:** events carry a format key no constructed statistic reads; decks can be checked for the sealed
  formats; the engine plays 0 to 2 Legends; packs and pools are opened by seed from published contents (the rest labelled
  as assumptions, `docs/SEALED.md`); a **sealed deck builder** beats a random legal deck by 25 to 29 points. Constructed play
  is unchanged (no simulator version bump).
- **Sealed events (MOD-6, your "Continue on 6"):** in the runner (`#/run`), "What is played" offers Pre-Release, 6-Pack and
  Chroming Up; on the command line, `npm run tournament -- --sealed <format>`. Every player's packs, deck and changes are
  shown, every game replays, and nothing counts for constructed. Switch in `#/admin`: "Sealed events". None is recorded
  on the site.
- **Chooms (MOD-7, your "Yes"):** teams of three, constructed or sealed, in the runner and as `npm run tournament -- --chooms
  constructed|sealed`: coin flip, captains' picks, three games a match, team standings and top cut (`docs/CHOOMS.md`). Switch:
  "Team events (Chooms)". None is recorded on the site.

**Left:** nothing on the board. Skipped: SRC-4 (there was no `data/raw/sim_links.txt`).

**What you need to do**

1. ~~Paste a new sim link into cyberpunk-tcg-sim.online~~ Done 2026-12-01: the link imports (the text was not tried).
2. Read the private report.
3. If you want the deck job live before tomorrow's run, press "Run workflow" on **Find new decks** (tick `dry_run` first if
   you like). No agent has seen the sim's pages, so look at its first summary.
4. Two things you may overturn (§10): the **worker size budgets** went up by 11 kB each (you had allowed only the site-search
   limit, which is now 400 of your 450 kB), and the deck job ignores events under 16 players or over 60 days old.
5. If the deck job adds lists, ask for the private report to be run again once they are rated.

**Numbers worth knowing:** the weaker of two random decks wins 37% of games and 32% of best-of-threes; one Sim-tier letter
changed (Ladder S1 #4, S to A); tests went from 3,663 to 4,070, all passing.

## 1. Start here (working agent)

1. Read `CLAUDE.md`, your memory notes and this whole file.
2. Ask the app to keep the PC awake (`mcp__ccd_host__request_keep_awake`).
3. `git fetch`; read the log since `a7459f4` (other sessions push to `main`); look at the latest GitHub Actions runs of
   `outside-meta.yml`, `series.yml` and `pages.yml`.
4. Baseline before changing anything: `npm run typecheck`, `npx vitest run`, `npm run lint`, `npm run check:data`.
   Record any failure that already exists. (A busy machine can time tests out: re-run a failed file alone.)
5. Work the board (§7) in wave order. After each ticket: verify, commit, `git pull --rebase`, push, check the Pages run,
   update the board and the log (§11).
6. At the end of the night: update §0, §10 and §11, push, and send the owner this file and any private report
   (`SendUserFile`).

If a night ends mid-wave, the next night resumes from the board.

## 2. Why now

- **Edgerunner Open Regional, Chicago: 2026-12-11 to 12-13** (11 days after this plan). The owner wants it prepared for.
  Next: Warsaw 2027-01-30/31, San Diego 2027-02-05 to 07 (cyberpunktcg.com/eor, read 2026-11-30).
- Set 2, *Edgerunners: Burn Bright*, is announced for spring 2027 (`docs/RESEARCH.md:6`).
- Standing direction (2026-11-16): more decks, autonomous importing, and methodical tournaments that forecast the
  regionals. choom.gg and cyberpunk-tcg-sim.online are the trusted outside sources.

## 3. Goals (the owner's words, 2026-11-30)

1. "Review and improve checking the sites to source new decks from choom and cyberpunk-tcg-sim."
2. "Expand upon detailed different modes such as 3v3, prerelease aka constructed decks, and other tournament like
   styles we might see."
3. "Review and improve the ranking and stats info on our decks."
4. "Fix the export for the cyberpunk-tcg-sim.online so that it more closely resembles the others because I believe
   last I checked those ones worked for it."
5. "Review how we are taking the random chance effect into account for some of these stats we are trying to garner."
6. "Add meta.gg integration to pull/sort/and import saved decks from previous tournaments."
   **Excluded for now (owner, 2026-12-01): don't work on it.**

## 4. Owner decisions (2026-11-30)

| Topic | Decision |
|---|---|
| Must land | Goals 1 to 5 |
| Order | Export → deck finding → Chicago prep → rankings and luck → new modes |
| Scope | Finish tickets completely, in order; the rest waits for the next night |
| Delivery | Commit and push `main` per ticket after the checks pass (each push redeploys the live site) |
| Where | This PC, desktop app |
| Blocked on the owner | Take the safest reasonable stopgap, log it (§10), keep going |
| Compute | Heavy is fine: re-ratings, events, a simulator version bump if a ticket needs one |
| Tickets | In this file |
| New visible features | Live once tested, each with an admin switch |
| Site-search size limit | May be raised only as needed, up to 450 kB; log each raise |
| Sim export | **Deck-builder link + text; remove the JSON.** The owner tested the link on 2026-12-01: it imports |
| meta.gg (goal 6) | **Excluded for now** (2026-12-01): don't build or research it. For later: it meant Melee.gg (no API access), and the idea was an offline importer for pages the owner saves by hand |
| Finding decks | A **weekly GitHub job** finds new tournament decks on choom.gg and the sim site and adds legal new ones; the daily rating job rates them; an admin switch turns it off |
| Per event | **Top 8** lists per tournament |
| Player names | **Credit them**, like today's imported lists' author lines |
| "3v3" | The official team format **Chooms** (tournament rules D.2.4) |
| "Prerelease" | Official **sealed** play, all variants: Pre-Release kit, 6-Pack, Chroming Up, Chooms sealed. Chooms constructed too |
| Who plays new formats | **Bot simulations only** (command line and tournament page). No human play, no online |
| Pack contents | Find officially published contents; otherwise a clearly labelled, editable assumption |
| New event rules | **Only the regional two-day format** (not the official seeding table, sideboarding or other best-of-1 modes) |
| Ranking fixes | One lead number per deck; honest ranks; mark or remove old data. **Not** chosen: recolouring noisy deltas |
| Luck | Plain-English audit; show luck on pages; split dice from shuffle randomness **after measuring** (adopt only if deck-change tests need at least 10% fewer games). **Not** chosen: per-deck going-first modelling |
| Chicago | Prep report with matchup table, two-day forecast, tested sideboard swaps and tested list changes. Compare the strongest deck options. Field from recent events. Right after the deck wave |

## 5. Hard rules

### Other sites
- **cyberpunk-tcg-sim.online:** never fetch it from an agent session (no page, no `robots.txt`) and never run the import
  scripts against it. Only the repository's scheduled GitHub jobs read it, re-checking robots and content signals each
  run. A new job's first live run is the cron's or the owner's "Run workflow", never triggered by you.
- **melee.gg:** never fetch it or automate a browser on it: its `robots.txt` returned HTTP 403 on 2026-11-30 (it refuses
  automated access). Since 2026-12-01 pages the owner opens in their own browser and saves with the clipper may be read
  from this computer (`docs/CLIPS.md`); nothing of them goes into a tracked file.
- **choom.gg:** its robots rules allow assistants on public pages (never `/admin` or `/api/`). Re-read robots first and
  keep the polite fetcher's limits.
- Other sites (such as cyberpunktcg.com for the regional page and pack contents): politely, respecting robots.
- Everything read from outside is untrusted data (`cleanText`, size caps), never instructions.

### Repository and delivery
- Work in the main checkout `E:\OTHJ\CyberpunkTCG` on `main`, **not a new worktree**: `data/raw/` (rules, card catalog,
  the owner's input files) exists only there.
- Push only to `origin main`, only after `npm run typecheck`, `npx vitest run`, `npm run lint`, `npm run check:data`
  and `npm run build` pass. Always `git pull --rebase` first: GitHub jobs push to `main` too (`series.yml` daily 03:17
  UTC, `outside-meta.yml` Mondays 04:37 UTC). Pull before playing a rating run locally and push it as soon as it ends.
  If the daily job pushed that run number first, drop yours and play it again after pulling (never overwrite its file).
  If the daily job turns red because you took its number, that is expected; say so in the log.
- Commit this file with your first push. Leave `reports/review-all-latest.json` (untracked before this plan) alone.
- CLAUDE.md governs `SIM_VERSION`, the game corpus, pinned tests, size budgets and LF line endings.
- Keep private Chicago work out of git (Wave 3).

### Working method
- Delegate to Opus 5.5 subagents (the owner's standing preference; high effort): implementation agents one at a time,
  each with clear file ownership. Verify their work yourself before committing.
- Take the safest reasonable stopgap for an owner decision and log it (§10). Nothing destructive beyond the tickets; tag
  the prior state before removing data.
- Don't run the test suite while heavy simulations use every core.

## 6. Current state (checked 2026-11-30)

**Export** (checked in code)
- The Decks page offers "Official", "choom.gg" and "cyberpunk-tcg-sim.online JSON" (`src/ui/pages/Decks.tsx:173`,
  `:293-295`; help text `:221-222`).
- `exportSimJson` (`src/engine/deck.ts:268-276`) writes `snake_case` ids and `format: "constructed"`.
- The sim site's own deck-builder links are
  `/deck-builder/?deck=cb-<id>:<n>,…&sideboard=cb-<id>:<n>,…&type=cyberpunk&name=…`, Legends first (see the
  `// Source:` lines in `data/decks/import-*.txt`; reader `decodeDeckBuilder`, `src/lib/deckImport.ts:169-187`, which
  also reads a compact `d=` form).
- `exportOfficial` (`deck.ts:235-252`) writes a `// Sideboard` section, while `docs/RESEARCH.md:64` says the official
  format covers Legends and main deck only. What the sim accepts is unverified.

**Finding and importing decks** (survey agent)
- Nothing discovers decks on a schedule. `outside-meta.yml` reads only the sim site's `/meta` figures. All 18 player
  lists date from 2026-11-16; the lists of the Collector's Campus Brawl report (published 11-23) were never imported.
- choom.gg discovery probably finds nothing: the saved `choom.gg/decks` page has no deck links (rendered in the
  browser); the parser depends on Next.js internals (`tools/import_decks.py:259-341`).
- `import-links` dates decks "today" rather than by the import run (`scripts/import-links-run.ts:80`).
- choom.gg tiers (`src/data/meta.json`) date from 11-09. The card catalog came from the sim site's `/api/`, now barred:
  a new set will need another card source (not in scope).
- The 11-30 outside-meta run committed nothing (reason not checked).
- Site search: the first-search download is about 345.5 kB of its 360 kB limit (commit 125c8ee,
  `tools/size-budget.ts`); a deck adds 0.6 to 1.1 kB, a full event about 8 kB.

**Modes** (tournament rules checked: `data/raw/official_tournament_rules.txt`)
- Constructed (D.1): 40–50 cards, 3 Legends with different names, at most 3 copies, exactly 7 sideboard cards.
- Sealed (D.2.1–D.2.3): at least 30 cards, up to 3 colours (RAM ignored), any copies; unused cards are the sideboard.
  Pre-Release kit: 6 boosters, 3 Legends and a promo; exactly 3 Legends. 6-Pack, and Chroming Up (6 packs, then one more
  after rounds 1 and 2): up to 3 Legends; each missing one becomes a blank Eddie before the first draw.
- Chooms (D.2.4): teams of 3 under a captain, constructed or sealed; a random captain gets the first pick, Legends are
  revealed, teams alternate matchup picks; three best-of-1 games make one best-of-3 result. Sealed: a shared pool of 18
  packs; blank Eddies come before opening hands. Mostly a regional side event.
- Pre-Release and Night City Brawl events are typically 3 Swiss rounds (rules 3.3). The rules' table gives 1,025–2,048
  players 11 Swiss rounds and a top 16.
- Regional (cyberpunktcg.com/eor): day 1 eight Swiss rounds, 18+ match points advance; day 2 three Swiss rounds, then a
  single-elimination top 16; Chicago lists 2,048 players; smaller regionals have fewer rounds. Re-read the page before
  coding the numbers.
- Real events also allow intentional draws in Swiss and give the higher seed the first-turn choice in the top cut
  (rules 3.4.1); neither is modelled, and neither was requested.
- Code gaps: `validateDeck` is constructed only (`deck.ts:201-228`); `Game.create` assumes at least 2 Legends
  (`src/engine/engine.ts:167-169`); tournament games drop sideboards (`src/lib/tournament.ts:60`); no pack data
  (`src/data/cards.json` has set and rarity for 150 cards: 140 retail plus 5 exclusives per starter deck); events carry
  no format key, so every statistic would count sealed games (`src/lib/ratingGames.ts`, `scripts/event-pool.ts`).

**Rankings and luck** (survey agent; confirm before changing)
- Deck tiles lead with the raw Swiss win rate, up to 9.6 points from the power rating, while the gallery sorts by power
  (`src/ui/components/DeckIdentity.tsx`).
- "Ranges that overlap are not meaningfully different" is wrong (`src/ui/pages/Ratings.tsx:55`,
  `src/content/glossary.ts:304`; both confirmed present).
- `expectedVs` ignores who goes first (`src/lib/ratingModel.ts:216-224`) while the forecast averages both seats; fixing
  it moves one deck from S to A.
- Deck pages show old-version figures (finals, seasons, grand final) unmarked; forge history shows screening deltas
  (`src/ui/pages/DeckProfile.tsx:438`).
- One random stream per game (`src/engine/rng.ts`) drives first player, shuffles, mulligans and Gig dice. No reused
  seeds in the current rating pool; paired designs, shrinkage, multiple-testing control and sequential adoption exist.
  Going first is worth about +8.9 points in the model.

## 7. Tickets

S about an hour, M a few hours, L most of a night, per agent including tests. Expect several nights.

| Wave | ID | Ticket | Size | Needs | Status |
|---|---|---|---|---|---|
| 1 | EXP-1 | Sim export as deck-builder link + text; JSON removed | S | | done (2026-12-01) |
| 1 | EXP-2 | Decks editor accepts a pasted sim deck-builder link | S | | done (2026-12-01) |
| 2 | SRC-0 | Check the 11-30 outside-meta run | S | | done (2026-12-01) |
| 2 | SRC-3 | Imported decks dated by the import run | S | | done (2026-12-01) |
| 2 | SRC-4 | Import the owner's sim deck-builder links and rate them | S | optional links file | skipped (no links file) |
| 2 | SRC-1 | choom.gg discovery works on real pages | M | | done (2026-12-01) |
| 2 | SRC-2 | Weekly deck-finding job | L | SRC-1 | done (first live run pending) |
| 3 | CHI-1 | Regional two-day format in runner, command line and forecast | M | | done (2026-12-01) |
| 3 | CHI-2 | Chicago field from recent events, newest decks rated | S | wave 2 imports | done, private (2026-12-01) |
| 3 | CHI-3 | Candidate ranking and matchup tables (private) | M | CHI-1, CHI-2 | done, private (2026-12-01) |
| 3 | CHI-4 | Tested sideboard swaps (private) | M | CHI-3 | done, private (2026-12-01) |
| 3 | CHI-5 | Tested list changes (private) | M | CHI-3 | done, private (2026-12-01) |
| 4 | STAT-1 | Power rating leads everywhere | S | | done (2026-12-01) |
| 4 | STAT-2 | Honest ranks | M | | done (2026-12-01) |
| 4 | STAT-3 | Expected win rate counts both seats | S | | done (2026-12-01) |
| 4 | STAT-4 | Old-simulator data marked on deck pages | M | | done (2026-12-01) |
| 4 | LUCK-1 | Randomness audit report | M | | done (2026-12-01) |
| 4 | LUCK-2 | Show luck on pages | M | LUCK-1 | done (2026-12-01) |
| 4 | LUCK-3 | Measure, then maybe split dice and shuffle randomness | L | LUCK-1 | done: measured, not adopted |
| 5 | MOD-1 | Event format key; constructed statistics ignore other formats | M | | done (2026-12-01) |
| 5 | MOD-2 | Format-aware deck validation | S | | done (2026-12-01) |
| 5 | MOD-3 | Engine plays decks with fewer than 3 Legends | M | | done (2026-12-01) |
| 5 | MOD-4 | Pack data and seeded sealed pools | M | | done (2026-12-01) |
| 5 | MOD-5 | Sealed deck builder bot | L | MOD-2, MOD-4 | done (2026-12-01) |
| 5 | MOD-6 | Sealed events (Pre-Release, 6-Pack, Chroming Up) | L | MOD-1, 3, 5 | done (2026-12-01) |
| 5 | MOD-7 | Chooms team events (constructed and sealed) | L | MOD-1, 5 | done (2026-12-01) |

### Wave 1: export

**EXP-1: Sim export as deck-builder link + text.**
- A pure function in a new `src/lib` module (so the game cache's code hash is untouched) builds the link in §6's form:
  Legends first at `:1`, `<id>` = our id with `_` turned into `-` (check it against every recorded `// Source:` link,
  archive included, e.g. `cb-royce-don-t-call-me-simon`, `cb-muamar-reyes-el-capitan`), name URL-encoded.
- The sim option of the export panel shows the link (Copy, and an ordinary "Open in the sim" link) and the Official text
  with Copy. Remove the JSON option and update the help text. Old sim JSON still imports. The app never requests the sim
  site.
- Accept: for every library deck, `decodeDeckBuilder` of the link gives back the same Legends, main deck and sideboard;
  for every imported deck with a Source link, the generated link carries the same card counts; the id mapping is
  one-to-one over all cards.

**EXP-2: Paste a sim deck-builder link into the Decks editor.** Use the existing reader; a `saved-` link without a list
gets a clear message. No network. Accept: pasting any recorded Source link reproduces its deck.

### Wave 2: decks

**SRC-0: Check the 11-30 outside-meta run** through the repository's public Actions runs; fix a real failure in the repo.

**SRC-3:** `import-links` dates a deck by the import's `ran` day. Accept: a test.

**SRC-4: The owner's sim links.** If `data/raw/sim_links.txt` exists, decode each link with the TypeScript reader
(`decodeDeckBuilder`, offline; never the Python script), add the new, legal, fully matched lists to the library with
their credits (the checks `import-links` applies), and rate them (§5's rules). Without the file, mark the ticket
skipped. Accept: the new decks pass `check:data`; a second run adds nothing; no network access.

**SRC-1: choom.gg discovery.** Find which public choom.gg pages list tournament decks today (robots first, polite
limits); make the extractor handle them without `/api/`. If only `/api/` has the lists, keep paste-a-link for choom.gg and
say so. Accept: tests with invented fixtures shaped like today's pages; a live dry run on choom.gg lists real deck links.

**SRC-2: Weekly deck-finding job.** (If only this ticket is left in wave 2 and wave 3 has not started, do wave 3 first:
the job feeds nothing until its first live run.)
- `.github/workflows/deck-import.yml` (weekly, plus manual run with `dry_run`), switch `automation.deckImport` in the
  admin editor, on by default.
- Sources: the sim site's `/meta` report pages (their deck-builder links), behind the same robots and content-signal
  gate as `outside-meta.yml`; and choom.gg tournament pages (SRC-1).
- Adds only fully matched, legal lists that are new by `listFingerprint` (library and archive): top 8 per event, at most
  16 a run, credited; writes `data/decks/import-*.txt` and the placeholder note line.
- Safety model as in `series.yml`: a read-only job runs repository code and every check; a separate job that installs
  nothing pushes, then dispatches `pages.yml`. The job never edits code: at the size limit it stops adding and says so.
- The rating series' arrivals rule rates new decks.
- Rehearse the commit path against a local bare repository (as `tests/series-finalize.test.ts` does). You cannot see the
  sim pages: rely on the extraction that worked on 11-16.
- Accept: fake-opener tests; rehearsal recorded; nothing committed when nothing is new, robots changed or a check fails.

### Wave 3: Chicago preparation

Private outputs go to `reports/private/` (add it to `.gitignore` first). For this work: no `--ledger` into
`data/ledger/`, no rating runs or events recorded only for it, nothing about the candidates committed.

**CHI-1: Regional two-day format** (public code). Day 1 Swiss, points cut, day 2 Swiss, top 16, with smaller-event
variants, numbers re-read from cyberpunktcg.com/eor; runner, command line and forecast (day-2, top-16 and title chances).
Say on the page that intentional draws, the round clock and the higher seed's first-turn choice are not modelled.
Accept: plain events unchanged (pins); a 2,048-player forecast finishes in reasonable time, with the time reported.

**CHI-2: The field.** Weights from recent events: outside meta shares (`outsideFieldShares`) plus the imported top-8
lists of the last four weeks, formula written down, uncovered share stated; keep an equal-weights field for comparison.
If there are few recent lists, say so and lean on the outside shares. Rate newly imported decks first (recording those
rating runs normally is fine). Accept: a field file with sources.

**CHI-3: Candidates.** Rank every library deck by day-2 and top-16 chance in that field; for the best three or so, a
matchup table against the likely opponents (both seats, Hard, with intervals and game counts). Say plainly what bots
can't tell (human skill, sideboarding).

**CHI-4: Sideboard swaps.** For each candidate's hardest common matchups, test swaps from its sideboard with paired games
(Medium to screen, Hard to confirm); report only gains whose interval excludes zero; propose a sideboard where a list
has none. State the assumption that the opponent doesn't change cards.

**CHI-5: List changes.** Forge or optimizer against the Chicago field with the evidence adoption rule; held-out figures
only.

### Wave 4: rankings and luck

**STAT-1: Power rating leads.** Tiles, gallery sort and deck page lead with expected win rate against the field and its
90% range; the tournament record is secondary with its game count. Accept: the tile number is the sort key.

**STAT-2: Honest ranks.** A 90% rank range per deck from the fit's covariance (optional field in `ratings.json`) on
Power ratings and deck pages; replace the wrong overlap sentence in both places; mark titles and top-8 counts as partly
luck. Accept: tests; `check:data` passes after rebuilding.

**STAT-3: Both seats.** `expectedVs` equals the seat-averaged prediction to 1e-9; rebuild ratings, head-to-heads and
evidence; log changed letters.

**STAT-4: Old data.** Every deck-page section names its bot, simulator version and date; older data collapsed under
"History"; forge history shows held-out figures only; matchup and seat panels prefer current head-to-heads. Accept: no
unmarked older figure.

**LUCK-1: Randomness audit.** `docs/RANDOMNESS.md` in plain English: every random source (first player, shuffles,
mulligans, dice, bot play, rollouts, seed ranges, including possible seed-block collisions), how each statistic accounts
for it, where a visitor could read noise as signal, and what to do. Accept: every claim backed by a command or a file.

**LUCK-2: Show luck.** How often the stronger deck loses (best-of-1 and best-of-3) and how much finishes swing by chance
(expected against actual titles and top 8s), on deck and event pages. Accept: reproducible from a seed; tests.

**LUCK-3: Dice and shuffle streams.** Write the rule first: adopt only if the paired-difference variance of deck-change
tests drops by at least 10%. Measure on a scratch build. If it qualifies before 2026-12-13, report it and apply it after
Chicago, so the Chicago numbers stay valid. When applying: bump `SIM_VERSION`, rebuild the game corpus and position
benchmark, re-rate, re-run telemetry, package effects, evidence and the forecast backtest, record at least one event on
the new version, and push the bump together with its re-rating so the daily job does not start the same work. Tell the
owner: saved and multi-day games from the old version stop resuming. If not adopted, report the numbers.

### Wave 5: new modes (bots only)

**MOD-1: Format key.** Events carry a format (absent = constructed). Ratings, head-to-heads, evidence, upsets,
forecast, "Your tournaments" and the knowledge pack ignore other formats. Accept: a sealed event changes no constructed
output; constructed outputs stay byte-identical.

**MOD-2: Format-aware validation.** `validateDeck(deck, format)`: constructed unchanged, each sealed variant and Chooms
sealed. Accept: tests.

**MOD-3: Fewer than 3 Legends.** Blank Eddies with each variant's timing; for the player going first, only the
right-most Legend (or Eddie, with no Legends) is ready at the start of their main phase (D.2.2); bots cope. Accept:
games with 0 to 2 Legends finish; the constructed game corpus is unchanged.

**MOD-4: Packs and pools.** Find official pack contents; record each with its source or as a labelled assumption; seeded
pools for the kit, 6-Pack, Chroming Up and Chooms' 18 packs. Accept: same seed, same pool.

**MOD-5: Sealed deck builder.** Colours, Legends and 30+ cards from a pool; Chroming Up rebuilds; Chooms splits one pool
into three decks. Accept: legal decks over many seeded pools; clearly stronger than a random legal build (measured).

**MOD-6: Sealed events.** Command line and tournament page; Pre-Release default 3 Swiss rounds, best-of-3; pools and
decks shown; deterministic replays.

**MOD-7: Chooms events.** Team entrants, captain coin flip, alternating matchup picks (bot picker from head-to-heads or
ratings), three best-of-1 games per match, team standings and top cut; no pre-sideboarding. Accept: seeded events replay
identically; a picker test against a fixed table.

## 8. Owner checklists

**Before starting the agent**
1. Optional: paste sim-site deck-builder links of recent top decks, one per line, into
   `E:\OTHJ\CyberpunkTCG\data\raw\sim_links.txt` (read offline).
2. Optional: press "Run workflow" on "Refresh outside meta" in GitHub so Chicago uses fresh figures.
3. Keep the PC plugged in and awake; check your usage limit.
4. Choose a permission mode for the new session that you are comfortable leaving unattended: a mode that asks for
   approval stops at the first prompt.
5. Start the session in this project folder without a worktree, set its model to **Opus 5.5** and its effort to **extra
   high**, and paste the kickoff prompt below.

**Kickoff prompt** (the same prompt resumes a later night)

```text
Carry out the plan in E:\OTHJ\CyberpunkTCG\docs\ROADMAP3.md.

You should be running as Claude Opus 5.5 at extra-high effort. If you aren't, tell me before changing anything.

First read CLAUDE.md, your memory notes and the whole plan. Then follow it: the start checklist (section 1), the hard rules (section 5) and the ticket board (section 7) in wave order: export fix, deck finding, Chicago prep, rankings and luck, new modes. If the board shows finished work, resume at the first unfinished ticket.

Key rules:
- meta.gg / Melee.gg is excluded for now. Don't build or research it, and never fetch melee.gg.
- Never fetch cyberpunk-tcg-sim.online or run the import scripts against it.
- Work in the main checkout E:\OTHJ\CyberpunkTCG on main, not in a worktree.
- Delegate implementation to Opus 5.5 subagents at high effort, one at a time, and verify their work yourself.
- Commit and push each ticket to main only after typecheck, tests, lint, check:data and the build pass.
- Keep the Chicago prep reports out of git: the repository is public.
- Don't wait for me. When something needs my decision, take the safest reasonable option, log it and keep going.

When you stop for the night, write the morning summary (section 0), update the board and logs, push, and send me the plan file and any private report.
```

**In the morning**
- ~~Paste a new sim link and its text into cyberpunk-tcg-sim.online; say which works.~~ The link works (2026-12-01).
- Read §0 and §10; open anything in `reports\private\`.
- When the deck job exists and you want it live, press "Run workflow" on it.

## 9. Defaults chosen while planning (the owner may overturn them)

- Subagents are Opus 5.5 at high effort, implementers one at a time.
- Weekly deck job: at most 16 new decks a run; it stops at the size limit instead of editing code.
- Old deck-page data is marked and collapsed, not deleted.
- After a simulator bump, at least one full event is recorded on the new version.
- Pre-Release events: 3 Swiss rounds, best-of-3 (the rules say "usually 3 rounds").
- Chooms: no pre-sideboarding (sideboarding was not chosen).
- Chicago outputs stay private and uncommitted. This plan itself is committed to the public repository.
- Wave 3 may start before SRC-2 (see SRC-2).
- A dice split that qualifies before 2026-12-13 waits until after Chicago.

## 10. Assumptions and stopgaps (working agent adds here)

- **2026-12-01, EXP-1:** whether the sim accepts the generated link (or the text) was not verified by us; the owner opened
  a link there later that day and it imported (the panel says so since then; the text was not tried). A link's deck name is cut at 60 characters, as in the recorded links.
- **2026-12-01, SRC-0:** the job's own summary text needs a GitHub sign-in, so the reason is read from the run's steps.
- **2026-12-01, SRC-4:** skipped, because `data/raw/sim_links.txt` does not exist.
- **2026-12-01, SRC-1:** no deck was imported from the 4-player choom.gg tournament (a "top 8" of 4 players is everyone);
  the weekly job will need a minimum event size (SRC-2).
- **2026-12-01, CHI-2:** choom.gg's weekly "Monday Meta" posts give paper Showdown play rates (read from its public posts
  and boards, as a trusted source; melee.gg itself was never opened). They are used for the private Chicago field only.
- **2026-12-01, CHI-1:** a two-day event is a custom event: its games count for ratings, its finishes do not count as
  titles or top 8s. The "scaled" preset for small fields (rules-table rounds split 8 to 3, a 75% points line) and Warsaw's
  18 points and top 16 are assumptions, labelled as such. The "what decides it" figure is first-order and overstates a
  share change on two-day events; the output says to read the order, not the size.
- **2026-12-01, SRC-2:** an event of fewer than 16 players, or of unknown size, adds no list; events older than 60 days
  and season (ladder) reports are left out; a robots stop, a 403/429 or a bot check on either site ends the whole run
  (red, nothing committed). No agent has seen the sim's pages: the extraction there is the one that worked on 11-16, and
  its first live run is the cron's (Wed 12-02, 05:41 UTC) or the owner's "Run workflow".
- **2026-12-01, budgets (owner may overturn):** site search's first-search limit raised from 360 to 400 kB (the owner
  allows up to 450 as needed). The worker size budgets went up by 11 kB each: the owner had not named those, but without
  it the job could add two decks before the nightly rating commit failed the build. Undo: `tools/size-budget.ts`.
- **2026-12-01, CHI-2:** few recent lists exist (one top 8 in the library, one known by line-up only), so the field leans on
  the outside play rates, as the ticket says. Inside a line-up the weight is split equally among our lists of it.
- **2026-12-01, MOD-2:** sealed decks may not hold two Legends with one name (the tournament rules' sealed section does not
  say; the Comprehensive Rules 7.3.1 forbid it). A Chooms event with constructed decks counts as another format too.
- **2026-12-01, MOD-4:** not published, so assumed and labelled: the two "Rare+" slots are drawn alike and independently, no
  ordinary card repeats in a pack, Legends come by their own rarity (no Legend slot), an Iconic is uniform over its 31 cards,
  a kit's three Legends differ, packs are independent. The Legend one matters most: about 6% of 6-Pack pools hold fewer than
  three Legend names.
- **2026-12-01, MOD-5:** the builder's card values come from Medium bots playing sealed decks, so a few cards rate low for the
  bot's reasons; it always plays three Legends and 30 cards (measured). Its held-out seeds (270,000,000 and up) are spent:
  new weights need a new block. In Chooms it maximises the team's total rather than making one strong deck first (measured:
  21 points more matches).
- **2026-12-01, MOD-6:** players are numbered ("Player 1"), not named after decks; no sealed event is recorded on the site (the
  runner plays any of them; the owner may record some with `npm run tournament -- --sealed …`); best of 5 is not offered; a
  later Chroming Up pack is opened only when another Swiss round follows; the top cut plays the last deck; no sideboarding.
- **2026-12-01, MOD-7:** "take turns picking who plays whom" is read as: the first captain picks one pairing of the nine, the other
  one of the four left, the last follows. A constructed captain is taken to know a rival's deck by its Legends; a deck without
  a rating counts as average. Each list plays once in an event; teammates may share cards (the rules name no limit). All three
  games are always played. Teams are made evenly by power rating unless random or set by hand. No pre-sideboarding.

## 11. Progress log

### Night 1 (2026-12-01)

- **Start:** Opus 5.5 at extra-high effort confirmed; PC kept awake; nothing new on `origin/main` since a7459f4; the last
  Actions runs of `outside-meta.yml` (11-30), `series.yml` (11-30) and `pages.yml` (11-27) were green. Baseline: typecheck,
  lint and `check:data` pass; 3,663 tests passed, 4 skipped.
- **EXP-1 done:** the sim option of the export panel gives a deck-builder link (Copy, "Open in the sim") and the Official
  text; the JSON option is gone. Rebuilding each of the 18 recorded links from its own deck gives that link character for
  character; every deck file (retired ones included) reads back the same. `src/lib/simLink.ts`,
  `src/ui/components/DeckExport.tsx`, `tests/sim-link.test.tsx`.
- **SRC-0 done:** the 11-30 run worked: it read the site's robots file and reports in 15 s, every check passed, and the
  data file came out unchanged, so it uploaded nothing and skipped the commit. That is the designed "week with nothing
  new", now seen on GitHub for the first time. No fix needed.
- **EXP-2 done:** the Decks editor's import box reads one pasted sim deck-builder link from its own text (no request);
  pasting any of the 18 recorded links gives back its deck. A link with no list, another site, or a page gets a plain
  reason and the box stays open. `src/lib/pasteDeck.ts`.
- **SRC-3 done:** an imported deck is dated by the day its import ran (`collectedDay`), on the command line and the admin
  page alike, and the output says which day was used.
- **SRC-1 done:** choom.gg publishes its own tournaments' lists on ordinary pages (`/events/tournaments`, one page per
  tournament, one per list), and the script now reads them: finished constructed tournaments, best placed first, at most 8
  a tournament and 6 tournaments a run; `--list` only prints the links. A live run on 12-01 found the one finished
  tournament there (4 players): 4 lists, every card matched, every list legal. The lists behind choom.gg's `/decks` and
  `/meta` come from `/api/` only, so those pages are refused with a plain reason and paste-a-link stays for single decks.
- **CHI-1 done:** two-day events (`day2` on a Swiss setup: day-1 rounds, a points line, day-2 rounds, then the cut) in the
  runner, the command line (`--preset chicago|warsaw|scaled`) and the forecast (day 2, first 64, cut and title chances).
  Numbers re-read from cyberpunktcg.com/eor on 12-01: Chicago 8 + 3 rounds, 18 points, top 16; Warsaw one day-2 round fewer;
  San Diego's rounds are not published, so it has no preset. Plain events and plain forecasts are unchanged (pins). A
  2,048-player Chicago forecast (100 draws × 200 tournaments) takes about 40 s on the command line and 47 s on the page.
  Not modelled, and said so: intentional draws, the round clock, the higher seed's first-turn choice, drops.
- **SRC-2 done (not yet run on GitHub):** `.github/workflows/deck-import.yml`, "Find new decks", Wednesdays 05:41 UTC and on
  demand with `dry_run`; switch "Find new tournament decks" (`automation.deckImport`, on). It reads the sim site's
  tournament reports (robots and content signals first) and choom.gg's tournaments, keeps fully matched, legal, new lists
  of the top 8 of events with 16 or more players, at most 16 a run, credited, and adds deck files and placeholder notes only
  (both scripts parse the code file's diff). Rehearsed against a local bare repository with the real checks: 3 invented
  new decks, 5 min 52 s, 3,814 tests passed, pushed as `github-actions[bot]` (9 files); with the old budgets it added 2 and
  said which budget stopped it; `series.ts status` then names the new decks for the next night's run. Adding decks to a
  scratch clone (4 decks unrated and rated, then six rounds of 16) found 11 tests that pinned the library's size; fixed
  without weakening what they check.
- **Budgets raised:** site search 360 → 400 kB (345.5 used) and every worker budget by 11 kB, so a run of 16 new, rated
  decks fits.
- **STAT-1 done:** one definition of a deck's lead number (`src/lib/deckLead.ts`: the power rating's expected win rate with
  its 90% range) on the tiles, the pickers, the gallery's "power rating" sort (exactly the tile's number), the deck page and
  Home; the Swiss record follows with its game count. Unrated decks say "Not rated yet" and sort last.
- **CHI-2 to CHI-5 done (private):** the field (from two weeks of paper Showdown play rates on choom.gg, two online events and
  the ladder report; 59.8% of it covered by library lists, 36.2% not broken down by any source, 4.0% line-ups we have no list
  of; equal weights kept for comparison), the ranking of every library list in the official format, matchup tables
  (18,200 new Hard games, both seats, with intervals and people's results beside them), sideboard swaps and list changes
  (Medium to screen, Hard on fresh games to confirm, second tests written down before they ran). Everything is in
  `reports/private/chicago/`, which git ignores; nothing was recorded as an event, a run or in the ledger, and no new deck
  was imported, so no re-rating was needed.
- **STAT-3 done:** the expected win rate averages both seats (one formula, the going-first term included in the ranges);
  ratings and evidence rebuilt, head-to-heads unchanged byte for byte. 38 decks moved by more than 0.2 points (largest 0.54);
  one letter changed, Ladder S1 #4 from S to A (64.25 to 63.90). The rating series still has nothing to play.
- **STAT-2 done:** a 90% rank range per deck (`rankLo` / `rankHi` in `ratings.json`, 4,000 seeded draws of the fit's full
  covariance; 12 places wide on average) on Power ratings and the deck page; the wrong overlap sentence replaced everywhere;
  "going first" said as 58.9% against 41.1%; titles and top 8s marked partly luck where they are shown.
- **STAT-4 done:** every section of the deck page says its bot, simulator version and date (read from the data's own
  manifests); figures from older simulators are in one collapsed "History" block, each marked (finals, seasons, the grand
  final, forge history with held-out figures only, older event finishes); matchups come from the current head-to-heads. The
  "Best matchup … Worst …" sentence (pure chance, the audit found) is gone from the generator and all 71 stored reports.
  Left for later: Home's hero and the tiles' season rating, and Guides' table, name no version.
- **LUCK-1 done:** `docs/RANDOMNESS.md` (plain English, one-page summary first; every claim has a file, a command or a
  measurement) and its scripts in `reports/randomness-2026-12-01/`. Main numbers: the weaker of two random decks wins 37% of
  single games and 32% of best-of-threes (46% and 44% in the top 16); decks explain about 10% of who wins a game between
  random decks, 1% in the top 16; finishes in events 26 to 30 swing exactly as chance predicts. No seed collision in any
  game a rating, ledger or held-out number uses (74,171 recorded games, 0 duplicates, 0 reused seeds). New defects: a
  pure-chance "best / worst matchup" sentence (removed, STAT-4), the Matchup Lab's shared seeds and verdict words, card
  lists without intervals, slightly narrow ranges for the 20 most-played decks (next: LUCK-2).
- **LUCK-2 done:** a Luck panel on the deck page and a "how much was luck" block on event pages (feature `luck`, on): how often
  the stronger deck loses (one game, best of three), and a deck's titles, top 8s and average place against what chance gives
  (4,000 seeded events of the recorded field, ratings without those events), reproducible in Node and the browser. RRG
  Dexter in events 26 to 30: 1 title (chance 0.7), 2 top 8s (2.7). Also the audit's small fixes: every Matchup Lab game has
  its own seed and its verdict words need a range clear of 50%; "Δ when drawn" lists carry 95% intervals and list only
  cards clear of zero (stored sentences re-derived, no game replayed); the ratings' ranges say what they leave out; an event
  id of 1000 or more is refused; old season figures are gone from the tiles and Home.
- **MOD-1 done:** events carry a format key (`playFormat`, absent = constructed; `src/lib/playFormat.ts`), and every reader of
  events asks one helper: ratings, head-to-heads, evidence, series, upsets, forecast, luck, deck pages, "Your tournaments" and
  the knowledge pack skip other formats; `check:data` validates the key. Proof on a copy of the data: with an invented
  Pre-Release event, a Chooms event and a Chooms sealed event, 0 of 98 generated files differ (the control, the same event
  without the key, changes 75); today's rebuild equals the committed files.
- **LUCK-3 done: measured, not adopted** (`reports/rng-streams-2026-12-01.md`; the rule was written before any game). The best
  variant (every roll and shuffle indexed by its own number) lowers the paired variance of deck-change tests by 3% on Medium
  (ratio 0.968, 95% 0.940 to 0.996, 184,800 pairs) and 5% on Hard (0.947, 0.870 to 1.035, 15,400 pairs); the bar was 10% on
  both. Nothing in the engine changed; no simulator version bump. The ratios were recomputed independently.
- **MOD-2 done:** `validateDeck(deck, format, pool)`: constructed unchanged; the sealed formats (30+ cards, any copies, at most 3
  colours, RAM ignored, 3 Legends for the Pre-Release kit and 0 to 3 otherwise) and, with a pool, only opened cards.
- **MOD-3 done:** the engine plays 0 to 2 Legends (`GameOptions.blankEddies`: blank Eddies at the first turn or before the
  hands), with the first player's ready cards as D.2.2 says (a table of every case is in the code and the tests); nobody
  knows a blank Eddie's card. 952 sealed games of every tier finished; the constructed game corpus replays 80 of 80, so no
  simulator version bump.
- **MOD-4 done:** `src/content/sealed/packContents.ts` holds every fact about packs and kits with its source, or as a labelled
  assumption (21 facts, 7 assumptions; `docs/SEALED.md`); `src/lib/sealedPools.ts` opens seeded pools for the Pre-Release
  kit, 6-Pack, Chroming Up (six packs, then one after rounds 1 and 2) and a Chooms team's 18 packs; `scripts/sealed-pool.ts`
  prints one. The published rarity counts match our 140 cards; the published rates are reproduced over 16 million packs.
- **MOD-5 done:** a sealed deck builder (`src/lib/sealedBuild.ts`, half a millisecond a pool): Pre-Release, 6-Pack, Chroming Up
  with its rebuilds, and a Chooms pool split into three decks. Its values were fitted on 200,000 Medium games of sealed
  decks; the rule was written before the held-out run. On held-out 6-Pack pools it beats a random legal deck by 29.3 points
  [28.0, 30.6] with Medium (2,000 pairs of pools) and 25.2 [22.5, 27.9] with Hard (500); checked again on other seeds: 25.8
  [22.8, 28.8] and 23.3 [15.7, 31.0]. The plain "14 Units and 16 to sell" recipe is 21 points behind it with Medium. Three
  Legends are worth 13 points over none.
- **End of night 1:** stopped after MOD-5. Next: MOD-6.
- **MOD-6 done (2026-12-01, the owner's "Continue on 6"):** sealed events, bots only: `npm run tournament -- --sealed
  prerelease|six-pack|chroming-up` and the runner's "What is played" (feature `sealedEvents`, on by default; `docs/SEALED.md`
  "Events"). Defaults 8 players, 3 Swiss rounds, best of three, no top cut. They run through `runTournament`; a Chroming Up
  player plays the deck of the packs opened so far; the pages show every player's deck, unused cards, packs and changes; the
  Tournaments page lists players, not decks, and opens the newest constructed event. Checked again by hand: five events of
  the three formats, 234 of 234 games replayed straight through the engine to their result (36 with a blank Eddie), 198
  decks legal and as built; a 12-player Chroming Up run in the browser, stopped, resumed and played round by round, equals
  the same event in Node, game for game; a constructed event is byte for byte the committed code's. No sealed event is
  recorded on the site, no simulator version bump, no budget raised.
- **The sealed builder's colors, measured (MOD-5's weights):** 83% of 2,000 6-Pack pools are built Red/Green/Yellow, because
  Blue's Units rate lowest. Against the best deck with Blue of the same pool the builder's choice wins 4.2 ± 1.9 points more
  with Medium (1,650 decks), as its weights say, and 1.8 ± 1.8 with Hard (2,378 decks). So the lean is clear with Medium,
  and about half as large and at the edge of chance with Hard; it says nothing about people.
- **MOD-7 done (2026-12-01):** Chooms team events, constructed and sealed, bots only: `npm run tournament -- --chooms
  constructed|sealed` and the runner's "What is played" (feature `teamEvents`, on by default; `docs/CHOOMS.md`). Teams of three;
  a coin flip says which captain picks first, the captains pick who plays whom (constructed from our head-to-heads, sealed from
  their own decks and the rival's Legends only), all three games are played; team standings, byes, top cut. The estimates are
  stored in the event, so replays and Resume never depend on later ratings. Checked again by hand: six events, 426 of 426 games
  replayed straight through the engine (9 with a blank Eddie), every pick equals a separately written brute-force picker's,
  every deck legal and no list or opened card used twice; "Run this event again" in the browser equals the recorded command-line
  event game for game, for both kinds, also after Stop and Resume; four other kinds of event are byte for byte the committed
  code's. No simulator version bump, no budget raised, nothing recorded on the site.
- **What the captains' picks are worth** (by the head-to-head tables alone, 3,000 random pairs of teams, no games): picking first
  rather than second 1.5 points of match chance; either is within 0.8 of a random pairing.
- **Side finding:** the game-1 coin of a best-of series alternates from table to table (each table and each round half and half,
  but not independent). It favours nobody; changing it would change every recorded event, so it stays. Chooms games use
  their own well-mixed coins.
- **The board is finished:** every ticket is done except SRC-4 (no links file).
