# Page clips

A way to keep the pages you look at in your own browser (melee.gg, choom.gg, cyberpunk-tcg-sim.online) and get the deck
lists, line-up figures and event facts out of them, without saving pages by hand. Two pieces:

1. **The page clipper**, a small browser extension in `tools/clipper/` (Chrome, Edge and Firefox). It saves the page
   you have open as one file in `Downloads/nct-clips`, when you ask.
2. **`npm run clips`**, which takes those files into `data/raw/clips/` (never committed), says what they hold and which
   page to open next.

## Install it (two minutes, Windows, Chrome or Edge)

1. Open `chrome://extensions` (Edge: `edge://extensions`).
2. Switch on **Developer mode** (Chrome: top right; Edge: left side).
3. Press **Load unpacked** and choose the folder `E:\OTHJ\CyberpunkTCG\tools\clipper`.
4. Press the puzzle piece in the toolbar and pin **Night City page clipper**.
5. Optional: look at the keys under `chrome://extensions/shortcuts` (Alt+Shift+S saves, Alt+Shift+D opens the next page;
   another program may have taken one).
6. In the browser's download settings, **Ask where to save each file** should be off, else it may ask at every save.

After a change to the files in `tools/clipper`, press the round arrow on its card in `chrome://extensions`.

## Install it in Firefox (Firefox 128 or later)

The same folder, the same code. Chrome and Edge run its background script as a service worker; Firefox runs it as an
event page (the manifest names it both ways), and there it holds each file for the downloads itself, where Chrome needs
an offscreen page. Firefox says in about:debugging that it does not know `minimum_chrome_version` and the `offscreen`
permission: those warnings are expected and change nothing.

**For one session** (gone when Firefox closes):

1. Open `about:debugging#/runtime/this-firefox`.
2. Press **Load Temporary Add-on…** and choose `E:\OTHJ\CyberpunkTCG\tools\clipper\manifest.json`.
3. Press the puzzle piece in the toolbar, then the gear beside **Night City page clipper**, then **Pin to Toolbar**.
4. Optional: the keys are under `about:addons` → the gear → **Manage Extension Shortcuts** (Alt+Shift+S saves,
   Alt+Shift+D opens the next page).
5. In Settings → General → Files and Applications, **Always ask you where to save files** should be off, else it asks
   at every save.

After a change to the files, press **Reload** on its card in about:debugging. A temporary add-on may forget which pages
it saved when Firefox closes; the files stay, and `npm run clips` drops exact copies.

**To keep it installed**: Firefox installs only add-ons Mozilla has signed. Mozilla signs an *unlisted* add-on (not in
its store; only whoever has the file can install it) for free and automatically. Signing uploads the folder's files to
addons.mozilla.org.

1. Make an account on addons.mozilla.org and create API credentials at
   <https://addons.mozilla.org/developers/addon/api/key/>.
2. In a terminal in `tools\clipper` (the file goes to the gitignored `data\raw\clipper-firefox`; nothing may be written
   inside `tools\clipper`, whose guard test allows no folder there but `test`):

   ```
   npx web-ext lint --ignore-files "test/**" "*.d.ts"
   npx web-ext sign --channel unlisted --api-key <JWT issuer> --api-secret <JWT secret> --ignore-files "test/**" "*.d.ts" --artifacts-dir ..\..\data\raw\clipper-firefox
   ```

3. Drag the `.xpi` it wrote into a Firefox window (or `about:addons` → the gear → **Install Add-on From File**).

Every new signed build needs a higher `version` in `manifest.json`, and `CLIPPER_VERSION` in `core.js` the same (the
guard test checks they agree).

What differs in Firefox: collect mode notices a page that changes its address without loading anew (choom.gg does)
through the browser's Navigation API; a Firefox without it saves such a page only when you press Save. Pages that load
anew (melee.gg's event and deck pages) are collected as in Chrome. Firefox shows the site permission for collect mode
under `about:addons` → the clipper → **Permissions** too; switching collect mode off, or closing Firefox, gives it back.

## Use it

Open an event page, click the icon:

- **Save this page** writes one file. The badge says `ok`, or `!` with the reason when you hover over the icon.
- The list shows the deck, event, standings and report pages this page links to, each marked saved or not.
- **Open next unsaved page** moves the tab you are in to one of them. One page per press. From a deck page it goes on
  with the list you came from. A page whose list is in its link (the simulator site's deck builder) needs no visit.
- **Collect while I browse this site** (off until you tick it, for one site at a time): the browser asks whether the
  clipper may read that site; then each deck, event, standings or report page you open and look at there is saved once
  it has finished loading, at most once a day. It opens nothing by itself. Closing the browser turns it off and gives
  the permission back.
- **Forget saved pages** clears the clipper's memory of what was saved. The files stay.

A long standings page with **Load more** or pages of a table: load more (or turn the page), then save again. Nothing is
replaced: `npm run clips` keeps the fullest clip of a page, and every page of a paged table.

Then, in a terminal in the repository's folder:

```
npm run clips                 # take in what is there, say what it holds
npm run clips -- --watch      # keep running: clips are taken in as you save them (Ctrl+C stops)
npm run clips -- --dry-run    # only print
npm run clips -- --list       # the clips kept
npm run clips -- --show decklist   # what one clip holds (part of its name, or a file)
npm run clips -- --from D:\somewhere\nct-clips   # when your browser saves elsewhere
```

## What it never does

- It never requests a page. There is no `fetch`, no request of any other kind, no alarm, no repeating timer and no extra
  tab in it; its own security policy has the browser refuse any request from it, and `tests/clipper-extension.test.ts`
  fails on source that holds one. "Open next" is the only place that moves a tab, one page per press (a second press
  within a second does nothing).
- It never saves a login, account, settings, profile, message, payment or admin page (`COMMON_DENY` in `core.js` and each
  site's `deny`), a page that shows a password field, a bot check, a block or an error page. It never answers a
  check. It says why and saves nothing.
- It never logs in, presses nothing on a page, and does not read cookies or what the site stored in your browser. What
  you typed or chose on a page is not kept, nor scripts, styles, comments, event attributes, query parameters that look
  like tokens or sessions, or values in a page's data whose names look private.
- Without **Collect** it can read a page only when you click its icon or press its key on that page (`activeTab`).
- `npm run clips` reads and writes files only. Nothing from melee.gg goes into the library or any committed file (one
  exception by the owner's decision of 2026-12-02: winning lists the owner reads off melee.gg themselves and asks to add
  are written into the library by hand, `data/decks/import-showdown-*.txt`, with no player's or store's name; `isShowdownWinner` in `src/lib/importedOrigin.ts` marks them for `--field showdown` and the runner's "Showdown winners"). **No
  player's name is written to any output**: lists are named by their Legends, titles of deck pages are not kept, the
  simulator site's links lose their name, and a line that matched no card is kept only from inside a list and never when
  it holds a name the page shows as a player's. The raw clips may hold names; they stay on this computer.

Collect mode and waiting: a page has no moment at which it is known to be finished, so the collect script watches for
changes (a `MutationObserver`) and tells the extension once when nothing has changed for 1.5 seconds. A page that never
stops changing is told once after 15 seconds and its clip is marked as not settled. Those two one-shot waits are the only
ones; after the page has been told, nothing runs. A page in the background, or one the browser loaded ahead, is not told
until you look at it. With the Save button there is no waiting at all: you press it when you see the page.

## A clip

`Downloads/nct-clips/<site>/<yyyymmdd-hhmmss>-<from the address>.json`: `kind: 'nct-clip'`, `schema: 1`, the site, the
address, the title, when and how it was saved, the visible text, headings, links, tables, rows (numbers and the words
beside them, as the texts in each piece of the page), image texts, labels, times, a few page descriptions, JSON data
blocks and the cleaned HTML; at most 5 MB (`LIMITS` in `core.js`; `cut` says what did not fit, the HTML first). The file's
name comes from the address alone, because a title may name a player.

What is in a row stays as it was on the page; what it means is decided by `npm run clips`, so a better reading later
needs no new clip.

## What `npm run clips` does

It reads every file of the source folder as untrusted input (`readClip` in `src/lib/clips/clip.ts`: at most 8 MB, every
text cleaned and capped, own keys only, the address judged again by the extension's own table, a newer schema refused).
A file that is not a clip stays where it is, with a sentence. Clips go to `data/raw/clips/<site>/`, never over a file:

- an exact copy (same page, same content) is deleted;
- of two clips of one page and day, one whose rows and lines are (nearly) all on the other goes to
  `data/raw/clips/superseded/`, which nothing reads; delete it when you like;
- everything else is kept.

Then all kept clips are read again and five files written beside them, all local: `index.json` (what each clip held),
`decks.json` (the lists: cards by id, the source link, event, day, format, players, placement and record where the
event's own page was saved too or the deck page says them, the list's fingerprint, the library deck with that list,
problems, lines that matched no card), `field.json` (line-up rows: three Legends with count, share, win rate and record
as printed), `results.json` (what Melee's deck pages say about how their list did, below) and `deck-import.json`
(complete lists from choom.gg and the simulator site, in the deck import's format):

```
npx tsx scripts/import-links.ts data/raw/clips/deck-import.json      # prints; --write writes (docs/DECK_IMPORT.md)
```

**How lists are found** (`src/lib/clips/extract.ts`, the same for every site): every card's name is known, so a list is
recognised wherever "3 Card name" stands: rows of separate elements, tables, lines of text, picture texts. Names match as
in the deck import (exactly, or the name alone when one card has it); nothing is guessed. Copies: "3x Card", "Card x3", "3
copies of Card", a Qty column, else the column of numbers that can be copies (each 1, 2 or 3) where only one can; where
two can, the copies are "could not be told" and the list is not complete. Sections by heading words (Legends, Main deck,
Units, Gears, Programs, Sideboard) and by card type. Of the readings of a page the one with the most complete lists wins.
A list is complete when every line matched and the list is legal.

Not found: a list whose page shows card ids or pictures without texts; a list the page builds only after a click you did
not make. A sideboard that no heading or word sets apart cannot be told from the main deck.

## Add a site

One entry in `tools/clipper/sites.js` (id, hosts, page kinds by path, what collect mode may save, what is denied) and its
address in `optional_host_permissions` of `tools/clipper/manifest.json` (and in the guard's list in
`tests/clipper-extension.test.ts`). `npm run clips` reads the same entry. If the site says something the general code
cannot know (where a player's name stands, lists inside links), add an adapter to `src/lib/clips/adapters.ts`.

Melee's entry is the general reading plus page kinds by address; its adapter reads deck pages as below, written from the
owner's first 62 clips (winning lists' pages, 2026-12-03). Its event and standings pages have not been clipped yet and
are read generically: look at the first ones with `--show`. A login box that is not on screen (many sites keep one hidden
on every page) does not stop a save: form fields are never kept.

## Melee's deck pages

A Melee deck page says more than its list, and `npm run clips` reads it (`src/lib/clips/melee.ts`, through the Melee
adapter):

- **The event** from the page alone: its name and link (`/Tournament/View/<number>`), day and format, and the list's place,
  record and points. So a winner's list needs no clip of its event page to have them.
- **The list once.** The page shows it as lines under Legends / Deck / Sideboard, as rows whose section titles are not
  headings, and in a hidden copy for the clipboard. Read as rows or from that copy the sideboard joins the main deck, so
  only the lines are read (before 2026-12-03 every page gave a second, wrong list of 41 to 47 cards).
- **The rounds** of the list (`results.json`, one row per deck page, the latest clip's): each round's outcome for the list
  (win, loss, draw, bye, not reported), its games won-lost-drawn, the opponent's deck page and colour pill when they
  published their list (in this trainer's form, "RRG"). Names are read only to tell who won and are never kept. On a few
  events the result names players otherwise than the rest of the page; those rounds are told from the list's record when
  it settles them (`byRecord`), else left "not read".
- **The standings** the page shows (usually the top 8): place, match record, game record, points. Melee leaves their player
  and deck cells empty on deck pages.

Records on Melee are wins-draws-losses ("5-1-0" is five wins and a draw): on 34 of the 57 first pages whose every round
was read the rounds add up only that way, on 1 only the other way, 17 either way and 5 neither. Game scores in a result
("won 2-1-0") are wins-losses-draws.

What it is good for, and what not: a winner's rounds tell how the winner got there, not how a deck does against another
(the rounds a list lost on the way to the top are mostly missing, and the lists that lost to it are not in the clips).
The opponents' pills and the standings are a first picture of what the field played and what made the top places, by
colour pill only. Saving the opponents' deck pages too (their links are in `results.json`; "Collect while I browse"
saves each one you open) turns a pill into a list. Everything stays under `data/raw/clips/`: nothing from melee.gg enters
the library, the ratings or a committed file without the owner's decision.

## Try it without any site

```
cd tools/clipper
python -m http.server 8000 --bind 127.0.0.1
```

Open `http://localhost:8000/test/event.html`: invented pages for Save and Open next (the second list does not exist, so
it shows what an error page does). `npm run clips` leaves their clips where they are; `npm run clips -- --show <file>`
reads one. Collect mode has no test page (it needs one of the real sites' permissions). The same pages are the first
thing to try in Firefox after installing it there.

Tests: `tests/clipper-extension.test.ts` (the guard, the manifest for both browsers, the rules, the page reader on a fake
document, the background script on a fake Chrome and a fake Firefox, and the collect script) and `tests/clips.test.ts`.
