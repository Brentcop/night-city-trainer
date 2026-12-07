// Card-type breakdown of a main deck (Unit / Gear / Program), shared by the deck profile and the gallery tiles.
import { CARD_BY_ID } from '../engine/cards';
import type { CardDef } from '../engine/types';

export type MainType = Extract<CardDef['type'], 'Unit' | 'Gear' | 'Program'>;
export const MAIN_TYPES: MainType[] = ['Unit', 'Gear', 'Program'];

export interface TypeSplit {
  /** Counts per type, in MAIN_TYPES order. */
  types: [MainType, number][];
  /** Known cards in the list (unknown ids are skipped). */
  total: number;
}

/** Count the Units, Gear and Programs in a list of card ids. */
export function typeSplit(main: readonly string[], byId: Record<string, Pick<CardDef, 'type'>> = CARD_BY_ID): TypeSplit {
  const n: Record<MainType, number> = { Unit: 0, Gear: 0, Program: 0 };
  let total = 0;
  for (const id of main) {
    const t = byId[id]?.type;
    if (!t) continue;
    total++;
    if (t in n) n[t as MainType]++;
  }
  return { types: MAIN_TYPES.map((t) => [t, n[t]]), total };
}

const PLURAL: Record<MainType, string> = { Unit: 'Units', Gear: 'Gear', Program: 'Programs' };

/** One cost of a cost curve: the cards at it, split by type. */
export interface CurveStep {
  /** the cost; the last step holds every card at `top` or more */
  cost: number;
  total: number;
  split: TypeSplit;
}

/**
 * A main deck's cost curve, 0 to `top` (the last step is "top or more"), each step split by card type. A card with no
 * cost counts at 0; unknown ids are skipped. Shared by the deck profile and both deck editor views.
 */
export function costCurve(main: readonly string[], top = 8, byId: Record<string, Pick<CardDef, 'type' | 'cost'>> = CARD_BY_ID): CurveStep[] {
  const ids: string[][] = Array.from({ length: top + 1 }, () => []);
  for (const id of main) {
    const c = byId[id];
    if (c) ids[Math.min(top, c.cost ?? 0)]!.push(id);
  }
  return ids.map((at, cost) => {
    const split = typeSplit(at, byId);
    return { cost, total: split.total, split };
  });
}

/** "3 cards at cost 2: 2 Units, 1 Program" (types with none left out); the top step reads "cost 8 or more". */
export function curveStepText(s: CurveStep, top = 8): string {
  const at = `cost ${s.cost}${s.cost >= top ? ' or more' : ''}`;
  const parts = s.split.types.filter(([, c]) => c).map(([t, c]) => `${c} ${c === 1 ? t : PLURAL[t]}`);
  return `${s.total} card${s.total === 1 ? '' : 's'} at ${at}${parts.length ? `: ${parts.join(', ')}` : ''}`;
}

/** "24 Units, 9 Gear, 7 Programs" */
export function typeSplitText(s: TypeSplit): string {
  return s.types.map(([t, c]) => `${c} ${c === 1 ? t : PLURAL[t]}`).join(', ');
}
