# Forge log — S4-07 Cross (RRG)

Field: BBG Cunningham Econ, GRY Trauma Team, Rainbow Fixer Stuff, RRB Wakako Midrange, RRG Dexter Midrange, RRY Smasher Aggro, YYB Rogue Gear, Showdown Nov 29: Dexter / Jackie / Padre (RGG), Ladder S1 #3: Smasher / Dexter / Saburo (RRG), Ladder S1 #5: V / Smasher / Dum Dum (RRY), Smash the Curve, Showdown Dec 1: Smasher / Saburo / V (RRG), Ladder: V / Smasher / Saburo (RRG), Ladder S1 #4: V / Padre / Jackie (RGG) · bot lookahead · 112 games per test

Adoption rule: evidence: stages of 224 fresh paired games up to 896; adopt when the lower bound of the paired gain is above 1 point with at least 200 games, reject when the upper bound is below it, otherwise could not tell; a nominee with no gain after 2 stages (448 games) stops early as could not tell; α = 0.05 spent over 4 looks (O'Brien–Fleming-type, z = 4.33 / 2.96 / 2.36 / 2.01); until settled: a nominee still undecided at the cap goes on in stages of the same size, each followed by a look at all its held-out games pooled by the always-valid boundary (z = 3.04 at 2,240 games, 3.07 at 4,480), until adopted or rejected, until it would need more than 10,000 held-out games in all, until its pooled mean gain is at most 0 points, or until the run's seeds for it run out.
A first confirmation here adopts a real gain of +3.4 points 8 times in 10 (+6.2 for a package move); with until settled, about +3.0 (+5.2 for a package move) within 5,600 held-out games. It assumes a per-game spread of 0.256 for a one-card swap and 0.55 for a package move (one-card swap: the median of 9 Medium one-card swaps with 200 or more held-out games, measured 2026-11-24; package move: the tuning study's typical value).

Additions read card impact for simulator version 13, hard bot, the table the breeder reads: 111 cards with a format-wide figure (drawn in 60+ games), from rating run 5, rating run 6, rating run 7, rating run 8, rating run 9, rating run 10, src/data/analysis.json (analysis:2026-11-26T02:40:49.485Z:1).

## Generation 1 — baseline 59.8%

- **Seat:** in 112 games, this list won 73% on the play and 46% on the draw.
- **Cards most associated with wins:** Animals Wrecker (+23 points, 95% range +3.2 to +40.3, drawn in 76 games). Games where each was drawn were won that many points more often than games where it was not, over 112 games; only cards whose range is above zero are named. This is an association, not proof of value: cards are drawn more in long games, and the bot sells what looks weak.
- **Usual Eddie fodder:** Detonate (sold in 100% of the 66 games it was drawn), Synapse Burnout (sold in 99% of the 67 games it was drawn), Mantis Blades (sold in 96% of the 52 games it was drawn), Shattered Memories (sold in 92% of the 53 games it was drawn). These are the cards the bot sold most often.
- **Tempo check:** after its 4th turn, this list won 59% of the 75 games it was ahead on Gigs and 72% of the 25 games it was behind.

| Swap | Win % | Δ vs baseline | Paired 95% (screening) |
|---|---|---|---|
| -1 Over the Edge → +1 MaxTac AV | 65.2% | 5.4 | [0.5, 10.2] |
| -1 Bonnie and Clyde → +1 MaxTac AV | 64.3% | 4.5 | [-1.8, 10.7] |
| -1 Carnage at the Colosseum → +1 MaxTac AV | 60.7% | 0.9 | [-4.4, 6.2] |
| -1 Bonnie and Clyde → +1 Yorinobu Arasaka: Steel Dragon | 60.7% | 0.9 | [-4.9, 6.7] |
| -1 Over the Edge → +1 Yorinobu Arasaka: Steel Dragon | 58.9% | -0.9 | [-4.8, 3.0] |

Confirmation of -1 Over the Edge → +1 MaxTac AV (fresh paired games; screening +5.4 pts [+0.5, +10.2], 112 games): baseline 50.2% vs swap 56.0%; held-out paired gain +5.8 pts [+2.0, +9.6], 448 games (z 2.96, 2 stages) → **adopted**

Saved data\decks\custom\s4-07-cross-rrg.txt (previous version archived in data/decks/custom/history/).

## Summary

Win % is the held-out win rate of the list after the generation (the baseline when nothing was adopted); gains are paired, on fresh games.

| Gen | Win % | Change |
|---|---|---|
| 1 | 56.0% | -1 Over the Edge → +1 MaxTac AV (moderate; held-out +5.8 pts [+2.0, +9.6], 448 games) |