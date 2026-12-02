# The Game review's check to the end (2026-12-01)

Row 1 of docs/REVIEW_2026-12-01.md ("R1. The size of a mistake"), agreed by the owner on 2026-12-01 ("start all five").
This report states what the check is, the measurement it rests on, the costs the review now shows for a Mistake and a
Blunder (`src/lib/ratingCost.ts`, pinned by `tests/rating-cost.test.ts`), and what the check adds to a review's time.

## The check

After the review's screening play-outs, the confirmation on fresh worlds and the Hard check, every move rated Mistake or
Blunder (both seats, the same way) is played on to the end of the game twice in each of 32 fresh worlds: once as the move
made, once as the better move the review found (the oracle's pick). Both continuations share each world (the same deal of
the hidden cards, re-dealt from the mover's view as the oracle does, and the same bot seeds), with the Medium bot on both
seats. A game won counts 1, a tie a half.

- **Kept:** the better move won 3 or more points of win chance more (`TO_END_POINTS`), and the game was not already
  decided. The move stays a Mistake or Blunder.
- **Game already decided:** both moves won at most 5% of the games, or both at least 95% (`DECIDED_SHARE`). Not costly.
- **No cost found:** otherwise. Not costly.

A move that is not kept is shown as "No cost found" (a new rating, `nocost`). It is left out of every costly count, the
turning point, the costly lists and the practice log's counts. Accuracy keeps its definition by the turn's play-outs (a
measure of play that tells the bot tiers apart), so such a move still counts there with its gap. Slips and close calls are
not checked. The Gig oracle still finds the better move and sets the bands: the check is a filter on flagged moves only.

Constants: `GAME_REVIEW_TO_END` 32, `TO_END_POINTS` 3, `DECIDED_SHARE` 0.05 (`src/lib/gameReview.ts`). The check is part
of how a review is measured (`REVIEW_MEASURE` 7) and of how it is rated (`REVIEW_RULES` 6); a review stored before it has
no such measurement and is run again, never rated as if checked.

## The sample

133 fresh reviewed games on SIM_VERSION 13 with the review's shipped settings (8 play-outs per option, 16 confirmation
worlds, 16 Hard-check worlds): half Hard against Hard, a quarter Easy against Medium, a quarter Hard against Medium, random
pairs of library decks, seeds from 440,000,000. Every Mistake and Blunder of both seats was measured, and the "truth" of a
move is 12 further fresh worlds with the Hard bot on both seats playing the move made and the better move to the end (the
gain in points of win chance). The truth worlds were drawn apart from the review's and from the 32 Medium worlds of the
check. The code that measured it was written apart from the reviewer's (a verifier's own harness); intervals are 90%,
bootstrapped by game.

## What it found

| Moves | Truth: gain with Hard to the end (points) | Moves |
|---|---|---|
| Kept (gap of 3 or more over 32 Medium worlds), 65% | 15.8 [12.9, 18.5] | 222 |
| Not kept, 35% | −1.5 [−3.6, 0.3] | 122 |
| Kept / not kept, moves that passed the Hard check | 13.8 [8.6, 19.0] / −1.2 [−4.4, 2.3] | |
| Kept / not kept, decided positions left out | 17.1 / −2.9 | |
| Decided positions (both moves at most 5% or at least 95%), 24% | 0.0 [−0.9, 1.0] | |

- The truth is 0.57 to 0.60 of the 32-world gap (slope 0.57 [0.47, 0.68]): Medium and Hard play on differently. There was
  almost no winner's curse (the second 32 Medium worlds gave 25.9 where the first gave 26.7).
- 16 worlds are nearly as good as 32 (32 minus 16: 2.4 [−0.2, 3.6] better); 64 are no better. More Gig worlds do not help
  (8 to 96 change nothing): the Gig figure is biased, not noisy.
- It is a filter for flagged moves only. On moves the review did not flag, a gap of 3 or more means nothing (truth 1.0
  [−3.0, 4.7], 48 moves), and choosing the best move by win chance is worse than by Gigs (−2.2 [−4.1, −0.3]). So the Gig
  oracle still finds the move and sets the bands.

## The costs

What a move the review rates Mistake or Blunder now costs, measured on these 133 games: the kept moves of each band, the
truth as above. The review's Slip, and every band of the coach (which does not run this check), keep the figures of
reports/review-validity-2026-11-25.md, "Raising the Mistake line". The shown words follow the rule of 2026-11-25: the mean
rounded to a whole point when the 90% interval is above 0, else "often costs nothing measurable".

| Rated by | Band | ratings in the games | kept and measured | gain with Hard to the end (points) | 90% interval | not kept by the check | shown as |
|---|---|---|---|---|---|---|---|
| review | mistake | 227 | 130 | 10.0 | [7.2, 12.6] | −1.6 [−4.0, 0.8] | about 10 points |
| review | blunder | 126 | 98 | 23.2 | [17.9, 29.2] | −0.9 [−5.4, 2.8] | about 23 points |

The means and intervals are the verifier's figures, computed when 344 of the moves were in (222 kept, 122 not). The counts
in the table are from the final data files, which hold 353 flagged moves (351 main-phase moves and reactions, 2 Gig
choices): 227 Mistakes and 126 Blunders, of which 130 and 98 were kept. Recounted on those files the kept Mistakes cost
9.6 [6.9, 12.1] and the kept Blunders 23.2 [17.9, 29.1]. With the shipped rule, which drops a decided game first, the kept
moves are 121 Mistakes at 10.3 [7.6, 13.0] and 94 Blunders at 24.2 [18.6, 30.5]. Every version gives a Mistake about 10
points; a Blunder 23 or 24. The figures shown are the verifier's (about 10 and about 23).

A single cost figure is never shown for a move as if it were exact. A kept move's own line gives its measured gap in
games with one standard error: "Played on to the end of the game 32 times each, the better move won 7 more of the 32 games
than this move (± 3)."

## Time

Measured on this machine in Node, one review per thread on 3 threads at below-normal priority while a 12-thread
measurement used most of the machine, on 24 seeded bot games (seeds from 450,000,000; the same mix of players as the
sample: 12 Hard against Hard, 6 Easy against Medium, 6 Hard against Medium), with the shipped settings:

| | median | 90th percentile | largest |
|---|---|---|---|
| Time the check adds to a review (replay included) | 2.2 s | 11.7 s | 19.6 s |
| Per move checked | 1.7 s | 2.2 s | |
| Whole review | 23.7 s | 43.2 s | |

Moves checked per game: median 1.5, mean 2.5, at most 11 (an Easy player); 4 of the 24 games had none. The check is about
a tenth of a review's time in the median game. Of the 61 moves checked, 30 were kept, 25 were in a game already decided
and 6 showed no cost.

## Not covered

- Every "truth" here is the Hard bot playing on, not a strong person.
- The costs are of moves played by bots (Easy, Medium and Hard); a person's moves may differ.
- The coach's grades during play are not checked to the end: the coach's figures and grading are unchanged.
