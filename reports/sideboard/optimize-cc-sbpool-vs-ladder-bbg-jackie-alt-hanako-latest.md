# Optimizer — CC sideboard pool

Field: Ladder: Jackie / Alt / Hanako (BBG). Bot: hard. Stage 1 70 games/candidate (shared seeds; it only nominates), stage 2 from 280 fresh games per stage (the same seeds for the unmodified deck and every nominee).

Adoption rule: evidence: stages of 280 fresh paired games up to 1120; adopt when the lower bound of the paired gain is above 1 point with at least 200 games, reject when the upper bound is below it, otherwise could not tell; a nominee with no gain after 2 stages (560 games) stops early as could not tell; α = 0.05 split over 4 nominees (Bonferroni) and spent over 4 looks (O'Brien–Fleming-type, z = 5.34 / 3.69 / 2.96 / 2.53).
A first confirmation here adopts a real gain of +3.6 points 8 times in 10 (+6.5 for a package move). It assumes a per-game spread of 0.256 for a one-card swap and 0.55 for a package move (one-card swap: the median of 9 Medium one-card swaps with 200 or more held-out games, measured 2026-11-24; package move: the tuning study's typical value).

Baseline win rate (stage 2): **58.4%**

**No change cleared the bar: the list is kept.**

| Change | Stage 1 | Screening gain | Stage 2 | Held-out paired gain | Outcome |
|---|---|---|---|---|---|
| -1 Bonnie and Clyde / +1 Valentino Street Racer | 72.9% | +7.1 | 56.6% | −1.8 pts [−6.9, +3.3], 560 games | could not tell (stopped early: no gain after 560 games) |
| -1 Peace Offering / +1 Nadia: Fighting Through Grief | 70.0% | +4.3 | 58.4% | +0.0 pts [−4.7, +4.7], 560 games | could not tell (stopped early: no gain after 560 games) |
| -1 Mantis Blades / +1 MaxTac AV | 68.6% | +2.9 | 60.2% | +2.1 pts [−0.0, +4.2], 1120 games | could not tell |
| -1 Industrial Assembly / +1 Riot Shield | 68.6% | +2.9 | 56.4% | −2.0 pts [−4.8, +0.9], 560 games | rejected |

## Stage 1 (all candidates)

- 72.9% (+7.1 paired, 95% [-0.1, +14.4]) — -1 Bonnie and Clyde / +1 Valentino Street Racer
- 70.0% (+4.3 paired, 95% [-5.0, +13.6]) — -1 Peace Offering / +1 Nadia: Fighting Through Grief
- 68.6% (+2.9 paired, 95% [-5.1, +10.8]) — -1 Mantis Blades / +1 MaxTac AV
- 68.6% (+2.9 paired, 95% [-1.1, +6.8]) — -1 Industrial Assembly / +1 Riot Shield
- 68.6% (+2.9 paired, 95% [-4.0, +9.7]) — -1 Peace Offering / +1 Detonate
- 68.6% (+2.9 paired, 95% [-5.1, +10.8]) — -1 Bonnie and Clyde / +1 MaxTac AV
- 68.6% (+2.9 paired, 95% [-1.1, +6.8]) — -1 Bonnie and Clyde / +1 Detonate
- 67.1% (+1.4 paired, 95% [-3.4, +6.3]) — -1 Synapse Burnout / +1 Riot Shield
- 67.1% (+1.4 paired, 95% [-1.4, +4.2]) — -1 Synapse Burnout / +1 Detonate
- 67.1% (+1.4 paired, 95% [-3.4, +6.3]) — -1 Industrial Assembly / +1 Detonate
- 67.1% (+1.4 paired, 95% [-4.9, +7.7]) — -1 Peace Offering / +1 Riot Shield
- 67.1% (+1.4 paired, 95% [-3.4, +6.3]) — -1 Satori: Sword of Saburo / +1 MaxTac AV
- 67.1% (+1.4 paired, 95% [-1.4, +4.2]) — -1 Satori: Sword of Saburo / +1 Riot Shield
- 67.1% (+1.4 paired, 95% [-4.9, +7.7]) — -1 Bonnie and Clyde / +1 Nadia: Fighting Through Grief
- 67.1% (+1.4 paired, 95% [-1.4, +4.2]) — -1 Bonnie and Clyde / +1 Riot Shield
- 65.7% (baseline) — (unchanged)
- 65.7% (+0.0 paired, 95% [-8.0, +8.0]) — -1 Mantis Blades / +1 Nadia: Fighting Through Grief
- 65.7% (+0.0 paired, 95% [-4.0, +4.0]) — -1 Mantis Blades / +1 Riot Shield
- 65.7% (+0.0 paired, 95% [-4.0, +4.0]) — -1 Mantis Blades / +1 Detonate
- 65.7% (+0.0 paired, 95% [-6.9, +6.9]) — -1 Industrial Assembly / +1 Nadia: Fighting Through Grief
- 65.7% (+0.0 paired, 95% [-10.6, +10.6]) — -1 Peace Offering / +1 MaxTac AV
- 65.7% (+0.0 paired, 95% [-8.9, +8.9]) — -1 Peace Offering / +1 Valentino Street Racer
- 65.7% (+0.0 paired, 95% [-4.0, +4.0]) — -1 Satori: Sword of Saburo / +1 Nadia: Fighting Through Grief
- 65.7% (+0.0 paired, 95% [-4.0, +4.0]) — -1 Satori: Sword of Saburo / +1 Detonate
- 65.7% (+0.0 paired, 95% [-8.0, +8.0]) — -1 Memory Relapse / +1 Nadia: Fighting Through Grief
- 64.3% (-1.4 paired, 95% [-8.9, +6.0]) — -1 Synapse Burnout / +1 Nadia: Fighting Through Grief
- 64.3% (-1.4 paired, 95% [-9.9, +7.0]) — -1 Industrial Assembly / +1 MaxTac AV
- 64.3% (-1.4 paired, 95% [-8.9, +6.0]) — -1 Industrial Assembly / +1 Valentino Street Racer
- 64.3% (-1.4 paired, 95% [-8.9, +6.0]) — -1 Satori: Sword of Saburo / +1 Valentino Street Racer
- 64.3% (-1.4 paired, 95% [-9.9, +7.0]) — -1 Memory Relapse / +1 MaxTac AV
- 64.3% (-1.4 paired, 95% [-8.9, +6.0]) — -1 Memory Relapse / +1 Valentino Street Racer
- 64.3% (-1.4 paired, 95% [-6.3, +3.4]) — -1 Memory Relapse / +1 Riot Shield
- 64.3% (-1.4 paired, 95% [-6.3, +3.4]) — -1 Memory Relapse / +1 Detonate
- 62.9% (-2.9 paired, 95% [-10.8, +5.1]) — -1 Synapse Burnout / +1 MaxTac AV
- 61.4% (-4.3 paired, 95% [-10.5, +1.9]) — -1 Synapse Burnout / +1 Valentino Street Racer
- 61.4% (-4.3 paired, 95% [-13.6, +5.0]) — -1 Mantis Blades / +1 Valentino Street Racer
- 58.6% (-7.1 paired, 95% [-14.4, +0.1]) — -1 6th Street Recruits / +1 Nadia: Fighting Through Grief
- 58.6% (-7.1 paired, 95% [-14.4, +0.1]) — -1 6th Street Recruits / +1 MaxTac AV
- 57.1% (-8.6 paired, 95% [-16.3, -0.9]) — -1 6th Street Recruits / +1 Valentino Street Racer
- 54.3% (-11.4 paired, 95% [-18.9, -3.9]) — -1 6th Street Recruits / +1 Detonate
- 52.9% (-12.9 paired, 95% [-20.8, -5.0]) — -1 6th Street Recruits / +1 Riot Shield

Screening numbers are on shared seeds and only nominate; the held-out paired gain is the figure to trust.

## Best list

```
# CC sideboard pool (optimized)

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

// Sideboard (8)
1 Detonate
2 Riot Shield
2 Valentino Street Racer
1 MaxTac AV
2 Nadia: Fighting Through Grief
```