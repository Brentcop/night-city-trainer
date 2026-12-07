import { useMemo, useState } from 'react';
import { CARDS } from '../../engine/cards';
import type { CardDef } from '../../engine/types';
import { ROLES } from '../../ai/knowledge';
import { filterCards, NO_FILTER, type CardFilter, type CardSort } from '../../lib/cardFilter';
import { TcgCard } from '../components/TcgCard';
import { useArt } from '../art';
import { CardModal } from '../components/CardModal';
import { CardFilterBar } from '../components/CardFilterBar';
import { PageHead } from '../components/PageHead';

export function CardsPage() {
  const [filter, setFilter] = useState<CardFilter>(NO_FILTER);
  const [sort, setSort] = useState<CardSort>('cost');
  const [open, setOpen] = useState<CardDef | null>(null);
  const { unavailable } = useArt(undefined);
  const list = useMemo(() => filterCards(CARDS, filter, { extra: ROLES, sort }), [filter, sort]);
  return (
    <div className="grid">
      <PageHead kicker="Learn" title="Card database">
        Welcome to Night City. Choose a card for its full text, rulings and the decks that play it.
      </PageHead>
      <CardFilterBar filter={filter} onChange={setFilter} shown={list.length} total={CARDS.length} placeholder="Search name, text, tag, role (e.g. removal, blocker)…">
        <select aria-label="Sort cards" value={sort} onChange={(e) => setSort(e.target.value as CardSort)}>
          <option value="cost">Sort: cost</option>
          <option value="power">Sort: power</option>
          <option value="name">Sort: name</option>
        </select>
      </CardFilterBar>
      {unavailable && <div className="empty-state small">Card art couldn't be loaded (offline?), so cards are shown as text frames.</div>}
      {list.length === 0 && (
        <div className="empty-state">
          No cards match these filters.{' '}
          <button type="button" className="ghost" onClick={() => setFilter(NO_FILTER)}>
            Clear filters
          </button>
        </div>
      )}
      <div className="card-grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))' }}>
        {list.map((c) => (
          <TcgCard key={c.id} def={c} size="md" onClick={() => setOpen(c)} ariaLabel={`${c.displayName}: open card details`} />
        ))}
      </div>
      {open && <CardModal def={open} onClose={() => setOpen(null)} />}
    </div>
  );
}
