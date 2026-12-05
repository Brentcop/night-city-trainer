# Optimizer — Collectors Campus Friendly #2: Smasher / V / Saburo (RRG)

Field: Discord 5k #7: Smasher / River / Viktor (RYY). Bot: lookahead. Stage 1 70 games/candidate (shared seeds; it only nominates), stage 2 from 280 fresh games per stage (the same seeds for the unmodified deck and every nominee).

Adoption rule: evidence: stages of 280 fresh paired games up to 1120; adopt when the lower bound of the paired gain is above 1 point with at least 200 games, reject when the upper bound is below it, otherwise could not tell; a nominee with no gain after 2 stages (560 games) stops early as could not tell; α = 0.05 split over 6 nominees (Bonferroni) and spent over 4 looks (O'Brien–Fleming-type, z = 5.61 / 3.89 / 3.11 / 2.66).
A first confirmation here adopts a real gain of +3.7 points 8 times in 10 (+6.7 for a package move). It assumes a per-game spread of 0.256 for a one-card swap and 0.55 for a package move (one-card swap: the median of 9 Medium one-card swaps with 200 or more held-out games, measured 2026-11-24; package move: the tuning study's typical value).

Baseline win rate (stage 2): **57.5%**

**No change cleared the bar: the list is kept.**

| Change | Stage 1 | Screening gain | Stage 2 | Held-out paired gain | Outcome |
|---|---|---|---|---|---|
| -1 Memory Relapse / +1 Johnny Silverhand: Never Stop Fighting | 55.7% | +5.7 | 57.3% | −0.2 pts [−4.0, +3.7], 560 games | could not tell (stopped early: no gain after 560 games) |
| -1 Synapse Burnout / +1 V: Roamer of the Badlands | 55.7% | +5.7 | 55.2% | −2.3 pts [−6.4, +1.8], 560 games | could not tell (stopped early: no gain after 560 games) |
| -1 Memory Relapse / +1 Screw: Lovelorn Fool | 52.9% | +2.9 | 57.0% | −0.5 pts [−4.6, +3.6], 560 games | could not tell (stopped early: no gain after 560 games) |
| Legend: V: Streetkid → Yorinobu Arasaka: Embracing Destruction | 52.9% | +2.9 | 52.3% | −5.2 pts [−12.2, +1.8], 560 games | could not tell (stopped early: no gain after 560 games) |
| -1 Memory Relapse / +1 MaxTac AV | 52.9% | +2.9 | 57.3% | +2.3 pts [+0.1, +4.5], 1120 games | could not tell |
| -1 Satori: Sword of Saburo / +1 Kerry Eurodyne: The Last Rockerboy | 51.4% | +1.4 | 55.0% | −2.5 pts [−7.1, +2.1], 560 games | could not tell (stopped early: no gain after 560 games) |

## Stage 1 (all candidates)

- 55.7% (+5.7 paired, 95% [-2.1, +13.6]) — -1 Memory Relapse / +1 Johnny Silverhand: Never Stop Fighting
- 55.7% (+5.7 paired, 95% [-1.1, +12.5]) — -1 Synapse Burnout / +1 V: Roamer of the Badlands
- 52.9% (+2.9 paired, 95% [-5.1, +10.8]) — -1 Memory Relapse / +1 Screw: Lovelorn Fool
- 52.9% (+2.9 paired, 95% [-7.7, +13.4]) — Legend: V: Streetkid → Yorinobu Arasaka: Embracing Destruction
- 52.9% (+2.9 paired, 95% [-5.1, +10.8]) — -1 Memory Relapse / +1 MaxTac AV
- 51.4% (+1.4 paired, 95% [-6.0, +8.9]) — -1 Satori: Sword of Saburo / +1 Kerry Eurodyne: The Last Rockerboy
- 51.4% (+1.4 paired, 95% [-4.9, +7.7]) — -1 Satori: Sword of Saburo / +1 Chrome Fang
- 50.0% (baseline) — (unchanged)
- 50.0% (+0.0 paired, 95% [-5.6, +5.6]) — -1 6th Street Recruits / +1 Valentino Street Racer
- 50.0% (+0.0 paired, 95% [-6.9, +6.9]) — -1 Satori: Sword of Saburo / +1 Screw: Lovelorn Fool
- 50.0% (+0.0 paired, 95% [-5.6, +5.6]) — -1 Bonnie and Clyde / +1 Saul Bright: Stormrider
- 50.0% (+0.0 paired, 95% [-8.0, +8.0]) — -1 Memory Relapse / +1 Octant
- 50.0% (+0.0 paired, 95% [-6.9, +6.9]) — -1 Bonnie and Clyde / +1 MaxTac AV
- 50.0% (+0.0 paired, 95% [-5.6, +5.6]) — -1 Memory Relapse / +1 Sandayu Oda: Hanako's Guardian
- 50.0% (+0.0 paired, 95% [-4.0, +4.0]) — -1 6th Street Recruits / +1 Johnny Silverhand: Never Stop Fighting
- 50.0% (+0.0 paired, 95% [-5.6, +5.6]) — -1 Memory Relapse / +1 Chrome Fang
- 48.6% (-1.4 paired, 95% [-6.3, +3.4]) — -1 6th Street Recruits / +1 Minotaur
- 48.6% (-1.4 paired, 95% [-7.7, +4.9]) — -1 Memory Relapse / +1 V: Roamer of the Badlands
- 48.6% (-1.4 paired, 95% [-8.9, +6.0]) — -1 Bonnie and Clyde / +1 Screw: Lovelorn Fool
- 48.6% (-1.4 paired, 95% [-7.7, +4.9]) — -1 Satori: Sword of Saburo / +1 V: Roamer of the Badlands
- 48.6% (-1.4 paired, 95% [-6.3, +3.4]) — -1 6th Street Recruits / +1 Chrome Fang
- 48.6% (-1.4 paired, 95% [-9.9, +7.0]) — -1 Bonnie and Clyde / +1 Kerry Eurodyne: The Last Rockerboy
- 48.6% (-1.4 paired, 95% [-8.9, +6.0]) — -1 Bonnie and Clyde / +1 6th Street Recruits
- 48.6% (-1.4 paired, 95% [-11.6, +8.7]) — Legend: V: Streetkid → Johnny Silverhand: Rocking Renegade
- 47.1% (-2.9 paired, 95% [-9.7, +4.0]) — -1 Bonnie and Clyde / +1 Valentino Street Racer
- 47.1% (-2.9 paired, 95% [-8.5, +2.7]) — -1 6th Street Recruits / +1 Royce: Don't Call Me Simon
- 47.1% (-2.9 paired, 95% [-8.5, +2.7]) — -1 Memory Relapse / +1 Royce: Don't Call Me Simon
- 47.1% (-2.9 paired, 95% [-8.5, +2.7]) — Legend: Saburo Arasaka: Stubborn Patriarch → Panam Palmer: Nomad Cavalry
- 47.1% (-2.9 paired, 95% [-6.8, +1.1]) — -1 Bonnie and Clyde / +1 Sandayu Oda: Hanako's Guardian
- 47.1% (-2.9 paired, 95% [-6.8, +1.1]) — -1 Bonnie and Clyde / +1 Nadia: Fighting Through Grief
- 47.1% (-2.9 paired, 95% [-9.7, +4.0]) — -1 Satori: Sword of Saburo / +1 Royce: Don't Call Me Simon
- 47.1% (-2.9 paired, 95% [-6.8, +1.1]) — -1 6th Street Recruits / +1 Saul Bright: Stormrider
- 47.1% (-2.9 paired, 95% [-9.7, +4.0]) — -1 Bonnie and Clyde / +1 Chrome Fang
- 47.1% (-2.9 paired, 95% [-9.7, +4.0]) — -1 Memory Relapse / +1 Minotaur
- 45.7% (-4.3 paired, 95% [-10.5, +1.9]) — -1 6th Street Recruits / +1 Sandayu Oda: Hanako's Guardian
- 45.7% (-4.3 paired, 95% [-9.1, +0.5]) — -1 Bonnie and Clyde / +1 Octant
- 45.7% (-4.3 paired, 95% [-10.5, +1.9]) — -1 Bonnie and Clyde / +1 Royce: Don't Call Me Simon
- 44.3% (-5.7 paired, 95% [-11.2, -0.2]) — Legend: Saburo Arasaka: Stubborn Patriarch → Goro Takemura: Vengeful Bodyguard
- 42.9% (-7.1 paired, 95% [-16.3, +2.1]) — Legend: Adam Smasher: Ender of Legends → Royce: Psycho on the Edge
- 42.9% (-7.1 paired, 95% [-14.4, +0.1]) — Legend: Adam Smasher: Ender of Legends → Johnny Silverhand: Rocking Renegade
- 41.4% (-8.6 paired, 95% [-18.1, +1.0]) — Legend: Adam Smasher: Ender of Legends → Dexter DeShawn: Off the Grid

Screening numbers are on shared seeds and only nominate; the held-out paired gain is the figure to trust.

## Best list

```
# Collectors Campus Friendly #2: Smasher / V / Saburo (RRG) (optimized)

// Legends (3)
1 Saburo Arasaka: Stubborn Patriarch
1 Adam Smasher: Ender of Legends
1 V: Streetkid

// Units (16)
2 6th Street Recruits
3 Meredith Stout: Stone Cold Corpo
3 Pepe Najarro: Working Doubles
2 MaxTac AV
3 Animals Wrecker
3 Yorinobu Arasaka: Steel Dragon

// Gears (6)
3 Mantis Blades
3 Satori: Sword of Saburo

// Programs (18)
3 Industrial Assembly
3 Peace Offering
3 Synapse Burnout
3 Bonnie and Clyde
3 Memory Relapse
3 Carnage at the Colosseum

// Sideboard (7)
1 Detonate
2 Riot Shield
2 Valentino Street Racer
2 Nadia: Fighting Through Grief
```