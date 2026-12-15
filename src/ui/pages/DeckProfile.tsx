// Deck profile: where a deck comes from (origin, lineage, idea), its game plan, every measured stat for it, and the list shown visually.
// Every block of figures names its bot, simulator version and day (src/lib/dataStamp.ts, from the data's own manifest). A
// block of the current simulator is in the open; an older one, or one that names no version, is in the collapsed History
// block at the end (ROADMAP3 STAT-4; tests/deck-old-data.test.tsx walks the page).
import { lazy, Suspense, useId, useState } from 'react';
import '../deckprofile.css';
import { CARD_BY_ID, cardLabel } from '../../engine/cards';
import { deckColors } from '../../engine/deck';
import { deckColorSplit } from '../../lib/colorSplit';
import { DeckColorLine } from '../components/ColorBreakdown';
import { allDecks, BUILTIN } from '../../lib/browserLibrary';
import { shortCredit, type LibraryDeck } from '../../lib/library';
import { isShowdownWinner } from '../../lib/importedOrigin';
import { bredInfo, deckStats, leaderStamp, pct, REVIEW_STAMP, statsName } from '../../lib/deckStats';
import { finalsGamesWords, ordinal } from '../../lib/playedRecord';
import { extremes, type H2HFile, type Finish } from '../../lib/deckRecord';
import { mergeStamps, stamp, stampOf, stampOld, type DataStamp } from '../../lib/dataStamp';
import { withoutBracketed } from '../../lib/proseFigures';
import { SEASONS } from '../../data/index';
import { ANALYSIS_SUMMARY, telemetryRowFor } from '../../data/analysisData';
import { listOf } from '../../lib/listTwin';
import type { DeckReport } from '../../analysis/analyze';
import { classify } from '../../ai/archetype';
import { findDeck } from '../components/DeckPicker';
import { ColorPips, LegendStrip, OriginBadge, originKind, TierPair } from '../components/DeckIdentity';
import { ProvenanceBlock } from '../components/Provenance';
import { DeckInsights } from '../components/DeckInsights';
import { ok, profileHref } from '../components/DeckStats';
import { EstimateRows, FinalsBody, FinishesBody, ForgeBody, HistoryBlock, MatchRows, OldRatingBody, OptimizerBody, ReviewBody, SeasonsBody, Section, splitBlocks, type FigureBlock } from '../components/DeckFigures';
import { deckReports } from '../../data/deckReportsData';
import { useTelemetryReport } from '../useTelemetryReport';
import { CurveAndTypes } from '../components/DeckCurve';
import { DeckStructure } from '../components/DeckCards';
import { DeckRecordPanel, finalsStamp, finishesStamp, h2hLines, h2hStamp, needsEventH2H, RATINGS_STAMP, recordFor, useEventH2H } from '../components/DeckRecord';
import { GamePlanPanel, noteFigures } from '../components/GamePlan';
import { DeckSynergies, oldSynergyRows, synergyStamp } from '../components/DeckSynergies';
import { recordedRow, recordedSource } from '../components/TierBadges';
import { useSynergyReport, type SynergyLoaded } from '../synergyReport';
import { objectiveFor } from '../../content/deckObjectives';
import { useDeckActions } from '../components/DeckActions';
import { useLibraryVersion } from '../useLibrary';
import { isBuiltin } from '../deckLookup';
import { loadHidden } from '../../lib/hiddenDecks';
import { pageOn } from '../../lib/siteConfig';
import { useFeature, useSiteConfig } from '../useSiteConfig';
import { IfPage } from '../components/SiteChrome';
import { CardMention, MentionText } from '../components/CardMention';
import { DeckEvidenceSummary, evidenceStamp } from '../components/evidence/DeckEvidencePanel';
import { useEvidenceIndex, type Loaded } from '../evidenceData';
import type { EvidenceIndex } from '../../lib/findings';
import { DeckOutsidePanel } from '../components/OutsidePicture';

// the luck panel and the forecast engine behind it load with a deck that has a current power rating (src/lib/luck.ts)
const DeckLuckPanel = lazy(() => import('../components/luck/DeckLuckPanel'));

const S = SEASONS;
const META_NAMES = new Set(BUILTIN.filter((d) => d.kind === 'meta').map((d) => d.deck.name));

/** Library decks whose name appears in a free-text "parents" field (longest names first). */
function decksNamedIn(text: string | undefined, lib: readonly LibraryDeck[], self?: string) {
  if (!text) return [];
  const out: LibraryDeck[] = [];
  let rest = text;
  for (const d of [...lib].sort((a, b) => b.deck.name.length - a.deck.name.length)) {
    if (d.file === self) continue;
    if (rest.includes(d.deck.name)) {
      out.push(d);
      rest = rest.split(d.deck.name).join('');
    }
  }
  return out;
}

const METHOD_TEXT: Record<string, string> = {
  mutant: 'a mutant — one Legend of its parent swapped out, the rest re-fitted to the new RAM limits',
  crossover: 'a crossover — two parent decks combined, keeping the best performers of each',
  counter: 'a counter — built from the decks with the best head-to-head estimates against the current top decks; those estimates today follow the power ratings, so it is in effect a crossover of the top decks',
  explorer: 'an explorer — an untested Legend trio, filled with cards chosen from format-wide card impact (no parent deck)',
};

/**
 * The Origin block's one visible line: where the list comes from, short ("melee.gg · Chicago EOR · 1st", "choom.gg meta ·
 * <author>", "NC bred S3 crossover"); the full origin, via and credits are under it.
 */
function originShort(d: Pick<LibraryDeck, 'prov' | 'kind'>, bredSeason?: number): string {
  const o = d.prov.origin ?? '';
  const event = o.match(/at the Edgerunner Open Regional in ([A-Z][\w ]*?)[;)]/)?.[1];
  const place = o.match(/\(placed (\d+(?:st|nd|rd|th))/)?.[1];
  const parts = [shortCredit(d), event ? `${event} EOR` : '', isShowdownWinner(o) ? 'Showdown win' : '', place ?? ''];
  if (!o && bredSeason !== undefined) parts[0] = `Bred in Season ${bredSeason}`;
  return parts.filter(Boolean).join(' · ') || 'Details';
}

function DeckLink({ d }: { d: LibraryDeck }) {
  return (
    <a href={profileHref(d.file)} className="tag" style={{ textDecoration: 'none' }}>
      <ColorPips legends={d.deck.legends} /> {d.deck.name}
    </a>
  );
}

// ---------- the page ----------

export function DeckProfilePage({ file }: { file?: string }) {
  // follows the library: a deck deleted here or in another tab shows the "deleted" state instead of stale numbers
  useLibraryVersion();
  const lib = allDecks();
  const [deletedHere, setDeletedHere] = useState(false);
  const actions = useDeckActions({ onDeleted: () => setDeletedHere(true), onRestored: () => setDeletedHere(false) });
  const d = findDeck(file);
  if (!d)
    return (
      <>
        <DeckMissing file={file} deletedHere={deletedHere} />
        {actions.ui}
      </>
    );
  return (
    <>
      <Profile d={d} lib={lib} actions={actions} />
      {actions.ui}
    </>
  );
}

/** A link to a deck that is not in the library: deleted from this browser, saved in another browser, or a bad link. */
export function DeckMissing({ file, deletedHere }: { file?: string; deletedHere?: boolean }) {
  const saved = (file ?? '').startsWith('custom:');
  const name = saved ? (file ?? '').slice('custom:'.length) : (file ?? '');
  return (
    <div className="empty-state" role={deletedHere ? 'status' : undefined}>
      <h2>{deletedHere ? 'This deck was deleted' : saved ? 'This deck is not saved in this browser' : 'Deck not found'}</h2>
      {deletedHere ? (
        <p>“{name}” was deleted from this browser. Use Undo below while it shows to bring it back.</p>
      ) : saved ? (
        <p>
          No deck named “{name}” is saved in this browser. It was deleted, or it was saved in another browser: decks you save (and tuned decks) live in the browser that saved them.
        </p>
      ) : (
        <p>No deck in the library matches “{file ?? ''}”.</p>
      )}
      <p className="row">
        <a href="#/decks">Browse all decks →</a>
        <IfPage path="tuned">
          <a href="#/tuned">Tuned decks →</a>
        </IfPage>
      </p>
    </div>
  );
}

/** The luck panel's place while its code loads (src/ui/components/luck/DeckLuckPanel.tsx shows the same while its data does). */
const LuckWait = () => (
  <section className="panel luck-wait">
    <h3 className="dp-section-title rule-head">Luck</h3>
    <p className="small muted">Loading…</p>
  </section>
);

/** What the page loads after its first paint (undefined: not there yet). */
export interface ProfileData {
  telemetry: DeckReport | undefined;
  synergies: SynergyLoaded;
  h2h: H2HFile | null | undefined;
  evidence: Loaded<EvidenceIndex>;
}

function Profile({ d, lib, actions }: { d: LibraryDeck; lib: readonly LibraryDeck[]; actions: ReturnType<typeof useDeckActions> }) {
  const rd = recordedSource(d)?.twin ?? d;
  const site = useSiteConfig();
  const data: ProfileData = {
    // the analysed list's own report (its fingerprint), else the meta and season decks' name lookup (analysisData.ts)
    telemetry: useTelemetryReport(telemetryRowFor(listOf(d.deck), statsName(d.file))?.deck ?? statsName(d.file)),
    synergies: useSynergyReport(),
    h2h: useEventH2H(needsEventH2H(recordFor(rd))),
    evidence: useEvidenceIndex(isBuiltin(d) && pageOn(site, 'evidence')),
  };
  return <ProfileView d={d} lib={lib} actions={actions} data={data} />;
}

/** A deck's recorded matchups from the head-to-head file: how many games a pairing needs for the best and worst. */
const EXTREME_GAMES = 6;

/** The page itself, its loaded data handed in (tests render it with the data in place). */
export function ProfileView({ d, lib, actions, data }: { d: LibraryDeck; lib: readonly LibraryDeck[]; actions: Pick<ReturnType<typeof useDeckActions>, 'askDelete' | 'hide'>; data: ProfileData }) {
  const site = useSiteConfig();
  const luckOn = useFeature('luck');
  const name = d.deck.name;
  // whose recorded results: the deck's own, or the library deck with the same list (a deck saved here)
  const rd = recordedSource(d)?.twin ?? d;
  const st = deckStats(d.file);
  const rep = deckReports(d.file);
  const own = deckReports(rd.file);
  const { telemetry, synergies, h2h } = data;
  const bred = bredInfo(name);
  const kind = originKind(d.prov, d.kind);
  const arch = st.leader?.arch ?? classify(d.deck.main).arch;
  const slug = d.file.replace(/\.txt$/, '');
  const enc = encodeURIComponent(d.file);
  const recordId = useId();
  const saved = !isBuiltin(d);
  const hidden = !saved && loadHidden().has(d.file);

  // lineage
  const bredParents = (bred?.parents ?? []).map((p) => lib.find((x) => x.deck.name === p) ?? p);
  const eorSibling = /-eor$/.test(slug) ? lib.find((x) => x.file === `${slug.replace(/-eor$/, '')}.txt`) : lib.find((x) => x.file === `${slug}-eor.txt`);
  const provParents = decksNamedIn(d.prov.parents, lib, d.file).filter((p) => p.file !== eorSibling?.file);
  const children = lib.filter(
    (x) => x.file !== d.file && x.file !== eorSibling?.file && (decksNamedIn(x.prov.parents, lib, x.file).some((p) => p.file === d.file) || bredInfo(x.deck.name)?.parents.includes(name)),
  );
  // per-season round robins
  const seasonRows = S.seasons
    .map((s) => {
      const i = s.standings.findIndex((x) => x.name === name);
      return i < 0 ? null : { season: s.season, games: s.games, wr: s.standings[i].wr, rank: i + 1, of: s.standings.length, debut: bred?.season === s.season, stamp: stamp(s.bot, s.manifest?.simVersion, s.date) };
    })
    .filter((x): x is NonNullable<typeof x> => !!x);
  const reviewRows = st.review
    ? Object.entries(st.review.matrix)
        .filter(([o, v]) => o !== name && ok(v))
        .map(([o, v]) => ({ opp: o, oppFile: lib.find((x) => x.deck.name === o)?.file, w: v }))
        .sort((a, b) => b.w - a.w)
    : [];
  // ---- the figure blocks: each with where its data comes from, which decides whether it is in the open or under History
  const rec = recordFor(rd, h2h ? h2hLines(rd.deck.name, h2h) : undefined, h2h?.manifest?.simVersion);
  const row = recordedRow(d);
  const lines = h2h ? h2hLines(rd.deck.name, h2h) : [];
  const metaLines = lines.filter((m) => META_NAMES.has(m.opp));
  const ends = extremes(lines, EXTREME_GAMES);
  const pairsStamp = h2hStamp(h2h);
  const leader = deckStats(rd.file).leader;
  const finishesBy = (fs: readonly Finish[]): FigureBlock[] => (fs.length ? [{ key: 'finishes', title: 'Event finishes', stamp: finishesStamp(fs)!, body: <FinishesBody finishes={fs} /> }] : []);
  const seasonsBlock = (rows: typeof seasonRows, key: string): FigureBlock[] =>
    rows.length
      ? [{ key, title: 'Season results', stamp: mergeStamps(rows.map((r) => r.stamp))!, caption: 'Each season is a round robin of the current pool plus that season’s newly bred decks. Green = debut season.', body: <SeasonsBody rows={rows} /> }]
      : [];
  const objective = objectiveFor(d.file, d.deck);
  // the notes of a bred deck quote its season's round robin and finals
  const bredSeason = bred ? S.seasons.find((x) => x.season === bred.season) : undefined;
  const bredStamp = bredSeason ? stamp(bredSeason.bot, bredSeason.manifest?.simVersion, bredSeason.date) : null;
  const notesStamp = mergeStamps([bredStamp, rep.finals ? finalsStamp(rep.finals) : null].filter((x): x is DataStamp => x !== null)) ?? stamp(null, null);
  const notesOld = stampOld(notesStamp);
  const ideaOld = !saved && !!d.idea && notesOld && withoutBracketed(d.idea) !== d.idea;
  const quoted = notesOld && objective ? noteFigures(objective.note) : [];
  // the forge's change line quotes a held-out figure without its version; the forge block has it when it is the same run
  const forgedOn = d.prov.forged?.match(/^(\d{4}-\d\d-\d\d)/)?.[1] ?? null;
  const forgedQuoted = !!d.prov.forged && withoutBracketed(d.prov.forged) !== d.prov.forged;
  // the runs' bot and day, bundled since 2026-12-04 (older runs name neither)
  const runsStamp = rep.h2h && mergeStamps(rep.h2h.map((r) => stamp(r.bot ?? null, r.simVersion, r.date)));
  const measuredBefore = oldSynergyRows(d.deck, synergies);
  const index = data.evidence.state === 'ready' ? data.evidence.data : null;
  const evidence = index?.decks.find((x) => x.file === d.file);
  const telemetryBlock: FigureBlock[] = telemetry
    ? [
        {
          key: 'telemetry',
          title: 'Telemetry insights',
          stamp: stampOf(ANALYSIS_SUMMARY.manifest, ANALYSIS_SUMMARY.date),
          caption: `What the game logs say about how this deck wins: ${telemetry.games} instrumented games against the field.`,
          body: <DeckInsights r={telemetry} />,
        },
      ]
    : [];
  /** the two-column blocks */
  const columns = splitBlocks([
    ...(metaLines.length
      ? [
          {
            key: 'h2h',
            title: 'Matchups against the meta decks',
            stamp: pairsStamp,
            caption: 'From the tournament head-to-heads: each pairing’s estimate is its own games shrunk toward the power ratings’ prediction. The tick marks 50%.',
            body: (
              <>
                {stampOld(pairsStamp) && ends && (
                  <p className="small">
                    Best {ends.best.opp} ({pct(ends.best.est ?? ends.best.w)}){ends.worst && <> · worst {ends.worst.opp} ({pct(ends.worst.est ?? ends.worst.w)})</>}
                  </p>
                )}
                <EstimateRows rows={metaLines} />
              </>
            ),
          },
        ]
      : []),
    ...(own.finals && own.finals.rows.length > 0
      ? [
          {
            key: 'finals',
            title: 'Finals: matchup by matchup',
            stamp: finalsStamp(own.finals),
            caption: `Win rate vs each meta archetype over ${finalsGamesWords(own.finals.games, own.finals.bot)}; each pairing is played half on the play and half on the draw. The tick marks 50%.`,
            body: <FinalsBody finals={own.finals} />,
          },
        ]
      : []),
    ...(rep.h2h && rep.h2h.length > 0 && runsStamp
      ? [{ key: 'runs', title: 'Head-to-head runs', stamp: runsStamp, caption: 'Large dedicated runs (often 400 games) against a single opponent.', body: <MatchRows rows={rep.h2h} /> }]
      : []),
    ...(reviewRows.length > 0 && st.review
      ? [
          {
            key: 'review',
            title: `Grand-final round robin · #${st.review.rank} of ${st.review.of}`,
            stamp: REVIEW_STAMP,
            caption: `Every top deck played every other ${st.review.games} times. Overall ${pct(st.review.winRate, 1)}.`,
            body: <ReviewBody rows={reviewRows} />,
          },
        ]
      : []),
    ...seasonsBlock(seasonRows.filter((r) => !stampOld(r.stamp)), 'seasons'),
    ...seasonsBlock(seasonRows.filter((r) => stampOld(r.stamp)), 'seasons-old'),
  ]);
  /** the full-width blocks */
  const wide = splitBlocks([
    ...(rep.forge && rep.forge.gens.length > 0
      ? [
          {
            key: 'forge',
            title: 'Forge history',
            stamp: stamp(rep.forge.confirmBot ?? rep.forge.bot, rep.forge.simVersion, rep.forge.date),
            caption: (
              <>
                Changes the forge put to its held-out test: fresh games paired with the list. Since 2026-11-11 it adopts a change only when the held-out gain is clearly above 1 point; before
                that, any gain on the fresh games was adopted. {rep.forge.field && <span>Field: {rep.forge.field}.</span>}
              </>
            ),
            body: <ForgeBody forge={rep.forge} />,
          },
        ]
      : []),
    ...(rep.optimize && rep.optimize.length > 0
      ? [
          {
            key: 'optimize',
            title: 'Optimizer suggestions',
            stamp: mergeStamps(rep.optimize.map((o) => stamp(o.bot, o.simVersion, o.date)))!,
            caption: 'Single-card and Legend changes tested on the same seeds as the stock list. Δ is in win-% points; ±3 is within noise.',
            body: <OptimizerBody rows={rep.optimize} />,
          },
        ]
      : []),
    ...telemetryBlock,
  ]);
  const history: FigureBlock[] = [
    ...(rec.oldTournament && row ? [{ key: 'rating', title: 'Power rating', stamp: RATINGS_STAMP, body: <OldRatingBody t={rec.oldTournament} row={row} /> }] : []),
    ...finishesBy(rec.oldFinishes),
    ...(leader && !rec.leader
      ? [
          {
            key: 'leader',
            title: 'Season leaderboard',
            stamp: leaderStamp(leader.seasons),
            body: (
              <p className="small">
                Season rating <b>{pct(leader.rating)}</b>, #{leader.rank} of {leader.of} ({ordinal(leader.percentile)} percentile) · {pct(leader.vsMeta)} raw against the meta decks in{' '}
                {leader.metaG.toLocaleString('en-US')} games
              </p>
            ),
          },
        ]
      : []),
    ...columns.old,
    ...wide.old,
    ...(measuredBefore && synergyStamp(synergies) && stampOld(synergyStamp(synergies)!) ? [{ key: 'synergies', title: 'Synergies: measured', stamp: synergyStamp(synergies)!, body: measuredBefore }] : []),
    ...(index && evidence && stampOld(evidenceStamp(index)) ? [{ key: 'evidence', title: 'Evidence', stamp: evidenceStamp(index), body: <DeckEvidenceSummary entry={evidence} /> }] : []),
    ...(quoted.length > 0 || ideaOld
      ? [
          {
            key: 'notes',
            title: 'Notes that quote recorded results',
            stamp: notesStamp,
            body: (
              <ul className="small">
                {quoted.map((q) => (
                  <li key={q}>
                    <MentionText text={q} />
                  </li>
                ))}
                {ideaOld && (
                  <li>
                    <MentionText text={d.idea!} />
                  </li>
                )}
              </ul>
            ),
          },
        ]
      : []),
    ...(forgedQuoted && rep.forge?.date !== forgedOn ? [{ key: 'forged', title: 'Forge change line', stamp: stamp(null, null, forgedOn), body: <p className="small">{d.prov.forged}</p> }] : []),
  ];
  const legendNames = d.deck.legends.map((id) => (CARD_BY_ID[id] ? cardLabel(CARD_BY_ID[id]) : id));
  const hasOrigin = !!bred || provParents.length > 0 || !!eorSibling || !!d.idea || Object.values(d.prov).some(Boolean);

  return (
    <div className="grid">
      {/* ---- hero: the name, then the recorded results, then what to do with the deck ---- */}
      <div className="dp-hero">
        <LegendStrip legends={d.deck.legends} height={240} />
        <div className="dp-hero-body">
          <div className="row">
            <OriginBadge deck={d} full />
            <ColorPips legends={d.deck.legends} />
            <span className="tag">{deckColors(d.deck)}</span>
            <span className="tag">{arch}</span>
            <TierPair d={d} recorded={!rec.oldTournament} />
            {hidden && <span className="tag" title="Hidden from the gallery and deck pickers in this browser">hidden in this browser</span>}
          </div>
          <h1 className="dp-title">{name}</h1>
          <DeckRecordPanel d={d} headingId={recordId} h2hFile={h2h === undefined ? undefined : h2h} history={history.length > 0} />
          <div className="dp-legends">
            Legends:{' '}
            {d.deck.legends.map((id, i) => (
              <span key={`${id}:${i}`}>
                {i > 0 && ' · '}
                <CardMention id={id}>{legendNames[i]}</CardMention>
              </span>
            ))}
          </div>
          <DeckColorLine split={deckColorSplit(d.deck)} />
          <div className="row">
            <IfPage path="play">
              <a className="btn primary" href={`#/play?d=${enc}`} title="Practise with this deck against a bot">
                ▶ Practice
              </a>
              <a className="btn" href={`#/play?o=${enc}`} title="Practise against this deck: the bot plays it">
                ⚔ Play against
              </a>
            </IfPage>
          </div>
          <div className="row dp-actions-more">
            <IfPage path="arena">
              <a className="btn" href={`#/arena?d=${enc}`} title="Test it in the Matchup Lab">
                🧪 Matchup Lab
              </a>
            </IfPage>
            <IfPage path="lab">
              <a className="btn" href={`#/lab?d=${enc}`} title="Tune it in the Deck Lab">
                🔧 Deck Lab
              </a>
            </IfPage>
            {!saved && (
              <IfPage path="evidence">
                <a className="btn" href={`#/evidence?d=${enc}`}>
                  ⚖ Evidence
                </a>
              </IfPage>
            )}
            {d.deck.sideboard.length > 0 && (
              <IfPage path="sideboard">
                <a className="btn" href={`#/sideboard?d=${enc}`} title="Sideboard guide">
                  🔁 Sideboard
                </a>
              </IfPage>
            )}
            <a className="btn" href={`#/decks?d=${enc}`}>
              ✎ Edit / Export
            </a>
            {d.tuned && pageOn(site, 'tuned') && (
              <a className="btn" href="#/tuned" title="This deck's tuning result">
                🔧 Tuning result
              </a>
            )}
            {saved ? (
              <button className="danger-soft" onClick={() => actions.askDelete([d])} title="Saved in this browser: delete it from here">
                🗑 Delete
              </button>
            ) : (
              <button
                onClick={() => actions.hide([d.file], !hidden)}
                aria-label={hidden ? 'Unhide in the gallery' : 'Hide from gallery'}
                title="Built-in decks ship with the site and cannot be deleted; hiding takes it out of the gallery and pickers in this browser"
              >
                {hidden ? '👁 Unhide' : 'Hide'}
              </button>
            )}
          </div>
        </div>
      </div>

      {luckOn && rec.tournament && (
        <Suspense fallback={<LuckWait />}>
          <DeckLuckPanel key={rd.file} name={rd.deck.name} events={rec.finishes.map((f) => f.id)} />
        </Suspense>
      )}

      <GamePlanPanel d={d} lib={lib} figures={!notesOld} from={notesStamp} />

      {!saved && index && evidence && !stampOld(evidenceStamp(index)) && (
        <IfPage path="evidence">
          <DeckEvidenceSummary entry={evidence} from={evidenceStamp(index)} />
        </IfPage>
      )}

      <DeckOutsidePanel d={d} lib={lib} />

      <DeckSynergies deck={d.deck} named={objective?.note.synergies} loaded={synergies} />

      {hasOrigin && (
        <details className="panel dp-origin">
          <summary className="dp-origin-sum">
            <h3 className="dp-section-title rule-head">Origin</h3>
            <span className="small">
              <span className="muted">{originShort(d, bred?.season)}</span> <span className="dp-origin-toggle" aria-hidden="true" />
            </span>
          </summary>
          <div className="dp-origin-body">
          {bred && (
            <div className="dp-lineage">
              🧬 <b>Bred in Season {bred.season}</b> by the automated breeder
              {bredParents.length > 0 && (
                <>
                  {' '}
                  from{' '}
                  {bredParents.map((p, i) => (
                    <span key={typeof p === 'string' ? p : p.file}>
                      {i > 0 && ' × '}
                      {typeof p === 'string' ? <b>{p}</b> : <DeckLink d={p} />}
                    </span>
                  ))}
                </>
              )}{' '}
              as {METHOD_TEXT[bred.method] ?? `a ${bred.method}`}
              .{' '}
              <a href="#/seasons">How seasons work →</a>
            </div>
          )}
          {!bred && provParents.length > 0 && (
            <div className={`dp-lineage ${kind === 'nc-build' || kind === 'nc-variant' ? 'build' : ''}`}>
              {kind === 'nc-build' ? '🏆 Tournament build of ' : kind === 'nc-variant' ? '⟲ Optimizer variant of ' : 'Derived from '}
              <span className="dp-links" style={{ display: 'inline-flex' }}>
                {provParents.map((p) => (
                  <DeckLink key={p.file} d={p} />
                ))}
              </span>
            </div>
          )}
          {eorSibling && (
            <div className="dp-lineage build">
              {/-eor$/.test(slug) ? (
                <>
                  This is the ready-to-register tournament build. Stats for the base list: <DeckLink d={eorSibling} />
                </>
              ) : (
                <>
                  🏆 Ready-to-register tournament build (same list + data-chosen 7-card sideboard): <DeckLink d={eorSibling} />
                </>
              )}
            </div>
          )}
          {/* a library deck's idea names its cards; a saved deck's is the player's own text, left plain */}
          {d.idea && <div>💡 {saved ? d.idea : <MentionText text={ideaOld ? withoutBracketed(d.idea) : d.idea} />}</div>}
          <ProvenanceBlock prov={d.prov} figures={false} />
          </div>
        </details>
      )}

      <Section title="Decklist" flair>
        <CurveAndTypes deck={d.deck} />
        <DeckStructure deck={d.deck} />
      </Section>

      {columns.open.length > 0 && (
        <div className="grid cols-2">
          {columns.open.map((b) => (
            <Section key={b.key} title={b.title} caption={b.caption} stamp={b.stamp}>
              {b.body}
            </Section>
          ))}
        </div>
      )}
      {wide.open.map((b) => (
        <Section key={b.key} title={b.title} caption={b.caption} stamp={b.stamp}>
          {b.body}
        </Section>
      ))}

      {children.length > 0 && (
        <Section title="Descendants" caption="Decks bred from, built on, or tuned from this list.">
          <div className="dp-links">
            {children.map((c) => (
              <DeckLink key={c.file} d={c} />
            ))}
          </div>
        </Section>
      )}

      <HistoryBlock blocks={history} />
    </div>
  );
}
