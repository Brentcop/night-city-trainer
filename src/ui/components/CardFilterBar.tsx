// The card search's filter bar, shared by the Cards page and the deck editor's card search: text, colour, type, cost and
// keyword, each choice a toggle button (aria-pressed), the count of cards shown, and one button that clears them all.
// The filter logic is src/lib/cardFilter.ts.
import { useId } from 'react';
import {
  activeFilters,
  COST_BUCKETS,
  costLabelOf,
  countText,
  FILTER_COLORS,
  FILTER_KEYWORDS,
  FILTER_TYPES,
  NO_FILTER,
  toggle,
  type CardFilter,
} from '../../lib/cardFilter';

export function CardFilterBar({
  filter,
  onChange,
  shown,
  total,
  placeholder = 'Search name, rules text, tag…',
  children,
}: {
  filter: CardFilter;
  onChange: (f: CardFilter) => void;
  shown: number;
  total: number;
  placeholder?: string;
  /** more controls on the first row (sort, view, deck rules) */
  children?: React.ReactNode;
}) {
  const id = useId();
  const n = activeFilters(filter);
  const set = (patch: Partial<CardFilter>) => onChange({ ...filter, ...patch });
  return (
    <div className="card-filters">
      <div className="filterbar">
        <input
          type="search"
          aria-label="Search cards"
          aria-describedby={`${id}-count`}
          placeholder={placeholder}
          value={filter.text}
          onChange={(e) => set({ text: e.target.value })}
          onKeyDown={(e) => {
            if (e.key === 'Escape' && filter.text) {
              e.preventDefault();
              set({ text: '' });
            }
          }}
          className="card-filters-text"
        />
        {children}
      </div>
      <div className="filterbar">
        <div className="seg" role="group" aria-label="Colour">
          {FILTER_COLORS.map((c) => {
            const on = filter.colors.includes(c);
            return (
              <button type="button" key={c} className={on ? 'on' : ''} aria-pressed={on} onClick={() => set({ colors: toggle(filter.colors, c) })}>
                <span className={`dot ${c}`} aria-hidden="true" /> {c}
              </button>
            );
          })}
        </div>
        <div className="seg" role="group" aria-label="Type">
          {FILTER_TYPES.map((t) => {
            const on = filter.types.includes(t);
            return (
              <button type="button" key={t} className={on ? 'on' : ''} aria-pressed={on} onClick={() => set({ types: toggle(filter.types, t) })}>
                {t}
              </button>
            );
          })}
        </div>
        <div className="seg" role="group" aria-label="Cost in Eddies">
          {COST_BUCKETS.map((b) => {
            const on = filter.costs.includes(b);
            const label = costLabelOf(b);
            return (
              <button
                type="button"
                key={b}
                className={on ? 'on' : ''}
                aria-pressed={on}
                aria-label={`Cost ${b >= 7 ? `${b} or more` : b}`}
                onClick={() => set({ costs: toggle(filter.costs, b) })}
              >
                {label}
              </button>
            );
          })}
        </div>
        <div className="seg" role="group" aria-label="Keyword">
          {FILTER_KEYWORDS.map(({ key, label }) => {
            const on = filter.keywords.includes(key);
            return (
              <button type="button" key={key} className={on ? 'on' : ''} aria-pressed={on} onClick={() => set({ keywords: toggle(filter.keywords, key) })}>
                {label}
              </button>
            );
          })}
        </div>
      </div>
      <div className="row small card-filters-count">
        <span id={`${id}-count`} role="status" aria-live="polite">
          <b>{countText(shown, total)}</b>
        </span>
        <button type="button" className="ghost" disabled={!n} onClick={() => onChange(NO_FILTER)}>
          ✕ Clear filters{n ? ` (${n})` : ''}
        </button>
      </div>
    </div>
  );
}
