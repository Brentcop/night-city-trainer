// Tournament history: every recorded event, with standings, round results and game replays. Most are Swiss Bo3 + a top-8
// bracket; events in other formats or with pairings set by hand (src/lib/eventFormats.ts) are marked "custom" and shown
// in their own shape (round-robin table, match list, bracket without Swiss). Titles here count standard events only.
// An event of another format than constructed (src/lib/playFormat.ts) carries its format's chip and counts in no figure; a
// sealed event's entrants are players with decks of their own (src/lib/sealedRecord.ts hasPlayers), never library decks, and
// a team event's are teams (src/lib/teamRecord.ts).
// An event's header offers "Run this event again" (components/RerunEvent.tsx): the runner opened with its own setup.
import { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import index from '../../data/tournaments.json';
import { arrangedNote, type EventSetup, type GameRec } from '../../lib/tournament';
import { tierLabel } from '../../ai/tiers';
import { isConstructedEvent, playFormatLabel, playFormatNote } from '../../lib/playFormat';
import { hasPlayers, matchPlay, sealedFormatOf } from '../../lib/sealedRecord';
import { readTeams, teamFormatOf } from '../../lib/teamRecord';
import { playerDeckLink } from '../deckLookup';
import { parseEventId } from '../runParams';
import { PageHead } from '../components/PageHead';
import { CURRENT_SIM_VERSION, isHistorical } from '../../lib/playedRecord';
import { ByDeckSummary, Bracket, Champion, GroupTables, MatchModal, RoundList, StandingsTable, standingsTitle, TwoDayLine, useEventLib, short, type MatchView } from '../components/TourneyViews';
import { RecordedAt } from '../components/RecordedAt';
import { IfPage } from '../components/SiteChrome';
import { RerunEvent } from '../components/RerunEvent';
import { allDecks } from '../../lib/browserLibrary';
import type { RecordedEvent } from '../eventRerun';
import { eventColors, twoDayFacts, type RecordedEvent as FactsEvent } from '../../lib/eventFacts';
import { EventColorsPanel } from '../components/ColorBreakdown';
import { useFeature } from '../useSiteConfig';
import type { LuckEvent } from '../../lib/luck';
import { placesCount } from '../../lib/eventPlaces';

// the luck block and the forecast engine behind it load only with an event of the current simulator (src/lib/luck.ts)
const EventLuckPanel = lazy(() => import('../components/luck/EventLuckPanel'));
// a sealed event's packs and decks, and its re-run, bring the packs and the deck builder
const SealedPanel = lazy(() => import('../components/sealed/SealedPanel'));
const SealedRerun = lazy(() => import('../components/sealed/SealedRerun'));
// a team event's teams and its re-run
const TeamPanel = lazy(() => import('../components/teams/TeamPanel'));
const TeamRerun = lazy(() => import('../components/teams/TeamRerun'));

interface EventLite {
  id: number;
  date: string;
  simVersion?: number;
  bot: string;
  format: string;
  /** custom: another format, two days, a drawn field with copies, or arranged by hand (src/lib/eventFormats.ts) */
  custom?: boolean;
  /** a custom event whose places count all the same (src/lib/eventPlaces.ts) */
  placesCount?: boolean;
  /** the format of a non-Swiss event */
  kind?: string;
  /** another format than constructed: in no figure of this page but its own */
  playFormat?: string;
  champion: string | null;
  entrants: number;
  games: number;
  top8: { deck: string; mp: number; record: string; omw: number }[];
  bracket: { name: string; matches: MatchView[] }[];
  standings: { deck: string; mp: number; record: string; games: string; omw: number }[];
}
interface EventFull extends RecordedEvent {
  id: number;
  bot: string;
  decks: Record<string, { file: string; legends: string[]; main: string[] }>;
  rounds: { round: number; matches: (MatchView & { games: GameRec[] })[] }[];
  bracket: { name: string; matches: (MatchView & { games: GameRec[] })[] }[];
  setup?: EventSetup;
  groups?: { name: string; decks: string[] }[];
}

const I = index as unknown as { updated: string; events: EventLite[] };
// the page's own figures (events, games, titles) are over the constructed events
const CONSTRUCTED = I.events.filter(isConstructedEvent);

/** The chip of an event played in another format (nothing on a constructed event). */
function FormatChip({ ev }: { ev: EventLite }) {
  const label = playFormatLabel(ev);
  return label ? (
    <span className="tag ev-set" title={playFormatNote(ev) ?? undefined}>
      {label}
    </span>
  ) : null;
}

export function TournamentsPage({ initial }: { initial?: string }) {
  const library = useMemo(() => allDecks(), []);
  const luckOn = useFeature('luck');
  const sealedOn = useFeature('sealedEvents');
  const teamsOn = useFeature('teamEvents');
  // ?e= must name a recorded event; anything else (missing, `abc`, unknown id) opens the latest constructed one
  const [sel, setSel] = useState<number | undefined>(() => parseEventId(initial, I.events.map((e) => e.id)) ?? (CONSTRUCTED[CONSTRUCTED.length - 1] ?? I.events[I.events.length - 1])?.id);
  const ev = I.events.find((e) => e.id === sel);
  const counted = isConstructedEvent(ev);
  // round details for the selected event; tagged with its id so a slow load for event A never shows under B
  const [loaded, setLoaded] = useState<{ id: number; full: EventFull | null; error?: string } | null>(null);
  const full = loaded && loaded.id === sel ? loaded.full : null;
  const loadError = loaded && loaded.id === sel ? loaded.error : undefined;
  // the event's decks: its setup (once loaded) says which entrants are copies of a deck ("X #2" plays X)
  const lib = useEventLib(full?.setup, teamFormatOf(ev) ? 'teams' : hasPlayers(ev));
  /** a constructed player's deck page in a team event */
  const deckLink = (player: string) => playerDeckLink(full, player, (file) => library.find((d) => d.file === file));
  const [match, setMatch] = useState<(MatchView & { games: GameRec[] }) | null>(null);
  useEffect(() => {
    setMatch(null);
    if (sel === undefined) return;
    let stale = false;
    fetch(`${import.meta.env.BASE_URL}tournaments/event-${sel}.json`)
      .then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r.json() as Promise<EventFull>;
      })
      .then((f) => {
        if (stale) return;
        const ok = !!f && Array.isArray(f.rounds) && !!f.decks && typeof f.decks === 'object';
        setLoaded(ok ? { id: sel, full: { ...f, bracket: Array.isArray(f.bracket) ? f.bracket : [] } } : { id: sel, full: null, error: 'the event file is malformed' });
      })
      .catch((e) => {
        if (!stale) setLoaded({ id: sel, full: null, error: String((e as Error)?.message ?? e) });
      });
    return () => {
      stale = true;
    };
  }, [sel]);

  const runLink = (
    <IfPage path="run">
      <a className="btn primary" href="#/run">
        ▶ Run your own tournament
      </a>
    </IfPage>
  );
  if (!I.events.length)
    return (
      <div className="grid">
        <PageHead kicker="Tournaments" title="Tournament history" actions={runLink} />
        <div className="empty-state">
          <p>No recorded events yet. <span title="For the site owner: npx tsx scripts/tournament.ts records one">Run one live in your browser.</span></p>
        </div>
      </div>
    );
  // a two-day event: who made day 2, from the event file's own matches
  const days = full ? twoDayFacts(full as unknown as FactsEvent) : null;
  const madeDay2 = days?.qualified ? new Set(days.qualified.map((r) => r.deck)) : null;
  const historical = CONSTRUCTED.filter((e) => isHistorical(e.simVersion)).length;
  // titles count the events whose places count (src/lib/eventPlaces.ts: standard, two-day and drawn-field events); the
  // winner of an event of another format or arranged by hand is not counted
  const titles = new Map<string, number>();
  // a title won by a copy ("X #2") is X's title
  for (const e of CONSTRUCTED) if (placesCount(e) && e.champion) titles.set(lib.base(e.champion), (titles.get(lib.base(e.champion)) ?? 0) + 1);
  const otherFormats = I.events.length - CONSTRUCTED.length;
  const customCount = CONSTRUCTED.filter((e) => e.custom).length;
  const notCounted = CONSTRUCTED.filter((e) => !placesCount(e)).length;
  const evCounts = !!ev && placesCount(ev);
  const opened = full && match ? matchPlay(full, match) : null;
  const openMatch = (m: MatchView) => {
    if (!full) return;
    for (const part of [...full.bracket, ...full.rounds]) {
      const x = part.matches.find((y) => y.a === m.a && y.b === m.b);
      if (x) return setMatch(x);
    }
  };
  return (
    <div className="grid">
      <PageHead
        kicker="Tournaments"
        title="Tournament history"
        actions={runLink}
        more={
          <>
            Every deck in the library. A standard event is Swiss rounds of best-of-3 matches (the loser of a game goes first next game), then a top-8 single-elimination bracket. Click a match
            to watch its games.
            {customCount > 0 && (
              <>
                {' '}
                {customCount} {customCount === 1 ? 'event is' : 'events are'} marked <b>custom</b> (two days, a drawn field that entered a list twice, another format, or pairings set by hand):
                their games count for ratings and head-to-heads.{' '}
                {notCounted > 0
                  ? `${notCounted === customCount ? (customCount === 1 ? 'It does' : 'They do') : `${notCounted} of them (another format, or arranged by hand) ${notCounted === 1 ? 'does' : 'do'}`} not count for titles, top 8s or Swiss records.`
                  : `Their places count for titles, top 8s and Swiss records as well.`}
              </>
            )}
            {otherFormats > 0 && (
              <>
                {' '}
                {otherFormats} more {otherFormats === 1 ? 'is' : 'are'} in another format (sealed or team play), marked with it: {otherFormats === 1 ? 'its' : 'their'} games count for nothing here.
              </>
            )}
            <RecordedAt iso={CONSTRUCTED[CONSTRUCTED.length - 1]?.date} prefix=" The latest was recorded " suffix="." />
            {historical > 0 && (
              <>
                {' '}
                {historical === CONSTRUCTED.length ? 'All' : historical} of these events were recorded before the current simulator (v{CURRENT_SIM_VERSION}): their games no longer replay
                exactly.
              </>
            )}
          </>
        }
      >
        {CONSTRUCTED.length} event{CONSTRUCTED.length === 1 ? '' : 's'} · {CONSTRUCTED.reduce((a, e) => a + e.games, 0).toLocaleString()} games
        {historical > 0 && (
          <>
            {' '}
            <span className="tag ratings-caveat" title={`Recorded before the current simulator (v${CURRENT_SIM_VERSION}): their games no longer replay exactly`}>
              {historical === CONSTRUCTED.length ? 'older sim' : `${historical} on an older sim`}
            </span>
          </>
        )}
      </PageHead>
      <IfPage path="results">
        <a className="panel flair res-link" href="#/results">
          Chicago EOR results →
        </a>
      </IfPage>

      <div className="event-strip">
        {I.events.map((e) => (
          <button key={e.id} className={`event-chip ${e.id === sel ? 'on' : ''}`} aria-pressed={e.id === sel} onClick={() => setSel(e.id)}>
            <b>
              #{e.id}
              {e.custom && <span className="tag ev-set">custom</span>}
              <FormatChip ev={e} />
            </b>
            <span>{e.champion ? short(e.champion, 22) : 'no champion'}</span>
            <RecordedAt iso={e.date} className="muted" />
          </button>
        ))}
      </div>

      {ev && (
        <>
          <div className="panel flair">
            <div className="spread">
              <h2 style={{ margin: 0 }}>
                Event #{ev.id} {ev.custom && <span className="tag ev-set">custom</span>} <FormatChip ev={ev} />
              </h2>
              <span className="muted small">
                {ev.format} · {ev.entrants} {lib.teams ? 'teams' : lib.players ? 'players' : 'decks'} · {ev.games} games · {tierLabel(ev.bot)} bots
                <RecordedAt iso={ev.date} prefix=" · recorded " />
              </span>
            </div>
            {full && !sealedFormatOf(full) && !teamFormatOf(full) && <RerunEvent event={full} lib={library} />}
            {full && teamFormatOf(full) && teamsOn && (
              <Suspense fallback={null}>
                <TeamRerun event={full} lib={library} />
              </Suspense>
            )}
            {full && sealedFormatOf(full) && sealedOn && (
              <Suspense fallback={null}>
                <SealedRerun event={full} />
              </Suspense>
            )}
            <TwoDayLine setup={full?.setup} facts={days} />
            {playFormatNote(ev) && <p className="small muted">{playFormatNote(ev)}</p>}
            {days && counted && !evCounts && <p className="small muted">Counts for ratings, not titles or top 8s.</p>}
            {full?.setup && arrangedNote(full.setup) && <p className="small muted">{arrangedNote(full.setup)}{counted && !evCounts && ' Counts for ratings, not titles or top 8s.'}</p>}
            {ev.champion && (
              <Champion
                name={ev.champion}
                lib={lib}
                note={!counted ? `${playFormatLabel(ev)}: not counted as a title` : !evCounts ? 'custom event: not counted as a title' : `${titles.get(lib.base(ev.champion)) ?? 1} title${(titles.get(lib.base(ev.champion)) ?? 1) > 1 ? 's' : ''}`}
                noteTitle={counted && evCounts ? 'Across counted events; titles are partly luck' : undefined}
                list={full?.decks[ev.champion]}
                team={full ? readTeams(full)?.teams[ev.champion]?.map((p) => ({ player: p, list: full.decks[p]!, href: deckLink(p) })) : undefined}
              />
            )}
            {ev.bracket.length > 0 && (
              <Bracket rounds={ev.bracket} size={2 ** ev.bracket.length} seeds={ev.kind ? [] : ev.top8.map((t) => t.deck)} champion={ev.champion} lib={lib} onOpen={openMatch} />
            )}
          </div>

          {full && sealedFormatOf(full) && (
            <Suspense fallback={null}>
              <SealedPanel ev={full} />
            </Suspense>
          )}
          {full && teamFormatOf(full) && (
            <Suspense fallback={null}>
              <TeamPanel ev={full} deckLink={deckLink} />
            </Suspense>
          )}
          {full && !lib.players && (
            <div className="panel">
              <EventColorsPanel facts={eventColors(full)} />
            </div>
          )}

          {full && luckOn && counted && !isHistorical(ev.simVersion) && (
            <Suspense fallback={null}>
              <EventLuckPanel ev={full as unknown as LuckEvent} />
            </Suspense>
          )}

          <div className="grid cols-2">
            <div className="panel scroll-x">
              <h3 style={{ marginTop: 0 }}>{ev.kind ? standingsTitle(ev.kind, true) : 'Swiss standings'}</h3>
              {full?.groups ? (
                <GroupTables groups={full.groups} rows={ev.standings} advance={full.setup?.advance ?? 0} lib={lib} />
              ) : (
                <StandingsTable rows={ev.standings} cut={ev.kind || ((days || lib.players) && !ev.bracket.length) ? 0 : ev.top8.length} lib={lib} tiers={!lib.players} day2={madeDay2} />
              )}
              {full && (
                <ByDeckSummary
                  ev={{ rounds: full.rounds, bracket: full.bracket, standings: ev.standings, champion: ev.champion, entrants: full.setup?.entrants.map((e) => e.name) ?? Object.keys(full.decks) }}
                  lib={lib}
                />
              )}
              {!lib.players && (
                <p className="small muted" style={{ marginBottom: 0 }}>
                  <span title="Each deck’s tier now, from every recorded event (not only this one)">Sim: tier from all events.</span> <a href="#/ratings">How tiers work</a>
                </p>
              )}
            </div>
            <div className="panel">
              <h3 style={{ marginTop: 0 }}>Rounds</h3>
              {!full && !loadError && <p className="muted small">Loading round details…</p>}
              {loadError && <p className="small" style={{ color: 'var(--red)' }}>Couldn't load the rounds ({loadError}). Standings and bracket above are correct.</p>}
              {full && (full.rounds.length ? <RoundList rounds={full.rounds} lib={lib} day1={days?.day1Rounds} onOpen={(m) => m.games && setMatch(m as MatchView & { games: GameRec[] })} /> : <p className="muted small">Bracket only: see above.</p>)}
            </div>
          </div>
        </>
      )}
      {match && full && opened && <MatchModal m={match} decks={opened.decks} blankEddies={opened.blankEddies} refused={opened.refused} games={opened.games} deckLink={deckLink} bot={full.bot} lib={lib} onClose={() => setMatch(null)} simVersion={full.simVersion} bestOf={full.config?.bestOf} />}
    </div>
  );
}
