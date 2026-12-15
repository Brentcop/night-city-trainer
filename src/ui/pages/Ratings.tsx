// Power ratings from all tournament games (Bradley–Terry), shown as expected win rate with 90% intervals.
import { Fragment, lazy, Suspense, useMemo, useState } from 'react';
import { Wr } from '../components/Num';
import { RATINGS } from '../../data/index';
import { allDecks, BUILTIN } from '../../lib/browserLibrary';
import { byName } from '../deckLookup';
import { LegendStrip, OriginBadge, originKind } from '../components/DeckIdentity';
import { PageHead } from '../components/PageHead';
import { deckLead, leadPlusMinus, leadRange, TITLES_LUCK } from '../../lib/deckLead';
import { OVERLAP_WORDS, RANGE_LIMITS_WORDS, rankRangeText, RANK_RANGE_MEANS, seatEdgeWords } from '../../lib/rankWords';
import { CURRENT_SIM_VERSION, ordinal, ratingsHistorical } from '../../lib/playedRecord';
import { bandOf, bandWords, SIM_TIER_LETTERS, SIM_TIER_MIN_GAMES, SIM_TIER_STRADDLE_BANDS, simTier, simTierFieldWords, simTierVersionNote } from '../../lib/simTier';
import { RatingsCaveat, SimTierBadge } from '../components/TierBadges';
import { YourDecks } from '../components/YourStats';
import { OutsidePictureSection } from '../components/OutsidePicture';
import { useFeature } from '../useSiteConfig';
import { FOR_PEOPLE_LABEL, FOR_PEOPLE_WORDS, forPeople, forPeopleShort } from '../../lib/forPeople';

// worked out from the ratings while the page is open (feature `luck`); loaded on demand, with the forecast engine
const BestDeckLine = lazy(() => import('../components/luck/BestDeckLine'));
// what is played and what won, by colour pill, beside our ratings (feature `metaOverlay`, docs/META_OVERLAY.md); on demand
const MetaOverlaySection = lazy(() => import('../components/MetaOverlay'));

const R = RATINGS;

/** The table's group filters: an origin kind (components/DeckIdentity originKind) and its label; '' is every deck. */
export const RATING_GROUPS: [string, string][] = [
  ['', 'All decks'],
  ['choom-meta', 'choom.gg meta'],
  ['choom-guide', 'choom.gg guides'],
  // lists from outside the trainer: the owner's sim-ladder imports, and the lists players shared (rated since event 16)
  ['sim-ladder', 'Sim ladder'],
  ['shared', 'Player lists'],
  ['nc-original', 'NC originals'],
  ['nc-bred', 'Bred'],
  ['nc-variant', 'Variants'],
];

export function RatingsPage() {
  const lib = useMemo(() => byName(allDecks()), []);
  const [group, setGroup] = useState('');
  const luckOn = useFeature('luck');
  // beside the bot figure, never in its place: what it would read in people's games (an estimate; src/lib/forPeople.ts)
  const peopleOn = useFeature('forPeople');
  const overlayOn = useFeature('metaOverlay');
  if (!R.decks.length)
    return (
      <div className="grid">
        <PageHead kicker="Tournaments" title="Power ratings" />
        <div className="empty-state">No recorded tournament games yet, so there is nothing to rate.</div>
      </div>
    );
  const kindOf = (name: string) => originKind(lib.get(name)?.prov, lib.get(name)?.kind);
  // only the groups that have a rated deck are offered: a filter never opens an empty table
  const groups = RATING_GROUPS.filter(([k]) => !k || R.decks.some((r) => kindOf(r.name) === k));
  const rows = R.decks.filter((r) => !group || kindOf(r.name) === group);
  const lo = 0.2;
  const hi = 0.85;
  const x = (v: number) => `${((Math.min(hi, Math.max(lo, v)) - lo) / (hi - lo)) * 100}%`;
  return (
    <div className="grid">
      <PageHead
        kicker="Tournaments"
        title="Power ratings"
        more={
          <div className="small ratings-how">
            <p>
              One model fitted to every tournament game every deck has played: each deck's <b>expected win rate against the whole field</b> (going first and going second averaged), with a
              bar for the 90% confidence range. {OVERLAP_WORDS} {RANGE_LIMITS_WORDS} {R.ranks && <>The range beside a rank says {RANK_RANGE_MEANS}.</>} {seatEdgeWords(R.firstPlayerEdge)}{' '}
              {TITLES_LUCK}
              {ratingsHistorical(R) && <> These games were recorded before the current simulator (v{CURRENT_SIM_VERSION}), so the ratings are historical.</>}
            </p>
            {peopleOn && <p className="for-people-note">{FOR_PEOPLE_WORDS}</p>}
          </div>
        }
      >
        <b>
          {R.events} events{R.runs ? ` + ${R.runs} rating run${R.runs === 1 ? '' : 's'}` : ''} · {R.games.toLocaleString()} games
        </b>{' '}
        <RatingsCaveat />
        <br />
        Power: win rate vs the field, ± its 90% range.
      </PageHead>
      {luckOn && !ratingsHistorical(R) && (
        <Suspense fallback={null}>
          <BestDeckLine />
        </Suspense>
      )}
      <SimTierNote />
      <div className="seg" style={{ alignSelf: 'flex-start' }}>
        {groups.map(([k, label]) => (
          <button key={k} className={group === k ? 'on' : ''} aria-pressed={group === k} onClick={() => setGroup(k)}>
            {label}
          </button>
        ))}
      </div>
      <div className="panel scroll-x flair">
        {/* phones (under 600 px, styles.css): each deck is a stacked block, the Legend chips go (the name and the badge say it) */}
        <table className="small ratings stack-rows">
          <thead>
            <tr>
              <th title={`Place by power rating, and its 90% range: ${RANK_RANGE_MEANS}`}>{R.ranks ? 'Rank (90% range)' : '#'}</th>
              <th title={`Our tier from this table: the band the expected win rate ${simTierFieldWords(R.decks.length)} falls in`}>Sim tier</th>
              <th>Deck</th>
              <th style={{ minWidth: 220 }} title="Expected win rate against the whole field, going first and going second averaged, ± its 90% range">
                Power (90% range)
              </th>
              {peopleOn && <th title={FOR_PEOPLE_WORDS}>{FOR_PEOPLE_LABEL}</th>}
              <th title="The same model's expected win rate against the choom.gg meta decks only">vs meta</th>
              <th title={TITLES_LUCK}>Titles</th>
              <th title={TITLES_LUCK}>Top 8</th>
              <th>Avg finish</th>
              <th>Games</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => {
              const d = lib.get(r.name);
              const band = bandOf(r.wrField);
              const lead = deckLead(r, R);
              const prev = rows[i - 1];
              return (
                <Fragment key={r.name}>
                  {(!prev || bandOf(prev.wrField) !== band) && (
                    <tr className="tier-divider">
                      <th colSpan={peopleOn ? 10 : 9} scope="rowgroup">
                        <span title={`Expected win rate ${simTierFieldWords(R.decks.length)}`}>
                          Sim tier {band} · {bandWords(band)}
                        </span>
                      </th>
                    </tr>
                  )}
                <tr>
                  <td>
                    #{R.decks.indexOf(r) + 1}
                    {rankRangeText(r) && <div className="muted" style={{ whiteSpace: 'nowrap' }}>{rankRangeText(r)}</div>}
                  </td>
                  <td>
                    <SimTierBadge tier={simTier(r)} showUnrated />
                  </td>
                  <td className="rt-deck">
                    <div className="row" style={{ flexWrap: 'nowrap' }}>
                      {d && (
                        <div className="rt-legends" style={{ width: 84, flex: 'none' }}>
                          <LegendStrip legends={d.deck.legends} height={30} />
                        </div>
                      )}
                      <div>
                        <a href={d ? `#/deck?d=${encodeURIComponent(d.file)}` : undefined}>{r.name}</a>
                        {d && (
                          <div>
                            <OriginBadge deck={d} />
                          </div>
                        )}
                      </div>
                    </div>
                  </td>
                  <td className="rt-power" data-label="Power">
                    <div className="ci">
                      <div className="ci-mid" style={{ left: x(0.5) }} />
                      <div className="ci-range" style={{ left: x(r.wrFieldLo), width: `calc(${x(r.wrFieldHi)} - ${x(r.wrFieldLo)})` }} />
                      <div className="ci-dot" style={{ left: x(r.wrField) }} />
                    </div>
                    <div className="muted">
                      <Wr v={r.wrField} n={r.games} digits={1} strong /> {lead && <span title={`90% range ${leadRange(lead)}%`}>{leadPlusMinus(lead)}</span>}
                    </div>
                  </td>
                  {peopleOn && (
                    <td className="muted for-people rt-stat" data-label={FOR_PEOPLE_LABEL}>
                      {forPeopleShort(forPeople(r.wrField))}
                    </td>
                  )}
                  <td className="rt-stat" data-label="vs meta">
                    <Wr v={r.wrMeta} digits={1} />
                  </td>
                  <td className="rt-stat" data-label="Titles">
                    {r.titles ? `🏆 ${r.titles}` : '—'}
                  </td>
                  <td className="rt-stat" data-label="Top 8">
                    {r.top8}/{r.events}
                  </td>
                  <td className="rt-stat" data-label="Avg finish">
                    {r.avgFinish === null ? '—' : `${ordinal(Math.round(r.avgFinish * 100))} percentile`}
                  </td>
                  <td className="rt-stat" data-label="Games">
                    {r.games}
                  </td>
                </tr>
                </Fragment>
              );
            })}
          </tbody>
        </table>
      </div>
      <YourDecks />
      {overlayOn && (
        <Suspense fallback={null}>
          <MetaOverlaySection />
        </Suspense>
      )}
      <OutsidePictureSection lib={BUILTIN} />
    </div>
  );
}

/** How the Sim tier letters are made, with each band and how many of the rated decks are in it now. */
function SimTierNote() {
  const tiers = R.decks.map((r) => simTier(r));
  const count = (l: string) => tiers.filter((t) => t.letter === l).length;
  const unsure = tiers.filter((t) => t.straddle).length;
  const unrated = tiers.filter((t) => !t.letter).length;
  const rated = tiers.length - unrated;
  const versionNote = simTierVersionNote(R.manifest);
  return (
    <details className="panel small sim-tier-note">
      <summary>
        <b>How Sim tiers work</b>
      </summary>
      <p>
        Our letter for each deck from this table, beside choom.gg’s editorial tier (the{' '}
        <span className="tierb tierb-choom t-S">
          <span className="tierb-src">choom</span>
          <span className="tierb-l">S</span>
        </span>{' '}
        badge), never in place of it.
      </p>
      <p>
        The letter is the band the deck’s <b>expected win rate against the whole field</b> falls in: the field is {simTierFieldWords(R.decks.length)} (every deck with a game on its
        current list, each counted once). The bands are fixed, but the field’s average is 50% by construction, so a letter is relative to the library as it stands: adding strong decks
        lowers the other letters and dropping weak ones raises them, while the order barely moves. The letters follow this table whenever the ratings are rebuilt.
        {versionNote && <b> {versionNote}</b>}
      </p>
      <ul className="sim-tier-bands">
        {SIM_TIER_LETTERS.map((l) => (
          <li key={l}>
            <span className={`tierb tierb-sim t-${l}`}>
              <span className="tierb-src">Sim</span>
              <span className="tierb-l">{l}</span>
            </span>{' '}
            {bandWords(l)} <span className="muted">({count(l)} deck{count(l) === 1 ? '' : 's'} now)</span>
          </li>
        ))}
      </ul>
      <p>
        A deck needs {SIM_TIER_MIN_GAMES} recorded games for a letter; with fewer it shows <b>–</b> (unrated{unrated ? `: ${unrated} now` : ''}). When its 90% range crosses a band edge
        {SIM_TIER_STRADDLE_BANDS > 1 ? ` (reaches ${SIM_TIER_STRADDLE_BANDS} or more bands away)` : ''}, the letter is marked <b>±</b> and striped: its range reaches a neighbouring tier ({unsure} of{' '}
        {rated} rated deck{rated === 1 ? '' : 's'} now). The letter is the band of the estimate; read a ± letter and its neighbour as overlapping.
      </p>
    </details>
  );
}
