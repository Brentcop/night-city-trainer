# Sealed play: packs, pools and the deck builder

What a sealed player opens, where each fact comes from, what is assumed, how pools are seeded (ROADMAP3 MOD-4, 2026-12-01),
how a deck is built from a pool (MOD-5), and the events played with them (MOD-6, all the same day). Bots only. Team events
(Chooms, MOD-7) are in [CHOOMS.md](CHOOMS.md).

- The contents: `src/content/sealed/packContents.ts` (`PACK_CONTENTS`, `SOURCES`). The one place to edit.
- Opening packs: `src/lib/sealedPools.ts` (pure, seeded, Node and browser).
- A look at a pool: `npx tsx scripts/sealed-pool.ts --format prerelease --seed 1 [--entrant KEY] [--json]` (writes nothing).
- Deck rules: `validateDeck(deck, format, pool)` in `src/engine/deck.ts`, with the pool's ids from `poolIds`.

## Formats

| Format (`playFormat`) | Rules | Opened | Legends played |
|---|---|---|---|
| `prerelease` | D.2.1 | A kit: 6 boosters, 3 kit Legends, the Gorilla Arms promo (76 cards) | exactly 3 |
| `six-pack` | D.2.2 | 6 boosters (72 cards) | 0 to 3 |
| `chroming-up` | D.2.3 | 6 boosters, then 1 after round 1 and 1 after round 2 (72, 84, 96 cards) | 0 to 3 |
| `chooms-sealed` | D.2.4 | 18 boosters for the team of three (216 cards) | 0 to 3 each |

The dice of a kit are not cards and are left out.

## Contents and sources

In our own words. All pages read on 2026-12-01 unless another day is given.

| Fact | Source |
|---|---|
| A Pre-Release kit holds 6 Welcome to Night City Retail boosters, 3 random extra Legends and a promo | Tournament rules D.2.1; [cyberpunktcg.com, Pre-Release kit](https://cyberpunktcg.com/blog/wnc-pr-kit) (2026-09-23); also the [sealed primer](https://cyberpunktcg.com/blog/sealed-primer) (2026-08-19) and the [event guide](https://cyberpunktcg.com/prerelease-event-guide) |
| The kit's Legends come from ten named ones: Adam Smasher (Ender of Legends), Alt Cunningham (Soulkiller Architect), Dexter DeShawn (Off the Grid), Dum Dum, Goro Takemura (Vengeful Bodyguard), Muamar Reyes, Padre, Rogue Amendiares (Preem Solo), Royce, Wakako Okada | Pre-Release kit page; the card catalogue lists them as Pre-Release printings 001 to 010 |
| The promo is Gorilla Arms, and it may be played | Pre-Release kit page; the catalogue lists it as Pre-Release printing 011 of the set's Gorilla Arms, so it is the same game card |
| 6-Pack: 6 boosters. Chroming Up: 6, then 1 after each of rounds 1 and 2. Chooms sealed: 18 a team | Tournament rules D.2.2, D.2.3, D.2.4; [cyberpunktcg.com, side-event preview](https://cyberpunktcg.com/blog/side-event-preview) (2026-10-19), which also says that Chroming Up is three rounds, best of three |
| A booster has 12 cards: 7 Commons, 3 Uncommons, 2 Rare+ | [choom.gg, set breakdown](https://choom.gg/blog/welcome-to-night-city-set-breakdown) (2026-04-10), reporting the publisher's announcement. The official site has no slot table that we found |
| The set has 60 Commons, 32 Uncommons, 32 Rares, 12 Epic Rares, 4 Secret Rares, and 31 Iconic Rares (other art of its cards) | The same. `src/data/cards.json` has exactly 60 / 32 / 32 / 12 / 4, 140 cards |
| About one pack in 4 has an Epic Rare, one in 18 an Iconic Rare, one in 24 a Secret Rare | The same |
| Which 31 cards have an Iconic printing | The card catalogue `cards.json` is built from (saved 2026-10-19): the set's numbers 141 to 171. All 20 Legends, 8 Units, 2 Gear, 1 Program; by the cards' own rarity 18 Rare, 9 Epic, 4 Secret |
| No starter-deck card is in a booster | Boosters are of the Retail set; the ten starter-only cards are of the two starter sets in `cards.json` |

## Assumptions

Nobody has published these. Each is labelled `assumption: true` with its reason in the table, and
`npm run check:data` counts them.

| Assumption | Why | If it is wrong |
|---|---|---|
| The two Rare+ slots are drawn each on its own, with the same odds: Rare 81.68%, Epic 13.40%, Iconic 2.82%, Secret 2.11%. These give exactly the published rates (1 − (1 − p)² = 1/4, 1/18, 1/24) | The plainest reading | If a pack can hold only one card better than a Rare, the rates stay and 7% fewer Epics come (0.25 a pack, not 0.268) |
| Every card of a rarity is equally likely | No source says otherwise | Single cards more or less common |
| A pack never holds one ordinary card twice (an Iconic may come with its ordinary card) | Printed packs rarely do | Slightly more doubles in a pool |
| A Legend is an ordinary card of its rarity (15 Rare, 3 Epic, 2 Secret): no Legend slot | `cards.json`; and the rules provide for players with fewer than 3 Legends | **The one that matters most for play:** a Legend slot would give every 6-Pack player at least 6 Legend cards |
| An Iconic Rare is each of the 31 equally often | Only the rate for any Iconic is published; the four Secret ones may be rarer | Tiny: one Iconic in 18 packs |
| A kit's three Legends always differ, each of the ten equally likely | Not said; a kit with one twice could not field three by itself | Fewer Legends to choose from |
| Packs are independent (no box collation) | The order in a display of 24 is not published | Pools a little more alike than here |

Only `booster.repeats` is a switch. The others are the way `openBooster` and `openKit` draw; they are in the table so that
nobody takes them for facts, and a change there needs a change in the code.

## What this gives (measured)

1,000,000 packs, and 50,000 pools a format:

- At least one Epic Rare in 25.05% of packs, a Secret in 4.18%, an Iconic in 5.51% (published: 25%, 4.17%, 5.56%). Over
  16,000,000 packs: 25.006%, 4.170%, 5.568%.
- Legends in a pack: none 30.3%, one 50.5%, two 19.2%.
- 6-Pack: 4.7 different Legend names on average; fewer than three in 6.1% of pools (none in 0.1%). About 67 other cards, 38
  of them Units.
- Pre-Release: three or more names always, 6.9 on average.
- Chooms: 11 different Legend names on average for the three decks, 200 other cards.

## The deck builder

`src/lib/sealedBuild.ts` (MOD-5). Pure and deterministic, no game is played: 0.5 ms a pool, 17 ms to split a team's pool
(22 at most in 100). Look at one with `scripts/sealed-pool.ts … --build`.

- `buildPool(pool)` / `buildSealed(cards, format)`: the deck (30 cards, up to 3 Legends, the rest as the sideboard), its
  colors, `reasons` (scores, the four sets of three colors looked at, counts, Legends played and left out, a few plain
  sentences) and `problems` (what `validateDeck` says; empty unless the pool holds no legal deck).
- `buildChromingUp(opening)`: the deck before round 1 and the rebuilds after rounds 1 and 2, each built anew from everything
  opened so far, with the cards that went in and out.
- `splitTeam(cards)`: three decks out of one Chooms pool, every copy used once. Cards nobody plays are in no deck's
  sideboard; the team shares them.

### How it decides

A deck's score is in hundredths of log-odds of winning a game (10 is about 2.5 points of win chance between even decks):

| Part | Weight | Meaning |
|---|---|---|
| A value per card and Legend | 140 numbers of `src/content/sealed/buildWeights.ts` | how much a copy among 30 helped, around its group's average |
| Sellable cards | best 15.4 of 30, −0.86 × (distance)² | Gear and Programs; the official primer says 16 |
| Average cost | −17.2 × (average − 3.6)² | the rest of the curve is in the cards' own values |
| Legends | 0 / 1 / 2 Legends cost 36 / 16 / 7 against three average ones | the missing ones are blank Eddies |

It takes the best 30 cards of each set of three colors (every split between Units and sellable cards, then swaps while one
helps) and keeps the best set. Legends are the three best with different names, whatever their color. A card the weights do
not know counts as average, a Unit by its power for its cost. RAM is not looked at. A typical 6-Pack deck: 15 Units, 6 Gear,
8 or 9 Programs, average cost 3.4.

What was left out because it did not help: squares on the shares of Gear, Programs, cheap and dear Units, blockers, removal
and Quick cards, Gear against Units, doubles, Legends of the deck's colors. Together they improved the prediction of held-out
games from 0.64300 to 0.64281 log-loss; the parts above had improved it from 0.64583. Synergy packages were not tried for
the same reason.

### Where the weights come from

`npx tsx scripts/sealed-fit.ts --out FILE` (Medium, SIM_VERSION 13, 200,000 games, 10 minutes on 12 threads): a first round
of random decks from seeded 6-Pack pools, a second of decks near what the first says is best, then one ridge logistic
regression of who won. On one game in ten held out of a fit it is right 62.1% of the time (log-loss 0.648 against 0.693).
Going first is worth 43 (about 10 points).

They say how our bot did with a card, not what the card is worth in a strong player's hands: cards that are hard to use (Goro
Takemura: Vengeful Bodyguard, Judy Álvarez, Modded Kusanagi) come out low. The bots' own `cardValue` does badly in sealed:
the best 30 by it do worse than a random deck, because it picks dear cards.

They carry over to Hard: on 6,000 Hard games between near-best decks (252,000,000 and up, with nearly the same weights), the
results follow 0.88 ± 0.05 of what Medium's weights predict. Part by part: Units 0.82 ± 0.05, Gear and Programs 1.75 ± 0.26,
Legends 0.89 ± 0.12, missing Legends 1.35 ± 0.18 (± one standard error).

Colors (2026-12-01): 83% of 2,000 fresh 6-Pack pools are built Red/Green/Yellow, because Blue's Units rate lowest. Where
the builder left Blue out, its deck was played against the same opponents as the best deck with Blue of the same pool:
ahead by 4.2 ± 1.9 points with Medium (1,650 decks; the weights say 4.3) and by 1.8 ± 1.8 with Hard (2,378 decks, two
runs). So the lean is clear with Medium, and about half as large and at the edge of chance with Hard; it says nothing about
people.

### Choices measured on the development pools

| Question | Result (points of win rate, 95%) |
|---|---|
| 30 or more cards? | 30 is ahead of 32 by 0.7 [−1.0, 2.3] and of 35 by 3.7 [2.0, 5.4] (Medium, 1,500 pairs). 30 |
| Is a Legend worse than a blank Eddie? | The weights say so of a few. Leaving those out: −0.1 [−0.8, 0.7] with Medium (1,500 pairs), +0.7 [−1.1, 2.4] with Hard (400 pairs). No measurable difference, so three are always played |
| Fewer Legends? | The builder (which then left a few out) is ahead of at most two by 0.3 [−1.0, 1.7], of one by 4.6 [3.0, 6.1], of none by 12.9 [11.3, 14.5] (Medium, 1,500 pairs) |
| Chooms: the best total, or the best deck first (`in-turn`)? | The best total is ahead by 21.3 [19.1, 23.5] points of matches, 13.2 [12.0, 14.4] of games (Medium, 1,500 pairs). Best total |

### Held-out results

The rule, written before the run (in the header of `scripts/sealed-build-check.ts`): the builder is clearly stronger than a
random legal deck when, for 6-Pack on held-out pools, the 95% interval of the paired difference is wholly at +10 points or
more, with Medium and with Hard. The builder and the weights were frozen first. **Met with both.**

Design: pair k opens two pools, P and Q. Every deck under test built from P plays the builder's deck of Q, going first and
second, on the same seeds; then with P and Q swapped. Intervals are over the pairs. The random legal deck: three of the four
colors, 30 of their cards and up to three Legends, all uniform (`scripts/sealed-baselines.ts`).

| Format, bot | Pairs, games | Against | Its win rate | The builder's lead |
|---|---|---|---|---|
| 6-Pack, Medium | 2,000, 48,000 | random | 20.6% | **+29.3 [28.0, 30.6]** |
| | | the first 30 opened | 21.2% | +28.7 [27.4, 30.0] |
| | | best 30 by `cardValue` | 13.5% | +36.4 [35.1, 37.6] |
| | | the primer's 14 Units and 16 to sell, by `cardValue` | 29.0% | +20.9 [19.6, 22.2] |
| | | the builder without the measured card values | 35.6% | +14.3 [13.0, 15.6] |
| 6-Pack, Hard | 500, 6,000 | random | 22.7% | **+25.2 [22.5, 27.9]** |
| | | primer | 36.4% | +11.6 [8.7, 14.4] |
| 6-Pack, Easy | 200, 1,600 | random | 31.3% | +18.3 [14.0, 22.5] |
| Pre-Release, Medium | 1,000, 12,000 | random | 20.6% | +29.7 [27.9, 31.4] |
| | | primer | 29.3% | +20.9 [19.1, 22.7] |
| Pre-Release, Hard | 150, 1,200 | random | 19.8% | +31.0 [25.8, 36.2] |
| Chroming Up (8 packs), Medium | 1,000, 12,000 | random | 17.6% | +31.9 [30.1, 33.6] |
| | | primer | 26.3% | +23.2 [21.3, 25.0] |
| Chooms teams, Medium | 1,000, 12,000 | in turn | 28.8% of matches | +21.3 [18.6, 24.0] matches, +13.7 [12.3, 15.1] games |
| Chooms teams, Hard | 120, 1,440 | in turn | 31.3% of matches | +13.8 [6.2, 21.3] matches, +8.5 [4.2, 12.8] games |
| Chooms teams, Easy | 50, 600 | in turn | 46.0% of matches | +9.0 [−1.7, 19.7] matches |

Every one of these games finished, nearly all by Gigs and about one in 10,000 by an empty deck.

```
npx tsx scripts/sealed-build-check.ts --bot medium --pairs 2000 --versus random,first,value,primer,formula
npx tsx scripts/sealed-build-check.ts --bot hard --pairs 500 --versus random,primer
npx tsx scripts/sealed-build-check.ts --bot easy --pairs 200
npx tsx scripts/sealed-build-check.ts --format prerelease --bot medium --pairs 1000 --seed 271000000 --versus random,primer
npx tsx scripts/sealed-build-check.ts --format prerelease --bot hard --pairs 150 --seed 271000000
npx tsx scripts/sealed-build-check.ts --format chroming-up --pairs 1000 --seed 272000000 --versus random,primer
npx tsx scripts/sealed-build-check.ts --teams --bot medium --pairs 1000 --seed 273000000   (hard: 120; easy: 50)
```

Pool and game seeds: the fit 250,000,000 and 251,000,000 and up (Hard's check 252,000,000), development 259,000,000 to
262,999,999, held out 270,000,000 and up. **Never tune on 270,000,000 and up;** the next version needs a new held-out block.

Limits: the opponents are the builder's own decks, so the leads are against strong sealed decks of one style; bots only; the
weights are of 6-Pack games of the Retail set and of the assumed pack contents. A whole pool of one color can make a deck of
doubles that the weights, fitted to ordinary pools, know little about.

## Events

Pre-Release, 6-Pack and Chroming Up events (MOD-6): `src/lib/sealedEvent.ts` (pure: open, build, run, check) and
`src/lib/sealedRecord.ts` (light: the options, what is stored, and which list was played when). They run through
`runTournament`, as a plain Swiss event with an optional top cut; there is no second tournament engine.

- **Where.** `npm run tournament -- --sealed six-pack [--players 8] [--rounds 3] [--bo 3] [--top 0] [--bot hard] [--events 1]`,
  and the runner (`#/run`, "What is played"; feature `sealedEvents`). 2 to 64 players, 1 to 12 rounds, best of 1 or 3 (best of
  5 is not a plain event, so it is not offered). Defaults: 8 players, 3 rounds, best of 3, no top cut.
- **Players** are Player 1 to Player N. The name is the key of the player's pool, so a pool depends on the event's seed, the
  format and the name alone. They are players, not decks: no page looks their names up among the library or saved decks
  (`hasPlayers`).
- **Decks** are known before round 1: they depend on the pools alone. Chroming Up's player plays the deck of the packs opened
  so far (`RunOptions.deckFor`); a later pack is opened only when another Swiss round follows, and the top cut plays the last
  deck. With fewer than three rounds some packs are never opened, and the form says so.
- **Blank Eddies.** 6-Pack and Chroming Up games carry `GameOptions.blankEddies: 'firstTurn'` on every job and every replay
  (Watch, Replay, Review, both workers, the game cache's key). With three Legends on both sides it changes nothing.
- **Counts for nothing constructed** (`isConstructedEvent`): no rating, head-to-head, title, deck record, "Your tournaments".

What the event stores: `decks` (the last deck; the rest of the pool is its sideboard; main lists in the order built, because
the order changes the deal), `playFormat` on the event and in its manifest, and `sealed` (`SealedBlock`):

| Field | What |
|---|---|
| `contents` | the version of the pack contents |
| `builder` | `buildVersion()`: `BUILD_RULES` and a hash of the weights. Raise `BUILD_RULES` when a change of the builder's code can give a pool another deck |
| `blankEddies` | the rule of the format (absent for Pre-Release) |
| `players[name].pool` | fingerprint of everything opened |
| `players[name].legends` | Legends opened and not in the last deck: with the deck and the sideboard, every card opened |
| `players[name].earlier` | Chroming Up: the decks before the last one, each with the last round it was played in (`until`) |

An event of 8 players is 21 to 38 kB, one of 64 players (6 rounds, top 8) 198 to 331 kB (Chroming Up the largest).

**Replays.** Same options, same code: the same event. `matchPlay(event, match)` is the one answer to which lists and which
blank-Eddie rule a match was played with; Watch, Replay, Review, the decklists and Resume use it. A record that cannot be read
(`readSealed`, strict, never throws) is shown without them, with one sentence. A stopped run is carried on with the decks it
stored, whatever the builder is now. Packs are shown by opening them again, only while the contents version is the stored one
and the fingerprint agrees; otherwise the stored cards are shown without the packs. "Run this event again" is the same event
only with the same simulator version, contents and builder, and says what differs.

`npm run check:data` (`sealedEventProblems`): the block and the key agree, players, config and manifest are right, every pool
opens to its fingerprint and is exactly the stored cards (while the contents version is the current one), the deck of every
stage is legal with the cards opened by then, and it is the builder's own (while the builder is the current one).

Assumed or left out: no sideboarding between games (the owner's decision), no draws, no round clock, no drops, no choice by
the higher seed, and the deck builder decides alone, whatever happens in the rounds.

## Seeds

`packSeed(format, seed, entrant, pack)`: a hash of the event's seed, the format, the entrant's own key (its name in the
event, or the team's) and the pack's key (`booster:1`, `kit-legends`). Every pack has its own stream of the project's
generator (`src/engine/rng.ts`).

- Same seed, format and entrant: the same cards, in every pack, in Node and in the browser.
- A pack depends on nothing else. More entrants, another order, or a later pack change no pool. Chroming Up's packs 7 and 8
  are fixed from the start, whatever happens in the rounds.
- Two entrants with one key in one event would open the same cards: keys must differ ("X", "X #2").
- Pack seeds are 2³¹ or more. Every fixed block of game seeds (docs/RANDOMNESS.md section 3) is below that, so no such game
  starts from a pack's seed. Runner events with a seed over 2,147 wrap around all 32 bits and can meet one by chance; the
  stream then shuffles a deck instead of drawing a pack, so it does not matter.
- A chance collision of two packs: one in 2³¹ a pair (an event of 128 players and 8 packs: 0.02% for any pair).

## Changing the contents

1. Edit `src/content/sealed/packContents.ts`. Replace an assumption by `source: …` when one is found (add it to `SOURCES`
   with its link and days).
2. Raise `version`. A pool carries the version it was opened by; a recorded event's pools must be stored or re-opened with
   that version.
3. Run `npm run check:data` (`contentsProblems`: sources, card ids, counts by rarity against `cards.json`, slots, chances).
4. Take the pinned pools in `tests/sealed-pools.test.ts` again, and update this page.

A change in `cards.json` that adds a set moves nothing. One that changes the rarity of a card of this set moves pools, and
the check fails until the counts agree.
