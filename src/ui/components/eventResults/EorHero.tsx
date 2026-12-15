// Home's results hero (2026-12-15): the Chicago EOR's champion, with the rest of its top 8 in a compact list and a link
// to every place (#/results). Small, for the entry chunk: the results page itself loads on demand.
import type { LibraryDeck } from '../../../lib/library';
import { EOR_CHICAGO, EOR_CHICAGO_TITLE, pillOf, trioOf } from '../../../lib/eventResults';
import { ordinal } from '../../../lib/playedRecord';
import { LegendStrip } from '../DeckIdentity';
import { profileHref } from '../DeckStats';
import { byFile, playHref, Pill, PowerMark, Record } from './ResultParts';

const TOP_CUT = 8;

export function EorHero({ lib, allLink }: { lib: readonly LibraryDeck[]; allLink: boolean }) {
  const decks = byFile(lib);
  const top = [...EOR_CHICAGO.rows].sort((a, b) => a.place - b.place).slice(0, TOP_CUT);
  const champ = top[0];
  const d = champ?.deck ? decks.get(champ.deck) : undefined;
  if (!champ || !d) return null;
  return (
    <section className="res-hero" aria-label={`${EOR_CHICAGO_TITLE} results`}>
      <LegendStrip legends={d.deck.legends} height={160} />
      <div className="res-hero-body">
        <div className="res-kicker">{EOR_CHICAGO_TITLE}</div>
        <div>
          <div className="small muted">Champion</div>
          <h2 className="res-champ-name" title={d.deck.name}>
            {trioOf(d.deck.name)}
          </h2>
        </div>
        <div className="row">
          <Pill pill={pillOf(champ.colours)} />
          <Record row={champ} />
          <PowerMark d={d} />
        </div>
        <div className="row">
          <a className="btn primary" href={profileHref(d.file)}>
            Open deck
          </a>
          <a className="btn" href={playHref(d.file)}>
            ▶ Practice
          </a>
        </div>
        <ol className="res-mini" aria-label="Places 2 to 8">
          {top.slice(1).map((r) => {
            const x = r.deck ? decks.get(r.deck) : undefined;
            const inner = (
              <>
                <span className="res-place num">{r.place}</span>
                <span className="res-trio">
                  <span className="res-trio-name">{x ? trioOf(x.deck.name) : 'List not shared'}</span>
                  <PowerMark d={x} />
                </span>
                <Pill pill={pillOf(r.colours)} />
                <Record row={r} />
              </>
            );
            return (
              <li key={r.place}>
                {x ? (
                  <a className="res-row" href={profileHref(x.file)} aria-label={`${ordinal(r.place)}: ${x.deck.name}, ${r.matches}`}>
                    {inner}
                  </a>
                ) : (
                  <div className="res-row">{inner}</div>
                )}
              </li>
            );
          })}
        </ol>
        {allLink && (
          <a className="res-all" href="#/results">
            See all 64 →
          </a>
        )}
      </div>
    </section>
  );
}
