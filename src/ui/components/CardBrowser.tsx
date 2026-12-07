// The deck editor's card search: filter the card pool (src/lib/cardFilter.ts, the Cards page's filters) and add cards
// to the open list. Two views: card images (TcgCard: lazy, a fixed 63:88 box, the text frame while loading, when art is
// off or when the image fails) or text cards; the choice is kept in this browser.
import { useMemo, useState } from 'react';
import { CARDS, CARD_BY_ID } from '../../engine/cards';
import { ramLimits } from '../../engine/deck';
import type { CardDef, DeckList } from '../../engine/types';
import { filterCards, fitsRam, NO_FILTER, type CardFilter, type CardSort } from '../../lib/cardFilter';
import { loadPref, savePref } from '../prefs';
import { CardText, CardView } from './CardView';
import { CardFilterBar } from './CardFilterBar';
import { useCardDialog } from './DeckCards';
import { TcgCard } from './TcgCard';

export type CardSearchView = 'images' | 'text';
const VIEW_PREF = 'nct.cardSearchView';

/** Copies of a card in the open list (a Legend: 1 when it is one of the three). */
function inDeck(deck: DeckList, c: CardDef): number {
  return c.type === 'Legend' ? (deck.legends.includes(c.id) ? 1 : 0) : deck.main.filter((x) => x === c.id).length;
}

export function CardBrowser({ deck, setDeck, initial }: { deck: DeckList; setDeck: (d: DeckList) => void; initial?: Partial<CardFilter> }) {
  const [filter, setFilter] = useState<CardFilter>({ ...NO_FILTER, ...initial });
  const [sort, setSort] = useState<CardSort>('cost');
  const [legalOnly, setLegalOnly] = useState(true);
  const [view, setView] = useState<CardSearchView>(() => (loadPref(VIEW_PREF, 'images') === 'text' ? 'text' : 'images'));
  const { open, dialog } = useCardDialog();
  const legends = deck.legends.length;
  const list = useMemo(() => {
    const lim = ramLimits(deck);
    return filterCards(CARDS, filter, { sort, also: legalOnly ? (c) => fitsRam(c, deck.legends.length, lim) : undefined });
  }, [filter, sort, legalOnly, deck]);
  const changeView = (v: CardSearchView) => {
    setView(v);
    savePref(VIEW_PREF, v);
  };
  const addCard = (c: CardDef) => {
    if (c.type === 'Legend') {
      if (deck.legends.length >= 3 || deck.legends.some((id) => CARD_BY_ID[id].name === c.name)) return;
      setDeck({ ...deck, legends: [...deck.legends, c.id] });
    } else setDeck({ ...deck, main: [...deck.main, c.id] });
  };
  const addButton = (c: CardDef, n: number) => (
    <button type="button" aria-label={`Add ${c.displayName}`} onClick={() => addCard(c)} disabled={c.type === 'Legend' ? n > 0 || deck.legends.length >= 3 : n >= 3}>
      + Add
    </button>
  );
  return (
    <div className="panel card-browser">
      <h3 style={{ margin: '0 0 8px' }}>Add cards</h3>
      <CardFilterBar filter={filter} onChange={setFilter} shown={list.length} total={CARDS.length}>
        <select aria-label="Sort cards" value={sort} onChange={(e) => setSort(e.target.value as CardSort)}>
          <option value="cost">Sort: cost</option>
          <option value="power">Sort: power</option>
          <option value="name">Sort: name</option>
        </select>
        <label className="row small" title="With three Legends, hide cards whose RAM is over their colour's limit">
          <input type="checkbox" checked={legalOnly} onChange={(e) => setLegalOnly(e.target.checked)} /> fits RAM
        </label>
        <span className="row" role="group" aria-label="Show cards as">
          <button type="button" className={`chip-btn ${view === 'images' ? 'on' : ''}`} aria-pressed={view === 'images'} onClick={() => changeView('images')}>
            ▦ Images
          </button>
          <button type="button" className={`chip-btn ${view === 'text' ? 'on' : ''}`} aria-pressed={view === 'text'} onClick={() => changeView('text')}>
            ☰ Text
          </button>
        </span>
      </CardFilterBar>
      {list.length === 0 && (
        <div className="empty-state small">
          No cards match these filters{legalOnly && legends >= 3 ? ' and fit the deck’s RAM' : ''}.{' '}
          <button type="button" className="ghost" onClick={() => setFilter(NO_FILTER)}>
            Clear filters
          </button>
        </div>
      )}
      {view === 'images' ? (
        <ul className="cb-grid" aria-label="Cards">
          {list.map((c) => {
            const n = inDeck(deck, c);
            return (
              <li key={c.id} className={`cb-cell${n ? ' in-deck' : ''}`}>
                <TcgCard
                  def={c}
                  size="md"
                  count={n || undefined}
                  onClick={() => open(c)}
                  ariaLabel={`${c.displayName}${n ? `, ${n} in the deck` : ''}: open card details`}
                />
                <div className="spread cb-cell-foot">
                  <span className="small muted">{n ? `${n} in deck` : ''}</span>
                  {addButton(c, n)}
                </div>
              </li>
            );
          })}
        </ul>
      ) : (
        <div className="zone" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', maxHeight: 640, overflowY: 'auto' }}>
          {list.map((c) => {
            const n = inDeck(deck, c);
            return (
              <CardView
                key={c.id}
                def={c}
                power={c.power}
                extra={
                  <div className="spread" style={{ marginTop: 6 }}>
                    <span className="small muted">in deck: {n}</span>
                    {addButton(c, n)}
                  </div>
                }
              />
            );
          })}
        </div>
      )}
      <p className="small muted">
        <CardText text="Keywords like {Blocker}, {Quick} and {Go Solo} are explained in the Glossary." />
      </p>
      {dialog}
    </div>
  );
}
