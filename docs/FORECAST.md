# The regionals forecast

ROADMAP2 §13 goal 5, last bullet: "the expected field, each deck's chance to make a top cut of a given size, and the matchups that decide it, each number with its range and its source". Built 2026-11-18.

- Engine: `src/lib/forecast.ts` (pure, seeded; no engine, bot or sim code). Field input: `src/lib/forecastField.ts`. Sentences: `src/lib/forecastWords.ts`.
- Page: `#/forecast`, Tournaments → Regionals forecast (`src/ui/pages/Forecast.tsx`, lazy), behind the feature `forecast`, **on by default since 2026-11-18** at the owner's word (untick it in `#/admin` to hide the page; docs/SITE_CONFIG.md).
- Command line: `npx tsx scripts/forecast.ts [--players 128] [--rounds N] [--best-of 3] [--top 8] [--preset chicago|warsaw] [--day2-points P --day2-rounds R] [--field uniform|outside[:id]|FILE] [--trials 300] [--draws 100] [--seed 1] [--json]`. It writes nothing.
- Backtest: `npx tsx scripts/forecast-backtest.ts [--out FILE]`; the current run is `reports/forecast-backtest-2026-11-26-v13.md` (SIM_VERSION 13, events 26 to 30); on version 9, `reports/forecast-backtest-2026-11-24-fitted-prior.md` and `reports/forecast-backtest-2026-11-24.md` (events 20 to 24), and the first, of 2026-11-18, `reports/forecast-backtest-2026-11-18.md`.
- Simulator version: when `h2h.json`'s manifest names another simulator version than the current one (or none), the page says so above the form and beside the ratings, and the command line prints a warning (`forecastVersionNote` in `src/lib/forecastWords.ts`); with the versions equal nothing is added.
- Tests: `tests/forecast.test.ts` (the Swiss port, the match maths, the model, the limits), `tests/forecast-two-day.test.ts` (two-day events, and pins that a plain forecast is unchanged), `tests/forecast-field.test.ts`, `tests/forecast-ui.test.tsx`.

**What it is, in one sentence:** a forecast from our simulated ratings under the Hard bot and the field you chose, not a prediction of human results.

## The model in plain words

1. **How strong each deck is** comes from the power ratings and head-to-heads of the recorded events and rating runs (the series of [SERIES.md](SERIES.md); on 2026-11-18 events 20 to 24 alone, 4,084 games, simulator v9, Hard bot), read from `public/data/h2h.json`, the file the deck pages and the Deck Lab read. A deck's chance to win one game against another is the head-to-head estimate: what the ratings predict for the pairing (both seats averaged), plus the pair's own record shrunk toward that prediction (`src/lib/h2hModel.ts`, the same number `h2hFileLookup` gives). A pairing that never met gets the prediction alone. On the file of 2026-11-22 (events 20 to 25 and rating run 1, 14,090 games) the shrinkage weight is 127 games since 2026-11-24 (308 before), so a pair's own record (6 games for the median pair) moves its estimate only a little from the ratings' prediction. **Correction (2026-11-24):** on 2026-11-18 the weight sat at its ceiling of 1,000 games, and this page read that as "the pairs spread no more than chance". That was wrong: the estimate of the pair spread was taken on residuals from a fit to the same games and read below zero when there was no spread at all (docs/REVIEW_2026-11-24.md L1). Corrected (`fitShrinkage` adds the fit's share back, pair by pair), the pairs do spread beyond chance: an even pairing's true win rate sits about 4.4 points (SD) from the ratings' prediction (ρ = 0.0078, χ² 2,346 on 2,136 degrees of freedom), and the shrinkage weight is 127 games. The ratings' prior sd is fitted to the same games too (0.51 since 2026-11-24; it was 1), and the page rebuilds the covariance with it (`model.priorSd` in `h2h.json`).
2. **A match**: game 1's seat is a coin flip and the loser of a game goes first in the next, as in our events. The seat-averaged chance is split into a chance on the play and on the draw with the fitted going-first term (worth about 7.8 points of win probability). Games are independent; game ties are not modelled.
3. **The field**: each of the N players draws a deck from the field's weights, independently (so a deck weighing 2% is played by 2% of the players on average, and sometimes by none).
4. **The tournament** is played the way our events are: Swiss rounds with 3 points a match win and a bye counted as a win, players paired within their point group in a random order with no avoidable rematch (the same backtracking search as `swissPairings`), the bye to the lowest-ranked player without one; standings by points, then opponents' match-win % (each floored at a third, byes left out), then game-win % (floored at a third). The top K make the cut and play it out as single elimination, seeded 1 v K, for a title chance. The port was checked against the recorded events: every pairing, bye and standings row of every recorded standard Swiss event (events 20 to 24 on 2026-11-18) replays exactly (`tests/forecast.test.ts`). The one difference: inside a point group the simulation shuffles the players instead of sorting them by a random key; both give a uniformly random order, so they agree in distribution, and the test uses the original rule.
5. **Each number** is counted over many such tournaments: the chance a single player with the deck makes the cut ("conversion"), the chance at least one does, the deck's expected share of the cut's seats, and its title chance.

Defaults (all parameters): 128 players, ⌈log₂ N⌉ Swiss rounds (7 for 128: enough for one undefeated player; a regionals may run more), best of 3, top 8, 100 parameter draws × 300 tournaments, seed 1. The page answers a default forecast in about 3 to 4 seconds and can be stopped; the command line takes about 3 seconds.

## Two-day events (regionals)

Since 2026-12-01 a forecast can be a regional's two days (`ForecastTournament.day2`, the page's "Regional, two days", `--preset` or `--day2-points` with `--day2-rounds`). The format's numbers, checks, presets and sentences are in `src/lib/twoDay.ts`, which the runner, `npm run tournament` and the forecast share.

- **Day 1** is Swiss rounds as above. **Day 2**: the players with at least the line's match points (3 a win) play more Swiss rounds among themselves, points carried over, paired by the same rule (point groups, no avoidable rematch with day-1 opponents counted, the bye to the lowest-ranked player without one, day 1's byes counted). **The cut** is the top of the standings; nobody who stopped after day 1 can be in it, because they have fewer points than everyone who went on. Fewer players on day 2 than the cut: the largest power of two that fits. Fewer than two: no day 2, and the standings' leader wins. A recorded or simulated event (`runTournament`) does exactly the same.
- **Presets.** Chicago: 2,048 players, best of three, 8 + 3 rounds, 18 points, top 16. Warsaw: 1,536 players, 8 + 2 (its points line and cut are taken from Chicago's). These are the published numbers (cyberpunktcg.com/eor, read 2026-12-01); San Diego (1,024 players) has no published rounds, so no preset. The runner and `npm run tournament --preset scaled` also offer the format scaled to a small field, our own assumption and labelled so: the rules table's total of Swiss rounds and top cut for the field's size (tournament rules §3.3), split as Chicago's 8 of 11, the points line nearest to Chicago's 18 of 24.
- **What is assumed** (the page and the command line say it): every seat is taken and everyone plays to the end of their day; the field; our events' pairing and tie-breaks. **Not modelled**: intentional draws, the round clock (matches that run out of time, and real draws), the higher seed's choice of going first in the top cut, and drops.
- **The figures**, each with its 90% range: the chance one player with the deck reaches day 2, makes the cut, and (only with 128 players or more; a prize line published for Chicago) finishes the Swiss rounds in the first 64; the chance at least one is in the cut, the share of its seats, and the title. The title chance is exact given each simulated cut's seeds (`bracketChances`), not a sampled bracket, so it needs far fewer tournaments.
- **What decides it** weighs a deck's meetings of each day by what a win is worth on that day (a day-1 win is worth what it adds to reaching day 2). As a first-order figure it overstates a change as large as +5 points of share: re-running four Chicago cases with the changed field gave 41% to 46% of it (a one-day 128-player forecast, 74% to 81%). The output says to read the order, not the size.
- **Checks** (`tests/forecast-two-day.test.ts`): with equal decks the share reaching day 2 is the binomial tail (Chicago: 37 of 256, 14.5%); on fields of 16, 25 and 64 players with unequal decks, every deck's day-2, cut and title chance agrees with a simulation that calls the events' own `swissPairings` and `computeStandings`, and with one whose pairing is written apart.
- **Time.** A draw plays 300 tournaments up to 512 players, 200 up to 2,048 and 100 above (`defaultTrials`; a one-day forecast always 300). On 2026-12-01, with seven threads of other work on the machine, the default Chicago forecast (100 draws × 200) took 39 s on the command line and 47 s on the page, which runs in slices of about 40 ms (Stop works inside a draw) and gives the same numbers. Sampling noise is about 34% of the spread of the cut chances (median over decks), more than a small one-day event's 12%, because the cut has 16 seats a tournament however many play; the day-2 and first-64 figures, counted over many more players, carry less.
- A plain forecast gives the numbers it gave before, to the last digit for the same seed (pinned). The Swiss port keeps no players-by-players table of who met whom any more: it reads a player's few opponents, about a quarter faster on 2,048 players.

## What the ranges mean

Each figure carries a 90% range. The run draws the ratings and the going-first term 100 times from a normal with the full covariance of the rating fit (the same covariance behind the power ratings' 90% ranges), recomputes every pairing's estimate from each draw, adds each pair's own deviation from its beta-binomial posterior, and plays 300 tournaments under each draw. The central figure is the mean over the draws; the range runs from the 5th to the 95th percentile of the per-draw figures.

- **It is parameter uncertainty**: what the recorded games leave unknown about the decks' strength.
- **It includes a little sampling noise** of the 300 tournaments a draw (the page and the command line say how much: on the default forecast about 12% of the spread, median over decks), so it is slightly wider than parameter uncertainty alone, never narrower.
- **It does not include model error**: a matchup that really differs from what the ratings and records say, lists that change, or anything the Bradley–Terry picture misses.
- **It does not include how people play.** Every number is about the Hard bot playing these lists. Human players misplay, pilot some decks better than others, and bring lists we do not have.

So the real uncertainty about a regionals is wider than any range shown, by an amount nothing here measures.

## For people (an estimate beside the bot columns)

Since 2026-12-02 (docs/REVIEW_2026-12-01.md row 3, P1 and P2; feature `forPeople`): only about a third of a bot's edge shows
in people's results (on the logit scale people's results are the bots' scaled by about 0.35, plausibly 0.2 to 0.6; 1.0 is
ruled out). A chance to reach day 2, make the cut or win is not one win rate, so the single-figure formula of
`src/lib/forPeople.ts` does not apply to it. Instead, after a forecast, the page offers a button that plays the same
forecast three more times (the same tournaments, draws and seed) with every pair's per-game chance scaled on the logit:
at 0.35 for the figure and at 0.2 and 0.6 for its range (`ForecastOptions.people`, `PEOPLE_SCALES`, `peopleFigures` in
`src/lib/forecast.ts`). The going-first term is scaled by its own measured share, 0.56 in all three runs (P2: Hard wins
60.6% on the play, people 56% ± 2), not by 0.35. The results gain a column "For people (estimate)" with the day-2 chance
(a two-day event), the cut and the title; the bot columns are unchanged. It costs three times the forecast's own time
(Chicago about two more minutes on the page), which the button says. The command line's `--for-people` prints the same
after the table and adds `forPeople` to `--json`.

What it is not: a measurement of any deck, a prediction of people's results, or part of the forecast's 90% ranges (those
are left out of the column; its range is the scale's alone). The scaling assumes people's results shrink every matchup
alike, which the review could check only on line-ups, not on lists. With the option absent a forecast is exactly what it
was (the option draws nothing from the random stream; `tests/for-people.test.tsx` and the forecast pins).

## The field

Always an input, never a hidden assumption; the page and the command line name it, its source and how much of it was left out.

- **Uniform** (the default): every rated library deck equally often. Labelled "assumed (no information about what people play)".
- **Your field**: `deck name: weight` lines (the weight after the last colon, since deck names hold colons; `=` or a tab also work; `%` allowed; weights are relative), in the page's box or a text file; or JSON on the command line (`{ "weights": { "<deck>": 3 } }`, the object alone, or `[{ "deck": "<deck>", "weight": 3 }]`, with an optional `label` and `source`). Decks not named weigh 0. A name that is not a rated deck is listed as left out with its share.
- **An outside source's shares**, only when `src/data/outsideMeta.json` is in the build (it is not committed today, ROADMAP2 §13 goal 4): each library deck weighs its Legend trio's share split equally among our decks of that trio (`outsideFieldShares`, an assumption: the sites count trios, not lists). Trios we do not play, the part of the source's field it does not break down by trio, and library decks without a rating are left out. Tested on invented data only.

**Left out means left out.** We have no rating for a deck we never recorded, so the forecast does not invent a stand-in "average" deck for the unplaced players; it renormalises the placed part. Reading the result that way assumes the left-out players do not change whom the placed decks meet. With a large left-out share, read every number as conditional on that.

## What decides it

For each deck, the opponents whose share of the field moves its conversion most, worst first, each with the deck's chance to win a match against it and that chance's 90% range. The figure is a first-order estimate, not a re-run: +5 points of an opponent's share adds meetings with it in proportion to how often the deck meets it in the Swiss rounds (measured in the simulation, so strong decks meeting strong decks at the top tables counts), each extra meeting replaces one with the deck's average other opponent, and a match win is worth what the simulation says one more match win is worth for making the cut. With today's ratings, where pairings follow the ratings (point 1 above), the opponents that decide a strong deck's cut are simply the other strong decks it meets at the top tables; a real counter-matchup shows only as far as a pair's own record (about 6 games against a prior worth 127) moves it, which is little.

## Backtest on SIM_VERSION 13 (2026-11-26)

The same backtest with the same settings (100 parameter draws × 300 tournaments an event, seed 1 + the event id) on the version-13 pool: events 26 to 30 (all 71 decks, Swiss 9 rounds best of three, top 8, Hard) held out in turn, each fitted on the other four events and rating runs 5 to 9, about 34,200 games a fold (version 9's folds had about 13,270). Full tables: `reports/forecast-backtest-2026-11-26-v13.md`; 42 s.

- Brier score **0.0826** over 355 deck-events against 0.1000: a skill score of 17.4%, 90% interval of the difference 0.009 to 0.027 in the forecast's favour (version 9: 0.0821, 17.9%, 0.006 to 0.031). Every event beat the baseline, from 0.077 (event 28) to 0.091 (event 26); on version 9 event 24 did not (0.106).
- **Calibration is close in the middle now.** Deck-events forecast at 2% to 10% made the cut 6 times against 6.9 expected, 10% to 35% 22 against 19.3, 35% to 50% 10 against 10.6 (−0.3, +0.7 and −0.2 binomial standard deviations). On version 9 (the fitted-prior run) the same bands read 12 against 6.4, 12 against 20.8 and 13 against 8.9 (+2.3, −2.2, +1.8). Why it changed is not measured: the simulator, the events and the pool all differ (the fitted prior sd and the corrected pair spread were already in the version-9 run), and a deck's five events are not independent.
- The forecast's own top 8 held 16 of the 40 real top-8 places (version 9: 19; an equal chance gives about 4.5).
- **Earlier games only** now scores every event, because rating runs 5 to 8 (29,590 games) are dated before event 26: Brier 0.0832, skill 16.7% (interval 0.009 to 0.026), fitted on 29,590 to 34,230 games. The two tests barely differ here, since an event adds about 800 games to a pool of 30,000.
- Drawing the ratings instead of fixing them changes nothing measurable (0.0826 against 0.0825).
- The skill score did not rise with two and a half times the games a fold. Most of what is left looks like the luck of a 9-round Swiss and its top cut, which no amount of rating precision removes; that is a reading, not a measurement.
- What it shows and does not show is unchanged from below: our own simulated events, same lists, same bot, same simulator; nothing about people. Nothing was tuned on it.

## Backtest on SIM_VERSION 9 (2026-11-24)

Each plain Swiss event of the pool (events 20 to 24) was held out in turn and forecast from ratings and head-to-heads fitted on the games the page's model reads (the pool of `h2h.json`: the recorded events and rating runs of the current simulator version and bot, games on the library's current lists), less the held-out event's own games, on its own field (71 entrants, each once) and format (Swiss 9 rounds, best of 3, top 8); the predicted chance of each deck to make the top 8 was compared with whether it did. Event 25 (a round robin) and rating run 1 are not held out (no cut to predict) but their games predict the others. Full tables: `reports/forecast-backtest-2026-11-24.md`.

- Brier score 0.0822 over 355 deck-events against 0.1000 for "every deck 8 in 71": a skill score of 18%; the 90% interval of the difference (resampling decks) is 0.006 to 0.031 in the forecast's favour. Per event the forecast scored between 0.060 (event 21) and 0.107 (event 24, a little worse than the baseline). Re-run the same day with the fitted prior and the corrected pair spread (`reports/forecast-backtest-2026-11-24-fitted-prior.md`): Brier 0.0821, skill 17.9% (interval 0.006 to 0.031), events 0.061 to 0.106; on earlier games only 0.0830, skill 17.0% (it was 0.0845). The calibration table barely moved.
- Games recorded after a held-out event are used: the simulator, bot and lists are the same throughout, so a later game is another independent game of the same decks, which is what the page uses for an event still to come. Using only the games dated before each event (events 21 to 24, fitted on 816 to 3,271 games; run 1 is dated after them all) gives Brier 0.0845 over 284 deck-events against 0.1000, a skill score of 15%.
- The forecast's own top 8 held 19 of the 40 real top-8 places (an equal chance would give about 4.5).
- Calibration is loose in the middle: decks given 2% to 10% made the cut 13 times in 123 against about 6 forecast, those given 10% to 35% 11 times in 104 against about 21, those given 35% to 50% 13 times in 22 against about 9 (2.8, 2.4 and 1.7 binomial standard deviations; a deck's five events are not independent, so weaker evidence than it looks). It fits the review's finding that the ranges leave out real matchup spread (docs/REVIEW_2026-11-24.md L1, L11); nothing was adjusted.
- Drawing the ratings instead of fixing them at their estimate now changes the score very little (0.0822 against 0.0825), since each fold has about 13,270 games.
- What it shows: the mechanics work for predicting our own simulated events, in the most favourable test there is (same lists, same bot, same simulator). It does not show anything about a regionals played by people. Nothing was tuned on it.
- The first backtest (2026-11-18, `reports/forecast-backtest-2026-11-18.md`) fitted each fold on the other events alone (about 3,270 games, no list gate): Brier 0.0839, skill 16%. It measured a model with less data than the page's, and stopped on event 25 once that was recorded.

## Limits and what is not modelled

- Human play, human lists and sideboards; decks we have not rated.
- Game ties, intentional draws, drops, a player who plays more than once (each player is independent).
- Pair-specific matchups beyond what the shrunk head-to-heads hold (with a shrinkage weight of 127 games and about 6 games a pair, little of the real pair spread, about 4.4 points, reaches the estimates; docs/REVIEW_2026-11-24.md L1). The ranges carry each pair's posterior spread, which at 6 games is most of that 4.4; the leave-one-event-out calibration slope (0.93 ± 0.05 since 2026-11-24, `npm run evidence -- --matchup-check`; 0.79 with the prior at 1) is not applied.
- Rounds and cut: the format is yours to set; a regional's two days are modelled as above, different tie-breaks are not.
- Two-day events: the round clock, the higher seed's choice of going first in the top cut, and anything else in "Not modelled" above.
- The field: we do not have a measured picture of what people play (the sim site's shares are not in the repository; choom.gg gives no shares). Every forecast is conditional on the field it names.
- The ranges for decks with few players in the field (say under one expected player) rest on few player-events per draw and carry more sampling noise; the noise share says so.
