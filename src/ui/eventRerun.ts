// "Run this event again" on the Tournaments page: what a re-run of a recorded event in the runner (#/run) would be.
// The runner reproduces an event from its setup link (same code + same seed + same setup = same event), so this says
// whether the event can be opened as a setup link at all, the link's query, and whether a run from it plays the same
// games as the record, with the reasons when it does not. Pure: the page passes the library and the current version.
import type { LibraryDeck } from '../lib/library';
import { runnerPool } from '../lib/eventDraft';
import { isConstructedEvent } from '../lib/playFormat';
import { dayTwoOf, type DayTwo } from '../lib/twoDay';
import { playerName, readSealed, sealedFormatOf, SEALED_TOPS, sealedProblems, type SealedSetup } from '../lib/sealedRecord';
import { playersOf, readTeams, teamDraft, teamFormatOf, teamName, TEAM_TOPS, teamProblems, type TeamSetup } from '../lib/teamRecord';
import { runParamsQuery, sealedLinkQuery, teamLinkQuery } from './runParams';

/** The parts of a recorded event file (public/tournaments/event-N.json) a re-run reads. */
export interface RecordedEvent {
  config?: { rounds: number; top: number; bestOf: number; bot: string; seed: number };
  simVersion?: number;
  decks: Record<string, { file?: string; legends: string[]; main: string[] }>;
  manifest?: { decks?: { file?: string; name: string }[] };
  /** set for an event in another format or arranged by hand */
  setup?: unknown;
  /** another format than constructed (src/lib/playFormat.ts) */
  playFormat?: unknown;
  /** a sealed event's record (src/lib/sealedRecord.ts) */
  sealed?: unknown;
  /** a team event's record (src/lib/teamRecord.ts) */
  teams?: unknown;
}

/** Why an event cannot be opened as a setup link. */
export type RerunClosed =
  | 'no-config' // recorded before events kept their settings
  | 'format' // team play, a format not known, or a sealed event without a readable record
  | 'arranged' // another format, pairings or seeds set by hand, or series rules: the link carries none of them
  | 'missing-deck' // a recorded deck is no longer in the runner's library under its file
  | 'bot' // a bot the runner does not offer
  | 'settings'; // rounds, top cut, best-of, seed or a deck entered twice: something the link cannot carry

export type Rerun =
  | { open: false; why: RerunClosed }
  | {
      open: true;
      /** the setup link's query (after `#/run?`) */
      query: string;
      /** a run plays the same games as the record */
      same: boolean;
      /** the event was recorded on another version of the bots (its version, or null when it has none) */
      otherVersion: number | null | false;
      /** decks whose list or name in the library differs from the record */
      changed: number;
      /** a sealed event: what its packs and decks come from now and did not then (empty when both are the same) */
      sealed?: ('contents' | 'builder')[];
      /** a team event: the captains' estimates here are not the stored ones */
      estimates?: 'same' | 'changed';
    };

/**
 * What a setup link carries of a recorded setup: a two-day Swiss event with nothing else arranged (its rounds, points
 * line, cut and entrants in order); null for anything more (hand-set pairings, copies, series rules, people).
 */
function linkedTwoDay(setup: unknown): { rounds: number; top: number; day2: DayTwo; entrants: { name: string; file?: string }[] } | null {
  const d = dayTwoOf(setup);
  if (!d) return null;
  const s = setup as Record<string, unknown>;
  const carried = ['format', 'entrants', 'bestOf', 'rounds', 'top', 'day2'];
  if (Object.keys(s).some((k) => !carried.includes(k)) || !Array.isArray(s.entrants)) return null;
  const entrants = s.entrants as { name?: unknown; file?: unknown; copyOf?: unknown }[];
  if (entrants.some((e) => !e || typeof e.name !== 'string' || e.copyOf !== undefined)) return null;
  return {
    rounds: d.day1,
    top: typeof s.top === 'number' ? s.top : 0,
    day2: { minPoints: d.minPoints, rounds: d.rounds },
    entrants: entrants.map((e) => ({ name: e.name as string, ...(typeof e.file === 'string' ? { file: e.file } : {}) })),
  };
}

const SEED_MAX = 2 ** 31 - 1;
const sameList = (a: readonly string[], b: readonly string[]) => a.length === b.length && a.every((x, i) => x === b[i]);

/**
 * A sealed event in the runner: the same options and seed. `now`: the versions of the pack contents and of the deck builder
 * here (src/lib/sealedEvent.ts; they come with the sealed code, so only SealedRerun knows them).
 */
export function sealedRerun(ev: RecordedEvent, o: { bots: readonly string[]; simVersion: number; now: { contents: number; builder: string } }): Rerun {
  const cfg = ev.config;
  if (!cfg) return { open: false, why: 'no-config' };
  const format = sealedFormatOf(ev);
  const block = readSealed(ev);
  if (!format || !block) return { open: false, why: 'format' };
  if (ev.setup) return { open: false, why: 'arranged' };
  if (!o.bots.includes(cfg.bot)) return { open: false, why: 'bot' };
  const names = Object.keys(ev.decks);
  const s: SealedSetup = { format, players: names.length, rounds: cfg.rounds, top: cfg.top, bestOf: cfg.bestOf as SealedSetup['bestOf'] };
  if (sealedProblems(s).length || !SEALED_TOPS.includes(s.top) || names.some((n, i) => n !== playerName(i)) || !Number.isInteger(cfg.seed) || cfg.seed < 1 || cfg.seed > SEED_MAX) return { open: false, why: 'settings' };
  const sealed: ('contents' | 'builder')[] = [...(block.contents === o.now.contents ? [] : ['contents' as const]), ...(block.builder === o.now.builder ? [] : ['builder' as const])];
  const otherVersion = ev.simVersion === o.simVersion ? false : (ev.simVersion ?? null);
  return { open: true, query: sealedLinkQuery(s, cfg.bot, cfg.seed).toString(), same: otherVersion === false && !sealed.length, otherVersion, changed: 0, sealed };
}

/** What a team event would be played with here: the pair estimates now (constructed), or the sealed code's versions. */
export type TeamNow = { pairs: number[] } | { contents: number; builder: string; main: number };

/** A Chooms event in the runner: the same options and seed, and for constructed the same seats (deck files in team order). */
export function teamRerun(ev: RecordedEvent, lib: readonly LibraryDeck[], o: { bots: readonly string[]; simVersion: number; now: TeamNow }): Rerun {
  const cfg = ev.config;
  if (!cfg) return { open: false, why: 'no-config' };
  const format = teamFormatOf(ev);
  const b = readTeams(ev);
  if (!format || !b) return { open: false, why: 'format' };
  if (!o.bots.includes(cfg.bot)) return { open: false, why: 'bot' };
  const teams = Object.keys(b.teams);
  const s: TeamSetup = { format, teams: teams.length, rounds: cfg.rounds, top: cfg.top };
  if (teamProblems(s).length || !TEAM_TOPS.includes(s.top) || teams.some((t, i) => t !== teamName(i)) || !Number.isInteger(cfg.seed) || cfg.seed < 1 || cfg.seed > SEED_MAX) return { open: false, why: 'settings' };
  const otherVersion = ev.simVersion === o.simVersion ? (false as const) : (ev.simVersion ?? null);
  const base = { open: true as const, otherVersion, changed: 0 };
  if (format === 'chooms-sealed') {
    const now = o.now;
    if (!b.sealed || !('main' in now) || !('main' in b.estimates)) return { open: false, why: 'format' };
    const sealed: ('contents' | 'builder')[] = [...(b.sealed.contents === now.contents ? [] : ['contents' as const]), ...(b.sealed.builder === now.builder ? [] : ['builder' as const])];
    const estimates = b.estimates.main === now.main ? 'same' : 'changed';
    return { ...base, query: teamLinkQuery({ ...teamDraft(format), ...s }, cfg.bot, cfg.seed).toString(), same: otherVersion === false && !sealed.length && estimates === 'same', sealed, estimates };
  }
  const pool = new Map(runnerPool(lib).map((d) => [d.file, d]));
  const seats: string[] = [];
  let changed = 0;
  for (const name of playersOf(b)) {
    const rec = ev.decks[name]!;
    const d = rec.file ? pool.get(rec.file) : undefined;
    if (!rec.file || !d) return { open: false, why: 'missing-deck' };
    if (rec.file.includes(',')) return { open: false, why: 'settings' };
    seats.push(rec.file);
    if (d.deck.name !== name || !sameList(d.deck.legends, rec.legends) || !sameList(d.deck.main, rec.main)) changed++;
  }
  const estimates = 'pairs' in o.now && 'pairs' in b.estimates && o.now.pairs.join() === b.estimates.pairs.join() ? 'same' : 'changed';
  return { ...base, changed, query: teamLinkQuery({ ...teamDraft(format), ...s, seats }, cfg.bot, cfg.seed).toString(), same: otherVersion === false && changed === 0 && estimates === 'same', estimates };
}

/**
 * What a re-run of a recorded event would be. `lib` is the whole library (the runner's own pool rule is applied here),
 * `bots` the bot keys the runner offers, `simVersion` the current simulator version.
 */
export function eventRerun(ev: RecordedEvent, lib: readonly LibraryDeck[], o: { bots: readonly string[]; simVersion: number }): Rerun {
  const cfg = ev.config;
  if (!cfg) return { open: false, why: 'no-config' };
  if (!isConstructedEvent(ev)) return { open: false, why: 'format' };
  // a two-day event is the one arranged event the link carries whole
  const two = ev.setup ? linkedTwoDay(ev.setup) : null;
  if (ev.setup && !two) return { open: false, why: 'arranged' };
  // entrants in their recorded order: the setup's or the manifest's, else the order the decks were written in
  const order = two ? two.entrants.map((e) => ({ name: e.name, file: e.file ?? ev.decks[e.name]?.file })) : ev.manifest?.decks?.length ? ev.manifest.decks.map((d) => ({ name: d.name, file: d.file ?? ev.decks[d.name]?.file })) : Object.keys(ev.decks).map((name) => ({ name, file: ev.decks[name]?.file }));
  const pool = new Map(runnerPool(lib).map((d) => [d.file, d]));
  const files: string[] = [];
  let changed = 0;
  for (const { name, file } of order) {
    const rec = ev.decks[name];
    const d = file ? pool.get(file) : undefined;
    if (!rec || !file || !d) return { open: false, why: 'missing-deck' };
    // a second copy would be a different event (keyed seeds), and a file the link would misread cannot be carried
    if (files.includes(file) || file.includes(',') || /\*\d+$/.test(file)) return { open: false, why: 'settings' };
    files.push(file);
    // names matter too: the standings break their last tie by name
    if (d.deck.name !== name || !sameList(d.deck.legends, rec.legends) || !sameList(d.deck.main, rec.main)) changed++;
  }
  if (!o.bots.includes(cfg.bot)) return { open: false, why: 'bot' };
  const int = (x: number, min: number, max: number) => Number.isInteger(x) && x >= min && x <= max;
  const rounds = two?.rounds ?? cfg.rounds;
  const top = two?.top ?? cfg.top;
  if (!int(rounds, 1, 12) || ![0, 4, 8, 16].includes(top) || (two && (!int(two.day2.rounds, 1, 12) || !int(two.day2.minPoints, 1, 99))) || !(cfg.bestOf === 1 || cfg.bestOf === 3 || cfg.bestOf === 5) || !int(cfg.seed, 1, SEED_MAX) || files.length < 2)
    return { open: false, why: 'settings' };
  const query = runParamsQuery({ field: 'custom', decks: files, format: 'swiss', ...(two ? { day2: two.day2 } : {}), rounds, top, bestOf: cfg.bestOf, bot: cfg.bot, seed: cfg.seed }).toString();
  const otherVersion = ev.simVersion === o.simVersion ? false : (ev.simVersion ?? null);
  return { open: true, query, same: otherVersion === false && changed === 0, otherVersion, changed };
}

/** The muted line beside the button; `simVersion` is the current simulator version. */
export function rerunNote(r: Extract<Rerun, { open: true }>, simVersion: number): string {
  const opens = r.sealed ? 'Opens the tournament runner with this event’s format, settings and seed, which give its packs' : 'Opens the tournament runner with this event’s decks, settings and seed';
  if (r.same) return `${opens}: the run plays the same games as recorded here, stays in this browser and changes nothing recorded.`;
  const why: string[] = [];
  if (r.otherVersion !== false)
    why.push(r.otherVersion === null ? 'the event was recorded before events noted their simulator version' : `the event was recorded on simulator v${r.otherVersion}, and this site runs v${simVersion}`);
  if (r.sealed?.includes('contents')) why.push('the site’s list of what packs hold has changed since, so other cards are opened');
  if (r.sealed?.includes('builder')) why.push('the deck builder has changed since');
  if (r.estimates === 'changed') why.push('the estimates its captains pick by have changed since');
  if (r.changed > 0) why.push(`${r.changed} of its ${r.changed === 1 ? 'decks has' : 'decks have'} changed since`);
  return `${opens}. The run stays in this browser and changes nothing recorded, but its games will differ from these: ${why.join('; ')}.`;
}
