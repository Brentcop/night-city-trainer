// What an event is played in: constructed (every event and rating run recorded so far) or one of the official sealed and
// team formats (docs/ROADMAP3.md wave 5; tournament rules D.1 and D.2.1 to D.2.4). Pure and small: deck pages read it.
//
//   - The key is `playFormat`, at the top of the event record: one shape for a recorded event file
//     (public/tournaments/event-N.json), its row in the index (src/data/tournaments.json) and a run in the browser
//     (TourneyEvent in src/lib/tournament.ts). It is set by RunOptions.playFormat and is absent on a constructed event, so
//     every event recorded before the key existed reads as constructed. It is not EventSetup.format (Swiss, round robin…),
//     which says how the pairings are made, and it has no second home: check:data fails one in `setup` or `config`.
//   - Every reader of a constructed statistic (ratings, head-to-heads, the evidence, upsets, the forecast, luck, finishes
//     and titles, "Your tournaments", the knowledge pack) asks `isConstructedEvent` and skips the rest. A Chooms event
//     with constructed decks is another format too: its games are best-of-one games of a team match.
//   - A key this code does not know, or one in the wrong place, is never constructed. check:data fails it.

/** The formats an event can carry; a constructed event carries none. */
export type PlayFormat = 'prerelease' | 'six-pack' | 'chroming-up' | 'chooms' | 'chooms-sealed';

export interface PlayFormatInfo {
  label: string;
  /** one line for a reader who does not know the format */
  line: string;
  /** decks are built from opened packs */
  sealed: boolean;
  /** players a side */
  teamSize: 1 | 3;
  /** the official tournament rules' section */
  rules: string;
}

export const PLAY_FORMATS: Readonly<Record<PlayFormat, PlayFormatInfo>> = {
  prerelease: { label: 'Pre-Release', line: 'Sealed: each player builds a deck from one Pre-Release kit.', sealed: true, teamSize: 1, rules: 'D.2.1' },
  'six-pack': { label: '6-Pack', line: 'Sealed: each player builds a deck from six booster packs.', sealed: true, teamSize: 1, rules: 'D.2.2' },
  'chroming-up': { label: 'Chroming Up', line: 'Sealed: six booster packs, and one more after each of the first two rounds.', sealed: true, teamSize: 1, rules: 'D.2.3' },
  chooms: { label: 'Chooms', line: 'Teams of three with constructed decks: three best-of-one games make a match.', sealed: false, teamSize: 3, rules: 'D.2.4' },
  'chooms-sealed': { label: 'Chooms sealed', line: 'Teams of three building from one shared pool of packs: three best-of-one games make a match.', sealed: true, teamSize: 3, rules: 'D.2.4' },
};

export const isPlayFormat = (x: unknown): x is PlayFormat => typeof x === 'string' && Object.hasOwn(PLAY_FORMATS, x);

/** The values of the key wherever an event record could carry it (its home first). */
function keysOf(e: object): unknown[] {
  const own = (x: unknown) => (x && typeof x === 'object' ? (x as { playFormat?: unknown }).playFormat : undefined);
  const r = e as { setup?: unknown; config?: unknown };
  return [own(e), own(r.setup), own(r.config)].filter((k) => k !== undefined && k !== 'constructed');
}

/**
 * Whether an event, an index row, a rating run or a saved run is a constructed one: the question every constructed
 * statistic asks. Reads its argument defensively (stored runs and files are untrusted): an unknown key is not constructed,
 * and neither is something that is not a record.
 */
export const isConstructedEvent = (e: unknown): boolean => !!e && typeof e === 'object' && keysOf(e).length === 0;

/** The event's format; 'unknown' for a key this code does not know (or two that disagree). */
export function eventFormat(e: unknown): 'constructed' | PlayFormat | 'unknown' {
  if (isConstructedEvent(e)) return 'constructed';
  const keys = e && typeof e === 'object' ? keysOf(e) : [];
  return isPlayFormat(keys[0]) && keys.every((k) => k === keys[0]) ? keys[0] : 'unknown';
}

/** The label of an event's format, or null for a constructed one. */
export function playFormatLabel(e: unknown): string | null {
  const f = eventFormat(e);
  return f === 'constructed' ? null : f === 'unknown' ? 'another format' : PLAY_FORMATS[f].label;
}

/** What an event's page says of a format its statistics leave out, or null for a constructed event. */
export function playFormatNote(e: unknown): string | null {
  const f = eventFormat(e);
  if (f === 'constructed') return null;
  return `${f === 'unknown' ? 'A format this version of the site does not know.' : PLAY_FORMATS[f].line} Its games and results count for no rating, head-to-head, title or other constructed statistic.`;
}

/** What is wrong with an event record's format key (check:data); empty for a constructed event without one. */
export function playFormatProblems(e: object): string[] {
  const out: string[] = [];
  const r = e as { playFormat?: unknown; setup?: unknown; config?: unknown };
  const own = r.playFormat;
  if (own === 'constructed') out.push('a constructed event carries no playFormat (leave it out)');
  else if (own !== undefined && !isPlayFormat(own)) out.push(`playFormat ${JSON.stringify(own)} is not a format this code knows (${Object.keys(PLAY_FORMATS).join(', ')})`);
  for (const where of ['setup', 'config'] as const) {
    const x = r[where];
    if (x && typeof x === 'object' && (x as { playFormat?: unknown }).playFormat !== undefined) out.push(`its ${where} carries a playFormat; the key's one home is the event itself`);
  }
  return out;
}
