# Optimizer — Collectors Campus Friendly #2: Smasher / V / Saburo (RRG)

Field: Showdown Nov 29: Dexter / Jackie / Padre (RGG). Bot: lookahead. Stage 1 70 games/candidate (shared seeds; it only nominates), stage 2 from 280 fresh games per stage (the same seeds for the unmodified deck and every nominee).

Adoption rule: evidence: stages of 280 fresh paired games up to 1120; adopt when the lower bound of the paired gain is above 1 point with at least 200 games, reject when the upper bound is below it, otherwise could not tell; a nominee with no gain after 2 stages (560 games) stops early as could not tell; α = 0.05 split over 2 nominees (Bonferroni) and spent over 4 looks (O'Brien–Fleming-type, z = 4.86 / 3.34 / 2.67 / 2.28).
A first confirmation here adopts a real gain of +3.7 points 8 times in 10 (+6.7 for a package move). It assumes a per-game spread of 0.256 for a one-card swap and 0.55 for a package move (one-card swap: the median of 9 Medium one-card swaps with 200 or more held-out games, measured 2026-11-24; package move: the tuning study's typical value).

Baseline win rate (stage 2): **65.7%**

**Best list: -1 Memory Relapse / +1 MaxTac AV**, held-out paired gain +2.9 pts [+1.2, +4.5], 1120 games.

| Change | Stage 1 | Screening gain | Stage 2 | Held-out paired gain | Outcome |
|---|---|---|---|---|---|
| -1 Memory Relapse / +1 MaxTac AV | 72.9% | +5.7 | 68.6% | +2.9 pts [+1.2, +4.5], 1120 games | adopted |
| -1 Satori: Sword of Saburo / +1 Royce: Don't Call Me Simon | 68.6% | +1.4 | 66.1% | −1.3 pts [−3.8, +1.3], 560 games | could not tell (stopped early: no gain after 560 games) |

## Stage 1 (all candidates)

- 72.9% (+5.7 paired, 95% [+0.2, +11.2]) — -1 Memory Relapse / +1 MaxTac AV
- 68.6% (+1.4 paired, 95% [-3.4, +6.3]) — -1 Satori: Sword of Saburo / +1 Royce: Don't Call Me Simon
- 67.1% (baseline) — (unchanged)
- 67.1% (+0.0 paired, 95% [-4.0, +4.0]) — -1 Memory Relapse / +1 Johnny Silverhand: Never Stop Fighting
- 67.1% (+0.0 paired, 95% [-5.6, +5.6]) — -1 Satori: Sword of Saburo / +1 Chrome Fang
- 67.1% (+0.0 paired, 95% [-5.6, +5.6]) — -1 Satori: Sword of Saburo / +1 V: Roamer of the Badlands
- 67.1% (+0.0 paired, 95% [-4.0, +4.0]) — -1 Memory Relapse / +1 Sandayu Oda: Hanako's Guardian
- 67.1% (+0.0 paired, 95% [-5.6, +5.6]) — -1 6th Street Recruits / +1 Saul Bright: Stormrider
- 67.1% (+0.0 paired, 95% [-5.6, +5.6]) — -1 Memory Relapse / +1 Minotaur
- 65.7% (-1.4 paired, 95% [-6.3, +3.4]) — -1 6th Street Recruits / +1 Valentino Street Racer
- 65.7% (-1.4 paired, 95% [-6.3, +3.4]) — -1 6th Street Recruits / +1 Minotaur
- 65.7% (-1.4 paired, 95% [-7.7, +4.9]) — -1 Satori: Sword of Saburo / +1 Screw: Lovelorn Fool
- 65.7% (-1.4 paired, 95% [-4.2, +1.4]) — -1 Memory Relapse / +1 Octant
- 64.3% (-2.9 paired, 95% [-9.7, +4.0]) — -1 6th Street Recruits / +1 Royce: Don't Call Me Simon
- 64.3% (-2.9 paired, 95% [-6.8, +1.1]) — -1 Memory Relapse / +1 Royce: Don't Call Me Simon
- 64.3% (-2.9 paired, 95% [-8.5, +2.7]) — -1 6th Street Recruits / +1 Sandayu Oda: Hanako's Guardian
- 64.3% (-2.9 paired, 95% [-6.8, +1.1]) — -1 Bonnie and Clyde / +1 Sandayu Oda: Hanako's Guardian
- 64.3% (-2.9 paired, 95% [-8.5, +2.7]) — -1 6th Street Recruits / +1 Johnny Silverhand: Never Stop Fighting
- 64.3% (-2.9 paired, 95% [-12.6, +6.9]) — Legend: V: Streetkid → Johnny Silverhand: Rocking Renegade
- 64.3% (-2.9 paired, 95% [-8.5, +2.7]) — -1 Synapse Burnout / +1 V: Roamer of the Badlands
- 64.3% (-2.9 paired, 95% [-13.4, +7.7]) — Legend: V: Streetkid → Yorinobu Arasaka: Embracing Destruction
- 64.3% (-2.9 paired, 95% [-8.5, +2.7]) — -1 Bonnie and Clyde / +1 Royce: Don't Call Me Simon
- 62.9% (-4.3 paired, 95% [-10.5, +1.9]) — -1 Satori: Sword of Saburo / +1 Kerry Eurodyne: The Last Rockerboy
- 62.9% (-4.3 paired, 95% [-9.1, +0.5]) — -1 Bonnie and Clyde / +1 Saul Bright: Stormrider
- 62.9% (-4.3 paired, 95% [-10.5, +1.9]) — -1 Bonnie and Clyde / +1 MaxTac AV
- 62.9% (-4.3 paired, 95% [-10.5, +1.9]) — -1 6th Street Recruits / +1 Chrome Fang
- 62.9% (-4.3 paired, 95% [-9.1, +0.5]) — -1 Memory Relapse / +1 Chrome Fang
- 62.9% (-4.3 paired, 95% [-10.5, +1.9]) — -1 Bonnie and Clyde / +1 6th Street Recruits
- 62.9% (-4.3 paired, 95% [-9.1, +0.5]) — -1 Memory Relapse / +1 Screw: Lovelorn Fool
- 61.4% (-5.7 paired, 95% [-12.5, +1.1]) — -1 Bonnie and Clyde / +1 Valentino Street Racer
- 61.4% (-5.7 paired, 95% [-11.2, -0.2]) — -1 Memory Relapse / +1 V: Roamer of the Badlands
- 61.4% (-5.7 paired, 95% [-12.5, +1.1]) — -1 Bonnie and Clyde / +1 Screw: Lovelorn Fool
- 61.4% (-5.7 paired, 95% [-11.2, -0.2]) — -1 Bonnie and Clyde / +1 Nadia: Fighting Through Grief
- 61.4% (-5.7 paired, 95% [-11.2, -0.2]) — -1 Bonnie and Clyde / +1 Octant
- 60.0% (-7.1 paired, 95% [-13.2, -1.1]) — Legend: Saburo Arasaka: Stubborn Patriarch → Panam Palmer: Nomad Cavalry
- 60.0% (-7.1 paired, 95% [-13.2, -1.1]) — -1 Bonnie and Clyde / +1 Kerry Eurodyne: The Last Rockerboy
- 60.0% (-7.1 paired, 95% [-13.2, -1.1]) — -1 Bonnie and Clyde / +1 Chrome Fang
- 58.6% (-8.6 paired, 95% [-16.3, -0.9]) — Legend: Saburo Arasaka: Stubborn Patriarch → Goro Takemura: Vengeful Bodyguard
- 54.3% (-12.9 paired, 95% [-21.7, -4.0]) — Legend: Adam Smasher: Ender of Legends → Royce: Psycho on the Edge
- 52.9% (-14.3 paired, 95% [-22.5, -6.0]) — Legend: Adam Smasher: Ender of Legends → Johnny Silverhand: Rocking Renegade
- 50.0% (-17.1 paired, 95% [-26.0, -8.3]) — Legend: Adam Smasher: Ender of Legends → Dexter DeShawn: Off the Grid

Screening numbers are on shared seeds and only nominate; the held-out paired gain is the figure to trust.

## Best list

```
# Collectors Campus Friendly #2: Smasher / V / Saburo (RRG) (optimized)

// Legends (3)
1 Saburo Arasaka: Stubborn Patriarch
1 Adam Smasher: Ender of Legends
1 V: Streetkid

// Units (17)
2 6th Street Recruits
3 Meredith Stout: Stone Cold Corpo
3 Pepe Najarro: Working Doubles
3 MaxTac AV
3 Animals Wrecker
3 Yorinobu Arasaka: Steel Dragon

// Gears (6)
3 Mantis Blades
3 Satori: Sword of Saburo

// Programs (17)
3 Industrial Assembly
3 Peace Offering
3 Synapse Burnout
3 Bonnie and Clyde
2 Memory Relapse
3 Carnage at the Colosseum

// Sideboard (7)
1 Detonate
2 Riot Shield
2 Valentino Street Racer
2 Nadia: Fighting Through Grief
```