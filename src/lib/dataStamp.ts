// Where a figure comes from, in one short line: "Hard bot · simulator v13 · 2026-11-26" (ROADMAP3 STAT-4). Every section of
// the deck page names its data this way, read from the data's own manifest and never written by hand, and whatever is
// not from the current simulator goes under the page's History block. What the data does not say is said as such. Pure.
import { botWord, CURRENT_SIM_VERSION, isHistorical } from './playedRecord';

/** The bots, simulator versions and days (YYYY-MM-DD) behind a figure; null = the data does not say ('': no day is named). */
export interface DataStamp {
  bots: (string | null)[];
  versions: (number | null)[];
  from: string | null;
  to: string | null;
}

const uniq = <T,>(xs: readonly T[]) => [...new Set(xs)];

export function stamp(bot: string | null | undefined, version: number | null | undefined, date?: string | null): DataStamp {
  const day = date ? date.slice(0, 10) : null;
  return { bots: [bot ?? null], versions: [typeof version === 'number' && Number.isFinite(version) ? version : null], from: day, to: day };
}

/** The parts of a run manifest a stamp reads (RunManifest in src/lib/runManifest.ts). */
export interface StampManifest {
  simVersion?: number | null;
  bot?: { level?: string } | null;
  createdAt?: string;
}
/** The stamp of a run manifest (`date`: the data's own, when it has one). */
export const stampOf = (m: StampManifest | null | undefined, date?: string | null): DataStamp => stamp(m?.bot?.level, m?.simVersion, date ?? m?.createdAt);

/** Several stamps as one (null with none): every bot and version, the first and last day. */
export function mergeStamps(list: readonly DataStamp[]): DataStamp | null {
  if (!list.length) return null;
  const days = list.flatMap((s) => [s.from, s.to]).filter((d): d is string => d !== null).sort();
  return {
    bots: uniq(list.flatMap((s) => s.bots)),
    versions: uniq(list.flatMap((s) => s.versions)).sort((a, b) => (a ?? -1) - (b ?? -1)),
    from: days[0] ?? null,
    to: days[days.length - 1] ?? null,
  };
}

/** True when some of the data is from another simulator version, or from none it names. */
export const stampOld = (s: DataStamp, current: number = CURRENT_SIM_VERSION): boolean => !s.versions.length || s.versions.some((v) => isHistorical(v, current));

const and = (xs: readonly string[]) => (xs.length < 2 ? (xs[0] ?? '') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`);

/** "Hard bot · simulator v13 · 2026-11-26" */
export function stampWords(s: DataStamp): string {
  const bots = s.bots.filter((b): b is string => b !== null).map((b) => botWord(b) ?? b);
  const vs = s.versions.filter((v): v is number => v !== null);
  return [
    bots.length ? `${and(uniq(bots))} bot${bots.length > 1 ? 's' : ''}` : 'bot not recorded',
    !vs.length ? 'simulator version not recorded' : `simulator ${and(vs.map((v) => `v${v}`))}${s.versions.includes(null) ? ' and a version not recorded' : ''}`,
    s.from === null ? 'date not recorded' : s.from === s.to ? s.from : `${s.from} to ${s.to}`,
  ]
    .filter(Boolean)
    .join(' · ');
}

/** The versions for the line's data attribute ("13", "5 9", "none"): what tests/deck-old-data.test.tsx walks. */
export const stampAttr = (s: DataStamp): string => (s.versions.length ? s.versions.map((v) => v ?? 'none').join(' ') : 'none');
