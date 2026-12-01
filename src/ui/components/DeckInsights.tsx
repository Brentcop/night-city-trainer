import type { CardStat, DeckReport } from '../../analysis/analyze';
import { drawGap, DRAW_GAP_MIN_GAMES, gapIntervalText, gapSide, pointsText, type DrawGap } from '../../lib/rateInterval';
import { Signed, Wr } from './Num';
import { Markdown } from './Markdown';
import { classify, PLAN_TEXT, type ProfileKey } from '../../ai/archetype';
import { allDecks } from '../../lib/browserLibrary';
import { CardMention, MentionText } from './CardMention';

// JSON turns NaN into null, so treat anything non-finite as "no data"
const ok = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x);
const pct = (x: number | null) => (!ok(x) ? '—' : `${Math.round(x * 100)}%`);
const fix1 = (x: number | null | undefined) => (ok(x) ? x.toFixed(1) : '—');

function archOf(name: string) {
  const d = allDecks().find((x) => x.deck.name === name);
  return d ? classify(d.deck.main).arch : null;
}

interface GapRow {
  c: CardStat;
  g: DrawGap | null;
}

/** Cards with their Δ when drawn and its 95% range, or "thin" when a side has too few games for one. */
function GapTable({ title, rows, none }: { title?: string; rows: readonly GapRow[]; none: string }) {
  return (
    <div className="scroll-x">
      {title && <h3>{title}</h3>}
      {rows.length === 0 ? (
        <p className="small muted">{none}</p>
      ) : (
        <table className="small">
          <thead>
            <tr>
              <th>Card</th>
              <th title="Win rate when drawn minus win rate when not drawn, in points; an association">Δ when drawn</th>
              <th title="The range the true gap is in 95 times of 100, given these games alone">95% range</th>
              <th>Avg turn</th>
              <th>Sold</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(({ c, g }) => (
              <tr key={c.id}>
                <td>
                  <CardMention id={c.id}>{c.name}</CardMention>
                </td>
                <td>{gapSide(g) ? <Signed v={c.iwd} /> : <span className="num">{pointsText(c.iwd, 1)}</span>}</td>
                <td className="num">{g ? gapIntervalText(g) : <span title={`Fewer than ${DRAW_GAP_MIN_GAMES} games with or without it: no range`}>thin</span>}</td>
                <td>{fix1(c.avgPlayTurn)}</td>
                <td>{pct(c.soldRate)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

/** The matchup's cards whose gap is above zero beyond its own range (a report from before 2026-12-01 has no ranges: none). */
const clearCards = (cards: DeckReport['matchups'][number]['topCards']) => cards.flatMap((c) => (ok(c.lo) && ok(c.hi) && c.lo > 0 ? [{ ...c, lo: c.lo, hi: c.hi }] : []));

export function DeckInsights({ r, compact }: { r: DeckReport; compact?: boolean }) {
  const myArch = archOf(r.deck);
  // a card is listed as drawn more in wins or in losses only when its gap's 95% range is clear of zero (docs/RANDOMNESS.md §5)
  const rows: GapRow[] = r.cards.filter((c) => ok(c.iwd)).map((c) => ({ c, g: drawGap(c, r.games) }));
  const byGap = [...rows].sort((a, b) => b.c.iwd - a.c.iwd);
  const best = byGap.filter((x) => gapSide(x.g) > 0);
  const worst = byGap.filter((x) => gapSide(x.g) < 0).reverse();
  const unclear = byGap.filter((x) => gapSide(x.g) === 0);
  const measured = rows.filter((x) => x.g).length;
  return (
    <div className="grid">
      <div className="row">
        <span className="stat" title="Telemetry win rate: bot-vs-bot games against the analysed field"><Wr v={r.wr} n={r.games} /></span>
        <span className="muted small">
          telemetry win rate in {r.games} bot games vs the analysed field · <Wr v={r.wrFirst} /> on the play / <Wr v={r.wrSecond} /> on the draw · {fix1(r.avgTurns)} turns avg · overtime {pct(r.overtimeRate)}
          {myArch && <> · plays as <b>{myArch}</b></>}
        </span>
      </div>
      <div>
        <h3>What the data says</h3>
        <Markdown text={r.insights.map((s) => `- ${s}`).join('\n')} />
      </div>
      <div className="grid gap-tables">
        <p className="small muted" style={{ margin: 0 }}>
          “Δ when drawn”: the win rate in games where the card was drawn minus games where it was not, in points, with its 95% range. {best.length + worst.length} of this list’s {measured} cards
          with enough games have a range clear of zero, and of {measured} cards about {Math.max(1, Math.round(0.05 * measured))} would by chance alone. An association, not proof of value: cards are drawn more in
          long games, and the bot sells what looks weak.
        </p>
        <div className="grid cols-2">
          <GapTable title="Drawn more in wins" rows={best.slice(0, compact ? 6 : 12)} none="No card’s range is wholly above zero." />
          <GapTable title="Drawn more in losses" rows={worst.slice(0, compact ? 4 : 8)} none="No card’s range is wholly below zero." />
        </div>
        {!compact && unclear.length > 0 && (
          <details className="small">
            <summary>Cards that cannot be told from zero ({unclear.length})</summary>
            <GapTable rows={unclear} none="" />
          </details>
        )}
      </div>
      {!compact && (
        <div className="scroll-x">
          <h3>Tempo: win rate by Gig position after your Nth turn</h3>
          <table className="small">
            <thead>
              <tr>
                <th>After turn</th>
                <th>Ahead</th>
                <th>Even</th>
                <th>Behind</th>
                <th>Avg Gig diff in wins</th>
                <th>in losses</th>
              </tr>
            </thead>
            <tbody>
              {r.tempo.map((t, i) => (
                <tr key={t.turn}>
                  <td>{t.turn}</td>
                  <td>
                    <Wr v={t.leadWr} n={t.leadN} /> <span className="muted">({t.leadN})</span>
                  </td>
                  <td>
                    <Wr v={t.evenWr} n={t.evenN} /> <span className="muted">({t.evenN})</span>
                  </td>
                  <td>
                    <Wr v={t.behindWr} n={t.behindN} /> <span className="muted">({t.behindN})</span>
                  </td>
                  <td>{fix1(r.diffCurve[i].wins)}</td>
                  <td>{fix1(r.diffCurve[i].losses)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {/* a whole-library run plays a few games a pairing, and the site copy keeps no matchup row under 10 games (scripts/simulate.ts) */}
      {r.matchups.length > 0 && (
      <div className="scroll-x">
        <h3>Matchups &amp; assumed game plan</h3>
        <table className="small">
          <thead>
            <tr>
              <th>Opponent</th>
              <th>Win %</th>
              <th>Play / Draw</th>
              <th>Turns</th>
              <th>Plan</th>
              <th title="Cards drawn more in wins of this matchup: the gap when drawn in points, with a 95% range clear of zero">Cards drawn more in wins here</th>
            </tr>
          </thead>
          <tbody>
            {r.matchups.map((m) => {
              const oa = archOf(m.opp);
              const plan = myArch && oa ? PLAN_TEXT[`${myArch}>${oa}` as ProfileKey] : '';
              return (
                <tr key={m.opp}>
                  <td>
                    {m.opp}
                    {oa && <div className="muted">{oa}</div>}
                  </td>
                  <td>
                    <Wr v={m.wr} n={m.games} strong />
                  </td>
                  <td>
                    <Wr v={m.wrFirst} /> / <Wr v={m.wrSecond} />
                  </td>
                  <td>{fix1(m.avgTurns)}</td>
                  <td style={{ minWidth: 220 }}>
                    <MentionText text={plan} />
                  </td>
                  <td>
                    {clearCards(m.topCards).map((c, k) => (
                      <span key={c.name}>
                        {k > 0 && ', '}
                        <MentionText text={c.name} /> {pointsText(c.iwd)} ({gapIntervalText(c)})
                      </span>
                    ))}
                    {clearCards(m.topCards).length === 0 && <span className="muted">none clear of zero</span>}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      )}
    </div>
  );
}
