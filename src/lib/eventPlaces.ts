// Which recorded events' places count: titles, top 8s (both kinds, src/lib/eventFacts.ts D6), finishes and Swiss
// records. One rule, read by the ratings' pool (scripts/event-pool.ts), a deck's finishes (src/lib/deckRecord.ts), the
// Tournaments page and the knowledge pack. Every event's games count for ratings and head-to-heads whatever this says.
//
// The owner's rule of 2026-12-04: a standard event counts, and so does a custom event that is custom only because it
// runs over two days (`EventSetup.day2`, src/lib/twoDay.ts) or its drawn field entered a list twice (src/lib/mixedField.ts
// `drawnFieldCustom`): their pairings and the cut's seeds are made by the rules, never by hand. A copy's places ("X #2")
// are its deck's, and when a deck has several entries in one event its best entry is its finish. An event whose format is
// not Swiss, or whose pairings or cut seeds were set by hand, or in which a person played, still does not count.
//
// Pure and light (no imports): the Tournaments page and the deck record read it in the browser. It reads a setup
// defensively, as src/lib/eventFormats.ts `isStandardSetup` and `isPlayedSetup` would (a setup with no format is Swiss,
// as src/lib/eventFacts.ts `roundStage` reads it).

/** What the rule reads of an event: a recorded event file, or a row of the events index (which carries no setup). */
export interface PlacesEvent {
  custom?: boolean;
  setup?: {
    format?: string;
    pairings?: Readonly<Record<number, readonly unknown[]>>;
    cutSeeds?: readonly string[];
    seats?: Readonly<Record<string, string>>;
  } | null;
  /** the events index's mark on a custom event whose places count (scripts/tournament-setup.ts eventIndexRow) */
  placesCount?: boolean;
}

/** Whether an event's places count for titles, top 8s, finishes and Swiss records (see the header). */
export function placesCount(ev: PlacesEvent): boolean {
  if (!ev.custom) return true;
  if (ev.placesCount === true) return true;
  const s = ev.setup;
  if (!s || (s.format ?? 'swiss') !== 'swiss') return false;
  if (Object.values(s.pairings ?? {}).some((p) => p.length > 0)) return false;
  if (s.cutSeeds?.length) return false;
  // a person's seat (src/lib/eventFormats.ts isPlayedSetup): such an event counts for no bot statistic
  if (s.seats && Object.values(s.seats).some((v) => v === 'you' || v === 'player')) return false;
  return true;
}

/** The words for an event whose places do not count (custom: another format, or arranged by hand). */
export const NOT_COUNTED_WORDS = 'another format, or pairings or seeds set by hand';
