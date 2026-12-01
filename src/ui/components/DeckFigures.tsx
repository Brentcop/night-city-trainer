// The deck page's figure blocks, without their panel: the same block is shown in the open (a Section with its stamp line)
// when its data is from the current simulator, and inside the History block when it is older (ROADMAP3 STAT-4).
import { pct } from '../../lib/deckStats';
import { SMALL_SAMPLE, type Finish, type MatchLine, type TournamentRecord } from '../../lib/deckRecord';
import type { RatingRow } from '../../lib/playedRecord';
import { deckLead, leadRange, leadPct } from '../../lib/deckLead';
import { simTier } from '../../lib/simTier';
import { seatTotals } from '../../lib/deckRecord';
import { stampOld, type DataStamp } from '../../lib/dataStamp';
import type { DeckReports, ForgeReport, MatchRec } from '../../data/deckReportsData';
import { ok, profileHref, WrBar } from './DeckStats';
import { StampLine } from './DataStamp';
import { MentionText } from './CardMention';
import { EventFinishes } from './DeckRecord';
import { SimTierBadge } from './TierBadges';

const frac = (w: number, g: number) => (g > 0 ? `${Math.round((100 * w) / g)}%` : '—');
const games = (n: number) => `${n.toLocaleString('en-US')} game${n === 1 ? '' : 's'}`;

export function Section({ title, caption, stamp, flair, children }: { title: string; caption?: React.ReactNode; stamp?: DataStamp | null; flair?: boolean; children: React.ReactNode }) {
  return (
    <div className={`panel ${flair ? 'flair' : ''}`}>
      <h3 className="dp-section-title rule-head">{title}</h3>
      {caption && <p className="dp-caption">{caption}</p>}
      <StampLine s={stamp} />
      {children}
    </div>
  );
}

// ---------------------------------------------------------------- where a block goes

/** One block of figures: its data's stamp decides whether it is shown in the open or under History. */
export interface FigureBlock {
  key: string;
  title: string;
  stamp: DataStamp;
  caption?: React.ReactNode;
  body: React.ReactNode;
}
export const splitBlocks = (blocks: readonly FigureBlock[]): { open: FigureBlock[]; old: FigureBlock[] } => ({
  open: blocks.filter((b) => !stampOld(b.stamp)),
  old: blocks.filter((b) => stampOld(b.stamp)),
});

/** The collapsed block at the end of the page: every older figure, each with its bot, version and date. */
export function HistoryBlock({ blocks }: { blocks: readonly FigureBlock[] }) {
  if (!blocks.length) return null;
  return (
    <details className="panel dp-history">
      <summary>
        <b>History: figures from older simulators ({blocks.length})</b>
      </summary>
      <p className="dp-caption">Played with an earlier version of the game engine or the bots, so they say what was measured then, not how strong the deck is now.</p>
      {blocks.map((b) => (
        <section key={b.key} className="dp-history-item" aria-label={b.title}>
          <h3 className="dp-section-title">{b.title}</h3>
          {b.caption && <p className="dp-caption">{b.caption}</p>}
          <StampLine s={b.stamp} />
          {b.body}
        </section>
      ))}
    </details>
  );
}

// ---------------------------------------------------------------- the blocks

function OppName({ name, file }: { name: string; file?: string }) {
  return file ? <a href={profileHref(file)}>{name}</a> : <>{name}</>;
}

/** Rows of a report (finals, head-to-head runs): raw win rates with their seats. */
export function MatchRows({ rows }: { rows: readonly MatchRec[] }) {
  return (
    <div className="dp-bars">
      {[...rows]
        .sort((a, b) => b.w - a.w)
        .map((r) => (
          <div key={r.opp} className="dp-bar-row">
            <span className="dp-bar-name" title={r.opp}>
              <OppName name={r.opp} file={r.oppFile} />
            </span>
            <WrBar v={r.w} title={`${pct(r.w, 1)} over ${r.g} games`} />
            <span className="dp-bar-val">{pct(r.w)}</span>
            <span className="dp-bar-sub">
              <span className="seat-split">
                <span>{r.g} games</span>
                {r.fg > 0 && (
                  <span>
                    on the play {frac(r.fw, r.fg)} ({r.fw}/{r.fg})
                  </span>
                )}
                {r.sg > 0 && (
                  <span>
                    on the draw {frac(r.sw, r.sg)} ({r.sw}/{r.sg})
                  </span>
                )}
                {ok(r.turns) && <span>{r.turns.toFixed(1)} turns avg</span>}
              </span>
            </span>
          </div>
        ))}
    </div>
  );
}

/** Head-to-head estimates (h2h.json): the shrunk estimate with the pairing's own games and raw rate beside it. */
export function EstimateRows({ rows }: { rows: readonly MatchLine[] }) {
  const v = (r: MatchLine) => r.est ?? r.w;
  return (
    <div className="dp-bars">
      {[...rows]
        .sort((a, b) => v(b) - v(a) || a.opp.localeCompare(b.opp))
        .map((r) => (
          <div key={r.opp} className="dp-bar-row">
            <span className="dp-bar-name" title={r.opp}>
              <OppName name={r.opp} file={r.oppFile} />
            </span>
            <WrBar v={v(r)} title={`${pct(v(r), 1)} estimated`} />
            <span className="dp-bar-val">{pct(v(r))}</span>
            <span className="dp-bar-sub">
              {r.est === undefined ? games(r.g) : `estimate; raw ${pct(r.w)} in ${games(r.g)}`}
              {r.g < SMALL_SAMPLE ? ' (small sample)' : ''}
            </span>
          </div>
        ))}
    </div>
  );
}

export function FinalsBody({ finals }: { finals: NonNullable<DeckReports['finals']> }) {
  const t = seatTotals(finals.rows);
  return (
    <>
      <p className="small">
        <b>{pct(finals.overall, 1)}</b> in {games(finals.games)} against the choom.gg meta archetypes
        {t.fg > 0 && t.sg > 0 && (
          <>
            {' '}
            · on the play {frac(t.fw, t.fg)} ({games(t.fg)}), on the draw {frac(t.sw, t.sg)} ({games(t.sg)})
          </>
        )}
      </p>
      <MatchRows rows={finals.rows} />
    </>
  );
}

export function ReviewBody({ rows }: { rows: readonly { opp: string; oppFile?: string; w: number }[] }) {
  return (
    <div className="dp-bars">
      {rows.map((r) => (
        <div key={r.opp} className="dp-bar-row">
          <span className="dp-bar-name" title={r.opp}>
            <OppName name={r.opp} file={r.oppFile} />
          </span>
          <WrBar v={r.w} />
          <span className="dp-bar-val">{pct(r.w)}</span>
        </div>
      ))}
    </div>
  );
}

export interface SeasonRow {
  season: number;
  games: number;
  wr: number;
  rank: number;
  of: number;
  debut: boolean;
}
export function SeasonsBody({ rows }: { rows: readonly SeasonRow[] }) {
  return (
    <div className="dp-seasons">
      {rows.map((s) => (
        <div key={s.season} className={`dp-season ${s.debut ? 'debut' : ''}`}>
          <div className="spread" style={{ padding: 0 }}>
            <b>Season {s.season}</b>
            <span className="muted small">
              #{s.rank}/{s.of}
            </span>
          </div>
          <div className="dp-tile-val" style={{ fontSize: '1.4rem' }}>
            {pct(s.wr)}
          </div>
          <WrBar v={s.wr} />
          <div className="dp-tile-cap">{s.games} games per pairing</div>
        </div>
      ))}
    </div>
  );
}

const signed = (x: number) => `${x < 0 ? '−' : '+'}${Math.abs(x).toFixed(1)}`;
const VERDICT: Record<ForgeReport['gens'][number]['verdict'], string> = {
  adopted: 'change adopted',
  rejected: 'change rejected on held-out games',
  inconclusive: 'could not tell on held-out games (list kept)',
  kept: 'list kept: no change was put to the held-out test',
};
const OUTCOME = { adopt: 'adopted', reject: 'rejected', inconclusive: 'could not tell' } as const;

/** Forge runs: each generation's held-out tests. The screening figures that chose them read high and are not shown. */
export function ForgeBody({ forge }: { forge: ForgeReport }) {
  return (
    <div className="dp-forge">
      {forge.gens.map((g) => (
        <div key={g.gen} className={`dp-forge-gen ${g.verdict}`}>
          <b>Generation {g.gen}</b> · <b className={g.verdict === 'adopted' ? 'dp-pos' : g.verdict === 'rejected' ? 'dp-neg' : ''}>{VERDICT[g.verdict]}</b>
          {g.tests.length > 0 && (
            <ul className="small">
              {g.tests.map((t) => (
                <li key={t.label}>
                  <MentionText text={t.label} /> —{' '}
                  {t.gain ? (
                    <>
                      <span className={t.gain.mean >= 0 ? 'dp-pos' : 'dp-neg'}>{signed(t.gain.mean)} pts</span> [{signed(t.gain.lower)}, {signed(t.gain.upper)}] over {games(t.games)}
                    </>
                  ) : (
                    <>
                      {ok(t.base) && ok(t.cand) ? `${t.base.toFixed(1)}% before, ${t.cand.toFixed(1)}% with it` : 'held-out'} over {games(t.games)}
                    </>
                  )}{' '}
                  held out: {OUTCOME[t.outcome]}
                </li>
              ))}
            </ul>
          )}
        </div>
      ))}
    </div>
  );
}

export function OptimizerBody({ rows }: { rows: NonNullable<DeckReports['optimize']> }) {
  return (
    <div className="grid cols-2">
      {rows.map((o) => (
        <div key={o.vs}>
          <div className="zone-label">
            vs {o.vs} · baseline {ok(o.baseline) ? `${o.baseline.toFixed(1)}%` : '—'}
          </div>
          <table className="small">
            <tbody>
              {o.rows.slice(0, 5).map((r) => (
                <tr key={r.change}>
                  <td>
                    <MentionText text={r.change} />
                  </td>
                  <td className={r.delta >= 0 ? 'dp-pos' : 'dp-neg'} style={{ whiteSpace: 'nowrap', fontWeight: 600 }}>
                    {r.delta >= 0 ? '+' : ''}
                    {r.delta.toFixed(1)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ))}
    </div>
  );
}

/** A power rating fitted on an older simulator. */
export function OldRatingBody({ t, row }: { t: TournamentRecord; row: RatingRow }) {
  const lead = deckLead(row, { decks: [] });
  return (
    <p className="small">
      {lead && (
        <>
          <b>{leadPct(lead.v)}</b> expected vs the library as it was (90% range {leadRange(lead)}), <SimTierBadge tier={simTier(row)} /> #{t.rank} of {t.of}, in {games(t.games)}
        </>
      )}
      {t.wr !== null && (
        <>
          {' '}
          · Swiss {pct(t.wr)} in {games(t.won + t.lost)}
        </>
      )}
      {t.titles > 0 && ` · ${t.titles} title${t.titles === 1 ? '' : 's'}`}
      {t.top8 > 0 && ` · top 8 in ${t.top8} of ${t.events} events`}
    </p>
  );
}

export const FinishesBody = ({ finishes }: { finishes: readonly Finish[] }) => (
  <div className="rec-finishes">
    <EventFinishes finishes={finishes} />
  </div>
);
