# Generated data in git (2026-12-07)

Finding 9 of `docs/REVIEW_2026-12-07-code.md`: the repository's tracked data grows by megabytes a week. The owner asked us to act on it. This page measures what is tracked, says what stays and why, records what was changed on 2026-12-07, and lists the rest for the owner.

## Measured (origin/main at 6c47cc0, 2026-12-07)

- **Working tree:** 2,112 tracked files, 109.5 MB. Code, tests and docs are about 12 MB of it; the rest is data.
- **History:** the objects reachable from `main` take 41.8 MB on disk in the pack. A depth-1 checkout (what `pages.yml` fetches) is about 15.4 MB compressed.
- **Growth of the pack, by week** (MB on disk, each object counted in the week it first appeared on `main`):

| Week of | Code and docs | Evidence | Rating runs | reports/ | Other data | Total |
|---|---:|---:|---:|---:|---:|---:|
| 2026-11-09 | 2.31 | 0.28 | 0.00 | 2.25 | 2.72 | 7.56 |
| 2026-11-16 | 1.11 | 1.04 | 0.10 | 0.11 | 0.51 | 2.86 |
| 2026-11-23 | 0.93 | 2.31 | 0.47 | 2.91 | 3.13 | 9.75 |
| 2026-11-30 | 1.88 | 8.75 | 0.38 | 3.66 | 3.82 | 18.49 |

So the working tree is dominated by rating runs and reports, but the history is dominated by **evidence rewrites**: `public/data/evidence/` has had 2,773 file versions on `main` (12.8 MB in the pack), because every new rating changes every deck's file. Rating runs are 24.6 MB in the tree and under 1 MB in the pack: each is written once and compresses about 25 to 1.

## The large generated files

Size is in the working tree; "pack" is every version of the file on `main`, on disk. "Commits" counts the commits on `main` that changed it.

| File or folder | Size | Pack (versions) | Commits | Read by | Can it be rebuilt? |
|---|---:|---:|---:|---|---|
| `data/series/run-*.json` (15) | 24.6 MB | 0.95 MB (15) | 15, each file once | Node: ratings, h2h, evidence, kb (upset pool), forecast backtest, `check:data`, the series workflow. Not served. | Only by replaying every game from its seed (Hard: about 25 minutes per 10,000 games on GitHub's machine). Recorded games are evidence: kept. |
| `public/data/evidence/` (159) | 18.25 MB | 12.8 MB (2,773) | 42; most deck files 32 to 33 | Site at runtime (Evidence page, a deck's file when shown); kb (finding records, the site search's late group); `check:data`; the series and deck-import workflows commit it | Yes, from tracked files only, deterministic: `npm run evidence`, 22 s |
| `reports/decisions-latest.json` | 11.47 MB | 3.87 MB (8) | 8 | Node: evidence, kb, forge, the slice builder, 5 tests | **Removed on 2026-12-07** (below): it was the site slices again, pretty-printed |
| `public/data/decisions/` (122) + `decisions.json` | 6.83 MB | 4.92 MB (273) | 9 | Site at runtime (Card stats → Decisions); since 2026-12-07 also every Node reader of the decision report | Only by playing: 59,048 Hard games, 81 minutes on 14 threads |
| `reports/analysis-latest.json` | 5.01 MB | 1.13 MB (6) | 12 | One test (`insights-wording`) | Only by playing (the same run) |
| `reports/synergies-latest.json` | 3.92 MB | 2.10 MB (10) | 10 | Nothing (the site copy `public/data/synergies.json` is read instead) | Only by playing (the same run) |
| `public/data/synergies.json` | 1.93 MB | 1.03 MB (10) | 10 | Site at runtime; evidence, kb, the lift slice | Only by playing; it is the report above, rounded to 4 decimals |
| `reports/*-latest.md` (analysis, decisions, synergies) | 2.61 MB | 0.70 MB | 8 to 11 | People | Written beside the JSON by the same run |
| `public/tournaments/event-*.json` (31) | 9.6 MB | 1.14 MB (79) | 16 | Site at runtime (Tournaments, Watch); ratings, h2h, evidence, kb, forecast, `check:data`, replay tests | Only by replaying the event (hours each for a full field on Hard). Recorded games: kept. |
| `src/data/analysis.json` | 0.96 MB | 0.41 MB (6) | 12 | Node: the slice builder, evidence, kb, the card table | Only by playing (the same run) |
| `src/data/ratings.json` | 0.10 MB | small | 36 | Site (Home and every tile), Node | Yes: `scripts/ratings.ts`, 24 s, deterministic |
| `public/data/h2h.json` | 0.14 MB | 0.35 MB (33) | 33 | Site, Node | Yes: `scripts/build-h2h.ts`, 18 s, deterministic |
| `reports/kb-eval-latest.json` | 0.63 MB | 0.15 MB (29) | 35 | `npm run kb:eval` (comparisons) | Yes: `npm run kb:eval -- --out`, minutes |
| `data/ledger/` (12) | 0.8 MB | small | 3, append-only | Forge, optimizer, season (priors), evidence, `npm run ledger`, `check:data` | No: held-out games. Kept. |
| `data/events/archive/` (20) | 3.0 MB | 0.21 MB | 1 | A few replay tests | No. Kept. |

## Policy

1. **Recorded games stay tracked, whole.** Events (`public/tournaments/`, `data/events/archive/`), rating runs (`data/series/`) and the change ledger (`data/ledger/`) are the evidence every rating and finding is fitted on. They are never deleted and never rewritten. A smaller *form* for new files is fine (an optional field left out, or a schema bump that every reader takes), as long as old files stay readable.
2. **Measurements that cost games to make stay tracked once.** The site and the Node tools must read the same stored copy, so a measurement is stored one time, in the form the site serves. A second copy of the same numbers is not tracked.
3. **What can be rebuilt from tracked files in seconds is tracked only because the site serves it or a scheduled job commits it.** Today that is the evidence, ratings, h2h, the slices and the card table: they are tracked, `check:data` fails when any differs from its rebuild, and their rebuild writes only files whose bytes changed (already true of every one of them; git stores an unchanged file once).
4. **Node-only reports are written compact.** The `.md` beside each is the copy people read.
5. **No history is rewritten by an agent**, and no force-push. That is the owner's decision alone (below).

## Done on 2026-12-07

- **The decision report is stored once.** `reports/decisions-latest.json` (11.47 MB, pretty-printed) was the site's slices again: the index `public/data/decisions.json` plus one part per deck in `public/data/decisions/`, with only the bot's calibration (3 kB) missing. The calibration now rides in the index, and the whole report is put together from the index and its parts (`assembleDecisionReport` in `src/lib/telemetrySlices.ts`, `readDecisionReport` in `scripts/decision-report.ts`). Put together, it is the old file byte for byte (checked before the file was removed: `JSON.stringify(report, null, 1)` of the assembled report equals the stored text, 11,473,625 characters; `tests/telemetry-slices.test.tsx` holds the round trip). Every reader takes it from there: the evidence builder, the kb (`loadStats`, and its input hash now covers the parts), the forge's sell tags, the slice builder and `check:data`, and the tests. A whole-field `sim analyze --decisions` writes the slices from the report it made and no longer writes the JSON file (`analyzeOutputs` in `scripts/sim-flags.ts`); a focused (`--deck`) or `--out` run still writes the whole report as one file. The path is in `.gitignore`. The evidence's card rows now cite the file the number is in (`public/data/decisions/<listId>.json`, `cards[k].modes`) instead of the removed file; finding ids do not depend on sources, so no id moved. Saving: **11.47 MB of the working tree**, and every later whole-library run adds about 0.5 MB less to the pack. No game, no figure and no page changed.
- **The two other whole reports are written compact.** `sim analyze` writes `reports/analysis-latest.json` and `reports/synergies-latest.json` without indentation. The files on `main` are left as they are; the next whole-library run writes them compact: **about 2.8 MB less** (5.01 to 3.60 and 3.92 to 2.50 MB).
- **`.gitattributes` marks generated data** (`linguist-generated`), so GitHub folds those files in a pull request's diff and leaves them out of the language count. Git itself is unchanged.

After these, the working tree is about 98 MB.

## The plan, in order

1. **Rating runs in a smaller form (schema 2).** Every match repeats both decks' full names three times (`a`, `b`, `winner`): 1.65 MB of run 13's 3.3 MB of rounds. A schema 2 run that names decks by their index in its `decks` table, and leaves out `winner` (it is the score), would be about half the size; old runs stay schema 1 and are read as now. It touches every reader of a run (37 files, the series workflow and its tests among them), so it is its own pull request, with `check:data` reading both schemas and a test that a schema 2 run gives the same games to every reader. Saving: about 12 MB of today's tree and 3 MB a week; nothing in the pack (runs already compress 25 to 1). No game changes. A gzipped run file would save more of the tree (24.6 to about 1 MB) and cost the pack nothing, but it is binary in git and every tool would need to unzip it: weighed against schema 2, schema 2 is preferred.
2. **The scheduled jobs' clones.** The `finalize` and `push` jobs of `series.yml` and `deck-import.yml` check out with `fetch-depth: 0`, the whole 42 MB history, up to six times a run. A shallower fetch that still holds `main`'s tip and the bundle's base would do; it needs `tests/series-finalize.test.ts` and `tests/deck-import-job.test.ts` to cover it first.
3. **The evidence files' redundant fields.** In the 123 deck files, `subject` (the deck's name and file again in every finding) is 3.75 MB, `claim` 1.95 MB and `sources` 1.82 MB of 17.8 MB. Shorter findings would cut the served files and the tree by about a third, but the changing numbers, not these strings, are what the pack stores at each rebuild, so it would not slow the history's growth much. Only with the evidence schema's readers (the Evidence page, the kb, `check:data`) changed together.

## For the owner

Each of these removes data from the repository or changes what the history keeps, so none was done.

- **Build the evidence at deploy instead of tracking it.** It is rebuilt from tracked files in 22 s and is byte-identical every time. Untracked, it would save **18.25 MB of the working tree** and stop the history's largest growth (**12.8 MB so far, 8.75 MB in the last full week**; about 0.6 MB each time ratings change). The cost: `pages.yml` runs `npm run evidence` before the build, the series and deck-import workflows stop committing `public/data/evidence/` (their path rules and tests change), the kb and the tests build it first, and an agent's checkout has no evidence until it runs the command. A middle way, keeping it tracked: rebuild and commit it once a day instead of with every run.
- **Stop tracking the two Node-only whole reports.** `reports/synergies-latest.json` (3.92 MB) has no reader; `reports/analysis-latest.json` (5.01 MB) is read by one test. Both are run outputs that only a new run can make, and the site copies are trimmed (rates to 4 or 5 decimals, the analysis' card list cut at 40 and matchups under 10 games left out), so untracking them loses that precision and those rows for good. Saving: **8.9 MB of the tree** (6.1 MB once compact), and about 1.6 MB of pack per whole-library run.
- **Rewrite history to drop old versions of generated files.** Removing every version but the current one of `public/data/evidence/`, the decision report and the synergy and analysis reports from history would take the pack from 41.8 MB to roughly **20 MB**. Every clone and worktree would have to be made again, open pull requests would need rebasing, and the old commits' data would be gone from the repository. Not recommended unless clone time becomes a problem; the steps above slow the growth without it.
