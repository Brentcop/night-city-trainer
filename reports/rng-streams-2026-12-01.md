# Separate dice and shuffle streams: measured, not adopted (LUCK-3, 2026-12-01)

## Summary

- **Do not adopt.** The rule was written before any game of a variant (`rng-streams-2026-12-01/RULE.md`). It asked for a
  paired variance of at most 0.90 of today's on Medium **and** on Hard, with the intervals below 1.00. No variant met it.
- The best variant (V3: every die roll and every shuffle has its own number) gives **0.948** [0.900, 1.001] on Medium and
  **0.898** [0.807, 1.005] on Hard in the games the rule names. Medium misses the bar. On Hard the estimate just clears it,
  but the interval still holds 1.00.
- Fresh seeds gave higher figures: Medium 0.978 [0.941, 1.013], Hard 1.028 [0.897, 1.179]. All games together: **Medium
  0.968 [0.940, 0.996], Hard 0.947 [0.870, 1.035]**. So V3 would save about 3% of the games on Medium (at most 6%) and about
  5% on Hard (anywhere from none to 13%).
- The variants themselves showed no fault: the mean results agree within noise, the speed is the same, the generators are
  good, and nothing peeks. They hardly help because they hardly change how many Medium pairs take another course (16.1%
  today, 16.0% with V3).
- Adopting costs a version bump and re-rating everything. A 3% saving does not pay for that.

The pooled ratios were recomputed independently from the raw results (same numbers to three digits).

## What was compared

One random stream drives a whole game today: shuffles, mulligans and dice. A deck-change test plays a list and a changed
list on the same seeds. When one of the two games uses one number more than the other, every later number moves. The
variants are patches on commit c0a6881 (SIM_VERSION 13; `src/engine`, `src/ai` and `src/sim` are unchanged up to 2dd3c72):

| Arm | Change | Patch |
|---|---|---|
| V0 | none | - |
| V1 | the dice have their own stream | v1.patch |
| V2 | each player has a shuffle stream and a dice stream | v2.patch |
| V3 | every event is indexed: the r-th roll of one die, and a player's opening shuffle, mulligan and k-th reorder, are each a hash of the seed and that event | v3.patch |
| V4 (information only) | V0 with the bots' seeds hashed | v4.patch |
| V5 (information only) | V0 with Medium's noise keyed by turn, decision and action | v5.patch |
| V6 (information only) | V3 and V5 together | v6.patch |

In V1 to V3 a lookahead copy gets new streams in `hideInfo`, made from the game's `rng` (or the play-out world's number) and
the turn. So a copy never holds the real game's next dice. The bots' own noise stream is separate and was changed only in
V4 to V6.

The 22 changes were picked by a rule, not by looking at results (`RULE.md`, `select.mts`): 8 decks of 8 colour combinations,
two one-card swaps each from the forge's own generator (16 in all), and 6 changes of two or three cards. Opponents: the 7
meta decks in the forge's layout. Every arm played the same seeds. The ratio is the pooled variance of the per-pair
difference, new over old. Its interval is a bootstrap over the seeds (2,000 resamples).

## Check of the pipeline

- The scratch copy replays the game corpus (`scripts/game-corpus.ts --check`: "80 of 80 games").
- The ledger's nine Medium one-card swaps, played again on SIM_VERSION 13 (2,240 pairs each): median paired SD 0.269, range
  0.230 to 0.307. The figure to reproduce was 0.256 (0.236 to 0.303), from games on SIM_VERSION 9. The 16 one-card swaps used
  here: median 0.257. So the pipeline measures the known quantity.

## Results

Medium, 61,600 pairs (84,000 games) an arm: the games the rule names.

| Arm | Variance | Ratio to V0 [95%] | Games saved | One-card swaps only | Pairs that end differently |
|---|---|---|---|---|---|
| V0 | 0.0730 | 1 | - | 1 | 7.3% |
| V1 | 0.0721 | 0.987 [0.953, 1.021] | 1% | 0.981 | 7.3% |
| V2 | 0.0713 | 0.976 [0.927, 1.031] | 2% | 0.966 | 7.2% |
| V3 | 0.0693 | **0.948 [0.900, 1.001]** | 5% | 0.940 | 7.0% |
| V4 (information only) | 0.0719 | 0.985 [0.960, 1.010] | 2% | 0.980 | 7.2% |
| V5 (information only) | 0.0704 | 0.964 [0.940, 0.990] | 4% | 0.957 | 7.1% |
| V6 (information only) | 0.0690 | 0.945 [0.897, 0.996] | 5% | 0.934 | 7.0% |

V0 and V3 on more games. The "fresh" rows are extra seeds, added after the first results were in. They are not part of the
rule; they were added to settle a borderline number. "All" is both.

| Bot | Games | Pairs | SD V0 | SD V3 | Ratio V3/V0 [95%] | SE | Games saved |
|---|---|---|---|---|---|---|---|
| Medium | the rule's | 61,600 | 0.270 | 0.263 | 0.948 [0.900, 1.001] | 0.025 | 5% |
| Medium | fresh | 123,200 | 0.268 | 0.265 | 0.978 [0.941, 1.013] | 0.018 | 2% |
| Medium | **all** | 184,800 | 0.269 | 0.265 | **0.968 [0.940, 0.996]** | 0.015 | 3% |
| Hard | the rule's | 9,240 | 0.337 | 0.320 | 0.898 [0.807, 1.005] | 0.050 | 10% |
| Hard | fresh | 6,160 | 0.322 | 0.326 | 1.028 [0.897, 1.179] | 0.073 | none |
| Hard | **all** | 15,400 | 0.331 | 0.322 | **0.947 [0.870, 1.035]** | 0.042 | 5% |

On Hard 11.0% of pairs end differently with V0 and 10.4% with V3 (all games; 9.2% and 8.6% for the one-card swaps).

The rule, line by line:

1. Medium at most 0.90, interval below 1.00: **no** (0.948, and the interval reaches 1.001).
2. Hard at most 0.90, interval below 1.00: **no** (0.898 clears the first half, the interval reaches 1.005, and the fresh
   games do not repeat the gain).
3. Unbiased: **yes on Medium; one miss on Hard, inside the noise.** The 22 effects of V3 agree with V0's (chi-square on 22
   degrees of freedom: Medium 14.7, p 0.87; Hard 18.3, p 0.69). The base lists' pooled win rate differs by +0.2 points on
   Medium (z 0.5) and −1.7 on Hard (z −1.5). The rule also asked for under 1.0 points, which 420 Hard seeds a deck cannot
   resolve; over all Hard games it is −0.6 (z −0.7). Games won by the player who goes first: 60.5% in both arms on Medium,
   60.4% and 60.1% on Hard. Over all Medium games 60.1% (V0) and 60.6% (V3), z 1.9.
4. Generators: **yes.** 2,068 tests for each of V0 to V3 on 200,000 neighbouring seeds (each die and each deck place
   uniform; correlations inside a game, between streams, and between neighbouring seeds). None failed at 0.001 after
   Bonferroni; the smallest p was 7e-5.
5. No peeking: **yes.** In 4,000 Medium games a copy's next roll of a die equals the real game's next roll as often as
   chance says (V3 12.87% against 12.93%, z −1.0; V1 z −0.7; V2 z 1.8; V0 z 0.6; z by game). The same holds for the top card
   and the deck order (V3: z 0.2 and 0.4). The largest |z| of the 12 is 2.7, V1's top card, which agrees *less* often than
   chance.

The stricter reading (interval wholly under 0.90) is not met either. Speed was the same within the noise of a shared
machine: 21 to 24 ms a Medium game (V1's 30 ms was probably other work on the machine) and about 9 Hard games a second on 8
threads. Games last 13.1 turns (Medium, every arm) and 13.2 (Hard, V0 and V3).

## Why it helps so little

- The share of pairs that take another course (another winner or another number of turns) is nearly unchanged on Medium
  (16.1% and 16.0%, all games) and a little lower on Hard (24.7% and 22.9%). That proxy suggests that most divergence starts
  with the changed card itself: a different card in hand leads to different play. The pairs were not split by whether the
  card was drawn.
- The bots' own noise is a second source. Keying it by action (V5) saves 4% on Medium, about as much as V3 alone, but the
  two do not add up (V6 is no better than V3). Hashing the bot seeds (V4) gives 1.5%, inside chance. That flaw (neighbouring
  seeds give the bots nearly the same first number) is still worth fixing together with another bot change.

## Side finding

Today's lookahead copies partly repeat themselves from turn to turn. The roll of a die in a copy equals the roll in the
previous turn's copy 21.8% of the time, against 12.9% by chance. A likely reason, not tested: each turn one die takes one
number from the stream while each drawn card makes the copy's shuffles one number shorter, so the two offsets cancel. It is
not peeking: the copy has no relation to the real future. V1 to V3 remove it (they mix in the turn). It is not worth a
version bump by itself.

## If it were adopted later

V3 is 72 changed lines in `src/engine/rng.ts`, `types.ts`, `engine.ts`, `game/gigs.ts`, `game/zones.ts`,
`scripts/helpers.ts`, `scripts/blue.ts` and `hideInfo` in `src/ai/heuristic.ts`. Other code that would have to follow:

- `src/lib/gameRecord/instrument.ts` and `replay.ts` steer dice and watch shuffles through `s.rng` alone.
- `src/net/view.ts` and `src/net/protocol.ts` blank `rng` for the guest. They must blank the new numbers too, or a guest
  could read the coming dice. `tests/netLeak.ts` and `tests/hide-info.test.ts` go with them.
- `SIM_VERSION` bump, game corpus and position benchmark rebuilt, re-rating, telemetry, package effects, evidence, forecast
  backtest, at least one event, pushed together with the re-rating. Saved and multi-day games from the old version stop
  resuming (ROADMAP3, LUCK-3).

## What was not checked

- The variants were type-checked over `src/engine` and `src/ai` only. No unit test of the repository was run against them,
  and the game-record, online and Deck Lab code was not adapted.
- Hard was played for V0 and V3 only. Its interval is wide (SE 4 points), so a saving of 10% on Hard is not excluded. The
  fresh games speak against it, and Medium alone is enough to fail the rule.
- No package moves, no wider season field, no other bots. V4 to V6 were tried on Medium only.
- "Course" is a proxy (winner or number of turns), not a comparison of the moves.

## How to run it again

`rng-streams-2026-12-01/` holds the rule, the patches, and the scripts as they were used (`select.mts` picks the changes,
`run.mjs` plays an arm, `merge.mjs` joins result files, `analyze.mjs` computes the ratios and intervals, `quality.*` the
generator and peeking checks, `sd.mjs` the pipeline check). They expect a scratch folder beside a copy of the repository at
c0a6881 with one copied `src/` per arm. Seeds: 20,000,000 + 100,000 × deck + game (the rule's) and 50,000,000 + 100,000 ×
deck + game (fresh). The raw results (3.7 MB) were not kept.
