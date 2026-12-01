# Randomness audit (LUCK-1)

> Status: written as found on commit 54e1ea2. Several findings were fixed the same night; section 8 says which.

Written 2026-12-01 on commit 54e1ea2, SIM_VERSION 13. Nothing in the simulator or the data was changed.
Numbers come from the recorded files, or from small runs made for this audit. Each says which. `[name]` after a number
is the script that made it (Appendix A). Where a line number is given it is from that commit; the function name is given
too, because lines move.

## 1. One-page summary

**Luck is big in this game, and one game tells you little.**

- Two decks picked at random from our 71: the weaker one wins 37% of single games and 32% of best-of-threes.
- Two decks from our top 16: the weaker one wins 46% of single games and 44% of best-of-threes.
- For a random pair of the 71, the decks explain about 10% of who wins a game and the seat about 3%. The other 87% is
  luck in the shuffles and dice. In the top 16 the decks explain 1%.
- Going first wins 58.9% of games between even decks. So going first instead of second moves you about 18 points, not 9.
- The best-rated deck wins our own 71-deck event only 14% of the time, and makes the top 8 about 55% of the time.
- In events 26 to 30 the same deck's finishes swung by 34 places on average (best to worst). Pure chance predicts 34.
  Nothing about those swings needs an explanation beyond luck.

**What is sound.**

- No recorded game is counted twice. No seed is used by two recorded games: 74,171 games, 74,171 seeds.
- The power ratings predict games they never saw as well as they claim to. The underdog won 39.6% of the event games
  where the rating (fitted without events) said 39.2%.
- Deck tests (forge, optimizer, Deck Lab) play both lists on the same games. That cuts the noise to about one sixth.
- Confirmation games are never the games that nominated a change (checked: 0 of them in the ledger).
- Most statistics built since November carry an interval, shrinkage or a multiple-testing rule (section 4).

**What is not sound.** Worst first. Details in sections 5 and 7.

1. **A wrong sentence on every deck page and guide with statistics.** "Best matchup: X (100% over 8 games). Worst: Y (13% over 8
   games)." It picks the best and worst of 70 results of 8 games each. The "worst" reads 7% on average. The ratings say
   43%, and the recorded games of those same pairs say 47%. In 20 of 71 decks the "worst matchup" is one the ratings
   favour. It names the true worst (by rating) 2 times in 71. **New; removed the same night (STAT-4).**
2. **The Matchup Lab plays the same seeds again and again** when you test against all decks: 2,800 games on 343 seeds. The
   games share your opening hand, so they count as fewer games. And pressing the button again plays the very same games.
   **New.**
3. **The ranges of the 20 most-played decks are a little too narrow.** They say 90%, they cover about 84% (if the pairings differ as much as our own estimate says). The model does
   not know that some pairings differ from the ratings. **New.**
4. "Ranges that overlap are not meaningfully different" is wrong. Of the 742 pairs whose ranges overlap, 115 are
   different at 95%. (Fixed: STAT-2.)
5. Deck tiles lead with the raw Swiss record. It is off by up to 9.6 points from the rating. (Fixed: STAT-1.)
6. Card lists sorted by "Δ when drawn" are half noise. Only 14% of the rows shown are clearly different from zero. **New.**
7. Titles and top-8 counts are nearly all luck among our good decks. (Marked: STAT-2; the numbers: LUCK-2.)

There is **no seed collision among the games any rating or evidence number uses.** There are overlaps between tools
(section 3), and one to avoid in future: an event with the id or seed 1000 or more meets the rating series' seeds.

## 2. Where randomness comes from

### 2.1 Inside one game

There is one random stream per game. It is a small generator called mulberry32 (`src/engine/rng.ts`, `nextRandom`). Its
whole state is one 32-bit number in the game (`GameState.rng`). It starts at the game's seed (`engine.ts`, `Game.create`,
line 95–98). A seed above 2³² is cut to 32 bits at the first draw (`| 0`).

Every random event of the game takes the next number from that one stream, in order:

| What | Where |
|---|---|
| Who goes first, only when the caller does not say | `src/engine/engine.ts:160` |
| Both decks and both Legend rows shuffled | `engine.ts:163-164` |
| Mulligan: the hand goes back, the deck is shuffled again | `engine.ts:277` (`mulligans`) |
| Gig dice: roll in, and re-roll | `src/engine/game/gigs.ts:25, 36` |
| An equipped Unit put under the deck: order of the cards | `src/engine/game/zones.ts:126` |
| "The rest on the bottom in a random order" (searches) | `src/engine/scripts/helpers.ts:102`, `scripts/blue.ts:261` |

That is all. No other engine code draws a number (grep for `randInt|shuffleInPlace|nextRandom` in `src/engine`). Calling
a face-down Legend is a blind pick, but it is settled by the shuffle at the start.

**What one shared stream means.** If one player makes a different choice, and that choice uses one more or one fewer
random number (a mulligan, a search, one more die), then every later shuffle and every later die changes as well. So two
"paired" games start alike and drift apart. The pairing still saves a lot (6.4), because most games never drift.

**Who goes first is usually not from the stream.** Every script and every event passes it in:

- Events: game 1 is a "coin" made from the match's seed (`firstPlayer` / `hashBit`, `src/lib/eventFormats.ts`); after that the loser
  goes first.
- Series, season, forge, gate, optimizer, Lab, telemetry: seats alternate.
- Play: you pick, or "random" leaves it to the game's stream (`src/ui/pages/Play.tsx:202`).

The event coin is not really random. It walks through the tables in a regular pattern (event 26, round 1:
`11010010110100101101001011010010110`). Every round of events 26 to 30 gave 16 to 19 first seats to seat A out of 35
tables; a fair coin would spread about ±3. Over all 7,148 standard matches seat A went first in 50.00% [luck]. So it is
fairer than a coin, not biased. No change needed.

### 2.2 The bots

Bots have their own stream, apart from the game's. It is a simple generator (`HeuristicAgent.rand`,
`src/ai/heuristic.ts:381`). The seat's bot starts at the game seed; seat B at the game seed + 7777 (Matchup Lab: + 999).

| Tier | What is random |
|---|---|
| Easy | Nothing (`noise: 0`, `src/ai/tiers.ts:43`) |
| Medium | Each main-phase action's score gets a random amount of up to ±0.75 points (`noise: 0.15` × 10 × a half, `heuristic.ts:607`). Ties go to the first option (must beat by 0.01) |
| Hard | The same noise in its first look. Its top 3 are then played out without noise, in **one** re-dealt world taken from the game's own state (no `deepWorlds`, `heuristic.ts:634` and `rolloutMove`). Reactions use 3 worlds (`deepReactions: 3`, line 1129) |
| Mixed | Each seat is Hard or Medium, decided by a hash of the seed (`tiers.ts`, `tierBot`) |

**How much the bots' noise matters.** 1,971 Medium games, each deal played four times with other bot seeds: two
replays with different bot seeds had a different winner 5.3% of the time. 89% of the outcome is fixed by the decks, the deal and the seat [play `botnoise`, bn]. (Medium
only. Hard was not measured.)

**A weakness, small.** The bots' generator gives nearly the same first number for neighbouring seeds: seeds s, s+1, s+2, s+3
gave 0.439, 0.440, 0.440, 0.441. The correlation between neighbours is 0.998 for the first draw and 0.5 for the second.
So the 224 games of a forge block all share almost the same noise on the bot's very first decision. It has no visible
effect on results: the leftover luck of neighbouring games in the rating runs correlates 0.002 ± 0.006 [luck]. It is
worth fixing only together with another bot change, because it moves every game (LUCK-3).

**No peeking.** Every lookahead copies the game and then hides what the bot cannot know: `hideInfo`
(`heuristic.ts:1804`) reshuffles both decks, re-deals the rival's hand and permutes face-down Legends. Every
place a bot makes a copy to look ahead calls it (lines 859, 869, 896, 963, 1070, 1103, 1197; the reviewer's copies at
230, 257, 352). The copy's dice are then later numbers of the stream than the real game's, so a bot cannot see its next
die. I read the code; I did not test it statistically.

### 2.3 Every other seeded thing

| Tool | Seeds | Where |
|---|---|---|
| Event, Swiss and cut | event id × 1,000,000 + round × 10,000 + table × 10 + game; cut: + 900,000 + cut round × 10,000 | `tournament.ts` `runTournament` / `runBracket` |
| Event, arranged by hand | hash of event seed and match key, × 10 (under 1,000,000,000) | `eventFormats.ts` `matchSeedBase` |
| Swiss pairing order | own generator from the event seed × 7919 + 13 | `eventFormats.ts` `pairingRng` |
| Runner (browser) | a new random six-digit event seed (100,000–999,999) | `eventDraft.ts:302` |
| Sealed pools (added 2026-12-01, MOD-4) | a hash of event seed, format, entrant and pack, 2³¹ and more; used to draw cards, never a game | `sealedPools.ts` `packSeed` |
| Sealed builder: fit, development, held out (added 2026-12-01, MOD-5) | pools and games from 250,000,000, 259,000,000 and 270,000,000; no rating, event or page reads them | `sealed-fit.ts`, `sealed-build-check.ts` |
| Rating series | 1,000,000,000 + run × 100,000 + game | `seriesPlan.ts:42` |
| Season round robin | season × 1,000,000 + game | `season.ts:655` |
| Season breeding / screen / gate | 1000 + season × 77 / season × 1,000,000 + 600,000 / + 700,000 and + 800,000 | `season.ts:479`, `breeder.ts:527`, `breedGate.ts:93` |
| Gate command line | 7,000,000 and 7,100,000 | `breedGate.ts:95` |
| Forge | 100,000 × generation + (0 to 89,999 from `--seed`, default 1); confirmation 50,000 later | `forge.ts:324, 251, 512, 668` |
| Optimizer | 424,242 screening; 777,777 and up confirming | `optimize.ts:101` |
| Re-measurements | 5,000,000 and up | `remeasure-run.ts:23` |
| Package effects | 9,000,000 and up (all lists the same block) | `package-effects-run.ts:29` |
| Telemetry, card table, `sim` | 1 and up | `sim-flags.ts:10`, `simulate.ts:74` |
| Deck Lab tune / breed test | random base 500,000–508,999 + 10,000 × generation; 77,000 | `deckLab.ts:529`, `breedGate.ts:716` |
| Matchup Lab | 10,000 + 7 × game + opponent | `Arena.tsx:102` |
| Position benchmark / game corpus | 52,001 / 7,200,000 | `benchmark-build.ts:27`, `game-corpus-play.ts:75` |
| botcheck, rank-stability, deck-sensitivity, eval tools | 31,337; 61,001; 61,001; 70,001, 80,001 | flags in each script |
| tune / tune-profiles | 90,000–490,000 and 590,000–990,000 / 5,000–805,000 and 1,005,000–3,005,000 | `tuning.ts:58-60` |
| Coach | fixed: 6 worlds from 0x5eed when it must value a move again; 16 from 0xc0f1 to confirm. Its advice worlds come from the coach bot's own fixed seed, 7 | `coach.ts:659, 869, 887` |
| Game review | from the review's seed and the seat | `reviewer.ts:490, 764` |
| Play, online, multi-day | `Math.random` (Play); `crypto.getRandomValues` (online); first player online by a commit-reveal roll | `Play.tsx:204`, `session.ts:640`, `corrSession.ts:550`, `fair.ts` |
| Watch, replays, Rematch, "Run again" | the recorded seed (Rematch: a new one) | `watchGame.ts`, `practiceSession.ts:247` |

## 3. Do seeds collide?

### 3.1 When does a shared seed matter?

- Same seed, same two lists in the same seats, same first player, same bots and code: it is **the same game**. Counting
  it twice would be wrong.
- Same seed, same seat, one list the same: that deck gets **the same shuffle** and often the same first dice. Results against two
  opponents then go up and down together. I measured this: with Medium, two such games correlate 0.17 ± 0.01
  (10 decks, 14,000 games, 22,400 pairs) [play `lab`, labicc]. The average is still right. It just holds less information
  than the number of games says.
- Same seed, all lists different: only the order of numbers is shared. The cards are different. No bias.

### 3.2 What is recorded [seeds]

74,171 games: events 1 to 30 and runs 1 to 9. Same version, bot, lists in seat order, seed and first player: **0 duplicates.**
Same pair in either seat order on one seed: **0.** Seeds used by more than one recorded game: **0**. The current pool:
35,046 games, 35,046 seeds. `npm run check:data` also fails on a duplicate (`duplicateGames`, `scripts/check-data.ts`);
the check works per (version, bot, lists, seed, first).

Streams that start at different seeds are all pieces of one circle of 2³² numbers. 411 neighbouring pairs of recorded
games overlap by some of their first 400 draws (chance predicts about 510). An overlap is always shifted by at least 228
draws, so the shuffles and dice are not the same. Harmless.

The bot of seat A in game k of a run has the same stream as the bot of seat B in game k − 7777. The lists and positions
are different. Harmless.

**The ledger** [ledger]: 17 runs, 84 changes. No game slot is repeated inside one kind. **No held-out game had also
screened the same change**, under the same bot or another.

### 3.3 Overlaps between tools [blocks]

I listed 102 blocks and compared them all. 47 pairs overlap; 41 of those involve a development tool (`tune`, `botcheck`,
…), which feeds no page. Those are fine: they answer other questions with other games. The rest:

| Overlap | Does it matter? |
|---|---|
| Events 1–3 and Seasons 1–3 (1,010,000…) | No. Both are history, version-archived, and the seasons' games are not stored or pooled |
| Re-measurement E2 and Season 2 (2,000,000…) | No. Different lists, different versions |
| Telemetry (1–19,880) and the Matchup Lab (10,001…) | No. The Lab's results are not recorded |
| Forge generation 1 and 2 blocks | See below |

**Forge, generation 1 against 2.** Generation 2's first games can fall on generation 1's confirmation games. The chance
is 0.6% for a 2-generation run at the usual cap and 5.7% when "until settled" may play 10,000 games [forgeoff]. If it happened,
the list adopted in generation 1 would be tested again on games it had just won, so generation 2's baseline would look
too good. The result would be fewer nominations, never a false adoption (confirmation is elsewhere). Harmless in practice.

**Deck Lab.** The base is one of only 9,000. Two runs on the same deck share some of the same games in the same generation
23% of the time when each confirms on 1,120 games [blocks]. With "Use earlier held-out games" on (default) they are the
same games by id and count once. Without it, "I ran it twice and it agreed" is not two separate tests.

### 3.4 What to avoid later

- **Event ids or seeds from 1000.** Event seed E starts at E × 1,000,000. The series starts at 1,000,000,000. Seed 1000
  meets runs 1 to 9; seed 1001 meets runs 10 to 19; seed 1000 + N meets runs 10N to 10N + 9. Today the highest event is 30,
  so this is far off for the CLI. But in the runner anyone can type seed 1000. A runner event counts for no rating, so it
  does no harm. Seeds over 4,294 wrap around (32 bits), so the runner's six-digit seeds land all over; two such events
  overlap only by chance.
- **Season S and event S** share S × 1,000,000. From Season 4 the round robin is a rating run. Season 4 (about 79 decks × 16
  games) uses 4,000,000 to 4,049,295. Event 4 used 4,010,000 and up, but it is archived and version 9, and the pool is
  version 13. No harm today. It would matter only if season 26 or later met event 26 or later.
- **Season 5 and the re-measurements** both start at 5,000,000; Season 9 and the package effects at 9,000,000.
  Different tests, different lists. No harm, but worth keeping apart.
- **Tables.** A round has room for 1,000 tables (2,000 players). Round 90 would run into the top cut. Cut rounds have room
  for 1,000 matches each. Not reachable.
- **Series.** Seeds pass 2³¹ after run 11,473 (`series-run.ts:465` refuses).
- **Season.** The round robin would reach its own breed screen at 275 decks (16 games a pair).
- **Keyed events.** 99,999,989 possible bases. Two matches of one event share a base with probability 3% at 2,485 matches
  and 39% at 10,000. If they do, the two matches are between other decks (or the same key), so it is like the case in 3.1.

## 4. How each statistic deals with luck

| Statistic | Noise it carries | Interval shown? | Games treated as independent? | Many comparisons / best-of-many |
|---|---|---|---|---|
| Power rating, expected win rate (`ratingModel.ts`) | Games per deck; Bradley–Terry model with going first | Yes, 90%, full covariance, prior fitted | Given decks and seat, yes. Best-of-three games are separate games; loser-first is in the model. Ignores that a pairing can differ from the ratings → the ranges of the 20 decks with most games are too narrow (7.1) | Prior shrinks; picking being "#1 of 71" is not corrected (its chance to be truly first: 86% [examples]) |
| Sim tier (`simTier.ts`) | The rating's | Yes: "±" when the 90% range crosses a band edge (38 of 71) | same | The letter jumps at an edge; ± says so |
| Rank ("#3 of 71") | The rating's | **No.** A 90% rank range is 11 places wide on average, at most 20 [examples]. STAT-2 plans it | same | Best of 71 |
| Head-to-head (`h2hModel.ts`) | About 10 games for most pairs that met, 100 or more inside the top-16 block | Evidence page: yes, with the pair spread (3.5 points SD). Deck page: raw games beside the shrunk estimate | Games of a pair as one block, over-dispersion estimated (ρ) | Shrunk to the prediction (prior worth 201 games), so best and worst of 70 are not inflated |
| Swiss record, finish, title, top-8 | Very large (section 6.2) | **No** | Games are in the rating; the record is raw | The order of "titles" is luck |
| Upsets | Judged with ratings from earlier games | Chance only; calibrated (`upsetCalibration`) | Match: from the per-game chance (`predictPair`) | Upset = chance at most 30%; some are expected: that is the point |
| Forecast | Parameter spread, pair spread, the tournament itself | Yes, 90% | Yes | Says: not model error, not human play |
| Card impact "Δ when drawn" (`analyze.ts` `cardStats`) | Games drawn and not drawn; also which card comes later in long games | **No** on the deck page | Yes | **Sorted best and worst, unshrunk** (5) |
| Decisions page, synergies, package lift | Uses; games online or never | Yes, 95% | Yes, with a sample and "thin" | Evidence: BH at 10% |
| Coach's package gate (`package-effects.json`) | Paired games | Yes, with Bonferroni inside a list (`familyZ`) | Pairs independent | Across 71 lists no correction: at most about 2 of the 101 passes are expected by chance |
| Forge / optimizer / Deck Lab adoption | Paired games | Yes; group-sequential, α shared out between nominees and looks | Pairs independent (own seed each) | Held-out figure only is reported; screening never is (but old screening deltas are still shown, 5) |
| Gate for bred decks | Paired games with the reference | Yes | Yes | Says "not shown worse", never "as good" |
| Seat effect | Ratings' first-player term | One number ("going first is worth 8.9 points") | Yes | 8.9 is first against **even**; first against second is 17.8 (6.1) |
| Finals, seasons, round robins (`DeckProfile.tsx`) | 420 games or fewer, an older bot and version | **No** | Raw rate | Old, not marked everywhere (STAT-4) |
| Coach grades, Game review ratings | 6 worlds, confirmed on 16 others; the Hard check on 16 | A move inside 2 paired SEs is a "close call"; no win-chance claim per move | Worlds shared by all options | Winner's curse removed by the confirmation (REVIEW_2026-11-25) |
| Evidence strength words | All of the above | Yes: 95%, `strengthOf` | — | Benjamini–Hochberg by deck and family |
| Matchup Lab, Play setup verdict | Raw rate at 10 to 200 games; seeds shared (3.1) | **No**; a word ("Strong", "Hard") | Wrong for "all decks" | A verdict from 10 games is mostly chance (5) |

**On best-of-threes and clusters.** A best-of-three stops after two wins. That does not bias the ratings (which use each game with its
seat), and it makes the raw game win rate a little off only because the loser starts the next game.

## 5. Where a visitor could read noise as signal

As found on 54e1ea2; section 8 says what has been fixed since.

Worst first. Numbers from the files named.

1. **"Best matchup … Worst …" in "What the data says".** `src/analysis/analyze.ts:234`, shown by
   `components/DeckInsights.tsx` (deck page "Telemetry insights", Guides, Card stats). 8 games a pairing. Shown average:
   best 95%, worst 7%. The ratings predict 79% and 43% for those pairs. The recorded games say 80% and 47%. Simulating
   games from the ratings with no extra matchup effect gives best 94.7% and worst 8.0%: the shown figures are what chance
   gives [bestworst]. Example: RRG Dexter's "worst" is 13% over 8 games against Ladder S1 #1; the ratings say 62%. The
   same report hides matchup rows under 10 games (`SITE_MATCHUP_MIN_GAMES`, `scripts/simulate.ts:45`), but this sentence
   is written before that filter.
2. **Deck tiles and pickers lead with the raw Swiss rate** (`DeckIdentity.tsx:133`, `DeckPicker.tsx:18`). 36 of 71 raw
   rates lie outside the rating's own 90% range. Example: BBG Cunningham Econ 50.9% in 114 games, rating 60.5%
   [58.8, 62.2]. Two causes: chance (about ±4.7 points per 114 games), and Swiss pairs a good deck with good decks.
   STAT-1.
3. **Titles and best finishes** (`DeckRecord.tsx:265`, `Ratings.tsx`, `Tournaments.tsx`). Five events, five different
   champions. Of the decks rated 1 to 6, five have no title. The Tournaments page also counts titles across versions:
   S2-06 Counter has 2 titles from events 23 and 24 (version 9) and is rated 21st today. Section 6.2. STAT-2, LUCK-2.
4. **"Ranges that overlap are not meaningfully different"** (`Ratings.tsx:55`, `glossary.ts:304`). Example: Ladder S1 #5
   66.1–69.2 and Ladder: V / Smasher / Padre 62.9–66.1 overlap, and their difference is 2.4 standard errors (the
   covariance counts shared games). STAT-2.
5. **"Δ when drawn" lists** (`DeckInsights.tsx:38`, `Insights.tsx`, Guides, and "Cards most associated with wins" at 4
   points). Over 1,168 card rows: half of the spread between a deck's cards is noise (total SD 6.4 points, noise 4.6).
   Only 14% of the rows in the best and worst lists have a 95% interval that leaves zero. Example: Animals Wrecker in
   RRG Dexter +10.9 ± 9.0 looks strong; Industrial Assembly +2.5 ± 8.2 and Pepe Najarro −3.1 ± 8.8 cannot be told
   from zero [iwd]. The rule "+4 points" (`analyze.ts`, `insights`) lists 364 rows, of which 143 (39%) are clear. The
   caveat about long games is there; the interval is not. Bias and noise are separate: even without noise it is not value.
6. **Old figures beside new ones** on the deck page: "Finals vs meta", "Season rating", "Grand-final round robin".
   Example: S2-03 Cross shows finals 79.0% over 420 games (deep bot, version 5); its rating against the meta now is
   49.5%. Not luck but it is read as the deck's strength. STAT-4.
7. **Forge history shows screening deltas** (`DeckProfile.tsx:437`). 19 rows of 66 show a gain of +2 or more in a
   generation whose confirmation did not adopt. Example: S1-03 "Pepe Najarro → Over the Edge +8.0", confirmed: 72.3% against
   71.4%, rejected. STAT-4.
8. **Matchup Lab verdicts** (`Arena.tsx:253`, `Num.tsx` `Verdict`). It prints "Strong / Favored / Unfavored / Hard" from 10
   games on. For a truly even matchup the word is not "Even" in 75% of cases at 10 games, 64% at 40 games, 18% at 200.
   "Strong" or "Hard" appears 34%, 15%, 0%.
9. **Event colour tables** (`ColorBreakdown.tsx`, `Cells`). Per-event match rates such as "Blue 68–77 (47%)" with no interval; the
   event has only 71 decks, so a colour's top-8 share (0 to 8 of 8) is the pairing of the few good decks in it. Example: Yellow had
   4, 2, 0, 2, 2 of the top 8 in events 26 to 30.
10. **"Going first is worth 8.9 points"** (`Ratings.tsx:52`). True for first against an even deck, but a reader
    takes it as the swing; the swing is 17.8 points (58.9% vs 41.1%).
11. **Head-to-heads of 400 games** are precise. **Matrix cells on Meta** (200 games each, legacy deep bot, version 9) are not marked
    with their ±7 point range.

Not problems: the Evidence page, the forecast, the deck page's shrunk best and worst matchup, Power ratings' bars, the Decision
view and Synergies (interval and sample), the Lab's paired gains.

## 6. How big luck is

Games used: the current pool, 35,046 Hard games on version 13 (events 26–30: 4,056; runs 5–9: 30,990). Fit: 71 decks, going
first h = 0.359, rating spread (SD) 0.52, prior 0.534 [luck].

### 6.1 How often the stronger deck loses

| | Weaker wins, one game | Weaker wins, best of three |
|---|---|---|
| Average pair of all 71 (2,485 pairs) | 37.2% (10–90%: 23 to 48) | 32.0% (13 to 47) |
| Average pair of the top 16 (120) | 46.0% (42 to 50) | 44.0% (38 to 49) |
| Average pair of the top 8 (28) | 47.4% | 46.1% |

| Gap in rating | one game | best of 3 | best of 5 | on the play | on the draw |
|---|---|---|---|---|---|
| 0.1 | 47.6% | 46.3% | 45.4% | 38.7% | 56.4% |
| 0.25 | 44.0% | 40.9% | 38.7% | 35.2% | 52.7% |
| 0.5 | 38.1% | 32.3% | 28.3% | 29.8% | 46.5% |
| 1.0 | 27.5% | 18.3% | 12.9% | 20.4% | 34.5% |

(The columns give how often the **weaker** deck wins, except the last two: how often the stronger deck loses given the seat.)
Gap 0.45 is our 1st against our 16th: 60.8% in one game, 66.1% in a best of three, 69.8% in a best of five. A simulated best
of three at gap 0.5 gave 32.3%, the formula 32.4% [luck].

In games the model had not seen: ratings fitted on the runs, 4,056 event games judged: the underdog won 39.6% (expected
39.2%). Ratings fitted with run 5 left out, 12,000 games judged: 38.1% (expected 38.2%). Event matches: 1,610 best of threes, favourite lost 34.3%,
expected 34.1%.

### 6.2 Events 26 to 30: is the swing more than luck?

Simulation: the recorded field (71 decks, 9 rounds best of three, cut 8), 5,000 events, ratings from the runs only, seats
and pairings as in our events [finishes]. Then compared five-event sets with what happened:

| | Actual (5 events) | Chance (5th to 95th percentile) |
|---|---|---|
| SD of one deck's place across the 5 events | 13.9 | 13.8 (12.8 to 14.9) |
| Average best-to-worst place | 33.5 places | 33.6 (31.3 to 36.0) |
| SD of match wins | 1.06 | 1.05 (0.99 to 1.12) |
| Correlation of finishes between two events | 0.45 | 0.47 (0.40 to 0.54) |
| Decks with at least one top 8 | 25 | 24.3 (21 to 28) |
| Decks with 0 / 1 / 2 / 3 / 4 / 5 top 8s | 46 / 14 / 7 / 4 / 0 / 0 | 46.7 / 13.8 / 6.5 / 2.9 / 1.0 / 0.1 |
| Different champions | 5 | 4.4 (3 to 5) |
| Places, standardised (SD of z) | 1.03 | 1 |

So events agree with the model. A single finish has a chance spread (SD) of about 14 places for the top 16, 17 for a middle
deck. The best deck's chances: title 13.6%, top 8 55%, average place 11 ± 11. The 2nd to 4th best: titles 8 to 10% and top 8s 43 to 48%.
The champion is one of the top 8 rated decks 64% of the time, and of the top 16 87%. One event's finish correlates 0.63 with the rating rank.
Second method: the site's own forecast engine on the same field gave RRG Dexter 54.3% top 8 and 14.1% title, against 55.0%
and 13.6% here [fcheck].

Note: the ratings were built partly from the same events in the pool. Fitting on all games gave the same table. The runs-only fit is the clean one.

### 6.3 What decides a game

| | Decks | Going first | Luck |
|---|---|---|---|
| A random pair of the 71 | 10.2% | 2.6% | 87.3% |
| A random pair of the top 16 | 0.9% | 3.1% | 96.0% |
| A random pair of the top 8 | 0.4% | 3.1% | 96.5% |

(Share of the variance of "who wins". Computed from the fitted chances. Pairings that differ from the ratings, 3.5 points
SD, would move about 0.5% more from luck to decks.) On recorded games, held out, the Brier score of the
prediction is 0.2265 against 0.2500 for a coin: 9.4% of the variance explained on the event games, 10.9% on run 5
(whose pairs are spread widely) and 8.0% when half of the pool is held out. The seat alone explains 0.7% to 2.9%.

Luck means the shuffles and the dice, not the bots' noise: re-rolling only the bots' noise changes 5% of winners (2.2).

In recorded games the player going first won 58.2% (35,046 games). In events: game 1 56.5%, game 2 51.9% (the loser of game
1, usually the weaker, is on the play), game 3 60.3%.

### 6.4 Paired against unpaired

The ledger's one-card swaps, held-out games [ledger]:

| | Paired SD per game | Unpaired SD | Pairing removes |
|---|---|---|---|
| Medium (9 swaps, 200+ games each) | 0.256 (0.236 to 0.303) | 0.700 | 86% of the variance |
| Hard (5 swaps) | 0.295 (0.281 to 0.314) | 0.706 | 82% |

Why: the two lists differ in one card, and only 7% (Medium) to 9% (Hard) of games end differently. So a pair gives
information from only one game in 12 to 15. That is why 1,000 held-out games still leave about ±1.6 points (1.96 × 0.256 / √1,000).
This is what LUCK-3 must beat: separate streams would keep more of the rest of the game the same after the first
difference, but the 7 to 9% of games that differ are the whole noise, so the gain will be modest. It must be measured.

## 7. What is wrong, in detail

### 7.1 Ranges of the most-played decks are too narrow (new)

The rating model says: a pairing is fully set by the two ratings. Real pairings differ a little; the same data gives a
spread of 3.5 points (`h2h.json`, ρ = 0.0049, `fitShrinkage`). The rating ranges do not include it. If the decks' games are spread over many
opponents it hardly matters: coverage 88.7% for the 51 ordinary decks. (With no pair effect at all the ranges cover 90.1% [examples], so
the ranges themselves are computed correctly.) But the 20 decks with over 1,500 games have half of the pool's
games (17,984 of 35,046) against each other (the series' matchup block, 100 games a pair). Their rating leans on
15 or so opponents. There the 90% ranges cover **83.8%** (1,200 checks in 60 simulated pools; SE about 1 point); the real
error SD is 1.18 points; the half-range shown is ±1.70, a true one would be ±1.95 [iwd]. Not a large lie, but the owner's
"±4 points" rule is on these very numbers, and they decide who is in the block and what "Sim S" means.
Fix: add the pair spread to the covariance of the fit (a random effect per pair, or the sandwich estimate), or say in words that the range leaves pairings out. The EVIDENCE matchup intervals and the forecast already include it.
The true pair spread is itself an estimate (2,331 on 1,911 degrees of freedom), so this holds if the estimate is right.

### 7.2 The Matchup Lab seeds (new)

`src/ui/pages/Arena.tsx:102`: seed = 10,000 + 7 × game + opponent. With 7 opponents all seeds differ. With 70 opponents,
game i against opponent k has the seed of game i+1 against opponent k−7. At 40 games each, 2,800 games use 343 seeds. Games
with one seed and one seat share your opening hand and draws (correlation 0.17). Measured effect at 20 games per opponent:
**the overall figure is 1.56 times as noisy in variance as 1,400 independent games** [labicc]. And the seeds are fixed, so a second click gives the same
numbers and cannot add evidence. Fix: seed = base + game × opponents + opponent, base from the button press. Small.

### 7.3 The "worst matchup" sentence (new)

Section 5, item 1. `analyze.ts:234` should use the shrunk head-to-heads, or need a minimum (say 100 games), or be dropped. The
committed files need rebuilding (`npm run sim -- analyze` writes them; the trimmed copy is `src/data/analysis/decks/*`).

## 8. What to do

Planned tickets keep their names. "New" means not in ROADMAP3.

| # | What | Where | Why | Size | Status |
|---|---|---|---|---|---|
| 1 | Remove or floor the "Best / Worst matchup" sentence | `src/analysis/analyze.ts:234`, rebuild the decks' analysis files; also check the "Cards most associated" bar | 71 decks, wrong in most | S | Done (STAT-4) |
| 2 | Deck tile leads with the rating and its range | `DeckIdentity.tsx`, `DeckPicker.tsx` | item 2 | S | Done (STAT-1) |
| 3 | Replace the overlap sentence; say "the ranges overlap does not mean equal"; rank ranges (90%: 1–2, 1–4, 2–5 … 28–48) | `Ratings.tsx:55`, `glossary.ts:304`, `ratings.json` | item 4 | M | Done (STAT-2) |
| 4 | Show the chance: how often the stronger deck loses and what titles mean. Numbers ready in 6.1 and 6.2 | deck and event pages | items 3, 9 | M | Done (LUCK-2) |
| 5 | Matchup Lab seeds; verdict words only past 100 games or with an interval | `Arena.tsx:102`, `Num.tsx` `Verdict` | item 8, 7.2 | S | Done (with LUCK-2) |
| 6 | Intervals (or a "thin" mark) on "Δ when drawn" and a "clear of 0" bar instead of ±4 points | `DeckInsights.tsx`, `analyze.ts` `insights` | item 5 | S | Done (with LUCK-2) |
| 7 | `expectedVs` counts both seats: at most 0.5 points (Addin' Trash); one letter moves: Ladder S1 #4, S to A (64.25 to 63.90) | `ratingModel.ts` | item 10 | S | Done (STAT-3) |
| 8 | Pair spread in the ratings' ranges, or a sentence | `ratingModel.ts` / `ratings.ts` | 7.1 | M | The sentence is done (with LUCK-2); the maths is open |
| 9 | Old figures marked; only held-out figures in forge history | `DeckProfile.tsx` | items 6, 7 | M | Done (STAT-4) |
| 10 | Say "58.9% to 41.1%" for going first | `Ratings.tsx:52`, glossary | item 10 | S | Done (STAT-2) |
| 11 | Refuse an event id of 1000 or more in the CLI (the CLI's id is its seed, and its events are rated) | `scripts/tournament.ts` | 3.4 | S | Done (with LUCK-2) |
| 12 | Separate streams for dice and shuffles; also hash the bots' seeds (2.2) in the same change | `rng.ts`, `heuristic.ts` | 2.1, 2.2, 6.4 | L | Measured, not adopted (LUCK-3: `reports/rng-streams-2026-12-01.md`) |

LUCK-3's rule (a drop of 10% in the paired variance) can be judged on the numbers in 6.4: 0.256² (Medium), 0.295² (Hard) are today's
per-game variances.

## 9. What was not checked

- Hard's bot noise (only Medium) and LUCK-3's own gain.
- That the bots never peek: read in the code, not tested.
- Seasons 1 to 3's games (not stored), so their duplicates could not be checked.
- Seeds used in the browser by visitors.
- The season-4 gate, screen and round robin (not run yet) only by formula.
- Human games and practice logs.
- Whether a real pair spread exists at 3.5 points in the top-16 block (the estimate was used, not tested).
- The coach's and the review's noise beyond what REVIEW_2026-11-25 measured.

## Appendix A. Scripts

TypeScript files in `reports/randomness-2026-12-01/`. Each reads the repository's files only and writes, if anything, next to
itself. Run from the repository root: `npx tsx reports/randomness-2026-12-01/<file>`. `bestworst.mts` reads the sentence that
STAT-4 removed, so it needs the tree before commit d3756b4.

| Name | What it does |
|---|---|
| `games.mts` | Reads every recorded event and run into one list |
| `seeds.mts` | Duplicates, seed reuse, stream overlaps |
| `blocks.mts` | All seed blocks; overlaps; future meeting points |
| `ledger.mts` | Ledger overlaps; paired against unpaired SD |
| `luck.mts` | Fit, losing chances, Brier, variance shares, coins, first-player results |
| `finishes.mts runs 5000` | Event simulation against events 26–30; `all 5000` for the other fit |
| `fcheck.mts` | The same field through the site's forecast engine |
| `examples.mts` | Page examples, rank ranges, overlapping ranges, both-seats check |
| `iwd.mts 60` | Card-list noise; coverage of ranges with the pair spread |
| `bestworst.mts` | The best and worst matchup sentence |
| `play.mts lab 0 5`, `lab 20 5`, `botnoise 0 2000` | Medium games (about 11 minutes, one thread each); `labicc.mjs`, `bn.mjs` read the results |
| `forgeoff.mjs` | Forge generation 1 and 2 meeting |
