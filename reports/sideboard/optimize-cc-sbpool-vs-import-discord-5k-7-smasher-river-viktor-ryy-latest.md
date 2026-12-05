# Optimizer — CC sideboard pool

Field: Discord 5k #7: Smasher / River / Viktor (RYY). Bot: hard. Stage 1 70 games/candidate (shared seeds; it only nominates), stage 2 from 280 fresh games per stage (the same seeds for the unmodified deck and every nominee).

Adoption rule: evidence: stages of 280 fresh paired games up to 1120; adopt when the lower bound of the paired gain is above 1 point with at least 200 games, reject when the upper bound is below it, otherwise could not tell; a nominee with no gain after 2 stages (560 games) stops early as could not tell; α = 0.05 split over 4 nominees (Bonferroni) and spent over 4 looks (O'Brien–Fleming-type, z = 5.34 / 3.69 / 2.96 / 2.53).
A first confirmation here adopts a real gain of +3.6 points 8 times in 10 (+6.5 for a package move). It assumes a per-game spread of 0.256 for a one-card swap and 0.55 for a package move (one-card swap: the median of 9 Medium one-card swaps with 200 or more held-out games, measured 2026-11-24; package move: the tuning study's typical value).

Baseline win rate (stage 2): **59.1%**

**No change cleared the bar: the list is kept.**

| Change | Stage 1 | Screening gain | Stage 2 | Held-out paired gain | Outcome |
|---|---|---|---|---|---|
| -1 Mantis Blades / +1 MaxTac AV | 55.7% | +5.7 | 57.1% | −2.0 pts [−6.6, +2.6], 560 games | could not tell (stopped early: no gain after 560 games) |
| -1 Industrial Assembly / +1 MaxTac AV | 54.3% | +4.3 | 58.9% | −0.2 pts [−4.9, +4.5], 560 games | could not tell (stopped early: no gain after 560 games) |
| -1 Peace Offering / +1 MaxTac AV | 54.3% | +4.3 | 57.9% | −1.3 pts [−6.7, +4.2], 560 games | could not tell (stopped early: no gain after 560 games) |
| -1 Synapse Burnout / +1 MaxTac AV | 52.9% | +2.9 | 55.8% | −0.1 pts [−3.6, +3.3], 840 games | could not tell (stopped early: no gain after 840 games) |

## Stage 1 (all candidates)

- 55.7% (+5.7 paired, 95% [-1.1, +12.5]) — -1 Mantis Blades / +1 MaxTac AV
- 54.3% (+4.3 paired, 95% [-5.0, +13.6]) — -1 Industrial Assembly / +1 MaxTac AV
- 54.3% (+4.3 paired, 95% [-3.1, +11.7]) — -1 Peace Offering / +1 MaxTac AV
- 52.9% (+2.9 paired, 95% [-6.0, +11.7]) — -1 Synapse Burnout / +1 MaxTac AV
- 52.9% (+2.9 paired, 95% [-1.1, +6.8]) — -1 Synapse Burnout / +1 Detonate
- 52.9% (+2.9 paired, 95% [-2.7, +8.5]) — -1 Mantis Blades / +1 Riot Shield
- 52.9% (+2.9 paired, 95% [-2.7, +8.5]) — -1 Industrial Assembly / +1 Detonate
- 52.9% (+2.9 paired, 95% [-1.1, +6.8]) — -1 Peace Offering / +1 Nadia: Fighting Through Grief
- 52.9% (+2.9 paired, 95% [-2.7, +8.5]) — -1 Satori: Sword of Saburo / +1 Riot Shield
- 51.4% (+1.4 paired, 95% [-3.4, +6.3]) — -1 Synapse Burnout / +1 Riot Shield
- 51.4% (+1.4 paired, 95% [-3.4, +6.3]) — -1 Peace Offering / +1 Riot Shield
- 51.4% (+1.4 paired, 95% [-6.0, +8.9]) — -1 Satori: Sword of Saburo / +1 Valentino Street Racer
- 51.4% (+1.4 paired, 95% [-6.0, +8.9]) — -1 6th Street Recruits / +1 Detonate
- 50.0% (baseline) — (unchanged)
- 50.0% (+0.0 paired, 95% [-6.9, +6.9]) — -1 Mantis Blades / +1 Nadia: Fighting Through Grief
- 50.0% (+0.0 paired, 95% [-6.9, +6.9]) — -1 Industrial Assembly / +1 Nadia: Fighting Through Grief
- 50.0% (+0.0 paired, 95% [-4.0, +4.0]) — -1 Industrial Assembly / +1 Riot Shield
- 50.0% (+0.0 paired, 95% [-6.9, +6.9]) — -1 Satori: Sword of Saburo / +1 MaxTac AV
- 50.0% (+0.0 paired, 95% [-5.6, +5.6]) — -1 Memory Relapse / +1 Detonate
- 50.0% (+0.0 paired, 95% [-8.9, +8.9]) — -1 Bonnie and Clyde / +1 MaxTac AV
- 50.0% (+0.0 paired, 95% [-8.9, +8.9]) — -1 6th Street Recruits / +1 Nadia: Fighting Through Grief
- 50.0% (+0.0 paired, 95% [-6.9, +6.9]) — -1 6th Street Recruits / +1 MaxTac AV
- 50.0% (+0.0 paired, 95% [-6.9, +6.9]) — -1 6th Street Recruits / +1 Riot Shield
- 48.6% (-1.4 paired, 95% [-10.8, +7.9]) — -1 Synapse Burnout / +1 Valentino Street Racer
- 48.6% (-1.4 paired, 95% [-9.9, +7.0]) — -1 Mantis Blades / +1 Valentino Street Racer
- 48.6% (-1.4 paired, 95% [-7.7, +4.9]) — -1 Industrial Assembly / +1 Valentino Street Racer
- 48.6% (-1.4 paired, 95% [-7.7, +4.9]) — -1 Peace Offering / +1 Valentino Street Racer
- 48.6% (-1.4 paired, 95% [-6.3, +3.4]) — -1 Peace Offering / +1 Detonate
- 48.6% (-1.4 paired, 95% [-7.7, +4.9]) — -1 Satori: Sword of Saburo / +1 Nadia: Fighting Through Grief
- 48.6% (-1.4 paired, 95% [-8.9, +6.0]) — -1 Satori: Sword of Saburo / +1 Detonate
- 48.6% (-1.4 paired, 95% [-6.3, +3.4]) — -1 Memory Relapse / +1 Valentino Street Racer
- 48.6% (-1.4 paired, 95% [-8.9, +6.0]) — -1 6th Street Recruits / +1 Valentino Street Racer
- 47.1% (-2.9 paired, 95% [-9.7, +4.0]) — -1 Synapse Burnout / +1 Nadia: Fighting Through Grief
- 47.1% (-2.9 paired, 95% [-9.7, +4.0]) — -1 Mantis Blades / +1 Detonate
- 47.1% (-2.9 paired, 95% [-8.5, +2.7]) — -1 Memory Relapse / +1 MaxTac AV
- 47.1% (-2.9 paired, 95% [-8.5, +2.7]) — -1 Memory Relapse / +1 Riot Shield
- 47.1% (-2.9 paired, 95% [-9.7, +4.0]) — -1 Bonnie and Clyde / +1 Nadia: Fighting Through Grief
- 47.1% (-2.9 paired, 95% [-8.5, +2.7]) — -1 Bonnie and Clyde / +1 Riot Shield
- 45.7% (-4.3 paired, 95% [-9.1, +0.5]) — -1 Memory Relapse / +1 Nadia: Fighting Through Grief
- 45.7% (-4.3 paired, 95% [-11.7, +3.1]) — -1 Bonnie and Clyde / +1 Detonate
- 44.3% (-5.7 paired, 95% [-13.6, +2.1]) — -1 Bonnie and Clyde / +1 Valentino Street Racer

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