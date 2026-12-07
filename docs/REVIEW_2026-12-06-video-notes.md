# Review: ideas players have suggested, tested in our own games (2026-12-06)

Players have suggested a number of ideas about how the game should be played. We tested a few of them to see whether they should change:

- the bots,
- the coach's move grades,
- the Game review's ratings,
- or how we score decks.

The ideas came from judgement notes we keep locally. They are opinions, not evidence: each was treated as a question to put to our own games, and nothing here rests on what was said. No player, channel or video is named, and nothing from a note is quoted.

**Rules of the study.**
- Every figure is from Hard-vs-Hard games on SIM_VERSION 13, played for this review with seeds from 620,000,000 to 650,100,000. Those seeds are kept apart from every recorded event, rating run and season.
- Intervals are 95%, and paired wherever a forced choice or the duplicate format allowed it.
- A bot change counts as passing only if its paired interval lies wholly above zero (for botcheck, above 50%). Two policies scored on the same hands share the error rate by Bonferroni (97.5% each).
- Associations in the bots' own games are labelled as associations. They decide nothing on their own: the player who is ahead plays differently from the one who is behind.
- Nothing is switched on by default, and `SIM_VERSION` is unchanged, so the game corpus, the benchmark and every recorded pin are untouched. The one new option, `equipSolo`, is off unless a spec sets it.

**Scale.** 7,778 forced-choice mulligan games, 4,680 traced games and 5,952 duplicate-format games: 18,410 Hard games in all, on a shared 16-thread PC.

## Short version

| # | Idea players have suggested | What we measured | Verdict |
|---|---|---|---|
| 1 | BBG should keep a hand with a removal Program and mulligan one without | Forced keep against forced mulligan of the same BBG hands | **Reject** for the bots: no gain from mulliganing |
| 2 | Don't attack into an open Overwatch when the rival can swing back | How Hard's attackers fare into a ready Overwatch; the earlier `fastTricks` test | **No change**: the fix this points to was measured and lost |
| 3 | Sell cards past their time; keep enough sellables | Hands with nothing to sell, by turn; the earlier `sellHoldCut` test | **Could not tell** (association only); no change |
| 4 | Put blockers out when ahead, and on the last turn | Win rate by ready blockers when 2+ Gigs ahead | **Could not tell** (association only); no change |
| 5 | Equip the Solo Legend before it goes Solo | How often Hard does it; new opt-in `equipSolo`, botcheck | **Reject**: 49.4% [49.1, 49.7] |
| 6 | Jacked-In Voodoo Boy is often better left alone than removed early | Win rate by whether it was gone by the next turn | **Could not tell**; no change |
| 7 | In overtime, getting one die ahead decides the game | The engine and the evaluation | **Already modelled**; nothing to change |
| 8 | The top colour pills form a triangle or cycle (deck choice) | `public/data/h2h.json` by pill | **Our games disagree** on the BBG pairings; no scoring change (as briefed) |

**Recommendation for the owner (yes or no): change nothing in the bots, the coach, the Game review or the deck scoring.** Keep `equipSolo` as an off-by-default switch beside `sellHoldCut` and `fastTricks` (yes), or delete it (no). **The owner's decision (2026-12-06): keep it, off.** No coach tip or review note was added, because no idea passed a test.

## 1. BBG and a removal Program in the opening hand

**What was tested.** The BBG lists were each played against the 12 best-rated non-BBG lists (one entry per list). Each deal was played twice with the same seed and first player: once with BBG's opening hand forced kept, and once forced mulliganed. Both seats were Hard.

- That gives both outcomes for every hand, as `scripts/mulligan-check.ts` does.
- "Removal Program" means a hard answer the lists play: Les Elemens, Pyramid Song, Towerfall or Unlikely Bond. A second, wider reading also counted Chrome Reverie, Memory Relapse and Nocturne.
- Coverage: 3,889 hands (7,778 games), 13 BBG lists, 149 pairings. The run stopped at 72% of its plan when the machine ran out of process slots. The pairings it reached are a prefix of the plan, so they are a sample, not a choice.

**Figures.**
- Hard's rule keeps 72.7% of BBG hands. 77.8% of hands hold a hard removal Program.
- Association: kept hands win 41.8% [39.7, 43.9] with removal (2,119) and 37.5% [33.9, 41.1] without (707). Removal in hand goes with winning, as players say.
- Forced choice, gain of mulligan over keep:
  - kept hands without hard removal: **+1.3 points [−3.5, 6.1]** (707); going first +5.3 [−2.0, 12.5], going second −2.5 [−8.8, 3.8];
  - kept hands with neither removal nor a stall: +3.7 [−5.3, 12.7] (189).
- Policies scored offline against Hard's rule on all 3,889 hands (97.5%):
  - "also mulligan a kept hand without hard removal": **+0.2 [−0.8, 1.2]** (changes 707 hands);
  - "also mulligan a kept hand without removal or stall": +0.2 [−0.3, 0.7] (changes 189 hands).

**Verdict: reject.** A hand with removal is better, but a new six cards is not better than the hand without it. Either policy is worth at most about 1.2 points over BBG's games, and the data cannot tell it from zero.

An aside, which runs the other way from the idea: going second, hands the rule mulligans despite holding removal did better mulliganed (+8.0 [2.5, 13.5], n = 449). That is one subgroup out of ten, so it is a lead, not a finding.

## 2. Attacking into an open Overwatch

**What was tested.** The trace run: 4,680 Hard-vs-Hard games, the 40 best-rated lists (one entry per list) in every ordered pairing, 3 deals each. It recorded every attack, and whether the rival had an Overwatch on a ready host, a source to pay and a card to discard.

**Figures.**
- 198 of 59,766 attacks went into such an Overwatch.
- The attacker was still there at its owner's next turn in 38.4% [31.6, 45.2] of them, against 64.1% [63.7, 64.5] of attacks in the same turns with no Overwatch on the rival side. So the danger is real in our games too.
- Hard attacked in 401 of the 1,675 main-phase decisions that offered an attack with a rival Overwatch ready (24%). The attack rate in other positions was not recorded, so whether Overwatch already holds Hard back is not measured here.

**Verdict: no change.** What would make the bot price this better is having the defender's play-out agents fire tricks in the reaction window. That is `fastTricks`, which was measured on 2026-11-24 and 25 (docs/BOT_TOOLKIT.md §6): Hard 49.3% [49.0, 49.6], Medium 49.8% [49.7, 49.8], a small loss on both. Nothing new was built.

## 3. Selling and keeping sellables

**Figures (trace run, associations).**
- A player started their last turn with no sellable card in hand 13.1% [12.5, 13.8] of the time.
- Mid-game (global turns 5 to 8), starting a turn with nothing to sell went with a 37.4% win rate (473) against 50.3% with something (18,247). Late (turns 9 to 12) it was 43.8% against 48.9%.
- A player who is behind has fewer cards and fewer sellables, so this does not show that holding a sellable wins.

**Verdict: could not tell; no change.** The change this idea points to, crediting cards kept in hand when the bot compares sells, is `sellHoldCut`, which was shelved after Hard lost to itself with it (48.9% [48.3, 49.4], docs/BOT_TOOLKIT.md §6).

## 4. Blockers when ahead

**Figures (trace run, associations).** Starting a turn 2+ Gigs ahead in global turns 9 to 12, the win rate was:
- 90.7% [85.7, 95.7] with 2+ ready Blockers (129);
- 79.0% [76.4, 81.6] with 1 (966);
- 69.3% [67.7, 70.8] with none (3,250).

**Verdict: could not tell; no change.** Blockers come with a stronger board, so this association cannot separate the plan from the position. A forced-choice test (blocker against another play in the same positions) would be needed. The last-turn variant was not reached.

## 5. Equip the Solo Legend before it goes Solo

**What Hard does now.** In the trace run:
- 2,793 of 7,356 equip choices had a face-up Go Solo Legend among the targets, and Hard chose the Legend in 69 (2.5%). Its equip rule (`chooseUnitOpt`) puts Gear on a Unit on the field unless the Gear has a "when spent" trigger.
- The Gear in those choices was mostly Satori (1,067), Mantis Blades (893), Overwatch (292) and Adrenaline Converter (236).
- Only 52 of 8,394 Go Solo plays had Gear on the Legend already. They won 28.8% against 48.0%, but those are mostly positions with no Unit to equip.

**The change.** `equipSolo` (`HeuristicOptions` and the spec field; off by default) equips the Legend instead whenever it has Go Solo and its Go Solo cost is at most the player's Eddies plus Legends next turn.

**Botcheck, duplicate format.** 32 lists (`--decks import-showdown-week`), `--per 3`, seed 650,000,001; Hard with the option against Hard without: **49.4% [49.1, 49.7]** over 2,976 pairs (5,952 games). Swept pairs 30 against 67; per-pair SD 0.18.

**Verdict: reject.** The rule as written is a small, clear loss. The per-deck sensitivity report was not run, since there is nothing to adopt. It would cost about 9,000 more Hard games on these 32 lists at `--per 1`.

A narrower rule (one Gear, a Legend that goes Solo that very next turn, never instead of an attacker's Gear) might do better. That is an untested idea, not a recommendation.

## 6. Jacked-In Voodoo Boy

**Figures (trace run, associations).**
- 1,316 turns began with a rival Jacked-In Voodoo Boy on the field. It was gone by the next turn in 15.4% of early turns (global 1 to 6) and 18.2% of later ones.
- Early: the player won 55.1% [45.3, 64.9] when it was gone (98) and 52.7% [48.5, 56.9] when it stayed (537). Later: 58.1% against 52.1%.

**Verdict: could not tell; no change.** Hard rarely removes it at all, and the samples are too small and confounded to say more.

## 7. Overtime

The engine applies rule 1.11 exactly (`checkState`: in overtime, 7 Gigs wins at once). At 6 Gigs each, the first steal decides the game. 39.5% of the traced games reached overtime.

The evaluation counts every Gig double in overtime and has the `rivalLethal` term, and every play-out ends when the game does.

**Verdict: already modelled; nothing to change.**

## 8. Which deck to bring: a triangle or a cycle

Players have suggested two loops among the top pills:
- BBG beats GGR, YYR beats BBG, GGR beats YYR;
- GGR and GRR beat YYR, YYR beats BBG, BBG beats GGR.

Our head-to-heads (`public/data/h2h.json`, Hard, v13; raw games pooled by colour pill, with the mean shrunk estimate in brackets):

| Pairing | Raw (games) | Shrunk |
|---|---|---|
| GGR vs BBG | 55.8% ±2.0 (2,396) | 59.0% |
| BBG vs YYR | 56.9% ±1.7 (3,114) | 52.3% |
| GGR vs YYR | 59.9% ±1.8 (2,836) | 60.4% |
| GRR vs YYR | 54.2% ±1.3 (6,009) | 58.1% |
| GRR vs BBG | 56.6% ±1.3 (5,623) | 56.3% |
| GRR vs GGR | 49.2% ±0.9 (11,926) | 47.4% |

The ± treats games as independent and ignores the spread between lists, so it is too narrow.

- The GGR and GRR over YYR legs agree with our games.
- Both BBG legs run the other way: in our games GGR beats BBG and BBG beats YYR, so there is no loop. The order is GGR ≈ GRR > BBG > YYR.
- Every player here is a bot. A deck that is harder for people to pilot could still meet these matchups differently at a table.

**Verdict: no scoring change** (as briefed). The forecast and the ratings already read these figures.

## What was changed in the repository

- `src/ai/heuristic.ts`: `HeuristicOptions.equipSolo` (default false, in `configLabel` as `esolo`), read only in the equip branch of `chooseUnitOpt`.
- `scripts/agent-spec.ts`: the spec field `equipSolo`, passed through `fromSpec`.
- With the option absent, every game is the same as before. No `SIM_VERSION` bump.

The scratch scripts (a harness that plays seeded games in-process and the analyses) were kept outside the repository.
