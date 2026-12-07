// The meta overlay on Power ratings (docs/META_OVERLAY.md; feature `metaOverlay`): what people play and what won, by
// colour pill, beside how strong our power ratings say the library's lists of that pill are. The figures and words are
// src/lib/metaOverlay.ts; this file only shows them. Each outside column names its site, page and day; ours names the bot,
// simulator version and day of the ratings. Loaded lazily from the Ratings page, so the entry chunk never reaches it.
import { useId } from 'react';
import { RATINGS } from '../../data/index';
import { OUTSIDE_META } from '../../data/outsideMetaData';
import { BUILTIN } from '../../lib/browserLibrary';
import { leadPct, leadRange } from '../../lib/deckLead';
import { stampOf, stampWords } from '../../lib/dataStamp';
import type { LibraryDeck } from '../../lib/library';
import { metaOverlay, OVERLAY_WORDS, showdownPrecisionWords, type MetaOverlay as Overlay, type OverlayRow } from '../../lib/metaOverlay';
import { CHOOM_META, type OutsideMetaFile } from '../../lib/outsideMeta';
import { ratingsHistorical } from '../../lib/playedRecord';
import { choomRows, SourceCite, useOutsideMeta } from './OutsidePicture';

const pct1 = (x: number) => `${x.toFixed(1)}%`;

/** Ours: rated lists, the median and the best with its range. */
function Ours({ r }: { r: OverlayRow }) {
  const o = r.ours;
  if (!o.lists) return <span className="muted">none in the library</span>;
  if (!o.rated) return <span className="muted">{o.lists} list{o.lists === 1 ? '' : 's'}, not rated yet</span>;
  return (
    <span>
      <span className="num">
        {o.rated} rated{o.lists > o.rated ? ` of ${o.lists}` : ''} · median {leadPct(o.median!)}
      </span>
      {o.best && (
        <>
          <br />
          best{' '}
          <a href={`#/deck?d=${encodeURIComponent(o.best.file)}`} title={o.best.name}>
            {o.best.name}
          </a>{' '}
          <span className="num">
            {leadPct(o.best.lead.v)} ({leadRange(o.best.lead)})
          </span>
          {o.best.lead.small && <span className="muted"> (small sample)</span>}
        </>
      )}
    </span>
  );
}

export function MetaOverlayTable({ o }: { o: Overlay }) {
  const sd = o.showdown.lists;
  const theirs = o.sources.length + (sd ? 1 : 0) + 1;
  return (
    <div className="scroll-x">
      <table className="small outside-table meta-overlay-table">
        <thead>
          <tr>
            <th rowSpan={2} scope="col">
              Pill
            </th>
            <th colSpan={theirs} scope="colgroup">
              What is played and what won (other sites; their figures)
            </th>
            <th rowSpan={2} scope="col" className="outside-ours-head">
              Our library’s lists of the pill: power rating vs the library (90% range)
            </th>
          </tr>
          <tr>
            {o.sources.map((s) => (
              <th key={s.id} scope="col" title={`${s.site} · ${s.title}${s.when ? ` (${s.when})` : ''} · collected ${s.collected}`}>
                {s.title.replace(/ meta report$/, '')}
                <br />
                <span className="muted">% of {s.shareOf.replace(/ \(.*$/, '')}</span>
              </th>
            ))}
            {sd > 0 && <th scope="col">Showdown winning lists (of {sd})</th>}
            <th scope="col">choom.gg tier (by hand)</th>
          </tr>
        </thead>
        <tbody>
          {o.rows.map((r) => (
            <tr key={r.pill}>
              <th scope="row">
                <span className="tag">{r.pill}</span>
              </th>
              {o.sources.map((s) => (
                <td key={s.id} className="num">
                  {r.shares[s.id] !== undefined ? pct1(r.shares[s.id]!) : '—'}
                </td>
              ))}
              {sd > 0 && <td className="num">{r.showdown ? `${r.showdown} (${Math.round((100 * r.showdown) / sd)}%)` : '—'}</td>}
              <td>
                {r.choom.length
                  ? r.choom.map((c, i) => (
                      <span key={c.title}>
                        {i > 0 && ', '}
                        <a href={c.link} target="_blank" rel="noreferrer">
                          {c.title}
                        </a>{' '}
                        {c.tier}
                      </span>
                    ))
                  : '—'}
              </td>
              <td>
                <Ours r={r} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** The section; `data` and `lib` are for tests. Nothing when no outside figure names a pill. */
export function MetaOverlaySection({ data = OUTSIDE_META, lib = BUILTIN }: { data?: OutsideMetaFile | null; lib?: readonly LibraryDeck[] }) {
  const head = useId();
  const shown = useOutsideMeta(data);
  const o = metaOverlay(lib, RATINGS.decks, RATINGS, shown, choomRows(lib));
  if (!o.rows.length) return null;
  const ours = stampWords(stampOf(RATINGS.manifest, (RATINGS as { updated?: string }).updated));
  return (
    <section className="panel outside-section meta-overlay" aria-labelledby={head}>
      <h2 id={head} style={{ marginTop: 0 }}>
        Played, won and rated, by colour pill
      </h2>
      <p className="small">
        {OVERLAY_WORDS.what} {OVERLAY_WORDS.pills}
      </p>
      <MetaOverlayTable o={o} />
      <ul className="small meta-overlay-notes">
        {o.sources.map((s) => (
          <li key={s.id}>
            <SourceCite site={s.site} title={s.title} link={s.link} collected={s.collected} when={s.when} />
            {s.unlisted > 0 || s.unplaced > 0 ? (
              <span className="muted">
                {' '}
                {s.unlisted > 0 && `${pct1(s.unlisted)} of its field is not listed trio by trio`}
                {s.unlisted > 0 && s.unplaced > 0 && '; '}
                {s.unplaced > 0 && `${pct1(s.unplaced)} is trios with a Legend we could not match`}, so its column sums to less than 100%.
              </span>
            ) : null}
          </li>
        ))}
        {o.showdown.lists > 0 && (
          <li>
            Night City Showdown winning lists in our library: {o.showdown.lists}
            {o.showdown.from && `, played ${o.showdown.from === o.showdown.to ? o.showdown.from : `${o.showdown.from} to ${o.showdown.to}`}`}. {OVERLAY_WORDS.showdown} {showdownPrecisionWords(o.showdown.lists)}
          </li>
        )}
        <li>
          <SourceCite site={CHOOM_META.site} title={CHOOM_META.title} link={CHOOM_META.link} collected={o.choomCollected} /> {OVERLAY_WORDS.choom}
        </li>
        <li>
          Ours: power ratings, {ours}
          {ratingsHistorical(RATINGS) && ' (fitted on an older simulator, so historical)'}. {OVERLAY_WORDS.ours} {OVERLAY_WORDS.notAgainst}
        </li>
        <li>{OVERLAY_WORDS.shares}</li>
      </ul>
      {o.libraryOnly.length > 0 && (
        <p className="small muted">
          Pills in our library that no figure above names:{' '}
          {o.libraryOnly
            .map((r) => `${r.pill} (${r.ours.lists} list${r.ours.lists === 1 ? '' : 's'}${r.ours.best ? `, best ${leadPct(r.ours.best.lead.v)}` : ''})`)
            .join(', ')}
          .
        </p>
      )}
    </section>
  );
}

export default MetaOverlaySection;
