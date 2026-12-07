# A meta overlay, and what videos and public lists can tell us (2026-12-07)

The owner asked for a "meta.gg overlay". No site of that name is part of this project. It most likely means choom.gg (its
Night City Meta page, whose hand ratings we already ship as `src/data/meta.json`) or melee.gg (tournament results). This
note reads it as: **lay what the meta is playing over what our numbers say**, whichever site the figures come from.

It covers three questions:

1. What an overlay could be, where its data would come from, how it keeps to the rules, what it cannot know, and its cost.
2. What insight recorded videos of meta content can give.
3. What insight public decklists can give, and what a field-share estimate from them can and cannot say.

It ends with a ranked recommendation. One option was cheap and honest with data already in the repository, so it was
built: **"Played, won and rated, by colour pill"** on Power ratings (feature `metaOverlay`, on by default).

## The rules every option keeps

These come from CLAUDE.md and the owner's decisions. None of them is loosened here.

- No agent opens melee.gg or cyberpunk-tcg-sim.online, or their robots files. The sim site's figures reach the repository
  only through the scheduled job (`outside-meta.yml`, GitHub's own machines) and the weekly deck finder (`deck-import.yml`).
- Nothing from melee.gg enters a tracked file. The one exception is winning lists the owner reads off melee.gg and asks to
  add (`data/decks/import-showdown-*.txt`), with no player's or store's name.
- The page clipper requests nothing, and `tests/clipper-extension.test.ts` is never loosened.
- The video tool reads only one video a person names. Nothing from a video, and no player's name, goes into a tracked file.
- Stay serverless: no new outside host. Card art is the only runtime exception.
- Another site's numbers are shown beside ours and never mixed into them (`OUTSIDE_WORDS.notOurs`). Nothing that computes
  our numbers (ratings, evidence, bots, breeder, forecast defaults, kb) reads them.

## What we hold today

| Source | What it gives | Size | How fresh (on 2026-12-07) |
|---|---|---|---|
| `src/data/outsideMeta.json`, Season-1 report (sim site) | share of high-rank decks, win rate and tier by Legend trio; a matchup table | 40,464 high-rank decks; 30% of the field not listed trio by trio | 2026-09-05 to 11-15, collected 11-23 |
| same file, Discord 5k Celebration Tournament | share of players, record, top-cut places by trio | 86 players | played 11-07, collected 11-23 |
| same file, Collector's Campus Online Friendly Brawl | the same | 37 players | played 11-23, collected 11-23 |
| `src/data/meta.json` (choom.gg Night City Meta) | tier, power and complexity of 7 archetypes, by hand | 7 rows | collected 11-09 |
| library Showdown winners (`isShowdownWinner`) | one winning list per Night City Showdown store event | 38 lists | played 11-26 to 12-03 |
| library lists from the weekly finder (`deck-import.yml`) | top-8 lists of events with 16+ players | 5 so far (12-03) | weekly |
| `data/raw/clips/` (local only) | Melee deck pages: rounds, opponents' pills, standings | whatever the owner clipped | local, never tracked |
| `data/raw/video/<id>/notes.json` (local only) | what players say, in our own words, with a test for each | 21 videos fetched | local, never tracked |

The outside-meta job has found nothing new since 11-23 (the run of 11-30 was green and committed nothing). So the newest
figure of what is *played* is two weeks old, and the newest figure of what *won* (the Showdown lists) is four days old.

## Overlay options

### A. Played, won and rated, by colour pill (built)

**What.** One table on Power ratings, above The outside picture. A row per colour pill. Their columns: each sim-site
report's share of its field, the library's Showdown winning lists of the pill, choom.gg's hand tier. Our column: the
library's lists of the pill, one entry per list: how many are rated, the median power rating, and the best with its 90%
range. Pills no outside figure names are listed apart, in one line.

**Data.** `outsideMeta.json`, `meta.json`, the library files, `ratings.json`. All tracked already. Nothing new is fetched.

**Rules.** The sim site's columns follow `features.outsideMeta`, like every other view of them. The Showdown lists are
the owner's own additions, already in the library. Every column names its source and day; ours names the bot, simulator
version and day (`stampWords`). It is display only: `tests/meta-overlay.test.tsx` holds that no script, engine, bot or
sim file imports it.

**Limits.**

- A pill holds many lists. RRG in our library is 25 lists, from Smasher / V / Saburo to Dexter midrange. A pill's row says
  what is played and won *with those colours*, not how one list does.
- Shares are of each report's own field. They do not add across reports, and 22 to 34% of each tournament's field is not
  listed trio by trio, so a column sums to less than 100%.
- Showdown winners are what *won*, not what was *played*. A pill twice as popular wins about twice as often for that
  reason alone. With 38 lists, one pill's share of the wins is known to about ±13 points (90%).
- Our figure is the expected win rate against *our library*, with Hard on both seats. It is not a win rate against the
  field a report shows, and not people's results: a bot's edge shows in people's results at about a third of its size
  (docs/REVIEW_2026-12-01.md, P1).
- The best of several lists reads high by chance (the maximum of 25 estimates each ±1.5 points). The median sits beside it.

**Cost.** Built in this change: about 200 lines of code and tests. No games, no data file, no size budget moved (the
section is its own lazy chunk).

**What it shows today.** The two most played pills are not the ones our bots rate highest:

| Pill | Season-1 share | Discord 5k share | Showdown wins (of 38) | Our median | Our best (90% range) |
|---|---|---|---|---|---|
| RYY | 20.0% | 25.5% | 10 | 52.4% | 58.2% (56.8–59.6) |
| BBG | 19.2% | 23.2% | 9 | 50.6% | 58.9% (57.6–60.2) |
| RRG | 13.4% | 9.3% | 7 | 58.5% | 67.3% (65.8–68.8) |
| RGG | 0.9% | — | 7 | 61.2% | 65.0% (63.8–66.3) |

RYY and BBG take about 40% of what is played and 19 of the 38 Showdown wins, while our library's RYY and BBG lists sit
near the middle. RRG and RGG lists rate highest with our bots. RGG went from under 1% of the Season-1 field to 7 Showdown
wins in the week to 12-03. That gap is a question, not a finding. It can come from people playing RYY and BBG better than
our bots do, from lists we do not have, from a meta that moved after 11-15, or from our ratings being against our own
library rather than the played field. Option C below is the way to put a number on the last of these.

### B. The outside picture, by Legend trio (exists)

Power ratings' "The outside picture" and a deck page's "What other sites say" (`components/OutsidePicture.tsx`) already
lay each report's trios beside our decks with the same Legends. Option A is its summary by pill. Nothing to add.

### C. The forecast's field taken from what is played

**What.** The Regionals forecast already takes a sim-site report's field as its own (`outsideField` in
`src/lib/forecastField.ts`: a trio's share split equally among our lists of it). Two additions would make it serve the
owner's regionals:

1. **A pill field**: weights by colour pill (the Showdown winners' pills, or a pasted mix such as "RYY: 25, BBG: 22"),
   each pill's weight split among our rated lists of it. The CLI tournament's drawn fields already do this
   (`showdownWeights` and `drawField` in `src/lib/mixedField.ts`); the forecast would use the same rule.
2. **"Against what is played"**: each deck's expected match win rate against that field, beside its rating against the
   library. That is the number option A cannot give.

**Rules.** Library data and tracked reports only. The field is always named on screen, as the forecast does today.

**Limits.** The split among our lists of a pill is an assumption: people's lists are not ours, and the best lists of a
pill may be over- or under-represented. Showdown winners overweight strong pills (see A). A forecast is under the Hard
bot, not people (the forecast's "For people" column helps).

**Cost.** Moderate: a field kind and a parser in `forecastField.ts`, a choice on the page, tests. About a day. No games
beyond what the page already plays in the browser.

### D. A local summary of Melee rounds (owner-driven)

**What.** `npm run clips` already writes `data/raw/clips/results.json`: each clipped Melee deck page's rounds, with the
opponent's colour pill when that opponent published a list. A `npm run clips -- --field` report could print, from those
files only, the pills the clipped lists met, how often, and our median and best rating of each pill beside them.

**Rules.** Everything stays under `data/raw/clips/` and in the terminal. Nothing from melee.gg goes into a tracked file or
the site. No agent opens melee.gg; the clips are pages the owner opened.

**Limits.** Opponents of winners are not a random draw from the field: later Swiss rounds pair strong records together,
and only opponents who published a list have a pill. Store events are small. It is still the closest thing to "what is
played at Showdowns" we may hold.

**Cost.** Small: a pure function over `results.json` and a print. Half a day. Its value depends on the owner clipping
opponents' pages too.

### E. Our numbers on the other site's page while the owner browses

**What.** A small badge beside each Legend trio on choom.gg or melee.gg pages: our best rating of that trio and its pill.

**Rules.** This is where the rules bite. The clipper may not do it: the guard test keeps it read-only, and it must never
be loosened. A separate extension would need its own guard: no request, a copy of our ratings bundled at build time,
changing only what it draws. It would run on melee.gg pages in the owner's browser, which is allowed (the owner opens
them), but it would be a second piece of browser code to keep safe.

**Limits.** Matching Legend names on pages whose layout we have barely seen (Melee's event pages were never clipped); the
copy of our ratings goes stale between builds; a badge on someone else's page looks like their figure.

**Cost.** Highest: a new extension, its guard tests, installing it in two browsers, and upkeep as the sites change. Two to
three days, and an ongoing cost.

## Insight from videos

**What the tool allows today** (docs/VIDEO.md). One video a person names; captions first, the picture on request. Two
outputs, both local: judgement notes (`notes.json`: what players say about decisions, in our own words, each with a
`test`), and game records typed from frames. `npm run video -- notes --all` already puts every video's rules in one table
and counts the people who gave each. docs/REVIEW_2026-12-06-video-notes.md shows the use that matters: eight ideas players
gave were each put to Hard games. Seven changed nothing, and one (the BBG "triangle") our games disagree with.

**What a cross-video index could add.** A `claim` kind of note for what players say about the meta itself: "pill X is
favoured against pill Y", "this deck is the one to beat", "people are moving to Z". An index over the notes could then:

- list matchup claims beside our head-to-heads (`public/data/h2h.json`) and mark where they disagree;
- count which decks and pills are talked about, by video date, as a rough signal of what is on people's minds.

**Why it stays owner-driven.** The tool may not search, follow a channel or run by itself, so which videos are read is a
person's choice, and that choice is not a sample of the meta. A count of mentions measures what creators talk about, not
what is played. And nothing of a video goes into a tracked file: the index lives in `data/raw/video/`, and only our own
measurements of a claim (as in the 12-06 review, with no names and no quotes) may be written up.

**Cost.** Small for the `claim` kind and an index command (half a day). The value is in the testing, which costs Hard
games per claim (the 12-06 review played 18,410).

## Insight from public decklists

**The three routes in.**

1. **The weekly finder** (`deck-import.yml`): top-8 lists of events with 16 or more players, at most 60 days old, at most
   16 a run, from the sim site's tournament reports and choom.gg's tournaments. Five lists so far (12-03).
2. **Page clips**: what the owner opened; Melee data stays local, choom.gg and sim-site lists can be imported.
3. **Showdown winners**: the owner reads the winning lists off melee.gg and asks to add them. 38 so far.

**What a field-share estimate from them can say.** Which pills and trios *reach the top* of the events we see, and which
lists people actually build. Compared week to week, a rough sense of a shift (RGG's 7 Showdown wins in one week, after
under 1% of the Season-1 field, is one).

**What it cannot say.**

- **What is played.** Top-8 and winning lists are the survivors. A pill's share of the winners is its share of the field
  times how well it converts, and the two cannot be told apart from winners alone. Only reports that give the whole field
  (the sim site's tournament and season reports) separate them, and from those a trio's conversion is top-8 places over
  players: a handful of players per trio, so a range of tens of points.
- **How a list does against another.** A winner's rounds show how it got there, not how its matchups go: the rounds it
  lost on the way are mostly missing (docs/CLIPS.md).
- **Anything about events we do not see.** Store Showdowns with no published lists, regionals before they happen.
- **Precision from few lists.** With 38 lists one pill's share is known to about ±13 points (90%); with the 5 lists of
  one weekly run, to about ±37.

So a field estimate from public lists is a guess with a label: good for setting a forecast's field or a test tournament's
draw (`--mix`, `--pill-weights`), as long as the page says where the weights came from and that they are winners.

## Recommendation, ranked

1. **Keep A on** (built here, on by default). It is cheap, every figure names its source and day, and it already shows the
   question worth asking: the most played pills are not the ones our bots rate highest.
2. **Build C next**, before Chicago (12-11 to 12-13): a pill field and "against what is played" on the forecast. It turns
   A's question into a number, labelled as an estimate. About a day.
3. **D when the owner has clipped a Showdown's opponents.** Local only, half a day, the best view of what Showdowns play.
4. **A `claim` kind for video notes**, tested like the 12-06 review. Owner-driven; worth it only for claims we can test.
5. **Not E.** The in-page badge costs most, adds browser code to keep safe, and looks like the other site's figure. A and
   C give the same comparison on our own pages.

## For the owner

- `features.metaOverlay` is on by default. To hide the section, untick "Played, won and rated (by colour pill)" in
  `#/admin` and commit the file.
- Which site "meta.gg" meant was not clear. If it is a site we do not read yet, adding it is a new source and needs your
  word on its robots file and terms first, as the sim site's did.
