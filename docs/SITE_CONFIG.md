# Site config

`public/site-config.json` decides what visitors see: the title, the nav, which features are on, a banner, the Home
page, Play defaults, deck hiding and maintenance mode. Only the owner changes it, by committing a new file. There is no
login and no server: visitors cannot change it.

## Changing it

1. Open `#/admin` on the site (it is not in the nav). Press **Load current** to start from the published file.
2. Edit. Problems show under the field and in the list at the top. **Preview this draft in this browser only** shows the
   whole site with the draft in your browser only; the yellow bar's **Exit preview** ends it.
3. Press **Download site-config.json** (or **Copy JSON**).
4. Replace `public/site-config.json` in the repository with it and run `npm run check:data` (CI runs it too and fails
   on any problem).
5. Commit and push to `main`. The Pages workflow deploys it.

You can also edit the file by hand. `#/admin` is not a security boundary: anyone can open it, and all it does is build a
file.

The admin page's last section, **Import decks**, is not part of the config: it brings in decks shared on choom.gg and
cyberpunk-tcg-sim.online (paste links, run `tools/import_decks.py` for the pages that need it, load its output). See
[DECK_IMPORT.md](DECK_IMPORT.md).

## How the site reads it

- The build puts the file into `index.html` (the Vite plugin in `vite.config.ts`), so the first paint already has the
  right nav, title, banner and default accent. The site then fetches `site-config.json` once, bypassing the cache, and
  uses it if it differs.
- If the file is missing or is not a site config (`kind`, `schema`), the built-in defaults are used. A field that is
  wrong falls back to its own default; the rest of the file still applies. Unknown keys are ignored.
- Every text is plain text (never HTML) and has a length cap. Links must be a page of this site (`#/…`) or an `https://`
  address. Dates are `YYYY-MM-DD` (a start date counts from the start of that day, an end date to the end of that day,
  in the visitor's time) or an ISO date-time such as `2026-12-11T09:00:00-06:00`.
- The committed file is the owner's switchboard: it need not equal the defaults (`tests/site-config.test.tsx` only checks that it reads with no problem and no warning, and that switching the forecast and the outside figures off in the editor still reads cleanly), so a file written by `#/admin` can be committed as it is. A feature the file does not name takes its default: the site search starts off; the regionals forecast and the figures from other sites start on (the owner's word, 2026-11-18). The file does not name `features.search`, `features.forecast` or `features.outsideMeta` today, and a Learn page list without `search` gets it back at the end.

## Keys

| Key | Default | What it does |
| --- | --- | --- |
| `kind` | `"nct-site-config"` | Marks the file. Required. |
| `schema` | `1` | The file's version. Required; this site reads 1. |
| `site.title` | `"Night City Trainer"` | Header (in capitals) and browser tab. Max 60. |
| `site.tagline` | the site description | The page description. Max 200. |
| `site.footer` | the fan-made notice with a Credits link | Footer text. Max 400. Links as `[label](#/page)` or `[label](https://…)`. |
| `nav.sections` | Home, Decks, Play, Tournaments, Learn, Profile | The top tabs in order. Each is `{ id, label, hidden, pages }`. Ids: `home`, `decks`, `play`, `tournaments`, `learn`, `profile`. Labels max 30. Tabs missing from the list come back at the end. |
| `nav.sections[].pages` | each tab's pages | The tab's pages in order (the sub-menu for Decks, Tournaments and Learn): `{ path, label, hidden }`. Decks: `decks`, `tuned`, `lab`, `evidence` (the findings about each deck, docs/EVIDENCE.md "The page"). Tournaments: `tournaments`, `run`, `ratings`, `forecast` (shown only while `features.forecast` is on), `seasons`, `meta`, `arena`. Learn: `tutorial` (How to play: the lessons and the rules in five minutes), `guides`, `cards`, `glossary`, `insights`, `credits`, `search` (shown only while `features.search` is on). Home, Play and Profile have one page each. A tab's first shown page is where its tab link goes. |
| (rule) | | Hiding Learn → How to play (`tutorial`) also removes its quick link on Home, the line on the Play setup screen and the lessons' links. A hidden tab or page shows "This page is turned off" at its address. A deck's profile (`#/deck`) follows the Decks tab, a shared profile (`#/u`) the Profile tab. Home and Play cannot both be hidden. With Home hidden, `#/` opens the first tab shown. |
| `features.coach` | `true` | The coach in Play (switch, advice, move grades). |
| `features.gameReview` | `true` | Game review buttons in Play and Profile. |
| `features.savedGames` | `true` | Resume game, named saves and save files in Play. |
| `features.profile` | `true` | The Profile tab and its pages. |
| `features.profileSharing` | `true` | The Sharing & privacy tab and shared profiles (`#/u`). |
| `features.deckLab` | `true` | The Deck Lab (`#/lab`) and links to it. |
| `features.tournamentRunner` | `true` | Running a tournament in the browser (`#/run`) and links to it, including each recorded event's "Run this event again". |
| `features.playedTournaments` | `true` | Tournaments people play in: the runner's "Who plays" (Bots only, Play in it, Players only, or entrant by entrant: a bot, you, or another player). Your matches against a bot open on the game board, the results of matches with another player are recorded by hand, and the run is saved as it goes. A played event counts toward no rating, deck record ("Your tournaments") or upset; your own games go into your practice history like any practice game. Off: the runner is bots only, a setup link's `seat=` is ignored, and a saved played event can be viewed but not resumed. |
| `features.yourTournamentStats` | `true` | The tournaments a visitor finishes in their browser count toward their own deck stats: their record on deck tiles and deck pages, a provisional rating and tier for their lists with no recorded rating, the "Your decks" table on Power ratings, and the runner's line with Clear. Always labelled as theirs and kept apart from the recorded results. Off, none of it shows (finished runs are still noted in the browser, so turning it back on shows them). |
| `features.watchMatches` | `true` | Watch a match as a spectator: the game board, both hands face up and the face-down Legends shown, the moves played one by one at a chosen speed, the result shown only when reached (or on "Skip to the result"), and a match of several games going on to its next game by itself. Offered in the tournament runner while an event runs ("Now playing", a match as soon as it is paired) and on its finished matches, in a recorded event's match dialog (`#/tournaments`: the whole match and each game), and on your own finished games in Profile → History. The games are played again in the visitor's browser with the same code and seed; one that would not be the game that was played (another simulator version, another result) is refused with a sentence. Never for an online game in progress. Off: no Watch control shows. |
| `features.tunedDecks` | `true` | The Tuned decks page (`#/tuned`) and links to it. |
| `features.cardArtToggle` | `true` | The Art / Text button in the header (a visitor's saved choice stays). |
| `features.multiplayer` | `true` | Play online against another person (Play → Host a game / Join a game, `#/play/online`, invite links `#/play/join/<code>`). Off: the choice is hidden and those addresses show the ordinary Play page. |
| `features.multiDayGames` | `true` | Multi-day games: a "Multi-day game" choice on the Play setup (a bot game kept until finished, with a deadline), games against a person by turn packets (`#/play/corr`, packet links `#/play/turn/<code>`), the Ongoing games panel and the count on the Play tab. Off: all of it is hidden and those addresses show the ordinary Play page; games already kept stay in the browser. |
| `features.chat` | `true` | The text chat between the two players of an online game (a Chat tab in the side panel). |
| `features.search` | `false` | The site search: Learn → Search (`#/search`). A visitor's question is answered in their own browser from the site's knowledge pack (cards, library decks and their game plans, synergy packages, the glossary, strategy guides, recorded events, rounds, ratings and matchups, and the bots' card and package statistics); questions are never sent anywhere or stored. Not included: the FAQ rulings, the contributors' docs and code, and anything from the official rules text. The pack is built with the site (`vite build`), so it always matches the content; nothing loads until a visitor types on the page (about 112 kB gzip for the first search, about 82 to 87 kB more for a question about statistics). Off: no nav entry, no link, and `#/search` shows "This page is turned off". To try it locally: `npm run dev`, open `#/admin`, tick Site search, and press **Preview this draft in this browser only** (or set `"search": true` under `features` in your local copy of the file). |
| `features.forecast` | `true` | The regionals forecast: Tournaments → Regionals forecast (`#/forecast`, docs/FORECAST.md). For a Swiss tournament the visitor describes (players, rounds, best of 1 or 3, top cut) and a field they choose (every rated deck equally often, their own `deck name: weight` list, or an outside source's shares when `src/data/outsideMeta.json` is in the build), each deck's chance to make the cut, to have at least one player in it, its share of the cut and its title chance, each with a 90% range from the power ratings' uncertainty, and the opponents that decide it. It computes in the visitor's browser from `data/h2h.json` (a few seconds at the standard precision) and says on the page that it is a forecast from our simulated ratings under the Hard bot, not a prediction of human results. On by default since 2026-11-18 (the owner's word). Off: no nav entry, and `#/forecast` shows "This page is turned off". To switch it off: open `#/admin`, untick Regionals forecast, download the file and commit it (step list above); to try the editor first, press **Preview this draft in this browser only**. |
| `features.outsideMeta` | `true` | The figures from other sites: cyberpunk-tcg-sim.online's season and tournament reports beside ours (Power ratings → The outside picture, a deck page's "What other sites say", the Credits line; docs/DECK_IMPORT.md "The outside meta"). A scheduled job (`.github/workflows/outside-meta.yml`, GitHub Actions) refreshes `src/data/outsideMeta.json` from that site's public report pages; this one switch does both: unticked, the figures are hidden on every page and the job reads the committed file at its next run and stops without a request. choom.gg's own tier and ratings stay (they are not in that file). Absent the data file (before the job's first run) nothing shows. |
| `features.luck` | `true` | How much is luck (ROADMAP3 LUCK-2; `src/lib/luck.ts`): on a deck's page how often the stronger deck loses (a single game, a best of three) and, on a button, its finishes in the recorded events against what chance alone gives; on a recorded event of the current simulator how often the stronger deck lost and, on a button, the chance each deck of the top cut had before it; one line on Power ratings. Worked out in the visitor's browser from `data/h2h.json` and the event files (under a second), the same numbers every time. Off: none of it shows and nothing is loaded for it. |
| `banner.text` | `""` | The announcement under the header. Empty: no banner. Max 300. |
| `banner.link` | `""` | Optional link after the text (`#/…` or `https://…`). |
| `banner.linkText` | `""` | The link's text; empty reads "Read more". Max 60. |
| `banner.level` | `"info"` | `info` or `warning` (red edge). |
| `banner.start` | `""` | Show from this date; empty: no start. |
| `banner.end` | `""` | Show until this date; empty: no end. |
| `banner.dismissible` | `true` | Visitors can close it. A closed banner stays closed in that browser until its text changes. |
| `home.sections` | `nextEvent`, `featuredDeck`, `quickActions`, `featuredEvent`, `topDecks`, all shown | Home's sections in order, each `{ id, hidden }`. The quick links (Learn to play, Practice, Browse decks, Tournaments) each show only while their page is on. |
| `home.featuredDeck` | `""` | A library deck file (e.g. `meta-rrg-dexter-midrange.txt`) to feature; empty: the generated recommendation. |
| `home.featuredEvent` | `""` | A recorded event id to feature on Home; empty: none. |
| `home.nextEvent.name` | `"Edgerunner Open Regional — Chicago"` | The next event bar. Max 100. |
| `home.nextEvent.start` | `"2026-12-11T09:00:00-06:00"` | When the countdown ends. The Strategy page's plan keeps its own date (`src/content/event.ts`). |
| `home.nextEvent.end` | `"2026-12-13"` | When the event is over: a date (`YYYY-MM-DD`, to the end of that day) or an ISO date-time, not before the start. Between start and end the bar says "Event underway"; from the end on Home hides the bar. `""`: no end (it says "underway" until the config is edited). The Strategy page's plan keeps its own dates (`src/content/event.ts`). |
| `home.nextEvent.detail` | `"Dec 11–13 · Bo3 Swiss"` | The text after the name. Max 80. |
| `play.tiers` | `["easy", "medium", "hard"]` | Bot tiers offered in Play setup. At least one. |
| `play.defaultTier` | `"hard"` | The tier picked at first. Must be offered. |
| `play.board.accent` | `"yellow"` | Accent colours for visitors with no saved board settings: `yellow`, `cyan`, `magenta`, `green`, `amber`, `cb`. |
| `play.board.boardBg` | `"grid"` | Board background: `grid`, `plain`, `circuit`, `dots`, `scanlines`, `neon`, `hex`, `rain`, `skyline`, `floor`. |
| `play.board.gigBg` | `"panel"` | Gig area background: `panel`, `plain`, `stripes`, `dots`, `grid`, `glow`, `hex`, `scan`. |
| `play.board.cardBack` | `"stripes"` | Card backs (drawn in the accent colour): `stripes`, `circuit`, `hex`, `scan`. |
| `play.board.glow` | `"soft"` | Neon glow on cards, action marks, dice and the active side: `off`, `soft`, `strong`. |
| `play.board.frame` | `"hud"` | Panel and dialog frames: `hud` (cut corners and corner brackets) or `plain`. |
| `play.board.numerals` | `"readout"` | Face for counts and stats: `readout` (monospaced, tabular) or `standard`. |
| `play.board.payMode` | `"auto"` | Paying costs: `auto`, `before`, `after`. |
| `play.board.endTurn` | `"click"` | End of turn: `click` (the player clicks End turn every turn) or `auto` (the turn ends by itself when nothing is left to do). Also used for a visitor whose saved settings predate this choice. A game keeps the mode it started with. |
| `play.board.confirmActions` | `true` | Confirm before acting: a card dropped on the board asks before it acts. `false`: a drop that can mean only one thing happens at once (one that could mean more, such as Play or Go Solo, still asks which). Session confirmations (Concede, Exit, deleting a save, claiming a win on time) always ask. Also used for a visitor whose saved settings predate this choice. |
| `play.board.coach` | `true` | Coach: the coach is on in games against the bot (suggested move, reason, warnings, move grades). `false`: it starts off, and each visitor can turn it on in the board's Settings or on the Play setup screen. With the `coach` feature off there is no coach and no switch, whatever this says. Also used for a visitor whose saved settings predate this choice. |
| `play.board.panelPosition` | `"right"` | Side panel: `right`, `left`, `bottom`, `hidden`. |
| (rule) | | A visitor's own saved board settings always win over `play.board`. |
| (rule) | | Motion is not set here: each visitor's Motion setting follows their device's reduced-motion choice until they change it. The board settings' look presets (Settings dialog) are fixed in `src/lib/boardSettings.ts`. |
| `decks.hidden` | `[]` | Built-in deck files hidden for everyone by default. A visitor can still show them ("Show hidden") and unhide one for themselves; that choice is kept in their browser. Hidden decks stay reachable by link and in events. |
| `decks.sources` | all nine | The deck sources the gallery shows: `meta`, `guide`, `nc`, `ladder`, `shared` (lists players shared, imported by link), `bred`, `mine`, `tuned`, `lab`. At least one. |
| `decks.defaultSort` | `"rating"` | The gallery's sort on a first visit: `rating`, `name`, `newest`, `games`, `choom`, `meta`, `cost`. |
| `maintenance.on` | `false` | Every page shows only the maintenance notice (`#/admin` stays open). |
| `maintenance.message` | "The site is down for maintenance. Please check back soon." | The notice. Line breaks are kept. Max 1000. |
| `maintenance.allowPlay` | `true` | Play against the bot stays open during maintenance. |
| `multiplayer.iceServers` | `["stun:stun.l.google.com:19302"]` | STUN servers for online games' direct connections: they tell each browser its public internet address when a player makes a code, so players on different networks can connect. Each is `stun:` or `stuns:` with a host name and an optional port (TURN relays go in `multiplayer.turnServers`); at most 5. A private connection asks no STUN server. A direct connection shares each player's internet address with the other player and with these servers, and the invite and reply codes carry it too (only a locked code hides it from people who see the code without the phrase); the lobby says all of this before a code is made and, under each code, what that code shows. An empty list `[]` means same-network play only (the codes then carry the local network address, and no STUN server is asked). There is no signalling server: the players pass the codes themselves. Multi-day games against a person share no network address at all. |
| `multiplayer.turnTimer` | `0` | The turn timer a host's lobby starts on, in seconds per decision: `0` (off), `30`, `60`, `90`, `120` or `300`. The host can change it per game. |
| `multiplayer.lockCodes` | `true` | Invite and reply codes start locked with a phrase: online play (the live link) and multi-day games against a person. The host gets four generated words (editable; a phrase needs at least four words and 16 characters, three of them different) to send by another route; the guest types it once and its reply is locked with the same key. Without the phrase a locked code shows nothing (PBKDF2-SHA-256, 600,000 rounds, then AES-256-GCM). The other player still learns your address on a direct connection. `false`: codes start unlocked; either way the host can switch per game. |
| `multiplayer.turnServers` | `[]` | TURN relays for **Private connection** in the Play online lobby: both players' browsers are told to use only the relay (`iceTransportPolicy: 'relay'`), both codes carry only the relay's address and are marked private (an older copy of the site refuses them rather than connecting directly), and the host refuses a reply that names any other address. The other player then sees only the relay's address; **the relay's operator sees both players' addresses** (not the game: the link is encrypted). Each entry is `{ "urls": ["turns:turn.example.com:5349"], "username": "…", "credential": "…" }`: `turn:` or `turns:` addresses only (a host name or IPv4, optional port, optional `?transport=udp` or `tcp`; at most 4 per relay, 200 characters each), username at most 256 and credential at most 512 characters; at most 3 relays. **Credentials written here are public**: `site-config.json` is a public file, so anyone can read them and use the relay, at your cost. Use `turnCredentialsUrl` for short-lived credentials when you can (the list is then only a fallback, and can be left without credentials). Empty (and no `turnCredentialsUrl`): the lobby shows Private connection as unavailable, says why and points to multi-day games, and never connects directly in its place. When a relay is set, Private connection is the host's first choice and Direct is an explicit choice that says what it shares; a guest on such a site must tick "Connect directly" to answer a direct invite. |
| `multiplayer.turnCredentialsUrl` | `""` | An endpoint you run (`https://`; `http://` only on `localhost`) that hands out short-lived TURN credentials. It is asked only when a player makes a private code: `GET`, no cookies, no referrer, no redirects, 5 s at most; the answer must be JSON of at most 20,000 characters: `{ "iceServers": [ { "urls": ["turns:turn.example.com:5349"], "username": "1767225600:nct", "credential": "…" } ], "ttl": 3600 }` (`iceServers` may be one object; `stun:` addresses in it are skipped; every server needs a username and credential; `ttl` in seconds is optional). With a TURN server that supports the "TURN REST API" scheme, the username is `<expiry unix time>:<anything>` and the credential base64(HMAC-SHA-1(shared secret, username)); the shared secret stays on the endpoint. A wrong or failed answer falls back to `turnServers` (the player is told) or, without them, makes no code at all. This needs a server (a small serverless function is enough). |
| `multiplayer.relayUrl` | `""` | A relay server that follows docs/RELAY_PROTOCOL.md (`wss://`; `ws://` only on `localhost`). Set: **Through the relay server** appears first in the lobby and is the host's first choice; the invite is a room on the relay plus its key (no address, nothing to send back), the game is encrypted end to end, neither player sees the other's address, and the relay's operator sees both addresses and the size and timing of frames, not the game. Empty: nothing about it is shown. |
| `multiDay.minDays` | `3` | The shortest multi-day game offered, in whole days (1–60). |
| `multiDay.maxDays` | `20` | The longest, in whole days (1–60). Shorter than `minDays`: both fall back to the defaults. |
| `multiDay.defaultDays` | `7` | The length picked at first. Outside `minDays`–`maxDays`: the nearest allowed value. |
| `multiDay.maxOngoing` | `8` | How many ongoing multi-day games (bot and person together) one browser keeps (1–20). A new one is refused at the cap. |
| `automation.series` | `true` | The rating series ([SERIES.md](SERIES.md)): a scheduled GitHub Actions job plays Hard-bot games, the decks with the widest rating ranges first, until every library deck's 90% range is at most `automation.width`, and commits the ratings. Read by the job from the committed file at its next scheduled run (a preview changes nothing); it runs on GitHub's free minutes for a public repository. |
| `automation.arrivals` | `true` | With the series off: a deck with no game on its current list (new, or edited) is played until its range is as narrow as the widest of the other decks. With the series on it is part of the series. |
| `automation.width` | `4` | The half-width, in points, the series stops at (3–8, at most one decimal; the editor offers half points). 4: a Sim-tier letter is then right or one band off. Below 4 the site search outgrows its first-search budget (286.2 of 300 kB measured at ±3.83, about 329 kB estimated at ±3), so the build fails until that budget is raised. |
| `automation.maxGamesPerRun` | `12000` | A run stops at this many games, or at its time budget, and the next run carries on (300–50,000: one chunk of games at least; above 50,000 the run's 4 hours on a 4 vCPU runner bind first). |
| `automation.matchups` | `true` | The matchup block (since 2026-11-24; [SERIES.md](SERIES.md) "The matchup block"): with the series on, once every range is within the width, the series goes on with the pairs among the `matchupDecks` best-rated decks until each pair has `matchupGames` games, the two decks going first equally often. The decks are chosen by rating from recorded games only. From the ratings of 2026-11-24 the first block is about 11,400 games: one run at the default cap. |
| `automation.matchupDecks` | `16` | The block's decks: the top this many by rating (4–24; 16 decks are 120 pairs). |
| `automation.matchupGames` | `100` | Games a pair of the block (20–200). At 100 a pair's own record has a standard error of 5 points, about the size of the matchup effects the review of 2026-11-24 measured (4.4 to 4.8 points). |
| `automation.deckImport` | `true` | The weekly deck-finding job ([DECK_IMPORT.md](DECK_IMPORT.md) "New tournament decks, weekly"; `.github/workflows/deck-import.yml`): it reads cyberpunk-tcg-sim.online's public tournament reports and choom.gg's tournament pages, and adds the new, legal top-8 lists of events with at least 16 players to the library (at most 16 a run, each credited and linked). Off: the job stops, green, before any request to either site. Read from the committed file at its next scheduled run (a preview changes nothing). |

The committed file need not name the `automation` section: a missing key takes its default. The scheduled job reads it
with `npx tsx scripts/automation-switch.ts automation.series` (or `--json` for the whole section) and
`npx tsx scripts/series.ts status --json`; the deck-finding job with
`npx tsx scripts/automation-switch.ts automation.deckImport`.

`npm run check:data` also fails when `home.featuredDeck` or a `decks.hidden` entry is not a library deck, or
`home.featuredEvent` is not a recorded event.
