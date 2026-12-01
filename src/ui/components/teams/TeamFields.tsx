// What the two team forms of the tournament runner share (#/run, feature `teamEvents`): the event's size, the bots, seed and
// threads, the plan and Start. The options live in the page, so they survive a run.
import type { ReactNode } from 'react';
import { MATCH_WORDS, TEAM_LIMITS, TEAM_TOPS, teamGamesPlanned, teamNotes, type TeamDraft } from '../../../lib/teamRecord';
import { durationText, estimateSeconds } from '../../../lib/eventDraft';
import { PLAY_FORMATS } from '../../../lib/playFormat';
import { RunFields, RunModeField, SeedNote, type RunChoices, type RunMode } from '../tourney/RunFields';
import type { PreparedTeams } from '../../../lib/teamEvent';

export interface TeamFormProps {
  value: TeamDraft;
  onChange: (d: TeamDraft) => void;
  choices: RunChoices;
  mode: RunMode;
  onMode: (m: RunMode) => void;
  /** games per second per thread of the last run like this one */
  measured: number | null;
  onStart: (p: PreparedTeams) => void;
  /** copy the setup link; constructed teams' deck files in order */
  onShare: (d: TeamDraft, seats: string[] | null) => void;
  /** what copying the link said */
  shared: string;
}

export function TeamFields({
  value,
  onChange,
  choices,
  mode,
  onMode,
  measured,
  problems,
  ready = true,
  onGo,
  onLink,
  shared,
  maxTeams = TEAM_LIMITS.maxTeams,
  seedNote,
  children,
}: Omit<TeamFormProps, 'onStart' | 'onShare'> & {
  problems: readonly string[];
  /** false while something Start needs is loading */
  ready?: boolean;
  onGo: () => void;
  onLink: () => void;
  maxTeams?: number;
  /** what else the seed decides */
  seedNote?: string;
  /** the teams' own step (constructed) */
  children?: ReactNode;
}) {
  const set = (o: Partial<TeamDraft>) => onChange({ ...value, ...o });
  const { bot, seed, threads } = choices;
  const plan = teamGamesPlanned(value);
  return (
    <div className="panel grid ev-setup">
      <h2 style={{ margin: 0 }}>Set up the event</h2>
      <p className="small" style={{ margin: 0 }}>
        {PLAY_FORMATS[value.format].line} All players are bots. The result counts for no rating, record or other statistic of constructed decks.
      </p>
      <fieldset className="ev-step">
        <legend>1 · Teams and rounds</legend>
        <div className="row small">
          <label className="row muted">
            Teams
            <input
              type="number"
              min={TEAM_LIMITS.minTeams}
              max={maxTeams}
              value={value.teams}
              style={{ width: 64 }}
              onChange={(e) => set({ teams: Math.min(TEAM_LIMITS.maxTeams, Math.max(1, Math.floor(+e.target.value) || 1)), seats: null })}
            />
          </label>
          <label className="row muted">
            Swiss rounds
            <select value={value.rounds} onChange={(e) => set({ rounds: +e.target.value })}>
              {Array.from({ length: TEAM_LIMITS.maxRounds }, (_, i) => i + 1).map((x) => (
                <option key={x} value={x}>
                  {x}
                </option>
              ))}
            </select>
          </label>
          <label className="row muted">
            Top cut
            <select value={value.top} onChange={(e) => set({ top: +e.target.value })}>
              {TEAM_TOPS.map((x) => (
                <option key={x} value={x}>
                  {x ? `Top ${x}` : 'None'}
                </option>
              ))}
            </select>
          </label>
        </div>
        {teamNotes(value).map((n) => (
          <p key={n} className="small muted" style={{ margin: 0 }}>
            {n}
          </p>
        ))}
        <p className="small muted" style={{ margin: 0 }}>
          A match is {MATCH_WORDS}, all of them played. A coin flip says which captain picks first: one pairing of the nine, then the other captain one of the four left (our reading of “take turns”). No cards are changed before a game.
        </p>
      </fieldset>
      {children}
      <fieldset className="ev-step">
        <legend>{children ? 3 : 2} · Bots and seed</legend>
        <div className="row small">
          <RunFields {...choices} />
        </div>
        <SeedNote seed={seed} />
        {seedNote && (
          <p className="small muted" style={{ margin: 0 }}>
            {seedNote}
          </p>
        )}
      </fieldset>
      <fieldset className="ev-step">
        <legend>{children ? 4 : 3} · The plan</legend>
        <RunModeField mode={mode} onMode={onMode} hint="Pause after every round to read the standings" />
        {problems.length > 0 && (
          <ul className="ev-problems small" aria-live="polite">
            {problems.map((p) => (
              <li key={p}>⚠ {p}</li>
            ))}
          </ul>
        )}
        <p className="small" role="status" aria-live="polite" style={{ margin: 0 }}>
          {problems.length
            ? ''
            : `This event plays ${plan.matches} ${plan.matches === 1 ? 'match' : 'matches'}: ${plan.games} games, ${durationText(estimateSeconds(plan.games, bot, threads, measured))} on ${threads} thread${threads === 1 ? '' : 's'}${measured ? ' at the pace of your last run' : ''}.${ready ? '' : ' Loading the estimates the captains judge by…'}`}
        </p>
        <div className="row">
          <button className="primary" disabled={problems.length > 0 || !ready} onClick={onGo}>
            ▶ Start {mode === 'rounds' ? 'round 1' : 'the event'}
          </button>
          <button onClick={onLink} disabled={problems.length > 0}>
            Copy setup link
          </button>
          {shared && <span className="muted small">{shared}</span>}
        </div>
      </fieldset>
    </div>
  );
}
