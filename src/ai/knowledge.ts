// Card knowledge the bots use: roles, ratings, gig plans.
// Ratings marked "choom" come from choom.gg's hand-rated card power rankings (Nov 2026).
import { CARD_BY_ID, CARDS } from '../engine/cards';
import type { CardDef } from '../engine/types';

export type Role =
  | 'removal'
  | 'sweeper'
  | 'draw'
  | 'tutor'
  | 'blocker'
  | 'finisher'
  | 'ramp'
  | 'gigFix'
  | 'stun'
  | 'protection'
  | 'recursion'
  | 'pump'
  | 'disruption'
  | 'combatTrick';

/** choom.gg card power rankings (0-100). */
export const CHOOM_RATINGS: Record<string, number> = {
  three_mouths_one_desire: 96,
  towerfall: 90,
  adam_smasher_ender_of_legends: 88,
  carnage_at_the_colosseum: 84,
  gunpoint_diplomacy: 78,
  valentino_street_racer: 74,
  jacked_in_voodoo_boy: 72,
  meredith_stout_stone_cold_corpo: 70,
  placide_voodoo_sentinel: 60,
};

const ROLE_PATTERNS: [Role, RegExp][] = [
  ['sweeper', /all rival Units|Defeat all other Units|Each player defeats/i],
  ['removal', /Defeat (a|2) (rival|spent)? ?Unit|Bottom-deck (a|all) rival|bottom-deck a spent rival|Defeat a Unit with|Defeat a spent|Bottom-deck a Rival's/i],
  ['stun', /can't attack until|Spend a rival Unit|Spend all rival Units|can't ready/i],
  ['draw', /Draw \d|draw \d/],
  ['tutor', /Search the top|Add .* to your hand|add it to your hand/i],
  ['gigFix', /(Increase|Decrease|Adjust|Set|Swap) a .*Gig|set a Gig's value/i],
  ['ramp', /ready \d Edd|Eddies|for -\d €\$/i],
  ['protection', /can't be defeated|doesn't defeat|defeat .* instead|isn't stolen|steals 1 fewer/i],
  ['recursion', /from your trash/i],
  ['pump', /\+\d power/i],
  ['disruption', /Rival discards|must attack/i],
  ['combatTrick', /\{Quick\}/],
];

function rolesOf(c: CardDef): Role[] {
  const roles = new Set<Role>();
  for (const [r, re] of ROLE_PATTERNS) if (re.test(c.text)) roles.add(r);
  if (c.keywords.includes('blocker') || /\{Blocker\}/.test(c.text)) roles.add('blocker');
  if ((c.power ?? 0) >= 10 || c.id === 'adam_smasher_ender_of_legends') roles.add('finisher');
  return [...roles];
}

export const ROLES: Record<string, Role[]> = Object.fromEntries(CARDS.map((c) => [c.id, rolesOf(c)]));

const VALUE_CACHE = new Map<string, number>();
/** Static card value used for sell/discard/search ordering (memoized: it depends on the card only). */
export function cardValue(id: string): number {
  let v = VALUE_CACHE.get(id);
  if (v === undefined) VALUE_CACHE.set(id, (v = computeCardValue(id)));
  return v;
}

function computeCardValue(id: string): number {
  const c = CARD_BY_ID[id];
  if (!c) return 0;
  let v = 0;
  const cost = c.cost ?? 0;
  if (c.type === 'Unit') v = (c.power ?? 0) * 1.3 + cost * 0.6 + 2;
  else if (c.type === 'Program') v = cost * 1.1 + 3;
  else if (c.type === 'Gear') v = (c.power ?? 0) * 1.2 + cost * 0.5 + 2;
  else v = 6;
  const roles = ROLES[id] ?? [];
  if (roles.includes('removal')) v += 4;
  if (roles.includes('sweeper')) v += 5;
  if (roles.includes('draw')) v += 2;
  if (roles.includes('finisher')) v += 3;
  if (roles.includes('blocker')) v += 1;
  if (CHOOM_RATINGS[id]) v += (CHOOM_RATINGS[id] - 50) / 6;
  if (!c.sellable && c.type === 'Unit') v += 0.5;
  return v;
}

/**
 * How much a list cares about each Gig pattern (gigPlanOf). `parity`: one even and one odd friendly Gig. `credEven` /
 * `credOdd`: an even / odd Street Cred (the sum of the Gig values, CR 11.2).
 */
export type GigPlan = { high: number; low: number; pairs: number; diverse: number; parity: number; credEven: number; credOdd: number; d20: number };
/** A Gig plan with planFix's extra pattern (gigPlanOfFixed). */
export type FixedGigPlan = GigPlan & { credLow: number };

/**
 * Gig and Street Cred parity are read apart since SIM_VERSION 10 (C.1, REVIEW_2026-11-24 B4). Until then one pattern,
 * /even value|odd value|even number|is an even/, put the cards that want an even Street Cred (Field Operator, Memory
 * Relapse, Pacifica Netrunner: "if your ☆ (Street Cred) is an even number") under `parity` with the ones that want an
 * even and an odd Gig (Bootleg Black Sapphire Show, Jackie Welles), and planScore rewarded one even and one odd Gig for
 * them, which with two Gigs is an odd Street Cred. tests/gig-plan-parity.test.ts holds each card's reading.
 */
export const GIG_PARITY_PATTERN = /\bGigs? with an? (?:even|odd) value/i;
export const CRED_EVEN_PATTERN = /(?:☆|Street Cred)\)? is an even number/i;
export const CRED_ODD_PATTERN = /(?:☆|Street Cred)\)? is an odd number/i;

const PLAN_PATTERNS: [keyof GigPlan, RegExp][] = [
  ['high', /8\+|Increase a Gig|max Gig/i],
  ['low', /min Gig|Decrease a Gig/i],
  ['pairs', /value-pair/i],
  ['diverse', /different values|not shared by a friendly Gig/i],
  ['parity', GIG_PARITY_PATTERN],
  ['credEven', CRED_EVEN_PATTERN],
  ['credOdd', CRED_ODD_PATTERN],
  ['d20', /d20/i],
];

const PLAN_KEYS = PLAN_PATTERNS.map(([k]) => k);
/** Per card: which Gig patterns its text mentions (computed once, so lookahead clones never re-run the regexes). */
const PLAN_VEC: Record<string, (keyof GigPlan)[]> = Object.fromEntries(
  CARDS.map((c) => [c.id, PLAN_PATTERNS.filter(([, re]) => re.test(c.text)).map(([k]) => k)]),
);

/** How much a list of cards cares about each Gig pattern (normalized to ~0-1). */
export function gigPlanOf(ids: string[]): GigPlan {
  const plan: GigPlan = { high: 0, low: 0, pairs: 0, diverse: 0, parity: 0, credEven: 0, credOdd: 0, d20: 0 };
  for (const id of ids) for (const k of PLAN_VEC[id] ?? []) plan[k] += 1;
  const n = Math.max(1, ids.length) / 10;
  for (const k of PLAN_KEYS) plan[k] = Math.min(1.5, plan[k] / n);
  return plan;
}

/**
 * REVIEW_2026-12-09 attempt C (EvalWeights.planFix, opt-in): the Gig plan with two misreads corrected.
 *  - Gorilla Arms steals a rival Gig "with a value not shared by a friendly Gig": it wants few own values, not diverse
 *    ones, so it no longer counts for `diverse`.
 *  - `credLow` (REVIEW_2026-11-26 K5): cards that pay off while their seat has less Street Cred than a rival (Towerfall,
 *    MT0D12 Flathead, Modded Muramasa) count here; planScore then takes back the generic preference for more Street Cred.
 */
const PLAN_DROP: Record<string, (keyof GigPlan)[]> = { gorilla_arms: ['diverse'] };
const CRED_LOW_PATTERN = /if you have less (?:☆|Street Cred)[^.]*than a Rival[^.]*(?:choose both|can't be blocked|ready this Unit)/i;
const CRED_LOW: ReadonlySet<string> = new Set(CARDS.filter((c) => CRED_LOW_PATTERN.test(c.text)).map((c) => c.id));

/** gigPlanOf with the corrections above (planFix). */
export function gigPlanOfFixed(ids: string[]): FixedGigPlan {
  const plan: FixedGigPlan = { high: 0, low: 0, pairs: 0, diverse: 0, parity: 0, credEven: 0, credOdd: 0, d20: 0, credLow: 0 };
  for (const id of ids) {
    const drop = PLAN_DROP[id];
    for (const k of PLAN_VEC[id] ?? []) if (!drop?.includes(k)) plan[k] += 1;
    if (CRED_LOW.has(id)) plan.credLow += 1;
  }
  const n = Math.max(1, ids.length) / 10;
  for (const k of [...PLAN_KEYS, 'credLow' as const]) plan[k] = Math.min(1.5, plan[k] / n);
  return plan;
}

/** Gear whose bottom text triggers "when this Unit or Legend is spent" — best on a face-up Legend (spent to pay every turn). */
export function isSpendTriggerGear(id: string): boolean {
  return SPEND_TRIGGER.has(id);
}
const SPEND_TRIGGER = new Set(CARDS.filter((c) => /When this Unit or Legend is spent/i.test(c.text)).map((c) => c.id));

/** Gear whose spend trigger Calls a Legend for free (Arasaka Emergency Radioport): worth something only with a face-down Legend left. */
export function isFreeCallGear(id: string): boolean {
  return FREE_CALL.has(id);
}
const FREE_CALL = new Set(CARDS.filter((c) => c.type === 'Gear' && /Call it for free/i.test(c.text)).map((c) => c.id));

/**
 * REVIEW_2026-12-09 attempt C (EvalWeights.valueFix, opt-in): the role tags the patterns above misread (REVIEW_2026-11-26
 * K7 and the 2026-12-09 card audit), read against each card's text. Only fixedCardValue reads them; ROLES, cardValue and
 * every other reader (Medium, the coach, the tools) are unchanged.
 */
const ROLE_FIX: Record<string, { drop?: Role[]; add?: Role[] }> = {
  valentino_guerrera: { drop: ['blocker'] }, // may attack Units with {Blocker}; is not one
  bonnie_and_clyde: { drop: ['protection'] }, // "defeat 2 instead" is more removal, not protection
  royce_don_t_call_me_simon: { drop: ['protection'] }, // the same: a bigger target "instead"
  live_with_the_aftermath: { drop: ['sweeper'] }, // each player defeats one of their own Units
  don_t_fear_the_reaper: { drop: ['sweeper'] }, // spends every rival Unit, then defeats one
  carnage_at_the_colosseum: { drop: ['ramp'] }, // the cost reduction is its own, not ramp
};

/** Roles with ROLE_FIX applied. */
export function fixedRoles(id: string): Role[] {
  const fix = ROLE_FIX[id];
  const r = ROLES[id] ?? [];
  if (!fix) return r;
  return [...r.filter((x) => !fix.drop?.includes(x)), ...(fix.add ?? [])];
}

const FIXED_CACHE = new Map<string, number>();
/**
 * cardValue with the corrected roles and what the role table cannot see (valueFix):
 *  - a {Quick} Program is worth +2 over a sorcery-speed one of the same cost: it is cast on the rival's turn, where the
 *    rollouts that weigh a sell rarely reach (the audit's tricks: Detonate, Synapse Burnout, Safety Override, Reboot
 *    Optics, Take Control);
 *  - a spend-trigger Gear (isSpendTriggerGear) +3: it pays again every time its host is spent (Zetatech Faceplate,
 *    NetWatch Netdriver, Tetratronic Rippler, Arasaka Emergency Radioport).
 * Memoized: it depends on the card only.
 */
export function fixedCardValue(id: string): number {
  let v = FIXED_CACHE.get(id);
  if (v !== undefined) return v;
  v = cardValue(id);
  const c = CARD_BY_ID[id];
  if (c) {
    const was = ROLES[id] ?? [];
    const now = fixedRoles(id);
    const delta = (r: Role, n: number) => (now.includes(r) ? n : 0) - (was.includes(r) ? n : 0);
    v += delta('removal', 4) + delta('sweeper', 5) + delta('draw', 2) + delta('finisher', 3) + delta('blocker', 1);
    if (c.type === 'Program' && c.keywords.includes('quick')) v += 2;
    if (isSpendTriggerGear(id)) v += 3;
  }
  FIXED_CACHE.set(id, v);
  return v;
}
