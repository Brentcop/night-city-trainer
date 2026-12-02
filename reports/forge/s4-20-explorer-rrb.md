# Forge log — S4-20 Explorer (RRB)

Field: BBG Cunningham Econ, GRY Trauma Team, Rainbow Fixer Stuff, RRB Wakako Midrange, RRG Dexter Midrange, RRY Smasher Aggro, YYB Rogue Gear, Showdown Nov 29: Dexter / Jackie / Padre (RGG), Ladder S1 #3: Smasher / Dexter / Saburo (RRG), Ladder S1 #5: V / Smasher / Dum Dum (RRY), Smash the Curve, Showdown Dec 1: Smasher / Saburo / V (RRG), Ladder: V / Smasher / Saburo (RRG), Ladder S1 #4: V / Padre / Jackie (RGG) · bot lookahead · 112 games per test

Adoption rule: evidence: stages of 224 fresh paired games up to 896; adopt when the lower bound of the paired gain is above 1 point with at least 200 games, reject when the upper bound is below it, otherwise could not tell; a nominee with no gain after 2 stages (448 games) stops early as could not tell; α = 0.05 spent over 4 looks (O'Brien–Fleming-type, z = 4.33 / 2.96 / 2.36 / 2.01); until settled: a nominee still undecided at the cap goes on in stages of the same size, each followed by a look at all its held-out games pooled by the always-valid boundary (z = 3.04 at 2,240 games, 3.07 at 4,480), until adopted or rejected, until it would need more than 10,000 held-out games in all, until its pooled mean gain is at most 0 points, or until the run's seeds for it run out.
A first confirmation here adopts a real gain of +3.4 points 8 times in 10 (+6.2 for a package move); with until settled, about +3.0 (+5.2 for a package move) within 5,600 held-out games. It assumes a per-game spread of 0.256 for a one-card swap and 0.55 for a package move (one-card swap: the median of 9 Medium one-card swaps with 200 or more held-out games, measured 2026-11-24; package move: the tuning study's typical value).

Additions read card impact for simulator version 13, hard bot, the table the breeder reads: 111 cards with a format-wide figure (drawn in 60+ games), from rating run 5, rating run 6, rating run 7, rating run 8, rating run 9, rating run 10, src/data/analysis.json (analysis:2026-11-26T02:40:49.485Z:1).

## Generation 1 — baseline 36.6%

- **Seat:** in 112 games, this list won 57% on the play and 16% on the draw.
- **Cards most associated with wins:** Animals Wrecker (+27 points, 95% range +8.2 to +41.6, drawn in 78 games), Carnage at the Colosseum (+21 points, 95% range +1.1 to +36.7, drawn in 83 games). Games where each was drawn were won that many points more often than games where it was not, over 112 games; only cards whose range is above zero are named. This is an association, not proof of value: cards are drawn more in long games, and the bot sells what looks weak.
- **Usual Eddie fodder:** Reboot Optics (sold in 100% of the 40 games it was drawn), Chrome Reverie (sold in 97% of the 59 games it was drawn), Nocturne OP55 N1 (sold in 94% of the 77 games it was drawn), Trust No One (sold in 93% of the 58 games it was drawn). These are the cards the bot sold most often.
- **Tempo check:** after its 4th turn, this list won 38% of the 58 games it was ahead on Gigs and 37% of the 46 games it was behind.

| Swap | Win % | Δ vs baseline | Paired 95% (screening) |
|---|---|---|---|
| -1 Bonnie and Clyde → +1 Yorinobu Arasaka: Steel Dragon | 41.1% | 4.5 | [-0.7, 9.7] |
| -1 Bonnie and Clyde → +1 Swordwise Huscle | 39.3% | 2.7 | [-2.6, 7.9] |
| -1 Trust No One → +1 Yorinobu Arasaka: Steel Dragon | 37.5% | 0.9 | [-4.4, 6.2] |
| -1 Trust No One → +1 Gunpoint Diplomacy | 35.7% | -0.9 | [-4.8, 3.0] |
| -1 Trust No One → +1 Swordwise Huscle | 33.9% | -2.7 | [-7.3, 1.9] |

Confirmation of -1 Bonnie and Clyde → +1 Yorinobu Arasaka: Steel Dragon (fresh paired games; screening +4.5 pts [−0.7, +9.7], 112 games): baseline 39.6% vs swap 43.9%; held-out paired gain +4.3 pts [+1.9, +6.7], 672 games (z 2.36, 3 stages) → **adopted**

Saved data\decks\custom\s4-20-explorer-rrb.txt (previous version archived in data/decks/custom/history/).

## Summary

Win % is the held-out win rate of the list after the generation (the baseline when nothing was adopted); gains are paired, on fresh games.

| Gen | Win % | Change |
|---|---|---|
| 1 | 43.9% | -1 Bonnie and Clyde → +1 Yorinobu Arasaka: Steel Dragon (moderate; held-out +4.3 pts [+1.9, +6.7], 672 games) |