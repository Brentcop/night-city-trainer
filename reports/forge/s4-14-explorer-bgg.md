# Forge log — S4-14 Explorer (BGG)

Field: BBG Cunningham Econ, GRY Trauma Team, Rainbow Fixer Stuff, RRB Wakako Midrange, RRG Dexter Midrange, RRY Smasher Aggro, YYB Rogue Gear, Showdown Nov 29: Dexter / Jackie / Padre (RGG), Ladder S1 #3: Smasher / Dexter / Saburo (RRG), Ladder S1 #5: V / Smasher / Dum Dum (RRY), Smash the Curve, Showdown Dec 1: Smasher / Saburo / V (RRG), Ladder: V / Smasher / Saburo (RRG), Ladder S1 #4: V / Padre / Jackie (RGG) · bot lookahead · 112 games per test

Adoption rule: evidence: stages of 224 fresh paired games up to 896; adopt when the lower bound of the paired gain is above 1 point with at least 200 games, reject when the upper bound is below it, otherwise could not tell; a nominee with no gain after 2 stages (448 games) stops early as could not tell; α = 0.05 spent over 4 looks (O'Brien–Fleming-type, z = 4.33 / 2.96 / 2.36 / 2.01); until settled: a nominee still undecided at the cap goes on in stages of the same size, each followed by a look at all its held-out games pooled by the always-valid boundary (z = 3.04 at 2,240 games, 3.07 at 4,480), until adopted or rejected, until it would need more than 10,000 held-out games in all, until its pooled mean gain is at most 0 points, or until the run's seeds for it run out.
A first confirmation here adopts a real gain of +3.4 points 8 times in 10 (+6.2 for a package move); with until settled, about +3.0 (+5.2 for a package move) within 5,600 held-out games. It assumes a per-game spread of 0.256 for a one-card swap and 0.55 for a package move (one-card swap: the median of 9 Medium one-card swaps with 200 or more held-out games, measured 2026-11-24; package move: the tuning study's typical value).

Additions read card impact for simulator version 13, hard bot, the table the breeder reads: 111 cards with a format-wide figure (drawn in 60+ games), from rating run 5, rating run 6, rating run 7, rating run 8, rating run 9, rating run 10, src/data/analysis.json (analysis:2026-11-26T02:40:49.485Z:1).

## Generation 1 — baseline 42.0%

- **Seat:** about even in 112 games (45% on the play, 39% on the draw).
- **Cards most associated with losses:** Valentino Street Racer (−19 points, 95% range −36.1 to −0.4, drawn in 67 games). Games where each was drawn were won that many points less often than games where it was not, over 112 games; only cards whose range is below zero are named. This is an association, not proof of value: cards are drawn more in long games, and the bot sells what looks weak.
- **Usual Eddie fodder:** We Gotta Live Together (sold in 100% of the 57 games it was drawn), Chrome Reverie (sold in 100% of the 58 games it was drawn), Corporate Surveillance (sold in 98% of the 55 games it was drawn), Fool on the Hill (sold in 97% of the 64 games it was drawn). These are the cards the bot sold most often.
- **Tempo check:** after its 4th turn, this list won 41% of the 83 games it was ahead on Gigs and 39% of the 23 games it was behind.

| Swap | Win % | Δ vs baseline | Paired 95% (screening) |
|---|---|---|---|
| -1 Valentino Street Racer → +1 Psycho Squad | 46.4% | 4.5 | [-0.1, 9.0] |
| -1 Valentino Street Racer → +1 We Gotta Live Together | 42.9% | 0.9 | [-3.8, 5.5] |
| -1 Placide: Voodoo Sentinel → +1 Field Operator | 42.9% | 0.9 | [-2.1, 3.9] |
| -1 Valentino Street Racer → +1 Field Operator | 42.0% | 0.0 | [-2.5, 2.5] |
| -1 Placide: Voodoo Sentinel → +1 We Gotta Live Together | 41.1% | -0.9 | [-4.8, 3.0] |

Confirmation of -1 Valentino Street Racer → +1 Psycho Squad (fresh paired games; screening +4.5 pts [−0.1, +9.0], 112 games): baseline 42.5% vs swap 43.8%; held-out paired gain +1.3 pts [−0.8, +3.5], 1120 games (always-valid z 3.08, 5 stages) → **could not tell (kept confirming for 1 more stage, then stopped: out of reach, it would need about 53,844 held-out games in all (the reach is 10,000))**


## Summary

Win % is the held-out win rate of the list after the generation (the baseline when nothing was adopted); gains are paired, on fresh games.

| Gen | Win % | Change |
|---|---|---|
| 1 | 42.5% | kept (could not tell: -1 Valentino Street Racer → +1 Psycho Squad, +1.3 pts [−0.8, +3.5], 1120 games; kept confirming for 1 more stage, then stopped: out of reach, it would need about 53,844 held-out games in all (the reach is 10,000)) |