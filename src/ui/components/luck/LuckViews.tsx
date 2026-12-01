// The luck panels' tables and sentences, with the numbers handed in (src/lib/luck.ts, words in src/lib/luckWords.ts). The
// panels that load and compute them are DeckLuckPanel.tsx and EventLuckPanel.tsx.
import type { DeckLuck, EventLuck, FieldChances, FinishLuck } from '../../../lib/luck';
import { chancesWords, chanceText, favouredWords, finishWords, KIND_WORDS, surpriseWords, swingText } from '../../../lib/luckWords';
import { ordinal } from '../../../lib/playedRecord';

type Left = readonly { id: number | string; why: string }[];

function DeckName({ name, href }: { name: string; href?: (name: string) => string | undefined }) {
  const to = href?.(name);
  return to ? <a href={to}>{name}</a> : <>{name}</>;
}

/** How often the stronger deck loses: this deck's pairings as the favourite, and three typical opponents. */
export function DeckLuckTable({ name, luck, href }: { name: string; luck: DeckLuck; href?: (name: string) => string | undefined }) {
  return (
    <>
      <p className="small">{favouredWords(name, luck)}</p>
      <div className="scroll-x">
        <table className="small luck-table">
          <thead>
            <tr>
              <th>Against</th>
              <th title="This deck’s chance to win one game, the seat a coin flip">Wins a game</th>
              <th title="This deck’s chance to win a best of three, the loser going first next">Wins best of 3</th>
              <th title="How often the stronger of the two decks loses: one game, and a best of three">Stronger deck loses (game / best of 3)</th>
            </tr>
          </thead>
          <tbody>
            {luck.rows.map((r) => (
              <tr key={r.k}>
                <td>
                  <DeckName name={r.name} href={href} />
                  <div className="muted">
                    {KIND_WORDS[r.kind]}, rated #{r.rank} of {luck.of}
                  </div>
                </td>
                <td className="num">{chanceText(r.win.game)}</td>
                <td className="num">{chanceText(r.win.match)}</td>
                <td className="num">
                  {chanceText(r.loses.game)} / {chanceText(r.loses.match)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

/** A deck's finishes against what chance alone gives a deck of its rating. */
export function FinishLuckView({ name, f, chances, without, left }: { name: string; f: FinishLuck; chances: Pick<FieldChances, 'trials' | 'seed'>; without: readonly (number | string)[]; left: Left }) {
  const n = f.events.length;
  return (
    <>
      <div className="scroll-x">
        <table className="small luck-table">
          <thead>
            <tr>
              <th>
                {n} recorded event{n === 1 ? '' : 's'} ({f.events.map((x) => `#${x}`).join(', ')})
              </th>
              <th>Recorded</th>
              <th title="The average of the simulated events, and where the number lands 9 times out of 10">Chance alone</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Titles</td>
              <td className="num">{f.actual.titles}</td>
              <td className="num">{swingText(f.titles)}</td>
            </tr>
            <tr>
              <td>Top {f.top}s</td>
              <td className="num">{f.actual.cuts}</td>
              <td className="num">{swingText(f.cuts)}</td>
            </tr>
            <tr>
              <td>Average Swiss place</td>
              <td className="num">{f.actual.place.toFixed(1)}</td>
              <td className="num">{swingText(f.place)}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p className="small">{finishWords(name, f)}</p>
      <p className="small muted">{chancesWords(chances, without)}</p>
      <LeftOut left={left} />
    </>
  );
}

export function LeftOut({ left }: { left: Left }) {
  if (!left.length) return null;
  return <p className="small muted">Not compared: {left.map((x) => `event ${x.id} (${x.why})`).join('; ')}.</p>;
}

/** An event's champion and top cut against the chances they had. */
export function EventLuckView({ e, chances, without, href }: { e: EventLuck; chances: Pick<FieldChances, 'trials' | 'seed'>; without: readonly (number | string)[]; href?: (name: string) => string | undefined }) {
  return (
    <>
      <p className="small">{surpriseWords(e)}</p>
      <div className="scroll-x">
        <table className="small luck-table">
          <thead>
            <tr>
              <th>The top {e.top}</th>
              <th title="Its place in the Swiss rounds">Swiss</th>
              <th title={`The chance it had before the event to make the top ${e.top}`}>Chance of top {e.top}</th>
              <th title="The chance it had before the event to win it">Chance to win</th>
            </tr>
          </thead>
          <tbody>
            {e.rows.map((r) => (
              <tr key={r.name}>
                <td>
                  {r.champion && <span title="Champion">🏆 </span>}
                  <DeckName name={r.name} href={href} />
                </td>
                <td className="num">{ordinal(r.place)}</td>
                <td className="num">{chanceText(r.cut)}</td>
                <td className="num">{chanceText(r.title)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="small muted">{chancesWords(chances, without)}</p>
    </>
  );
}

/** A button that runs the simulated events, and its busy state. */
export function RunButton({ busy, progress, children, onClick }: { busy: boolean; progress: number; children: React.ReactNode; onClick: () => void }) {
  return (
    <p className="row">
      <button type="button" disabled={busy} onClick={onClick}>
        {children}
      </button>
      <span className="small muted" role="status">
        {busy ? `Playing the events… ${Math.round(100 * progress)}%` : ''}
      </span>
    </p>
  );
}
