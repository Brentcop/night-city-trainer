// The decks a visitor starts from (the owner's "Yes, build and push", 2026-12-14, to the plan that a first-time visitor
// starts with the Chicago winner against the runner-up and every deck picker lists the Chicago top 8 first): the lists
// of the Chicago Edgerunner Open Regional's top 8, in placing order. A new game on Play, a multi-day game and an online
// game take the first one not hidden in this browser (the bot's deck on Play the next one), and every deck picker lists
// them first, in a group of their own (src/ui/components/DeckPicker.tsx). A deck asked for by a link (?d=, ?o=) still
// wins.
import { eorChicagoPlace } from './importedOrigin';
import type { LibraryDeck } from './library';

/** How many of the Chicago EOR's placings the pickers list first. */
const START_PLACES = 8;

/** The label of the pickers' first group. */
export const START_GROUP = 'Chicago EOR top 8';

/** The library's lists of the Chicago EOR's top 8, best placing first (a list that placed twice counts at its best). */
export function startDecks<D extends Pick<LibraryDeck, 'file' | 'prov'>>(lib: readonly D[]): D[] {
  return lib
    .map((d) => ({ d, place: eorChicagoPlace(d.prov) }))
    .filter((x): x is { d: D; place: number } => x.place !== null && x.place <= START_PLACES)
    .sort((a, b) => a.place - b.place || a.d.file.localeCompare(b.d.file))
    .map((x) => x.d);
}
