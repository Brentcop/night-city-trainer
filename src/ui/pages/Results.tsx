// The Chicago Edgerunner Open Regional's results (#/results, docs/systems/event-results.md): the champion, the rest of
// the top 8, the top 64 by colour pill and by Legends, and the full standings with a filter by pill. The placings and
// records are the melee.gg standings the owner saved, without names (src/data/events/eorChicago2026.json); each place
// opens the library list it played. Phone first. A lazily loaded page, out of the entry chunk.
import { useMemo, useState } from 'react';
import { RATINGS } from '../../data/index';
import { allDecks } from '../../lib/browserLibrary';
import type { LibraryDeck } from '../../lib/library';
import { EOR_CHICAGO, EOR_CHICAGO_TITLE, groupRows, pillOf, repeatsOf, trioOf, type ResultGroup, type ResultRow } from '../../lib/eventResults';
import { ordinal, ratingsHistorical } from '../../lib/playedRecord';
import { PageHead } from '../components/PageHead';
import { LegendStrip } from '../components/DeckIdentity';
import { leadOf } from '../components/TierBadges';
import { profileHref } from '../components/DeckStats';
import { byFile, playHref, Pill, PowerMark, Record } from '../components/eventResults/ResultParts';

const TOP_CUT = 8;
/** Legend trios listed before "more". */
const TRIOS_SHOWN = 8;

/** A trio's group key: its short names in any order ("Jackie / V / Padre" and "V / Jackie / Padre" are one group). */
const trioKey = (trio: string) =>
  trio
    .split(' / ')
    .map((s) => s.trim().toLowerCase())
    .sort()
    .join('|');

function Champion({ row, d }: { row: ResultRow; d: LibraryDeck }) {
  return (
    <section className="res-champ" aria-label="Champion">
      <LegendStrip legends={d.deck.legends} height={150} />
      <div className="res-champ-body">
        <div className="res-kicker">Champion</div>
        <h2 className="res-champ-name" title={d.deck.name}>
          {trioOf(d.deck.name)}
        </h2>
        <div className="row">
          <Pill pill={pillOf(row.colours)} />
          <Record row={row} />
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
      </div>
    </section>
  );
}

function TopCard({ row, d }: { row: ResultRow; d: LibraryDeck | undefined }) {
  const body = (
    <>
      {d ? <LegendStrip legends={d.deck.legends} height={56} /> : <div className="res-card-noart" />}
      <div className="res-card-body">
        <div className="spread">
          <span className="res-place-badge">#{row.place}</span>
          <Record row={row} />
        </div>
        <b className="res-card-name">{d ? trioOf(d.deck.name) : 'List not shared'}</b>
        <Pill pill={pillOf(row.colours)} />
        <PowerMark d={d} />
      </div>
    </>
  );
  return d ? (
    <a className="res-card" href={profileHref(d.file)} aria-label={`${ordinal(row.place)}: ${d.deck.name}, ${row.matches}`}>
      {body}
    </a>
  ) : (
    <div className="res-card">{body}</div>
  );
}

function Bars({ groups, label }: { groups: readonly ResultGroup[]; label: (g: ResultGroup) => React.ReactNode }) {
  const max = Math.max(1, ...groups.map((g) => g.count));
  return (
    <ul className="res-bars">
      {groups.map((g) => (
        <li key={g.key}>
          <div className="spread">
            <span className="res-bar-label">{label(g)}</span>
            <span className="small">
              <b className="num">{g.count}</b> <span className="muted">· best #{g.best}</span>
            </span>
          </div>
          <div className="res-bar" aria-hidden="true">
            <div style={{ width: `${(100 * g.count) / max}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}

/** The Power ⓘ note: what Power is, its simulator (older, when it is), and how many lists have none, if any. */
export function powerNoteWords(simVersion: number | undefined, historical: boolean, unrated: number, lists: number): string {
  const sim = typeof simVersion === 'number' ? ` (simulator v${simVersion}${historical ? ', an older one' : ''})` : '';
  const missing = unrated > 0 ? ` ${unrated} of the ${lists} lists ${unrated === 1 ? 'has' : 'have'} no rating yet.` : '';
  return `Power: the simulator's expected win rate against our deck library, from bot games${sim}. It is not a forecast of people's results.${missing}`;
}

export function ResultsPage() {
  const lib = allDecks();
  const decks = useMemo(() => byFile(lib), [lib]);
  const rows = useMemo(() => [...EOR_CHICAGO.rows].sort((a, b) => a.place - b.place), []);
  const repeats = useMemo(() => repeatsOf(rows), [rows]);
  const [pill, setPill] = useState<string | null>(null);
  const deckOf = (r: ResultRow) => (r.deck ? decks.get(r.deck) : undefined);
  const byPill = useMemo(() => groupRows(rows, (r) => ({ key: pillOf(r.colours), label: pillOf(r.colours) })), [rows]);
  const byTrio = useMemo(
    () =>
      groupRows(rows, (r) => {
        const d = r.deck ? decks.get(r.deck) : undefined;
        if (!d) return null;
        const t = trioOf(d.deck.name);
        return { key: trioKey(t), label: t };
      }),
    [rows, decks],
  );
  const champ = rows[0];
  const champDeck = champ ? deckOf(champ) : undefined;
  const shown = pill ? rows.filter((r) => pillOf(r.colours) === pill) : rows;
  const isRated = (d: LibraryDeck | undefined) => !!d && leadOf(d) !== null;
  // each list once: a place that played another place's list shows that list's Power
  const lists = [...new Set(rows.flatMap((r) => (r.deck ? [r.deck] : [])))];
  const unrated = lists.filter((f) => !isRated(decks.get(f))).length;
  const rated = unrated < lists.length;
  const powerNote = powerNoteWords(RATINGS.manifest?.simVersion, ratingsHistorical(RATINGS), unrated, lists.length);
  return (
    <div className="grid res-page">
      <PageHead kicker="Tournaments" title={EOR_CHICAGO_TITLE} />

      {champ && champDeck && <Champion row={champ} d={champDeck} />}

      <section aria-labelledby="res-top8">
        <h2 id="res-top8" className="res-h2">
          Top 8
        </h2>
        <ol className="res-top8">
          {rows.slice(1, TOP_CUT).map((r) => (
            <li key={r.place}>
              <TopCard row={r} d={deckOf(r)} />
            </li>
          ))}
        </ol>
      </section>

      <section className="panel flair" aria-labelledby="res-colours">
        <h2 id="res-colours" className="res-h2">
          Top 64 by colour
        </h2>
        <div className="res-colour-grid">
          <div>
            <h3 className="res-h3">Pills</h3>
            <Bars groups={byPill} label={(g) => <Pill pill={g.label} />} />
          </div>
          <div>
            <h3 className="res-h3">Legends</h3>
            <Bars groups={byTrio.slice(0, TRIOS_SHOWN)} label={(g) => g.label} />
            {byTrio.length > TRIOS_SHOWN && (
              <details className="res-more">
                <summary>{byTrio.length - TRIOS_SHOWN} more</summary>
                <Bars groups={byTrio.slice(TRIOS_SHOWN)} label={(g) => g.label} />
              </details>
            )}
          </div>
        </div>
      </section>

      <section className="panel flair" aria-labelledby="res-standings">
        <div className="spread" style={{ padding: 0 }}>
          <h2 id="res-standings" className="res-h2">
            Standings
          </h2>
          {rated && (
            <span className="small muted res-note" title={powerNote} aria-label={powerNote} tabIndex={0}>
              Power ⓘ
            </span>
          )}
        </div>
        <div className="res-chips" role="group" aria-label="Filter by colour pill">
          <button type="button" className={`res-chip ${pill === null ? 'on' : ''}`} aria-pressed={pill === null} onClick={() => setPill(null)}>
            All
          </button>
          {byPill.map((g) => (
            <button key={g.key} type="button" className={`res-chip ${pill === g.key ? 'on' : ''}`} aria-pressed={pill === g.key} onClick={() => setPill(pill === g.key ? null : g.key)}>
              {g.label} <span className="muted">{g.count}</span>
            </button>
          ))}
        </div>
        <ol className="res-rows">
          {shown.map((r) => {
            const d = deckOf(r);
            const same = repeats.get(r.place);
            const inner = (
              <>
                <span className="res-place num">{r.place}</span>
                <span className="res-trio">
                  <span className="res-trio-name">{d ? trioOf(d.deck.name) : <span className="muted">List not shared</span>}</span>
                  {(same !== undefined || isRated(d)) && (
                    <span className="res-sub">
                      {same !== undefined && <span className="res-same">same list as #{same}</span>}
                      <PowerMark d={d} />
                    </span>
                  )}
                </span>
                <Pill pill={pillOf(r.colours)} />
                <Record row={r} />
              </>
            );
            return (
              <li key={r.place}>
                {d ? (
                  <a className="res-row" href={profileHref(d.file)} aria-label={`${ordinal(r.place)}: ${d.deck.name}, ${r.matches}${same !== undefined ? `, same list as ${ordinal(same)}` : ''}`}>
                    {inner}
                  </a>
                ) : (
                  <div className="res-row" aria-label={`${ordinal(r.place)}: list not shared, ${r.matches}`}>
                    {inner}
                  </div>
                )}
              </li>
            );
          })}
        </ol>
      </section>

      <p className="small muted res-source">Source: {EOR_CHICAGO.event.source}. Top 64 only; no player names.</p>
    </div>
  );
}
