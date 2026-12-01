// The deck profile's evidence panel: the deck's findings counted by strength word, from the evidence index (fetched
// when the profile opens: src/ui/pages/DeckProfile.tsx), with a link to its evidence page. Shown only for a deck the index has.
import '../../evidence.css';
import type { EvidenceIndex } from '../../../lib/findings';
import { countsWords, DECK_PANEL_WORDS } from '../../../lib/findingWords';
import { deckEvidenceHref } from '../../../lib/evidenceView';
import { stamp, type DataStamp } from '../../../lib/dataStamp';
import { StampLine } from '../DataStamp';
import { CountChips } from './parts';

/** The panel for an index entry; `from`: where the current findings come from. */
export function DeckEvidenceSummary({ entry, from }: { entry: EvidenceIndex['decks'][number]; from?: DataStamp }) {
  return (
    <div className="panel ev-profile-panel">
      <h3 className="ev-h3 rule-head">{DECK_PANEL_WORDS.title}</h3>
      <StampLine s={from} />
      <p className="ev-intro">{countsWords(entry.counts, entry.findings)}</p>
      <CountChips counts={entry.counts} />
      <p className="small muted">
        {DECK_PANEL_WORDS.intro}
        {entry.stale > 0 && ` ${DECK_PANEL_WORDS.stale(entry.stale)}`}
      </p>
      <p>
        <a className="btn" href={deckEvidenceHref(entry.listId)}>
          {DECK_PANEL_WORDS.link}
        </a>
      </p>
    </div>
  );
}

/** Where the index's current findings come from: the pooled data's bot and last day, and the version it calls current. */
export const evidenceStamp = (ix: EvidenceIndex): DataStamp => stamp(ix.manifest?.bot?.level, ix.simVersion, ix.manifest?.createdAt);
