// The versions of the packs and the deck builder here, for a Chooms sealed event's re-run (TeamRerun.tsx): apart, because they
// bring the sealed code.
import { PACK_CONTENTS } from '../../../content/sealed/packContents';
import { buildVersion } from '../../../lib/sealedBuild';
import { AVERAGE_TEAM_MAIN } from '../../../lib/teamSealed';
import type { TeamNow } from '../../eventRerun';

export const sealedNow = (): TeamNow => ({ contents: PACK_CONTENTS.version, builder: buildVersion(), main: AVERAGE_TEAM_MAIN });
