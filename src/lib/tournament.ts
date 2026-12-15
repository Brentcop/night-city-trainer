// Tournament engine shared by the CLI (scripts/tournament.ts) and the in-browser runner (Tournaments → Run).
// The standard event: Swiss rounds (3 match points per win, no avoidable rematches, bye to the lowest-ranked deck
// without one), then an optional single-elimination top cut seeded 1vN, 2v(N-1)… Matches are best-of-1 or best-of-3;
// game 1's seat is a coin flip from the match seed and after each game the loser goes first.
// Other formats and hand-arranged events (pairings set by hand, manual top-cut seeds, a fixed bracket, round robin,
// a match list, Bo5, first-player rules) take an EventSetup: src/lib/eventFormats.ts, re-exported here, holds those
// rules and the seed scheme. Every game keeps its seed and seat, so any game can be replayed exactly with makeBot() on
// the same code (see SIM_VERSION): same code + same seed + same setup = same event.
import { makeTierBot, type BotChoice } from '../ai/tiers';
import { deckFingerprint } from '../engine/deck';
import type { GameOptions } from '../engine/engine';
import type { DeckList } from '../engine/types';
import { createRunManifest, type RunManifest } from './runManifest';
import type { PlayFormat } from './playFormat';
import type { FieldDrawRecord } from './mixedField';
import type { SealedBlock } from './sealedRecord';
import type { TeamBlock } from './teamRecord';
import { RULES_VERSIONS } from './rulesVersions';
import {
  avgGames,
  bracketBo,
  bracketBoShift,
  bracketOrder,
  bracketPlan,
  bracketRounds,
  cutSize,
  dayTwoOf,
  estimateGames,
  eventShape,
  expandMatchList,
  fieldMode,
  firstPlayer,
  forcedPairProblems,
  formatLabel,
  groupName,
  groupSeeds,
  groupSplit,
  hashBit,
  isPlainSetup,
  isPlayedSetup,
  isStandardSetup,
  matchSeedBase,
  pairingRng,
  rankByBracket,
  roundName,
  roundRobinSchedule,
  seededSlots,
  setupProblems,
  swissPairings,
  winsNeeded,
  type BestOf,
  type EventSetup,
  type ForcedPair,
} from './eventFormats';

export * from './eventFormats';

/** easy | medium | hard | mixed (older events use fast | lookahead | deep). */
export type BotLevel = BotChoice | 'fast' | 'lookahead' | 'deep';

/** The bots used for tournament games. Seat A uses `seed`, seat B `seed + 7777`, same as the CLI worker. */
export function makeBot(level: string, seed: number) {
  return makeTierBot(level, seed);
}

/** Decks as they enter a game: sideboards play no part, so they are dropped (keeps replays identical everywhere). */
export const gameDeck = (d: Pick<DeckList, 'name' | 'legends' | 'main'>): DeckList => ({ name: d.name, legends: [...d.legends], main: [...d.main], sideboard: [] });

/**
 * Version of the engine, bots and event rules that recorded an event. Bump when results for a seed change.
 * 2: the 2026-11 review fixes, which landed together: engine rules and card scripts, bot choices and fair hidden
 *    information, backtracking Swiss pairing and the hash-based tie-break.
 * 3: Legends to the field (backlog ENG-14): a face-up Legend with a cost can also be played by paying its cost without
 *    Go Solo (4.5: keeps its orientation, enters with Lag), and a Legend may help pay for its own Go Solo (spent first,
 *    still enters ready). Bots consider both. (Ordering your own pending effects, ENG-3, is opt-in for human seats and
 *    changes no bot game.)
 * 4: findings from the first decision-telemetry run: the lookahead bot values a reaction (block, Call, Quick Program or
 *    ability) by playing the attack out in a clone instead of projecting its result statically, so fight and steal
 *    triggers it arms (Safety Override) count; this is what changes fixed-seed games. Also: an attack on a Unit ends if
 *    the target is readied without a permission to attack ready Units (9.21.3, ENG-7; no current card does it).
 * 5: the official Rules FAQ conformance pass (backlog ENG-16, tests/faq/): card scripts and two engine details brought in
 *    line with the FAQ rulings. Scripts: All is Lost must add a trashed Unit; Appetite for Destruction and Safety Override
 *    choose their friendly Unit on resolution; Dexter DeShawn (Off the Grid), Wakako Okada and Padre always offer both
 *    Call modes; El Sombrerón chooses which max Gig; Kerry Eurodyne (Last Rockerboy), Judy Álvarez (Nothing to Doubt),
 *    Padre's and Wakako's {Spend}, River Ward and Overwatch (discard now part of the effect) can be activated when they
 *    would do nothing; Dum Dum may pick a Unit with no Gear; Gilded Matón and Placide offer their optional cost with no
 *    target; Alt Cunningham's reductions stack and are fixed on resolution; Corporate Surveillance and Memory Relapse may
 *    pick a spent Unit; Goro Takemura (Losing His Way) needs a face-up Legend; Yorinobu (Steel Dragon) counts its own
 *    defeat; Rogue Amendiares (Queen) reads the turn's steal history; Misty may name Legend; Zetatech Faceplate resolves
 *    after being moved. Engine: "must attack if it can" lasts its whole duration (a readied Unit must attack again), and
 *    the steal history records the Gig value and the stealer's power. The golden replays did not move.
 *    2026-11-11 fresh baseline: every recorded event was wiped and re-recorded on version 5. The Hard bot (and the
 *    coach) also read src/data/impact.json, which that baseline's `sim analyze` regenerated, so Hard games moved with
 *    no code change; no event recorded with the old table remains. Regenerating impact.json after events are recorded
 *    changes their Hard games too: bump this version then.
 * 6: the bots' evaluation switched to the fitted weights (DEFAULT_WEIGHTS = `calibrated-2026-11` + rivalLethal 400; the
 *    old hand weights are the named set `hand-2026-10`), so Medium, Hard, the legacy `deep` bot and the coach play
 *    differently (Easy never reads the weights). Hard also drops card impact and its mulligan keep (`mulligan: 'plain'`),
 *    so its games no longer depend on src/data/impact.json. 2026-11-12: every recorded event was re-recorded on version 6
 *    with its own field, format, seed and date (docs/IMPROVEMENT_BACKLOG.md WP-D1, switch-on).
 * 7: Hard picks the card it sells by rollout among its 3 most sellable (`sellLookahead: 3`; whether to sell stays the
 *    rule), so Hard games play differently; Easy and Medium are unchanged. 2026-11-12: every recorded event was
 *    re-recorded on version 7 with its own field, format, seed and date (docs/IMPROVEMENT_BACKLOG.md WP-D1).
 * 8: the bot review of 2026-11-13. DEFAULT_WEIGHTS.goSolo 0 (the fitted −50.6 is kept in the named set) and the
 *    ordinary Legend play is no candidate when Go Solo costs no more (dominatedLegendPlay); this turn's power counts
 *    only where it can still matter this turn (evalPower) and the next-turn steal estimate uses next turn's power and
 *    respects cantAttack locks; harm effects during an attack prefer the rival Unit in the fight; bottomdeckOwn gives
 *    up the least valuable Unit; Misty names the deck's commonest type; Fool on the Hill's rival choice reads the
 *    revealed cards. Medium, Hard, the legacy deep / hard-v1 bots, the coach and the reviewer's oracle play
 *    differently; Easy too (the fast policy's sub-choices, plus easyGuard: it skips Programs that would do nothing).
 *    Measured in docs/BOT_TOOLKIT.md §6. 2026-11-13: every recorded event was re-recorded on version 8 with its own
 *    field, format, seed and date (docs/IMPROVEMENT_BACKLOG.md WP-D1).
 * 9: whole-list reads. A seat's own Gig plan (planFor) and both seats' archetypes (seatArchetype, read by matchupRead,
 *    the coach's tips and evalCalibration) come from every card the seat owns (ownedCards), wherever it is, instead of
 *    from the cards in its zones, cached at first use on the game object or the agent. The live game and every copy of
 *    it, and the live bot, its rollout agents and the coach, now score alike (tests/gig-plan-consistency.test.ts).
 *    Hard, Medium and Easy play differently (Easy's live plan used to be frozen at its first Gig choice, after some
 *    sales), as do the legacy deep / hard-v1 bots, the coach and the reviewer's oracle. Measured in
 *    docs/BOT_TOOLKIT.md §6. 2026-11-14: every recorded event was re-recorded on version 9 with its own field, format,
 *    seed and date (docs/IMPROVEMENT_BACKLOG.md WP-D1).
 * 10: the Gig plan reads Street Cred parity apart from Gig parity (REVIEW_2026-11-24 B4 / C.1, src/ai/knowledge.ts): the
 *    cards that want an even Street Cred (Field Operator, Memory Relapse, Pacifica Netrunner) are `credEven`, scored by
 *    planScore when the Street Cred is even, no longer `parity` (one even and one odd Gig, which with two Gigs made an
 *    odd Street Cred); Bootleg Black Sapphire Show and Jackie Welles keep `parity`. Every deck holding one of the three
 *    cards plays differently on every tier (Easy's Gig sub-choices read the plan too), as do the coach and the
 *    reviewer's oracle. Measured in docs/BOT_TOOLKIT.md §6 (2026-11-24). Recorded events, ratings and evidence stay on
 *    version 9 until the rating series re-rates.
 * 11: ready sources kept for tricks (REVIEW_2026-11-24 B1 / C.2, src/ai/eval.ts readyTrickTerm): `readyTrick` 12 in
 *    DEFAULT_WEIGHTS, so a ready payment source kept for a Quick Program in hand on the rival's coming turn counts (only
 *    up to what could be cast, nothing while the rival has no Unit). Medium, Hard, the coach and the reviewer's oracle
 *    play differently; Easy does not read the weights. Measured in docs/BOT_TOOLKIT.md §6 (2026-11-24 and 25).
 * 12: the matchup profiles dropped (REVIEW_2026-11-24 B6 / C.6): Medium and Hard (and hard-main), the coach and the
 *    reviewer's play-out bots evaluate with DEFAULT_WEIGHTS for every matchup, no longer multiplied by
 *    src/ai/profiles.tuned.json by each deck's archetype (tuned on the hand weights). The legacy `deep` / `hard-v1` bots
 *    and COACH_CONFIG_V1 keep them. Measured in docs/BOT_TOOLKIT.md §6 (2026-11-24 to 26).
 * 13: known cards in the rival's hand (REVIEW_2026-11-25 C5 / C.7): the state records the cards both players know are
 *    in a hand (`PlayerState.shown`: revealed into it, or taken into it from a public zone), and `hideInfo` keeps them
 *    in every projection and play-out world of the bots, the coach and the reviewer's oracle, re-dealing only the rest.
 *    A game where such a card comes into a hand has the new field in its state (another stateHash). Measured in
 *    docs/BOT_TOOLKIT.md §6 (2026-11-26).
 * 14: Hard plays the "CPF" settings (REVIEW_2026-12-09 round 2; src/ai/tiers.ts HARD_WEIGHT_CHANGES, payEngine,
 *    freeCallFirst): latent credit for an equipped spend-trigger Gear, a free-Call Gear that can still Call and a castable
 *    Quick Program in hand, the corrected card values and Gig plan, and the keep order's state credit, so Hard keeps and
 *    plays the cards it used to sell (Arasaka Emergency Radioport, Synapse Burnout as a reaction, Take Control, Safety
 *    Override, Zetatech Faceplate). Adopted on the owner's decision of 2026-12-09, not on a measured gain: held out against
 *    Hard v13, 50.5% [49.0, 52.0] (target set) and 52.3% [50.3, 54.3] (top set); docs/BOT_TOOLKIT.md §6. Hard, hard-main,
 *    the mixed tier's Hard seats and the reviewer's Hard check play differently. With it, six card rulings of the card
 *    audit of 2026-12-09 (tests/rules-audit-2026-12-09.test.ts): We Gotta Live Together, (Don't Fear) The Reaper and The
 *    Relic let the triggers they cause wait until they finish (The Relic bottom-decks its host first), Alt Cunningham:
 *    Mother of Daemons draws even after leaving play, Maman Brigitte offers her discard with no rival unequipped Unit,
 *    and Towerfall bottom-decks its Units in a random order (g.bottomDeckAll); these move games of every tier.
 *    Hard also plays drawAhead 2 (src/ai/heuristic.ts: its two best main-phase rollouts re-checked in 2 worlds through
 *    its own next turn), added 2026-12-10 before the version was released, after the calibration against human results
 *    the owner asked for (docs/BOT_TOOLKIT.md §6 "SIM_VERSION 14, continued"); about twice CPF's time a game.
 *    Recorded events, rating runs and ratings stay on version 13 until the rating series re-rates.
 * 15: Hard plays modeFix (bot audit 2026-12-13, src/ai/heuristic.ts modeFixChoice): a Legend's Call outside an attack
 *    takes the draw and inside one the fight effect, as strong players did at the Chicago regional, and the effect-mode
 *    misfires M1-M6 are fixed; its own play-out bots answer with the same rule. Held out against Hard v14 (duplicate
 *    format, the meta lists as the field): 52.4% [51.8, 53.1] on the 35 Muamar lists (7,808 games) and 51.8% [51.1, 52.5]
 *    on the 15 RRG/RRB lists (7,344 games); docs/BOT_TOOLKIT.md §6. Adopted on the owner's "Yes, adopt v15" (2026-12-14).
 *    Hard, hard-main, the mixed tier's Hard seats and the reviewer's Hard check play differently; Easy, Medium and the
 *    coach do not. Recorded events, rating runs and ratings stay on version 14 until the rating series re-rates.
 * 16: Hard plays D6W3 (deep 6, deepWorlds 3, clampDeep; src/ai/tiers.ts): its best 6 main-phase options rolled out
 *    instead of 3, each in 3 shared worlds, the play-outs clamped; drawAhead, which needs one world, no longer runs.
 *    Measured on version-15 code against Hard v15 (duplicate format, the 7 meta lists as the field): held out 52.9%
 *    [50.8, 54.9] (714 pairs); about 1.45 times its time a game; no more decks moved than chance in the per-deck report;
 *    against people's Season-1 results neither closer nor farther (could not tell). docs/BOT_TOOLKIT.md §6. Adopted on the
 *    owner's "Yes, adopt v16" (2026-12-15). Hard, hard-main, the mixed tier's Hard seats and the reviewer's Hard check
 *    play differently; Easy, Medium and the coach do not. Recorded events, rating runs and ratings stay on the versions
 *    they were recorded with (14 and before; none was recorded on 15) until the rating series re-rates.
 * Events without `simVersion` predate all of these and no longer replay identically.
 */
export const SIM_VERSION = 16;

export interface GameRec {
  seed: number;
  first: 0 | 1; // 0 = deck A on the play
  winner: 0 | 1 | 'tie';
  turns: number;
  reason: string;
  /** telemetry for deck A (only when the job asked for it) */
  summary?: import('../analysis/summarize').PlayerSummary;
  /**
   * A played event's game that no bot simulated (src/lib/playedEvent.ts): 'you' = played on this device's board against
   * the bot (`replay` is its practice replay's id), 'hand' = its result recorded by hand (no replay, no turns). Absent
   * on every simulated game.
   */
  by?: 'you' | 'hand';
  /** the practice replay of a game you played (`by: 'you'`) */
  replay?: string;
}
export interface MatchRec {
  a: string;
  b: string | null; // null = bye
  games: GameRec[];
  winner: string; // '' while in progress
  score: [number, number];
  live?: boolean;
  /** paired by hand ("set by you"); absent on algorithm pairings */
  set?: true;
  /** best-of of this match when it differs from the event's (a Bo5 final, a Bo5 line of a match list) */
  bestOf?: number;
  /** a team match: how its players were paired (game k is the k-th pair); absent on every other match */
  pick?: TeamPick;
}
/** A team match's pairings (src/lib/teamRecord.ts): the side that picked first, and the pairs in the order picked. */
export interface TeamPick {
  first: 0 | 1;
  /** [player of side A, player of side B] by their places in the teams; the first two picked, the third left over */
  pairs: [number, number][];
}
export interface StandingRow {
  deck: string;
  mp: number;
  mw: number;
  ml: number;
  gw: number;
  gl: number;
  opps: string[];
  omw: number;
  gwp: number;
  /** extra stats for the end-of-event table */
  turns: number;
  games: number;
  playW: number;
  playG: number;
  drawW: number;
  drawG: number;
}
export interface TourneyConfig {
  name: string;
  /** Swiss rounds, both days of a two-day event (other formats: the rounds they play before any bracket) */
  rounds: number;
  top: number; // 0 = no top cut (other formats: decks in the bracket)
  bestOf: BestOf;
  bot: BotLevel;
  seed: number;
}
export interface TourneyEvent {
  id: number | string;
  name?: string;
  date: string;
  bot: string;
  format: string;
  config?: TourneyConfig;
  decks: Record<string, { id?: string; file?: string; legends: string[]; main: string[]; sideboard?: string[] }>;
  rounds: { round: number; matches: MatchRec[] }[];
  standings: StandingRow[];
  bracket: { name: string; matches: MatchRec[] }[];
  seeds?: string[]; // top-cut seeds in rank order
  champion: string | null;
  phase?: 'swiss' | 'rounds' | 'top' | 'done' | 'stopped';
  progress?: { games: number; estimate: number };
  /** SIM_VERSION the event was recorded with; absent on events from the earlier engine and bots. */
  simVersion?: number;
  manifest?: RunManifest;
  /**
   * How the event was arranged (src/lib/eventFormats.ts EventSetup): format, entrants, pairings set by hand, top-cut
   * seeds, bracket, match list, best-of per round, first-player rules. Absent on a plain Swiss event.
   */
  setup?: EventSetup;
  /**
   * Not a standard event (Swiss paired by the algorithm, top cut seeded by the standings): another format, or pairings
   * or seeds set by hand. Its games still count for ratings and head-to-heads; titles, top-8s, finishes and Swiss
   * records skip it.
   */
  custom?: true;
  /**
   * The format it is played in when that is not constructed (src/lib/playFormat.ts: sealed or team play): here, on the
   * event, whatever its setup. Absent on every constructed event. No constructed statistic reads an event that carries it.
   */
  playFormat?: PlayFormat;
  /** A sealed event's pools and earlier decks (src/lib/sealedRecord.ts); absent on every other event. */
  sealed?: SealedBlock;
  /** A team event's teams and the captains' estimates (src/lib/teamRecord.ts); absent on every other event. */
  teams?: TeamBlock;
  /**
   * A drawn field's record (src/lib/mixedField.ts: the command line's --field-size): its size, random share, seed, base,
   * colour weights and how each seat was filled. Absent on every other event. With a deck entered twice the event is custom.
   */
  fieldDraw?: FieldDrawRecord;
  /** round-robin groups (format round-robin with groups) */
  groups?: { name: string; decks: string[] }[];
  /**
   * A played event's own settings as the runner saves it (src/lib/playedEvent.ts): the coach during your games, and
   * your game in progress with its save (src/lib/savedGames.ts), so Resume continues it. Never set by runTournament.
   */
  played?: PlayedRunState;
}
/** What a saved played event carries besides its results (TourneyEvent.played). */
export interface PlayedRunState {
  /** "Coach during my matches" (off by default; the board's own Coach setting is not read or changed) */
  coach?: boolean;
  /** your game being played: its game id (playedEvent.ts gameId) and its save, read back as untrusted */
  current?: { game: string; save: unknown };
}
/** When a missing Legend becomes a blank Eddie (GameOptions.blankEddies; sealed play only). */
export type BlankEddies = NonNullable<GameOptions['blankEddies']>;
export interface GameJob {
  a: DeckList;
  b: DeckList;
  seed: number;
  first: 0 | 1;
  bot: string;
  /** record telemetry and return deck A's summary */
  trace?: boolean;
  /** sealed play with fewer than 3 Legends (RunOptions.blankEddies); constructed jobs do not have the key */
  blankEddies?: BlankEddies;
}
/** Play one game (in a worker pool, a thread, or inline) and report the result. */
export type PlayGame = (job: GameJob) => Promise<GameRec>;

const floor3 = (x: number) => Math.max(1 / 3, x);

export function computeStandings(st: Map<string, StandingRow>): StandingRow[] {
  const mwp = (s: StandingRow) => floor3(s.mw / Math.max(1, s.mw + s.ml));
  return [...st.values()]
    .map((s) => {
      const real = s.opps.filter((o) => o !== 'BYE');
      return { ...s, opps: [...s.opps], omw: real.length ? real.reduce((a, o) => a + mwp(st.get(o)!), 0) / real.length : 0, gwp: floor3(s.gw / Math.max(1, s.gw + s.gl)) };
    })
    .sort((a, b) => b.mp - a.mp || b.omw - a.omw || b.gwp - a.gwp || a.deck.localeCompare(b.deck));
}

/** A point where a run can pause (round by round) and take input: before each round, and before the top cut is seeded. */
export interface RoundStep {
  /** swiss: a Swiss round; rounds: a round-robin or match-list round; cut: seeding the top cut; bracket: a bracket round */
  stage: 'swiss' | 'rounds' | 'cut' | 'bracket';
  /** 1-based round within the stage (0 for 'cut'); a two-day event's Swiss rounds are numbered on through day 2 */
  round: number;
  /** rounds in the stage */
  of: number;
  /** a day-2 round of a two-day event (its pairings can't be set by hand), or the cut that follows one */
  day2?: true;
  /** a snapshot of the event so far */
  event: TourneyEvent;
  /** 'cut': the seeds the standings give, best first */
  seeds?: string[];
}
/** What a pause can hand back: pairings set by hand for the coming Swiss round, or the top-cut seeds in order. */
export interface RoundInput {
  pairs?: ForcedPair[];
  seeds?: string[];
}

/**
 * An event whose entrants are teams (src/lib/teamRecord.ts): `decks` are the players', the standings, pairings and bracket
 * are of the teams, and a match is a fixed number of games between players, all of them played.
 */
export interface TeamRun {
  /** kept on the event as it is */
  block: TeamBlock;
  /** the entrants */
  names: readonly string[];
  /** games in a match, and what a match is in words */
  games: number;
  label: string;
  /** who plays whom in a match, and who goes first in each game, by deck name */
  plan: (a: string, b: string, seedBase: number) => { pick: TeamPick; games: { a: string; b: string; first: 0 | 1 }[] };
}

export interface RunOptions {
  onUpdate?: (ev: TourneyEvent) => void;
  shouldStop?: () => boolean;
  id?: number | string;
  /** how the event is arranged; absent = a plain Swiss event from the config */
  setup?: EventSetup;
  /** the event's format when it is not constructed (TourneyEvent.playFormat); absent = constructed */
  playFormat?: PlayFormat;
  /** a sealed event's record, kept on the event as it is (src/lib/sealedRecord.ts) */
  sealed?: SealedBlock;
  /** goes on every game job (sealed play with fewer than 3 Legends) */
  blankEddies?: BlankEddies;
  /**
   * The list an entrant plays in a round, for an event whose decks change between rounds (Chroming Up); absent = the deck
   * given, in every round. `round` is 1 and up within the stage. `TourneyEvent.decks` keeps the decks given.
   */
  deckFor?: (name: string, stage: 'swiss' | 'rounds' | 'bracket', round: number) => Pick<DeckList, 'legends' | 'main'>;
  /** the entrants are teams (a plain Swiss event: no setup); absent = every deck is an entrant */
  teams?: TeamRun;
  /** a drawn field's record, kept on the event as it is (src/lib/mixedField.ts); absent = the field was not drawn */
  fieldDraw?: FieldDrawRecord;
  /** called before every round and before the top cut is seeded (round-by-round runs wait here for the owner) */
  beforeRound?: (step: RoundStep) => Promise<RoundInput | void> | RoundInput | void;
}

const clone = <T,>(x: T): T => JSON.parse(JSON.stringify(x)) as T;

/**
 * Run a whole event. `decks` must have unique names (an explicit duplicate is named "X #2"). With no `opts.setup` (or a
 * plain one) this is the Swiss event every recorded event is: same pairings, seeds, seats and output. See
 * src/lib/eventFormats.ts for the other formats and the seed scheme.
 */
export async function runTournament(decks: (DeckList & { file?: string })[], cfg: TourneyConfig, play: PlayGame, opts: RunOptions = {}): Promise<TourneyEvent> {
  const team = opts.teams;
  if (team && opts.setup) throw new Error('a team event is plain Swiss: it takes no setup');
  // the working setup: the given one (cloned: hand-set pairings may be added during the run) or a plain Swiss event
  const setup: EventSetup = opts.setup
    ? clone(opts.setup)
    : { format: 'swiss', entrants: team ? team.names.map((name) => ({ name })) : decks.map((d) => ({ name: d.name, ...(d.file ? { file: d.file } : {}) })), bestOf: cfg.bestOf, rounds: cfg.rounds, top: cfg.top };
  /** who is paired: the decks, or the teams */
  const names = team ? [...team.names] : decks.map((d) => d.name);
  const n = names.length;
  if (opts.setup) {
    const want = setup.entrants.map((e) => e.name).sort();
    if (want.join('\u0000') !== [...names].sort().join('\u0000')) throw new Error('the setup names different entrants from the decks given');
  }
  const problems = setupProblems({ ...setup, entrants: names.map((n) => setup.entrants.find((e) => e.name === n) ?? { name: n }) });
  if (problems.length) throw new Error(`this event can't run: ${problems.join('; ')}`);
  const plain = isPlainSetup(setup);
  // a two-day event (src/lib/twoDay.ts): null for every other one
  const day2 = dayTwoOf(setup);
  if (day2) setup.top ??= cfg.top;
  // a played event and a two-day event seed every match by its key, Swiss rounds and top cut too (eventFormats.ts, "Seeds")
  const allKeyed = isPlayedSetup(setup) || !!day2;
  const fmt = setup.format;
  const r = pairingRng(cfg.seed);
  const byName = new Map(decks.map((d) => [d.name, gameDeck(d)]));
  const st = new Map<string, StandingRow>(
    names.map((name) => [name, { deck: name, mp: 0, mw: 0, ml: 0, gw: 0, gl: 0, opps: [], omw: 0, gwp: 0, turns: 0, games: 0, playW: 0, playG: 0, drawW: 0, drawG: 0 }]),
  );
  const swissRounds = fmt === 'swiss' ? (setup.rounds ?? cfg.rounds) : 0;
  const planned = fmt === 'swiss' ? (setup.cutSeeds?.length || cutSize(setup.top ?? cfg.top, n)) : 0;
  /** the top cut's size: a two-day event's is settled when day 2's players are known */
  let cut = day2 ? bracketPlan(setup, n).decks : planned;
  const bestOf = setup.bestOf;
  const need = winsNeeded(bestOf);
  const avg = team ? team.games : avgGames(bestOf);
  const most = team ? team.games : bestOf;
  // a plain event keeps the numbers events have always recorded
  const estimate = plain ? Math.round(swissRounds * Math.floor(n / 2) * avg + Math.max(0, cut - 1) * avg) : estimateGames(setup, n).estimate;
  const maxGames = plain ? swissRounds * Math.floor(n / 2) * most + Math.max(0, cut - 1) * most : estimateGames(setup, n).max;
  const date = new Date().toISOString();
  const manifestDecks = decks.map((d) => ({ id: deckFingerprint(d), name: d.name, file: d.file }));
  const config: TourneyConfig = plain
    ? cfg
    : { ...cfg, rounds: fmt === 'swiss' ? swissRounds + (day2?.rounds ?? 0) : eventShape(setup, n).rounds, top: fmt === 'swiss' ? cut : bracketPlan(setup, n).decks, bestOf };
  const ev: TourneyEvent = {
    id: opts.id ?? cfg.seed,
    name: cfg.name,
    date,
    bot: cfg.bot,
    format: plain ? `Swiss ${swissRounds} round${swissRounds > 1 ? 's' : ''} (${team ? team.label : `Bo${bestOf}`})${cut ? ` + top ${cut}` : ''}` : formatLabel(setup, n),
    config,
    ...(opts.playFormat !== undefined ? { playFormat: opts.playFormat } : {}),
    ...(opts.sealed ? { sealed: opts.sealed } : {}),
    ...(team ? { teams: team.block } : {}),
    ...(opts.fieldDraw ? { fieldDraw: opts.fieldDraw } : {}),
    // the sideboard is kept (when there is one) so the stored list reproduces the deck id; games never use it
    decks: Object.fromEntries(
      decks.map((d) => [d.name, { id: deckFingerprint(d), file: d.file, legends: [...d.legends], main: [...d.main], ...(d.sideboard?.length ? { sideboard: [...d.sideboard] } : {}) }]),
    ),
    rounds: [],
    standings: computeStandings(st),
    bracket: [],
    champion: null,
    phase: fmt === 'swiss' ? 'swiss' : fmt === 'single-elim' ? 'top' : 'rounds',
    progress: { games: 0, estimate },
    simVersion: SIM_VERSION,
    manifest: createRunManifest({
      runId: `tournament:${opts.id ?? cfg.seed}:${date}`,
      createdAt: date,
      purpose: 'tournament',
      simVersion: SIM_VERSION,
      ...RULES_VERSIONS,
      bot: { level: cfg.bot },
      decks: manifestDecks,
      field: { mode: fieldMode(plain ? null : setup), deckIds: manifestDecks.map((d) => d.id) },
      sample: { plannedGames: maxGames, completedGames: 0, gamesPerPair: null },
      seedBase: cfg.seed,
      seatPolicy: team ? 'seeded' : (setup.next ?? 'loser') === 'alternate' ? 'alternate' : 'loser-starts',
      trace: false,
      ...(opts.playFormat !== undefined ? { playFormat: opts.playFormat } : {}),
    }),
  };
  /** Record the setup on the event (anything but a plain event) and keep its labels in step with what was arranged. */
  const arrange = () => {
    if (isPlainSetup(setup)) return;
    ev.setup = setup;
    // a drawn field that enters a deck twice is custom too (src/lib/mixedField.ts drawnFieldCustom)
    if (!isStandardSetup(setup) || (opts.fieldDraw && setup.entrants.some((e) => e.copyOf))) ev.custom = true;
    else delete ev.custom;
    ev.format = formatLabel(setup, n);
    ev.manifest!.field.mode = fieldMode(setup);
  };
  arrange();
  const snapshot = (): TourneyEvent => ({
    ...ev,
    standings: ev.standings,
    rounds: [...ev.rounds],
    bracket: [...ev.bracket],
    manifest: { ...ev.manifest!, sample: { ...ev.manifest!.sample } },
  });
  const emit = () => opts.onUpdate?.(snapshot());
  const stopped = () => opts.shouldStop?.() ?? false;
  const pause = async (step: Omit<RoundStep, 'event'>): Promise<RoundInput | void> => (opts.beforeRound ? opts.beforeRound({ ...step, event: snapshot() }) : undefined);

  const tally = (name: string, onPlay: boolean, won: boolean, turns: number) => {
    const s = st.get(name)!;
    s.games++;
    s.turns += turns;
    if (onPlay) (s.playG++, won && s.playW++);
    else (s.drawG++, won && s.drawW++);
  };

  /** The list an entrant's games of a round are played with (deckFor, else its one deck). */
  const deckAt = (name: string, stage: 'swiss' | 'rounds' | 'bracket', round: number): DeckList => (opts.deckFor ? gameDeck({ ...opts.deckFor(name, stage, round), name }) : byName.get(name)!);

  /** Play a series of a round. `alt` is the table index plus repeat number (the 'alternate' game-1 rule). */
  const playMatch = async (m: MatchRec, seedBase: number, stage: 'swiss' | 'rounds' | 'bracket', round: number, bo: number = bestOf, alt = 0) => {
    if (team) return playTeams(team, m, seedBase);
    const [a, b] = [deckAt(m.a, stage, round), deckAt(m.b!, stage, round)];
    const win = bo === bestOf ? need : winsNeeded(bo);
    if (bo !== bestOf) m.bestOf = bo;
    m.live = true;
    for (let gi = 0; gi < bo && m.score[0] < win && m.score[1] < win; gi++) {
      if (stopped()) break;
      const prev = m.games[m.games.length - 1];
      // game 1: coin flip derived from the match seed (not the shared RNG, so parallel finishing order can't change the event)
      const first = firstPlayer({ gi, prev, seedBase, game1: setup.game1, next: setup.next, alt });
      const g = await play({ a, b, seed: seedBase + gi, first, bot: cfg.bot, ...(opts.blankEddies ? { blankEddies: opts.blankEddies } : {}) });
      m.games.push(g);
      ev.manifest!.sample.completedGames++;
      if (g.winner === 0) m.score[0]++;
      else if (g.winner === 1) m.score[1]++;
      // a result recorded by hand has no turns and no known seat: it counts in the score, not in the game stats
      if (g.by !== 'hand') {
        tally(m.a, g.first === 0, g.winner === 0, g.turns);
        tally(m.b!, g.first === 1, g.winner === 1, g.turns);
      }
      ev.progress!.games++;
      emit();
    }
    m.live = false;
    // a tied match (every game tied, or level after a tie) goes to a side picked by a hash of the match seed: game-1 seeds
    // are always even, so the old `seed % 2` always picked B. A different hash bit from the coin flip keeps it independent.
    m.winner = m.score[0] > m.score[1] ? m.a : m.score[1] > m.score[0] ? m.b! : hashBit(seedBase, 17) ? m.a : m.b!;
  };
  /** Play a team match: the picks, then its games, all of them and at the same time; they are recorded in order. */
  const playTeams = async (t: TeamRun, m: MatchRec, seedBase: number) => {
    if (stopped()) return;
    const p = t.plan(m.a, m.b!, seedBase);
    m.pick = p.pick;
    m.live = true;
    const games = p.games.map((g, k) => play({ a: byName.get(g.a)!, b: byName.get(g.b)!, seed: seedBase + k, first: g.first, bot: cfg.bot, ...(opts.blankEddies ? { blankEddies: opts.blankEddies } : {}) }));
    // a game that fails or is stopped is reported by the first one awaited; the others must not go unhandled
    for (const g of games) g.catch(() => undefined);
    for (const playing of games) {
      const g = await playing;
      // stopped between games: what was recorded stands, and the rest is played when the event is carried on
      if (stopped()) break;
      m.games.push(g);
      ev.manifest!.sample.completedGames++;
      if (g.winner === 0) m.score[0]++;
      else if (g.winner === 1) m.score[1]++;
      tally(m.a, g.first === 0, g.winner === 0, g.turns);
      tally(m.b!, g.first === 1, g.winner === 1, g.turns);
      ev.progress!.games++;
      emit();
    }
    m.live = false;
    if (m.games.length === games.length) m.winner = m.score[0] > m.score[1] ? m.a : m.score[1] > m.score[0] ? m.b! : hashBit(seedBase, 17) ? m.a : m.b!;
  };
  /** Match points, records and opponents from finished matches; a bye is a win only in Swiss. */
  const record = (matches: MatchRec[], byeWins: boolean) => {
    for (const m of matches) {
      const A = st.get(m.a)!;
      if (!m.b) {
        if (!byeWins) continue;
        A.mp += 3;
        A.mw++;
        A.opps.push('BYE');
        continue;
      }
      const B = st.get(m.b)!;
      A.opps.push(m.b);
      B.opps.push(m.a);
      A.gw += m.score[0];
      A.gl += m.score[1];
      B.gw += m.score[1];
      B.gl += m.score[0];
      if (m.winner === m.a) (A.mp += 3), A.mw++, B.ml++;
      else (B.mp += 3), B.mw++, A.ml++;
    }
  };
  const keyed = (key: string) => matchSeedBase(cfg.seed, key);

  /**
   * A single-elimination bracket from first-round slots (null = bye). `table`: the original top-cut seed scheme;
   * otherwise each match's seeds come from its key `<prefix>:<round>:<A>|<B>`. `results`: count match wins in the standings.
   */
  const runBracket = async (slots: (string | null)[], o: { table: boolean; prefix: string; results: boolean; pauseFirst: boolean }): Promise<string | null> => {
    let alive = slots;
    let ri = 0;
    const of = bracketRounds(slots.length);
    const boShift = bracketBoShift(setup, n, of);
    while (alive.length > 1 && !stopped()) {
      if (ri > 0 || o.pauseFirst) {
        await pause({ stage: 'bracket', round: ri + 1, of });
        if (stopped()) break;
      }
      const matches: MatchRec[] = [];
      for (let i = 0; i < alive.length; i += 2) {
        const a = alive[i];
        const b = alive[i + 1];
        if (a === undefined || b === undefined) throw new Error(`top cut round with an odd number of decks (${alive.length})`);
        if (a === null && b === null) throw new Error('a bracket match with two byes');
        if (a === null || b === null) {
          const d = (a ?? b) as string;
          matches.push({ a: d, b: null, games: [], winner: d, score: [0, 0] });
        } else matches.push({ a, b, games: [], winner: '', score: [0, 0] });
      }
      ev.bracket.push({ name: roundName(alive.length), matches });
      emit();
      const bo = bracketBo(setup, ri + boShift);
      const base = cfg.seed * 1_000_000 + 900_000 + ri * 10_000;
      const round = ri;
      await Promise.all(matches.map((m, k) => (m.b ? playMatch(m, o.table ? base + k * 10 : keyed(`${o.prefix}:${round}:${m.a}|${m.b}`), 'bracket', round + 1, bo, k) : Promise.resolve())));
      if (o.results && !stopped()) {
        record(matches, false);
        ev.standings = rankByBracket(computeStandings(st), ev.bracket, null);
      }
      alive = matches.map((m) => m.winner);
      ri++;
    }
    return stopped() ? null : (alive[0] ?? null);
  };

  /** Rounds known in advance (round robin, match list): shown in full before play, then played round by round. */
  const runPlanned = async (plan: { round: number; matches: { rec: MatchRec; key: string; bo: number; alt: number }[] }[]) => {
    ev.rounds = plan.map((p) => ({ round: p.round, matches: p.matches.map((x) => x.rec) }));
    emit();
    for (const [i, p] of plan.entries()) {
      if (stopped()) break;
      await pause({ stage: 'rounds', round: i + 1, of: plan.length });
      if (stopped()) break;
      await Promise.all(p.matches.map((x) => playMatch(x.rec, keyed(x.key), 'rounds', p.round, x.bo, x.alt)));
      if (stopped()) break;
      record(
        p.matches.map((x) => x.rec),
        false,
      );
      ev.standings = computeStandings(st);
      emit();
    }
  };
  const fresh = (a: string, b: string): MatchRec => ({ a, b, games: [], winner: '', score: [0, 0] });

  if (fmt === 'swiss') {
    const allRounds = swissRounds + (day2?.rounds ?? 0);
    /** who plays the coming round: everyone, and on day 2 the players who reached the points line after day 1 */
    let inRound = st;
    for (let round = 1; round <= allRounds && !stopped(); round++) {
      const onDay2 = round > swissRounds;
      if (day2 && round === swissRounds + 1) {
        inRound = new Map([...st].filter(([, s]) => s.mp >= day2.minPoints));
        cut = inRound.size < 2 ? 0 : cutSize(setup.top ?? cfg.top, inRound.size);
        if (inRound.size < 2) break; // no one to play: the event ends with the day-1 standings
      }
      const input = opts.beforeRound ? await pause({ stage: 'swiss', round, of: allRounds, ...(onDay2 ? { day2: true as const } : {}) }) : undefined;
      if (stopped()) break;
      const forced = input?.pairs ?? setup.pairings?.[round] ?? [];
      if (onDay2 && forced.length) throw new Error(`round ${round} pairings: day-2 rounds are paired by record, not by hand`);
      if (forced.length) {
        const bad = forcedPairProblems(names, forced, (a, b) => st.get(a)!.opps.includes(b));
        if (bad.length) throw new Error(`round ${round} pairings: ${bad.join('; ')}`);
        setup.pairings = { ...setup.pairings, [round]: forced.map((p) => ({ a: p.a, b: p.b, ...(p.rematch ? { rematch: true } : {}) })) };
        arrange();
      }
      const { pairs, bye } = swissPairings(inRound, r, forced);
      const matches: MatchRec[] = [...forced.map((p) => ({ ...fresh(p.a, p.b), set: true as const })), ...pairs.map(([a, b]) => fresh(a, b))];
      if (bye) matches.push({ a: bye, b: null, games: [], winner: bye, score: [2, 0] });
      ev.rounds.push({ round, matches });
      emit();
      // a round with hand-set pairings seeds every match by its key (table order means nothing there); others by table
      const base = cfg.seed * 1_000_000 + round * 10_000;
      await Promise.all(matches.map((m, k) => (m.b ? playMatch(m, forced.length || allKeyed ? keyed(`swiss:${round}:${m.a}|${m.b}`) : base + k * 10, 'swiss', round, bestOf, k) : Promise.resolve())));
      if (stopped()) break;
      record(matches, true);
      ev.standings = computeStandings(st);
      emit();
    }

    if (!stopped() && cut) {
      ev.phase = 'top';
      const bySt = ev.standings.slice(0, cut).map((s) => s.deck);
      let seeds = setup.cutSeeds?.length ? [...setup.cutSeeds] : bySt;
      if (opts.beforeRound) {
        const input = await pause({ stage: 'cut', round: 0, of: bracketRounds(cut), seeds: [...seeds], ...(day2 ? { day2: true as const } : {}) });
        if (input?.seeds?.length) seeds = [...input.seeds];
      }
      const manual = seeds.join('\u0000') !== ev.standings.slice(0, seeds.length).map((s) => s.deck).join('\u0000');
      if (manual && day2) throw new Error('top cut: a two-day event’s top cut is seeded by the standings, not by hand');
      if (manual) {
        setup.cutSeeds = seeds;
        const bad = setupProblems({ ...setup, pairings: {} });
        if (bad.length) throw new Error(`top cut: ${bad.join('; ')}`);
      } else delete setup.cutSeeds;
      arrange();
      if (!stopped()) {
        ev.seeds = seeds;
        // cut is a power of two no larger than the field (cutSize), so every bracket slot has a seed
        const champ = await runBracket(
          bracketOrder(seeds.length).flatMap((i) => seeds[i] ?? []),
          { table: !manual && !allKeyed, prefix: 'top', results: false, pauseFirst: false },
        );
        if (!stopped()) ev.champion = champ;
      }
    } else if (!stopped()) ev.champion = ev.standings[0]?.deck ?? null;
  } else if (fmt === 'single-elim') {
    const slots = setup.bracket ? [...setup.bracket] : seededSlots(names);
    if (!setup.bracket) ev.seeds = [...names];
    const champ = await runBracket(slots, { table: false, prefix: 'ko', results: true, pauseFirst: true });
    if (!stopped()) ev.champion = champ;
  } else if (fmt === 'round-robin') {
    const groups = groupSplit(names, setup.groups ?? 1);
    if (groups.length > 1) ev.groups = groups.map((g, i) => ({ name: groupName(i), decks: g }));
    const scheds = groups.map((g) => roundRobinSchedule(g, setup.times ?? 1, setup.mirror ?? false));
    const n = Math.max(0, ...scheds.map((s) => s.length));
    const plan = Array.from({ length: n }, (_, ri) => ({
      round: ri + 1,
      matches: scheds.flatMap((s) => s[ri] ?? []).map((x, k) => ({ rec: fresh(x.a, x.b), key: `rr:${x.a}|${x.b}#${x.rep}`, bo: bestOf, alt: k + x.rep })),
    }));
    await runPlanned(plan);
    const advance = setup.advance ?? 0;
    if (!stopped() && groups.length > 1 && advance > 0) {
      ev.phase = 'top';
      const seeds = groupSeeds(
        groups.map((g) => ev.standings.filter((s) => g.includes(s.deck)).map((s) => s.deck)),
        advance,
      );
      if (seeds.length >= 2) {
        ev.seeds = seeds;
        const champ = await runBracket(seededSlots(seeds), { table: false, prefix: 'ko', results: false, pauseFirst: true });
        if (!stopped()) ev.champion = champ;
      }
    } else if (!stopped() && groups.length === 1) ev.champion = ev.standings[0]?.deck ?? null;
  } else {
    const plan = expandMatchList(setup.matches ?? [], bestOf).map((r) => ({
      round: r.round,
      matches: r.matches.map((x, k) => ({ rec: fresh(x.a, x.b), key: `m:${r.round}:${x.a}|${x.b}#${x.occ}`, bo: x.bestOf, alt: k + x.rep })),
    }));
    await runPlanned(plan);
  }
  ev.standings = computeStandings(st);
  // a bracket event ranks by how far each deck got
  if (fmt === 'single-elim') ev.standings = rankByBracket(ev.standings, ev.bracket, ev.champion);
  ev.phase = stopped() ? 'stopped' : 'done';
  emit();
  return ev;
}

/**
 * Resume a stopped event: a PlayGame that hands back the games the saved run already played (matched by decks, seed and
 * seat) and plays the rest; `sides` says which decks met in a match's k-th game, when they are not the match's own (team
 * events). Re-running the same setup with it rebuilds the event exactly and carries on from there.
 */
export function resumePlay(
  play: PlayGame,
  saved: Pick<TourneyEvent, 'rounds' | 'bracket'> | null | undefined,
  sides: (m: MatchRec, k: number) => readonly [string, string] | null = (m) => (m.b ? [m.a, m.b] : null),
): PlayGame & { reused: () => number } {
  const done = new Map<string, GameRec>();
  const key = (a: string, b: string, seed: number, first: number) => `${a}\u0000${b}\u0000${seed}\u0000${first}`;
  for (const part of [...(saved?.rounds ?? []), ...(saved?.bracket ?? [])]) for (const m of part.matches)
      m.games.forEach((g, k) => {
        const s = m.b ? sides(m, k) : null;
        if (s) done.set(key(s[0], s[1], g.seed, g.first), g);
      });
  let reused = 0;
  const fn = ((job: GameJob) => {
    const g = done.get(key(job.a.name, job.b.name, job.seed, job.first));
    if (g) {
      reused++;
      return Promise.resolve({ ...g });
    }
    return play(job);
  }) as PlayGame & { reused: () => number };
  fn.reused = () => reused;
  return fn;
}

