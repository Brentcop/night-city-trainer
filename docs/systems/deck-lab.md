# Deck Lab and tuned decks: the detail, moved from CLAUDE.md on 2026-12-07

## Deck Lab

- **Deck Lab** (`#/lab`, `src/lib/deckLab.ts`) tunes a submitted deck (browser forge) and breeds decks in the browser. The comparison with the original plays its common held-out block after every adoption, the first too (since 2026-11-24, REVIEW_2026-11-24 T4: from 2026-11-22 the first line reused the adopting confirmation's figure, which reads high because it crossed the boundary), so a run plays the original once and each adopted list once. Successive halving (`TuneOptions.screenRounds`, opt-in, no control) follows the forge's layout (`halvingRounds`: the rounds on a seed block of their own, each paired with its own baseline): one log entry per candidate (`swaps[].round`, `TuneLog.halving`), and only the last round nominates.

## Tuned decks

- **Tuned decks** (`#/tuned`, `src/ui/pages/TunedDecks.tsx`, logic in `src/lib/tunedDecks.ts`) lists the Lab's tuned decks saved in this browser from `StoredDeck.tuned`, with Export all / Import (`kind: 'nct-tuned-decks'`, schema 1; import skips lists already saved by `listFingerprint`) and the library's `// Forged` lines (`forgedBuiltins()`). A tuning or breeding result is kept by "Overwrite" or "Save as a copy" (ROADMAP2 §13 goal 1; `src/lib/labSave.ts`, `components/LabSaveChoice.tsx`): Overwrite only a deck saved in this browser (the tuned deck's source, a bred deck's saved parent), which keeps its name, place, `added` and `origin` and pushes the list it replaces onto `StoredDeck.history` (at most `HISTORY_KEEP` 5, `overwriteCustom`; "Put back" is `putBackCustom`); a copy gets a name no deck has (`copyName`); a built-in or pasted source gets only the copy, with the reason (`overwriteWhy`).
