// The tournament runner's form for a sealed event (#/run, feature `sealedEvents`): the format's players, rounds, series and
// top cut, the shared bots / seed / threads fields, and Start, which opens the packs and builds the decks
// (src/lib/sealedEvent.ts) and hands them to the runner. Loaded only when a sealed format is picked: the packs, the deck
// builder and its weights come with it. The options live in the page, so they survive a run.
import { SEALED_LIMITS, SEALED_TOPS, playerName, prepareSealed, sealedNotes, sealedProblems, type PreparedSealed, type SealedSetup } from '../../../lib/sealedEvent';
import { planText } from '../../../lib/eventDraft';
import { PLAY_FORMATS } from '../../../lib/playFormat';
import { RunFields, RunModeField, SeedNote, type RunChoices, type RunMode } from '../tourney/RunFields';

export default function SealedSetupForm({
  value,
  onChange,
  choices,
  mode,
  onMode,
  measured,
  onStart,
  onShare,
  shared,
}: {
  value: SealedSetup;
  onChange: (s: SealedSetup) => void;
  choices: RunChoices;
  mode: RunMode;
  onMode: (m: RunMode) => void;
  /** games per second per thread of the last run like this one */
  measured: number | null;
  onStart: (p: PreparedSealed) => void;
  onShare: (s: SealedSetup) => void;
  /** what copying the link said */
  shared: string;
}) {
  const set = (o: Partial<SealedSetup>) => onChange({ ...value, ...o });
  const problems = sealedProblems(value);
  const { bot, seed, threads } = choices;
  const setup = { format: 'swiss' as const, entrants: Array.from({ length: value.players }, (_, i) => ({ name: playerName(i) })), bestOf: value.bestOf, rounds: value.rounds, top: value.top };
  return (
    <div className="panel grid ev-setup">
      <h2 style={{ margin: 0 }}>Set up the event</h2>
      <p className="small" style={{ margin: 0 }}>
        {PLAY_FORMATS[value.format].line} All players are bots: a deck builder builds each deck from that player’s packs, and the bots play it. The result counts for no rating, record or other statistic of constructed decks.
      </p>
      <fieldset className="ev-step">
        <legend>1 · Players and rounds</legend>
        <div className="row small">
          <label className="row muted">
            Players
            <input
              type="number"
              min={SEALED_LIMITS.minPlayers}
              max={SEALED_LIMITS.maxPlayers}
              value={value.players}
              style={{ width: 64 }}
              onChange={(e) => set({ players: Math.min(SEALED_LIMITS.maxPlayers, Math.max(1, Math.floor(+e.target.value) || 1)) })}
            />
          </label>
          <label className="row muted">
            Swiss rounds
            <select value={value.rounds} onChange={(e) => set({ rounds: +e.target.value })}>
              {Array.from({ length: SEALED_LIMITS.maxRounds }, (_, i) => i + 1).map((x) => (
                <option key={x} value={x}>
                  {x}
                </option>
              ))}
            </select>
          </label>
          <label className="row muted">
            Best of
            <select value={value.bestOf} onChange={(e) => set({ bestOf: e.target.value === '1' ? 1 : 3 })}>
              <option value={1}>Bo1</option>
              <option value={3}>Bo3</option>
            </select>
          </label>
          <label className="row muted">
            Top cut
            <select value={value.top} onChange={(e) => set({ top: +e.target.value })}>
              {SEALED_TOPS.map((x) => (
                <option key={x} value={x}>
                  {x ? `Top ${x}` : 'None'}
                </option>
              ))}
            </select>
          </label>
        </div>
        {sealedNotes(value).map((n) => (
          <p key={n} className="small muted" style={{ margin: 0 }}>
            {n}
          </p>
        ))}
        <p className="small muted" style={{ margin: 0 }}>
          The stores’ events are usually three rounds. A best-of-three match is played with one deck: no cards are changed between games.
        </p>
      </fieldset>
      <fieldset className="ev-step">
        <legend>2 · Bots and seed</legend>
        <div className="row small">
          <RunFields {...choices} />
        </div>
        <SeedNote seed={seed} />
        <p className="small muted" style={{ margin: 0 }}>
          The seed also decides what is in every pack.
        </p>
      </fieldset>
      <fieldset className="ev-step">
        <legend>3 · The plan</legend>
        <RunModeField mode={mode} onMode={onMode} hint="Pause after every round to read the standings" />
        {problems.length > 0 && (
          <ul className="ev-problems small" aria-live="polite">
            {problems.map((p) => (
              <li key={p}>⚠ {p}</li>
            ))}
          </ul>
        )}
        <p className="small" role="status" aria-live="polite" style={{ margin: 0 }}>
          {problems.length ? '' : planText(setup, bot, threads, measured)}
        </p>
        <div className="row">
          <button className="primary" disabled={problems.length > 0} onClick={() => onStart(prepareSealed({ ...value, bot, seed: seed.seed }))}>
            ▶ Start {mode === 'rounds' ? 'round 1' : 'the event'}
          </button>
          <button onClick={() => onShare(value)} disabled={problems.length > 0}>
            Copy setup link
          </button>
          {shared && <span className="muted small">{shared}</span>}
        </div>
      </fieldset>
    </div>
  );
}
