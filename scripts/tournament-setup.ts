// The event setup scripts/tournament.ts builds from its flags: the entrants (field, an ordered --entrants list, or the
// decks a match list or bracket file names), the format, pairings set by hand and the other options. Pure apart from
// the deck resolver and file reader it is given, so the flags are tested without running an event (tests/tournament-cli.test.ts).
// Bad input throws ArgError: the CLI prints it and exits 2 before anything is played or written.
// A field holds each list once (src/lib/distinctLists.ts): an automatic field leaves out a deck whose list is already in
// it and says so, and decks named by hand that are the same list under two names are refused, unless allowSameLists.
import { ArgError, type RecordedEvent } from './lib-node';
import type { LibraryDeck } from '../src/lib/library';
import type { DeckList } from '../src/engine/types';
import { distinctLists, type SameList } from '../src/lib/distinctLists';
import { listOf } from '../src/lib/listTwin';
import { isEorChicagoTop64, isShowdownWinner } from '../src/lib/importedOrigin';
import { drawField, FieldDrawError, fieldDrawRecord, type DrawnField, type FieldDrawRecord, type PillWeights, type RatedRow } from '../src/lib/mixedField';
import {
  autoRounds,
  BEST_OF,
  copyName,
  isPlainSetup,
  setupProblems,
  type BestOf,
  type EntrantRef,
  type EventFormat,
  type EventSetup,
  type ForcedPair,
  type Game1Rule,
  type MatchSpec,
  type NextRule,
} from '../src/lib/eventFormats';
import { REGIONAL_PRESETS, scaledTwoDay, type TwoDayFormat } from '../src/lib/twoDay';
import { sealedDefaults, sealedProblems, type SealedEventFormat, type SealedSetup } from '../src/lib/sealedRecord';
import { entrantCount, makeTeams, seatProblems, TEAM_LIMITS, TEAM_PLAYERS, teamDefaults, teamField, teamProblems, type Strength, type TeamBy, type TeamSetup } from '../src/lib/teamEvent';
import { placesCount } from '../src/lib/eventPlaces';

/** The highest event id: an id is also the event's seed (× 1,000,000), and the rating series' seeds start at 1,000,000,000. */
export const MAX_EVENT_ID = 999;

/** Why these event ids can't be played, or null: from 1000 on their games would share seeds with the rating series' (docs/RANDOMNESS.md §3.4). */
export const eventIdProblem = (first: number, events: number): string | null =>
  first + events - 1 > MAX_EVENT_ID
    ? `--start ${first} with ${events} event${events === 1 ? '' : 's'} reaches event ${first + events - 1}: an event id is also its seed, and from event ${MAX_EVENT_ID + 1} on its games would use the rating series' seeds`
    : null;

/** The flags of a drawn field (src/lib/mixedField.ts): only with --field-size. */
export const DRAW_FLAGS = ['field-size', 'fill', 'mix', 'pill-weights'] as const;

/** The flags of a constructed event (its field, format and arrangements): a sealed event takes none of them. */
export const CONSTRUCTED_FLAGS = ['field', 'entrants', 'allow-same-lists', 'format', 'preset', 'day2-points', 'day2-rounds', 'pair', 'cut-seeds', 'bracket-bo', 'bracket', 'matches', 'times', 'mirror', 'groups', 'advance', 'game1', 'next', ...DRAW_FLAGS, 'show-field'] as const;

/** The flags given on a command line, by name ("--field=x" and "--field x" alike). */
export const flagsGiven = (argv: readonly string[]): string[] => argv.flatMap((a) => /^--([^=]+)/.exec(a)?.[1] ?? []);

/** The sealed event of the flags (--sealed, --players, --rounds, --bo, --top). Throws ArgError for what it does not take. */
export function sealedFromFlags(f: { format: SealedEventFormat; players?: number; rounds: string; bo?: number; top?: number; argv: readonly string[] }): SealedSetup {
  const not = flagsGiven(f.argv).filter((x) => (CONSTRUCTED_FLAGS as readonly string[]).includes(x));
  if (not.length) throw new ArgError(`--sealed takes no --${not.join(' or --')}: its players build their decks from the packs they open, and it is plain Swiss`);
  const d = sealedDefaults(f.format);
  const s: SealedSetup = { ...d, players: f.players ?? d.players, rounds: f.rounds === 'auto' ? d.rounds : Number(f.rounds), bestOf: (f.bo ?? d.bestOf) as SealedSetup['bestOf'], top: f.top ?? d.top };
  const problems = sealedProblems(s);
  if (problems.length) throw new ArgError(problems.join(' '));
  return s;
}

/** The flags of a Chooms event's own decks: the sealed kind takes none of them. */
export const TEAM_DECK_FLAGS = ['field', 'entrants', 'team-by'] as const;

/** The options of --chooms (--teams, --rounds, --top). Throws ArgError for what it does not take. */
export function choomsFromFlags(f: { kind: 'constructed' | 'sealed'; teams?: number; rounds: string; top?: number; argv: readonly string[] }): TeamSetup {
  const decks = TEAM_DECK_FLAGS as readonly string[];
  const refused = ['sealed', 'players', 'bo', ...CONSTRUCTED_FLAGS.filter((x) => !decks.includes(x)), ...(f.kind === 'sealed' ? decks : [])];
  const not = flagsGiven(f.argv).filter((x) => refused.includes(x));
  if (not.length) throw new ArgError(`--chooms ${f.kind} takes no --${not.join(' or --')}: ${f.kind === 'sealed' ? 'its teams build their decks from the packs they open, and ' : ''}it is plain Swiss with three best-of-one games a match`);
  const d = teamDefaults(f.kind === 'sealed' ? 'chooms-sealed' : 'chooms');
  const s: TeamSetup = { ...d, teams: f.teams ?? d.teams, rounds: f.rounds === 'auto' ? d.rounds : Number(f.rounds), top: f.top ?? d.top };
  const problems = teamProblems(s);
  if (problems.length) throw new ArgError(problems.join(' '));
  return s;
}

export interface ChoomsTeams {
  setup: TeamSetup;
  /** the teams of an event (random teams are drawn from its seed) */
  teams: (seed: number) => LibraryDeck[][];
  /** decks left out: over the number needed, or with a list already in the field */
  out: LibraryDeck[];
  sameList: SameList<LibraryDeck>[];
}

/**
 * The teams of a constructed Chooms event: --entrants in order (three in a row are a team), else a field's best-rated decks
 * made into teams by --team-by. Without --teams, as many of the default as the decks allow.
 */
export function choomsTeams(f: { setup: TeamSetup; teamsGiven: boolean; entrants?: LibraryDeck[]; field: () => LibraryDeck[]; by: TeamBy; strength: Strength }): ChoomsTeams {
  const listed = f.entrants;
  const decks = listed ?? f.field();
  const most = Math.floor((listed ? decks.length : distinctLists(decks).kept.length) / TEAM_PLAYERS);
  const teams = f.teamsGiven ? f.setup.teams : Math.min(listed ? TEAM_LIMITS.maxTeams : f.setup.teams, most);
  if (teams < TEAM_LIMITS.minTeams || teams > most) throw new ArgError(`${Math.max(teams, TEAM_LIMITS.minTeams)} teams need ${Math.max(teams, TEAM_LIMITS.minTeams) * TEAM_PLAYERS} decks with different lists; there are ${listed ? decks.length : distinctLists(decks).kept.length}`);
  const needed = teams * TEAM_PLAYERS;
  const picked = listed ? { decks: decks.slice(0, needed), out: decks.slice(needed), sameList: [] } : teamField(decks, needed, f.strength);
  const of = (seed: number) => makeTeams(picked.decks, teams, listed ? 'order' : f.by, seed, f.strength);
  const problems = seatProblems(of(1));
  if (problems.length) throw new ArgError(problems.join(' '));
  return { setup: { ...f.setup, teams }, teams: of, out: picked.out, sameList: picked.sameList };
}

export interface SetupFlags {
  /** undefined = inferred: matches with --matches, single-elim with --bracket, otherwise swiss */
  format?: EventFormat;
  bo: BestOf;
  /** Swiss rounds, or 'auto' (a two-day event: its day-1 rounds) */
  rounds: string;
  top: number;
  /** --preset: a regional's two-day numbers, used where a flag gives none (`rounds` 'auto', no `given`) */
  preset?: string;
  /** with a preset: the top cut and best-of given on the command line (the preset's otherwise) */
  given?: { top?: number; bo?: BestOf };
  /** --day2-points / --day2-rounds: a two-day event (src/lib/twoDay.ts); both or neither */
  day2Points?: number;
  day2Rounds?: number;
  /** "A vs B", round 1 of a Swiss event */
  pair: string[];
  /** contents of --matches (already read and parsed) */
  matches?: unknown;
  /** contents of --bracket (already read and parsed) */
  bracket?: unknown;
  /** ordered comma list of decks (seed order); a deck listed twice is entered twice ("X #2") */
  entrants?: string;
  /** comma list of best-of per bracket round, e.g. "3,3,5" */
  bracketBo?: string;
  times: number;
  mirror: boolean;
  groups: number;
  advance: number;
  game1: Game1Rule;
  next: NextRule;
  /** comma list: the top-cut seeds in order, set by hand */
  cutSeeds?: string;
  /** --allow-same-lists: enter decks whose lists are the same (otherwise a field holds each list once) */
  allowSameLists?: boolean;
  /** --field-size and its flags: a drawn field (src/lib/mixedField.ts), the --field decks being its base */
  draw?: DrawFlags;
}

/** A drawn field's options (--field-size, --mix, --pill-weights): the --field decks are its base. */
export interface DrawFlags {
  size: number;
  share: number;
  weights: PillWeights;
  weightsFrom: 'showdown' | 'given';
  /** the draw's seed: the event id */
  seed: number;
  /** what --field said */
  base: string;
  /** the decks the fill and the random seats come from (the library's automatic-field pool) */
  pool: readonly LibraryDeck[];
  /** the ratings table's rows, and its `updated` stamp */
  rated: readonly RatedRow[];
  ratingsStamp?: string;
}
/** An event's row in the index (src/data/tournaments.json), from its recorded file. */
export function eventIndexRow(e: RecordedEvent) {
  const count = (parts: readonly { matches: readonly { games: readonly unknown[] }[] }[]) => parts.reduce((a, r) => a + r.matches.reduce((b, m) => b + m.games.length, 0), 0);
  return {
    id: e.id,
    date: e.date,
    // the site labels an event historical from this (src/lib/playedRecord.ts isHistorical); absent on pre-version events
    ...(typeof e.simVersion === 'number' ? { simVersion: e.simVersion } : {}),
    bot: e.bot,
    format: e.format,
    // the format it was played in when that is not constructed (src/lib/playFormat.ts); constructed events carry no key
    ...(e.playFormat !== undefined ? { playFormat: e.playFormat } : {}),
    // custom events (another format, two days, a drawn field with copies, or pairings set by hand) are marked; standard
    // events carry neither field. A custom event whose places count all the same (src/lib/eventPlaces.ts) says so.
    ...(e.custom ? { custom: true } : {}),
    ...(e.custom && placesCount(e) ? { placesCount: true } : {}),
    ...(e.setup && e.setup.format !== 'swiss' ? { kind: e.setup.format } : {}),
    champion: e.champion,
    // teams in a team event (src/lib/teamRecord.ts), else decks
    entrants: entrantCount(e),
    games: count(e.rounds) + count(e.bracket),
    top8: e.standings.slice(0, e.seeds?.length ?? 8).map((s) => ({ deck: s.deck, mp: s.mp, record: `${s.mw}-${s.ml}`, omw: s.omw })),
    bracket: e.bracket.map((r) => ({ name: r.name, matches: r.matches.map((m) => ({ a: m.a, b: m.b, score: m.score, winner: m.winner })) })),
    standings: e.standings.map((s) => ({ deck: s.deck, mp: s.mp, record: `${s.mw}-${s.ml}`, games: `${s.gw}-${s.gl}`, omw: +s.omw.toFixed(3) })),
  };
}

export interface BuiltEvent {
  decks: (DeckList & { file?: string })[];
  /** decks the automatic field left out because their list was already in it (empty with allowSameLists) */
  sameList: SameList<LibraryDeck>[];
  /** undefined for a plain Swiss event (recorded exactly as events always were) */
  setup: EventSetup | undefined;
  rounds: number;
  top: number;
  bestOf: BestOf;
  /** a drawn field: the seats as drawn and the record the event keeps (absent on every other event) */
  drawn?: DrawnField<LibraryDeck>;
  fieldDraw?: FieldDrawRecord;
}

/** The --preset names: the published regionals, and our own scaled format for small fields. */
export const PRESET_KEYS = [...REGIONAL_PRESETS.map((p) => p.key), 'scaled'] as const;
/** The two-day numbers of a --preset for a field of `n` (the published ones do not depend on it). */
export const presetFormat = (key: string, n: number): TwoDayFormat => REGIONAL_PRESETS.find((p) => p.key === key) ?? scaledTwoDay(n);

const list = (s: string | undefined) => (s ?? '').split(',').map((x) => x.trim()).filter(Boolean);
const COPY = /^(.*\S) #(\d+)$/;

// ---------------------------------------------------------------- the automatic fields (--field)

/** The --field presets; anything else is a comma list of deck files or names. */
export const FIELD_KEYS = ['all', 'meta', 'ladder', 'original', 'guide', 'shared', 'showdown', 'eor-chicago', 'top16'] as const;

/** `added:YYYY-MM-DD`: the decks whose provenance header's Added line is that day or later. */
const ADDED = /^added:(\d{4}-\d{2}-\d{2})$/;
/** Whether a --field value (or one item of a comma list) is a preset. */
const isPreset = (x: string) => (FIELD_KEYS as readonly string[]).includes(x) || x.startsWith('added:');
/** The day a deck was added to the library (its Added line), or '' when it has none. */
export const addedDay = (d: LibraryDeck): string => /^\d{4}-\d{2}-\d{2}/.exec(d.prov.added ?? '')?.[0] ?? '';

/**
 * The decks the automatic fields are picked from, in library order: every library deck except tournament "-eor" builds
 * (they share their base deck's main list) and a second deck with a name already taken (an event names its decks).
 * Decks with the same list stay in; the field leaves them out (buildEvent), so it can say which and why.
 */
export function fieldPool(lib: readonly LibraryDeck[]): LibraryDeck[] {
  const names = new Set<string>();
  return lib.filter((d) => {
    if (/-eor\.txt$/.test(d.file) || names.has(d.deck.name)) return false;
    names.add(d.deck.name);
    return true;
  });
}

/**
 * The decks a --field value names, in order: a preset (`all`, a library kind, `top16` from the ratings table in rating
 * order; `showdown`: the Night City Showdown winning lists, isShowdownWinner; `eor-chicago`: the Chicago EOR's top 64,
 * isEorChicagoTop64) or a comma list resolved by `find`. Before the one-entry-per-list rule, which buildEvent applies: `top16` reads
 * down the ratings until it has 16 different lists (a deck with a list already taken is kept here, for buildEvent to
 * leave out and name), so the field still holds 16 decks; with allowSameLists it is the first 16 rated decks.
 */
export function pickField(field: string, pool: readonly LibraryDeck[], find: (ref: string) => LibraryDeck, rated: readonly { name: string }[], o: { allowSameLists?: boolean } = {}): LibraryDeck[] {
  if (field === 'all') return [...pool];
  if (['meta', 'ladder', 'original', 'guide', 'shared'].includes(field)) return pool.filter((d) => d.kind === field);
  if (field === 'showdown') return pool.filter((d) => isShowdownWinner(d.prov.origin));
  if (field === 'eor-chicago') return pool.filter((d) => isEorChicagoTop64(d.prov));
  if (field.startsWith('added:')) {
    const day = ADDED.exec(field)?.[1];
    if (!day || Number.isNaN(Date.parse(`${day}T00:00:00Z`))) throw new Error(`"${field}" must be added:YYYY-MM-DD (the decks added to the library on that day or later)`);
    return pool.filter((d) => addedDay(d) >= day);
  }
  if (field === 'top16') {
    const ranked = rated.map((r) => pool.find((d) => d.deck.name === r.name)).filter((d): d is LibraryDeck => !!d);
    if (o.allowSameLists) return ranked.slice(0, 16);
    const lists = new Set<string>();
    const out: LibraryDeck[] = [];
    for (const d of ranked) {
      const fp = listOf(d.deck);
      if (!lists.has(fp)) {
        if (lists.size === 16) break;
        lists.add(fp);
      }
      out.push(d);
    }
    return out;
  }
  const items = field.split(',').map((x) => x.trim());
  // a comma list naming a preset ("showdown,added:2026-12-03") is their union in order, each deck once
  if (items.length > 1 && items.some(isPreset)) {
    const out: LibraryDeck[] = [];
    for (const x of items) for (const d of isPreset(x) ? pickField(x, pool, find, rated, o) : [find(x)]) if (!out.some((y) => y.file === d.file)) out.push(d);
    return out;
  }
  return items.map((x) => find(x));
}

/**
 * Decks named by hand (--entrants, a match list, a bracket) must not be the same list under two names: that enters one
 * deck twice without saying so. Naming one deck twice is an explicit copy and stays allowed.
 */
function sameListProblem(decks: readonly (DeckList & { file?: string })[]): string | null {
  const first = new Map<string, DeckList & { file?: string }>();
  for (const d of decks) {
    const fp = listOf(d);
    const f = first.get(fp);
    if (!f) first.set(fp, d);
    else if (f.file !== d.file)
      return `"${f.name}" and "${d.name}" are the same list (the same Legends and main deck under two names), and a field holds each list once. To enter that list twice on purpose, name one of them twice (it plays as "${f.name} #2"), or pass --allow-same-lists.`;
  }
  return null;
}

/** Entrants from deck references in order: a reference repeated (or written "X #2") becomes an explicit copy. */
class Entrants {
  decks: (DeckList & { file?: string })[] = [];
  refs: EntrantRef[] = [];
  private byRef = new Map<string, string>();
  constructor(private resolve: (ref: string) => LibraryDeck) {}
  private lookup(ref: string): LibraryDeck {
    try {
      return this.resolve(ref);
    } catch (e) {
      throw new ArgError((e as Error).message);
    }
  }
  private add(d: LibraryDeck, name: string, copyOf?: string) {
    this.decks.push({ ...d.deck, name, file: d.file });
    this.refs.push({ name, file: d.file, ...(copyOf ? { copyOf } : {}) });
    return name;
  }
  /** Each call enters the deck again (for ordered lists: the second mention is "#2"). */
  enter(ref: string): string {
    const m = ref.match(COPY);
    const d = this.lookup(m ? (m[1] as string) : ref);
    const base = d.deck.name;
    const k = this.refs.filter((r) => r.name === base || r.copyOf === base).length;
    return k === 0 ? this.add(d, base) : this.add(d, copyName(base, k + 1), base);
  }
  /** The same reference always names the same entrant (match lists): "X #2" is a second entrant of X. */
  named(ref: string): string {
    const known = this.byRef.get(ref);
    if (known) return known;
    const m = ref.match(COPY);
    const d = this.lookup(m ? (m[1] as string) : ref);
    const base = d.deck.name;
    const name = m && m[2] !== '1' ? copyName(base, Number(m[2])) : base;
    const existing = this.refs.find((r) => r.name === name);
    if (!existing) this.add(d, name, name === base ? undefined : base);
    this.byRef.set(ref, name);
    return name;
  }
}

/** Parse "A vs B" (also "A v B", "A - B" is not accepted: deck names may contain dashes). */
export function parsePair(s: string): [string, string] {
  const parts = s.split(/\s+vs?\.?\s+/i);
  if (parts.length !== 2 || !parts[0]?.trim() || !parts[1]?.trim()) throw new ArgError(`--pair must look like "A vs B", got "${s}"`);
  return [parts[0].trim(), parts[1].trim()];
}

function bestOfList(s: string | undefined): BestOf[] | undefined {
  if (!s) return undefined;
  const out = list(s).map((x) => Number(x));
  for (const b of out) if (!BEST_OF.includes(b as BestOf)) throw new ArgError(`--bracket-bo must be a comma list of 1, 3 or 5, got "${s}"`);
  return out as BestOf[];
}

/**
 * The event's decks and setup from the flags. `field` is the --field selection (used when no ordered list, match list
 * or bracket names the entrants); `resolve` finds a deck by file or name.
 */
export function buildEvent(f: SetupFlags, field: () => LibraryDeck[], resolve: (ref: string) => LibraryDeck): BuiltEvent {
  const format: EventFormat = f.format ?? (f.matches !== undefined ? 'matches' : f.bracket !== undefined ? 'single-elim' : 'swiss');
  if (f.matches !== undefined && format !== 'matches') throw new ArgError('--matches needs --format matches');
  if (f.bracket !== undefined && format !== 'single-elim') throw new ArgError('--bracket needs --format single-elim');
  if (f.pair.length && format !== 'swiss') throw new ArgError('--pair sets Swiss round-1 pairings; use --matches for a match list');
  if (f.cutSeeds && format !== 'swiss') throw new ArgError('--cut-seeds is for the Swiss top cut');
  if ((f.day2Points !== undefined || f.day2Rounds !== undefined) && format !== 'swiss') throw new ArgError('--day2-points and --day2-rounds are for a Swiss event');
  if (f.preset && format !== 'swiss') throw new ArgError('--preset is for a Swiss event (the regional two-day format)');
  if (!f.preset && (f.day2Points === undefined) !== (f.day2Rounds === undefined)) throw new ArgError('--day2-points and --day2-rounds go together (or use --preset)');
  if (!f.preset && f.day2Points !== undefined && f.rounds === 'auto') throw new ArgError('a two-day event needs its number of day-1 rounds: --rounds N (or use --preset)');
  if (format === 'matches' && f.matches === undefined) throw new ArgError('--format matches needs --matches file.json');
  if ((f.times > 1 || f.mirror) && format !== 'round-robin') throw new ArgError('--times and --mirror are for --format round-robin (a match list sets them per match)');
  if ((f.groups > 1 || f.advance > 0) && format !== 'round-robin') throw new ArgError('--groups and --advance are for --format round-robin');

  const E = new Entrants(resolve);
  let bracket: (string | null)[] | undefined;
  let matches: MatchSpec[] | undefined;
  if (format === 'matches') {
    const raw = Array.isArray(f.matches) ? f.matches : (f.matches as { matches?: unknown })?.matches;
    if (!Array.isArray(raw) || !raw.length) throw new ArgError('--matches must be a JSON list of { "a", "b", "bestOf"?, "times"?, "mirror"?, "round"? } (or { "matches": [...] })');
    matches = raw.map((x, i) => {
      const m = x as Record<string, unknown>;
      if (!m || typeof m.a !== 'string' || typeof m.b !== 'string') throw new ArgError(`--matches: match ${i + 1} needs "a" and "b" deck names or files`);
      const spec: MatchSpec = { a: E.named(m.a), b: E.named(m.b) };
      if (m.bestOf !== undefined) spec.bestOf = m.bestOf as BestOf;
      if (m.times !== undefined) spec.times = m.times as number;
      if (m.mirror !== undefined) spec.mirror = !!m.mirror;
      if (m.round !== undefined) spec.round = m.round as number;
      return spec;
    });
  } else if (format === 'single-elim' && f.bracket !== undefined) {
    const raw = Array.isArray(f.bracket) ? f.bracket : (f.bracket as { slots?: unknown })?.slots;
    if (!Array.isArray(raw)) throw new ArgError('--bracket must be a JSON list of first-round slots (deck names or files, null for a bye), or { "slots": [...] }');
    bracket = raw.map((x, i) => {
      if (x === null) return null;
      if (typeof x !== 'string') throw new ArgError(`--bracket: slot ${i + 1} must be a deck name or file, or null`);
      return E.named(x);
    });
  } else if (f.entrants) {
    for (const ref of list(f.entrants)) E.enter(ref);
  }
  let sameList: SameList<LibraryDeck>[] = [];
  const auto = format !== 'matches' && !(format === 'single-elim' && f.bracket !== undefined) && !f.entrants;
  let drawn: DrawnField<LibraryDeck> | undefined;
  let fieldDraw: FieldDrawRecord | undefined;
  if (f.draw) {
    if (!auto) throw new ArgError('--field-size draws a field around the --field decks; it takes no --entrants, --matches or --bracket');
    if (format !== 'swiss') throw new ArgError('--field-size draws the field of a Swiss event');
    if (f.allowSameLists) throw new ArgError('--field-size enters each list once (a random seat that draws a list already in it is its second entry); it takes no --allow-same-lists');
    const r = distinctLists(field());
    sameList = r.left;
    const d = f.draw;
    try {
      drawn = drawField({ base: r.kept, pool: distinctLists(d.pool).kept, rated: d.rated, size: d.size, share: d.share, weights: d.weights, seed: d.seed });
    } catch (e) {
      if (e instanceof FieldDrawError) throw new ArgError(`--field-size ${d.size}: ${e.message}`);
      throw e;
    }
    for (const s of drawn.seats) {
      const name = E.enter(s.deck.file);
      if (name !== s.name) throw new Error(`the drawn seat "${s.name}" was entered as "${name}"`);
    }
    fieldDraw = fieldDrawRecord(drawn, { size: d.size, share: d.share, seed: d.seed, base: d.base, weightsFrom: d.weightsFrom, ratings: d.ratingsStamp });
  } else if (auto) {
    // an automatic field holds each list once unless asked otherwise; the run prints what was left out and why
    const r = f.allowSameLists ? { kept: field(), left: [] } : distinctLists(field());
    sameList = r.left;
    for (const d of r.kept) E.enter(d.file);
  } else if (!f.allowSameLists) {
    const p = sameListProblem(E.decks);
    if (p) throw new ArgError(p);
  }

  const n = E.refs.length;
  const names = E.refs.map((r) => r.name);
  const entrantFor = (ref: string, flag: string) => {
    const hit = names.find((x) => x === ref) ?? E.refs.find((r) => r.file === ref || r.file === `${ref}.txt`)?.name;
    if (hit) return hit;
    try {
      const d = resolve(ref);
      if (names.includes(d.deck.name)) return d.deck.name;
    } catch {
      /* reported below */
    }
    throw new ArgError(`${flag}: "${ref}" is not an entrant`);
  };
  const pairs: ForcedPair[] = f.pair.map((p) => {
    const [a, b] = parsePair(p);
    return { a: entrantFor(a, '--pair'), b: entrantFor(b, '--pair') };
  });
  const cutSeeds = f.cutSeeds ? list(f.cutSeeds).map((x) => entrantFor(x, '--cut-seeds')) : undefined;
  const preset = f.preset ? presetFormat(f.preset, n) : null;
  const rounds = f.rounds === 'auto' ? (preset?.rounds ?? autoRounds(n)) : Number(f.rounds);
  const top = preset ? (f.given?.top ?? preset.top) : f.top;
  const bestOf = preset ? (f.given?.bo ?? preset.bestOf) : f.bo;
  const minPoints = f.day2Points ?? preset?.day2.minPoints;
  const day2Rounds = f.day2Rounds ?? preset?.day2.rounds;
  const setup: EventSetup = {
    format,
    entrants: E.refs,
    bestOf,
    ...(f.game1 !== 'coin' ? { game1: f.game1 } : {}),
    ...(f.next !== 'loser' ? { next: f.next } : {}),
    ...(format === 'swiss' ? { rounds, top } : {}),
    ...(minPoints !== undefined && day2Rounds !== undefined ? { day2: { minPoints, rounds: day2Rounds } } : {}),
    ...(pairs.length ? { pairings: { 1: pairs } } : {}),
    ...(cutSeeds ? { cutSeeds } : {}),
    ...(bestOfList(f.bracketBo) ? { bracketBestOf: bestOfList(f.bracketBo) } : {}),
    ...(bracket ? { bracket } : {}),
    ...(format === 'round-robin' ? { times: f.times, ...(f.mirror ? { mirror: true } : {}), ...(f.groups > 1 ? { groups: f.groups, advance: f.advance } : {}) } : {}),
    ...(matches ? { matches } : {}),
  };
  const problems = setupProblems(setup);
  if (problems.length) throw new ArgError(problems.join('; '));
  return { decks: E.decks, sameList, setup: isPlainSetup(setup) ? undefined : setup, rounds, top, bestOf, ...(drawn ? { drawn, fieldDraw } : {}) };
}
