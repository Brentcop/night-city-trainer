// "▶ Run this event again" for a recorded Chooms event (#/tournaments): whether the decks and the captains' estimates here are
// the ones it was played with. Loaded only for a team event.
import { useEffect, useMemo, useState } from 'react';
import { CURRENT_SIM_VERSION } from '../../../lib/playedRecord';
import type { LibraryDeck } from '../../../lib/library';
import { pairEstimates, playersOf, readTeams, teamFormatOf } from '../../../lib/teamEvent';
import { teamRerun, type RecordedEvent, type TeamNow } from '../../eventRerun';
import { loadEstimates } from '../../teamData';
import { BOT_KEYS, RerunLine } from '../RerunEvent';

/** What a re-run would be played with here: constructed, the estimates now; sealed, the versions of the packs and the builder. */
async function nowFor(event: RecordedEvent): Promise<TeamNow> {
  if (teamFormatOf(event) === 'chooms-sealed') return (await import('./sealedNow')).sealedNow();
  const b = readTeams(event);
  const players = b ? playersOf(b).map((name) => ({ name, file: event.decks[name]?.file })) : [];
  return { pairs: pairEstimates(players, await loadEstimates()).pairs };
}

export default function TeamRerun({ event, lib }: { event: RecordedEvent; lib: readonly LibraryDeck[] }) {
  const [got, setGot] = useState<{ event: RecordedEvent; now: TeamNow } | null>(null);
  useEffect(() => {
    let live = true;
    void nowFor(event).then((now) => live && setGot({ event, now }));
    return () => {
      live = false;
    };
  }, [event]);
  const r = useMemo(() => (got?.event === event ? teamRerun(event, lib, { bots: BOT_KEYS, simVersion: CURRENT_SIM_VERSION, now: got.now }) : null), [got, event, lib]);
  return r && <RerunLine r={r} />;
}
