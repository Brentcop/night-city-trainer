// The deck profile's "Synergies in this list" block: the packages of the synergy catalogue (src/content/synergies) the
// list holds, with copies per role, whether the list is built around each, the odds of holding the needed pieces by
// turns 2, 4 and 6, and, when public/data/synergies.json has measured this exact list, how often each package came
// online and the win rates online versus never online (association, not value).
import { useId, useMemo } from 'react';
import { CARD_BY_ID, cardLabel } from '../../engine/cards';
import { listFingerprint } from '../../engine/deck';
import type { DeckList } from '../../engine/types';
import { ODDS_ROUNDS, synergiesIn, type ListSynergy } from '../../content/synergies';
import type { SynergyRow } from '../../analysis/synergies';
import { pct, useSynergyReport, type SynergyLoaded } from '../synergyReport';
import { stampOf, stampOld, type DataStamp } from '../../lib/dataStamp';
import { StampLine } from './DataStamp';
import { SliceCell } from './DecisionStats';
import { RateCell, roleText } from './SynergyStats';
import { CardMention, MentionText } from './CardMention';

const name = (id: string) => (CARD_BY_ID[id] ? cardLabel(CARD_BY_ID[id]) : id);

/** How the odds are worked out, under the block's ⓘ. */
const ODDS_HELP = `Packages from the synergy catalogue (drafts, being checked by the owner). Odds: the chance of holding the needed pieces by your own turn ${ODDS_ROUNDS.join(', ')} from the opening 6 and one draw a turn, with Legends counted as held.`;

function Measured({ row, report }: { row: SynergyRow | undefined; report: boolean }) {
  if (!row) return <span className="muted small">{report ? 'not measured for this list' : '—'}</span>;
  return (
    <span className="small">
      online in <RateCell r={row.onlineRate} />
      {row.medianRound !== null && <> (median turn {row.medianRound})</>} · won <SliceCell s={row.online} /> when online, <SliceCell s={row.never} /> when never
    </span>
  );
}

/** Where the synergy report's measurements come from (null until it has loaded). */
export const synergyStamp = (loaded: SynergyLoaded): DataStamp | null => (loaded.state === 'ready' ? stampOf(loaded.report.manifest) : null);

/** A list's measured packages from a report of an older simulator, for the page's History block (null: nothing measured). */
export function oldSynergyRows(deck: Pick<DeckList, 'legends' | 'main'>, loaded: SynergyLoaded): React.ReactNode {
  if (loaded.state !== 'ready') return null;
  const measured = loaded.report.decks.find((x) => x.listId === listFingerprint(deck));
  const rows = measured ? synergiesIn(deck).filter((x) => measured.synergies.some((s) => s.id === x.synergy.id)) : [];
  if (!rows.length) return null;
  return (
    <ul className="small">
      {rows.map((x) => (
        <li key={x.synergy.id}>
          {x.synergy.name}: <Measured row={measured!.synergies.find((s) => s.id === x.synergy.id)} report />
        </li>
      ))}
    </ul>
  );
}

/** `loaded`: the synergy report, handed in (the deck page); otherwise loaded here. An older report's figures are left out. */
export function DeckSynergies({ deck, named = [], loaded: given }: { deck: Pick<DeckList, 'legends' | 'main'>; named?: readonly string[]; loaded?: SynergyLoaded }) {
  const headingId = useId();
  const found: ListSynergy[] = useMemo(() => synergiesIn(deck), [deck]);
  const listId = useMemo(() => listFingerprint(deck), [deck]);
  const own = useSynergyReport();
  const loaded = given ?? own;
  const from = synergyStamp(loaded);
  const old = !!from && stampOld(from);
  const measured = loaded.state === 'ready' && !old ? loaded.report.decks.find((d) => d.listId === listId) : undefined;
  if (!found.length) return null;
  return (
    <section className="panel dp-synergies" aria-labelledby={headingId}>
      <h2 id={headingId} className="dp-section-title rule-head">
        Synergies in this list
      </h2>
      <p className="dp-caption">
        Packages this list holds pieces for
        {measured ? ` · measured in ${measured.games} bot games (association, not value)` : old ? ' · older measurements under History' : loaded.state === 'ready' ? ' · not measured for this list' : ''}
        {loaded.state === 'ready' && !loaded.current && ' · report from an earlier catalogue'}
      </p>
      <details className="dp-info small">
        <summary>ⓘ How the odds work</summary>
        <p className="dp-caption">{ODDS_HELP}</p>
      </details>
      {measured && <StampLine s={from} />}
      {/* phones (under 600 px, styles.css): each package is a stacked block, each figure under its column's name */}
      <div className="scroll-x">
        <table className="small stack-rows">
          <thead>
            <tr>
              <th scope="col">Package</th>
              <th scope="col">Pieces in the list</th>
              <th scope="col">Odds by turn {ODDS_ROUNDS.join(' / ')}</th>
              <th scope="col">Measured</th>
            </tr>
          </thead>
          <tbody>
            {found.map((x) => (
              <tr key={x.synergy.id}>
                <th scope="row" style={{ fontWeight: 'normal' }} title={`${x.synergy.description} Online: ${x.synergy.onlineText}`}>
                  <b>
                    <MentionText text={x.synergy.name} />
                  </b>
                  {x.builtAround && <span className="tag" style={{ marginLeft: 6 }}>built around</span>}
                  {named.includes(x.synergy.id) && <span className="tag" style={{ marginLeft: 6 }}>in the game plan</span>}
                  {x.synergy.dormant && (
                    <span className="tag" style={{ marginLeft: 6 }} title={x.synergy.dormant.reason}>
                      dormant
                    </span>
                  )}
                  <div className="muted small">{x.synergy.bond === 'requires' ? 'pieces need each other' : 'pieces help each other'}</div>
                </th>
                <td data-label="Pieces">
                  {roleText(x.copies)}
                  <div className="muted small">
                    {/* members are known by id: linked by id */}
                    {x.cards.slice(0, 6).map((c, k) => (
                      <span key={c.id}>
                        {k > 0 && ', '}
                        {c.copies}× <CardMention id={c.id}>{name(c.id)}</CardMention>
                      </span>
                    ))}
                    {x.cards.length > 6 && `, +${x.cards.length - 6} more`}
                  </div>
                </td>
                <td className="num" data-label={`Odds by turn ${ODDS_ROUNDS.join(' / ')}`}>
                  {x.odds.map((o) => pct(o.p)).join(' / ')}
                </td>
                <td data-label="Measured">
                  <Measured row={measured?.synergies.find((s) => s.id === x.synergy.id)} report={loaded.state === 'ready' && !old} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
