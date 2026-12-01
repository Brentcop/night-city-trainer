// A Chooms sealed team's packs and the cards its three players left out (docs/CHOOMS.md). Loaded when a team is opened in the
// teams' panel: it brings the packs and the deck builder.
import { useMemo } from 'react';
import { poolIds } from '../../../lib/sealedPools';
import { reopenTeam, teamCards } from '../../../lib/teamSealed';
import type { TeamBlock } from '../../../lib/teamRecord';
import { known, Unused } from '../sealed/parts';
import { ContentsLine, Pack } from '../sealed/Packs';
import type { TeamPanelEvent } from './TeamPanel';

export default function TeamPool({ ev, b, team }: { ev: TeamPanelEvent; b: TeamBlock; team: string }) {
  const again = useMemo(() => reopenTeam(ev, team), [ev, team]);
  const played = b.teams[team]!.flatMap((p) => [...ev.decks[p]!.legends, ...ev.decks[p]!.main]);
  return (
    <>
      <Unused opened={known(again.pool ? poolIds(again.pool) : teamCards(ev, b, team))} played={played} />
      {again.pool ? (
        <section aria-label={`${team}’s packs`}>
          <h4 className="dp-section-title">Packs as opened</h4>
          <ContentsLine format="chooms-sealed" />
          <details>
            <summary className="small">The team’s {again.pool.packs.length} packs</summary>
            <ul className="small sealed-packs">
              {again.pool.packs.map((x) => (
                <Pack key={x.n} pack={x} />
              ))}
            </ul>
          </details>
        </section>
      ) : (
        <p className="small muted">The packs: {again.why.charAt(0).toLowerCase() + again.why.slice(1)}</p>
      )}
    </>
  );
}
