// A deck's cost curve and card-type split, shared by the deck profile and both deck editor views. Each cost's bar is
// stacked by card type in the type split's colours, with its count above it, so the curve and the split read together.
import { CARD_BY_ID } from '../../engine/cards';
import type { DeckList } from '../../engine/types';
import { costCurve, curveStepText, typeSplit } from '../../lib/deckTypes';
import { TypeLegend, TypeSplitBar } from './TypeSplit';

const TOP = 8;

/** The cost curve of main-deck card ids, 0 to 8+, each bar stacked Unit / Gear / Program. */
export function CostCurve({ ids }: { ids: readonly string[] }) {
  const steps = costCurve(ids, TOP);
  const maxC = Math.max(1, ...steps.map((s) => s.total));
  return (
    <div className="dp-curve" role="list" aria-label="Cost curve">
      {steps.map((s) => (
        <div key={s.cost} role="listitem" title={curveStepText(s, TOP)} aria-label={curveStepText(s, TOP)}>
          <span className="muted">{s.total || ''}</span>
          <div className="col stacked" style={{ height: `${(80 * s.total) / maxC}%` }}>
            {s.split.types.map(([t, c]) => (c ? <div key={t} className={`type-${t}`} style={{ flexGrow: c }} /> : null))}
          </div>
          <span>
            {s.cost}
            {s.cost === TOP ? '+' : ''}
          </span>
        </div>
      ))}
    </div>
  );
}

export function CurveAndTypes({ deck }: { deck: DeckList }) {
  const ids = deck.main.filter((id) => CARD_BY_ID[id]);
  const split = typeSplit(ids);
  const n = Math.max(1, ids.length);
  const avg = ids.reduce((a, id) => a + (CARD_BY_ID[id].cost ?? 0), 0) / n;
  const sellable = ids.filter((id) => CARD_BY_ID[id].sellable).length;
  return (
    <div className="grid cols-2">
      <div>
        <div className="zone-label">Cost curve</div>
        <p className="dp-caption">Main-deck cards at each Eddie (€$) cost · average {avg.toFixed(2)}</p>
        <CostCurve ids={ids} />
      </div>
      <div>
        <div className="zone-label">Card types</div>
        <p className="dp-caption">
          {ids.length} main-deck cards · {sellable} sellable for Eddies ({Math.round((100 * sellable) / n)}%)
        </p>
        <TypeSplitBar split={split} />
        <TypeLegend split={split} className="dp-type-legend" />
      </div>
    </div>
  );
}
