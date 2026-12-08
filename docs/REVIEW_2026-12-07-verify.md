# Review: an independent check of the 2026-12-07 work, and what it missed (2026-12-07)

The owner plays the Chicago regional on December 11 to 13. This review checks the work merged on 2026-12-07 (PRs #3 to #18, main up to b5aa0ea) by someone who did not do it: the overnight list (`docs/REVIEW_2026-12-07-code.md`, `docs/REVIEW_2026-12-07-decks.md`, the match journal, the sideboard guide, card search, the shared helpers, the evidence split) and the second round (the Dexter Midrange copy, the deck-note drafts, the regional tuning field, the sideboard guide's Hard rule, the generated-data policy, the `CLAUDE.md` index).

**How it was done.**
- Each claim was checked against the code, the data and, for the one change still in question, fresh games.
- New games: 8,960 Hard games on SIM_VERSION 13 for the Dexter Midrange change on the regional field (seeds 9,200,000 to 9,204,479, used by no row, event, rating run or season block), under a rule written before the games. They are a recorded row, `data/evidence/remeasure-2026-12-07-verify.json`, and a finding after `npm run evidence`. The regional re-measurement of PR #17 (8,960 Hard games, seeds 8,500,000 and up) was played again from its seeds to read its games per opponent.
- `scripts/plan.ts` was run on the current ratings and its output compared, then put back (nothing of it is committed).
- Two read-only helpers: one compared 12 of the 44 new deck-note drafts with the card texts line by line; one compared every sentence of the old 199 kB `CLAUDE.md` with the new index and `docs/systems/`.
- `npm run check:data`, `npm run build` (size margins) and the affected tests (deck import job, deck find, note synergies, deck objectives, sideboard advice, tuning field): all pass.

**What it could not see.** No phone or browser was driven (the journal and the sideboard guide on a phone were read from code and tests only). The knowledge pack's evaluation was not re-run. No person's play was measured: every figure is the Hard bot's.

## Summary

| # | Claim | Verdict | Evidence |
|---|---|---|---|
| 1 | The recommended deck stays the pick | **Confirmed** | `plan.ts` on today's ratings (88,954 games, 11 runs) picks Collectors Campus Friendly #2 again, 67.3% against 66.1% for RRG Dexter Midrange; the tie rule is applied as written (point estimates within 1.5 points, then `metaRecord`: 68.9% against 67.7%). The regional field cannot change the answer under the rating model, and does not under the shrunk head-to-heads (59.8% against 58.4%). Measured on 4,480 Hard games against the regional field: the pick 61.1%, the Dexter MaxTac AV copy 61.4% (level). The committed `RECOMMENDATION_FACTS` is from 2026-12-04 (82,071 games). |
| 2 | Dexter Midrange: −1 Meredith Stout, +1 MaxTac AV, +2.0 [+1.01, +2.96] | **Weakened in its wording, confirmed in direction** | The rule was written after the first half's result was known (the review's own words), and it used no correction for two looks; with the z = 2.24 the same review used for the Carnage change, the lower bound is +0.87, under the bar. Fresh games on the regional field: **+1.7 points, 95% +0.7 to +2.6 (4,480 paired Hard games)**: better than no change, the 1-point bar not shown. Three independent fresh sets now agree (+2.2, +1.7, +1.7; every lower bound above 0). |
| 3 | Carnage at the Colosseum → 3rd MaxTac AV: +1.17 [0.54, 1.80], "could not tell" | **Confirmed (the verdict); the pooled interval overstates** | "Could not tell" is right under the staged rule. The pooled figure mixes two fields (one third meta decks, two thirds the hand-picked trio field) and comes after four looks with no correction; it estimates that mixture, not the regional field. On the regional field (PR #17): +0.4 [−0.5, +1.3], replayed here game for game. |
| 4 | The sideboard guide's calls | **Confirmed, with two cautions** | All 9 runs are on the current lists of both decks (fingerprints checked), held-out figures only, bots named. The one "In" (MaxTac AV against Showdown Nov 29 Dexter / Jackie / Padre) is a Hard adoption, +4.6 [+1.1, +8.2] on 840 games; the one "Maybe" (MaxTac AV against the BBG ladder list) is a Hard could-not-tell, +2.1 [−0.1, +4.2]. The Hard-overrules rule changes no card today, as PR #13 said: the swap Medium liked was itself played on Hard, so the first rule (same swap, Hard decides) already applies. A swap with another card out is not the same change, so the second rule is an estimate, and the page says so. |
| 5 | The deck-note drafts | **Mostly right; factual slips in 4 of the 12 checked, some copied into other notes, and one wording pattern** | No player's name, no figure, no "Call this Legend" in the 12. Wrong: Safety Override worded as "the chosen Unit" (8 notes, 3 of them older); Gorilla Arms tied to even and odd Gigs (5); "no Unit reaches 10" claims that miss Dexter's Call or a Go Solo Adam Smasher (2); Padre's Spend said to make a value-pair (4). 13 of 44 drafts name `gear-equipped` (and often `cyberware`), which the list holds but is not built around by `synergiesIn`'s rule; that flows into `noteSynergies.ts`. Fixed in #20 (the card-text slips only, 19 passages, with a test). |
| 6 | "Identical behaviour" of the code clean-up | **Confirmed** | No evidence file changed in PRs #8, #9, #11 or #12 while `check:data` (rebuild equals stored) passed on each; the moved helpers are the same expressions (`sigmoid` is `1 / (1 + Math.exp(-x))`, `normalQuantile` the same Acklam code); the engine edits only move an import. Outputs that did move were declared: the kb's held-out top five (66.4% → 65.4%, PR #16) and the coach's package wording for 43 decks (PR #16). |
| 7 | The generated-data policy | **Confirmed** | Every reader of the removed `reports/decisions-latest.json` reads it from the slices; `check:data` passes; the series and deck-import jobs rebuild evidence from tracked files only. Nothing became unreproducible: the decision slices were already the only copy that costs games. |
| 8 | The `CLAUDE.md` index | **Confirmed; nothing lost** | All 1,005 sentences of the old file are present word for word in the index or `docs/systems/`; every pointer resolves; the kb indexes `docs/systems/`. Seven rules now live only in a systems doc (below, 2.8). |

## 1. The claims, one by one

### 1.1 The recommended deck stays the pick

`npx tsx scripts/plan.ts` on today's `src/data/ratings.json` (25 events and 11 rating runs, 88,954 Hard games, updated 2026-12-06) gives the same pick and the same backup:

- Collectors Campus Friendly #2: Smasher / V / Saburo (RRG): 67.3% against the library, 90% range 66% to 69%, 2,328 games.
- RRG Dexter Midrange: 66.1%. Within 1.5 points, so the tie goes to the expected record against the 7 meta decks: 68.9% against 67.7%.

The code does what the docs say: `close` is every library deck within 0.015 of the leader's point estimate, sorted by `metaRecord`, which counts a meta deck's mirror as even. The pick is also the leader, so the tie rule did not decide it.

**The regional field.** Under the rating model a deck's expected win rate against any field rises with its rating, so no choice or weighting of opponents can change the order; only real matchup cycles could. Against the 7 regional lists with the shrunk head-to-heads, equal weights: the pick 59.8%, Dexter Midrange 58.4%, Showdown Nov 29 Dexter / Jackie / Padre 57.4%. With the trio weights: 58.3%, 56.4%, 55.7%. The answer stands.

**What the figures rest on.** The pick's head-to-head estimates against the two trios players bring most are almost all model: 8 games of its own against the BBG ladder list and 13 against Discord 5k #7 (RYY). The regional re-measurement of PR #17 holds 640 Hard games against each (1.3 below).

**Stale facts on Home.** `src/content/recommendation.ts` was generated on 2026-12-04 from 82,071 games and 9 runs. Re-running `plan.ts` changes the numbers in the reason (67.2% → 67.3%, 1,171 → 2,328 games, 68.8% → 68.9%), not the pick. Home flags a pick made before the ratings changed, so the page is honest; a fresh `plan.ts` run would remove the flag (left to the owner, since the series will move the ratings again tonight, 2.1).

### 1.2 The Dexter Midrange change

**What was claimed.** `docs/REVIEW_2026-12-07-decks.md` §3.4: −1 Meredith Stout: Stone Cold Corpo, +1 MaxTac AV, +2.0 points, 95% +1.01 to +2.96, 4,480 fresh paired Hard games, "recommended for the backup, by the rule set before the games". The library copy's header (`data/decks/custom/rrg-dexter-midrange-maxtac.txt`) and its note (`variants.ts`) repeat it.

**How it was chosen.** The forge nominated it from Medium screening and played it on 1,400 held-out Hard games (+2.0 [−0.8, +4.8], could not tell). It was the best held-out figure of 11 nominees on four decks. The fresh games that followed were on new seeds (6,100,000 and 7,300,000), not the forge's, so the selection does not bias them.

**The rule's timing.** §3.4 says the rule was "written before the second result was in". The first fresh run (the meta decks, +2.2 [+0.9, +3.5], a recorded row) was known when the rule to pool both runs at 95% was set. Neither half cleared +1 alone (lower bounds +0.9 and +0.3); only the pool did, "just". The same review judged the Carnage change's two trio-field runs at z = 2.24 for two looks; at that z the Dexter pool's lower bound is **+0.87**, under the bar. So "recommended by a rule set before the games" overstates it. Half of its games are also from a field hand-picked in a scratch script, which put the recommended deck in Dexter Midrange's own seat.

**Fresh games on the regional field (this review).** The rule, written before any game: `remeasure --field regional --bot hard --games 4480 --seed 9200000`, one look, plain 95% interval; above +1 at the lower bound: confirmed above the bar; above 0: better than no change, the bar not shown; below +1 at the upper bound: no gain worth making; else could not tell. Not pooled with the earlier runs, which are on other fields.

| Opponent (regional field) | Paired gain, 95% | Games |
|---|---|---|
| Ladder: Jackie / Alt / Hanako (BBG) | +0.0 [−2.2, +2.2] | 640 |
| Discord 5k #7: Smasher / River / Viktor (RYY) | +0.8 [−1.8, +3.4] | 640 |
| Collectors Campus Friendly #2: Smasher / V / Saburo (RRG) | +3.4 [+1.0, +5.9] | 640 |
| Showdown week Dec 3 #29: V / Jackie / Padre (RGG) | +3.6 [+1.0, +6.2] | 640 |
| Ladder: V / Smasher / Padre (RRG) | +2.5 [−0.1, +5.1] | 640 |
| Showdown week Dec 3 #32: Smasher / Reyes / River (RYY) | +1.6 [−0.9, +4.0] | 640 |
| Ladder S1 #9: River / Reyes / Rogue (YYY) | −0.2 [−2.6, +2.3] | 640 |
| **All** | **+1.7 [+0.7, +2.6]** | **4,480** |

Win rate 59.7% before, 61.4% after; 89.7% of games the same; going first +1.7, going second +1.7; χ² 9.3 on 6 df, p 0.16.

**Verdict.** Better than no change on fresh, pre-registered games, on the field the regional brings; the 1-point bar is not shown. Three independent fresh sets agree on the size (+2.2 meta decks, +1.7 trio field, +1.7 regional field), and each lower bound is above 0. The change is worth making if the owner plays the backup. The wording "recommended by a rule set before the games" should read "better than no change on three sets of fresh games; the 1-point bar shown only by a pool chosen after half the games". The gain is against the two Green/Red lists and the mirror-like Smasher / V / Saburo list, not against the two most common trios (BBG +0.0, RYY +0.8).

### 1.3 The recommended deck's best change (3rd MaxTac AV for Carnage at the Colosseum)

**The verdict is right.** Under the staged rule a change is adopted when its corrected lower bound clears +1 point and rejected when its upper bound falls under it. +1.17 [+0.54, +1.80] does neither: could not tell.

**The pooled interval overstates the certainty.** The 10,080 games came from four looks (the meta decks' fresh 3,360; the trio field's 2,240, which crossed zero and led to a second run; that run's 4,480; then the pool of all), and the 95% interval is uncorrected for them. "A real gain is likely" in §3.2 rests on that.

**Pooling fields.** Paired differences from two fields can be averaged, but the result estimates the mixture (one third meta decks, two thirds a hand-picked trio field), not either field or the regional one. The per-opponent figures say the gain sits against the weak meta decks and Dexter Midrange.

**On the regional field.** PR #17's row (+0.4, 95% −0.5 to +1.3, 4,480 paired games, seeds 8,500,000 and up) was played again here from its seeds and gave the same games. Per opponent, before and after:

| Opponent (regional field) | Pick as it is | With the change | Games |
|---|---|---|---|
| Ladder: Jackie / Alt / Hanako (BBG) | 59.2% | 60.6% | 640 |
| Discord 5k #7: Smasher / River / Viktor (RYY) | 56.6% | 55.5% | 640 |
| Collectors Campus Friendly #2 (its own list) | 51.7% | 52.5% | 640 |
| Showdown week Dec 3 #29: V / Jackie / Padre (RGG) | 55.6% | 55.5% | 640 |
| Ladder: V / Smasher / Padre (RRG) | 64.2% | 65.2% | 640 |
| Showdown week Dec 3 #32: Smasher / Reyes / River (RYY) | 67.2% | 67.0% | 640 |
| Ladder S1 #9: River / Reyes / Rogue (YYY) | 73.4% | 74.5% | 640 |
| **All** | **61.1%** | **61.5%** | **4,480** |

(A 640-game rate has a 95% range of about ±3.9 points.) So on the field Chicago is likely to bring, the change is about zero. Keep the list (as the deck review recommends).

These are also the best measured figures for **the pick against the regional field**: 61.1% on 4,480 Hard games, against 59.8% from the shrunk head-to-heads. Against the two most common trios' best lists it wins 59.2% (BBG) and 56.6% (RYY), where its own head-to-head records hold 8 and 13 games. For comparison, from this review's games (seeds 9,200,000 and up, not paired with these): RRG Dexter Midrange 59.7% against the same field and the MaxTac AV copy 61.4%, with 49.5% and 53.0% against the pick's own list. On the regional field the pick and the Dexter copy are level (each figure ±1.4 points).

### 1.4 The sideboard guide

Checked with the guide's own functions (`adviceVs`, `cardCall`) against the tournament build:

- **Runs.** 9 runs: 4 Medium main-deck runs (2026-12-04), 4 Hard sideboard runs (2026-12-04 and 05), 1 Hard single swap (2026-12-07). Every run's list and opponent list equal today's by `listFingerprint`; nothing is left out. Only nominees' held-out figures are kept.
- **Calls against the 4 measured opponents.**
  - Discord 5k #7 (RYY): MaxTac AV Out (Hard: five swaps, all could not tell, stopped for no gain; the Medium +2.3 for Memory Relapse set aside because Hard played that same swap, −0.5 [−4.8, +3.7]). The rest Out (not nominated).
  - Showdown Nov 29 Dexter / Jackie / Padre (RGG): **MaxTac AV In** (Hard, −1 6th Street Recruits, +4.6 [+1.1, +8.2] corrected, 840 games, adopted; two other Hard swaps of it lean the same way, +2.7 and +2.3). Valentino Out.
  - Ladder Jackie / Alt / Hanako (BBG): **MaxTac AV Maybe** (Hard, −1 Mantis Blades, +2.1 [−0.1, +4.2], 1,120 games, could not tell). Riot Shield Out (rejected on Hard). Nadia and Valentino Out (no gain).
  - RRG Dexter Midrange: everything Out (no gain shown). MaxTac AV rests on one Medium swap of 560 games: Hard never nominated it there.
- **"In" is the best of several swaps of one card.** A card's verdict takes its best measurement. Each run corrects for its own nominees, but nothing corrects across runs or bots. With one "In" today this is small; it grows with every run added.
- **"Out" covers three different things**: rejected (measured worse), no gain shown, and never nominated (no held-out game at all). The words under each say which; the short label does not.
- **The Hard-overrules rule.** −1 X / +1 MaxTac AV and −1 Y / +1 MaxTac AV are different changes: their gains differ by the difference between X and Y. Using one for the other is an estimate, and `callWhy` says so in words. It changes no card today.

### 1.5 The deck-note drafts

12 of the 44 drafts were read against the card texts (the four best-rated, a BBG, an RYY, a BBY, a BYY, both RBB lists, a BGG list and the video list). Clean on the project's rules: no player's name, no figure, no instruction to Call a particular Legend. Card names, costs, power and copy counts match the lists. Factual slips:

| Where | The note says | The card says |
|---|---|---|
| 8 notes (lines 48, 542, 576, 1168, 1224, 1632, 1690, 1893) | Safety Override: "when the chosen Unit loses a fight" | "The next time a friendly Unit loses a fight this turn": nothing is chosen |
| 5 notes (1366, 1395, 1540, 1685, 1888) | an even and an odd Gig "for Gorilla Arms' extra steal" | Gorilla Arms steals "a rival Gig with a value not shared by a friendly Gig": even and odd play no part (only Bootleg Black Sapphire Show reads them) |
| Showdown Nov 29 Dexter / Jackie / Padre (681) | "Without Gear or Saul Bright no Unit reaches 10 power" | Dexter DeShawn: Off the Grid's Call gives a friendly Unit +2 power this turn, which takes an 8-power Unit to 10 |
| Video deck tech Dec 6 (1903) | "Only Johnny Silverhand (8) and MaxTac Suppression Team (7) reach 10 with one Gear" | Suppression Team needs a 3-power Gear (Adrenaline Converter or Gorilla Arms); a Go Solo Adam Smasher (9) reaches 10 with any Gear |
| 4 V / Jackie / Padre notes (724, 755, 842, 929) | "Peace Offering or Padre's Spend makes a value-pair" | Padre's Spend sets a Gig to the value of **another player's** Gig: it makes a friendly pair only when a rival Gig already shows the value of one of yours |

The pattern: single-card descriptions were nearly always right; claims of the form "only X reaches 10" were the most error-prone, and two slips were copied from older notes.

**Packages named but not built around.** 13 of 44 drafts, all Gear lists, name `gear-equipped` (most also `cyberware`) while `synergiesIn` marks only `gig-spread` or `block-punish` as built around. The drafts copied this from older notes of the same trio (Discord 5k #7's note does the same). It is not a rule break (a note may name what it thinks the plan is), but it goes into `noteSynergies.ts`, which the coach's package wording, the Deck Lab's default keep and the forge's objective keep read in place of the computed packages. No bot's play moves (`pkgHold` and the other package weights are 0). Left for the owner.

### 1.6 "Identical behaviour"

The game corpus, the benchmark, the replay tests and the event pins were green on every merge. What they do not cover, and what was checked:

- **Evidence files.** No file under `public/data/evidence/` changed in PRs #8, #9, #11 or #12, and `check:data` (stored equals rebuild) passed on each: the builder's output is byte for byte what it was. The files changed only in #10, #14, #15 and #17, each for a stated reason (new rows, a new deck, the card rows' source path).
- **Ratings, h2h, forecast, luck.** The shared `sigmoid` is the exact expression the nine copies used; `normalQuantile` moved unchanged. `forecast.ts` lost only the unused `ratingPrediction`.
- **kb rankings.** The clean-up removed an unused export (`docId`) and an unused import; no ranking code changed. The drafts (#16) did move the site pack's held-out top five, 66.4% → 65.4%, declared there.
- **The coach's words.** Unchanged by the clean-up. The drafts' `synergies` now drive the package wording for 43 more decks (declared in #16; see 1.5 for the 13 that name a package the list is not built around).

### 1.7 The generated-data policy

- `reports/decisions-latest.json` is gone; `readDecisionReport` assembles it from `public/data/decisions.json` and its parts, and every Node reader (evidence, kb, forge sell tags, slices, `check:data`) uses it. Only comments and a usage line name the old file.
- The scheduled jobs: the series and deck-import finalize steps rebuild the evidence from tracked files, and the slices are tracked, so both still work. `check:data` passes on this branch.
- Nothing became unreproducible: the decision report could only ever be rebuilt by playing (59,048 Hard games), before and after.

### 1.8 The `CLAUDE.md` index

Every sentence of the old file (1,005 of 12 characters or more) is present word for word in the new `CLAUDE.md` or a `docs/systems/` file, the dated histories included. All 36 systems docs the index names exist, every file path it names resolves, and `scripts/kb-sources.ts` indexes `docs/systems/*.md`. The tests that read the file (`doc-identifiers`, `kb-build`, `ratings-page`) pass. The hard rules (determinism and `SIM_VERSION`, privacy, the two sites no agent opens, serverless, the clipper guard, the checks before committing, "could not tell is never a gain", generated files rebuilt by their script) are all in the index itself. See 2.8 for the rules that now live only in a systems doc.

## 2. What was overlooked, ranked for Chicago

### 2.1 Tonight's rating series will rate the Dexter copy, and it may top the ratings

`npx tsx scripts/series.ts status` says a run is needed: two decks have no game on their list, RRG Dexter Midrange (MaxTac AV) and the video list. The daily job (03:17 UTC) will play about 900 games and push. The copy is one card from a list rated 66.1%, and the change measures +1.7 to +2.2 points against three fields; the library field is different again, but a rating near or above the pick's 67.3% is plausible. Then Power ratings and the tiles would show the copy first, while Home's pick stays Collectors Campus Friendly #2 (`plan.ts` is not run by the job) with a "ratings changed" flag. If someone re-runs `plan.ts`, the tie rule could hand the pick to the copy: its expected record against the meta decks counts the meta Dexter list as an opponent it plays well. On the regional field the two are already level in this review's games (61.1% and 61.4%, each ±1.4; 1.3). Nothing is wrong in this, but it would arrive two days before the event. **The owner should decide in advance whether a new top rating changes the plan.** The two lists are statistically tied with the pick either way, and for people the gap is smaller still (2.4).

### 2.2 The matchups that matter most are the ones with the fewest games

The pick's head-to-head estimates against the two most common trios' best lists rest on 8 and 13 games of its own; everything else is the rating model. PR #17's 4,480 regional games hold 640 Hard games against each list (1.3), but those games are not in `h2h.json` (re-measurement games count for no rating), so no page shows them. The table in 1.3 is the best figure there is for the pick against the regional field.

### 2.3 The regional field is the best list of each trio, chosen by winners

Three choices shape every number measured on it:
- Each trio is represented by its **best-rated** library list, not a typical one: the field is stronger than what a player meets.
- One source is the library's **Showdown winning lists**: what won, not what was played. It gives RGG 15.8% where the Season-1 report gives 0.0%.
- The pick's own list stands for its trio, so a change to the pick plays one seventh of its games against its own original list.
None of these is wrong, and #17 named them as the owner's choices. They should be said wherever a "regional field" figure is quoted. The field will also drift each week as the deck-import job adds Showdown lists; the ledger keys a new field each time.

### 2.4 The bot's gap to people

Every verdict above is the Hard bot playing both seats. The "For people" estimate (σ(0.35 · logit)) puts the pick at about 56.3% and Dexter Midrange at about 55.8% against the library: the 1.2-point bot gap becomes about 0.5 points, well inside the noise. A +4.6 bot gain for MaxTac AV against Dexter / Jackie / Padre is about +1.6 points for people on that scale. Sideboard calls also assume the bot's play of the swapped-in card; a person who plays MaxTac AV's Gig swap better or worse than the bot moves the answer. Treat the guide's "In" and "Maybe" as directions, not sizes.

### 2.5 The match journal at the event: offline and reloads

- **No offline copy of the site.** There is no service worker, so a page reload with no signal shows the browser's offline page, not the journal. The journal's data is safe in `localStorage` (`nct.matchJournal.v1`) and comes back when the site loads again.
- **A deploy during the event.** The series job deploys once a day (it starts at 03:17 UTC, 21:17 in Chicago, and pushes when it has games to add). An open tab keeps working; opening a page not loaded yet after a deploy can fail to load its chunk, and the app then shows its Reload message (`isChunkLoadError` in `App.tsx`). The journal's data survives the reload; a schema change would be refused and left alone, never overwritten (`readJournal`).
- **Advice for the owner:** open the journal and the sideboard guide once on Wi-Fi before each day, keep the tab open, export the journal at the end of each day.

### 2.6 Size budgets: the review worker has the least room

`npm run build` on this branch: game 352.7 of 370 kB, coach 370.0 of 385, **review 382.2 of 390** (7.8 kB), watch 358.6 of 375, record review 415.8 of 429; the site search's first-search parts 365.8 of 450 kB gzip; its chunk 14.0 of 15 kB. Each list the card table gains adds about 0.66 kB to each worker, so the review worker has room for about 11 more rated lists. The weekly import stops before a budget by design (`deck-import-add-run.ts`), so its run stays green; the series job does not check budgets before it adds a list to the card table (`build-impact.ts`), so a week with many arrivals could turn the series' build red. Not urgent for two arrivals.

### 2.7 "Could not tell" worded as more than it is

- The Dexter copy's header and note say the change cleared a bar "set before the games" (1.2).
- §3.2 of the deck review says "a real gain is likely" for the Carnage change on an uncorrected pool of four looks (1.3).
- The evidence page shows the first Carnage row (best of three tries on one set of games) as "strong"; the deck review says so in its §3.6, the page does not.
- The sideboard guide's Medium-only "could not tell" with a lower bound above 0 gets the strength word "strong" (Memory Relapse → MaxTac AV against RYY, +2.3 [+0.1, +4.5]); it is set aside today, but the chip reads oddly beside "could not tell".
Nothing on the site calls a could-not-tell an adopted change.

### 2.8 Rules that now live only in a systems doc

From the index check (1.8): an agent working on something else may not open these.
- Tests about the library must survive a newly imported legal deck (`steady(library)` / `isFirstImport`): `deck-import.md` only. This is the one most likely to turn the weekly job red.
- Run manifests stay `schema: 1`-readable: `sims.md` only.
- Read events into a pool only through `selectEvents` / `eventRatedGames`; a game that throws is an error, never a tie: `tournaments.md` only.
- The other version counters (`REVIEW_RULES`, `REVIEW_MEASURE`, `PACK_CONTENTS.version`, `BUILD_RULES`) and the sealed held-out seeds (270,000,000 and up): their systems docs only.
- Fixing `hideInfo` is a bot change that needs a `SIM_VERSION` bump: `play-ui.md` only.
- A deck note never says which Legend to Call: `decks.md` only.

### 2.9 Smaller things

- **Multiple comparisons in the deck review.** About 25 changes were measured on four decks. The fresh-seed confirmations protect the two that were followed up; the others were reported as could not tell, which is the safe side.
- **Seeds.** No screening game was reused for a confirmation in any figure checked here. The first Carnage row (seeds 5,000,000 and up) chose the change and was left out of the fresh pool, correctly.
- **The video list** (Video deck tech Dec 6) is unrated and its note had the two factual slips above. The list itself is in the library and the series will rate it tonight.

## 3. For the owner

1. **Play the recommended deck as it is.** It is still the pick on today's ratings, against the library and against the regional field (61.1% on 4,480 Hard games; 59.2% against the best Jackie / Alt / Hanako list and 56.6% against the best Smasher / River / Viktor list). The one change with fresh evidence (3rd MaxTac AV for a Carnage) is about zero on the regional field.
2. **If you play the backup, play the MaxTac AV copy.** On fresh games on the regional field it is better than the meta list (+1.7, 95% +0.7 to +2.6), as on two other fields; the 1-point bar is not shown. Its gain is against Green/Red lists and the Smasher / V / Saburo mirror, not against BBG or Smasher / River / Viktor.
3. **Decide now what a new top rating means.** Tonight's series will rate the Dexter copy (2.1). If it rates above the pick, the two are still tied in any sense that matters for a person (2.4). Re-running `plan.ts` after that run is a choice, not a correction.
4. **Sideboard:** MaxTac AV in against Dexter / Jackie / Padre lists (measured); a maybe against Jackie / Alt / Hanako (BBG); nothing else is shown to help. Against Smasher / River / Viktor, the most common trio, nothing in the sideboard is shown to help.
5. **At the event:** open the journal and the sideboard guide on Wi-Fi each morning and keep the tab open; export the journal each evening (2.5).
6. **The deck notes:** the card-text slips are fixed in #20. Whether a Gear list's note should name `gear-equipped` when the computed rule does not mark it is your call (1.5).
7. **`CLAUDE.md`:** consider one more line in the index for the steady-library rule of tests (2.8).
