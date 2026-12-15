// Run a tournament live in the browser. "Set up the event" in one flow: the entrants (any library or saved deck, quick
// sets, explicit copies), the format (Swiss + top cut, a bracket, round robin, or a list of exact matches) with any
// pairings, seeds, bracket or matches set by hand, the series rules and bots; the plan before play; then run it all at
// once or round by round (pause, read the standings, set the next round's pairings). Stopped runs are saved here and can
// be resumed. Same engine, bots and rules as scripts/tournament.ts (src/lib/tournament.ts, src/lib/eventFormats.ts).
// A played event (feature `playedTournaments`, src/lib/playedEvent.ts) has people in it: "Who plays" sets them, your
// matches open on the game board (loaded only then), other players' results are recorded here, and the run is saved
// as it goes so Resume carries on.
// A sealed event (feature `sealedEvents`, docs/SEALED.md) is set up in its own form (SealedSetupForm.tsx, which brings the
// packs and the deck builder and loads only then) and runs here like any other; its entrants are players, not decks. So is a
// team event (feature `teamEvents`, docs/CHOOMS.md): its forms are in components/teams/, its entrants are teams.
import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { RATINGS } from '../../data/index';
import { allDecks } from '../../lib/browserLibrary';
import type { LibraryDeck } from '../../lib/library';
import {
  arrangedNote,
  BEST_OF,
  bracketPlan,
  cutSize,
  dayTwoOf,
  EVENT_FORMATS,
  expandMatchList,
  fieldNote,
  forcedPairProblems,
  GAME1_RULES,
  groupName,
  groupSplit,
  isPlainSetup,
  NEXT_RULES,
  resumePlay,
  roundName,
  roundRobinSchedule,
  runTournament,
  seededSlots,
  swissRound1,
  autoRounds,
  type BestOf,
  type BotLevel,
  type EventFormat,
  type EventSetup,
  type ForcedPair,
  type GameRec,
  type RoundInput,
  type RoundStep,
  type TourneyConfig,
  type TourneyEvent,
} from '../../lib/tournament';
import {
  DEFAULT_DRAFT,
  draftSetup,
  entrantName,
  entrantsFromList,
  handSetNames,
  initialOneList,
  initialSeed,
  pickEntrants,
  planText,
  reachedBefore,
  runnerPool,
  seedAfterStart,
  type EventDraft,
  type SeedChoice,
  entrantKey,
} from '../../lib/eventDraft';
import { defaultThreads, errorText, isStopped, PoolStoppedError } from '../../sim/pool';
import { draftSeatsFromLink, isPlayedSetup, keepRuns, matchKind, NO_SEATS, personGames, PlayedGames, waitingMatch, type WaitingGame } from '../../lib/playedEvent';
import type { PlayedRunState } from '../../lib/tournament';
import type { SavedGame } from '../../lib/savedGames';
import { useFeature } from '../useSiteConfig';
import { SeatPicker } from '../components/tourney/SeatPicker';
import { WaitingMatches } from '../components/tourney/WaitingMatches';
import { RecordResultDialog } from '../components/tourney/RecordResult';
import { TwoDayPicker } from '../components/tourney/TwoDayPicker';
import { RunFields, RunModeField, SeedNote, type RunChoices, type RunMode } from '../components/tourney/RunFields';
import { isConstructedEvent, PLAY_FORMATS, playFormatLabel, playFormatNote } from '../../lib/playFormat';
import { hasPlayers, matchPlay, readSealed, replayRefusal, resumeOptions, SEALED_EVENT_FORMATS, sealedDefaults, sealedFormatOf, sidesOf, type SealedRun, type SealedSetup } from '../../lib/sealedRecord';
import type { PreparedSealed } from '../../lib/sealedEvent';
import { entrantCount, isTeamFormat, readTeams, TEAM_FORMATS, teamDraft, teamFormatOf, type TeamDraft, type TeamFormat } from '../../lib/teamRecord';
import type { PreparedTeams } from '../../lib/teamEvent';
// the game board and the practice session: loaded when "Play your match" is pressed, never with this page
const TourneyGame = lazy(() => import('../components/tourney/TourneyGame'));
// sealed events: the packs, the deck builder and its weights come with these
const SealedSetupForm = lazy(() => import('../components/sealed/SealedSetupForm'));
const SealedPanel = lazy(() => import('../components/sealed/SealedPanel'));
// team events: their forms, and the teams of one
const SealedTeamsForm = lazy(() => import('../components/teams/SealedTeamsForm'));
const ConstructedTeamsForm = lazy(() => import('../components/teams/ConstructedTeamsForm'));
const TeamPanel = lazy(() => import('../components/teams/TeamPanel'));
import { download } from '../../lib/download';
import { usePoolRun } from '../usePoolRun';
import { draftLinkQuery, parseRunParams, parseRuns, sealedLinkQuery, teamLinkQuery, toEvent } from '../runParams';
import { playerDeckLink } from '../deckLookup';
import { TOURNEY_BOTS, tierLabel } from '../../ai/tiers';
import { countedInLedger, forgetRunTitle, forgotRunText, recordRun } from '../../lib/runLedgerEntry';
import { loadLedger } from '../../lib/runLedger';
import { YourStatsLine } from '../components/YourStats';
import '../deckprofile.css';
import { StatTile } from '../components/DeckStats';
import { EventColorsPanel, FieldColors } from '../components/ColorBreakdown';
import { fieldColorSplit } from '../../lib/colorSplit';
import { eventColors, twoDayFacts } from '../../lib/eventFacts';
import { PageHead } from '../components/PageHead';
import { RecordedAt } from '../components/RecordedAt';
import { ByDeckSummary, Bracket, Champion, GroupTables, MatchModal, RoundList, StandingsTable, standingsTitle, TwoDayLine, useEventLib, type Lib, type MatchView } from '../components/TourneyViews';
import { BracketBoEditor, BracketSlotsEditor, EntrantPicker, MatchListEditor, PairingEditor, SeedOrderEditor } from '../components/EventSetup';
import { WatchButton, WatchHost } from '../components/watch/WatchEntry';
import { DealtGames, type WatchTarget } from '../../lib/watchMatch';

type FieldKey = 'meta' | 'ladder' | 'top16' | 'original' | 'guide' | 'shared' | 'all' | 'custom';
const BOTS = TOURNEY_BOTS;
const SAVE_KEY = 'nct.runs.v1';
const RATE_KEY = 'nct.runRate.v1';
const MAX_RUNS = 6;

/** The setup link's field presets (f=…), kept so old links still open with their field. */
function presetFiles(key: FieldKey, pool: readonly LibraryDeck[]): string[] {
  if (key === 'all') return pool.map((d) => d.file);
  if (key === 'top16') {
    const byName = new Map(pool.map((d) => [d.deck.name, d.file]));
    const top = RATINGS.decks.map((r) => byName.get(r.name)).filter((f): f is string => !!f);
    return (top.length >= 8 ? top : pool.filter((d) => d.kind === 'meta' || d.kind === 'original').map((d) => d.file)).slice(0, 16);
  }
  if (key === 'custom') return [];
  return pool.filter((d) => d.kind === key).map((d) => d.file);
}

// ---------------------------------------------------------------- saved runs (this browser)
function loadRuns(): TourneyEvent[] {
  try {
    return parseRuns(localStorage.getItem(SAVE_KEY));
  } catch {
    return [];
  }
}
/** A run as it is saved: no live flags (a stopped run's last match is not "now playing"). */
const settled = (ev: TourneyEvent): TourneyEvent => {
  const off = <T extends { matches: { live?: boolean }[] }>(r: T): T => ({ ...r, matches: r.matches.map((m) => ({ ...m, live: false })) });
  return JSON.parse(JSON.stringify({ ...ev, rounds: ev.rounds.map(off), bracket: ev.bracket.map(off) })) as TourneyEvent;
};
/**
 * Keep a run (MAX_RUNS in all, newest first; an unfinished played event is dropped only for a newer one: keepRuns).
 * False when storage refused it: the run is still on screen and can be downloaded.
 */
function saveRun(ev: TourneyEvent): boolean {
  try {
    const runs = keepRuns(settled(ev), loadRuns(), MAX_RUNS);
    localStorage.setItem(SAVE_KEY, JSON.stringify(runs));
    return true;
  } catch {
    return false;
  }
}
function forgetRun(id: TourneyEvent['id']) {
  try {
    const runs = loadRuns().filter((r) => r.id !== id);
    if (runs.length) localStorage.setItem(SAVE_KEY, JSON.stringify(runs));
    else localStorage.removeItem(SAVE_KEY);
  } catch {
    /* blocked storage: nothing was saved either */
  }
}
/** The pace's key: the bot, and the format when it is not constructed (a sealed game takes another time). */
const rateKey = (bot: string, playFormat?: string) => (playFormat ? `${bot} ${playFormat}` : bot);
/** Games per second per worker thread from the last finished run, by bot (the time estimate uses it). */
function loadRate(bot: string): number | null {
  try {
    const v = (JSON.parse(localStorage.getItem(RATE_KEY) ?? '{}') as Record<string, unknown>)[bot];
    return typeof v === 'number' && v > 0 && Number.isFinite(v) ? v : null;
  } catch {
    return null;
  }
}
function saveRate(bot: string, rate: number) {
  try {
    const all = JSON.parse(localStorage.getItem(RATE_KEY) ?? '{}') as Record<string, number>;
    localStorage.setItem(RATE_KEY, JSON.stringify({ ...all, [bot]: rate }));
  } catch {
    /* fine: the estimate falls back to the built-in pace */
  }
}

/** A paused round-by-round run: where it stopped and what the owner is setting for the next step. */
interface Pause {
  step: RoundStep;
  pairs: ForcedPair[];
  seeds: string[];
}

export function TournamentRunnerPage({ q }: { q: URLSearchParams }) {
  const pool = useMemo(() => runnerPool(allDecks()), []);
  const byFile = useMemo(() => new Map(pool.map((d) => [d.file, d])), [pool]);
  // setup-link params are validated; anything malformed falls back to the defaults
  const params = useMemo(() => parseRunParams(q, BOTS.map((b) => b.key)), [q]);
  // a link's deck list is taken as it is; a preset field enters one deck per list unless the link turns that off. A
  // list that already shares lists (a link from before "One entry per list") starts with the setting off.
  const [firstPick] = useState(() => (params.decks ? { list: entrantsFromList(params.decks), note: '' } : pickEntrants(presetFiles(params.field, pool), params.oneList !== false, byFile)));
  // played events (feature playedTournaments): off, the runner is a bot runner exactly as before and a link's seats are ignored
  const playOn = useFeature('playedTournaments');
  const coachFeature = useFeature('coach');
  // a link's seats: one letter per entrant of its list; its "you" is whoever opens it
  const [linkSeats] = useState(() => (playOn && params.seats ? draftSeatsFromLink(firstPick.list.map(entrantKey), params.seats) : null));
  const [draft, setDraft] = useState<EventDraft>(() => ({
    ...DEFAULT_DRAFT,
    entrants: firstPick.list,
    oneList: initialOneList(firstPick.list, params.oneList !== false, byFile),
    format: params.format,
    rounds: params.rounds,
    top: params.top,
    bestOf: params.bestOf,
    day2: params.day2 ?? null,
    ...(linkSeats ? { ...linkSeats, coach: !!params.coach } : {}),
  }));
  const set = <K extends keyof EventDraft>(k: K, v: EventDraft[K]) => setDraft((d) => ({ ...d, [k]: v }));
  const [runMode, setRunMode] = useState<RunMode>('all');
  // what is played: a sealed or a team event's options, or null for a constructed one (always, with its feature off)
  const sealedOn = useFeature('sealedEvents');
  const [sealedPick, setSealed] = useState<SealedSetup | null>(params.sealed ?? null);
  const sealed = sealedOn ? sealedPick : null;
  const teamsOn = useFeature('teamEvents');
  const [teamPick, setTeam] = useState<TeamDraft | null>(params.team ?? null);
  const team = teamsOn && !sealed ? teamPick : null;
  const linkFormat = q.get('play');
  const formatNote =
    !linkFormat || linkFormat === 'constructed' || (params.sealed && sealedOn) || (params.team && teamsOn)
      ? null
      : `This setup link is for ${params.sealed ? 'a sealed event, and sealed events are turned off on this site' : params.team ? 'a team event, and team events are turned off on this site' : 'a format this page does not know'}. You can set up a constructed event here.`;
  const [bot, setBot] = useState<BotLevel>((params.bot as BotLevel | null) ?? 'medium');
  // a link's seed (s=…) reproduces that event and is kept; otherwise every visit and every new event gets a fresh one
  const [seedChoice, setSeedChoice] = useState<SeedChoice>(() => initialSeed(params.seed));
  const seed = seedChoice.seed;
  const [threads, setThreads] = useState(defaultThreads());
  const choices: RunChoices = { bot, onBot: setBot, seed: seedChoice, onSeed: setSeedChoice, threads, onThreads: setThreads };

  const [ev, setEv] = useState<TourneyEvent | null>(null);
  // the shown event's decks: its setup says which entrants are copies of a deck ("X #2" plays X)
  const lib = useEventLib(ev?.setup, teamFormatOf(ev) ? 'teams' : hasPlayers(ev));
  /** a constructed player's deck page in a team event (by its file; the team's name is nobody's deck) */
  const deckLink = (player: string) => playerDeckLink(ev, player, (file) => byFile.get(file));
  const [running, setRunning] = useState(false);
  const [t0, setT0] = useState(0);
  const [, tick] = useState(0);
  const [match, setMatch] = useState<(MatchView & { games: GameRec[] }) | null>(null);
  const [runs, setRuns] = useState<TourneyEvent[]>(loadRuns);
  /** why the last run ended early: stopped by you, or a game failed (with its error) */
  const [ended, setEnded] = useState<{ kind: 'stopped' | 'failed'; error?: string } | null>(null);
  const [fileMsg, setFileMsg] = useState('');
  const [linkMsg, setLinkMsg] = useState('');
  /** the last finished run could not be added to your deck stats (storage refused) */
  const [ledgerRefused, setLedgerRefused] = useState(false);
  /** what removing a saved run just did (its results stay in your deck stats until you clear them there) */
  const [forgotMsg, setForgotMsg] = useState('');
  const [pause, setPause] = useState<Pause | null>(null);
  const waiter = useRef<((x: RoundInput | void) => void) | null>(null);
  const poolRun = usePoolRun();
  const stopRef = useRef(false);
  const frame = useRef(0);
  // "Watch": the games the run has dealt (so a match can be watched as soon as it is paired), the latest event and
  // whether the run goes on, read by the spectator's view, which never holds the run up
  const dealt = useRef(new DealtGames());
  const [watch, setWatch] = useState<WatchTarget | null>(null);
  const evNow = useRef<TourneyEvent | null>(null);
  evNow.current = ev;
  const runningNow = useRef(false);
  runningNow.current = running;
  // a played event while it runs: the games waiting for a person, its own settings and your game in progress
  const [played, setPlayed] = useState<PlayedGames | null>(null);
  const playedRef = useRef<PlayedGames | null>(null);
  const [playedState, setPlayedState] = useState<PlayedRunState | null>(null);
  const playedStateRef = useRef<PlayedRunState | null>(null);
  const lastRef = useRef<TourneyEvent | null>(null);
  const [, setWaitTick] = useState(0);
  const [playing, setPlaying] = useState<{ pg: PlayedGames; w: WaitingGame } | null>(null);
  const [recording, setRecording] = useState<WaitingGame | null>(null);
  /** this browser refused to save the played event as it went (closing the page now would lose progress) */
  const [saveRefused, setSaveRefused] = useState(false);
  /** Save the played event as it stands (it can be resumed from here). */
  const persistPlayed = () => {
    const e = lastRef.current;
    const st = playedStateRef.current;
    // only while the event runs: once it has ended, its final save stands
    if (!e || !st || !playedRef.current) return;
    setSaveRefused(!saveRun({ ...e, played: st, phase: 'stopped' }));
    setRuns(loadRuns());
  };
  const persistRef = useRef(persistPlayed);
  persistRef.current = persistPlayed;
  // leaving the page stops a played event's waiting games, so the run settles as stopped and is saved for Resume
  useEffect(() => () => playedRef.current?.stop(new PoolStoppedError()), []);
  useEffect(() => {
    if (!running || pause) return;
    const t = setInterval(() => tick((x) => x + 1), 1000);
    return () => clearInterval(t);
  }, [running, pause]);

  const roundByRound = runMode === 'rounds';
  const plan = draftSetup(playOn ? draft : { ...draft, ...NO_SEATS }, byFile, { roundByRound });
  const seatRows = draft.entrants.flatMap((e) => {
    const name = entrantName(byFile.get(e.file), e);
    return name ? [{ key: entrantKey(e), name }] : [];
  });
  const linkYou = linkSeats ? (seatRows.find((r) => linkSeats.seats[r.key] === 'you')?.name ?? null) : null;
  const linkNote = linkSeats ? `This setup link says who runs each entrant${linkYou ? `, and that you, opening it, play ${linkYou}` : ''}. The same seed and setup give you the same bot games.` : undefined;
  const allNames = draft.entrants.map((e) => entrantName(byFile.get(e.file), e)).filter(Boolean);
  const n = plan.setup.entrants.length;
  const usedNames = plan.setup.entrants.map((e) => e.name);
  const cut = draft.format === 'swiss' ? cutSize(draft.top, n) : 0;
  const bp = bracketPlan(plan.setup, n);
  const canStart = !running && plan.problems.length === 0 && n >= 2;
  const planLib = useEventLib(plan.setup);

  /** Play an event: a new one, or a saved one resumed (its finished games are reused, the rest played). */
  const launch = async (o: { decks: (TourneyEvent['decks'][string] & { name: string })[]; cfg: TourneyConfig; setup?: EventSetup; id: TourneyEvent['id']; saved?: TourneyEvent; coach?: boolean; run?: SealedRun }) => {
    const run = o.run ?? resumeOptions(o.saved);
    const gp = poolRun.open(threads);
    stopRef.current = false;
    setRunning(true);
    const started = Date.now();
    setT0(started);
    setMatch(null);
    setEnded(null);
    setPause(null);
    dealt.current.clear();
    // a played event: bot matches go to the pool, the rest wait for a person (src/lib/playedEvent.ts)
    const pg = playOn && isPlayedSetup(o.setup) ? new PlayedGames(o.setup, gp.play) : null;
    const pState: PlayedRunState | null = pg ? { coach: o.saved ? o.saved.played?.coach === true : !!o.coach, ...(o.saved?.played?.current ? { current: o.saved.played.current } : {}) } : null;
    playedRef.current = pg;
    playedStateRef.current = pState;
    setPlayed(pg);
    setPlayedState(pState);
    setSaveRefused(false);
    lastRef.current = null;
    const play = dealt.current.wrap(resumePlay(pg ? pg.play : gp.play, o.saved, sidesOf(o.saved)));
    let last: TourneyEvent | null = null;
    // a played event is saved as it goes: at once when a person's game is decided, else at most every 2 seconds
    let personsSaved = -1;
    let saveTimer: ReturnType<typeof setTimeout> | null = null;
    const unsubscribe = pg?.subscribe(() => {
      setWaitTick((x) => x + 1);
      persistRef.current();
    });
    const show = (e: TourneyEvent) => {
      last = e;
      lastRef.current = e;
      cancelAnimationFrame(frame.current);
      frame.current = requestAnimationFrame(() => setEv({ ...e }));
      if (!pg) return;
      const n = personGames(e);
      if (n !== personsSaved) {
        personsSaved = n;
        persistRef.current();
      } else if (!saveTimer)
        saveTimer = setTimeout(() => {
          saveTimer = null;
          persistRef.current();
        }, 2000);
    };
    const withPlayed = (e: TourneyEvent): TourneyEvent => (playedStateRef.current && pg ? { ...e, played: playedStateRef.current } : e);
    const byRound = roundByRound;
    const beforeRound = (step: RoundStep): Promise<RoundInput | void> | RoundInput | void => {
      // a resumed run goes straight through the points the saved run had passed, with its choices
      if (o.saved && reachedBefore(o.saved, step)) return step.stage === 'cut' && o.saved.seeds ? { seeds: o.saved.seeds } : undefined;
      if (!byRound) return undefined;
      const playedAny = [...step.event.rounds, ...step.event.bracket].some((r) => r.matches.some((m) => m.games.length > 0));
      if (!playedAny && step.stage !== 'cut') return undefined; // the first round: Start was the go
      // progress is saved at every pause, so closing the page here loses nothing
      saveRun(withPlayed({ ...step.event, phase: 'stopped' }));
      setRuns(loadRuns());
      cancelAnimationFrame(frame.current);
      setEv({ ...step.event });
      return new Promise((resolve) => {
        waiter.current = resolve;
        setPause({ step, pairs: [], seeds: step.seeds ?? [] });
      });
    };
    try {
      const out = await runTournament(
        o.decks.map((d) => ({ name: d.name, legends: d.legends, main: d.main, sideboard: d.sideboard ?? [], file: d.file })),
        o.cfg,
        play,
        { onUpdate: show, shouldStop: () => stopRef.current, id: o.id, setup: o.setup, ...run, beforeRound },
      );
      cancelAnimationFrame(frame.current);
      // a finished played event keeps its coach setting; your game in progress is gone with the event's end
      if (pg && playedStateRef.current && out.phase === 'done') playedStateRef.current = { coach: playedStateRef.current.coach };
      const kept = withPlayed(out);
      setEv(kept);
      if (out.phase === 'stopped') setEnded({ kind: 'stopped' });
      saveRun(kept);
      setRuns(loadRuns());
      // a finished run counts toward your deck stats (src/lib/runLedger.ts); a stopped one does not, nor a played event
      if (out.phase === 'done') setLedgerRefused(recordRun(out) === 'refused');
      const fresh = (out.progress?.games ?? 0) - play.reused();
      const secs = (Date.now() - started) / 1000;
      // a played event's pace is people's, not the bots'
      if (!pg && out.phase === 'done' && fresh >= 10 && secs > 1) saveRate(rateKey(o.cfg.bot, run.playFormat), fresh / secs / gp.size);
    } catch (err) {
      cancelAnimationFrame(frame.current);
      // Stop terminates the pool (games reject as stopped); anything else means a game threw — never count it as a tie.
      const stopped = stopRef.current || isStopped(err);
      setEnded(stopped ? { kind: 'stopped' } : { kind: 'failed', error: errorText(err) });
      const snap = last as TourneyEvent | null;
      if (snap) {
        const st = settled(withPlayed({ ...snap, phase: 'stopped' }));
        setEv(st);
        saveRun(st);
        setRuns(loadRuns());
      }
    } finally {
      if (saveTimer) clearTimeout(saveTimer);
      unsubscribe?.();
      playedRef.current = null;
      setPlayed(null);
      // the board stays open on its result (the event's last game), until you go back to the event
      setRecording(null);
      poolRun.close(gp);
      waiter.current = null;
      setPause(null);
      setRunning(false);
    }
  };
  /** Your game's latest save (null once it has ended), kept with the event and saved with it at once. */
  const onGameSave = (game: string, save: SavedGame | null) => {
    const st = playedStateRef.current;
    if (!st) return;
    const next: PlayedRunState = save ? { ...st, current: { game, save } } : st.current?.game === game ? { ...(st.coach !== undefined ? { coach: st.coach } : {}) } : st;
    playedStateRef.current = next;
    setPlayedState(next);
    persistRef.current();
  };

  const start = () => {
    if (!canStart) return;
    const s = plan.setup;
    const cfg: TourneyConfig = { name: `${s.day2 ? 'Two days' : EVENT_FORMATS.find((f) => f.key === s.format)?.label} · ${n} decks`, rounds: s.rounds ?? 0, top: s.top ?? 0, bestOf: s.bestOf, bot, seed };
    void launch({ decks: plan.decks, cfg, setup: isPlainSetup(s) ? undefined : s, id: `run-${Date.now().toString(36)}`, ...(isPlayedSetup(s) ? { coach: draft.coach } : {}) });
    // the event keeps its seed (in its config); the form moves on to a new one unless the seed is kept on purpose
    setSeedChoice((c) => seedAfterStart(c));
  };
  const startPrepared = (p: PreparedSealed | PreparedTeams) => {
    if (running) return;
    void launch({ decks: p.decks, cfg: p.cfg, run: p.run, id: `run-${Date.now().toString(36)}` });
    setSeedChoice((c) => seedAfterStart(c));
  };
  const resume = (saved: TourneyEvent) => {
    if (!saved.config) return setFileMsg('This run was saved before runs could be resumed.');
    const refused = replayRefusal(saved);
    if (refused) return setFileMsg(refused);
    const order = saved.setup?.entrants.map((e) => e.name) ?? Object.keys(saved.decks);
    const decks = order.flatMap((name) => {
      const d = saved.decks[name];
      return d ? [{ ...d, name }] : [];
    });
    void launch({ decks, cfg: saved.config, setup: saved.setup, id: saved.id, saved });
  };
  const go = () => {
    const p = pause;
    const w = waiter.current;
    if (!p || !w) return;
    waiter.current = null;
    setPause(null);
    setT0(Date.now());
    w(p.step.stage === 'swiss' ? (p.pairs.length ? { pairs: p.pairs } : undefined) : p.step.stage === 'cut' ? { seeds: p.seeds } : undefined);
  };
  const stop = () => {
    stopRef.current = true;
    poolRun.stop();
    playedRef.current?.stop(new PoolStoppedError());
    const w = waiter.current;
    waiter.current = null;
    setPause(null);
    w?.();
  };

  const shareLink = () => {
    const played = playOn && !!plan.setup.seats;
    const url = `${location.origin}${location.pathname}#/run?${draftLinkQuery(playOn ? draft : { ...draft, ...NO_SEATS }, bot, seed)}`;
    navigator.clipboard?.writeText(url).catch(() => undefined);
    setLinkMsg(
      `Setup link copied. It carries the entrants and options${played ? ', and who runs each entrant: whoever opens it plays the entrant marked You' : ''}; pairings, brackets and match lists set by hand are saved with the run instead.`,
    );
  };
  const pickFormat = (f: SealedSetup['format'] | TeamFormat | null) => {
    const teamFormat = isTeamFormat(f) ? f : null;
    const sealedFormat = f && !isTeamFormat(f) ? f : null;
    setTeam((t) => (teamFormat ? (t ? { ...t, format: teamFormat } : teamDraft(teamFormat)) : null));
    setSealed((s) => (sealedFormat ? (s ? { ...s, format: sealedFormat } : sealedDefaults(sealedFormat)) : null));
    setLinkMsg('');
  };
  const shareSealed = (s: SealedSetup) => {
    navigator.clipboard?.writeText(`${location.origin}${location.pathname}#/run?${sealedLinkQuery(s, bot, seed)}`).catch(() => undefined);
    setLinkMsg('Setup link copied. It carries the format, the options and the seed, which give the same packs and decks.');
  };
  const shareTeam = (d: TeamDraft, seats: string[] | null) => {
    navigator.clipboard?.writeText(`${location.origin}${location.pathname}#/run?${teamLinkQuery({ ...d, seats }, bot, seed)}`).catch(() => undefined);
    setLinkMsg(seats ? 'Setup link copied. It carries the teams with their decks, the options and the seed.' : 'Setup link copied. It carries the options and the seed, which give the same packs and decks.');
  };
  const downloadEvent = () => ev && download(`tournament-${ev.id}.json`, JSON.stringify(ev), 'application/json');
  const load = (file: File) =>
    file.text().then((t) => {
      let e: TourneyEvent | null = null;
      try {
        e = toEvent(JSON.parse(t));
      } catch {
        /* not JSON */
      }
      if (!e) return setFileMsg(`“${file.name}” isn't a tournament event file this page can read.`);
      setFileMsg('');
      setEnded(null);
      setMatch(null);
      setEv({ ...e, phase: e.phase ?? 'done' });
    });

  const elapsed = running && !pause ? (Date.now() - t0) / 1000 : 0;
  const prog = ev?.progress;
  const frac = prog ? Math.min(1, prog.games / Math.max(1, prog.estimate)) : 0;
  const rate = elapsed > 0 && prog ? prog.games / elapsed : 0;
  const kind = ev?.setup?.format ?? 'swiss';
  const evN = ev ? entrantCount(ev) : 0;
  // a two-day event: who made day 2 (nothing until day 1 is over); a finished one without a bracket has no cut to mark
  const days = ev && dayTwoOf(ev.setup) ? twoDayFacts(ev) : null;
  const madeDay2 = days?.qualified ? new Set(days.qualified.map((r) => r.deck)) : null;
  const evSlots = days && ev?.phase === 'done' && !ev.bracket.length ? 0 : ev ? (ev.bracket[0] ? ev.bracket[0].matches.length * 2 : ev.setup ? bracketPlan(ev.setup, evN).slots : cutSize(ev.config?.top ?? 0, evN)) : 0;
  const liveMatches = ev ? [...(ev.bracket[ev.bracket.length - 1]?.matches ?? []), ...(ev.phase === 'swiss' || ev.phase === 'rounds' ? ev.rounds.flatMap((r) => r.matches) : [])].filter((m) => m.live) : [];
  const open = (m: MatchView) => m.games?.length && setMatch(m as MatchView & { games: GameRec[] });
  const opened = ev && match ? matchPlay(ev, match) : null;
  /** A match of the running event to watch, read live (its games so far, the game the run has dealt, whether it runs). */
  const watchLive = (m: MatchView & { games: GameRec[] }): WatchTarget | null => {
    const e = ev;
    const b = m.b;
    if (!e || !b) return null;
    // the lists of this round (a Chroming Up deck changes between rounds)
    const play = matchPlay(e, m);
    if (play.refused) return null;
    const side = (i: number): [string, string] => (play.games?.[i] ? [play.games[i].a, play.games[i].b] : [m.a, b]);
    const [one, two] = side(0);
    if (!play.decks[one] || !play.decks[two]) return null;
    // a match a person plays or records is no bot game: there is nothing to play back
    if (matchKind(e.setup, m.a, b) !== 'bots') return null;
    const pairGames = () => [...(evNow.current?.rounds ?? []), ...(evNow.current?.bracket ?? [])].flatMap((r) => r.matches).filter((x) => play.games || (x.a === m.a && x.b === b)).flatMap((x) => x.games);
    const seen = (s: number) => pairGames().some((g) => g.seed === s);
    const bestOf = m.bestOf ?? e.config?.bestOf;
    return {
      kind: 'match',
      names: [m.a, b],
      lists: [play.decks[one]!, play.decks[two]!],
      ...(play.games ? { sides: (i: number) => (play.games![i] ? { names: side(i), lists: [play.decks[side(i)[0]]!, play.decks[side(i)[1]]!] } : null) } : {}),
      bot: e.bot,
      ...(play.blankEddies ? { blankEddies: play.blankEddies } : {}),
      ...(e.simVersion !== undefined ? { simVersion: e.simVersion } : {}),
      ...(bestOf && !play.games ? { bestOf } : {}),
      recorded: () => m.games,
      complete: () => !m.live && !!m.winner,
      live: () => runningNow.current,
      dealt: (i) =>
        // a team match's games are dealt together, each between two players: found by their names, and by the seed once one is in
        play.games
          ? play.games[i]
            ? dealt.current.find(...side(i), m.games[0] ? [{ ...m.games[0], seed: m.games[0].seed + i }] : [], 0, seen)
            : null
          : dealt.current.find(m.a, b, m.games, i, seen),
    };
  };
  const stageText = (e: TourneyEvent) => {
    const d = dayTwoOf(e.setup);
    if (e.phase === 'swiss' && d) return e.rounds.length > d.day1 ? `Day 2, round ${e.rounds.length - d.day1} of ${d.rounds}` : `Day 1, round ${e.rounds.length} of ${d.day1}`;
    if (e.phase === 'swiss') return `Swiss round ${e.rounds.length} of ${e.config?.rounds}`;
    if (e.phase === 'rounds') return `Round ${Math.min(e.rounds.length, e.rounds.filter((r) => r.matches.some((m) => m.games.length)).length || 1)} of ${e.rounds.length}`;
    return `Bracket: ${e.bracket[e.bracket.length - 1]?.name ?? 'starting'}`;
  };
  const measured = loadRate(rateKey(bot, sealed?.format ?? team?.format));

  return (
    <div className="grid">
      <PageHead
        kicker="Tournaments"
        title="Run a tournament"
        actions={
          <a href="#/tournaments" className="btn">
            Recorded events →
          </a>
        }
        more={
          <>
            Swiss rounds and a top cut, a bracket you arrange, a round robin, or exactly the matches you list. Pair any round by hand, run it all at once or round by round. Games run in
            parallel in your browser with the same engine and bots as the <span title="For the site owner: npm run tournament">recorded events</span>, and every finished match can be replayed
            exactly. Runs stay in this browser; they never feed the recorded ratings.
          </>
        }
      >
        Set up an event and watch the bots play it.
      </PageHead>

      {!running && formatNote && (
        <p className="small muted" role="status" style={{ margin: 0 }}>
          {formatNote}
        </p>
      )}
      {!running && (sealedOn || teamsOn) && (
        <div className="row small">
          <span className="muted">What is played</span>
          <div className="seg" role="group" aria-label="What is played">
            <button type="button" className={sealed || team ? '' : 'on'} aria-pressed={!sealed && !team} title="Decks from the library or your own" onClick={() => pickFormat(null)}>
              Constructed
            </button>
            {[...(sealedOn ? SEALED_EVENT_FORMATS : []), ...(teamsOn ? TEAM_FORMATS : [])].map((f) => (
              <button
                key={f}
                type="button"
                className={(sealed ?? team)?.format === f ? 'on' : ''}
                aria-pressed={(sealed ?? team)?.format === f}
                title={PLAY_FORMATS[f].line}
                onClick={() => pickFormat(f)}
              >
                {PLAY_FORMATS[f].label}
              </button>
            ))}
          </div>
        </div>
      )}

      {!running && sealed && (
        <Suspense fallback={<p className="muted">Loading the packs…</p>}>
          <SealedSetupForm value={sealed} onChange={setSealed} choices={choices} mode={runMode} onMode={setRunMode} measured={measured} onStart={startPrepared} onShare={shareSealed} shared={linkMsg} />
        </Suspense>
      )}
      {!running && team && (
        <Suspense fallback={<p className="muted">Loading the teams…</p>}>
          {team.format === 'chooms' ? (
            <ConstructedTeamsForm pool={pool} value={team} onChange={setTeam} choices={choices} mode={runMode} onMode={setRunMode} measured={measured} onStart={startPrepared} onShare={shareTeam} shared={linkMsg} />
          ) : (
            <SealedTeamsForm value={team} onChange={setTeam} choices={choices} mode={runMode} onMode={setRunMode} measured={measured} onStart={startPrepared} onShare={shareTeam} shared={linkMsg} />
          )}
        </Suspense>
      )}
      {!running && !sealed && !team && (
        <div className="panel grid ev-setup">
          <h2 style={{ margin: 0 }}>Set up the event</h2>
          {playOn && (
            <SeatPicker
              rows={seatRows}
              value={{ seats: draft.seats, seatDefault: draft.seatDefault }}
              onChange={(d) => setDraft((x) => ({ ...x, seats: d.seats, seatDefault: d.seatDefault }))}
              coach={draft.coach}
              onCoach={(on) => set('coach', on)}
              coachOffered={coachFeature}
              linkNote={linkNote}
            />
          )}
          <fieldset className="ev-step">
            <legend>1 · Entrants</legend>
            <EntrantPicker
              pool={pool}
              entrants={draft.entrants}
              onChange={(e) => set('entrants', e)}
              oneList={draft.oneList}
              onOneList={(on, entrants) => setDraft((d) => ({ ...d, oneList: on, entrants }))}
              initialNote={firstPick.note}
              handSet={handSetNames(draft)}
              placesByHand={draft.format === 'single-elim' && draft.slots ? 'bracket' : draft.format === 'matches' ? 'matches' : null}
            />
            <p className="small" role="status" aria-live="polite" style={{ margin: 0 }}>
              {fieldNote(plan.setup)}
              {plan.unused.length > 0 && <span className="muted"> Not in any match (left out): {plan.unused.join(', ')}.</span>}
            </p>
            <FieldColors split={fieldColorSplit(plan.setup.entrants.flatMap((e) => (e.file && byFile.get(e.file) ? [byFile.get(e.file)!.deck] : [])))} />
          </fieldset>

          <fieldset className="ev-step">
            <legend>2 · Format</legend>
            <div className="seg" role="group" aria-label="Format">
              {EVENT_FORMATS.map((f) => (
                <button key={f.key} type="button" className={draft.format === f.key ? 'on' : ''} aria-pressed={draft.format === f.key} title={f.hint} onClick={() => set('format', f.key as EventFormat)}>
                  {f.label}
                </button>
              ))}
            </div>
            <p className="muted small" style={{ margin: 0 }}>
              {EVENT_FORMATS.find((f) => f.key === draft.format)?.hint}
            </p>
            <div className="row small">
              <label className="row muted">
                {draft.format === 'matches' ? 'Default best of' : 'Best of'}
                <select value={draft.bestOf} onChange={(e) => set('bestOf', +e.target.value as BestOf)}>
                  {BEST_OF.map((b) => (
                    <option key={b} value={b}>
                      Bo{b}
                    </option>
                  ))}
                </select>
              </label>
              {draft.format === 'swiss' && (
                <>
                  <label className="row muted">
                    {draft.day2 ? 'Day 1 rounds' : 'Swiss rounds'}
                    <select value={draft.rounds} onChange={(e) => set('rounds', e.target.value === 'auto' ? 'auto' : +e.target.value)}>
                      <option value="auto">auto ({autoRounds(n)})</option>
                      {Array.from({ length: 12 }, (_, i) => i + 1).map((x) => (
                        <option key={x} value={x}>
                          {x}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="row muted">
                    Top cut
                    <select value={draft.top} onChange={(e) => set('top', +e.target.value)}>
                      {[0, 2, 4, 8, 16].map((x) => (
                        <option key={x} value={x}>
                          {x ? `Top ${x}` : 'None'}
                        </option>
                      ))}
                    </select>
                  </label>
                  {cut > 0 && !draft.day2 && (
                    <label className="row muted">
                      Top-cut seeds
                      <select value={draft.cutSeeding} onChange={(e) => set('cutSeeding', e.target.value as EventDraft['cutSeeding'])}>
                        <option value="standings">by the standings</option>
                        <option value="manual">set by hand</option>
                      </select>
                    </label>
                  )}
                </>
              )}
              {draft.format === 'round-robin' && (
                <>
                  <label className="row muted">
                    Each pairing
                    <select value={draft.times} onChange={(e) => set('times', +e.target.value)}>
                      {[1, 2, 3, 4, 5, 10].map((x) => (
                        <option key={x} value={x}>
                          ×{x}
                        </option>
                      ))}
                    </select>
                  </label>
                  {draft.times > 1 && (
                    <label className="row muted">
                      <input type="checkbox" checked={draft.mirror} onChange={(e) => set('mirror', e.target.checked)} /> mirror the seats on repeats
                    </label>
                  )}
                  <label className="row muted">
                    Groups
                    <select value={draft.groups} onChange={(e) => set('groups', +e.target.value)}>
                      {Array.from({ length: Math.max(1, Math.min(8, Math.floor(n / 2))) }, (_, i) => i + 1).map((x) => (
                        <option key={x} value={x}>
                          {x === 1 ? 'one table' : `${x} groups`}
                        </option>
                      ))}
                    </select>
                  </label>
                  {draft.groups > 1 && (
                    <label className="row muted">
                      To the bracket
                      <select value={draft.advance} onChange={(e) => set('advance', +e.target.value)}>
                        {[0, 1, 2, 3, 4].map((x) => (
                          <option key={x} value={x}>
                            {x ? `top ${x} per group` : 'none (groups only)'}
                          </option>
                        ))}
                      </select>
                    </label>
                  )}
                </>
              )}
              {draft.format === 'single-elim' && (
                <div className="seg" role="group" aria-label="Bracket arrangement">
                  <button type="button" className={draft.slots ? '' : 'on'} aria-pressed={!draft.slots} onClick={() => set('slots', null)} title="Entrants in seed order; byes go to the top seeds">
                    Seed order
                  </button>
                  <button type="button" className={draft.slots ? 'on' : ''} aria-pressed={!!draft.slots} onClick={() => set('slots', draft.slots ?? seededSlots(usedNames))} title="Place every deck (and bye) yourself">
                    Slot by slot
                  </button>
                </div>
              )}
            </div>
            {draft.format === 'swiss' && <TwoDayPicker value={draft} n={n} onChange={(d) => setDraft((x) => ({ ...x, ...d }))} />}
            {bp.slots >= 2 && <BracketBoEditor slots={bp.slots} values={draft.bracketBo} bestOf={draft.bestOf} onChange={(v) => set('bracketBo', v)} />}
            {draft.format === 'swiss' && draft.cutSeeding === 'manual' && cut > 0 && !draft.day2 && (
              <div className="ev-sub">
                {roundByRound ? (
                  <p className="small muted" style={{ margin: 0 }}>
                    Round by round: when the Swiss rounds end, the run pauses so you can order the top-cut seeds (it starts from the standings).
                  </p>
                ) : (
                  <>
                    <div className="pb-label">Top-cut seeds, best first (fixed before play)</div>
                    <SeedOrderEditor candidates={usedNames} seeds={draft.cutSeeds} size={cut} onChange={(s) => set('cutSeeds', s)} />
                  </>
                )}
              </div>
            )}
            {draft.format === 'swiss' && n >= 2 && (
              <details className="ev-sub" open={draft.pairings.length > 0 || undefined}>
                <summary className="small">Set round-1 pairings by hand{draft.pairings.length ? ` (${draft.pairings.length} set)` : ''}</summary>
                <PairingEditor names={usedNames} pairs={draft.pairings} onChange={(p) => set('pairings', p)} />
                {roundByRound ? (
                  <p className="small muted">Later rounds{draft.day2 ? ' of day 1' : ''}: the run pauses before each one so you can pair it too{draft.day2 ? '; day 2 is paired by record' : ''}.</p>
                ) : (
                  <p className="small muted">To pair later rounds{draft.day2 ? ' of day 1' : ''} as well, run round by round (step 4).</p>
                )}
              </details>
            )}
            {draft.format === 'single-elim' && draft.slots && (
              <div className="ev-sub">
                <BracketSlotsEditor names={usedNames} slots={draft.slots} onChange={(s) => set('slots', s)} />
              </div>
            )}
            {draft.format === 'matches' && (
              <div className="ev-sub">
                <MatchListEditor names={allNames} matches={draft.matches} bestOf={draft.bestOf} onChange={(m) => set('matches', m)} />
              </div>
            )}
          </fieldset>

          <fieldset className="ev-step">
            <legend>3 · Series and bots</legend>
            <div className="row small">
              <label className="row muted" title="Who is on the play in game 1 of every series">
                Game 1 on the play
                <select value={draft.game1} onChange={(e) => set('game1', e.target.value as EventDraft['game1'])}>
                  {GAME1_RULES.map((r) => (
                    <option key={r.key} value={r.key}>
                      {r.label}
                    </option>
                  ))}
                </select>
              </label>
              <label className="row muted" title="Who is on the play in games 2+">
                Later games
                <select value={draft.next} onChange={(e) => set('next', e.target.value as EventDraft['next'])}>
                  {NEXT_RULES.map((r) => (
                    <option key={r.key} value={r.key}>
                      {r.label}
                    </option>
                  ))}
                </select>
              </label>
              <RunFields {...choices} />
            </div>
            <SeedNote seed={seedChoice} />
          </fieldset>

          <fieldset className="ev-step">
            <legend>4 · The plan</legend>
            {n >= 2 && plan.problems.length === 0 ? <PlanPreview setup={plan.setup} seed={seed} lib={planLib} /> : <p className="muted small">The pairings or bracket show here once the event can run.</p>}
            <RunModeField mode={runMode} onMode={setRunMode} />
            {plan.problems.length > 0 && n > 0 && (
              <ul className="ev-problems small" aria-live="polite">
                {plan.problems.map((p) => (
                  <li key={p}>⚠ {p}</li>
                ))}
              </ul>
            )}
            <p className="small" role="status" aria-live="polite" style={{ margin: 0 }}>
              {n < 2 ? 'Pick at least 2 entrants.' : plan.problems.length ? '' : planText(plan.setup, bot, threads, measured)}
            </p>
            <div className="row">
              <button className="primary" onClick={start} disabled={!canStart}>
                ▶ Start {roundByRound ? 'round 1' : 'the event'}
              </button>
              <button onClick={shareLink}>Copy setup link</button>
              {linkMsg && <span className="muted small">{linkMsg}</span>}
            </div>
          </fieldset>
        </div>
      )}

      {(runs.length > 0 || !running) && (
        <div className="row small">
          {runs.length > 0 && <span className="muted">Your recent runs:</span>}
          {runs.map((r) => (
            <span key={String(r.id)} className="ev-run">
              <button className={`event-chip ${ev?.id === r.id ? 'on' : ''}`} aria-pressed={ev?.id === r.id} onClick={() => !running && (setEnded(null), setMatch(null), setEv(r))} disabled={running}>
                <b>{r.champion ? `🏆 ${r.champion}` : r.phase === 'done' ? 'finished' : '⏸ unfinished'}</b>
                <span>
                  {r.name ?? r.format}
                  {r.custom ? ' · custom' : ''}
                  {isPlayedSetup(r.setup) ? ' · played event' : ''}
                </span>
                <RecordedAt iso={r.date} className="muted" />
              </button>
              {r.phase !== 'done' && r.config && (playOn || !isPlayedSetup(r.setup)) && (isConstructedEvent(r) || ((teamFormatOf(r) ? teamsOn : sealedOn) && !replayRefusal(r))) && (
                <button className="small" onClick={() => resume(r)} disabled={running} title="Carry on from where it stopped (finished games are kept)">
                  ▶ Resume
                </button>
              )}
              <button
                className="ghost small"
                aria-label={`Forget the run ${r.name ?? r.id}`}
                title={forgetRunTitle(r.phase === 'done' && !isPlayedSetup(r.setup) && isConstructedEvent(r))}
                disabled={running}
                onClick={() => {
                  const counted = countedInLedger(loadLedger(), r.id);
                  forgetRun(r.id);
                  setRuns(loadRuns());
                  setForgotMsg(forgotRunText(r.name ?? r.format, counted));
                  if (ev?.id === r.id) setEv(null);
                }}
              >
                ✕
              </button>
            </span>
          ))}
          {/* the input is visually hidden but still focusable, so the label works from the keyboard too */}
          <label className="muted file-pick">
            <input type="file" className="sr-only" accept="application/json,.json" onChange={(e) => e.target.files?.[0] && load(e.target.files[0])} />
            📂 Open event file
          </label>
          {fileMsg && <span style={{ color: 'var(--red)' }}>{fileMsg}</span>}
          <span className="muted" role="status" aria-live="polite">
            {forgotMsg}
          </span>
        </div>
      )}
      {!running && !sealed && !team && <YourStatsLine refused={ledgerRefused} />}

      {ev && (
        <>
          <div className="panel flair">
            <div className="spread">
              <h2 style={{ margin: 0 }}>
                {ev.name ?? `Event ${ev.id}`} {ev.custom && <span className="tag ev-set">custom</span>}{' '}
                {playFormatLabel(ev) && <span className="tag ev-set">{playFormatLabel(ev)}</span>}
                {isPlayedSetup(ev.setup) && (
                  <span className="tag ev-hand" title="People played in this event: it counts toward no rating, deck record or bot statistic">
                    played event
                  </span>
                )}
              </h2>
              <span className="muted small">
                {ev.format} · {tierLabel(ev.bot)} bots{ev.config ? ` · seed ${ev.config.seed}` : ''}
                {(ev.phase === 'done' || ev.phase === 'stopped') && <RecordedAt iso={ev.date} prefix=" · recorded " />}
              </span>
            </div>
            {arrangedNote(ev.setup) && <p className="small muted" style={{ margin: '4px 0 0' }}>{arrangedNote(ev.setup)}</p>}
            <TwoDayLine setup={ev.setup} facts={days} />
            {playFormatNote(ev) && <p className="small muted" style={{ margin: '4px 0 0' }}>{playFormatNote(ev)}</p>}
            {running && prog && (
              <div className="run-progress">
                <div className="bar">
                  <div style={{ width: `${Math.round(frac * 100)}%` }} />
                </div>
                <span className="small muted" role="status" aria-live="polite">
                  {pause ? 'Paused' : stageText(ev)} · {prog.games} / ~{prog.estimate} games{pause ? '' : ` · ${rate ? `${rate.toFixed(1)} games/s` : 'starting…'}`}
                </span>
              </div>
            )}
            {running && (
              <div className="row" style={{ marginTop: 6 }}>
                <button onClick={stop}>■ Stop{pause ? ' and save' : ''}</button>
                <span className="muted small">Stopped runs are saved here and can be resumed.</span>
              </div>
            )}
            {pause && <PausePanel pause={pause} ev={ev} onChange={setPause} onGo={go} />}
            {played && (
              <WaitingMatches
                waiting={played.waiting}
                ev={ev}
                inProgress={playedState?.current?.game ?? null}
                canPlay={!playing}
                onPlay={(w) => setPlaying({ pg: played, w })}
                onRecord={setRecording}
              />
            )}
            {saveRefused && running && (
              <p className="small" role="alert" style={{ color: 'var(--red)' }}>
                ⚠ This browser refused to save the event as it goes (its storage is full or blocked). Keep this page open, or free some space: closing it now loses the
                results since the last save.
              </p>
            )}
            {ev.phase === 'stopped' &&
              !running &&
              (ended?.kind === 'failed' ? (
                <p className="small" style={{ color: 'var(--red)' }}>
                  ⚠ The tournament was abandoned because a game failed: {ended.error}. Finished matches can still be watched.
                </p>
              ) : (
                <p className="muted small">{ended?.kind === 'stopped' ? 'Stopped by you.' : 'Stopped early.'} Finished matches can still be watched, and “Resume” carries on from here.</p>
              ))}
            {ev.champion && ev.phase === 'done' && <Champion name={ev.champion} lib={lib} note={championNote(ev, evSlots)} list={ev.decks[ev.champion]} team={championTeam(ev, deckLink)} />}
            {liveMatches.length > 0 && (
              <div>
                <div className="pb-label">Now playing</div>
                <div className="round-list">
                  {liveMatches.map((m, k) => (
                    <div key={k} className="watch-live-row">
                      <button className="match-row live" onClick={() => open(m)} disabled={!m.games.length}>
                        <span>{m.a}</span>
                        <b>
                          {m.score[0]}–{m.score[1]}
                        </b>
                        <span>{m.b}</span>
                      </button>
                      {watchLive(m) && <WatchButton onWatch={() => setWatch(watchLive(m))} ariaLabel={`Watch ${m.a} vs ${m.b} as a spectator`} />}
                    </div>
                  ))}
                </div>
              </div>
            )}
            {evSlots >= 2 && (ev.bracket.length > 0 || ev.phase !== 'done') && (
              <div className="ev-bracket-wrap">
                <Bracket rounds={ev.bracket} size={evSlots} seeds={ev.seeds ?? []} champion={ev.champion} lib={lib} onOpen={open} />
              </div>
            )}
          </div>

          {ev.phase === 'done' && <EventSummary ev={ev} />}
          {sealedFormatOf(ev) && (
            <Suspense fallback={null}>
              <SealedPanel ev={ev} />
            </Suspense>
          )}
          {teamFormatOf(ev) && (
            <Suspense fallback={null}>
              <TeamPanel ev={ev} deckLink={deckLink} />
            </Suspense>
          )}
          {ev.phase === 'done' && !lib.players && (
            <div className="panel">
              <EventColorsPanel facts={eventColors(ev)} />
            </div>
          )}

          <div className="grid cols-2">
            <div className="panel scroll-x">
              <div className="spread">
                <h3 style={{ marginTop: 0 }}>{standingsTitle(kind, ev.phase === 'done')}</h3>
                {!running && (
                  <button className="ghost small" onClick={downloadEvent}>
                    ⬇ Download JSON
                  </button>
                )}
              </div>
              {ev.groups ? <GroupTables groups={ev.groups} rows={ev.standings} advance={ev.setup?.advance ?? 0} lib={lib} /> : <StandingsTable rows={ev.standings} cut={kind === 'swiss' ? evSlots : 0} lib={lib} full day2={madeDay2} />}
              <ByDeckSummary ev={{ ...ev, entrants: ev.setup?.entrants.map((e) => e.name) ?? Object.keys(ev.decks) }} lib={lib} />
            </div>
            <div className="panel">
              <h3 style={{ marginTop: 0 }}>Rounds</h3>
              {ev.rounds.length ? <RoundList rounds={ev.rounds} onOpen={open} openLast={running} lib={lib} day1={days?.day1Rounds} /> : <p className="muted small">{kind === 'single-elim' ? 'Bracket only: see above.' : 'No rounds yet.'}</p>}
            </div>
          </div>
        </>
      )}
      {match && ev && opened && <MatchModal m={match} decks={opened.decks} blankEddies={opened.blankEddies} refused={opened.refused} games={opened.games} deckLink={deckLink} bot={ev.bot} lib={lib} onClose={() => setMatch(null)} simVersion={ev.simVersion} bestOf={ev.config?.bestOf} person={!!match.b && matchKind(ev.setup, match.a, match.b) !== 'bots'} />}
      {watch && <WatchHost target={watch} onClose={() => setWatch(null)} />}
      {recording && played && (
        <RecordResultDialog
          w={recording}
          bestOf={waitingMatch(ev, recording)?.bestOf ?? ev?.config?.bestOf ?? 3}
          round={waitingMatch(ev, recording)?.round ?? ''}
          onSave={(r) => played.record(recording.id, r, waitingMatch(ev, recording)?.bestOf ?? ev?.config?.bestOf ?? 3)}
          onClose={() => setRecording(null)}
        />
      )}
      {playing && ev && (
        <Suspense fallback={<p className="muted">Loading the game board…</p>}>
          <TourneyGame
            played={playing.pg}
            first={playing.w}
            ev={ev}
            coach={playedState?.coach === true}
            current={playedState?.current ?? null}
            onSave={onGameSave}
            onClose={() => setPlaying(null)}
          />
        </Suspense>
      )}
    </div>
  );
}

/** The champion team's players and their decks (a team event only). */
const championTeam = (ev: TourneyEvent, deckLink: (player: string) => string | undefined) =>
  ev.champion ? readTeams(ev)?.teams[ev.champion]?.map((p) => ({ player: p, list: ev.decks[p]!, href: deckLink(p) })) : undefined;

const championNote = (ev: TourneyEvent, slots: number) => {
  const kind = ev.setup?.format ?? 'swiss';
  if (kind === 'round-robin') return ev.bracket.length ? 'won the bracket after the groups' : 'top of the round-robin table';
  if (kind === 'single-elim') return `won a bracket of ${slots}`;
  return slots ? `won the top ${ev.seeds?.length ?? slots}` : 'top of the Swiss standings';
};

/** The pause between rounds: read the standings, set the coming round's pairings (Swiss) or the top-cut seeds. */
function PausePanel({ pause, ev, onChange, onGo }: { pause: Pause; ev: TourneyEvent; onChange: (p: Pause) => void; onGo: () => void }) {
  const { step } = pause;
  const names = Object.keys(ev.decks);
  const opps = new Map(ev.standings.map((s) => [s.deck, new Set(s.opps)]));
  const met = (a: string, b: string) => opps.get(a)?.has(b) ?? false;
  const problems =
    step.stage === 'swiss'
      ? forcedPairProblems(names, pause.pairs, met)
      : step.stage === 'cut'
        ? pause.seeds.length < 2 || (pause.seeds.length & (pause.seeds.length - 1)) !== 0
          ? [`a top cut needs 2, 4, 8 or 16 seeds (you have ${pause.seeds.length})`]
          : []
        : [];
  const d = dayTwoOf(ev.setup);
  // a sealed or a team event is paired by record and cut by the standings
  const fixed = !!sealedFormatOf(ev) || !!teamFormatOf(ev);
  const rebuilt = step.stage === 'swiss' && Object.values(readSealed(ev)?.players ?? {}).some((p) => p.earlier?.some((x) => x.until === step.round - 1));
  const what = step.stage === 'swiss' && d ? (step.day2 ? `day 2, round ${step.round - d.day1} of ${d.rounds}` : `day 1, round ${step.round} of ${d.day1}`) : step.stage === 'swiss' ? `Swiss round ${step.round} of ${step.of}` : step.stage === 'cut' ? 'the top cut' : step.stage === 'bracket' ? `bracket round ${step.round} of ${step.of}` : `round ${step.round} of ${step.of}`;
  return (
    <section className="ev-pause" aria-label="Paused between rounds">
      <h3 style={{ margin: '0 0 4px' }}>Paused: {what} is next</h3>
      <p className="small muted" style={{ margin: 0 }}>
        The standings below are up to date. Progress is saved in this browser.
      </p>
      {step.day2 && (
        <p className="small muted" style={{ margin: '4px 0 0' }}>
          {step.stage === 'cut' ? 'The top cut is seeded by the standings.' : 'Day 2 is paired by record among the players who made it.'}
        </p>
      )}
      {rebuilt && (
        <p className="small muted" style={{ margin: '4px 0 0' }}>
          Every player has opened another pack and built the deck anew.
        </p>
      )}
      {step.stage === 'swiss' && !step.day2 && !fixed && (
        <PairingEditor names={names} pairs={pause.pairs} met={met} onChange={(pairs) => onChange({ ...pause, pairs })} />
      )}
      {step.stage === 'cut' && !step.day2 && !fixed && (
        <>
          <div className="pb-label">Top-cut seeds, best first (from the standings; reorder or swap in other decks)</div>
          <SeedOrderEditor candidates={ev.standings.map((s) => s.deck)} seeds={pause.seeds} size={step.seeds?.length ?? pause.seeds.length} onChange={(seeds) => onChange({ ...pause, seeds })} />
        </>
      )}
      {problems.length > 0 && (
        <ul className="ev-problems small">
          {problems.map((p) => (
            <li key={p}>⚠ {p}</li>
          ))}
        </ul>
      )}
      <div className="row" style={{ marginTop: 6 }}>
        <button className="primary" onClick={onGo} disabled={problems.length > 0}>
          ▶ Play {what}
        </button>
      </div>
    </section>
  );
}

/** The event as planned before a game is played: round 1 (Swiss), the bracket, the round-robin schedule or the match list. */
function PlanPreview({ setup, seed, lib }: { setup: EventSetup; seed: number; lib: Lib }) {
  const names = setup.entrants.map((e) => e.name);
  const none = () => undefined;
  const view = (a: string, b: string | null, extra: Partial<MatchView> = {}): MatchView => ({ a, b, score: [0, 0], winner: b ? '' : a, ...extra });
  if (setup.format === 'swiss') {
    const r1 = swissRound1(names, seed, setup.pairings?.[1] ?? []);
    const d = dayTwoOf(setup);
    const c = setup.cutSeeds?.length || (d ? bracketPlan(setup, names.length).decks : cutSize(setup.top ?? 0, names.length));
    const later = [
      setup.rounds === 1 ? '' : `rounds 2–${setup.rounds} are paired by record as results come in`,
      d ? `the players with ${d.minPoints} or more points play ${d.rounds} more on day 2` : '',
      c ? `the top ${c} play a bracket` : '',
    ]
      .filter(Boolean)
      .join(', then ');
    return (
      <div className="grid">
        <RoundList rounds={[{ round: 1, matches: r1.map((m) => view(m.a, m.b, m.set ? { set: true } : {})) }]} onOpen={none} openFirst lib={lib} />
        <p className="small muted" style={{ margin: 0 }}>
          Round 1 exactly as it will be paired with seed {seed}. {later && `${later[0]!.toUpperCase()}${later.slice(1)}.`}
        </p>
      </div>
    );
  }
  if (setup.format === 'single-elim') {
    const slots = setup.bracket ?? seededSlots(names);
    const first = Array.from({ length: slots.length / 2 }, (_, k) => {
      const a = slots[2 * k] ?? null;
      const b = slots[2 * k + 1] ?? null;
      return a === null ? view(b ?? '', null) : view(a, b);
    });
    return (
      <div className="ev-bracket-wrap">
        <Bracket rounds={[{ name: roundName(slots.length), matches: first }]} size={slots.length} seeds={setup.bracket ? [] : names} champion={null} lib={lib} onOpen={none} />
      </div>
    );
  }
  if (setup.format === 'round-robin') {
    const groups = groupSplit(names, setup.groups ?? 1);
    const scheds = groups.map((g) => roundRobinSchedule(g, setup.times ?? 1, setup.mirror ?? false));
    const len = Math.max(0, ...scheds.map((s) => s.length));
    const rounds = Array.from({ length: len }, (_, ri) => ({ round: ri + 1, matches: scheds.flatMap((s) => s[ri] ?? []).map((x) => view(x.a, x.b)) }));
    return (
      <div className="grid">
        {groups.length > 1 && (
          <ul className="small ev-groups">
            {groups.map((g, i) => (
              <li key={i}>
                <b>{groupName(i)}:</b> {g.join(', ')}
              </li>
            ))}
          </ul>
        )}
        <RoundList rounds={rounds} onOpen={none} openFirst lib={lib} />
      </div>
    );
  }
  const rounds = expandMatchList(setup.matches ?? [], setup.bestOf).map((r) => ({ round: r.round, matches: r.matches.map((m) => view(m.a, m.b, m.bestOf !== setup.bestOf ? { bestOf: m.bestOf } : {})) }));
  return <RoundList rounds={rounds} onOpen={none} openFirst lib={lib} />;
}

/** End-of-event numbers: games, first-player edge, upsets, best and worst records. */
function EventSummary({ ev }: { ev: TourneyEvent }) {
  const all = [...ev.rounds.flatMap((r) => r.matches), ...ev.bracket.flatMap((r) => r.matches)].filter((m) => m.b);
  const games = all.flatMap((m) => m.games);
  // a result recorded by hand has no seat or turns: it is left out of the seat and length figures
  const timed = games.filter((g) => g.by !== 'hand');
  const firstWins = timed.filter((g) => g.winner !== 'tie' && g.winner === g.first).length;
  const decided = timed.filter((g) => g.winner !== 'tie').length;
  const seeds = ev.seeds ?? [];
  const upsets = ev.bracket.flatMap((r) => r.matches).filter((m) => m.b && seeds.indexOf(m.winner) > seeds.indexOf(m.winner === m.a ? m.b : m.a)).length;
  const series = all.filter((m) => (m.bestOf ?? ev.config?.bestOf ?? 3) > 1);
  const sweep = series.filter((m) => m.games.length > 1 && Math.min(...m.score) === 0 && m.games.every((g) => g.winner !== 'tie')).length;
  const avgTurns = timed.length ? timed.reduce((a, g) => a + g.turns, 0) / timed.length : 0;
  const best = [...ev.standings].sort((a, b) => b.playW + b.drawW - (a.playW + a.drawW) || a.games - b.games)[0];
  return (
    <div className="dp-tiles">
      <StatTile value={games.length} label="games played" />
      <StatTile value={decided ? `${Math.round((100 * firstWins) / decided)}%` : '—'} label="won by the player going first" />
      <StatTile value={avgTurns.toFixed(1)} label="average turns per game" />
      {series.length > 0 && <StatTile value={`${Math.round((100 * sweep) / series.length)}%`} label="series won without dropping a game" />}
      {seeds.length > 0 && ev.bracket.length > 0 && <StatTile value={upsets} label="bracket upsets (lower seed won)" />}
      {best && <StatTile value={best.playW + best.drawW} label={`most game wins: ${best.deck}`} />}
    </div>
  );
}
