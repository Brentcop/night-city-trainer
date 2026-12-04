// Typed view of deckReports.json (scripts/bundle-reports.ts): large-sample finals, dedicated head-to-heads and forge
// and optimizer history per deck file. About 110 KB, so it has its own module (see src/data/index.ts): the deck
// profile imports it, and the Home page loads it at runtime (loadDeckReports) to keep it out of the entry chunk.
import deckReportsJson from './deckReports.json';

/** One matchup record from the deck's point of view. */
export interface MatchRec {
  opp: string;
  oppFile?: string;
  g: number;
  w: number; // win rate, ties count half
  ties: number;
  fw: number; // wins / games on the play
  fg: number;
  sw: number; // wins / games on the draw
  sg: number;
  turns?: number;
  ot?: number;
  /** SIM_VERSION of the run that measured it (its report's manifest); absent = recorded before manifests */
  simVersion?: number;
  /** a head-to-head's day and bot, from its run's manifest (bundled since 2026-12-04; finals keep theirs on `finals`) */
  date?: string;
  bot?: string;
}
/** One held-out test of a forge run: the change, the two lists on the same fresh games, and what the run decided. */
export interface ForgeTest {
  label: string;
  outcome: 'adopt' | 'reject' | 'inconclusive';
  games: number;
  /** the paired gain in points with its range (runs before 2026-11-12 recorded only the two win rates, below) */
  gain?: { mean: number; lower: number; upper: number };
  /** win rates on the held-out games, percent: the list as it was, and with the change */
  base: number | null;
  cand: number | null;
}
/** A forge run as the deck page shows it: the held-out tests only, never the screening deltas (they read high: STAT-4). */
export interface ForgeReport {
  field?: string;
  date?: string;
  simVersion?: number;
  /** the bot that screened, and the one that played the held-out games when it was another */
  bot?: string;
  confirmBot?: string;
  gens: { gen: number; verdict: 'adopted' | 'rejected' | 'inconclusive' | 'kept'; tests: ForgeTest[] }[];
}
export interface DeckReports {
  /** `bot`: the bot that played the finals, as the report names it (absent in files bundled before 2026-11-16) */
  finals?: { overall: number; games: number; date?: string; simVersion?: number; bot?: string; rows: MatchRec[] };
  h2h?: MatchRec[];
  forge?: ForgeReport;
  optimize?: { vs: string; date?: string; simVersion?: number; bot?: string; baseline: number | null; rows: { change: string; s1: number | null; s2: number | null; delta: number }[] }[];
}
export type DeckReportsData = Record<string, DeckReports>;

export const DECK_REPORTS = deckReportsJson as unknown as DeckReportsData;

/** The reports for a deck file ({} when there are none). */
export function deckReports(file: string | undefined): DeckReports {
  return (file && DECK_REPORTS[file]) || {};
}

/**
 * The sim version of a deck's finals and head-to-head reports: the lowest one, or undefined when any of them has none
 * (reports written before manifests, shown as historical) or there are none.
 */
export function reportsSimVersion(r: DeckReports): number | undefined {
  const vs = [...(r.finals ? [r.finals.simVersion] : []), ...(r.h2h ?? []).map((x) => x.simVersion)];
  if (!vs.length || vs.some((v) => typeof v !== 'number')) return undefined;
  return Math.min(...(vs as number[]));
}
