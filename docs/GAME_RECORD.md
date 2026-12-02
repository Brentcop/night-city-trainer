# Game records

A plain-text record of one game, line by line, that a person can type while watching a video of two people playing and
that the engine can replay, stopping at each decision to compare it with what the coach and the bots would do. This is
ROADMAP2 §2 item 1, "Replay-and-compare first": the notation, export from any game the engine plays, an exact replay,
and the comparison. Since 2026-12-01 also records where the camera did not see hands and draws (sampled, see Hidden
cards), records as people type them (see there), and sealed games.

Code: `src/lib/gameRecord/` (pure: no Node APIs, so a page can load it): `notation.ts` (model, parser, writer),
`describe.ts` (what each option of an engine decision is, in record terms), `instrument.ts` (hooks on a running game,
from outside the engine), `exporter.ts`, `replay.ts`, `compare.ts` (the round-trip check), `sample.ts` (hidden cards),
`loose.ts` (records as people type them), `hide.ts` (a record with what a camera does not see hidden, for measuring),
`coachCompare.ts` (the comparison with the coach and the bots), `show.ts` (the table before a line), `simFile.ts`,
`simImport.ts` and `simImportGame.ts` (a game from cyberpunk-tcg-sim.online), `recordReview.ts` and `recordFrames.ts`
(the Game review of a record). Command line: `scripts/record.ts` (`npm run record`). Tests: `tests/game-record.test.ts`,
`tests/game-record-compare.test.ts`, `tests/game-record-sample.test.ts`, `tests/sim-import.test.ts`,
`tests/sim-import-ui.test.tsx`. Videos to type from: [VIDEO.md](VIDEO.md).

## A first look

The setup and first two turns of the worked example at the end of this file (Medium bots, GRY Trauma Team against BBG
Cunningham Econ):

```
nct-record 1
p1: medium bot
p2: medium bot
p1 deck: file meta-gry-trauma-team.txt
p2 deck: file meta-bbg-cunningham-econ.txt
first: p2

p1 legends: V: Streetkid, Padre: Man of the Cross, Muamar Reyes: El Capitán
p2 legends: Hanako Arasaka: Daughter of the Emperor, Alt Cunningham: Soulkiller Architect, Jackie Welles: Pour One Out For Me
p1 hand: Zetatech Faceplate, Detonate, All is Lost, The Heist, Shattered Memories, Meredith Stout: Stone Cold Corpo
p2 hand: Nocturne OP55 N1, Pyramid Song, Les Élémens, Peace Offering, Trust No One, Maman Brigitte: Spirit of Death
p2 mulligans
p2 hand: Peace Offering, Placide: Voodoo Sentinel, Trust No One, Chrome Reverie, Trust No One, Towerfall
p1 keeps

turn 1 p2
p2 draws Pepe Najarro: Working Doubles
p2 rolls in d4: 1
p2 sells Chrome Reverie
p2 calls Hanako Arasaka: Daughter of the Emperor
p2 plays Trust No One
p2 draws Jacked-In Voodoo Boy
p2 ends turn

turn 2 p1
p1 draws Peace Offering
p1 rolls in d12: 6
p1 sells Detonate
p1 plays Meredith Stout: Stone Cold Corpo
p1 ends turn
```

A person typing along with a video may write it looser: `[12:34] p2 plays trust no one  # top-decked it`,
`p1 attacks Meredith > gigs`, `p2 hand: ?, ?, ?, ?, ?, ?`.

## The format

### Lines

A record is text, one statement per line; blank lines are ignored. Every line may start with a video timestamp,
`[12:34]` or `[1:02:03]` (the brackets may be left out), and may end with a comment after `#`; a line may also be a
comment alone. Keywords, `p1` / `p2` and card names are read without regard to case, and runs of spaces don't matter.
No card name contains `#`, so a `#` always starts a comment; only on a header's deck line, where a deck's name may hold
one ("Ladder S1 #8"), must a space follow it.

### Header

The first line is the format line, `nct-record 1`. Then, one per line, until the first line of the game:

| Line | Meaning |
|---|---|
| `p1: <name>`, `p2: <name>` | who sat where (optional, free text) |
| `p1 deck: file <file>.txt` | a deck of the library (`data/decks/`, as `npm run sim -- catalog` lists them) |
| `p1 deck: name <deck name>` | a library deck by its name |
| `p1 deck: list <deck name>` | the list itself, on the indented lines below it: `  3 Corpo Security`; `  12 ?` for main-deck cards not known |
| `p1 deck: ?` | not known |
| `first: p1` / `first: p2` / `first: ?` | who took the first turn |
| `max turns: N` | the turn limit, when it is not the engine's 60 |
| `format: prerelease` | the sealed or team format, when it is not constructed (`prerelease`, `six-pack`, `chroming-up`, `chooms`, `chooms-sealed`) |
| `blank Eddies: first turn` / `before hands` | when a missing Legend becomes a blank Eddie (see Sealed games); left out, the format says it |
| `date: ...`, `source: ...` | free text: when it was played, where it was seen (a video link, an event) |

Both decks and `first` are required (`?` is allowed). A seat is `p1` or `p2` throughout: `p1` is the engine's player 0,
who is not necessarily the player who goes first.

### Cards

A card is written by its full name (`Jackie Welles: Pour One Out For Me`), by the part before the colon when exactly one
card has it and it is at least four letters long (`Satori` for Satori: Sword of Saburo; never `Jackie Welles`, which
three cards share, or `V`), or by its id (`satori_sword_of_saburo`). These are the rules of the card mentions on the site
(`src/lib/cardMentions.ts`); a record also forgives case, spaces and apostrophes. In a list (`p1 hand: A, B, C`) the two
names with a comma in them ("Three Mouths, One Desire", "Kerry Eurodyne: Axe, Attitude, Audience") are read whole.

Where a line could mean more than one card, it says which, with as much as is needed and no more:

- whose it is: `p2's Corpo Security` (the controller of a card in play or in the Legends area, the owner of any other);
- where it is: `Corpo Security from trash` (hand, deck, trash, field, legends, eddies, removed);
- which copy: `Corpo Security[2]`, counted from 1 in the order of that zone (a hand in the order its cards arrived, the
  field in the order its Units entered, the trash from the bottom).

The exporter adds these only when without them the replay would take another card: a copy that is not the same (it has
Gear, is spent, is the rival's) or the same card in an earlier place of its zone, which would change that zone's order.
A person usually leaves them out; the replay stops with a plain sentence when a line fits two cards that differ.

A Gig is written by its die and value, `d8=5`, and with its owner when two dice of that size could be meant,
`p1's d8=5`. A choice that changes a Gig's value adds the new value: `d8=5 to 7`.

### Hidden information

Anything the writer could not see is `?`: a card in a hand or a draw (`p2 draws ?`), a Legend (`p1 legends: ?, ?, ?`,
`p2 calls ?`), a die (`p1 rolls in d8: ?`), a deck (`p1 deck: ?`), who went first. The parser accepts every one and
lists the lines that hold one (`unknownLines`). The strict replay needs a full-information record and refuses one with
any `?`, naming the first such line; `check`, `compare` and `show` sample it instead (see Hidden cards).

### The game

Before the first turn: both players' Legends, left to right (`p1 legends: A, B, C`; the first player's two left-most
start spent), both opening hands (`p1 hand: ...`), then each mulligan answer in the order asked (the first player first)
and, after a mulligan, the new hand. Then the turns, each starting with `turn N p1` (the turn number counts both
players' turns, as the engine does).

| Line | What it records |
|---|---|
| `p1 legends: A, B, C` | chance: the Legend layout |
| `p1 legends: none` | a sealed deck with no Legend |
| `p1 blank Eddies: ?, ?` | chance: the cards laid face down for missing Legends (sealed): before the opening hands, or at the start of that player's first turn |
| `p1 hand: A, B, C, D, E, F` | chance: an opening hand, or the hand drawn after a mulligan |
| `p1 keeps` / `p1 mulligans` | decision: the mulligan |
| `turn 5 p1` | the start of a turn (checked: the turn number, and whose turn it is) |
| `p1 draws A, B` | chance: cards drawn, in order |
| `p1 rolls in d8: 5` | decision and chance: the die rolled in from the fixer area (when there is a choice) and its result |
| `p1 rerolls d8: 3` | chance: a die rolled again where it is (Kerry Eurodyne: Axe, Attitude, Audience) |
| `p1 mills A, B` | chance: top cards of the deck put in the trash |
| `p1 reveals A` | chance: the top card of the deck, read by an effect (shown, or taken to where the effect sends it) |
| `p1 looks at A, B, C` | chance: the top cards of the deck looked at together (searches) |
| `p1 sells X` | main phase: sell a card for an Eddie |
| `p1 plays X` | main phase or reaction: play a card from hand (a Quick Program as a reaction); for a face-up Legend, the ordinary Legend play (paying its cost, without Go Solo) |
| `p1 calls X` | main phase or reaction: Call the face-down Legend X (`p1 calls ?` when it wasn't seen) |
| `p1 goes solo X` | main phase: Go Solo with the Legend X |
| `p1 uses X [@ H] [ability K]` | main phase or reaction: an activated ability of X (of Gear X on H), the K-th when X has several |
| `p1 attacks X > gigs` | main phase: X attacks the rival's Gig area |
| `p1 attacks X > Y` | main phase: X attacks the Unit Y |
| `p1 ends turn` | main phase: pass (also written when the turn ended because nothing else could be done) |
| `p2 no reaction` | reaction window: no (more) reactions |
| `p2 blocks Y` | reaction window: Y blocks |
| `p1 chooses ...` | a choice inside an effect: `yes`, `no`, `none`, a card (a target; a card from hand, deck or trash), `mode 2` (counted from 1), a Gig (`d8=5`), a Gig's new value (`d8=5 to 7`), `number N`, `option N` |
| `p1 discards X`, `p1 steals d8=5` | the same, for a discard and for the Gig an attack or an effect steals |
| `p1 pays Eddie` / `p1 pays X` | optional: which source pays one €$ (an Eddie, or the Legend X) |
| `p1 resolves X` / `p1 resolves effect 2` | optional: which of the player's own pending effects resolves next |
| `p1 concedes`, `p1 runs out of time`, `game abandoned` | the game ended off the board |
| `result: p1 wins (7 gigs)` / `result: draw (turn limit)` | the result (optional; checked when present). Reasons: `7 gigs`, `overtime`, `deck out`, `turn limit`, `concession`, `time`, `abandoned` |

**Optional lines.** Payment sources and effect order are left out when they were the automatic ones (Eddies first,
then Legends in the engine's fixed order; a player's own effects first in, first out). A record either has them for a
player throughout (a `pays` line for every payment that player was asked to choose) or not at all; the replay asks a
player about payments only when the record has such lines for them, and answers the automatic pick where a line is
missing. A choice with a single option may be left out. `ends turn` may be left out where the engine ended the turn by
itself.

### Canonical form

`writeRecord` writes the canonical form: the format line, the header in the order above, a blank line, the game, with a
blank line before each turn and before the result, full card names, `p1's`, single spaces, and two spaces before a
comment. Parsing a canonical record and writing it again gives the same text (checked on every exported game); parsing a
loosely typed record and writing it gives its canonical form.

### Errors

The parser reads every line and reports each problem with its line number and what it expected, for example
`line 6: expected a card name (its full name, the part before the colon when only one card has it, or its id), found
"Jacky Wellz"; did you mean "Jackie Welles: Mama's Favorite" or ...?` and `line 7: a Gig is a d4, d6, d8, d10, d12 or
d20, found d7`.

## Export

`exportGame` plays a game with the given agents and writes its full-information record: both Legend layouts and opening
hands, every choice, every card drawn, milled, revealed or looked at, and every die. Nothing in the engine changed for
it: the game runs under hooks (`instrument.ts`) that only watch, and each agent's answer is written as the line that
names it (`describe.ts`). A watched game plays exactly like an unwatched one (same log, result and random-number state;
tested).

- Draws, mills, reveals and looks: every way the engine reads the top of a deck goes through the deck array (`shift()`
  for a draw, `slice(0, n)` to look at n cards, `[0]` for the top card), so each deck array is wrapped in a Proxy that
  sees those reads. A card read that is in the trash at the next event was milled; otherwise it was revealed.
- Dice: `rng` on the state and `value` on each Gig become accessor properties; a Gig value written straight after a
  random number is a die roll (the engine rolls dice only when rolling a Gig in and when rerolling one).
- Ends of turn come from the engine's trace (`GameOptions.trace`), turn starts from the state.
- While an agent decides, and while the engine copies the state (`Game.clone`, `Game.probeCopy`), every hook is taken
  off again, so bots, effect probes and anything else that copies the state see plain data.

## Replay

`replayRecord(record, { seed, resolveDeck })` creates a game from any seed and makes every chance outcome and every
decision the record's:

- Legend layouts and opening hands are set in the state right after `Game.create`, before the game starts (the first
  player's two left-most Legends spent). Who goes first and the turn limit are passed to `Game.create`.
- Draws, mills, reveals, looks: just before the engine reads the top of a deck, the recorded cards are put there (a copy
  from further down the deck changes places with what was on top). The order of the rest of the deck is never seen and
  never matters, since every card that is read is placed before it is read.
- Dice: while the next line is a roll, each random number is drawn from a state picked by walking the generator's own
  sequence until the die shows the recorded result (a few steps). Random numbers drawn for a shuffle meanwhile are drawn
  the same way; it doesn't matter, because every read is placed.
- Decisions: the line is matched to the option it names (`describe.ts`) and that option is the answer.

It is strict. Where the record can't be followed it stops and says in one sentence which line, what it says and what the
engine offers there, for example `Line 20 says “p1 sells Detonate”, but that is not one of the options here (turn 1, p1
to choose a main-phase action): ends turn, sells Bonnie and Clyde, sells Synapse Burnout, ...`. It stops at a move that
is not legal, a die where none is rolled or that isn't an option, a card the deck does not hold (`... but p1's deck holds
no X there (p1's deck list has none).`), a record that ends while the game goes on or goes on after the game ended,
another result, a line that fits two cards that differ, and any `?`. It never guesses and never skips a line: the only
answers it gives by itself are the ones the engine would decide by rule anyway (see Optional lines). At each decision it
calls `onDecision` with the game, the decision and the line, with the hooks off (the comparison below asks the coach
there); and, for each line, `beforeLine` when the engine first reaches the point where that line happens (`show`).

## Command line

```
npm run record -- export --decks <deck a>,<deck b> --seed N [--bot easy] [--first p1|p2] [--max-turns N] [--format F] [--blank-eddies first-turn|before-hands] [--out FILE] [--force]
npm run record -- export --event N (--match "<deck a> vs <deck b>" [--game G] | --index K) [--out FILE] [--force]
npm run record -- export --replay <practice replay .json> [--id ID] [--out FILE] [--force]
npm run record -- check <record file> [--seed N] [--loose] [--samples N] [--pool ...]
npm run record -- read <typed file> [--seed N] [--pool ...] [--out FILE] [--force]
npm run record -- draft <video id> --at mm:ss [--to mm:ss] [--format F] [--out FILE] [--force]
npm run record -- roundtrip [--games N] [--bot easy] [--seed N]
npm run record -- compare <record file> [--seat p1|p2|both] [--bots medium,hard|none] [--seeds N | --samples N] [--seed N] [--bot-seed N] [--loose] [--pool ...] [--json] [--out FILE] [--force]
npm run record -- show <record file> --line N [--seed N] [--loose] [--pool ...]
npm run record -- import-sim <replay .json> [--pool library|set|<deck>] [--out FILE] [--force]
```

`export` prints the record (nothing is written without `--out`, and an existing file is replaced only with `--force`).
A deck is named by its library file when a library file holds the same list under the same name; otherwise the list is
written into the header. An event game is checked against the event's recorded result, and a practice replay against its
recorded answers and length (the Game review's checks). `check` parses a record, replays it from `--seed` (default 1) and
says that it replays to the end, with the result, or where it stops and why (exit 1). `roundtrip` plays games of the
library decks and measures the round trip (below); it writes nothing. `compare` and `show` are described below. A record
with hidden cards is sampled: `check` deals 3 samples and says whether they replay and what was assumed, `compare` 5 (the
report says which decisions were made with a hand partly dealt), `show` draws one. `--pool` names what a deck written `?`
may hold: `library` (every library list, the default), `set` (the booster set, commoner cards likelier; the default when
the header gives a sealed format) or a deck, per seat with `p1=`. Since 2026-12-01 `library` is the library lists whose
Legends include every Legend the record shows for that seat (pooled; `legendPool` in `simImport.ts`), else every library
list; the assumptions say which. `import-sim` is described under "A game from cyberpunk-tcg-sim.online". `read` and `--loose` read a record as people type it.
`draft` prints an empty record with a timestamp per still frame of a video ([VIDEO.md](VIDEO.md)).
`--help`; exit 2 on a bad command line.

## Compare

`compare` replays a full-information record and, at every decision of the seats asked for (`--seat`, default both),
asks the coach and the bots what they would do, beside what the record's player did (`coachCompare.ts`):

- **The coach, exactly as the Play page asks it**: a snapshot of the position (`coachRequest`), advice for it
  (`adviseRequest`, the worker's call), the move made graded against it (`gradeMove`), and a move the coach did not value
  scored in the worlds of its advice (`scoreMoveRequest`) and graded again. Decisions the coach does not advise on
  (`coachWorthAsking`: a decision with one option, a payment, an effect order) are skipped and counted, and so is a
  position the coach declines (effects still pending; the board shows no advice there either). Words and caps come from
  `src/lib/coachWords.ts` (rating names, nothing above 3 Gigs, "End turn" / "No reaction"); agreeing with a choice the
  coach makes by rule (a target, a mode, a Gig, the mulligan, the die to roll in) is "not measured". The package notes in
  the coach's reasons read `public/data/lift.json` as the Play page does.
- **The bots** (`--bots`, any of easy, medium, hard, or none; default medium,hard): each made with `makeBot` new for each
  decision, seeded from `--bot-seed` (default 1) and the decision's place in the game, deciding on its own copy of the
  position, so the replay is never disturbed. A bot in a real game carries a little from one decision to the next (its
  random stream, the matchup read and Gig plan of its first decision, a planned Gig swap); a bot made new each time does
  not, so its pick is what that bot would choose from this position alone.
- **Several replay seeds** (`--seeds N`, 1 to 9, default 5; the seeds are `--seed`, `--seed` + 1, …, with `--seed`
  default 1, so by default 1, 2, 3, 4, 5). Every seed replays the same game, but the seed sets the game's random state
  and the order of the unseen cards in each deck that the replay starts from, and the coach's re-deals start from those:
  it judges each move from 6 play-outs, so its pick and grade carry noise, and a different seed draws it differently.
  On the worked example a single run listed 6 to 9 Mistakes and Blunders depending only on the seed, so one run cannot
  be read as a list of mistakes. The record is therefore compared under each seed (`compareSeeds`) and the runs lined up
  decision by decision (`aggregateSeeds`, pure). Medium's and Hard's picks depend on the seed too (they re-deal the same
  way); Easy's do not. `--seeds 1` is one plain run, exactly the single-seed report.
- **The report**: one line per compared decision: the record's line and timestamp, the turn, the seat, the kind of
  decision, the move made, the coach's pick and grade, and each bot's pick ("same" when it is the move made). Under
  several seeds a grade reads as how often it came up ("Best in 5 of 5", "Best in 3 of 5, Mistake in 2"), with the
  median gap when any seed called it a Slip or worse, and a pick likewise when it changes. Then a summary: the decisions
  compared and skipped and why; the scorecard per seat as the Play page counts it (`coachSummary`: since 2026-11-25 the
  confirmed costly moves, then the share of the decisions that mattered (No clear difference left out) that were Best
  or a Close call, and its letter; each grade is the Play page's, a Slip or worse confirmed on 16 fresh worlds, through
  `gradeFully`) and agreement of the record's moves with the coach and each bot
  (and of each bot with the coach), each as the range over the seeds; then the costly moves in two lists, each with its
  line number and timestamp, largest median gap first: **settled**, a Mistake or worse under at least four fifths of the
  seeds rounded up (`settledCount`: 4 of 5, 3 of 3), and **sometimes a Mistake, not settled** (at least one seed, fewer
  than that), marked as uncertain; and how many other moves were a Slip under some seed. With one seed the costly list
  is the coach's Mistakes and Blunders, then its Slips. `--json` gives the same as data (with several seeds: each
  decision over the seeds, the settled and sometimes lists by decision number, and each seed's report). Timing goes to
  stderr.
- **What the figures are**: the coach's estimate from play-outs about a turn ahead, from what the deciding player could
  see; not the truth about the game. Every play-out re-deals what that player can't see (`hideInfo`: both decks
  shuffled, the rival's hand re-dealt from the rival's unseen cards, unknown face-down Legends permuted), so the replay
  holding the true rival hand does not leak into the advice (checked below). The report's closing note says this, why
  grades spread over seeds, and what the report depends on.
- **Repeatable**: the same record gives the same report, byte for byte (tested). It depends on the record, the replay
  seeds, the build (the coach and bots of the `SIM_VERSION` it prints; the coach's own fixed seed), the bot seed
  (`--bot-seed`, default 1), and, for the wording of package notes only, `public/data/lift.json`.
- **How much one run overstates** (2026-11-14, `--seeds 5`, both seats, four Medium-bot games):

  | Game | Compared | Mistake or worse under all 5 seeds | Settled (4 of 5) | Under at least one seed | One run's list, seeds 1–5 |
  |---|---|---|---|---|---|
  | worked example (seed 162) | 69 | 6 | 6 | 9 | 7, 9, 8, 6, 8 |
  | RRG vs YYB (seed 201) | 99 | 4 | 6 | 11 | 7, 6, 9, 8, 7 |
  | YYB vs GRY (seed 305) | 101 | 15 | 16 | 19 | 16, 17, 17, 16, 18 |
  | BBG vs RRG (seed 412) | 74 | 0 | 0 | 4 | 1, 0, 2, 2, 4 |

  Over the four games 25 moves were a Mistake or worse under every seed and 43 under at least one; a single run's list
  falls between those. On BBG vs RRG one run (seed 5) listed 4 Mistakes where none is settled.

A record with hidden cards is compared over samples instead of seeds (see Hidden cards); `first: ?` is refused with one
sentence (exit 1). `compareRecord` itself, and so a sample, is always a full-information record.

**Time** (one thread, 2026-11-14): the coach takes 45 to 90 ms a decision (about 5 to 9 s for a game of 70 to 100
decisions, both seats); Easy and Medium about 1 ms a decision, Hard about 10 ms. A comparison with the default bots
takes 4 to 10 s a game per replay seed, of which the bots under 1.5 s, so the bots are cheap and the default is Medium
and Hard. Worked example (Medium bots, 69 compared decisions), one seed: coach alone 4.9 s, with Easy 4.9 s, Medium
4.8 s, Hard 5.5 s, Medium and Hard 5.5 s, all three 5.5 s. With the default bots: 5.5 s for one seed, 14.7 s for three,
23.7 s for five. The seeds cost one comparison each, so the default of five takes 15 to 45 s a game (coach alone, four
Medium games: 14.6 to 41.1 s). Five was chosen over three because with three a move is settled only when all three
agree, while five lets one seed disagree, and half a minute is fine for a command run once per typed record; `--seeds
3` halves the time.

**The coach sees only what the player could** — checked two ways. By reading: in a position the coach reads the
rival's cards only through the lookahead copies, each re-dealt by `hideInfo` first, and otherwise only the deck list
(its archetype read: the whole list, as from open decklists) and cards an effect has revealed. By measuring: at 171
main-phase and reaction decisions of three replayed Medium games, the coach's pick stayed the same in 158 (92%) when
only both decks' order was reshuffled (which carries no information) and in 158 (92%) when the position was re-dealt
from the deciding player's view (the rival's hand changed in 167 of them): changing the rival's actual hand moves the
coach no more than reshuffling the unseen order does.

A first look (the worked example below, both seats, Medium and Hard, the default five seeds; a few lines and part of the
summary):

```
line [time]    turn seat kind      played  →  coach: pick; grade  ·  Medium  ·  Hard
  14           T0   p2   mulligan  Mulligan  →  coach: same; not measured in 5 of 5  ·  Medium: same  ·  Hard: same
  21           T1   p2   main      Sell Chrome Reverie  →  coach: same; Best in 5 of 5  ·  Medium: same  ·  Hard: same
  23           T1   p2   main      Play Trust No One (1 €$)  →  coach: End turn; Best in 4 of 5, Close call in 1  ·  Medium: End turn  ·  Hard: same in 4 of 5, End turn in 1
...
  Costliest moves, settled (a Mistake or worse under at least 4 of the 5 seeds), largest median gap first:
    line 82, turn 7, p2: Play Towerfall (6 €$)  →  coach: Play Pyramid Song (3 €$); Blunder in 5 of 5; median −1.7 Gigs
    line 54, turn 4, p1: Play The Heist (2 €$)  →  coach: End turn in 4 of 5, Play Detonate (1 €$) in 1; Blunder in 5 of 5; median −1.6 Gigs
  Sometimes a Mistake, NOT settled (a Mistake or worse under at least one seed but fewer than 4; read these as uncertain), largest median gap first:
    line 48, turn 4, p1: Attack with Meredith Stout: Stone Cold Corpo (7) → Gig area  →  coach: Call a Legend (face-down slot 1); Mistake in 2 of 5, Close call in 2, Blunder in 1; median −0.7 Gigs
```

## Show

`show <file> --line N` prints the table as it stands just before line N: the turn and whose it is, an attack in
progress, and for each side its Legends (face up or down, spent, Gear), field (power, spent, Gear), Gigs (with where
each came from, and Street Cred), the dice left in the fixer area, Eddies (and how many are spent), the hand, and deck and
trash counts. The record is replayed whole and the state copied when the engine first reaches the point where line N
happens (`beforeLine`). A turn line is reached at that turn's first event, its draw, after the turn has begun; a line in
the setup (Legends and opening hands) is refused; a line past the end shows the end of the game.

## The round trip, measured (2026-11-14)

Each game is played, exported, parsed, written again (it must give the same text), replayed from two other seeds and
compared with the original decision by decision (every option offered and the one chosen, written in full) and at the
end: every zone card by card (a deck as a multiset, its order being unseen), each card's orientation, Gear and effects,
Gigs, Eddies, stats, effects in force, once-per-turn marks, the result, and the log line by line. Only the RNG value, the
trace and the sideboard are left out.

**37 games, 37 exact:** the 7 meta decks with Easy bots (14 games); meta and other library decks with Medium (9); Hard
(one game from decks and a seed, and one game from each of events 1, 3 and 6, which still end as recorded); practice
replays through `practiceAgents` with a seat that picks some moves at random and chooses its payments, effect order and
ends of turn (5, two of them conceded); one where that seat orders its own effects; a multi-day game closed as a
timed-out loss; an online game abandoned; a 10-card list that runs out of cards; and a game with an 8-turn limit.
Between them: 7 mulligans, 15 looks (searches, the rest shuffled to the bottom), 20 mill lines, reaction windows (58 no
reaction, 52 blocks, 85 Calls, one quick ability), 399 steals, 16 Go Solo, 6 Kerry rerolls, 95 payment lines, 5
effect-order lines, and every way a game ends except a tie in overtime (7 Gigs at the start of a turn, overtime, deck
out, turn limit, concession, time, abandoned). Beyond the measured set, 2,000 Easy and 150 Medium games of the whole
library (every third with the random-picking seat) all round-trip exactly, and so do the 9 of another 400 Medium games
that have a Quick Program or a quick ability played as a reaction (the bots seldom do; none in the measured set).
`npm run record -- roundtrip --games 30` repeats a smaller run in about two seconds.

A full-information record of a typical game (11 to 14 turns) is 150 to 230 lines and 4 to 6 KB, of which inline deck
lists are about 40 lines and 1 KB when the decks are not named by file.

## Hidden cards

A camera sees plays, attacks, Calls once flipped, and dice; not hands, draws, the top of a deck only its player looks at,
Legends before they are called, or (often) a sold card. A record with `?` is therefore not one game but every game that
fits what was written, and `sample.ts` deals some of them. `?` may stand for a card of a hand, a draw, a look, a sale, a
discard or another choice, a Legend not called, a called Legend, a blank Eddie, a die's result or a deck. A card both
players see (played, attacking, blocking, used) must be named.

**How a sample is dealt.** The engine plays the game once under the record, and the result is written as a
full-information record, which the strict replay must then accept from another seed.

- Every hidden card is a slot with a name that stays the same from one try to the next ("the third card p1 drew"). A slot
  nothing is known about is dealt at random, from what its deck list has left, leaving the copies that later lines need.
- When a line names a card that has to be one of the hidden ones (a card played, sold or discarded from a hand that does
  not hold it, a Legend called, a card taken from a look, a die stolen with its value), one of the slots it can have been
  is picked at random and pinned to it, and the game starts again. This is the first pass over the record that collects
  the later sightings; it ends when the whole record plays through. It takes about 20 starts, 0.3 s, a game.
- Where the hidden cards make the engine ask something the record does not answer (an effect that finds a card in a hand
  nobody saw), the cards concerned are dealt again. `no reaction` need not be written in such a record, and is ignored
  where the sampled hand had nothing to react with; an effect that "may" is taken as not used when nothing is written.
- A deal that cannot be repaired is thrown away and dealt again, 25 times at most; then one sentence says how many were
  tried and where the furthest stopped. A record that is wrong whatever the hidden cards are (a Legend the list does not
  have, a turn of the wrong player) stops at once with its line.
- A deck that is not known is made from the cards the record shows (up to 3 copies, as often as they were played or sold)
  and filled up from the pool named, within the Legends' RAM, differently in each deal. This is an assumption, and every
  report says so.
- A record of part of a game is sampled as far as it goes.

The same record and seed give the same sample. Each line keeps the number and time of the line it came from, and lines
the sampler had to add are marked as implied.

**What it assumes, and what it leaves out.** Every hidden slot a later card can have come from is taken as equally likely,
and a player's choices are not read for what they say about the hand (that a Unit was not played last turn does not make
it less likely to have been there). A sample fits the record; it is not weighed by how likely a person would have played
so. An effect that acts on a hidden hand by itself, with nothing asked and nothing read, can differ in a sample without
any line being wrong. Cards put where both see them from a hidden hand (a whole hand discarded) are known only if the
hand or draw line names them.

**Measured (2026-12-01).** Games of the bots, whose every card is known, with both hands, all draws and looks, sold cards
and uncalled Legends hidden: the samples of 139 of 140 games not used while building it (Easy and Medium, library decks,
20 of them with blank Eddies) showed the same public facts at the start of every turn and at the end (field, Gear,
orientation, Gigs, Street Cred, called Legends, the size of every hand, deck, trash and Eddie row, the result), and no card
was used twice; in the other one a hand was one card larger after an effect of the kind named above. Of 260 games used
while building it, 259 (one could not be dealt).

**The comparison over samples** (`compareSamples`): each sample is one more report, lined up by the record's lines, so the
settled and sometimes lists cover the coach's noise and the hidden cards together. A decision whose player's own hand was
partly dealt says how many cards were, and how many were placed from later lines; one that was asked in some samples only
says in how many. On four Medium games (96 main-phase and reaction decisions of one seat), how often the coach's pick was
the pick it gives on the known game:

| | Same pick |
|---|---|
| the known game under another replay seed | 92 of 96 (96%) |
| the rival's cards hidden, a sample | 182 of 192 (95%) |
| everything hidden, the player's own hand too, a sample | 101 of 192 (53%) |

So a comparison of a seat whose hand is known is as good as one of the full record, and one of a seat whose hand was
never seen is a spread: read only its settled lines, and none of them as a fact about that player.

## Records as people type them

`read` (and `--loose`) takes a record as a person types it and gives the canonical one, with `?` where cards stay hidden,
and a list of everything it assumed, each with the line as typed (`loose.ts`). Nothing is guessed about a move: a choice
the game needs and the record does not give stops the reading with its line and the options.

- **Words.** The players' own names (from the header) for `p1` and `p2`; "draws a card", "draws 2", "rolls 5 on d8",
  "flips X", "equips X on Y", "plays X on Y", "swings at gigs with X", "attacks X into Y" (with no target: the Gigs, and
  that is an assumption), "sells something", "steals the d8 (5)", "passes", "doesn't block", `hand: 6`, `T3 p1`.
- **Left out.** The format line, a deck (then not known), who goes first (the player of turn 1), Legends, opening hands,
  keeps, `no reaction`, ends of turn, a turn's draw, what an effect looked at, a die's result or which die was rolled in.
  Each is supplied, hidden where it is hidden, and listed. `no reaction` and an unused "may" are listed only in a record
  without hidden cards.
- **Order.** A draw written after the play it enabled is read before it, and a die written later in the turn when it is
  rolled.
- **Copies.** Where a line fits copies that differ, the first in the order of its zone (a hand in the order its cards came,
  the field in the order its Units entered).
- **Kept.** Every line's number, timestamp and comment; a line the reader added says "not written, assumed".

A record without any `?` becomes a full-information one, which replays strictly.

## Sealed games

A sealed list has 30 cards or more and, in 6-Pack, Chroming Up and Chooms, 0 to 3 Legends ([SEALED.md](SEALED.md)). The
header carries the format, and with it the blank-Eddie rule (`GameOptions.blankEddies`): `six-pack` and `chroming-up` lay
them at the start of each player's first turn, `chooms-sealed` before the opening hands, and `prerelease` (always three
Legends) never; a `blank Eddies:` line says it directly. A full-information record names the cards (`p1 blank Eddies: A`),
because the rest of the game depends on where they are; a typed one writes `?` or leaves a line of the first turn out. The
first player starts with every Legend but the right-most spent. The sealed records of the tests (both timings, 0
to 3 Legends) round-trip exactly. A constructed record has none of this and is, character for character, what it was (checked against
the code before: three exports with the Easy, Medium and Hard bots).

## A game from cyberpunk-tcg-sim.online

That site saves a replay file of a finished game: JSON, `"format": "cyberpunk-tcg-replay"`, `"schemaVersion": 2`. The
file's player can turn it into a record (`npm run record -- import-sim <file>`) or open it on Profile → Game history
("Import a game from cyberpunk-tcg-sim.online…") and get the Game review of their own moves.

**What the file holds.** The match (both players' names, ids, the times, the result and who saved it, `perspective`),
the board as that player saw it before the first action (`timeline.initialSnapshot`), and one frame per action: who
acted, a label ("Played Detonate", "Sold a card into Eddies", "Declared an attack", "Resolved an action", "Ended the
turn"), and patches (`set`, `splice`, `delete`) that turn the board before it into the board after it. The board has the
game's log (`history`, new lines spliced in at the top), and each side's hand, field (cards with `cardId`, spent, Gear),
trash, Eddies (face down), Legends (`slotIndex` left to right, `cardId` once called), Gigs (size, value, who rolled it
in), the fixer area, and hand and deck counts. The `cardId`s are our card ids.

**What it hides.** The rival's hand and draws ("drew a card"), and both players' Legends until they are called. Sold
cards, plays, attacks, steals, dice and discards are named for both. The file's own player's whole deck shows only in
the last frame.

**Reading it** (`simFile.ts`, `readSimText` / `readSimFile`) is reading untrusted input: the text, the frames (4,000),
the patch operations (4,000 a frame, 200,000 in all), the values copied out and their depth are capped; a path may not
name `__proto__`, `constructor` or `prototype`; another `format`, or a schema other than 2, is refused in one sentence (a
newer one says so); a card id is kept only when it is ours (the others are listed, never used); every string goes through
`cleanText`. The players' names are taken out at once: each log line has them replaced by `<p1>` / `<p2>` (the file's
player1 and player2, our seats p1 and p2); of the match only the day it was played is kept, and the file's own player's
deck name. Nothing is ever fetched (the file's card pictures, `/media/...`, are never requested).

**Converting it** (`simImport.ts`, `convertSimGame`): our engine plays the game alongside the file, written by the
exporter as it goes, so every line is one the replay reads back.

- Main-phase actions, the mulligan and the die to roll in come from the frame's label and log lines. A "Resolved an
  action" where a main-phase action is asked is an ability, of the card the log says was used.
- **Choices inside effects are matched by the board.** At each main-phase action the game is copied and the action played
  out in the copy, one answer at a time (depth first, the answers the log hints at first: a card or a Gig it names, the die
  it rolled), up to that player's next main-phase action. An answer whose board (each side's field, Legends, trash and
  Gigs by card, spent and owner, Eddies and spent Eddies, hand and deck sizes, the fixer area, and the file's own player's
  hand by card) equals the file's board after one of the action's frames is taken, the latest frame first. So a question
  our engine asks that the other site does not show (an optional part of an ability, which of a player's own two effects
  resolves first) is answered the way that keeps the file's board.
- Payments: the sources that leave the Eddies and Legends spent as the file shows them (written as `pays` lines only for a
  seat that ever paid otherwise than the automatic pick). Dice: our engine's die is made to show the file's result.
- Draws of the file's own player are the cards the log names, wherever a line names them (`namedReads`: "<p1> drew X.",
  "… drew X with Y.", and inside another line, "… won the fight with Z equipped and <p1> drew X."; "drew 2 cards for …" is
  two hidden draws), each for the player named last before the verb; a card a mill, a reveal or a look puts in sight is
  the one a line says was revealed or milled, else the one the file's board then shows. A card a line says the rival
  played or discarded (a reaction's Program too) is dealt to their hand first when it lacks it. Payments match Legends
  by their place in the row as the game began, so a Legend gone solo leaves the others' places as they were.
- The rival's hidden cards: their deck in the copy is the cards the file shows them use, then the likeliest cards of the
  library lists with their Legends, then a card with no text (Psycho Squad), which a hidden draw takes first. When they use
  a card their hand in our engine does not hold, it is put into one of their hidden cards and the game played again from
  the start (about a dozen starts a game, half a second in all).
- The record writes `?` for the rival's opening hand and draws, their Legends never called, and a card they took from
  their hand or deck that the log does not name; the rival's deck is `?`. The header names the seats `you` and `rival`;
  the file's own player's deck is its list (a Legend never called is taken from the library lists with the others, and
  said so).
- **Assumed, and what differs.** The conversion lists what it assumed (the rival's deck and where a reader fills it from,
  Legends not shown, how payments and choices were matched) and, when an action's board matches none of its frames, the
  first turn where our engine's board differs from the file's, in one sentence naming the part ("From turn 9 our engine's
  board differs from the file's: p1's trash: ours …; the file's …"); it goes on from the nearest board. At the end our
  engine's last board and result are compared with the file's.

`import-sim` fills the rival's deck from `--pool` (default `library`: the library lists with their Legends; or `set`, or
one deck), which the page does from the bundled library and the tests from a fixed list, so a deck the library gains
later can't change a test. It prints the record (nothing is written without `--out`, nothing replaced without `--force`), and on stderr the
assumptions, the counts (main-phase actions read from the log, choices matched by the board, actions that matched no
frame), the first difference, and whether 3 samples of the hidden cards replay; `check` and `compare` take the record as
it is.

**Measured** (2026-12-01): a real game saved there (kept out of the repository) converts in half a second with every
board matched, our engine ends it as the file does, and its samples replay. On invented files (`tests/simFixture.ts`: games of our Easy bots written in that site's shape, so
every hidden card is known), 5 of 10 converted with every board matched; the others parted where the rival's hidden cards
decide what the public board shows (V: Streetkid's Call trashing three cards and taking one back to the hand, a search of
the deck for a card the file never names), and said from which turn.

**The Game review of a record.** A record's replay puts the recorded cards on a deck just before they are read and makes
each die show its result, so the game can't be played from a seed and answers the way a practice game is. The reviewer
takes a driver instead (`ReviewSpec.driver` in `src/ai/reviewer.ts`, `recordDriver` in `recordReview.ts`): the record's
replay hands every decision to the review's agents with its hooks off and the state plain data, and the answer they give
must be the record's. The oracle, the confirmation, the Hard check, the check to the end and the win-chance line (its
points taken before each turn's start phase: after the mulligans and after each end phase) run unchanged on that replay;
without a driver every review is as before. A bot game exported as a record is rated decision for decision like the same
game from its seed (tested). A worker of its own, `src/sim/recordReview.worker.ts`, takes the `record` and `recordChance`
jobs (`runRecordReview` / `runRecordChance` in `src/sim/recordReviewRun.ts`), so the practice review worker carries none
of the record's code (373 kB against 340 kB; loaded only when an imported game is reviewed), and the board at each move is the record replayed with the visual
replay's frames (`recordFrames.ts`). On that real game the review took 9 s and the win-chance line 9 s on one thread.

**On the site** (Profile → Game history, `src/ui/components/SimImport.tsx`, lazy): the file is read and converted in the
browser (`simImportGame.ts`), one sample of the rival's hidden cards is dealt (seed 1, their deck from the bundled library
lists with their Legends), and the game is kept in this browser with its review (`src/lib/importedGames.ts`,
`nct.importedGames.v1`, at most 12 games and 1.5 million characters, the oldest dropped first; never in the practice log,
a profile figure, a bot statistic, a rating or a shared profile). Only the file's own player's seat is rated: the rival's
hand was never seen, so the review plays one sample of it, and rating their moves would rate that guess; the screen says
so, and its costliest move is yours. The list marks each game imported.

## Still to do

- **Reading the picture.** Nothing reads a video by itself; a person types. What one broadcast shows, and what it took to
  type four turns from it, is in [VIDEO.md](VIDEO.md).
- **Likely hands.** A sample is any hand that fits. Weighing samples by how the bots would have played them would make a
  hidden hand less of a guess; it needs a bot's play probabilities, which no bot gives.
- **Event games.** `export --event` still takes constructed events only.

## Worked example

A complete game, exported with `npm run record -- export --decks meta-gry-trauma-team,meta-bbg-cunningham-econ --seed 162
--bot medium`: a mulligan, searches (`looks at`), mills, Calls, a block, Go Solo, an ability, discards and steals, won by
p1 with 7 Gigs at the start of turn 12. `npm run record -- check` replays it from any seed. It was exported on
SIM_VERSION 8; the bots of version 9 play that deal differently (the export command no longer gives this text), but the
record holds every choice, so it still replays exactly (checked 2026-11-14).

```
nct-record 1
p1: medium bot
p2: medium bot
p1 deck: file meta-gry-trauma-team.txt
p2 deck: file meta-bbg-cunningham-econ.txt
first: p2
date: 2026-11-14
source: npm run record -- export, bot medium, seed 162

p1 legends: V: Streetkid, Padre: Man of the Cross, Muamar Reyes: El Capitán
p2 legends: Hanako Arasaka: Daughter of the Emperor, Alt Cunningham: Soulkiller Architect, Jackie Welles: Pour One Out For Me
p1 hand: Zetatech Faceplate, Detonate, All is Lost, The Heist, Shattered Memories, Meredith Stout: Stone Cold Corpo
p2 hand: Nocturne OP55 N1, Pyramid Song, Les Élémens, Peace Offering, Trust No One, Maman Brigitte: Spirit of Death
p2 mulligans
p2 hand: Peace Offering, Placide: Voodoo Sentinel, Trust No One, Chrome Reverie, Trust No One, Towerfall
p1 keeps

turn 1 p2
p2 draws Pepe Najarro: Working Doubles
p2 rolls in d4: 1
p2 sells Chrome Reverie
p2 calls Hanako Arasaka: Daughter of the Emperor
p2 plays Trust No One
p2 draws Jacked-In Voodoo Boy
p2 ends turn

turn 2 p1
p1 draws Peace Offering
p1 rolls in d12: 6
p1 sells Detonate
p1 plays Meredith Stout: Stone Cold Corpo
p1 ends turn

turn 3 p2
p2 draws Peace Offering
p2 rolls in d6: 6
p2 sells Peace Offering
p2 plays Pepe Najarro: Working Doubles
p2 calls Alt Cunningham: Soulkiller Architect
p2 ends turn

turn 4 p1
p1 draws Detonate
p1 rolls in d10: 6
p1 sells All is Lost
p1 plays Zetatech Faceplate
p1 chooses Meredith Stout: Stone Cold Corpo
p1 attacks Meredith Stout: Stone Cold Corpo > gigs
p1 chooses d4=1 to 2
p1 steals d6=6
p1 calls V: Streetkid
p1 mills Memory Relapse, The Heist, Mantis Blades
p1 chooses Memory Relapse
p1 plays The Heist
p1 mills Pepe Najarro: Working Doubles, Afterparty at Lizzie's, Pepe Najarro: Working Doubles, Johnny Silverhand: Never Stop Fighting
p1 ends turn

turn 5 p2
p2 draws Pyramid Song
p2 rolls in d8: 1
p2 sells Trust No One
p2 plays Towerfall
p2 attacks Pepe Najarro: Working Doubles > Meredith Stout: Stone Cold Corpo
p2 ends turn

turn 6 p1
p1 draws Augmented Negotiators
p1 rolls in d8: 1
p1 sells Detonate
p1 goes solo V: Streetkid
p1 attacks V: Streetkid > gigs
p1 steals d8=1
p1 calls Padre: Man of the Cross
p1 chooses mode 2
p1 draws Afterparty at Lizzie's
p1 ends turn

turn 7 p2
p2 draws Towerfall
p2 rolls in d10: 6
p2 sells Peace Offering
p2 plays Towerfall
p2 attacks Pepe Najarro: Working Doubles > V: Streetkid
p2 calls Jackie Welles: Pour One Out For Me
p2 ends turn

turn 8 p1
p1 draws Trauma Team Operatives
p1 rolls in d6: 4
p1 sells Peace Offering
p1 plays Trauma Team Operatives
p1 plays Augmented Negotiators
p1 calls Muamar Reyes: El Capitán
p1 chooses mode 1
p1 chooses Trauma Team Operatives
p1 ends turn

turn 9 p2
p2 draws Pepe Najarro: Working Doubles
p2 rolls in d12: 2
p2 sells Pyramid Song
p2 plays Placide: Voodoo Sentinel
p2 chooses d4=2 to 1
p2 draws Three Mouths, One Desire
p2 discards Three Mouths, One Desire
p2 chooses Trauma Team Operatives
p2 attacks Pepe Najarro: Working Doubles > gigs
p1 no reaction
p2 steals p1's d8=1
p2 ends turn

turn 10 p1
p1 draws Mantis Blades
p1 rolls in d4: 1
p1 sells Mantis Blades
p1 plays Memory Relapse
p1 chooses Placide: Voodoo Sentinel
p1 draws Augmented Negotiators
p1 attacks Augmented Negotiators > gigs
p1 steals d4=1
p1 plays Augmented Negotiators
p1 ends turn

turn 11 p2
p2 draws Les Élémens
p2 rolls in d20: 19
p2 sells Les Élémens
p2 plays Pepe Najarro: Working Doubles
p2 attacks Pepe Najarro: Working Doubles > Augmented Negotiators
p1 blocks Augmented Negotiators
p2 discards Jacked-In Voodoo Boy
p2 uses Alt Cunningham: Soulkiller Architect ability 2
p2 chooses Three Mouths, One Desire
p2 looks at Nocturne OP55 N1, Chrome Reverie, Lizzy Wizzy: Delicate Weapon
p2 chooses Lizzy Wizzy: Delicate Weapon
p2 chooses Nocturne OP55 N1
p2 uses Hanako Arasaka: Daughter of the Emperor
p2 chooses d12=2
p2 chooses d8=1
p2 ends turn

turn 12 p1

result: p1 wins (7 gigs)
```
