# Forge log — S4-05 Mutant (RGG)

Field: BBG Cunningham Econ, GRY Trauma Team, Rainbow Fixer Stuff, RRB Wakako Midrange, RRG Dexter Midrange, RRY Smasher Aggro, YYB Rogue Gear, Showdown Nov 29: Dexter / Jackie / Padre (RGG), Ladder S1 #3: Smasher / Dexter / Saburo (RRG), Ladder S1 #5: V / Smasher / Dum Dum (RRY), Smash the Curve, Showdown Dec 1: Smasher / Saburo / V (RRG), Ladder: V / Smasher / Saburo (RRG), Ladder S1 #4: V / Padre / Jackie (RGG) · bot lookahead · 112 games per test

Adoption rule: evidence: stages of 224 fresh paired games up to 896; adopt when the lower bound of the paired gain is above 1 point with at least 200 games, reject when the upper bound is below it, otherwise could not tell; a nominee with no gain after 2 stages (448 games) stops early as could not tell; α = 0.05 spent over 4 looks (O'Brien–Fleming-type, z = 4.33 / 2.96 / 2.36 / 2.01); until settled: a nominee still undecided at the cap goes on in stages of the same size, each followed by a look at all its held-out games pooled by the always-valid boundary (z = 3.04 at 2,240 games, 3.07 at 4,480), until adopted or rejected, until it would need more than 10,000 held-out games in all, until its pooled mean gain is at most 0 points, or until the run's seeds for it run out.
A first confirmation here adopts a real gain of +3.4 points 8 times in 10 (+6.2 for a package move); with until settled, about +3.0 (+5.2 for a package move) within 5,600 held-out games. It assumes a per-game spread of 0.256 for a one-card swap and 0.55 for a package move (one-card swap: the median of 9 Medium one-card swaps with 200 or more held-out games, measured 2026-11-24; package move: the tuning study's typical value).

Additions read card impact for simulator version 13, hard bot, the table the breeder reads: 111 cards with a format-wide figure (drawn in 60+ games), from rating run 5, rating run 6, rating run 7, rating run 8, rating run 9, rating run 10, src/data/analysis.json (analysis:2026-11-26T02:40:49.485Z:1).

## Generation 1 — baseline 43.8%

- **Seat:** about even in 112 games (46% on the play, 41% on the draw).
- **Cards most associated with wins:** MaxTac AV (+22 points, 95% range +0.9 to +38.5, drawn in 83 games). Games where each was drawn were won that many points more often than games where it was not, over 112 games; only cards whose range is above zero are named. This is an association, not proof of value: cards are drawn more in long games, and the bot sells what looks weak.
- **Usual Eddie fodder:** Corporate Surveillance (sold in 98% of the 60 games it was drawn), Synapse Burnout (sold in 97% of the 59 games it was drawn), We Gotta Live Together (sold in 97% of the 59 games it was drawn), Shattered Memories (sold in 95% of the 57 games it was drawn). These are the cards the bot sold most often.
- **Tempo check:** after its 4th turn, this list won 44% of the 70 games it was ahead on Gigs and 46% of the 28 games it was behind.

| Swap | Win % | Δ vs baseline | Paired 95% (screening) |
|---|---|---|---|
| -1 Fool on the Hill → +1 Valentino Street Racer | 46.4% | 2.7 | [-3.6, 9.0] |
| -1 Corporate Surveillance → +1 Valentino Street Racer | 45.5% | 1.8 | [-3.2, 6.7] |
| -1 Fool on the Hill → +1 Satori: Sword of Saburo | 44.6% | 0.9 | [-0.9, 2.6] |
| -1 Shattered Memories → +1 Satori: Sword of Saburo | 43.8% | 0.0 | [-3.5, 3.5] |
| -1 Shattered Memories → +1 Valentino Street Racer | 42.9% | -0.9 | [-4.8, 3.0] |

Confirmation of -1 Fool on the Hill → +1 Valentino Street Racer (fresh paired games; screening +2.7 pts [−3.6, +9.0], 112 games): baseline 50.4% vs swap 50.6%; held-out paired gain +0.1 pts [−1.5, +1.7], 896 games (z 2.01, 4 stages) → **could not tell (not continued: out of reach, its held-out gain is not above the bar (the reach is 10,000))**


## Summary

Win % is the held-out win rate of the list after the generation (the baseline when nothing was adopted); gains are paired, on fresh games.

| Gen | Win % | Change |
|---|---|---|
| 1 | 50.4% | kept (could not tell: -1 Fool on the Hill → +1 Valentino Street Racer, +0.1 pts [−1.5, +1.7], 896 games; not continued: out of reach, its held-out gain is not above the bar (the reach is 10,000)) |