// What the builder is handed and what it returns.
// Part of the findings builder (scripts/evidence-build.ts, docs/EVIDENCE.md), split from that one file by kind of
// finding on 2026-12-07; the code is as it was there.
import type { DeckList } from '../../src/engine/types';
import type { RatingsInput, H2HInput } from '../../src/lib/eventFacts';
import type { AnalysisInput } from '../../src/lib/cardFacts';
import type { SynergyReport } from '../../src/analysis/synergies';
import type { DecisionReport } from '../../src/analysis/decisions';
import type { AdjustedDeck } from '../../src/analysis/impactAdjusted';
import type { LedgerBatch } from '../../src/lib/changeLedger';
import type { AdoptionProvenance } from '../../src/lib/evidence';
import type { SplitNomineeRecord } from '../../src/lib/pairedSplit';
import type { RunManifest } from '../../src/lib/runManifest';
import type { DeckEvidence, DeckRuns, EvidenceIds, EvidenceIndex } from '../../src/lib/findings';
import type { RemeasureFile } from '../../src/lib/remeasure';
import type { RecordedEvent } from '../lib-node';

// ---------------------------------------------------------------- inputs

/** A library deck as the builder needs it. */
export interface EvidenceDeck {
  file: string;
  deck: Pick<DeckList, 'name' | 'legends' | 'main'>;
}

/** A recorded forge report (reports/forge/<deck>.json): the parts read here. */
export interface ForgeReport {
  deck: string;
  file: string;
  date: string;
  field: string;
  adoption?: AdoptionProvenance & { text?: string };
  gens: {
    gen: number;
    baseline?: number;
    swaps: { swap: string; wr: number; delta: number; package?: string }[];
    verdict: string;
    /** reports from 2026-11-15 on: each with its held-out games by opponent (list fingerprint) and seat */
    nominees?: SplitNomineeRecord[];
    confirm?: string;
  }[];
  summary?: { gen: number; wr: number; change: string }[];
  /**
   * forge --ledger only: where its games were kept, the bots and field, and (reports from 2026-11-16 on) the run label its
   * batches carry there (`run`), by which the report is joined to them (joinReports)
   */
  ledger?: { dir: string; bot: string; heldoutBot?: string; field: string; run?: string };
  manifest: RunManifest;
}

export interface AdjustedFile {
  kind: 'impact-adjusted';
  manifest?: RunManifest;
  decks: AdjustedDeck[];
}

export interface EvidenceInputs {
  library: EvidenceDeck[];
  /** older lists of library decks (data/decks/custom/history), to tell how a change relates to the current list */
  history: Pick<DeckList, 'legends' | 'main'>[];
  /** every recorded event, in id order (the pool is chosen here, as the ratings choose it) */
  events: RecordedEvent[];
  /** every rating run (data/series, docs/SERIES.md), pooled beside the events; absent or empty when there are none */
  runs?: RecordedEvent[];
  ratings: (RatingsInput & { firstPlayerEdge?: number }) | null;
  h2h: H2HInput | null;
  analysis: AnalysisInput | null;
  synergies: SynergyReport | null;
  /** the decision telemetry report (put together from public/data/decisions.json and its parts, scripts/decision-report.ts): each card's sells out of its uses from hand (src/lib/sellShare.ts); absent or null, card rows carry none */
  decisions?: DecisionReport | null;
  /** the current synergy catalogue version (CATALOGUE_VERSION) */
  catalogueVersion: string;
  /** the change ledger, file by file (readLedgerDir) */
  ledger: { file: string; batches: LedgerBatch[] }[];
  forge: { file: string; report: ForgeReport }[];
  remeasure: { file: string; data: RemeasureFile }[];
  adjusted: { file: string; data: AdjustedFile } | null;
  /** where each input lives, for the findings' sources */
  paths: { ratings: string; h2h: string; analysis: string; synergies: string; events: string; ledgerDir: string; series?: string; decisions?: string };
  simVersion: number;
}

export interface BuiltEvidence {
  decks: DeckEvidence[];
  /** each deck's runs, for the decks that have any (public/data/evidence/<listId>.runs.json) */
  runs: DeckRuns[];
  /** the short-id lookup (public/data/evidence/ids.json) */
  ids: EvidenceIds;
  index: EvidenceIndex;
  /** problems that stop a build (a short-id collision) */
  problems: string[];
}
