# Review: blind spots in the deck library, and changes worth making (2026-12-07)

The owner plays the Chicago regional on December 11 to 13. This review looks at the library from that side:

- where the library, its figures or its notes leave something out that matters for a regional,
- and whether a measured change to a particular deck, the recommended deck first, is worth making.

No library list was edited. A change is recommended only on held-out Hard games; every other result is reported as what it is.

**Rules of the study.**
- Every game is on SIM_VERSION 13. Screening is with the Medium bot, confirmation with the Hard bot, as the forge does with `--confirm-bot hard`. Re-measurements are Hard on both sides.
- Intervals are 95% unless a line says 90% (the power ratings' ranges are 90%).
- The forge runs use the strict adoption rule (the default), the change ledger (`--ledger`, kept in `data/ledger/`) and "until settled".
- The re-measurements are kept as rows in `data/evidence/remeasure-2026-12-07-decks.json` and turned into findings by `npm run evidence`.
- Figures from the library (ratings, head-to-heads, card statistics) are associations or model estimates unless they come from a paired comparison. The number of games is given with each.

**Scale.** About 62,800 games, about 53,500 of them Hard, in about 1 hour 50 minutes of wall clock on 8 threads of a shared 16-thread PC. Seeds 5,000,000 to 7,302,239 for the re-measurements and the forge's own seed blocks (seeds 1 and 2); none overlaps a recorded event's, a rating run's or a season's seed block, and none of these games counts for a rating.

## Short version

| # | Question | Answer |
|---|---|---|
| 1 | Is the recommended deck still the pick? | **Yes.** It stays first however the opponents are weighted (the library, the Showdown winners' pills, three outside events' trio shares). |
| 2 | Is there a change to the recommended deck worth making? | **Not by the adoption rule.** A third MaxTac AV for one Carnage at the Colosseum is better than no change on fresh Hard games, **+1.17 points, 95% +0.54 to +1.80 (10,080 paired games)**, but could not be shown to clear the 1-point bar. Nine other one-card changes showed no gain. |
| 3 | A change to the backup, RRG Dexter Midrange? | **Yes, by a rule set before the games:** −1 Meredith Stout: Stone Cold Corpo, +1 MaxTac AV, **+2.0 points, 95% +1.01 to +2.96 (4,480 fresh paired games)**. |
| 4 | Do the most common rival lists have an easy fix our figures miss? | **None found.** The best V / Jackie / Padre and Smasher / River / Viktor lists: no change adopted (5 nominees, all "could not tell"). |
| 5 | Biggest blind spot for a regional | The tools that measure a change never play a **Smasher / River / Viktor** list, the trio players bring most; and the matchups among the top decks are mostly the model's prediction, not their own games. |


## 1. Blind spots, ranked by how much they matter for a regional

The library had 124 deck files on 2026-12-07, 122 of them rated (`src/data/ratings.json`: 88,954 Hard games from 25 events and 11 rating runs, all on SIM_VERSION 13). The two unrated files are the tournament build (`-eor`, left out of ratings by design) and the list added from a video on 2026-12-06, which the rating series will play first as an arrival.

### 1.1 The tuning field has no Smasher / River / Viktor list, the trio players bring most

Every deck tool that measures a change plays a fixed field:

- `npm run remeasure` plays the 7 meta decks only (`--field meta`, the only field it offers).
- The forge plays the 7 meta decks, or those plus the library's top N lists with `--field-top N`.

The 7 meta decks are choom.gg's lists. Four of them rate under 46% against the library (GRY Trauma Team 39.1%, RRB Wakako Midrange 38.9%, Rainbow Fixer Stuff 41.7%, YYB Rogue Gear 45.4%). None is a Smasher / River / Viktor (RYY) list. The top 7 lists by rating are all Red/Green: four V / Jackie / Padre (RGG) lists, two Smasher / V / Saburo (RRG) lists and a Dexter / Jackie / Padre (RGG) list.

What players bring is different. The outside figures in `src/data/outsideMeta.json` (collected 2026-11-23) give the two most-played trios as:

| Event (site's own figures) | Alt / Hanako / Jackie (BBG) | Smasher / River / Viktor (RYY) |
|---|---|---|
| Discord 5k Celebration (86 players) | 20.9% of players | 17.4% |
| Collectors Campus Friendly (37 players) | 13.5% | 10.8% |
| Season-1 ranked report (4,059 players) | 17.3% | 14.6% |

Among the 38 Showdown winners in the library the pills are RYY 10, BBG 9, RGG 7, RRG 7, RBB 2, BYY 1, BGG 1, RRY 1.

So a change to a top deck is measured mostly against weak decks and mirrors, and never against the most common rival trio. This matters most for the recommended deck: a change could cost against RYY and nothing in the tools would see it. Section 3 adds one scratch measurement against a field built from the common trios, to show the size of the gap; the tools themselves were not changed.

### 1.2 The top lists were never forged; the recommended deck only against one opponent at a time

Of the 40 best-rated lists, only 4 carry a forge or optimizer adoption line (S4-07 Cross, S2-05 Counter, Ladder: V / Smasher / Padre, Ladder: Jackie / Alt / Hanako; the last two from older simulator versions). Every imported list, which is most of the top 25, is the player's list as published.

The recommended deck, Collectors Campus Friendly #2: Smasher / V / Saburo (RRG), was optimized only per matchup, on 2026-12-04: one-card swaps against four single opponents with the Medium bot (`reports/optimize-import-collectors-campus-friendly-2-…-vs-*`), and sideboard swaps with the Hard bot (`reports/sideboard/`). No change to its main deck had been measured against a field with the Hard bot before today. The change ledger held no game for it (`data/ledger/` had 8 files, all SIM_VERSION 9).

### 1.3 The matchups among the top decks are mostly the model's prediction

`public/data/h2h.json` shrinks each pairing toward the power ratings' prediction with a weight of 334 games (`model.priorGames`). The top pairs have 100 games each (the matchup block of the rating series). So a top pairing's estimate is about 23% its own record and 77% the prediction from the two ratings.

For the recommended deck the closest pairings are all near even:

| Opponent | Shrunk estimate | Own record |
|---|---|---|
| RRG Dexter Midrange | 50% | 47 of 100 |
| Showdown Nov 29: Dexter / Jackie / Padre (RGG) | 50% | 43 of 100 |
| Showdown week Dec 3 #29: V / Jackie / Padre (RGG) | 52% | 48 of 100 |
| Showdown week Dec 3 #28: V / Jackie / Padre (RGG) | 52% | 48 of 100 |
| Showdown week Dec 3 #25: V / Jackie / Padre (RGG) | 53% | 52 of 100 |

A record of 100 games has a 95% range of about ±10 points. A real rock-paper-scissors among the top decks of 5 points or so would not show here. The fitted pair spread is small (ρ 0.003), so the model itself says such cycles are rare across the whole library; it cannot say much about one pair.

### 1.4 Two trios where our games and players' results disagree

| Trio | Players' result (site's figures) | Our best list |
|---|---|---|
| Smasher / Reyes / River (RYY) | won the Discord 5k; 31-11 there (73.8%), 10-8 at Collectors Campus | Showdown week Dec 3 #32: 49.8% ±2.6 (909 games); the other rated list, Discord 5k #1, 45.5%; a third, from a video, unrated |
| V: Corporate Exile / Wakako / Rogue (BBY) | won Collectors Campus, 11-1 | Collectors Campus Friendly #1: 49.9% ±2.7 (840 games) |

For the two most-played trios our games and the players' agree: both are near even (BBG 46 to 50% outside, 47 to 59% here; RYY 47 to 51% outside, 38 to 58% here). The two above are small samples outside (12 and 42 games), so they may be one strong player each. They may also be lists the Hard bot plays badly. Nothing here can tell which; a person who knows the decks could. The recommended deck's shrunk estimate against our two Smasher / Reyes / River lists is 68% and 72%, but on 19 and 0 games of their own: almost all of it is the two ratings. If those lists are really stronger than our games say, this is where the recommended deck's figures are least sure. Against the BBY list it is 69% (14 of 17).

### 1.5 Trios players bring that the library has no list of

From the same outside figures: Smasher / River / Rogue (1.2 to 2.3% of players), Dexter / Judy / V (2.3%), Reyes / River / V: Corporate Exile (1.1 to 1.2%), Smasher / Hanako / Padre and Hanako / Jackie: Mama's Favorite / V (2.7% each of 37 players). Each is small. Together about 5 to 8% of a field. The library covers 59 to 68% of each outside field's share by trio; the rest is a long tail.

### 1.6 Game plans: the recommended deck and most top lists have none yet

44 library decks have only a `needs-owner` placeholder note (`importedPlaceholder` in `src/content/deckObjectives/imported.ts`). Among them are 15 of the 25 best-rated lists, and the recommended deck itself. Its tournament build has a full draft note (`builds.ts`), so the owner has a plan on the deck page through the build. The build's note agrees with its list and with the figures above (its risk line calls the Dexter / Jackie / Padre pairing "about even", which the head-to-head file still says). The other drafted notes were not read line by line for this review.

### 1.7 What is not a blind spot

- **Rating width.** Every rated deck's 90% range is within ±3.0 points (the rating series' rule); the recommended deck's is ±1.5 on 2,328 games, rank range 1 to 2.
- **Field weighting.** Weighting the opponents by the Showdown winners' pills, or by each outside event's trio shares, keeps the order of the top 12 decks. The recommended deck stays first: 64.9% against the Showdown pills' mix, 65.0 to 65.3% against the three outside fields, against 67.3% against the library.
- **Missing staples.** No top-6 list lacks a card that 12 or more of the top 20 lists play, except RRG Dexter Midrange (no MaxTac AV, no Memory Relapse), Showdown Nov 29: Dexter / Jackie / Padre (no Peace Offering) and one V / Jackie / Padre list (#25, no Synapse Burnout). The recommended deck plays every one of them.
- **41-card list.** Showdown Nov 29: Dexter / Jackie / Padre (RGG) plays 41 cards (legal at 40 to 50). Cutting one was not measured.

## 2. Which decks, and why

1. **The recommended deck**, Collectors Campus Friendly #2: Smasher / V / Saburo (RRG). It is what the owner will play. Its main deck had never been measured against a field with the Hard bot (1.2). Three one-card ideas came from earlier runs and the bot's own card statistics:
   - MaxTac AV is the swap earlier runs kept finding: adopted against the Dexter / Jackie / Padre list on Medium (for Memory Relapse) and on Hard between games (for 6th Street Recruits), and the change that made two Season 4 lists (S4-07 +5.8 points, S4-18 +4.9, Medium).
   - Carnage at the Colosseum has the lowest "Δ when drawn" in the list (−7.3 points, 95% −13.7 to −0.4, drawn in 731 of 968 games; an association, from the Hard telemetry of 2026-12-04).
   - Synapse Burnout is sold in 921 of its 963 uses from hand, so it works as an Eddie, not a card.
2. **RRG Dexter Midrange**, the backup. It is the only top-6 list without MaxTac AV or Memory Relapse (1.7).
3. **Showdown week Dec 3 #29: V / Jackie / Padre (RGG)**, the best list of the trio with the most lists near the top, and the recommended deck's closest kind of opponent.
4. **Discord 5k #7: Smasher / River / Viktor (RYY)**, the best list of the trio players bring most, and of the most common Showdown pill.

The last two are measured to learn whether the opponents the owner will meet most have an easy improvement our figures leave out. Neither changes the owner's own deck.

## 3. What was measured

All games on SIM_VERSION 13 with 8 worker threads, on 2026-12-07: about 62,800 games in all, about 53,500 of them Hard.

### 3.1 Re-measurements of the recommended deck (Hard, the 7 meta decks)

`npm run remeasure -- import-collectors-campus-friendly-2-smasher-v-saburo-rrg.txt --cut "<card>" --add "MaxTac AV" --bot hard --cache --threads 8 --out data/evidence/remeasure-2026-12-07-decks.json`: 1,120 paired games each (2,240 games), seeds 5,000,000 to 5,001,119, the before-list's games shared.

| Change | Paired gain, 95% | Same result in both | Verdict |
|---|---|---|---|
| −1 Memory Relapse, +1 MaxTac AV | −0.6 [−2.4, +1.1] | 91.0% | could not tell; no sign of a gain |
| −1 6th Street Recruits, +1 MaxTac AV | −0.1 [−1.9, +1.7] | 90.3% | could not tell; no sign of a gain |
| −1 Carnage at the Colosseum, +1 MaxTac AV | +2.2 [+0.4, +4.1] | 90.3% | one of three tries: confirmed below |

Three changes were tried on the same games, so the third interval is not a finding by itself (Bonferroni over three would give about −0.0 to +4.4). Before playing more, the rule was written down (in the run's script, quoted here): *fresh seeds; recommend only if the fresh games' 95% lower bound is above +1 point, the tools' adoption bar.*

**The fresh confirmation** (seeds 6,000,000 to 6,003,359, 3,360 paired games, 6,720 Hard games, row `cc2-carnage-maxtac-hard-fresh`):

- Paired gain **+1.7 points, 95% +0.6 to +2.8**; win rate 67.8% before, 69.5% after; 89.9% of games the same.
- By opponent (480 games each): BBG Cunningham Econ −1.0, GRY Trauma Team +3.5, Rainbow Fixer Stuff +2.3, RRB Wakako Midrange +1.5, RRG Dexter Midrange +3.1, RRY Smasher Aggro 0.0, YYB Rogue Gear +2.5. No sign that they differ by more than chance (χ² 7.8 on 6 df, p 0.26).
- Going first +1.6, going second +1.8.

So against the 7 meta decks the change is better than no change, but the lower bound (+0.6) is under the 1-point bar: **could not tell** under the adoption rule.

### 3.2 The same change against a field built from the common trios (scratch)

Section 1.1 says the meta decks are not what a regional brings. So the same change was played against seven lists that stand for the common trios, one each: Discord 5k #7 (Smasher / River / Viktor, RYY), Ladder: Jackie / Alt / Hanako (BBG), Showdown week Dec 3 #29 (V / Jackie / Padre, RGG), Showdown week Dec 3 #4 (Smasher / V / Saburo, RRG), Showdown week Dec 3 #1 (Smasher / V / Padre, RRG), Showdown week Dec 3 #32 (Smasher / Reyes / River, RYY) and RRG Dexter Midrange.

This is `npm run remeasure`'s own code and layout with the field swapped (a scratch script, `regional.mts`, that hands `remeasure()` a library in which those seven are the "meta" decks; always `--dry-run`, so no row was written: the row format says the field is the meta decks). Hard, 2,240 paired games, seeds 7,000,000 to 7,002,239:

- Paired gain **+0.8 points, 95% −0.6 to +2.1**; win rate 55.0% before, 55.7% after.
- By opponent (320 games each): Smasher / River / Viktor −1.6, Smasher / V / Padre +0.3, V / Jackie / Padre −0.6, Smasher / Reyes / River +0.6, Smasher / V / Saburo +0.6, Jackie / Alt / Hanako +2.2, Dexter Midrange +3.8. χ² 5.0 on 6 df, p 0.55.

That interval crosses zero, so a second run on fresh seeds was set before it was played, with its rule (in the run's script, quoted here): *seeds 7,100,000 and up, 4,480 paired games; judge the two runs pooled (6,720 paired games) at z = 2.24 (two looks, Bonferroni); recommend if the lower bound is above +1 point, call it no gain worth making if the upper bound is below +1, otherwise could not tell.*

The second run (4,480 paired games, 8,960 Hard games):

- Paired gain **+1.0 points, 95% +0.0 to +1.9**; win rate 56.6% before, 57.5% after; 89.2% of games the same.
- By opponent (640 games each): Smasher / River / Viktor −0.2, Smasher / V / Padre +0.2, V / Jackie / Padre +1.7, Smasher / Reyes / River +1.6, Smasher / V / Saburo +2.5, Jackie / Alt / Hanako 0.0, Dexter Midrange +1.1. χ² 3.8 on 6 df, p 0.71.

**Pooled, the two runs** (6,720 paired games, computed from the cached games): **+0.91 points, interval at z = 2.24 +0.01 to +1.80** (95%: +0.13 to +1.69). The lower bound is under +1 and the upper bound over it: **could not tell.**

**All fresh Hard games of this change together** (the meta 7's 3,360 and the trio field's 6,720; the first 1,120, which chose it, left out): **+1.17 points, 95% +0.54 to +1.80, 10,080 paired games**. This is the best single figure for it. It says a real gain is likely, of about one point a game and probably under two. Against the two trios players bring most it shows nothing either way (Smasher / River / Viktor −1.6 and −0.2; Jackie / Alt / Hanako +2.2 and 0.0).

### 3.3 Forge runs (Medium screening, Hard confirmation, change ledger)

Each: `npx tsx scripts/forge.ts <deck> --gens 1 --field-top 7 --bot medium --confirm-bot hard --cands 10 --nominees 3 --until-settled --budget 20000 --ledger --ledger-dir data/ledger --cache --threads 8 --out <scratch dir>` (budget 30,000 for the recommended deck). The field is the 7 meta decks and the library's top 7 lists by rating, one entry per list. `--out` keeps the forged list and the reports out of the repository; the ledger is in `data/ledger/`. Screening: 140 Medium games a swap on the baseline's seeds. Confirmation: stages of 280 paired Hard games up to 1,120, α 0.05 over 3 nominees and 4 looks, adopt above +1 point; "until settled" goes on while 10,000 held-out games could settle it.

| Deck | Nominee (screening gain, Medium) | Held-out paired gain (Hard, corrected interval), games | Verdict |
|---|---|---|---|
| Collectors Campus Friendly #2 (RRG) | −1 Synapse Burnout, +1 MaxTac AV (+4.3) | −0.7 [−4.8, +3.4], 560 | could not tell (stopped: no gain) |
| | −1 Synapse Burnout, +1 6th Street Recruits (+3.6) | −2.0 [−6.8, +2.9], 560 | could not tell (stopped: no gain) |
| | −1 Peace Offering, +1 MaxTac AV (+2.1) | 0.0 [−4.4, +4.4], 560 | could not tell (stopped: no gain) |
| RRG Dexter Midrange | −1 Meredith Stout, +1 MaxTac AV (+4.3) | +2.0 [−0.8, +4.8], 1,400 | could not tell (out of reach: about 11,700 games needed) |
| | −1 Bonnie and Clyde, +1 MaxTac AV (+3.6) | −0.4 [−4.9, +4.2], 560 | could not tell (stopped: no gain) |
| | −1 Bonnie and Clyde, +1 Johnny Silverhand (+2.1) | −0.1 [−2.8, +2.6], 840 | could not tell (stopped: no gain) |
| Showdown week Dec 3 #29 (RGG) | −1 Satori, +1 Overwatch: Panam's Gift (+3.6) | +0.4 [−1.3, +2.2], 1,120 | could not tell ("no difference" strength) |
| | −1 Wild in the Streets, +1 Overwatch (+2.1) | +1.4 [−0.7, +3.6], 1,120 | could not tell (out of reach: about 71,000) |
| Discord 5k #7 (RYY) | −1 Adrenaline Converter, +1 Jackie Welles: Ride or Die Choom (+5.0) | 0.0 [−5.3, +5.3], 560 | could not tell (stopped: no gain) |
| | −1 Mandibular Upgrade, +1 Jackie Welles: Ride or Die Choom (+4.3) | +1.4 [−1.0, +3.8], 1,120 | could not tell (out of reach: about 84,500) |
| | −1 Mandibular Upgrade, +1 Maelstrom Goons (+3.6) | −0.4 [−5.3, +4.6], 560 | could not tell (stopped: no gain) |

Games: 3,780 for the recommended deck (2,240 Hard), 5,740 for Dexter Midrange (4,200 Hard), 4,900 each for the other two (3,360 Hard). No change was adopted. The screening gains (+2 to +5 points on 140 games) did not hold on held-out games: the 11 nominees averaged +3.5 points in screening and +0.1 on held-out games, as the forge's history says to expect (`index.health`: screening overstates held-out gains by 2 to 4 points).

### 3.4 The backup's nominee on fresh games

The one nominee with a positive held-out figure and room to settle was the backup's −1 Meredith Stout: Stone Cold Corpo, +1 MaxTac AV. It was played again on fresh Hard games, on both fields, and the rule was written before the second result was in (written down at 01:42, before the result): *pool the two fresh runs (4,480 paired games); 95% interval; recommend for the backup if the lower bound is above +1 point, else could not tell.*

- **The 7 meta decks** (`npm run remeasure -- meta-rrg-dexter-midrange.txt --cut "Meredith Stout: Stone Cold Corpo" --add "MaxTac AV" --bot hard --games 2240 --seed 6100000 --cache --threads 8 --out data/evidence/remeasure-2026-12-07-decks.json`, a recorded row): **+2.2 points, 95% +0.9 to +3.5**, 2,240 paired games; 69.3% before, 71.6% after. By opponent (320 each): Cunningham Econ +0.3, Trauma Team +3.8, Rainbow Fixer +1.3, Wakako Midrange +1.3, Dexter Midrange (the mirror) +3.8, Smasher Aggro +5.3, Rogue Gear 0.0; χ² 7.8 on 6 df, p 0.25.
- **The common-trio field** (scratch, as in 3.2, with the recommended deck in Dexter Midrange's own seat; seeds 7,300,000 and up): **+1.7 points, 95% +0.3 to +3.2**, 2,240 paired games; 54.8% before, 56.6% after. By opponent (320 each): the recommended deck +0.6, Smasher / River / Viktor +1.6, Smasher / V / Padre +4.7, V / Jackie / Padre −0.3, Smasher / Reyes / River +3.4, Smasher / V / Saburo +0.9, Jackie / Alt / Hanako +1.3; χ² 4.9 on 6 df, p 0.55.
- **Pooled** (4,480 paired games, computed from the cached games): **+2.0 points, 95% +1.01 to +2.96.**

The lower bound clears +1 point, just: **recommended for the backup, by the rule set before the games.** Three separate sets of Hard games agree on the size (the forge's 1,400 held-out games +2.0, the meta decks +2.2, the trio field +1.7). Under the forge's own staged rule, which spends its error over more looks, the same change was "could not tell"; the difference is the rule, not the games.

### 3.5 A wider second search on the recommended deck

The first forge's three nominees stopped at 560 games, and its cuts came from a 140-game baseline. So a second forge searched again with more screening: `npx tsx scripts/forge.ts import-collectors-campus-friendly-2-smasher-v-saburo-rrg.txt --gens 1 --seed 2 --games 280 --screen-rounds 3 --initial-cands 30 --cands 8 --field-top 7 --bot medium --confirm-bot hard --nominees 3 --until-settled --budget 40000 --ledger --ledger-dir data/ledger --cache --threads 8 --out <scratch dir>`. The swap generator offered 12 swaps (not 30), screened by successive halving in three rounds on their own seeds. Confirmation in stages of 560 paired Hard games up to 2,240.

| Nominee | Held-out paired gain (Hard, corrected), games | Verdict |
|---|---|---|
| −1 Industrial Assembly, +1 MaxTac AV | +1.0 [−0.5, +2.5], 2,240 | could not tell (out of reach) |
| −1 Satori: Sword of Saburo, +1 MaxTac AV | +1.3 [−0.2, +2.9], 2,240 | could not tell (out of reach) |

9,896 games (6,720 Hard). **No change adopted.**

### 3.6 What the recommended deck's results add up to

Ten one-card changes were measured on Hard. Three that put a third MaxTac AV in for a card the deck plays (Carnage at the Colosseum +1.17 on 10,080 fresh games, Industrial Assembly +1.0 and Satori: Sword of Saburo +1.3 on 2,240 each) all point to about one point. The same card in for Memory Relapse (−0.6, 1,120 games), Synapse Burnout (−0.7, 560) or Peace Offering (0.0, 560), or a cut of 6th Street Recruits (−0.1, 1,120), showed nothing. There is no clean story in which cards to cut: the three that point to a gain are sold for Eddies in 55 to 79% of their uses, the three that do not in 79 to 96%. A real gain of one point a game cannot be told from the 1-point bar without far more games than a week allows (the forge put it beyond 100,000). Against these fields and with this bot, the list is about as good as one-card changes make it.

The evidence page shows each re-measurement row by itself. It does not know that the first Carnage row (1,120 games, "strong") was the best of three tries on the same games; the fresh row (3,360 games) is the one to read.

## 4. Per-deck findings

**Collectors Campus Friendly #2: Smasher / V / Saburo (RRG), the recommended deck.**
- 67.3% against the library (90% 65.8 to 68.8, 2,328 games), rank 1 to 2. Weakest against the Green/Red decks: 57.6% against RGG lists on average, 50 to 53% against the five best of them, each on 100 games of its own (1.3).
- Against the two trios players bring most: 68.6% against RYY lists, 66.4% against BBG lists (model estimates over every rated list of the pill).
- Plays every card that 12 or more of the top 20 lists play. Several cards are mostly sold for Eddies (Synapse Burnout in 96% of its uses, Peace Offering 88%, Industrial Assembly and Memory Relapse 79%; Hard telemetry of 2026-12-04, 968 games).
- No one-card change clears the adoption bar (3.1 to 3.6). The third MaxTac AV for a Carnage at the Colosseum is the best measured idea at about +1 point.
- Its game plan is a placeholder; the tournament build's note is the plan to read (1.6).

**RRG Dexter Midrange, the backup.**
- 66.1% against the library (90% 65.0 to 67.2, 4,526 games), rank 1 to 4: statistically tied with the pick.
- The only top-6 list with no MaxTac AV. −1 Meredith Stout: Stone Cold Corpo, +1 MaxTac AV: +2.0 points (95% +1.01 to +2.96, 4,480 fresh paired games), recommended by the rule set before the games (3.4).
- It is a choom.gg meta deck: its file is one of the 7 lists every tuning tool plays against. See the recommendation for how to apply the change without moving that field.

**Showdown week Dec 3 #29: V / Jackie / Padre (RGG).**
- 64.6% (90% 63.1 to 66.1, 2,317 games). The best of 8 lists of the trio; 5 of the top 13 lists are this trio.
- No change adopted. −1 Wild in the Streets, +1 Overwatch: Panam's Gift +1.4 [−0.7, +3.6] on 1,120 games is the only lead; out of reach.

**Discord 5k #7: Smasher / River / Viktor (RYY).**
- 58.2% (90% 56.8 to 59.6, 3,145 games). The best of 13 lists of the trio players bring most.
- No change adopted. Its two Gears (Mandibular Upgrade, Adrenaline Converter) were the forge's cuts; a Jackie Welles: Ride or Die Choom for a Mandibular Upgrade +1.4 [−1.0, +3.8] on 1,120 games, out of reach.

## 5. Recommendations for the owner

1. **Keep the recommended deck and its tournament build as they are.** Nothing measured clears the bar. If you want one change anyway, the only one with fresh Hard evidence on its side is −1 Carnage at the Colosseum, +1 MaxTac AV: about +1 point a game (95% +0.5 to +1.8), shown better than no change but not shown to clear 1 point. Your call; the rule says keep. If you make it in the tournament build, also take the sideboard's MaxTac AV out (it would be a fourth copy; the tournament rules' limit of three copies of a card name may count the sideboard) and put the Carnage at the Colosseum there.
2. **If you switch to the backup, play RRG Dexter Midrange with −1 Meredith Stout: Stone Cold Corpo, +1 MaxTac AV.** Held-out Hard figure +2.0 points, 95% +1.01 to +2.96, 4,480 paired games (2,240 against the 7 meta decks, a recorded row; 2,240 against the common-trio field, scratch). To put it in the library without moving the meta field, save it as a copy, not over the meta list: for example `data/decks/custom/rrg-dexter-midrange-maxtac.txt`, the meta file's list with `2 Meredith Stout: Stone Cold Corpo` and `1 MaxTac AV`. A new library list needs a deck note (`tests/deck-objectives.test.ts`) and is unrated until the rating series plays it (arrivals first). Or keep it for the event only, as a deck saved in the browser (My decks). Re-measure it any time with `npm run remeasure -- meta-rrg-dexter-midrange.txt --cut "Meredith Stout: Stone Cold Corpo" --add "MaxTac AV" --bot hard --games 2240 --seed 6100000 --cache` (the games are in the game cache, so it is instant on this PC).
3. **Give the tuning tools a field the regional brings (a decision, not done here).** Both `remeasure` (meta decks only) and the forge (`--field-top N`) miss Smasher / River / Viktor and play four decks rated under 46%. A `--field` that names lists, or a "regional" preset (one list per common trio, weighted as the outside figures and the Showdown pills say), would measure changes where they matter. The scratch script in the appendix is a working sketch.
4. **Write the recommended deck's own game plan** (or point its deck page at the build's note). 15 of the top 25 lists have only a placeholder.
5. **Look at the two trios where players' results and ours disagree** (Smasher / Reyes / River; V: Corporate Exile / Wakako / Rogue), if you know someone who plays them. Our games may be missing how they are played.

## 6. What was left unmeasured, and why

- **Two-card changes and package moves** for the recommended deck (`--cards-per-change 2`, `--package-moves`). One-card changes came out near zero; a two-card change has a larger search and needs about twice the games to see the same gain. A week before the event, the noise would be larger than the likely gain.
- **Changes to the BBG and RRG Smasher / V / Padre lists.** The two forges on the common rivals found nothing, and the owner does not play them.
- **Sideboard plans against the common trios** (`scripts/optimize.ts --vs <opponent> --sideboard`). They were run for four opponents on 2026-12-04; Smasher / Reyes / River and V / Jackie / Padre were not among them. The owner could ask for those two.
- **The 41-card Showdown Nov 29 list** cut to 40, and the video list (unrated until the series plays it).
- **Whether the Hard bot misplays the two disagreeing trios** (1.4). That needs a person who knows the decks, or game records of strong players (docs/GAME_RECORD.md), not more bot games.
- **Matchups among the top decks** beyond the 100 games each (1.3). A 5-point cycle would need about 1,500 games a pairing to show; the rating series' matchup block stops at 100.

## Appendix: the common-trio field (scratch script)

The figures in 3.2 and 3.4 marked "scratch" came from this script, run from the repository root with `npx tsx regional.mts <deck> --cut <card> --add <card> --bot hard --games N --seed S --threads 8 --cache`. It hands `remeasure()` (`scripts/remeasure-run.ts`) a library in which the seven field lists are the meta decks, and always adds `--dry-run`, so nothing is written. `REGIONAL_FIELD` (comma list of deck files) overrides the field; for the backup, the recommended deck took Dexter Midrange's place.

```ts
import { pathToFileURL } from 'node:url';
const root = process.cwd() + '/';
const imp = (p: string) => import(pathToFileURL(root + p).href);
const { loadLibrary, runJobs, closeGamePool } = await imp('scripts/lib-node.ts');
const { remeasure } = await imp('scripts/remeasure-run.ts');
const { cliGameCache } = await imp('scripts/game-cache.ts');
const REGIONAL = [
  'import-discord-5k-7-smasher-river-viktor-ryy.txt',
  'ladder-bbg-jackie-alt-hanako.txt',
  'import-showdown-week-dec-3-29-v-jackie-padre-rgg.txt',
  'import-showdown-week-dec-3-4-smasher-v-saburo-rrg.txt',
  'import-showdown-week-dec-3-1-smasher-v-padre-rrg.txt',
  'import-showdown-week-dec-3-32-smasher-reyes-river-ryy.txt',
  'meta-rrg-dexter-midrange.txt',
];
const field = process.env.REGIONAL_FIELD ? process.env.REGIONAL_FIELD.split(',') : REGIONAL;
const lib = loadLibrary().map((d: any) => ({ ...d, kind: field.includes(d.file) ? 'meta' : d.kind === 'meta' ? 'guide' : d.kind }));
const code = await remeasure([...process.argv.slice(2), '--dry-run'], {
  out: (l: string) => console.log(l),
  err: (l: string) => console.error(l),
  play: (jobs: any, o: any) => runJobs(jobs, o),
  cache: cliGameCache,
  library: () => lib,
});
await closeGamePool();
process.exit(code);
```

Its printout says "against the 7 meta decks"; read that as the seven lists above. The pooled figures were computed from the same games read back from the game cache (every game a hit).
