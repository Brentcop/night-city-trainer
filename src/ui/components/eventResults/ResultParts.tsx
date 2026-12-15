// Pieces the event results share between Home's results hero and the results page (#/results): the colour pill, a
// place's record and its Power. Small (Home is in the entry chunk); the page's own blocks are in pages/Results.tsx.
import '../../results.css';
import type { LibraryDeck } from '../../../lib/library';
import { COLOR_NAMES, type ColorKey } from '../../../lib/colorSplit';
import { parseRecord, type ResultRow } from '../../../lib/eventResults';
import { leadPct, leadTitle } from '../../../lib/deckLead';
import { leadOf, RATED_FIELD } from '../TierBadges';

const isKey = (c: string): c is ColorKey => c === 'R' || c === 'B' || c === 'G' || c === 'Y';

/** A colour pill ("RGG") with a dot per letter; the colours' words are its title and accessible name. */
export function Pill({ pill }: { pill: string }) {
  const words = [...pill].map((c) => (isKey(c) ? COLOR_NAMES[c] : c)).join(', ');
  return (
    <span className="tag res-pill" title={words} aria-label={`Colours ${words}`}>
      <span className="pips" aria-hidden="true">
        {[...pill].map((c, i) => (
          <span key={i} className={`dot ${isKey(c) ? COLOR_NAMES[c] : ''}`} />
        ))}
      </span>
      <span aria-hidden="true">{pill}</span>
    </span>
  );
}

/** "13-1-1": the match record, with games and points in its title. */
export function Record({ row }: { row: ResultRow }) {
  const m = parseRecord(row.matches);
  const g = parseRecord(row.games);
  const title = [
    m ? `Matches: ${m.w} won, ${m.l} lost, ${m.d} drawn` : `Matches ${row.matches}`,
    g ? `games: ${g.w} won, ${g.l} lost, ${g.d} drawn` : `games ${row.games}`,
    `${row.points} match points`,
  ].join('; ');
  return (
    <span className="res-rec num" title={title}>
      {row.matches}
    </span>
  );
}

/** A deck's Power, small, when it has one; nothing otherwise. */
export function PowerMark({ d }: { d: LibraryDeck | undefined }) {
  const lead = d ? leadOf(d) : null;
  if (!lead) return null;
  return (
    <span className="res-power" title={leadTitle(lead, RATED_FIELD)}>
      Power {leadPct(lead.v)}
    </span>
  );
}

/** The library decks by file. */
export const byFile = (lib: readonly LibraryDeck[]): Map<string, LibraryDeck> => new Map(lib.map((d) => [d.file, d] as const));

/** "#/play?d=<file>" */
export const playHref = (file: string): string => `#/play?d=${encodeURIComponent(file)}`;
