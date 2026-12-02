# Forge log — S4-02 Mutant (RGG)

Field: BBG Cunningham Econ, GRY Trauma Team, Rainbow Fixer Stuff, RRB Wakako Midrange, RRG Dexter Midrange, RRY Smasher Aggro, YYB Rogue Gear, Showdown Nov 29: Dexter / Jackie / Padre (RGG), Ladder S1 #3: Smasher / Dexter / Saburo (RRG), Ladder S1 #5: V / Smasher / Dum Dum (RRY), Smash the Curve, Showdown Dec 1: Smasher / Saburo / V (RRG), Ladder: V / Smasher / Saburo (RRG), Ladder S1 #4: V / Padre / Jackie (RGG) · bot lookahead · 112 games per test

Adoption rule: evidence: stages of 224 fresh paired games up to 896; adopt when the lower bound of the paired gain is above 1 point with at least 200 games, reject when the upper bound is below it, otherwise could not tell; a nominee with no gain after 2 stages (448 games) stops early as could not tell; α = 0.05 spent over 4 looks (O'Brien–Fleming-type, z = 4.33 / 2.96 / 2.36 / 2.01); until settled: a nominee still undecided at the cap goes on in stages of the same size, each followed by a look at all its held-out games pooled by the always-valid boundary (z = 3.04 at 2,240 games, 3.07 at 4,480), until adopted or rejected, until it would need more than 10,000 held-out games in all, until its pooled mean gain is at most 0 points, or until the run's seeds for it run out.
A first confirmation here adopts a real gain of +3.4 points 8 times in 10 (+6.2 for a package move); with until settled, about +3.0 (+5.2 for a package move) within 5,600 held-out games. It assumes a per-game spread of 0.256 for a one-card swap and 0.55 for a package move (one-card swap: the median of 9 Medium one-card swaps with 200 or more held-out games, measured 2026-11-24; package move: the tuning study's typical value).

Additions read card impact for simulator version 13, hard bot, the table the breeder reads: 111 cards with a format-wide figure (drawn in 60+ games), from rating run 5, rating run 6, rating run 7, rating run 8, rating run 9, rating run 10, src/data/analysis.json (analysis:2026-11-26T02:40:49.485Z:1).

## Generation 1 — baseline 57.1%

- **Seat:** in 112 games, this list won 64% on the play and 50% on the draw.
- **Cards most associated with losses:** Corporate Surveillance (−25 points, 95% range −41.3 to −7.0, drawn in 63 games). Games where each was drawn were won that many points less often than games where it was not, over 112 games; only cards whose range is below zero are named. This is an association, not proof of value: cards are drawn more in long games, and the bot sells what looks weak.
- **Usual Eddie fodder:** Synapse Burnout (sold in 98% of the 65 games it was drawn), Corporate Surveillance (sold in 98% of the 63 games it was drawn), Fool on the Hill (sold in 97% of the 37 games it was drawn), We Gotta Live Together (sold in 97% of the 66 games it was drawn). These are the cards the bot sold most often.
- **Overtime:** 37% of 112 games reached overtime, and this list won 56% of those (57% overall).

| Swap | Win % | Δ vs baseline | Paired 95% (screening) |
|---|---|---|---|
| -1 Valentino Street Racer → +1 Johnny Silverhand: Never Stop Fighting | 60.7% | 3.6 | [-1.9, 9.1] |
| -1 Corporate Surveillance → +1 Johnny Silverhand: Never Stop Fighting | 58.9% | 1.8 | [-2.5, 6.1] |
| -1 Valentino Street Racer → +1 Memory Relapse | 58.9% | 1.8 | [-3.8, 7.3] |
| -1 Corporate Surveillance → +1 Memory Relapse | 57.1% | 0.0 | [0.0, 0.0] |
| -1 Corporate Surveillance → +1 6th Street Recruits | 56.3% | -0.9 | [-5.5, 3.8] |

Confirmation of -1 Valentino Street Racer → +1 Johnny Silverhand: Never Stop Fighting (fresh paired games; screening +3.6 pts [−1.9, +9.1], 112 games): baseline 49.8% vs swap 51.6%; held-out paired gain +1.8 pts [−0.3, +3.9], 1344 games (always-valid z 3.06, 6 stages) → **could not tell (kept confirming for 2 more stages, then stopped: out of reach, it would need about 10,291 held-out games in all (the reach is 10,000))**


## Summary

Win % is the held-out win rate of the list after the generation (the baseline when nothing was adopted); gains are paired, on fresh games.

| Gen | Win % | Change |
|---|---|---|
| 1 | 49.8% | kept (could not tell: -1 Valentino Street Racer → +1 Johnny Silverhand: Never Stop Fighting, +1.8 pts [−0.3, +3.9], 1344 games; kept confirming for 2 more stages, then stopped: out of reach, it would need about 10,291 held-out games in all (the reach is 10,000)) |