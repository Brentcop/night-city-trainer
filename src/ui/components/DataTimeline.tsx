// Home's data timeline (src/lib/homeTimeline.ts makes the lines): each line a day, how long ago, what was measured and
// how, with a warning where its figures are of another simulator or a pick predates its ratings. Text only.
import type { TimelineEntry } from '../../lib/homeTimeline';
import { relativeDay, shortDay } from '../../lib/homeTimeline';

export function DataTimelineView({ entries, now, loading }: { entries: readonly TimelineEntry[]; now: number; loading?: boolean }) {
  if (!entries.length) return null;
  return (
    <ol className="data-timeline">
      {entries.map((e) => (
        <li key={e.id} className={e.ahead ? 'is-ahead' : undefined}>
          <div className="dt-day">
            <b>{shortDay(e.day)}</b>
            <span className="small muted">{relativeDay(e.day, now)}</span>
          </div>
          <div className="dt-what">
            <div>{e.href ? <a href={e.href}>{e.what}</a> : <b>{e.what}</b>}</div>
            {e.detail && <div className="small muted">{e.detail}</div>}
            {e.note && <div className="small dt-note">⚠ {e.note}</div>}
          </div>
        </li>
      ))}
      {loading && (
        <li className="dt-loading" aria-hidden="true">
          <div className="dt-day small muted">…</div>
          <div className="dt-what small muted">Loading the rest…</div>
        </li>
      )}
    </ol>
  );
}
