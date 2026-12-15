# Event results

Real events' results, shown as they were played (not simulated). The first is the Chicago Edgerunner Open Regional
(EOR), played 2026-12-11 to 2026-12-13; the page and Home's hero were built on 2026-12-15 (the owner: "perform an entire
front end update for the EOR results display", with the copy rules of `docs/systems/ui-copy.md`).

## Files

- **Data:** `src/data/events/eorChicago2026.json` (`kind: "event-results"`, schema 1): the event (name, city, dates,
  source) and the top 64's rows: `place`, `colours` (melee's letters, in melee's order), `matches` and `games`
  (won-lost-drawn), `points` (match points) and `deck` (the library file that place played, or null: place 23's list
  was not shared). Written once from the owner's name-free standings; repeats keep the first list's file (27 played
  4th's list, 26 the 21st's, and 6, 46, 49 and 50 the Showdown list `import-showdown-week-dec-3-19-alt-jackie-hanako-bbg.txt`).
- **Helpers:** `src/lib/eventResults.ts` (pure, small): `EOR_CHICAGO`, `parseRecord`, `pillOf` (melee's letters in the
  pill's order), `repeatsOf`, `trioOf` (the Legends part of a deck name), `groupRows`, `eventDays`, `EOR_CHICAGO_TITLE`.
- **Page:** `#/results` (`src/ui/pages/Results.tsx`, lazily loaded; Tournaments → "EOR results" in `NAV_CATALOG`): the
  champion with Open deck and Practice, the rest of the top 8 as cards, "Top 64 by colour" (pills and Legend trios, each
  with its best place), and the standings with a filter by pill, a "same list as #N" mark on repeats and a small Power
  where a list is rated (what Power means is the `Power ⓘ` tooltip).
- **Power** (`PowerMark` in `ResultParts.tsx`, the bundled ratings' row of the place's library list): on the champion,
  the top 8 cards, Home's places 2 to 8 and the standings rows; a repeat shows its list's Power. The `Power ⓘ` note
  (`powerNoteWords`) counts the lists without a rating ("3 of the 58 lists have no rating yet", nothing when all are
  rated) and says "an older one" only while the ratings are an older simulator's. The tests render the page and the
  hero on fixture ratings (`tests/ratingsFixture.ts`), so they hold on any rating run.
- **Home:** `src/ui/components/eventResults/EorHero.tsx` (the champion, places 2 to 8, "See all 64"), in Home's
  `featuredDeck` section; shared pieces in `ResultParts.tsx`, styles in `src/ui/results.css`. Home reaches the hero and
  the data (about 10 KB), never the page. The Events page links to the page at its top.
- **Tests:** `tests/event-results.test.tsx`: places 1 to 64 once, every record parses, every named file is a library deck
  whose Via line (`eorChicagoPlace`) gives its best place here, each row's colours are its deck's Legends' (compared as a
  sorted multiset), the rows hold no other fields, and the page and hero render; the results page stays out of the entry
  chunk.

## Source and the no-names rule

The standings are the melee.gg standings and deck lists the owner saved on 2026-12-14; the owner allowed the placings,
records and points into the repository as an exception to the melee.gg rule (CLAUDE.md, "Sites no agent opens"). No
player or store name is kept, in the data, the page or the deck files. The private copy the data came from stays in the
git-ignored `reports/private/`. Nothing from a video goes in: the event's player counts and any Day 1 / Day 2 figures
came from a broadcast and are left out.

## Adding another event

A new `src/data/events/<event>.json` of the same shape, its rows' deck files imported first (`docs/systems/deck-import.md`),
a test like `tests/event-results.test.tsx`, and a page or a parameter for it; nothing here is specific to Chicago but
`EOR_CHICAGO` and the hero.
