// Game records (docs/GAME_RECORD.md): write a game the engine plays as a plain-text record, and check that a record
// replays. Nothing is written without --out.
//
//   npm run record -- export --decks <deck a>,<deck b> --seed N [--bot easy] [--first p1|p2] [--max-turns N] [--format F] [--blank-eddies first-turn|before-hands]
//   npm run record -- export --event N (--match "<deck a> vs <deck b>" [--game G] | --index K)
//   npm run record -- export --replay <practice replay .json> [--id ID]
//   npm run record -- check <record file> [--seed N] [--loose] [--samples N] [--pool ...]
//   npm run record -- read <typed file> [--seed N] [--pool ...] [--out FILE] [--force]
//   npm run record -- draft <video id> --at mm:ss [--to mm:ss] [--format F] [--out FILE] [--force]
//   npm run record -- roundtrip [--games N] [--bot easy] [--seed N]
//   npm run record -- compare <record file> [--seat p1|p2|both] [--bots medium,hard|none] [--seeds N] [--seed N] [--bot-seed N] [--loose] [--samples N] [--pool ...] [--json] [--out FILE] [--force]
//   npm run record -- show <record file> --line N [--seed N] [--loose] [--pool ...]
//   npm run record -- import-sim <replay .json> [--pool library|set|<deck>] [--out FILE] [--force]
//
// export   plays the game and prints its full-information record (or writes it to --out FILE; an existing file is
//          replaced only with --force). A deck is named by its library file when the list and name match one, otherwise
//          written out in the header. Decks are library file or deck names (as `npm run sim -- catalog` lists them) or
//          paths to deck text files. --bot is a tier name (easy, medium, hard, mixed, deep, ...); seat 2 plays seed + 7777.
//          --event: a game of a recorded event in public/tournaments/ (--index K: the K-th game of the event, from 0, in
//          round, match and game order). --replay: a practice replay saved from the site (one replay, or an array of them
//          with --id), re-simulated with the bot it was played against.
// check    parses the record, replays it from --seed (default 1; any seed gives the same game) and says that it replays
//          to the end, with the result, or where it stops and why. Exit 1 when it does not replay (or does not parse).
// roundtrip  plays N games of the library decks (every third with a seat that picks some moves at random and chooses
//          its payments, effect order and ends of turn), exports, parses, writes and replays each from two other seeds,
//          and compares every decision, the end state and the log. Prints how many round-trip exactly; writes nothing.
// compare  replays a full-information record and, at every decision of --seat (default both), says what the coach would
//          do (its pick, and the move made graded as the Play page grades it) and what each bot in --bots would choose
//          (easy, medium, hard; default medium,hard; none for the coach alone), beside the record's move; then a summary
//          (decisions compared and skipped, the scorecard, agreement, the costliest moves with their line numbers).
//          The coach's grades carry noise, so the record is compared under --seeds N replay seeds (1 to 9, default 5:
//          --seed, --seed + 1, …; --seed defaults to 1): each grade is given as how often it came up, the summary as
//          ranges, and the costly moves split into settled (a Mistake or worse under at least four fifths of the seeds)
//          and sometimes. --seeds 1 is one plain run. --json prints the report as JSON. The same record gives the same
//          report (fixed replay, coach and bot seeds); timing goes to stderr. A record with hidden cards (?) is compared
//          over --samples N deals of them (1 to 9, default 5; it replaces --seeds): the report says what was assumed and
//          which decisions were made with a hand partly dealt.
// read     reads a record as people type it (docs/GAME_RECORD.md "Records as people type them"): prints the canonical
//          record and, on stderr, everything it had to assume, with the typed line each belongs to. Exit 1 with the line
//          when it cannot be read. check, compare and show take --loose to read their file that way.
// draft    prints an empty record to fill in from a video fetched with npm run video: the header, the link, and one
//          timestamp per still frame between --at and --to (default five minutes on).
// show     prints the table as it stands just before line --line of the record: each side's Legends, field, Gigs,
//          Eddies, hand, and deck and trash counts.
// import-sim  reads a replay file saved on cyberpunk-tcg-sim.online (docs/GAME_RECORD.md "A game from
//          cyberpunk-tcg-sim.online") and prints it as a game record, with ? where the file hides something (the
//          rival's hand, draws and deck); on stderr what it assumed, how the choices inside effects were matched, the
//          first difference from the file's game if any, and whether samples of the hidden cards replay (check and
//          compare take the record as it is). The players' names are left out (p1 and p2 are "you" and "rival").
//          Nothing is requested from that site. --pool: what the rival's deck is filled from (default library: the
//          library lists with their Legends). Exit 1 when the file can't be read or followed.
// Hidden cards: check says whether samples can be dealt (default 3), show draws the table of one sample. --pool says what a deck
//          written ? may hold, and may be given per seat: library (constructed: the library lists whose Legends include
//          every Legend the record shows for that seat, pooled, else every library list; the default), set
//          (sealed, the booster set, commoner cards likelier; the default when the header gives a sealed format), or a deck
//          (its list), as --pool set --pool p2=<deck>.
// Exit 2 on a bad command line.
import fs from 'node:fs';
import path from 'node:path';
import { makeTierBot } from '../src/ai/tiers';
import { listFingerprint } from '../src/engine/deck';
import type { Agent, Decision, DeckList, PlayerId } from '../src/engine/types';
import type { Game } from '../src/engine/engine';
import { readLiftSlice, seatLiftFromSlice, type LiftSlice } from '../src/ai/packageLift';
import { CATALOGUE_VERSION } from '../src/content/synergies/index';
import { COMPARE_BOTS, compareSeeds, DEFAULT_COMPARE_BOTS, DEFAULT_COMPARE_SEEDS, MAX_COMPARE_SEEDS, replaySeeds, seedsJson, seedsText, type CompareBot } from '../src/lib/gameRecord/coachCompare';
import { compareGames } from '../src/lib/gameRecord/compare';
import { exportGame, inlineDeck } from '../src/lib/gameRecord/exporter';
import { parseRecord, writeRecord, type DeckRef, type GameRecord } from '../src/lib/gameRecord/notation';
import { replayRecord } from '../src/lib/gameRecord/replay';
import { showAt } from '../src/lib/gameRecord/show';
import type { LibraryDeck } from '../src/lib/library';
import { isConstructedEvent } from '../src/lib/playFormat';
import { parseReplays, type PracticeReplay } from '../src/lib/practiceReplays';
import { checkReplayed, practiceAgents, refuseOtherVersion, replayedEnd } from '../src/sim/practiceReview';
import { CARDS } from '../src/engine/cards';
import { blankRule, type BlankRule } from '../src/lib/gameRecord/notation';
import { compareSamples, sampleAssumptions } from '../src/lib/gameRecord/coachCompare';
import { parseLoose, readLoose } from '../src/lib/gameRecord/loose';
import { DEFAULT_SAMPLES, MAX_SAMPLES, needsSampling, sampleRecord, sampleRecords, sampleSeeds, sightings, type Assumption, type LikelyPool } from '../src/lib/gameRecord/sample';
import { readSimText, SIM_LIMITS } from '../src/lib/gameRecord/simFile';
import { convertSimGame, legendPool } from '../src/lib/gameRecord/simImport';
import { isPlayFormat, PLAY_FORMATS } from '../src/lib/playFormat';
import { draftRecord } from '../src/lib/video/draft';
import { framesOf, parseClock, readVideo } from './video-run';
import { ArgError, bool, cli, many, Refusal, forEachGameOf, int, loadLibrary, readEvents, resolveDeck, runMain, str, TIER_BOTS, type RecordedGame } from './lib-node';

const { values: V, positionals } = cli(
  import.meta.url,
  {
    decks: str(),
    seed: int(undefined, { min: 0, max: 2 ** 31 - 1 }),
    bot: str(),
    first: str(),
    'max-turns': int(undefined, { min: 1, max: 500 }),
    event: int(undefined, { min: 1 }),
    match: str(),
    game: int(undefined, { min: 0 }),
    index: int(undefined, { min: 0 }),
    replay: str(),
    id: str(),
    games: int(undefined, { min: 1, max: 5000 }),
    out: str(),
    force: bool(),
    seat: str(),
    bots: str(),
    'bot-seed': int(undefined, { min: 0, max: 2 ** 31 - 1 }),
    seeds: int(undefined, { min: 1, max: MAX_COMPARE_SEEDS }),
    json: bool(),
    line: int(undefined, { min: 1 }),
    loose: bool(),
    samples: int(undefined, { min: 1, max: MAX_SAMPLES }),
    pool: many(),
    format: str(),
    'blank-eddies': str(),
    at: str(),
    to: str(),
  },
  { minPositionals: 1, maxPositionals: 2 },
);

const usage = (msg: string): never => {
  console.error(`error: ${msg}\nRun with --help for usage.`);
  process.exit(2);
};

const cmd = positionals[0]!;
const FILE_CMDS = ['check', 'compare', 'show', 'read', 'draft', 'import-sim'];
if (!['export', 'roundtrip', ...FILE_CMDS].includes(cmd)) usage(`unknown command "${cmd}": export, check, read, draft, roundtrip, compare, show or import-sim`);
if (!FILE_CMDS.includes(cmd) && positionals.length > 1) usage(`${cmd} takes no file argument (use --out to write the record)`);
if (FILE_CMDS.includes(cmd) && positionals.length !== 2) usage(cmd === 'draft' ? 'draft needs the video id: npm run record -- draft <id> --at mm:ss' : cmd === 'import-sim' ? 'import-sim needs the replay file: npm run record -- import-sim <replay .json>' : `${cmd} needs the record file: npm run record -- ${cmd} <file>`);
const used = (keys: string[]) => keys.filter((k) => {
  const v = (V as Record<string, unknown>)[k];
  return v !== undefined && v !== false && !(Array.isArray(v) && !v.length);
});
const allow = (keys: string[]) => {
  const extra = used(Object.keys(V)).filter((k) => !keys.includes(k));
  if (extra.length) usage(`${cmd} does not take ${extra.map((k) => `--${k}`).join(', ')}`);
};
if (V.bot !== undefined && !(TIER_BOTS as readonly string[]).includes(V.bot)) usage(`--bot must be one of ${TIER_BOTS.join(', ')}`);
if (V.first !== undefined && !/^p[12]$/i.test(V.first)) usage('--first must be p1 or p2');
if (V.format !== undefined && !isPlayFormat(V.format)) usage(`--format must be one of ${Object.keys(PLAY_FORMATS).join(', ')}`);
const BLANK_FLAG: Record<string, BlankRule> = { 'first-turn': 'firstTurn', 'before-hands': 'beforeHands' };
if (V['blank-eddies'] !== undefined && !BLANK_FLAG[V['blank-eddies']]) usage('--blank-eddies must be first-turn or before-hands');

let library: LibraryDeck[] | null = null;
const lib = () => (library ??= loadLibrary());

/** How the header names a deck: its library file when one holds exactly this list under this name, else the list. */
function deckRef(d: DeckList): DeckRef {
  const fp = listFingerprint(d);
  const hits = lib().filter((x) => x.deck.name === d.name && listFingerprint(x.deck) === fp);
  const byFile = hits.filter((x) => lib().filter((y) => y.file.toLowerCase() === x.file.toLowerCase()).length === 1);
  return byFile.length === 1 ? { kind: 'file', file: byFile[0]!.file } : inlineDeck(d);
}

/** The replay's deck lookup: a library file or deck name, or the inline list. */
function resolveRef(ref: DeckRef, seat: PlayerId): DeckList | string {
  const who = seat === 0 ? 'p1' : 'p2';
  if (ref.kind === 'list') return { name: ref.name, legends: [...ref.legends], main: [...ref.main], sideboard: [] };
  if (ref.kind === 'unknown') return `The header does not say ${who}'s deck.`;
  const hits = ref.kind === 'file' ? lib().filter((x) => x.file.toLowerCase() === ref.file.toLowerCase()) : lib().filter((x) => x.deck.name.toLowerCase() === ref.name.toLowerCase());
  const what = ref.kind === 'file' ? `file ${ref.file}` : `deck name "${ref.name}"`;
  if (!hits.length) return `The header names ${who}'s deck by ${what}, but no deck in the library (data/decks) has it.`;
  if (hits.length > 1) return `The header names ${who}'s deck by ${what}, which more than one library deck has (${hits.map((x) => x.file).join(', ')}); name it by file.`;
  const d = hits[0]!.deck;
  return { name: d.name, legends: [...d.legends], main: [...d.main], sideboard: [] };
}

/** What a deck that is not known may hold (--pool; see the header). */
function poolFor(rec: GameRecord): (seat: PlayerId) => LikelyPool {
  const own: (string | undefined)[] = [undefined, undefined];
  for (const x of V.pool) {
    const m = x.match(/^(p1|p2)=(.+)$/i);
    if (m) own[m[1]!.toLowerCase() === 'p1' ? 0 : 1] = m[2]!;
    else own.fill(x);
  }
  const sealed = rec.header.format !== undefined && PLAY_FORMATS[rec.header.format].sealed;
  return (seat) => {
    const what = own[seat] ?? (sealed ? 'set' : 'library');
    // the library lists that have every Legend the record shows for this seat (pooled), else every library list
    if (what === 'library') return legendPool(lib().map((x) => x.deck), sightings(rec, seat).legends);
    if (what === 'set') {
      const often: Record<string, number> = { Common: 7, Uncommon: 6, Rare: 3 };
      const pool = CARDS.filter((c) => c.set === 'welcometonightcityretail').flatMap((c) => Array<{ id: string; legend: boolean }>(often[c.rarity] ?? 1).fill({ id: c.id, legend: c.type === 'Legend' }));
      return { name: 'the booster set, commoner cards likelier', legends: pool.filter((c) => c.legend).map((c) => c.id), main: pool.filter((c) => !c.legend).map((c) => c.id) };
    }
    const d = deckArg(what);
    return { name: `the list of ${d.name}`, legends: d.legends, main: d.main };
  };
}

const assumptionLines = (xs: readonly Assumption[]) => xs.map((a) => `  ${a.line ? `line ${a.line}: ` : ''}${a.text}`);

const gameDeck = (d: Pick<DeckList, 'name' | 'legends' | 'main'>): DeckList => ({ name: d.name, legends: [...d.legends], main: [...d.main], sideboard: [] });

function deckArg(q: string): DeckList {
  try {
    return gameDeck(resolveDeck(q.trim(), lib()).deck);
  } catch (e) {
    return usage((e as Error).message);
  }
}

async function writeOut(text: string) {
  if (!V.out) {
    process.stdout.write(text);
    return;
  }
  if (fs.existsSync(V.out) && !V.force) usage(`${V.out} exists; pass --force to replace it`);
  fs.mkdirSync(path.dirname(path.resolve(V.out)), { recursive: true });
  fs.writeFileSync(V.out, text);
  console.error(`wrote ${V.out} (${text.split('\n').length - 1} lines, ${Buffer.byteLength(text)} bytes)`);
}

async function exportCmd() {
  const modes = [V.decks !== undefined, V.event !== undefined, V.replay !== undefined].filter(Boolean).length;
  if (modes !== 1) usage('export needs exactly one of --decks, --event or --replay');
  const today = new Date().toISOString().slice(0, 10);
  if (V.decks !== undefined) {
    allow(['decks', 'seed', 'bot', 'first', 'max-turns', 'format', 'blank-eddies', 'out', 'force']);
    if (V.seed === undefined) usage('export --decks needs --seed');
    const names = V.decks.split(',');
    if (names.length !== 2 || names.some((x) => !x.trim())) usage('--decks takes two decks separated by a comma');
    const decks: [DeckList, DeckList] = [deckArg(names[0]!), deckArg(names[1]!)];
    const bot = V.bot ?? 'easy';
    const seed = V.seed!;
    const blank = V['blank-eddies'] !== undefined ? BLANK_FLAG[V['blank-eddies']] : blankRule(V.format !== undefined && isPlayFormat(V.format) ? { format: V.format } : {});
    const ex = await exportGame({
      decks,
      agents: [makeTierBot(bot, seed), makeTierBot(bot, seed + 7777)],
      seed,
      ...(V.first ? { first: (V.first.toLowerCase() === 'p1' ? 0 : 1) as PlayerId } : {}),
      ...(V['max-turns'] !== undefined ? { maxTurns: V['max-turns'] } : {}),
      ...(V.format !== undefined && isPlayFormat(V.format) ? { format: V.format } : {}),
      ...(blank ? { blankEddies: blank } : {}),
      deckRefs: [deckRef(decks[0]), deckRef(decks[1])],
      players: [`${bot} bot`, `${bot} bot`],
      date: today,
      source: `npm run record -- export, bot ${bot}, seed ${seed}`,
    });
    return writeOut(ex.text);
  }
  if (V.event !== undefined) {
    allow(['event', 'match', 'game', 'index', 'out', 'force']);
    if ((V.match === undefined) === (V.index === undefined)) usage('export --event needs --match "<deck a> vs <deck b>" or --index K');
    if (V.game !== undefined && V.match === undefined) usage('--game goes with --match');
    const ev = readEvents().find((e) => e.id === V.event);
    if (!ev) usage(`no recorded event ${V.event} in public/tournaments`);
    if (!isConstructedEvent(ev)) usage(`event ${V.event} was not played in constructed: game records carry constructed games only`);
    const games: RecordedGame[] = [];
    forEachGameOf([ev!], (x) => games.push(x));
    let pick: RecordedGame | undefined;
    if (V.index !== undefined) {
      pick = games[V.index];
      if (!pick) usage(`event ${V.event} has ${games.length} games (--index 0 to ${games.length - 1})`);
    } else {
      const m = V.match!.split(/\s+vs\.?\s+/i);
      if (m.length !== 2) usage('--match takes "<deck a> vs <deck b>"');
      const [a, b] = m.map((x) => x.trim().toLowerCase());
      const inMatch = games.filter((x) => x.match.a.toLowerCase() === a && x.match.b.toLowerCase() === b);
      if (!inMatch.length) usage(`event ${V.event} has no match "${V.match}" (deck a first, as the event lists it)`);
      pick = inMatch[V.game ?? 0];
      if (!pick) usage(`that match has ${inMatch.length} games (--game 0 to ${inMatch.length - 1})`);
    }
    const g = pick!;
    const list = (name: string, base: string) => gameDeck({ name, legends: ev!.decks[base]!.legends, main: ev!.decks[base]!.main });
    const decks: [DeckList, DeckList] = [list(g.match.a, g.decks[0]), list(g.match.b, g.decks[1])];
    const ex = await exportGame({
      decks,
      agents: [makeTierBot(ev!.bot, g.game.seed), makeTierBot(ev!.bot, g.game.seed + 7777)],
      seed: g.game.seed,
      first: g.game.first,
      deckRefs: [deckRef(decks[0]), deckRef(decks[1])],
      players: [`${ev!.bot} bot`, `${ev!.bot} bot`],
      date: ev!.date,
      source: `event ${ev!.id}, ${g.match.a} vs ${g.match.b}, game ${g.match.games.indexOf(g.game)}`,
    });
    if ((ex.state.winner ?? 'tie') !== g.game.winner || ex.state.turn !== g.game.turns)
      throw new Refusal(`this game no longer plays as the event recorded it (the event says ${g.game.winner} at turn ${g.game.turns}, it now ends ${ex.state.winner} at turn ${ex.state.turn}): the bots or the engine changed since`);
    return writeOut(ex.text);
  }
  allow(['replay', 'id', 'out', 'force']);
  let raw: string;
  try {
    raw = fs.readFileSync(V.replay!, 'utf8');
  } catch (e) {
    return usage(`can't read ${V.replay}: ${(e as Error).message}`);
  }
  const parsed = raw.trim().startsWith('[') ? parseReplays(raw) : parseReplays(`[${raw}]`);
  const r: PracticeReplay | undefined = V.id ? parsed.find((x) => x.id === V.id) : parsed.length === 1 ? parsed[0] : undefined;
  if (!r) return usage(V.id ? `no replay with id ${V.id} in ${V.replay}` : `${V.replay} holds ${parsed.length} complete replays; pick one with --id`);
  const decks: [DeckList, DeckList] = [gameDeck(r.decks[0]), gameDeck(r.decks[1])];
  const spec = { ...r, decks };
  refuseOtherVersion(spec);
  const agents = practiceAgents(spec);
  const ex = await exportGame({
    decks,
    agents,
    seed: r.seed,
    ...(r.first !== undefined ? { first: r.first } : {}),
    deckRefs: [deckRef(decks[0]), deckRef(decks[1])],
    players: r.pvp ? (r.pvp.seat === 0 ? ['You', r.pvp.rival] : [r.pvp.rival, 'You']) : ['You', `${r.botLevel} bot`],
    date: r.date.slice(0, 10),
    source: `practice replay ${r.id}`,
  });
  checkReplayed(spec, agents, replayedEnd(ex.state));
  return writeOut(ex.text);
}

/** The record file named on the command line, parsed; prints the problems and exits 1 when it does not parse. */
function readRecordFile(): { file: string; pr: ReturnType<typeof parseRecord> & { record: GameRecord } } {
  const file = positionals[1]!;
  let text: string;
  try {
    text = fs.readFileSync(file, 'utf8');
  } catch (e) {
    return usage(`can't read ${file}: ${(e as Error).message}`);
  }
  const pr = V.loose ? { ...parseLoose(text), unknownLines: [] } : parseRecord(text);
  if (!pr.record) {
    for (const e of pr.errors) console.log(`line ${e.line}: ${e.message}`);
    console.log(`${file} does not parse (${pr.errors.length} problem${pr.errors.length === 1 ? '' : 's'}).`);
    process.exit(1);
  }
  return { file, pr: pr as ReturnType<typeof parseRecord> & { record: GameRecord } };
}

async function compareCmd() {
  allow(['seat', 'bots', 'seed', 'seeds', 'samples', 'pool', 'loose', 'bot-seed', 'json', 'out', 'force']);
  const seat = (V.seat ?? 'both').toLowerCase();
  if (!['p1', 'p2', 'both'].includes(seat)) usage('--seat must be p1, p2 or both');
  const seats: PlayerId[] = seat === 'p1' ? [0] : seat === 'p2' ? [1] : [0, 1];
  const botList = (V.bots ?? DEFAULT_COMPARE_BOTS.join(',')).toLowerCase();
  const bots = botList === 'none' ? [] : botList.split(',').map((x) => x.trim());
  for (const b of bots) if (!(COMPARE_BOTS as readonly string[]).includes(b)) usage(`--bots takes ${COMPARE_BOTS.join(', ')} (comma-separated) or none, got "${b}"`);
  if (new Set(bots).size !== bots.length) usage('--bots names a bot twice');
  const { file, pr } = readRecordFile();
  // the coach's package notes read the lift slice as the Play page does (read only; absent = worded as unmeasured)
  let slice: LiftSlice | null = null;
  let current = false;
  try {
    slice = readLiftSlice(JSON.parse(fs.readFileSync('public/data/lift.json', 'utf8')));
    current = slice?.catalogueVersion === CATALOGUE_VERSION;
  } catch {
    slice = null;
  }
  const t0 = Date.now();
  const ms = { coach: [] as number[], bots: {} as Record<string, number[]> };
  let compared = 0;
  const seeds = replaySeeds(V.seed ?? 1, V.seeds ?? DEFAULT_COMPARE_SEEDS);
  const sampled = !!V.loose || needsSampling(pr.record);
  if (V.samples !== undefined && !sampled) usage('--samples is for a record with hidden cards; this one has none (use --seeds)');
  if (V.seeds !== undefined && sampled) usage('a record with hidden cards is compared over --samples, not --seeds');
  const options = {
    botSeed: V['bot-seed'] ?? 1,
    seats,
    bots: bots as CompareBot[],
    resolveDeck: resolveRef,
    lift: (g: Game, p: PlayerId) => seatLiftFromSlice(slice, g.P(p).listId, current),
    onStep: (x: { compared: boolean; ms: { coach: number; bots: Record<string, number> } }) => {
      if (!x.compared) return;
      compared++;
      ms.coach.push(x.ms.coach);
      for (const [b, t] of Object.entries(x.ms.bots)) (ms.bots[b] ??= []).push(t);
      if (compared % 20 === 0) process.stderr.write(`  ${compared} decisions compared (${((Date.now() - t0) / 1000).toFixed(1)} s)\n`);
    },
  };
  let reports: Awaited<ReturnType<typeof compareSeeds>>;
  let words: { notes: string[] } | undefined;
  let used = seeds;
  if (sampled) {
    used = sampleSeeds(V.seed ?? 1, V.samples ?? DEFAULT_SAMPLES);
    const c = await compareSamples(pr.record, { ...options, pool: poolFor(pr.record), loose: !!V.loose }, used);
    if (!c.reports.length) {
      console.log(c.failed ?? 'No sample could be dealt.');
      process.exit(1);
    }
    if (c.failed) c.words.notes.push(`  Only ${c.reports.length} of ${used.length} samples could be dealt: ${c.failed}`);
    reports = c.reports;
    words = c.words;
    used = c.samples.map((x) => x.seed);
  } else reports = await compareSeeds(pr.record, options, seeds);
  const r = reports[0]!;
  if (r.refused) {
    console.log(r.refused);
    process.exit(1);
  }
  const total = (Date.now() - t0) / 1000;
  const mean = (xs: number[]) => (xs.length ? (xs.reduce((a, b) => a + b, 0) / xs.length).toFixed(0) : '—');
  const sum = (xs: number[]) => (xs.reduce((a, b) => a + b, 0) / 1000).toFixed(1);
  process.stderr.write(
    `Compared ${r.compared.length} decisions under ${used.length} ${sampled ? 'sample' : 'replay seed'}${used.length === 1 ? '' : 's'} (${used.join(', ')}) in ${total.toFixed(1)} s: coach ${sum(ms.coach)} s (${mean(ms.coach)} ms a decision)${Object.entries(ms.bots)
      .map(([b, xs]) => `, ${b} ${sum(xs)} s (${mean(xs)} ms)`)
      .join('')}.\n`,
  );
  const text = V.json ? `${JSON.stringify(words ? { ...seedsJson(reports), samples: words.notes } : seedsJson(reports), null, 2)}\n` : seedsText(reports, path.basename(file), words);
  await writeOut(text);
  if (reports.some((x) => !x.ok)) process.exit(1);
}

async function showCmd() {
  allow(['line', 'seed', 'loose', 'pool']);
  if (V.line === undefined) usage('show needs --line N');
  const { pr } = readRecordFile();
  let rec = pr.record;
  if (V.loose || needsSampling(rec)) {
    const s = await sampleRecord(rec, { seed: V.seed ?? 1, resolveDeck: resolveRef, pool: poolFor(rec), loose: !!V.loose });
    if (!s.ok) {
      console.log(s.message);
      process.exit(1);
    }
    rec = s.sample.record;
    console.log(`One sample of the hidden cards (seed ${s.sample.seed}); another seed deals them differently.`);
  }
  const r = await showAt(rec, V.line!, { seed: V.seed ?? 1, resolveDeck: resolveRef });
  if (!r.ok) {
    console.log(r.message);
    process.exit(1);
  }
  process.stdout.write(r.text);
}

async function checkCmd() {
  allow(['seed', 'loose', 'samples', 'pool']);
  const { pr } = readRecordFile();
  const lines = pr.record.lines.filter((l) => l.ev.k !== 'note').length;
  if (pr.unknownLines.length) console.log(`Lines with hidden cards or values (?): ${pr.unknownLines.join(', ')}.`);
  const seed = V.seed ?? 1;
  if (V.loose || needsSampling(pr.record)) {
    const want = V.samples ?? 3;
    const { samples, failed } = await sampleRecords(pr.record, { resolveDeck: resolveRef, pool: poolFor(pr.record), loose: !!V.loose }, sampleSeeds(seed, want));
    if (failed) console.log(`${samples.length} of ${want} samples could be dealt; sample ${failed.seed}${failed.line ? ` stops at line ${failed.line}` : ' stops'}: ${failed.message}`);
    if (samples.length) {
      console.log(`${samples.length} of ${want} sample${want === 1 ? '' : 's'} of the hidden cards dealt and replayed${samples[0]!.partial ? ' (the record stops in mid-game)' : ''}. ${lines} lines, ${samples[0]!.own.length} decisions in the first sample.`);
      const xs = assumptionLines(sampleAssumptions(samples));
      if (xs.length) console.log(`Assumed:\n${xs.join('\n')}`);
    }
    if (failed) process.exit(1);
    return;
  }
  const r = await replayRecord(pr.record, { seed, resolveDeck: resolveRef });
  if (!r.ok) {
    console.log(`Stops${r.stop!.line ? ` at line ${r.stop!.line}` : ''}: ${r.stop!.message}`);
    process.exit(1);
  }
  const s = r.state!;
  const winner = s.winner === null || s.winner === 'tie' ? 'a draw' : `${s.winner === 0 ? 'p1' : 'p2'} (${s.players[s.winner].name}) wins`;
  console.log(`Replays to the end (seed ${seed}): ${winner} at turn ${s.turn}, ${s.winReason}. ${lines} lines, ${r.decisions.length} decisions replayed.`);
}

async function readCmd() {
  allow(['seed', 'pool', 'out', 'force']);
  const file = positionals[1]!;
  let text: string;
  try {
    text = fs.readFileSync(file, 'utf8');
  } catch (e) {
    return usage(`can't read ${file}: ${(e as Error).message}`);
  }
  const p = parseLoose(text);
  const r = await readLoose(text, { seed: V.seed ?? 1, resolveDeck: resolveRef, ...(p.record ? { pool: poolFor(p.record) } : {}) });
  if (!r.ok) {
    for (const e of r.errors) console.log(`${e.line ? `line ${e.line}: ` : ''}${e.message}`);
    console.log(`${file} could not be read (${r.errors.length} problem${r.errors.length === 1 ? '' : 's'}).`);
    process.exit(1);
  }
  await writeOut(r.text);
  console.error(`${r.partial ? 'The record stops in mid-game. ' : ''}${r.assumptions.length ? `Assumed (line numbers of ${path.basename(file)}):\n${assumptionLines(r.assumptions).join('\n')}` : 'Nothing was assumed.'}`);
}

async function importSimCmd() {
  allow(['out', 'force', 'pool']);
  if (V.pool.length > 1 || V.pool.some((x) => /^p[12]=/i.test(x))) usage("import-sim takes one --pool, for the rival's deck (the one not known)");
  const file = positionals[1]!;
  let text: string;
  try {
    if (fs.statSync(file).size > SIM_LIMITS.chars * 4) return usage(`${file} is larger than a replay file can be`);
    text = fs.readFileSync(file, 'utf8');
  } catch (e) {
    return usage(`can't read ${file}: ${(e as Error).message}`);
  }
  const read = readSimText(text);
  if (!read.ok) {
    console.log(read.error);
    process.exit(1);
  }
  // what the rival's deck may hold: the library lists with their Legends (the default), or --pool (set, or a deck)
  const decks = lib().map((x) => x.deck);
  const given = V.pool[0] && V.pool[0] !== 'library' ? poolFor({ header: { players: [null, null], decks: [{ kind: 'unknown' }, { kind: 'unknown' }], first: 0 }, lines: [] })(0) : null;
  const t0 = Date.now();
  const c = await convertSimGame(read.game, { pool: (legends) => given ?? legendPool(decks, legends) });
  if (!c.record) {
    console.log(c.stop ?? 'The game could not be followed.');
    process.exit(1);
  }
  await writeOut(c.text);
  const say = (x: string) => console.error(x);
  const who = (p: PlayerId | 'tie' | null) => (p === null || p === 'tie' ? 'a draw' : p === c.me ? 'you win' : 'the rival wins');
  say(`Converted in ${((Date.now() - t0) / 1000).toFixed(1)} s (${c.starts} start${c.starts === 1 ? '' : 's'}): you are ${c.me === 0 ? 'p1' : 'p2'}; ${c.matched.byLog} main-phase actions read from the file's log, ${c.matched.byState} choices inside effects matched by the board${c.matched.unmatched ? `, ${c.matched.unmatched} action${c.matched.unmatched === 1 ? '' : 's'} whose board matched none of the file's` : ''}.`);
  say(c.stop ? `The record stops early: ${c.stop}` : `Our engine's game ends at turn ${c.result.turns}: ${who(c.result.winner)} (${c.result.reason}).`);
  say(c.difference ? `First difference: ${c.difference}` : "Our engine's board matched the file's after every action and at the end.");
  say('Assumed:');
  for (const a of c.assumptions) say(`  ${a}`);
  const { samples, failed } = await sampleRecords(c.record, { resolveDeck: resolveRef, pool: poolFor(c.record) }, sampleSeeds(1, 3));
  say(failed ? `Only ${samples.length} of 3 samples of the hidden cards replay; sample ${failed.seed}${failed.line ? ` stops at line ${failed.line}` : ' stops'}: ${failed.message}` : `3 of 3 samples of the hidden cards replay (npm run record -- check / compare take the record as it is).`);
  if (c.stop || failed) process.exit(1);
}

async function draftCmd() {
  allow(['at', 'to', 'format', 'out', 'force']);
  if (V.at === undefined) usage('draft needs --at mm:ss');
  const at = parseClock(V.at!);
  const to = V.to !== undefined ? parseClock(V.to) : at !== null ? at + 300 : null;
  if (at === null || to === null || to <= at) return usage('--at and --to are times of the video (mm:ss or h:mm:ss), --to after --at');
  const v = readVideo(positionals[1]!);
  if (!v) throw new Refusal(`no video ${positionals[1]} in data/raw/video; fetch it first: npm run video -- get <link>`);
  await writeOut(draftRecord({ meta: v.meta, frames: framesOf(v.dir), at, to, ...(V.format !== undefined && isPlayFormat(V.format) ? { format: V.format } : {}) }));
}

/** A seat that picks some moves at random and chooses its own payments, effect order and ends of turn. */
class RandomPerson implements Agent {
  name = 'person';
  choosesPayment = true;
  choosesOrder = true;
  confirmsEndTurn = true;
  private r: number;
  private inner: Agent;
  constructor(seed: number, bot: string) {
    this.r = seed >>> 0;
    this.inner = makeTierBot(bot, seed + 99);
  }
  private rnd() {
    this.r = (Math.imul(this.r, 1664525) + 1013904223) >>> 0;
    return this.r / 2 ** 32;
  }
  async decide(g: Game, d: Decision): Promise<number[]> {
    if (d.kind === 'pay' || d.kind === 'order') return [this.rnd() < 0.5 ? 0 : Math.floor(this.rnd() * d.options.length)];
    if (d.options.length > 1 && this.rnd() < 0.3) return [Math.floor(this.rnd() * d.options.length)];
    if (d.kind === 'action' && d.options.length === 1) return [0];
    return this.inner.decide(g, d);
  }
}

async function roundtripCmd() {
  allow(['games', 'bot', 'seed']);
  const n = V.games ?? 30;
  const bot = V.bot ?? 'easy';
  const base = V.seed ?? 1000;
  const decks = lib().map((x) => gameDeck(x.deck));
  let exact = 0;
  const problems: string[] = [];
  const t0 = Date.now();
  for (let i = 0; i < n; i++) {
    const seed = base + i;
    const pair: [DeckList, DeckList] = [decks[seed % decks.length]!, decks[(seed * 13 + 5) % decks.length]!];
    const agents: [Agent, Agent] = [i % 3 === 2 ? new RandomPerson(seed, bot) : makeTierBot(bot, seed), makeTierBot(bot, seed + 7777)];
    const ex = await exportGame({ decks: pair, agents, seed, first: (seed % 2) as PlayerId });
    const pr = parseRecord(ex.text);
    if (!pr.record) {
      problems.push(`seed ${seed}: does not parse: line ${pr.errors[0]!.line}: ${pr.errors[0]!.message}`);
      continue;
    }
    if (writeRecord(pr.record) !== ex.text) {
      problems.push(`seed ${seed}: parse then write does not give the same text`);
      continue;
    }
    let ok = true;
    for (const rs of [seed * 31 + 7, seed * 17 + 3]) {
      const r = await replayRecord(pr.record, { seed: rs, resolveDeck: resolveRef });
      if (!r.ok) {
        problems.push(`seed ${seed}: replay from seed ${rs} stops${r.stop!.line ? ` at line ${r.stop!.line}` : ''}: ${r.stop!.message}`);
        ok = false;
        break;
      }
      const c = compareGames(ex, { state: r.state!, decisions: r.decisions });
      if (!c.same) {
        problems.push(`seed ${seed}: replay from seed ${rs} differs: ${c.decisionDiff ?? c.stateDiff ?? c.logDiff}`);
        ok = false;
        break;
      }
    }
    if (ok) exact++;
  }
  console.log(`${exact} of ${n} games round-trip exactly (bot ${bot}, seeds ${base}–${base + n - 1}, ${((Date.now() - t0) / 1000).toFixed(1)} s).`);
  for (const p of problems.slice(0, 20)) console.log(`  ${p}`);
  if (exact < n) process.exit(1);
}

runMain(async () => {
  try {
    if (cmd === 'export') await exportCmd();
    else if (cmd === 'check') await checkCmd();
    else if (cmd === 'compare') await compareCmd();
    else if (cmd === 'show') await showCmd();
    else if (cmd === 'read') await readCmd();
    else if (cmd === 'draft') await draftCmd();
    else if (cmd === 'import-sim') await importSimCmd();
    else await roundtripCmd();
  } catch (e) {
    if (e instanceof ArgError) usage(e.message);
    // a practice replay that no longer plays as recorded (src/ai/reviewer.ts ReplayDiverged): its sentence, no stack
    if (e instanceof Error && e.name === 'ReplayDiverged') throw new Refusal(e.message);
    throw e;
  }
});
