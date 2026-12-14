// Tournament series from the CLI. Same rules, bots and seeds as the in-browser runner (src/lib/tournament.ts),
// so events recorded here replay exactly on the site while the code is at the same SIM_VERSION.
//
//   npx tsx scripts/tournament.ts [--events 12] [--start N] [--field all] [--rounds auto] [--top 8] [--bo 3] [--bot hard] [--threads N] [--force]
//   npx tsx scripts/tournament.ts --chooms constructed|sealed [--teams 8] [--rounds 3] [--top 0] [--bot hard] [--events 1] …
//   npx tsx scripts/tournament.ts --sealed prerelease|six-pack|chroming-up [--players 8] [--rounds 3] [--bo 3] [--top 0] [--bot hard] [--events 1] …
//
//   --start   id of the first event (default: one past the highest event recorded or archived in data/events/archive/,
//             so an archived id is never reused). The event id is also its seed, so an id of 1000 or more is refused
//             (its games would use the rating series' seeds).
//   --force   allow overwriting events that are already recorded (otherwise the run refuses before playing anything)
//   --field   all | meta | ladder | original | guide | shared | showdown | eor-chicago | top16 | added:YYYY-MM-DD (the decks whose Added line
//             is that day or later) | a comma list of deck files/names (e.g. meta-rry-smasher-aggro,s2-08-explorer-rrg), which
//             may name presets too: showdown,added:2026-12-03 is both, in that order, each deck once
//   --allow-same-lists   enter decks whose lists are the same (see "One entry per list" below)
//   --rounds  number of Swiss rounds, or auto (log2 of the field, plus a few)
//   --top     top-cut size (0 = none; rounded down to a power of two that fits the field)
//   --bo      1, 3 or 5 games per match (default 3)
//   --bot     hard | mixed | medium | easy   (older names fast | lookahead | deep | hard-v1 still work)
//   --record  false to skip writing the site's event history (quick experiments)
//   --out     write events, their index, head-to-heads and evidence files to this directory instead of the site's data (experiments);
//             event ids still start after the highest event recorded in either place
//
// Sealed (bots only; docs/SEALED.md "Events", src/lib/sealedEvent.ts): every player opens packs of their own and a deck
// builder builds the decks; plain Swiss, with a top cut if asked. The event id is also the seed of its packs.
//   --sealed   prerelease (a Pre-Release kit each), six-pack, or chroming-up (six packs, one more after rounds 1 and 2)
//   --players  2 to 64 (default 8)     --rounds  1 to 12 (default 3)     --bo  1 or 3 (default 3)     --top  default 0 (none)
//   --events   default 1
// It takes none of the flags about fields, formats, two days, pairings, brackets, matches or groups. A sealed event
// counts for no rating, head-to-head, title or other constructed statistic.
//
// Chooms (teams of three, bots only; docs/CHOOMS.md, src/lib/teamEvent.ts): a match is three best-of-one games, all of them
// played; the captains pick who plays whom. Plain Swiss between the teams, with a top cut if asked.
//   --chooms   constructed (library decks) or sealed (each team opens 18 packs and splits them into three decks)
//   --teams    2 to 32 (default 8; constructed: fewer when the field has fewer decks)   --rounds default 3   --top default 0
//   --field / --entrants   constructed only. --entrants: an ordered list, three in a row are a team, the first the captain.
//              Else the best-rated decks of --field (default: of all), each list once
//   --team-by  even (a snake draft by power rating, the default) | random (from the event id) | order (the field's order)
//   --events   default 1
// It takes none of the flags about best-of, formats, two days, pairings, brackets, matches or groups. Like a sealed event it
// counts for no constructed statistic.
//
// Two days (the regional format, src/lib/twoDay.ts): --rounds Swiss rounds on day 1, then the players with enough match
// points (3 a win) play more Swiss rounds on day 2 among themselves, then the top cut from the standings.
//   --day2-points P   match points to reach day 2      --day2-rounds R   Swiss rounds on day 2 (both, with --rounds N)
//   --preset NAME     chicago (8 + 3 rounds, 18 points, top 16), warsaw (8 + 2) or scaled (our own assumption for the
//                     field's size, not an official format); --rounds, --top, --bo and the --day2 flags override it
// Not modelled: intentional draws, the round clock (time-outs and real draws), the higher seed's choice of going first
// in the top cut, and drops.
//
// Formats and hand-arranged events (src/lib/eventFormats.ts; a two-day event is one too). Any of these makes a "custom" event: its games count for
// ratings and head-to-heads, but titles, top-8 counts and Swiss records skip it.
//   --format       swiss | single-elim | round-robin | matches   (default swiss; inferred from --matches / --bracket)
//   --entrants     an ordered comma list of decks (seed order); a deck listed twice is entered twice, as "Name #2"
//   --pair "A vs B"   pair two decks in Swiss round 1 (repeatable); the others are paired by the algorithm
//   --cut-seeds    comma list: the Swiss top-cut seeds in order, instead of the standings
//   --bracket-bo   best-of per bracket round, first round first, e.g. 3,3,5 (Bo3 until a Bo5 final)
//   --bracket F    single-elim from a JSON list of first-round slots: deck names/files, null for a bye
//   --matches F    a match list (showdown) from JSON: [{ "a": "deck", "b": "deck", "bestOf": 5, "times": 2, "mirror": true, "round": 1 }]
//   --times N      round robin: play each pairing N times      --mirror   swap seats on every other repeat
//   --groups N     round robin in N groups                     --advance K   top K of each group go to a bracket
//   --game1        who goes first in game 1: coin | a | b | alternate (default coin, from the match seed)
//   --next         games 2+: loser | alternate (default loser: the loser of a game goes first next game)
//
// One entry per list (the guideline for every tournament and season field): a field holds each list once. Two decks are
// the same list when their Legends and main deck are the same, whatever their names, card order or sideboards. --field
// leaves out a deck whose list is already in the field (the first in library order stays) and says which, before
// anything is played; --entrants, --matches and --bracket refuse two different decks with the same list. To enter a list
// twice on purpose, name one deck twice in --entrants (it plays as "Name #2", a custom event), or pass --allow-same-lists.
//
// Drawn fields (src/lib/mixedField.ts; the regional test fields): the --field decks are the base (the new decks), then the
// best-rated decks fill the field to its size, and a share of the seats can be drawn at random.
//   --field-size N    seats in all (2 to 256). The base comes first, each list once; then the fill: the decks with the best
//                     expected win rate against the library (wrField in src/data/ratings.json), each list once, skipping
//                     lists already entered. A base longer than its seats, or a fill that runs out of rated lists, exits 2
//                     with the size that would fit; nothing is cut short.
//   --fill top        how the fixed seats after the base are filled (the best-rated lists; the only rule so far, the default)
//   --mix R           the share of the seats drawn at random (0 to 1; default 0): round(R × N) seats, each drawing a colour
//                     combination (the deck's colour pill) by weight, then a list of that combination from the library,
//                     uniformly. The fixed seats (base, then fill) do not depend on the draw. A random seat that draws a
//                     list already in the field is its second entry ("X #2"), which makes the event custom; its games count
//                     for ratings and head-to-heads, and its places for titles, top 8s, finishes and Swiss records, the
//                     copy's for its deck (src/lib/eventPlaces.ts).
//                     Each event draws again, its seed the event id (so --events 4 plays four different draws).
//   --pill-weights "RYY:24,RRG:19,BBG:19"   the colour weights (any letter order: GRR is RRG). Default: how many of the
//                     library's Night City Showdown winning lists have each colour pill. A weighted combination no library
//                     deck has is never drawn and is named.
//   --show-field      print every entrant of each planned event and how its seat was filled, then exit; nothing is played
//                     or written
// The event records the draw (fieldDraw: size, share, seed, base, weights, and each seat's pill and how it was filled).
//
// The four regional test types (assumptions, the owner may change them): the base is the Night City Showdown winning
// lists and the decks added on or after 2026-12-03 (43 lists on that day); 25% random seats in the mixed fields.
//   Showdown style: Swiss, best of 3, rounds by attendance (auto), no top cut. 64 entrants: a Showdown store event is
//     assumed to be 32 players, but the new decks need more seats than that, and 64 leaves room for the fill.
//   Chicago style: --preset chicago (8 rounds, 18 points for day 2, 3 more rounds, top 16, best of 3). 112 entrants: 128
//     was the size wanted (256 is the most), but the library holds 122 different lists, so a fixed field of 128 cannot
//     be filled without entering a list twice; at 112 about 16 players reach day 2, the cut's size.
//     1. Showdown, fixed:  npx tsx scripts/tournament.ts --field showdown,added:2026-12-03 --field-size 64 --top 0 --events 1 --start 31
//     2. Showdown, mixed:  npx tsx scripts/tournament.ts --field showdown,added:2026-12-03 --field-size 64 --mix 0.25 --top 0 --events 1 --start 32
//     3. Chicago, fixed:   npx tsx scripts/tournament.ts --field showdown,added:2026-12-03 --field-size 112 --preset chicago --events 1 --start 33
//     4. Chicago, mixed:   npx tsx scripts/tournament.ts --field showdown,added:2026-12-03 --field-size 112 --mix 0.25 --preset chicago --events 1 --start 34
//   On several seeds: --events K --start S plays events S to S+K-1, each its own seed (and, mixed, its own draw), e.g.
//   the same four commands with --events 5 and --start 41, 46, 51 and 56 (events 41 to 60); leave out --start to
//   continue after the highest recorded event. Add --show-field to a command to see its fields; it plays nothing.
//
// A game that throws aborts the event (nothing is recorded for it) and the run exits 1; it is never scored as a tie.
// Bad flags or an event that can't run (unknown deck, a deck paired twice, a bad bracket) exit 2 before anything is played.
// Outputs: public/tournaments/event-<n>.json (the one copy: the site fetches it and the scripts read it) and the index src/data/tournaments.json.
import fs from 'node:fs';
import path from 'node:path';
import { ARCHIVED_EVENTS_DIR, ArgError, bool, cli, EVENTS_DIR, privateDeckDir, existing, int, loadLibrary, many, maxEventId, num, oneOf, readEvents, resolveDeck, str, threadsOpt, TIER_BOTS, workerPool, workerSource, writeJsonStamped } from './lib-node';
import { cutSize, formatLabel, runTournament, type BestOf, type BotLevel, type EventFormat, type Game1Rule, type NextRule, type PlayGame, type TourneyEvent } from '../src/lib/tournament';
import type { MatchJob, MatchResult } from './worker';
import { buildH2H } from './build-h2h';
import { rebuildEvidence } from './build-evidence';
import { buildEvent, DRAW_FLAGS, eventIdProblem, eventIndexRow, fieldPool, choomsFromFlags, choomsTeams, flagsGiven, pickField, PRESET_KEYS, sealedFromFlags, type BuiltEvent, type ChoomsTeams, type DrawFlags } from './tournament-setup';
import { FIELD_DRAW_MAX, fieldDrawLines, parsePillWeights, showdownWeights, type PillWeights } from '../src/lib/mixedField';
import { isShowdownWinner } from '../src/lib/importedOrigin';
import { REGIONAL_PRESETS, SCALED_NOTE, TWO_DAY_NOT_MODELLED, twoDayWords } from '../src/lib/twoDay';
import { leftOutLine } from '../src/lib/distinctLists';
import type { LibraryDeck } from '../src/lib/library';
import { decksOf, listFacts, prepareSealed, SEALED_EVENT_FORMATS, sealedNotes, type PreparedSealed, type SealedSetup } from '../src/lib/sealedEvent';
import { MATCH_WORDS, prepareChooms, type EstimateFile, type PreparedTeams, type Strength, type TeamBy, type TeamSetup } from '../src/lib/teamEvent';
import { prepareChoomsSealed } from '../src/lib/teamSealed';
import { cardLabel, CARD_BY_ID } from '../src/engine/cards';
import { PLAY_FORMATS } from '../src/lib/playFormat';

const { values: V } = cli(import.meta.url, {
  events: int(undefined, { min: 1 }),
  sealed: oneOf(SEALED_EVENT_FORMATS),
  players: int(undefined, { min: 2 }),
  chooms: oneOf(['constructed', 'sealed']),
  teams: int(undefined, { min: 2 }),
  'team-by': oneOf(['even', 'random', 'order'], 'even'),
  start: int(undefined, { min: 1 }),
  top: int(undefined, { min: 0 }),
  bo: oneOf(['1', '3', '5']),
  preset: oneOf(PRESET_KEYS),
  'day2-points': int(undefined, { min: 1 }),
  'day2-rounds': int(undefined, { min: 1 }),
  bot: oneOf(TIER_BOTS, 'hard'),
  field: str('all'),
  rounds: str('auto', (v) => (v === 'auto' || /^[1-9]\d*$/.test(v) ? undefined : `must be auto or a whole number ≥ 1, got "${v}"`)),
  record: oneOf(['true', 'false'], 'true'),
  out: str(),
  threads: threadsOpt(),
  force: bool(),
  format: oneOf(['swiss', 'single-elim', 'round-robin', 'matches']),
  entrants: str(),
  pair: many(),
  'cut-seeds': str(),
  'bracket-bo': str(),
  bracket: str(),
  matches: str(),
  times: int(1, { min: 1, max: 20 }),
  mirror: bool(),
  groups: int(1, { min: 1, max: 16 }),
  advance: int(0, { min: 0, max: 16 }),
  game1: oneOf(['coin', 'a', 'b', 'alternate'], 'coin'),
  next: oneOf(['loser', 'alternate'], 'loser'),
  'allow-same-lists': bool(),
  'field-size': int(undefined, { min: 2, max: FIELD_DRAW_MAX }),
  fill: oneOf(['top']),
  mix: num(undefined, { min: 0, max: 1 }),
  'pill-weights': str(),
  'show-field': bool(),
});
const OUT = V.out;
if (privateDeckDir() && !OUT) {
  console.error('error: private decks are loaded (NCT_PRIVATE_DECKS): pass --out to a private folder; nothing is written to the site.');
  process.exit(2);
}
const EV_DIR = OUT ?? EVENTS_DIR;
const SEALED = V.sealed as SealedSetup['format'] | undefined;
const CHOOMS = V.chooms as 'constructed' | 'sealed' | undefined;
const EVENTS = V.events ?? (SEALED || CHOOMS ? 1 : 12);
const START = V.start ?? Math.max(maxEventId(EVENTS_DIR, ARCHIVED_EVENTS_DIR), OUT ? maxEventId(OUT) : 0) + 1;
const given = { ...(V.top !== undefined ? { top: V.top } : {}), ...(V.bo ? { bo: Number(V.bo) as BestOf } : {}) };
const BOT = V.bot as BotLevel;
const FIELD = V.field;
const RECORD = V.record !== 'false';
const THREADS = Math.min(V.threads, 16);
const SHOW_FIELD = V['show-field'];

// ---------------------------------------------------------------- refuse ids that meet the rating series' seeds
const idProblem = eventIdProblem(START, EVENTS);
if (idProblem) {
  console.error(`error: ${idProblem}.\nRun with --help for usage.`);
  process.exit(2);
}

// ---------------------------------------------------------------- a sealed or a team event's options
const usage = (e: unknown): never => {
  if (!(e instanceof ArgError)) throw e;
  console.error(`error: ${e.message}\nRun with --help for usage.`);
  process.exit(2);
};
let sealed: SealedSetup | null = null;
let chooms: TeamSetup | null = null;
try {
  const argv = process.argv.slice(2);
  if (!SEALED && flagsGiven(argv).includes('players')) throw new ArgError('--players is for a --sealed event');
  for (const x of ['teams', 'team-by']) if (!CHOOMS && flagsGiven(argv).includes(x)) throw new ArgError(`--${x} is for a --chooms event`);
  if (CHOOMS) chooms = choomsFromFlags({ kind: CHOOMS, teams: V.teams, rounds: V.rounds, top: V.top, argv });
  else if (SEALED) sealed = sealedFromFlags({ format: SEALED, players: V.players, rounds: V.rounds, bo: given.bo, top: V.top, argv });
} catch (e) {
  usage(e);
}

// ---------------------------------------------------------------- refuse to overwrite recorded events
const planned = Array.from({ length: EVENTS }, (_, k) => START + k);
if (RECORD && !SHOW_FIELD) {
  const clash = existing(planned.map((n) => `${EV_DIR}/event-${n}.json`));
  if (clash.length && !V.force) {
    console.error(`error: these events are already recorded: ${clash.join(', ')}.\nLeave out --start to continue after event ${maxEventId(EV_DIR, ARCHIVED_EVENTS_DIR)}, or pass --force to overwrite them.`);
    process.exit(1);
  }
  if (clash.length) console.log(`--force: overwriting ${clash.length} recorded event file(s)`);
}

// ---------------------------------------------------------------- field
// The automatic fields hold each list once (src/lib/distinctLists.ts; buildEvent leaves the rest out and names them)
const LIB = loadLibrary();
const ALL = fieldPool(LIB);
const find = (x: string) => ALL.find((y) => y.file === x || y.file === `${x}.txt` || y.deck.name === x) ?? resolveDeck(x, LIB);
const rated = (): { name: string }[] => (fs.existsSync('src/data/ratings.json') ? JSON.parse(fs.readFileSync('src/data/ratings.json', 'utf8')).decks : []);
const readJson = (flag: string, file: string | undefined) => {
  if (file === undefined) return undefined;
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8')) as unknown;
  } catch (e) {
    throw new ArgError(`--${flag}: can't read ${file} as JSON (${(e as Error).message})`);
  }
};
/** a deck's strength for choosing and drafting teams: its expected win rate against the library */
const strengthOf = (): Strength => {
  const rows = new Map((rated() as { name: string; wrField?: number }[]).map((r) => [r.name, r.wrField]));
  return (d) => rows.get(d.deck.name);
};
let team: ChoomsTeams | null = null;
try {
  if (chooms && CHOOMS === 'constructed') {
    const strength = strengthOf();
    const given = (flag: string, f: () => LibraryDeck[]) => {
      try {
        return f();
      } catch (e) {
        throw new ArgError(`--${flag}: ${(e as Error).message}`);
      }
    };
    team = choomsTeams({
      setup: chooms,
      teamsGiven: V.teams !== undefined,
      entrants: V.entrants ? given('entrants', () => V.entrants!.split(',').map((x) => x.trim()).filter(Boolean).map(find)) : undefined,
      field: () => given('field', () => pickField(FIELD, ALL, find, FIELD === 'top16' ? rated() : [])),
      by: V['team-by'] as TeamBy,
      strength,
    });
    chooms = team.setup;
  }
} catch (e) {
  usage(e);
}

// ---------------------------------------------------------------- a drawn field (--field-size; src/lib/mixedField.ts)
let draw: Omit<DrawFlags, 'seed'> | null = null;
try {
  const argv = process.argv.slice(2);
  const drawGiven = flagsGiven(argv).filter((x) => (DRAW_FLAGS as readonly string[]).includes(x) && x !== 'field-size');
  if (V['field-size'] === undefined && drawGiven.length) throw new ArgError(`--${drawGiven.join(' and --')} draw${drawGiven.length === 1 ? 's' : ''} a field: give its size with --field-size N`);
  if (V['pill-weights'] !== undefined && !(V.mix! > 0)) throw new ArgError('--pill-weights weights the random seats: give their share with --mix R (above 0)');
  if (V['field-size'] !== undefined && !sealed && !chooms) {
    let weights: PillWeights;
    try {
      weights = V['pill-weights'] !== undefined ? parsePillWeights(V['pill-weights']) : showdownWeights(ALL);
    } catch (e) {
      throw new ArgError(`--pill-weights: ${(e as Error).message}`);
    }
    const table = fs.existsSync('src/data/ratings.json') ? (JSON.parse(fs.readFileSync('src/data/ratings.json', 'utf8')) as { updated?: string; decks: { name: string; file?: string; wrField?: number }[] }) : { decks: [] };
    draw = { size: V['field-size'], share: V.mix ?? 0, weights, weightsFrom: V['pill-weights'] !== undefined ? 'given' : 'showdown', base: FIELD, pool: ALL, rated: table.decks, ...(table.updated ? { ratingsStamp: table.updated } : {}) };
  }
} catch (e) {
  usage(e);
}

/** The event's decks and setup; a drawn field's random seats depend on the event id (its seed), so it is built per event. */
const buildFor = (seed: number): BuiltEvent =>
  buildEvent(
    {
      format: V.format as EventFormat | undefined,
      bo: given.bo ?? 3,
      rounds: V.rounds,
      top: given.top ?? 8,
      preset: V.preset,
      given,
      day2Points: V['day2-points'],
      day2Rounds: V['day2-rounds'],
      pair: V.pair,
      matches: readJson('matches', V.matches),
      bracket: readJson('bracket', V.bracket),
      entrants: V.entrants,
      bracketBo: V['bracket-bo'],
      times: V.times,
      mirror: V.mirror,
      groups: V.groups,
      advance: V.advance,
      game1: V.game1 as Game1Rule,
      next: V.next as NextRule,
      cutSeeds: V['cut-seeds'],
      allowSameLists: V['allow-same-lists'],
      ...(draw ? { draw: { ...draw, seed } } : {}),
    },
    () => {
      try {
        return pickField(FIELD, ALL, find, FIELD === 'top16' ? rated() : [], { allowSameLists: V['allow-same-lists'] });
      } catch (e) {
        throw new ArgError(`--field: ${(e as Error).message}`);
      }
    },
    find,
  );
let built: BuiltEvent = { decks: [], sameList: [], setup: undefined, rounds: 0, top: 0, bestOf: 3 };
try {
  if (!sealed && !chooms) built = buildFor(START);
} catch (e) {
  usage(e);
}
if (!sealed && !chooms && built.decks.length < 2) {
  console.error(`error: --field ${FIELD} gives ${built.decks.length} deck(s); a tournament needs at least 2`);
  process.exit(2);
}
const ROUNDS = built.rounds;
const TOP = built.top;
const BO = built.bestOf;
// said before anything is played: the decks the field left out because their list was already in it
if (built.sameList.length) console.log(`${leftOutLine(built.sameList)}${draw ? '' : ` (Pass --allow-same-lists to enter ${built.sameList.length === 1 ? 'it' : 'them'} too.)`}`);

// ---------------------------------------------------------------- --show-field: the entrants and how each seat was filled, nothing played
if (SHOW_FIELD) {
  if (sealed || chooms) usage(new ArgError('--show-field shows a constructed field (a sealed or team event builds its decks as it starts)'));
  /** why a constructed event will be custom, in words ('' when it is not) */
  const customWhy = (b: BuiltEvent) => {
    const why = [...(b.setup?.day2 ? ['a two-day event'] : []), ...(b.fieldDraw && b.setup?.entrants.some((e) => e.copyOf) ? ['a deck is entered twice'] : [])];
    return why.length ? ` (custom: ${why.join(', ')})` : '';
  };
  const shape = built.setup?.day2 ? formatLabel(built.setup, built.decks.length) : `Swiss ${ROUNDS} rounds Bo${BO}${cutSize(TOP, built.decks.length) ? ` + top ${cutSize(TOP, built.decks.length)}` : ''}`;
  for (const n of planned) {
    const b = n === START ? built : buildFor(n);
    console.log(`Event ${n} (seed ${n}): ${b.decks.length} entrants, ${built.setup && built.setup.format !== 'swiss' ? built.setup.format : shape}${customWhy(b)}`);
    if (b.drawn) {
      const lines = fieldDrawLines(b.drawn, { base: FIELD, share: draw!.share, weightsFrom: draw!.weightsFrom, showdownLists: ALL.filter((d) => isShowdownWinner(d.prov.origin)).length });
      for (const l of lines) console.log(l);
    } else b.decks.forEach((d, i) => console.log(`  ${String(i + 1).padStart(String(b.decks.length).length)}. ${d.name}`));
  }
  process.exit(0);
}

// ---------------------------------------------------------------- games: the shared worker pool, one game per message
class GameError extends Error {}
function nodePool(size: number) {
  const pool = workerPool<MatchJob, MatchResult>(workerSource('worker'), size);
  let done = 0;
  const play: PlayGame = (job) =>
    pool.run({ ...job, bot: job.bot }).then((r) => {
      // an exception is an error, never a tie: abort the event so nothing biased is recorded
      if (r.error) throw new GameError(`game ${job.a.name} vs ${job.b.name} (seed ${r.seed}, first ${r.first}) threw:\n${r.error}`);
      if (++done % 25 === 0) process.stderr.write(`\r  ${done} games`);
      return { seed: r.seed, first: r.first, winner: r.winner === null ? 'tie' : r.winner, turns: r.turns, reason: r.reason };
    });
  return { play, close: () => pool.close() };
}

// ---------------------------------------------------------------- outputs
function writeEvent(ev: TourneyEvent) {
  fs.mkdirSync(EV_DIR, { recursive: true });
  fs.writeFileSync(`${EV_DIR}/event-${ev.id}.json`, JSON.stringify(ev));
}
function writeIndex() {
  const events = readEvents(EV_DIR)
    .sort((a, b) => (a.id as number) - (b.id as number))
    .map(eventIndexRow);
  writeJsonStamped(OUT ? path.join(OUT, 'tournaments.json') : 'src/data/tournaments.json', { updated: '', events });
  // keep the Deck Lab's head-to-head data (counter breeding) and the evidence files (docs/EVIDENCE.md) in step with the events
  if (OUT) {
    buildH2H(OUT, path.join(OUT, 'h2h.json'));
    console.log(rebuildEvidence({ out: path.join(OUT, 'evidence'), eventsDir: OUT, h2h: path.join(OUT, 'h2h.json') }));
  } else {
    buildH2H();
    console.log(rebuildEvidence());
  }
}

/** A sealed event's players and their decks in short. */
function printPlayers(p: PreparedSealed) {
  for (const d of p.decks) {
    const player = p.run.sealed!.players[d.name]!;
    const stages = decksOf(d, player);
    console.log(
      stages
        .map(({ afterRound, list }, i) => {
          const f = listFacts(list);
          const legends = f.legends.map((id) => cardLabel(CARD_BY_ID[id]!)).join(' / ') || 'no Legend';
          return `  ${i ? `  after round ${afterRound}:` : `${d.name}:`} ${f.colors.join('/')}; ${legends}${f.legends.length < 3 ? ` (${3 - f.legends.length} blank Eddie${f.legends.length === 2 ? '' : 's'})` : ''}; ${f.units} Units, ${f.gear} Gear, ${f.programs} Programs, average cost ${f.averageCost}`;
        })
        .join('\n'),
    );
  }
}
/** A team event's teams and their decks in short. */
function printTeams(p: PreparedTeams) {
  const decks = new Map(p.decks.map((d) => [d.name, d]));
  for (const [name, players] of Object.entries(p.run.teams!.block.teams)) {
    console.log(`  ${name}`);
    players.forEach((x, k) => {
      const f = listFacts(decks.get(x)!);
      const legends = f.legends.map((id) => cardLabel(CARD_BY_ID[id]!)).join(' / ') || 'no Legend';
      console.log(`    ${k ? '' : '(captain) '}${x}: ${legends}${f.legends.length < 3 ? ` (${3 - f.legends.length} blank Eddie${f.legends.length === 2 ? '' : 's'})` : ''}; ${f.colors.join('/')}, ${f.units} Units, ${f.gear} Gear, ${f.programs} Programs`);
    });
  }
}
function printStandings(ev: TourneyEvent) {
  ev.standings.forEach((s, i) => console.log(`  ${String(i + 1).padStart(2)}. ${s.deck.padEnd(10)} ${s.mp} points, matches ${s.mw}-${s.ml}, games ${s.gw}-${s.gl}`));
}

async function main() {
  if (sealed) return mainSealed(sealed);
  if (chooms) return mainChooms(chooms);
  const s = built.setup;
  const shape = s ? `${s.day2 ? formatLabel(s, built.decks.length) : s.format}${s.pairings ? ', round-1 pairings set by hand' : ''}` : `Swiss ${ROUNDS} rounds Bo${BO}${cutSize(TOP, built.decks.length) ? ` + top ${cutSize(TOP, built.decks.length)}` : ''}`;
  console.log(`Tournament series: ${EVENTS} events × ${built.decks.length} decks (${V.entrants ? 'ordered list' : V.matches || V.bracket ? 'from the file' : FIELD}), ${shape} (${BOT} bot, ${THREADS} threads)`);
  console.log(`Event ids (= seeds): ${planned[0]}${planned.length > 1 ? `–${planned[planned.length - 1]}` : ''}${RECORD ? (OUT ? ` → ${OUT}` : '') : ' (not recorded)'}`);
  if (s?.day2) {
    // what is published and what is assumed, and what no simulated event models
    const note = V.preset === 'scaled' ? SCALED_NOTE : REGIONAL_PRESETS.find((p) => p.key === V.preset)?.note;
    console.log([`${twoDayWords(ROUNDS, s.day2)} ${TWO_DAY_NOT_MODELLED}`, ...(note ? [`--preset ${V.preset}: ${note} This field has ${built.decks.length} players.`] : [])].join('\n'));
  }
  if (draw) {
    const c = built.fieldDraw!;
    console.log(`Drawn field: ${draw.size} seats around --field ${FIELD}, ${c.seats.filter((x) => x.how === 'random').length} drawn at random (share ${draw.share}${draw.share > 0 ? `; a new draw each event, its seed the event id` : ''}). See it with --show-field.`);
  }
  const pool = nodePool(THREADS);
  for (const n of planned) {
    let ev: TourneyEvent;
    try {
      const b = draw && n !== START ? buildFor(n) : built;
      const bs = b.setup;
      ev = await runTournament(b.decks, { name: `Event #${n}`, rounds: ROUNDS, top: TOP, bestOf: BO, bot: BOT, seed: n }, pool.play, { id: n, ...(bs ? { setup: bs } : {}), ...(b.fieldDraw ? { fieldDraw: b.fieldDraw } : {}) });
    } catch (e) {
      console.error(`\nerror: event ${n} aborted, nothing recorded for it. ${e instanceof GameError ? e.message : String((e as Error)?.stack ?? e)}`);
      process.exit(1);
    }
    process.stderr.write('\n');
    console.log(`Event ${n} (${ev.format}): ${ev.champion ? `champion ${ev.champion}` : 'no champion (match list)'}${ev.seeds?.length ? `; bracket seeds: ${ev.seeds.join(' | ')}` : ''}`);
    if (RECORD) {
      writeEvent(ev);
      writeIndex();
    }
  }
  await pool.close();
}

async function mainChooms(s: TeamSetup) {
  const cut = cutSize(s.top, s.teams);
  console.log(`${PLAY_FORMATS[s.format].label}: ${EVENTS} event${EVENTS === 1 ? '' : 's'} × ${s.teams} teams, Swiss ${s.rounds} round${s.rounds === 1 ? '' : 's'} (${MATCH_WORDS})${cut ? ` + top ${cut}` : ''} (${BOT} bot, ${THREADS} threads)`);
  console.log(`Event ids (= seeds): ${planned[0]}${planned.length > 1 ? `–${planned[planned.length - 1]}` : ''}${RECORD ? (OUT ? ` → ${OUT}` : '') : ' (not recorded)'}`);
  if (team?.sameList.length) console.log(leftOutLine(team.sameList));
  if (team?.out.length) console.log(`Left out (${s.teams} teams need ${s.teams * 3} decks): ${team.out.map((d) => d.deck.name).join(', ')}.`);
  let h2h: EstimateFile | null = null;
  if (team) {
    if (fs.existsSync('public/data/h2h.json')) h2h = JSON.parse(fs.readFileSync('public/data/h2h.json', 'utf8')) as EstimateFile;
    else console.log('No head-to-head file (public/data/h2h.json): the captains take every game to be even.');
  }
  const pool = nodePool(THREADS);
  for (const n of planned) {
    const o = { bot: BOT, seed: n, name: `Event #${n}` };
    const p = team ? prepareChooms(s, team.teams(n), { ...o, h2h }) : prepareChoomsSealed(s, o);
    printTeams(p);
    const e = p.run.teams!.block.estimates;
    if ('pairs' in e && e.unknown?.length) console.log(`Without a rating, taken as average by the captains: ${e.unknown.join(', ')}.`);
    let ev: TourneyEvent;
    try {
      ev = await runTournament(p.decks, p.cfg, pool.play, { id: n, ...p.run });
    } catch (err) {
      console.error(`\nerror: event ${n} aborted, nothing recorded for it. ${err instanceof GameError ? err.message : String((err as Error)?.stack ?? err)}`);
      process.exit(1);
    }
    process.stderr.write('\n');
    console.log(`Event ${n} (${PLAY_FORMATS[s.format].label}, ${ev.format}): champion ${ev.champion}${ev.seeds?.length ? `; top cut: ${ev.seeds.join(' | ')}` : ''}`);
    printStandings(ev);
    if (RECORD) {
      writeEvent(ev);
      writeIndex();
    }
  }
  await pool.close();
}

async function mainSealed(s: SealedSetup) {
  const cut = cutSize(s.top, s.players);
  console.log(`Sealed: ${PLAY_FORMATS[s.format].label}, ${EVENTS} event${EVENTS === 1 ? '' : 's'} × ${s.players} players, Swiss ${s.rounds} round${s.rounds === 1 ? '' : 's'} Bo${s.bestOf}${cut ? ` + top ${cut}` : ''} (${BOT} bot, ${THREADS} threads)`);
  console.log(`Event ids (= seeds): ${planned[0]}${planned.length > 1 ? `–${planned[planned.length - 1]}` : ''}${RECORD ? (OUT ? ` → ${OUT}` : '') : ' (not recorded)'}`);
  for (const note of sealedNotes(s)) console.log(note);
  const pool = nodePool(THREADS);
  for (const n of planned) {
    const p = prepareSealed({ ...s, bot: BOT, seed: n, name: `Event #${n}` });
    printPlayers(p);
    let ev: TourneyEvent;
    try {
      ev = await runTournament(p.decks, p.cfg, pool.play, { id: n, ...p.run });
    } catch (e) {
      console.error(`\nerror: event ${n} aborted, nothing recorded for it. ${e instanceof GameError ? e.message : String((e as Error)?.stack ?? e)}`);
      process.exit(1);
    }
    process.stderr.write('\n');
    console.log(`Event ${n} (${PLAY_FORMATS[s.format].label}, ${ev.format}): champion ${ev.champion}${ev.seeds?.length ? `; top cut: ${ev.seeds.join(' | ')}` : ''}`);
    printStandings(ev);
    if (RECORD) {
      writeEvent(ev);
      writeIndex();
    }
  }
  await pool.close();
}
main();
