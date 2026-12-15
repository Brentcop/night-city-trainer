import { lazy, Suspense, useState } from 'react';
import { ANALYSIS_SUMMARY } from '../../data/analysisData';
import { useTelemetryReport } from '../useTelemetryReport';
import { DeckInsights } from '../components/DeckInsights';
import { allDecks } from '../../lib/browserLibrary';
import { LegendStrip, OriginBadge } from '../components/DeckIdentity';
import { CURRENT_SIM_VERSION, isHistorical } from '../../lib/playedRecord';

// the Decisions and Synergies views and their reports (public/data/decisions.json, synergies.json) load only when opened
const DecisionStats = lazy(() => import('../components/DecisionStats').then((m) => ({ default: m.DecisionStats })));
const SynergyStats = lazy(() => import('../components/SynergyStats').then((m) => ({ default: m.SynergyStats })));
const VIEWS = ['draws', 'decisions', 'synergies'] as const;
type View = (typeof VIEWS)[number];

function ViewSwitch({ view, onChange }: { view: View; onChange: (v: View) => void }) {
  return (
    <div className="seg" role="group" aria-label="Statistics shown">
      <button type="button" className={view === 'draws' ? 'on' : ''} aria-pressed={view === 'draws'} onClick={() => onChange('draws')}>
        Draws &amp; games
      </button>
      <button type="button" className={view === 'decisions' ? 'on' : ''} aria-pressed={view === 'decisions'} onClick={() => onChange('decisions')}>
        Decisions
      </button>
      <button type="button" className={view === 'synergies' ? 'on' : ''} aria-pressed={view === 'synergies'} onClick={() => onChange('synergies')}>
        Synergies
      </button>
    </div>
  );
}

/** `initial`: a deck name (`?d=`); `view`: the view to open (`?v=decisions` or `synergies`, the site search's links). */
export function InsightsPage({ initial, view: initialView }: { initial?: string; view?: string }) {
  const A = ANALYSIS_SUMMARY;
  const [sel, setSel] = useState(A.decks.find((d) => d.deck === initial)?.deck ?? A.decks[0]?.deck);
  const [view, setView] = useState<View>(VIEWS.find((v) => v === initialView) ?? 'draws');
  const r = A.decks.find((d) => d.deck === sel);
  const full = useTelemetryReport(r?.deck);
  if (!A.decks.length)
    return (
      <div className="grid">
        <div className="empty-state">
          <h1>Card stats</h1>
          <p>
            No telemetry yet. Run <code>npm run sim -- analyze --field all</code>, or use the Matchup Lab with "collect telemetry".
          </p>
        </div>
        <ViewSwitch view={view} onChange={setView} />
        {view === 'decisions' && (
          <Suspense fallback={<p className="muted">Loading…</p>}>
            <DecisionStats />
          </Suspense>
        )}
        {view === 'synergies' && (
          <Suspense fallback={<p className="muted">Loading…</p>}>
            <SynergyStats />
          </Suspense>
        )}
      </div>
    );
  return (
    <div className="sidebar-layout">
      <div className="panel">
        <h3 style={{ marginTop: 0 }}>Decks</h3>
        <div className="small muted">
          {A.decks.reduce((a, d) => a + d.games, 0) / 2} games · {A.bot} bot · {A.date.slice(0, 10)}
          {isHistorical(A.manifest?.simVersion) && (
            <>
              {' '}
              <span className="tag ratings-caveat" title={`Recorded on simulator v${A.manifest?.simVersion}, before the current v${CURRENT_SIM_VERSION}: historical`}>
                older sim · v{A.manifest?.simVersion}
              </span>
            </>
          )}
        </div>
        {A.decks.map((d) => (
          <button key={d.deck} type="button" className="side-item" aria-current={d.deck === sel ? 'true' : undefined} onClick={() => setSel(d.deck)}>
            <span className="spread">
              <span>{d.deck.slice(0, 34)}</span>
              <b title="Telemetry win rate">{Math.round(d.wr * 100)}%</b>
            </span>
          </button>
        ))}
      </div>
      <div className="panel flair">
        {(() => {
          const d = allDecks().find((x) => x.deck.name === r?.deck);
          return d ? (
            <div style={{ margin: '-14px -16px 10px' }}>
              <LegendStrip legends={d.deck.legends} height={120} />
            </div>
          ) : null;
        })()}
        <div className="spread">
          <h1 style={{ margin: 0 }}>{r?.deck}</h1>
          {(() => {
            const d = allDecks().find((x) => x.deck.name === r?.deck);
            return d ? (
              <div className="row">
                <OriginBadge deck={d} full />
                <a className="btn primary" href={`#/deck?d=${encodeURIComponent(d.file)}`}>
                  Deck profile →
                </a>
              </div>
            ) : null;
          })()}
        </div>
        <ViewSwitch view={view} onChange={setView} />
        {view === 'decisions' ? (
          <Suspense fallback={<p className="muted">Loading…</p>}>
            <DecisionStats deck={r?.deck} listId={r?.id} />
          </Suspense>
        ) : view === 'synergies' ? (
          <Suspense fallback={<p className="muted">Loading…</p>}>
            <SynergyStats deck={r?.deck} listId={r?.id} />
          </Suspense>
        ) : (
          <>
            <details className="small insights-how">
              <summary>ⓘ What “Δ when drawn” means</summary>
              <p className="muted">
                Bot-vs-bot telemetry. "Δ when drawn" compares the win rate in games where the card was drawn with games where it was not (like 17lands' IWD).
                It is an association, not a card's value, and each gap has a 95% range: a card is listed as drawn more in wins or losses only when its range is
                clear of zero.
              </p>
            </details>
            {full ? <DeckInsights r={full} /> : r ? <p className="muted">Loading {r.deck}…</p> : null}
          </>
        )}
      </div>
    </div>
  );
}
