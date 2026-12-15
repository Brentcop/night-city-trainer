# UI copy

The owner asked on 2026-12-15 for "a more streamlined interface with less overly wordy descriptions everywhere". These
rules apply to every visible string on the site. Most visits are on a phone, so design for a 390 px wide screen first.

## Rules

1. **Page intro:** one sentence of at most about 15 words, or none when the title says it all.
2. **Numbers first.** Show `76.5% ±1.4`, not `76.5% ±1.4 expected vs the library (older simulator)`. The full meaning
   goes in the label's `title` (a tooltip), in an `ⓘ` toggle or in the Glossary, and stays in accessible names.
3. **Say a caveat once.** Show a caveat such as an older simulator, a small sample or a stale pick once per page or
   section, as a short badge or one line. Don't repeat it on every tile or row.
4. **Labels:** 1–3 words. Buttons: a verb and a noun ("Practice", "See results"). No "Click here".
5. **No repeats.** Drop text that restates what the screen already shows, such as the Legends' colours spelled out
   beside the colour pill, or a deck name repeated in its own subtitle.
6. **Detail on demand.** Method notes, data timelines and long "why" text go behind a collapsed `<details>` or into the
   page's doc, not in the first screen. A page intro's detail goes in `PageHead`'s `more` prop
   (`src/ui/components/PageHead.tsx`): a "More…" toggle under the one-line intro, at every width. A head with `more` is
   never cut on a phone; one without it is cut at three lines, with "More…" when the text runs over.
7. **Honest, not hidden.** Shortening never drops what a figure needs to be read right. Keep the range, the
   bot / simulator version and "could not tell" where a decision rests on them, in short form ("v14", "±1.4", "can't
   tell").
8. **Plain words.** Prefer "win rate" over "expected win rate against the library, 90% range"; the long form goes in
   the tooltip.
9. **Tables on a phone.** Under 600 px a wide table becomes stacked blocks: give it the class `stack-rows`
   (`src/ui/styles.css`) and each secondary cell a `data-label`, which is shown before its value. Drop decoration that
   repeats the row (the Power ratings table hides its Legend chips there), never a number.

## Short forms

| Long | Short |
|---|---|
| expected vs the library (older simulator) | vs library · v14 (badge once) |
| Power rating: expected win rate against the library | Power |
| 90% range 75.1–77.9 | ±1.4 |
| Statistically tied / could not tell | Can't tell |
| Imported from cyberpunk-tcg-sim.online (placed 2nd) | Sim site · 2nd |
| Legends Red 2, Green 1 · Main deck Red 26, Green 14 | (the colour pill already says it) |
