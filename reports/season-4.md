# Season 4

8 bred, 8 entered, 4 of them runners-up of the screen (7 runners-up tested for the slots of decks kept out). 23 decks (7 meta, 8 incumbents, 8 new) × 16 games per pairing, hard bot, with telemetry. The new decks were forged (1 gen) before the round robin, so the round robin, the finals vs the meta (42 games per opponent) and the leaderboard all measure the forged lists.

The round robin is recorded as rating run run-11 (data/series/run-11.json): its games count for the power ratings, head-to-heads and evidence once those are rebuilt.

Retirement: no new deck is shown below the meta decks' median (48.4%) (8 judged): a deck is retired when its 90% range on the win rate against the library lies wholly below the meta decks' median (shown below the bar); a deck that could be at the bar stays.

Tuning field (screen, gate and forge): the 7 meta decks and the library's top 7 lists by rating (one entry per list): BBG Cunningham Econ, GRY Trauma Team, Rainbow Fixer Stuff, RRB Wakako Midrange, RRG Dexter Midrange, RRY Smasher Aggro, YYB Rogue Gear, Showdown Nov 29: Dexter / Jackie / Padre (RGG), Ladder S1 #3: Smasher / Dexter / Saburo (RRG), Ladder S1 #5: V / Smasher / Dum Dum (RRY), Smash the Curve, Showdown Dec 1: Smasher / Saburo / V (RRG), Ladder: V / Smasher / Saburo (RRG), Ladder S1 #4: V / Padre / Jackie (RGG).

Forge adoption rule: evidence: stages of 224 fresh paired games up to 896; adopt when the lower bound of the paired gain is above 1 point with at least 200 games, reject when the upper bound is below it, otherwise could not tell; a nominee with no gain after 2 stages (448 games) stops early as could not tell; α = 0.05 spent over 4 looks (O'Brien–Fleming-type, z = 4.33 / 2.96 / 2.36 / 2.01); until settled: a nominee still undecided at the cap goes on in stages of the same size, each followed by a look at all its held-out games pooled by the always-valid boundary (z = 3.04 at 2,240 games, 3.07 at 4,480), until adopted or rejected, until it would need more than 10,000 held-out games in all, until its pooled mean gain is at most 0 points, or until the run's seeds for it run out. Each change it adopted, with its held-out paired gain, is in reports/forge/ and on the deck file's "// Forged" line; "could not tell" changes were not adopted.

## Screening: 24 candidates, 70 Medium games each

- S4-01 Mutant (RRG) (mutant): 64.3%
- S4-06 Mutant (RRY) (mutant): 58.6%
- S4-07 Cross (RRG) (crossover): 58.6%
- S4-02 Mutant (RGG) (mutant): 55.7%
- S4-19 Explorer (RRY) (explorer): 55.7%
- S4-20 Explorer (RRB) (explorer): 54.3%
- S4-08 Cross (RGG) (crossover): 52.9%
- S4-04 Mutant (RYY) (mutant): 48.6%
- S4-10 Cross (GGG) (crossover): 48.6%
- S4-14 Explorer (BGG) (explorer): 48.6%
- S4-09 Cross (RGG) (crossover): 47.1%
- S4-24 Explorer (RRB) (explorer): 45.7%
- S4-13 Counter (GGY) (counter): 44.3%
- S4-05 Mutant (RGG) (mutant): 42.9%
- S4-18 Explorer (RRG) (explorer): 42.9%
- S4-03 Mutant (RGG) (mutant): 41.4%
- S4-15 Explorer (BBY) (explorer): 41.4%
- S4-16 Explorer (BGG) (explorer): 41.4%
- S4-17 Explorer (BGG) (explorer): 41.4%
- S4-22 Explorer (RYY) (explorer): 41.4%
- S4-11 Cross (RRG) (crossover): 40.0%
- S4-12 Cross (RGG) (crossover): 37.1%
- S4-23 Explorer (GYY) (explorer): 32.9%
- S4-21 Explorer (GYY) (explorer): 30.0%

## Gate: 8 bred, 8 entered, 4 of them runners-up of the screen (7 runners-up tested for the slots of decks kept out)

Gate rule: each bred deck plays its best parent (an explorer, which has none, plays the middle meta deck by strength) on the same games against the other decks of the field (the 7 meta decks and the library's top 7 lists by rating (one entry per list)), in stages of 10 double rounds (260 games with 13 opponents), up to 5 stages with the Medium bot (z 4.88, 3.36, 2.68, 2.29, 2.03); every deck then plays up to 2 stages with the Hard bot on its own seeds (z 2.96, 1.97), also a deck the Medium bot showed worse. After each stage the paired difference is judged with α 0.05 spent over the looks by an O'Brien–Fleming-type boundary: shown worse when its upper bound is below 0, shown better when its lower bound is above 0, could not tell at the cap. A deck enters unless the Hard bot shows it worse (the Medium bot's verdict is kept as information); could not tell enters.
A bred deck that is truly no worse than its reference is kept out about 2.5% of the time or less: only the Hard bot can keep it out.
What it can detect: with 13 opponents (stages of 260 games) the Medium bot shows a deck worse 8 times in 10 when it is really 4.6 points worse, the Hard bot with its 2 stages when it is 7.4 points worse. It assumes a per-game spread of 0.59 with the Medium bot and 0.60 with the Hard bot for two different decks, measured on the recorded bred decks.
Cost: at most 2,600 Medium games and 1,040 Hard games a deck (deck and reference, 13 opponents), fewer when a deck is decided early or shares its reference.
Gate games are a selection step: they count for no rating, leaderboard, change ledger or evidence file.
At most 14,300 Medium and 5,720 Hard games for these 8 decks (3 references, each one's games played once); fewer when a deck is decided early.

- **S4-01 Mutant (RRG)**: kept out: shown worse than Showdown Nov 29: Dexter / Jackie / Padre (RGG) (best parent) with the Hard bot (Medium: could not tell, −2.9 points [−6.5, +0.7] over 1,300 paired games (look 5 of 5); Hard: shown worse, −8.7 points [−14.3, −3.0] over 520 paired games (look 2 of 2))
- **S4-06 Mutant (RRY)**: kept out: shown worse than Ladder S1 #5: V / Smasher / Dum Dum (RRY) (best parent) with the Hard bot (Medium: shown worse, −12.3 points [−20.9, −3.7] over 520 paired games (look 2 of 5); Hard: shown worse, −6.3 points [−11.9, −0.8] over 520 paired games (look 2 of 2))
- **S4-07 Cross (RRG)**: entered: not shown worse than Showdown Nov 29: Dexter / Jackie / Padre (RGG) (best parent) (Medium: could not tell, +3.2 points [−0.6, +6.9] over 1,300 paired games (look 5 of 5); Hard: could not tell, −3.8 points [−9.6, +1.9] over 520 paired games (look 2 of 2))
- **S4-02 Mutant (RGG)**: entered: not shown worse than Showdown Nov 29: Dexter / Jackie / Padre (RGG) (best parent) (Medium: could not tell, −0.2 points [−3.9, +3.5] over 1,300 paired games (look 5 of 5); Hard: could not tell, −0.4 points [−5.8, +5.0] over 520 paired games (look 2 of 2))
- **S4-19 Explorer (RRY)**: entered: not shown worse than YYB Rogue Gear (explorer: the middle meta deck) (Medium: shown better, +11.9 points [+2.5, +21.3] over 520 paired games (look 2 of 5); Hard: shown better, +11.9 points [+6.4, +17.4] over 520 paired games (look 2 of 2))
- **S4-20 Explorer (RRB)**: entered: not shown worse than YYB Rogue Gear (explorer: the middle meta deck) (Medium: could not tell, −0.5 points [−3.9, +2.9] over 1,300 paired games (look 5 of 5); Hard: could not tell, +0.8 points [−4.7, +6.3] over 520 paired games (look 2 of 2))
- **S4-08 Cross (RGG)**: kept out: shown worse than Showdown Nov 29: Dexter / Jackie / Padre (RGG) (best parent) with the Hard bot (Medium: shown worse, −4.1 points [−7.8, −0.3] over 1,300 paired games (look 5 of 5); Hard: shown worse, −7.3 points [−13.1, −1.5] over 520 paired games (look 2 of 2))
- **S4-04 Mutant (RYY)**: kept out: shown worse than Ladder S1 #5: V / Smasher / Dum Dum (RRY) (best parent) with the Hard bot (Medium: shown worse, −14.2 points [−23.1, −5.4] over 520 paired games (look 2 of 5); Hard: shown worse, −11.5 points [−16.6, −6.4] over 520 paired games (look 2 of 2))
- **S4-10 Cross (GGG)** (runner-up of the screen, refill 1): kept out: shown worse than Showdown Nov 29: Dexter / Jackie / Padre (RGG) (best parent) with the Hard bot (Medium: shown worse, −11.9 points [−21.7, −2.2] over 520 paired games (look 2 of 5); Hard: shown worse, −12.1 points [−17.8, −6.5] over 520 paired games (look 2 of 2))
- **S4-14 Explorer (BGG)** (runner-up of the screen, refill 1): entered: not shown worse than YYB Rogue Gear (explorer: the middle meta deck) (Medium: could not tell, +1.2 points [−2.2, +4.7] over 1,300 paired games (look 5 of 5); Hard: could not tell, +3.3 points [−2.0, +8.5] over 520 paired games (look 2 of 2))
- **S4-09 Cross (RGG)** (runner-up of the screen, refill 1): kept out: shown worse than Ladder S1 #3: Smasher / Dexter / Saburo (RRG) (best parent) with the Hard bot (Medium: shown worse, −12.5 points [−21.3, −3.7] over 520 paired games (look 2 of 5); Hard: shown worse, −9.4 points [−14.8, −4.1] over 520 paired games (look 2 of 2))
- **S4-24 Explorer (RRB)** (runner-up of the screen, refill 1): entered: not shown worse than YYB Rogue Gear (explorer: the middle meta deck) (Medium: could not tell, +1.1 points [−2.4, +4.5] over 1,300 paired games (look 5 of 5); Hard: could not tell, −3.3 points [−8.5, +2.0] over 520 paired games (look 2 of 2))
- **S4-13 Counter (GGY)** (runner-up of the screen, refill 2): kept out: shown worse than Showdown Nov 29: Dexter / Jackie / Padre (RGG) (best parent) with the Hard bot (Medium: shown worse, −7.9 points [−14.3, −1.6] over 780 paired games (look 3 of 5); Hard: shown worse, −11.5 points [−17.1, −5.9] over 520 paired games (look 2 of 2))
- **S4-05 Mutant (RGG)** (runner-up of the screen, refill 2): entered: not shown worse than Showdown Nov 29: Dexter / Jackie / Padre (RGG) (best parent) by the Hard bot, which alone can keep a deck out (Medium: shown worse, −5.1 points [−9.8, −0.4] over 1,040 paired games (look 4 of 5); Hard: could not tell, −4.8 points [−10.3, +0.7] over 520 paired games (look 2 of 2))
- **S4-18 Explorer (RRG)** (runner-up of the screen, refill 3): entered: not shown worse than YYB Rogue Gear (explorer: the middle meta deck) (Medium: could not tell, +2.1 points [−1.4, +5.5] over 1,300 paired games (look 5 of 5); Hard: could not tell, −1.5 points [−6.8, +3.7] over 520 paired games (look 2 of 2))

Refill 1: S4-10 Cross (GGG), S4-14 Explorer (BGG), S4-09 Cross (RGG), S4-24 Explorer (RRB) (the next runners-up of the screen) are tested for slots left by decks kept out, on the same games.
Refill 2: S4-13 Counter (GGY), S4-05 Mutant (RGG) (the next runners-up of the screen) are tested for slots left by decks kept out, on the same games.
Refill 3: S4-18 Explorer (RRG) (the next runner-up of the screen) is tested for a slot left by decks kept out, on the same games.

Spread seen: 0.64 per game with the Medium bot (median of 15 decks), 0.64 with the Hard bot (median of 15 decks).

## New decks
- **S4-07 Cross (RRG)** (crossover) — Crossover of Showdown Nov 29: Dexter / Jackie / Padre (RGG) × Smash the Curve (midrange): strongest Legends of both, cards ranked by format-wide impact.
- **S4-02 Mutant (RGG)** (mutant) — Mutant of Showdown Nov 29: Dexter / Jackie / Padre (RGG): Dexter DeShawn: Off the Grid → Adam Smasher: Ender of Legends; cards re-fitted to the new RAM limits, keeping the parent's best performers.
- **S4-19 Explorer (RRY)** (explorer) — Explorer (aggro): untested Legends Viktor Vektor / Adam Smasher / Dexter DeShawn, filled by role and curve templates from format-wide card impact.
- **S4-20 Explorer (RRB)** (explorer) — Explorer (control): untested Legends Adam Smasher / Dexter DeShawn / V, filled by role and curve templates from format-wide card impact. Topped up from 12 to 13 Units: -1 Floor It → +1 Placide: Voodoo Sentinel.
- **S4-14 Explorer (BGG)** (explorer) — Explorer (control): untested Legends Saburo Arasaka / V / Goro Takemura, filled by role and curve templates from format-wide card impact. Topped up from 12 to 13 Units: -1 Fool on the Hill → +1 Placide: Voodoo Sentinel.
- **S4-24 Explorer (RRB)** (explorer) — Explorer (aggro): untested Legends V / Sasha Yakovleva / Dexter DeShawn, filled by role and curve templates from format-wide card impact.
- **S4-05 Mutant (RGG)** (mutant) — Mutant of Showdown Nov 29: Dexter / Jackie / Padre (RGG): Dexter DeShawn: Off the Grid → Yorinobu Arasaka: Embracing Destruction; cards re-fitted to the new RAM limits, keeping the parent's best performers.
- **S4-18 Explorer (RRG)** (explorer) — Explorer (midrange): untested Legends Adam Smasher / Yorinobu Arasaka / Panam Palmer, filled by role and curve templates from format-wide card impact.

## Season standings (round robin)
| # | Deck | Win % | |
|---|---|---|---|
| 1 | RRG Dexter Midrange | 65.9% | meta |
| 2 | Showdown Nov 29: Dexter / Jackie / Padre (RGG) | 58.5% | shared |
| 3 | Ladder S1 #5: V / Smasher / Dum Dum (RRY) | 58.5% | shared |
| 4 | Showdown Dec 1: Smasher / Saburo / V (RRG) | 58.5% | shared |
| 5 | S4-07 Cross (RRG) | 58.5% | NEW |
| 6 | Smash the Curve | 57.4% | guide |
| 7 | S4-05 Mutant (RGG) | 56.3% | NEW |
| 8 | Ladder S1 #4: V / Padre / Jackie (RGG) | 55.4% | shared |
| 9 | Showdown Dec 1: Jackie / Padre / V (RGG) | 55.1% | shared |
| 10 | S4-02 Mutant (RGG) | 54.8% | NEW |
| 11 | Ladder: V / Smasher / Saburo (RRG) | 53.4% | ladder |
| 12 | Ladder S1 #3: Smasher / Dexter / Saburo (RRG) | 53.1% | shared |
| 13 | S4-19 Explorer (RRY) | 52.8% | NEW |
| 14 | BBG Cunningham Econ | 48.9% | meta |
| 15 | RRY Smasher Aggro | 47.7% | meta |
| 16 | S4-24 Explorer (RRB) | 47.4% | NEW |
| 17 | S4-20 Explorer (RRB) | 43.2% | NEW |
| 18 | S4-14 Explorer (BGG) | 42.0% | NEW |
| 19 | S4-18 Explorer (RRG) | 41.2% | NEW |
| 20 | YYB Rogue Gear | 40.3% | meta |
| 21 | GRY Trauma Team | 36.4% | meta |
| 22 | RRB Wakako Midrange | 33.0% | meta |
| 23 | Rainbow Fixer Stuff | 31.5% | meta |

## All-time leaderboard (pooled win % vs the meta archetypes)
| # | Deck | Origin | vs meta (raw) | Rating | Games | Percentile |
|---|---|---|---|---|---|---|
| 1 | S2-07 Explorer (RRB) | S2 explorer | 74.7% | 72.4% | 588 | 100 |
| 2 | S2-03 Cross (RGY) | S2 crossover | 73.0% | 70.8% | 588 | 98 |
| 3 | S1-01 Mutant (RRY) | S1 mutant | 71.4% | 70.1% | 924 | 96 |
| 4 | RRG Dexter Midrange | meta | 70.5% | 69.9% | 1728 | 94 |
| 5 | S2-05 Counter (RRG) | S2 counter | 71.8% | 69.8% | 588 | 92 |
| 6 | S2-02 Mutant (RGG) | S2 mutant | 70.9% | 69.4% | 756 | 90 |
| 7 | S1-03 Mutant (RBG) | S1 mutant | 70.0% | 68.5% | 756 | 88 |
| 8 | Ladder: V / Smasher / Saburo (RRG) | ladder | 68.0% | 66.8% | 868 | 86 |
| 9 | S2-06 Counter (RGG) | S2 counter | 68.0% | 66.4% | 588 | 84 |
| 10 | Showdown Nov 29: Dexter / Jackie / Padre (RGG) | shared | 66.5% | 64.4% | 406 | 82 |
| 11 | Ladder S1 #5: V / Smasher / Dum Dum (RRY) | shared | 66.0% | 63.9% | 406 | 80 |
| 12 | S4-07 Cross (RRG) | S4 crossover | 65.3% | 63.3% | 406 | 78 |
| 13 | Ladder: Jackie / Alt / Hanako (BBG) | ladder | 63.6% | 62.6% | 756 | 76 |
| 14 | Showdown Dec 1: Jackie / Padre / V (RGG) | shared | 64.0% | 62.2% | 406 | 73 |
| 15 | NC-08 Merc Contract (RRG) | NC original | 62.7% | 61.8% | 756 | 71 |

Rating = win rate vs the meta archetypes, shrunk toward 50% by a 60-game prior, so decks need volume to rank high. Percentile is the rank among all measured decks.