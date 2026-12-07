// Small helpers, the field labels, and drafts: a finding before its family is tested, and how it is finished.
// Part of the findings builder (scripts/evidence-build.ts, docs/EVIDENCE.md), split from that one file by kind of
// finding on 2026-12-07; the code is as it was there.
import { ledgerBot } from '../../src/lib/changeLedger';
import { heterogeneity } from '../../src/lib/pairedSplit';
import { bhPass, findingIds, FLAG_CODES, NATURE_OF, pValueOf, isOtherBot, isStale, strengthOf, type Finding, type FlagCode } from '../../src/lib/findings';
import { claimOf } from '../../src/lib/findingWords';

// ---------------------------------------------------------------- small helpers

const DECIMALS = 6;
const round = (x: number) => (Number.isFinite(x) ? Math.round(x * 10 ** DECIMALS) / 10 ** DECIMALS : x);
/** Every non-integer number in a plain value rounded to DECIMALS places (the files' fixed precision). */
export function roundDeep<T>(x: T): T {
  if (typeof x === 'number') return (Number.isInteger(x) ? x : round(x)) as T;
  if (Array.isArray(x)) return x.map(roundDeep) as T;
  if (x && typeof x === 'object') return Object.fromEntries(Object.entries(x).map(([k, v]) => [k, roundDeep(v)])) as T;
  return x;
}
export const logit = (p: number) => Math.log(p / (1 - p));
export const clamp01 = (p: number) => Math.min(1 - 1e-4, Math.max(1e-4, p));
export const byStr = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);
export const finite = (x: number | null | undefined): x is number => typeof x === 'number' && Number.isFinite(x);

/** Canonical bot name (ledgerBot) where the ledger knows it, else as recorded. */
export const canonicalBot = (b: string) => ledgerBot(b).bot ?? b;

/** The field label of everything read from the recorded events (ratings, head-to-heads, results). */
export const EVENTS_FIELD = 'recorded-events';
/** The field label of a matchup: the opponent is the subject, so a matchup has no other field (both kinds share a question). */
export const PAIRING_FIELD = 'pairing';

/** χ² heterogeneity of group means (src/lib/pairedSplit.ts, where the builders' nominees take it from too). */
export { heterogeneity };

// ---------------------------------------------------------------- drafts

/** A finding before its family is tested: everything but the ids, claim, nature, corrected and strength. */
export interface Draft extends Omit<Finding, 'id' | 'short' | 'question' | 'nature' | 'claim' | 'corrected' | 'strength'> {
  /** how `corrected` is decided: Benjamini–Hochberg over the family, or given by the tool's own test */
  test: 'bh' | { corrected: boolean };
  /** a re-measurement's row id: its id is salted with it only when an earlier finding already has the plain id */
  rowId?: string;
}

export function finalize(drafts: Draft[], current: number): Finding[] {
  const rounded = drafts.map((d) => roundDeep(d));
  const families = new Map<string, Draft[]>();
  for (const d of rounded) {
    const k = d.family.key;
    const f = families.get(k) ?? [];
    f.push(d);
    families.set(k, f);
  }
  const corrected = new Map<Draft, boolean>();
  for (const fam of families.values()) {
    const bh = fam.filter((d) => d.test === 'bh');
    const pass = bhPass(bh.map((d) => pValueOf(d)));
    bh.forEach((d, i) => corrected.set(d, pass[i]!));
    for (const d of fam) if (d.test !== 'bh') corrected.set(d, d.test.corrected);
    for (const d of fam) d.family = { ...d.family, size: fam.length };
  }
  // a re-measurement that repeats an earlier measurement of the same thing (same subject, method, bot, version and field,
  // other games; the files are read in name order, so the older row keeps the plain id) gets an id of its own
  const used = new Set<string>();
  return rounded.map((d) => {
    const { test: _test, rowId, ...rest } = d;
    const key = { kind: d.kind, subject: d.subject, method: d.method, bot: d.bot, simVersion: d.simVersion, field: d.field };
    const plain = findingIds(key);
    const ids = used.has(plain.id) && rowId !== undefined ? findingIds({ ...key, repeat: rowId }) : plain;
    used.add(ids.id);
    const flags = [...new Set<FlagCode>([...(isStale(d.simVersion, current) ? (['stale'] as const) : []), ...(isOtherBot(d.bot, NATURE_OF[d.kind]) ? (['other-bot'] as const) : []), ...d.flags])].sort((a, b) => FLAG_CODES.indexOf(a) - FLAG_CODES.indexOf(b));
    const f: Finding = {
      ...ids,
      nature: NATURE_OF[d.kind],
      claim: '',
      ...rest,
      flags,
      corrected: corrected.get(d) ?? false,
      strength: 'not-enough',
    };
    f.claim = claimOf(f);
    f.strength = strengthOf(f, current);
    return orderKeys(f);
  });
}

/** A finding's keys in one fixed order (the files are compared byte for byte). */
function orderKeys(f: Finding): Finding {
  const { id, short, question, kind, nature, claim, subject, estimate, lower, upper, level, sequential, p95, baseline, games, n, method, simVersion, bot, field, sources, family, corrected, strength, flags, adjusted, detail } = f;
  return {
    id,
    short,
    question,
    kind,
    nature,
    claim,
    subject,
    estimate,
    lower,
    upper,
    level,
    ...(sequential ? { sequential } : {}),
    ...(p95 ? { p95 } : {}),
    baseline,
    games,
    n,
    method,
    simVersion,
    bot,
    field,
    sources,
    family,
    corrected,
    strength,
    flags,
    ...(adjusted ? { adjusted } : {}),
    ...(detail ? { detail } : {}),
  };
}
