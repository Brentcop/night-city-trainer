# Forge log — S4-19 Explorer (RRY)

Field: BBG Cunningham Econ, GRY Trauma Team, Rainbow Fixer Stuff, RRB Wakako Midrange, RRG Dexter Midrange, RRY Smasher Aggro, YYB Rogue Gear, Showdown Nov 29: Dexter / Jackie / Padre (RGG), Ladder S1 #3: Smasher / Dexter / Saburo (RRG), Ladder S1 #5: V / Smasher / Dum Dum (RRY), Smash the Curve, Showdown Dec 1: Smasher / Saburo / V (RRG), Ladder: V / Smasher / Saburo (RRG), Ladder S1 #4: V / Padre / Jackie (RGG) · bot lookahead · 112 games per test

Adoption rule: evidence: stages of 224 fresh paired games up to 896; adopt when the lower bound of the paired gain is above 1 point with at least 200 games, reject when the upper bound is below it, otherwise could not tell; a nominee with no gain after 2 stages (448 games) stops early as could not tell; α = 0.05 spent over 4 looks (O'Brien–Fleming-type, z = 4.33 / 2.96 / 2.36 / 2.01); until settled: a nominee still undecided at the cap goes on in stages of the same size, each followed by a look at all its held-out games pooled by the always-valid boundary (z = 3.04 at 2,240 games, 3.07 at 4,480), until adopted or rejected, until it would need more than 10,000 held-out games in all, until its pooled mean gain is at most 0 points, or until the run's seeds for it run out.
A first confirmation here adopts a real gain of +3.4 points 8 times in 10 (+6.2 for a package move); with until settled, about +3.0 (+5.2 for a package move) within 5,600 held-out games. It assumes a per-game spread of 0.256 for a one-card swap and 0.55 for a package move (one-card swap: the median of 9 Medium one-card swaps with 200 or more held-out games, measured 2026-11-24; package move: the tuning study's typical value).

Additions read card impact for simulator version 13, hard bot, the table the breeder reads: 111 cards with a format-wide figure (drawn in 60+ games), from rating run 5, rating run 6, rating run 7, rating run 8, rating run 9, rating run 10, src/data/analysis.json (analysis:2026-11-26T02:40:49.485Z:1).

## Generation 1 — baseline 57.1%

- **Seat:** in 112 games, this list won 79% on the play and 36% on the draw.
- **Cards most associated with wins:** Animals Wrecker (+34 points, 95% range +13.8 to +51.0, drawn in 81 games), Carnage at the Colosseum (+28 points, 95% range +7.1 to +44.9, drawn in 80 games). Games where each was drawn were won that many points more often than games where it was not, over 112 games; only cards whose range is above zero are named. This is an association, not proof of value: cards are drawn more in long games, and the bot sells what looks weak.
- **Cards most associated with losses:** Kiroshi Optics (−20 points, 95% range −36.9 to −2.1, drawn in 59 games). Games where each was drawn were won that many points less often than games where it was not, over 112 games; only cards whose range is below zero are named. This is an association, not proof of value: cards are drawn more in long games, and the bot sells what looks weak.
- **Usual Eddie fodder:** Appetite for Destruction (sold in 100% of the 59 games it was drawn), Satori: Sword of Saburo (sold in 96% of the 73 games it was drawn), Afterparty at Lizzie's (sold in 95% of the 59 games it was drawn), Kiroshi Optics (sold in 95% of the 59 games it was drawn). These are the cards the bot sold most often.

| Swap | Win % | Δ vs baseline | Paired 95% (screening) |
|---|---|---|---|
| -1 Kiroshi Optics → +1 Gunpoint Diplomacy | 57.1% | 0.0 | [-2.5, 2.5] |
| -1 Afterparty at Lizzie's → +1 Gunpoint Diplomacy | 57.1% | 0.0 | [-2.5, 2.5] |
| -1 Bonnie and Clyde → +1 Gunpoint Diplomacy | 56.3% | -0.9 | [-2.6, 0.9] |
| -1 Kiroshi Optics → +1 Rockn' Rockerboy | 55.4% | -1.8 | [-6.7, 3.2] |
| -1 Afterparty at Lizzie's → +1 Rockn' Rockerboy | 53.6% | -3.6 | [-7.8, 0.7] |

No swap beat the baseline by 2+ points — **list kept**.


## Summary

Win % is the held-out win rate of the list after the generation (the baseline when nothing was adopted); gains are paired, on fresh games.

| Gen | Win % | Change |
|---|---|---|
| 1 | 57.1% | kept |