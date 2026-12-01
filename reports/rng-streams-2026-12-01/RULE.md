# LUCK-3: the decision rule (written before any game of any variant was played)

Build: a scratch copy of commit c0a6881 (SIM_VERSION 13). Nothing in the repository is changed.

## What is compared

A deck-change test plays a base list and a changed list on the same seeds, opponents and seats. d = score of the changed
list − score of the base list in one such pair (score 1 win, 0 loss, 0.5 tie). The noise of the test is Var(d). An arm is
one build of the engine. The old build is V0.

- V1: Gig dice (roll in, re-roll) draw from their own stream. Everything else draws from the old one.
- V2: V1, and each player has an own stream for shuffles and reorders and an own stream for dice.
- V3: V2 with every event indexed: the r-th roll of one die is a hash of (seed, die, r); the k-th reorder of a player is a
  stream of its own (seed, player, k). A skipped or extra event moves nothing else.
- Information only, never adopted by this rule: V4 (V0 with hashed bot seeds), V5 (V0 with the bot's noise keyed by
  turn, decision and action), V6 (V3 + V5).

In every variant the lookahead copy's streams are re-seeded in `hideInfo` (and from `world.rng` where a play-out is given a
world), so a copy never holds the real game's next dice.

## Which changes (deterministic, from committed data only)

1. Decks: go through `src/data/ratings.json` from the best rating down, skip the 7 meta decks and any deck whose list has
   no per-deck telemetry (`src/data/analysis/decks/<listId>.json`), take a deck when its colour pill (`deckColors`) has not been
   taken yet, until 8 decks or the list ends. When fewer than 8 pills exist, go round again (second deck of each pill, in
   rating order).
2. One-card swaps: the forge's own generator `forgeSwaps(deck, report, globalImpact, 100)` with that telemetry as the
   report and the breeder's table for (current version, hard) as the impact (`loadImpactTables`). Best prior first. Take
   the first swap, and the first later one that shares neither its cut nor its add with it: 2 per deck, 16 in all.
3. Larger changes: for the first 4 decks the two swaps together (two cards); for decks 5 and 6 the two swaps and the first
   later swap that shares no cut and no add with either (three cards; if there is none, two cards). 6 in all. When a deck
   yields fewer, it contributes what it has, and the next deck in order takes over the larger change.

So 22 changes over 8 decks. A cut card is replaced in place (the forge's way), so the opening deal is the same.

## Games

The forge's layout: 7 meta decks in library order, opponent k mod 7, the tested list in seat A, A goes first in every
other block of 7, seed = 20,000,000 + 100,000 × (deck number 0 to 7) + k. Same seeds in every arm. Base list and changes of one
deck play the same slots.

- Medium: 2,800 pairs per change (61,600 pairs, 84,000 games) in every arm.
- Hard: 420 pairs per change (9,240 pairs, 12,600 games), V0 and one variant: the one among V1, V2, V3 with the lowest
  pooled Medium ratio. If the time runs out, whole double rounds (14 slots) are kept for both arms alike.

The Hard games use the same seeds' first 420 slots. Games that throw stop the analysis.

## Estimate

Per change: the sample variance of d. Pooled variance of an arm: the plain mean of the 22 per-change variances (every
change has the same games). Ratio = pooled variance new / pooled variance old. 95% interval: percentile bootstrap, 2,000
resamples, resampling slots (k) within each deck, the same resample for that deck's base list, its changes and both arms.
Games saved = 1 − ratio (games needed for a given precision are proportional to the variance). The one-card and the larger
changes are also shown apart; the decision reads the pooled figure only.

## Decision

Adopt a variant only if ALL of these hold:

1. Medium: pooled ratio at most 0.90, and the 95% interval lies wholly below 1.00.
2. Hard: pooled ratio at most 0.90, and the 95% interval lies wholly below 1.00.
3. Unbiased: over the 22 changes the effect estimates of the two arms agree (chi-square of new − old with bootstrap SEs,
   p at least 0.01), the pooled win rate of the base lists agrees (|z| under 3 and under 1.0 points), and so does the
   share of games won by the player who goes first.
4. The generator stays good: each die uniform, shuffles uniform, no correlation between neighbouring seeds, between the
   streams of one game, or between consecutive draws (each test at 0.001 after Bonferroni).
5. No peeking: the copies' dice and deck order are unrelated to the real game's next ones (test: the copy's next roll
   equals the real one as often as chance says).

Why point estimate at most 0.90 and not the upper end: the ticket's bar is "at least 10% fewer games", and the cost of
adopting (re-rating everything) is paid once, so the best estimate should clear the bar; the interval only has to rule out
"no gain at all". A stricter rule (upper end at most 0.90) would need a true saving of about 14% on Medium and 20% on Hard to
pass, which is a different bar from the ticket's. I report whether the stricter rule is met as well.
The choice of the best of three variants on Medium favours a lucky one slightly (about one SE, 2 points); the Hard run is a
fresh test of it. If no variant passes 1, the Hard run is still made for the numbers, and the answer is "do not adopt".

## Pipeline check first

V0 must reproduce (a) the game corpus of 80 games (`data/benchmark/game-corpus.json`), and (b) the known paired SD of
about 0.256 for Medium one-card swaps (the ledger's own swaps, on SIM_VERSION 13; range there 0.236 to 0.303).
