# Card mentions: the detail, moved from CLAUDE.md on 2026-12-07

## Card mentions

- **Card mentions:** a card named in UI text shows the card on hover or focus and opens the card dialog on click or tap. The matcher is `src/lib/cardMentions.ts` (pure: full names, unambiguous short forms of 4+ letters, capitals as in the name, whole words, `skip` strings); the components are `MentionText` / `CardMention` in `src/ui/components/CardMention.tsx` (passive span inside a button or link, `MentionRoving` + `rovingProps` for a long log, one `CardDialogHost` in App); the name index and preview load lazily (`mentionRuntime.tsx`), plain text until then. Link by id (`<CardMention id>`) where the data has the card id; match names only in free text, never in players' own text (chat, deck and player names).
