// The parts of the tournament runner's setup that a constructed and a sealed event share (#/run): the bots, the event's
// seed, the threads, and all at once or round by round.
import { TOURNEY_BOTS } from '../../../ai/tiers';
import { randomSeed, type SeedChoice } from '../../../lib/eventDraft';
import type { BotLevel } from '../../../lib/tournament';
import { defaultThreads } from '../../../sim/pool';

/** The largest seed a setup link carries (parseRunParams). */
const SEED_LIMIT = 2 ** 31 - 1;

/** What every event is run with, held by the runner page so a run or a change of format keeps it. */
export interface RunChoices {
  bot: BotLevel;
  onBot: (b: BotLevel) => void;
  seed: SeedChoice;
  onSeed: (change: (c: SeedChoice) => SeedChoice) => void;
  threads: number;
  onThreads: (n: number) => void;
}

/** Bots, seed and threads, as fields of one row. */
export function RunFields({ bot, onBot, seed, onSeed, threads, onThreads }: RunChoices) {
  return (
    <>
      <label className="row muted">
        Bots
        <select value={bot} onChange={(e) => onBot(e.target.value as BotLevel)}>
          {TOURNEY_BOTS.map((b) => (
            <option key={b.key} value={b.key} title={b.blurb}>
              {b.label}
            </option>
          ))}
        </select>
      </label>
      <span className="row muted ev-seed-field" role="group" aria-label="Event seed">
        <label className="row" title="Same seed + same setup = the same event">
          Seed
          <input
            type="number"
            min={1}
            max={SEED_LIMIT}
            value={seed.seed}
            onChange={(e) => onSeed((c) => ({ ...c, seed: Math.min(SEED_LIMIT, Math.max(1, Math.floor(+e.target.value) || 1)) }))}
            style={{ width: 96 }}
          />
        </label>
        <button type="button" className="ghost small" title="Pick a new random seed" onClick={() => onSeed((c) => ({ ...c, seed: randomSeed(Math.random, c.seed) }))}>
          <span aria-hidden="true">🎲</span> New seed
        </button>
        <label className="row" title="Use this seed again for the next event too">
          <input type="checkbox" checked={seed.keep} onChange={(e) => onSeed((c) => ({ ...c, keep: e.target.checked }))} /> Keep this seed
        </label>
      </span>
      <label className="row muted" title="Parallel game workers">
        Threads
        <select value={threads} onChange={(e) => onThreads(+e.target.value)}>
          {Array.from({ length: Math.max(8, defaultThreads()) }, (_, i) => i + 1).map((x) => (
            <option key={x}>{x}</option>
          ))}
        </select>
      </label>
    </>
  );
}

/** What the seed does, under the row. */
export function SeedNote({ seed }: { seed: SeedChoice }) {
  return (
    <p className="muted small" style={{ margin: 0 }}>
      {seed.keep
        ? `Seed ${seed.seed} is kept: the next event uses it too (same seed + same setup = the same event). Untick “Keep this seed” for a new one each time.`
        : 'Every new event gets a new random seed. Tick “Keep this seed” to play this one again (same seed + same setup = the same event).'}
    </p>
  );
}

export type RunMode = 'all' | 'rounds';

/** All at once, or a pause after every round. */
export function RunModeField({ mode, onMode, hint = 'Pause after every round to read the standings and set the next pairings' }: { mode: RunMode; onMode: (m: RunMode) => void; hint?: string }) {
  return (
    <div className="row small">
      <span className="muted">Run</span>
      <div className="seg" role="group" aria-label="Run control">
        <button type="button" className={mode === 'all' ? 'on' : ''} aria-pressed={mode === 'all'} onClick={() => onMode('all')}>
          All at once
        </button>
        <button type="button" className={mode === 'rounds' ? 'on' : ''} aria-pressed={mode === 'rounds'} onClick={() => onMode('rounds')} title={hint}>
          Round by round
        </button>
      </div>
    </div>
  );
}
