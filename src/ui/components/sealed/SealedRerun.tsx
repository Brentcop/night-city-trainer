// "▶ Run this event again" for a recorded sealed event (#/tournaments). Apart from RerunEvent because only the sealed code
// knows the versions of the pack contents and of the deck builder here; loaded only for a sealed event.
import { useMemo } from 'react';
import { PACK_CONTENTS } from '../../../content/sealed/packContents';
import { buildVersion } from '../../../lib/sealedBuild';
import { CURRENT_SIM_VERSION } from '../../../lib/playedRecord';
import { sealedRerun, type RecordedEvent } from '../../eventRerun';
import { BOT_KEYS, RerunLine } from '../RerunEvent';

export default function SealedRerun({ event }: { event: RecordedEvent }) {
  const r = useMemo(() => sealedRerun(event, { bots: BOT_KEYS, simVersion: CURRENT_SIM_VERSION, now: { contents: PACK_CONTENTS.version, builder: buildVersion() } }), [event]);
  return <RerunLine r={r} />;
}
