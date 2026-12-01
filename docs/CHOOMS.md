# Chooms: team events

Teams of three, constructed or sealed, played by bots (ROADMAP3 MOD-7, 2026-12-01; tournament rules D.2.4). Packs, pools and the
deck builder are in [SEALED.md](SEALED.md).

- **Where.** `npm run tournament -- --chooms constructed|sealed [--teams 8] [--rounds 3] [--top 0] [--bot hard] [--events 1]`, and
  the runner (`#/run`, "What is played"; feature `teamEvents`). 2 to 32 teams, 1 to 12 rounds. Constructed needs three decks a team
  with different lists, so the library of 71 allows 23 teams.
- **Code.** `src/lib/teamRecord.ts` (light: options, the captains' picks, what is stored, who met whom), `src/lib/teamEvent.ts`
  (constructed: decks, teams, estimates), `src/lib/teamSealed.ts` (packs, splits), `src/lib/teamCheck.ts` (`check:data`). They run
  through `runTournament` with `RunOptions.teams`: plain Swiss between the teams, with an optional top cut.

## Teams

Teams are Team 1 to Team N; the first player of a team is its captain. Standings, pairings, byes, tiebreakers and the bracket are
the ordinary Swiss code's, on teams. No page looks a team's name up among the decks.

- **Constructed.** A player is a deck. Each list plays once in the whole event (the owner's rule); teammates may share cards, since
  the rules name no limit. The decks are the best rated of a field, an ordered list, or (in the runner) set seat by seat; teams are
  made by a snake draft by power rating (`even`), drawn from the event's seed (`random`), or three in a row (`order`). A deck must
  be legal without its sideboard, which plays no part.
- **Sealed.** A team opens 18 packs (`openTeamPool`, by the event's seed and the team's name alone), and the deck builder splits
  them (`splitTeam`). Players are "Team 2 · A", B and C. The cards nobody plays belong to the team. A Legend short of three is a
  blank Eddie before the opening hands (`blankEddies: 'beforeHands'` on every job and every replay).

## A match

1. A coin flip says which captain picks first.
2. That captain picks one pairing of the nine, the other captain one of the four left, and the last pairing follows. **Assumption:**
   the rules only say that the teams take turns picking.
3. All three games are played, at the same time, each with its own choice of who goes first. The team that wins more of them wins the
   match; a level match (draws) is decided by the event's usual hash. Standings count every game.

The coin flip and the three first players are four bits of one well-mixed hash of the match's seed (`teamCoins`). The game-1 coin of a
best of three (`hashBit`) is not used: on three seeds in a row it never falls the same way three times. Game k's seed is the match's
seed + k.

## How the captains pick

`pickPairs`: the captain who picks first takes the pairing that leaves the best chance of winning the match (two of three games, taken
as independent; draws ignored) if the other side then completes it as badly as it can, by the first captain's own table. The second
captain takes the better completion by its own table. Of equal choices the first one, in the order of side A's and side B's players.

| | What a captain knows | Chance of a game |
|---|---|---|
| Constructed | both decks (**assumption:** a captain knows a rival's deck by its Legends) | the head-to-head file's estimate: the pairing's record shrunk toward the power ratings, or the ratings' prediction; a deck without a rating counts as average, and the page names it |
| Sealed | its own decks whole; of a rival the Legends, and how many are missing | the deck builder's scores: own deck against the rival's Legends on an average main deck (`AVERAGE_TEAM_MAIN`, 130, the mean over 400 pools), in hundredths of log-odds |

So the two sealed captains judge by different tables, and no rival's main deck moves a captain's pick. The split gives a team's
strongest main deck its weakest Legends, so strong Legends go with a slightly weaker main deck (correlation −0.22 over 400 pools); the
captains do not use that.

By the head-to-head tables alone (3,000 random pairs of teams, no games played), picking first rather than second is worth 1.5
points of match chance; either is within 0.8 of a random pairing. How much the picks move real results was not measured.

The estimates are **stored in the event**, and every pick is made from them. Resume and replays never depend on later ratings.

## What is stored

`decks` (one list a player, with its `file` when constructed), `playFormat`, and:

| Field | What |
|---|---|
| `teams.teams` | each team's players, the captain first |
| `teams.estimates` | constructed: the chances of every pair of players, per mille, the decks without a rating, and what they came from; sealed: the average main deck's score and two numbers a player (whole deck, Legends) |
| `teams.sealed` | sealed only: pack-contents version, builder version, blank-Eddie rule, and for each team its pool's fingerprint and the cards nobody plays |
| a match's `pick` | which side picked first, and the pairs in the order picked; game k is the k-th pair |

`config.bestOf` is 1. An event of 8 teams is 42 to 50 kB; 32 sealed teams (6 rounds, top 8) 220 kB, 23 constructed teams 137 kB.

**Replays.** Same options, same code and same estimates: the same event. `matchPlay(event, match)` (`src/lib/sealedRecord.ts`) gives the
six lists, who played each game and the blank-Eddie rule; Watch (three games, no early end), Replay, Review, the decklists and Resume
use it. A record that cannot be read (`readTeams`, strict, never throws) is not replayed, with one sentence. "Run this event again"
is the same event only with the same simulator version and, constructed, the same decks and the same estimates now; sealed, the
same pack contents, builder and average.

`npm run check:data` (`teamEventProblems`): the block and the key agree, teams of three different players, decks legal (sealed: from the
team's own pool, opened again, and the builder's own while it is the current one), three games a match with the right seeds and
first players, and the picks the captains make from the stored estimates.

Counts for nothing constructed (`isConstructedEvent`), in both kinds.

Left out: pre-sideboarding, draws by agreement, a round clock, drops, the higher seed's choice.
