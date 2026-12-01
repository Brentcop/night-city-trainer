# Sealed play: packs and pools

What a sealed player opens, where each fact comes from, what is assumed, and how pools are seeded (ROADMAP3 MOD-4,
2026-12-01). Bots only; the deck builder and the events come with MOD-5 to MOD-7.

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
| 6-Pack: 6 boosters. Chroming Up: 6, then 1 after each of rounds 1 and 2. Chooms sealed: 18 a team | Tournament rules D.2.2, D.2.3, D.2.4; the official side-event page for the 18 |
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
