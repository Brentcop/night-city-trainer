// The runner's form for a constructed Chooms event: which decks play, how the teams are made, and every seat editable
// (src/lib/teamEvent.ts). Loaded only when the format is picked; it fetches the head-to-head file the captains judge by.
import { useEffect, useMemo, useState } from 'react';
import { RATINGS } from '../../../data/index';
import { leftOutLine } from '../../../lib/distinctLists';
import { loadHidden } from '../../../lib/hiddenDecks';
import type { LibraryDeck } from '../../../lib/library';
import { makeTeams, pairEstimates, prepareChooms, seatProblems, TEAM_BYS, TEAM_FIELDS, TEAM_PLAYERS, teamField, teamName, teamProblems, type EstimateFile, type TeamFieldKey } from '../../../lib/teamEvent';
import { loadEstimates } from '../../teamData';
import { TeamFields, type TeamFormProps } from './TeamFields';
import '../../sealed.css';

const WR = new Map(RATINGS.decks.map((r) => [r.name, r.wrField]));
const strength = (d: LibraryDeck) => WR.get(d.deck.name);
const SEATS = [0, 1, 2] as const;

export default function ConstructedTeamsForm({ pool, onStart, onShare, ...p }: TeamFormProps & { pool: readonly LibraryDeck[] }) {
  const { value, onChange, choices } = p;
  const [h2h, setH2H] = useState<EstimateFile | null | undefined>(undefined);
  useEffect(() => {
    let live = true;
    void loadEstimates().then((f) => live && setH2H(f));
    return () => {
      live = false;
    };
  }, []);
  const byFile = useMemo(() => new Map(pool.map((d) => [d.file, d])), [pool]);
  // a hidden deck is in no field made here, and in a seat's list only where it sits already
  const [hidden] = useState(loadHidden);
  const shown = useMemo(() => pool.filter((d) => !hidden.has(d.file)), [pool, hidden]);
  const field = useMemo(() => (value.field === 'top' ? shown : shown.filter((d) => d.kind === value.field)), [shown, value.field]);
  const picked = useMemo(() => teamField(field, value.teams * TEAM_PLAYERS, strength), [field, value.teams]);
  const seed = choices.seed.seed;
  // the seats as edited (or as a setup link gave them), else as the options make them
  const teams = useMemo<(LibraryDeck | undefined)[][]>(() => {
    const s = value.seats;
    if (s) return Array.from({ length: value.teams }, (_, i) => SEATS.map((k) => byFile.get(s[i * TEAM_PLAYERS + k] ?? '')));
    return makeTeams(picked.decks, value.teams, value.by, seed, strength);
  }, [value.seats, value.teams, value.by, seed, picked, byFile]);
  const files = teams.flatMap((t) => SEATS.map((k) => t[k]?.file ?? ''));
  const basic = teamProblems(value);
  const short = !value.seats && picked.decks.length < value.teams * TEAM_PLAYERS;
  const problems = basic.length
    ? basic
    : short
      ? [`${value.teams} teams need ${value.teams * TEAM_PLAYERS} decks with different lists; this field has ${picked.decks.length}. Take fewer teams, or another field.`]
      : seatProblems(teams);
  const unknown = !problems.length && h2h ? pairEstimates(teams.flat().map((d) => ({ name: d!.deck.name, file: d!.file })), h2h).unknown : undefined;
  const seat = (at: number, file: string) => onChange({ ...value, seats: files.map((f, i) => (i === at ? file : f)) });
  return (
    <TeamFields
      {...p}
      problems={problems}
      ready={h2h !== undefined}
      maxTeams={Math.max(2, Math.floor(shown.length / TEAM_PLAYERS))}
      seedNote={value.by === 'random' && !value.seats ? 'The seed also draws the teams.' : undefined}
      onGo={() => onStart(prepareChooms(value, teams as LibraryDeck[][], { bot: choices.bot, seed, h2h: h2h ?? null }))}
      onLink={() => onShare(value, files)}
    >
      <fieldset className="ev-step">
        <legend>2 · Decks and teams</legend>
        <div className="row small">
          <label className="row muted">
            Decks
            <select value={value.field} onChange={(e) => onChange({ ...value, field: e.target.value as TeamFieldKey, seats: null })}>
              {TEAM_FIELDS.map((f) => (
                <option key={f.key} value={f.key}>
                  {f.label}
                </option>
              ))}
            </select>
          </label>
          <div className="seg" role="group" aria-label="How the teams are made">
            {TEAM_BYS.map((b) => {
              const on = !value.seats && value.by === b.key;
              return (
                <button key={b.key} type="button" className={on ? 'on' : ''} aria-pressed={on} title={b.hint} onClick={() => onChange({ ...value, by: b.key, seats: null })}>
                  {b.label}
                </button>
              );
            })}
            {value.seats && (
              <button type="button" className="on" aria-pressed={true}>
                Set by hand
              </button>
            )}
          </div>
        </div>
        <p className="small muted" style={{ margin: 0 }}>
          Each list plays once in the event; the first of a team is its captain.
          {!value.seats && picked.out.length > 0 && ` The ${picked.decks.length} best rated of ${picked.out.length + picked.decks.length} play.`}
          {!value.seats && picked.sameList.length > 0 && ` ${leftOutLine(picked.sameList)}`}
        </p>
        <ul className="small team-list">
          {teams.map((t, i) => (
            <li key={i}>
              <b>{teamName(i)}:</b> {SEATS.map((k) => t[k]?.deck.name ?? 'no deck').join(' · ')}
            </li>
          ))}
        </ul>
        <details>
          <summary className="small">Change the seats</summary>
          <div className="team-seats">
            {teams.map((t, i) => (
              <div key={i} role="group" aria-label={teamName(i)}>
                <b className="small">{teamName(i)}</b>
                {SEATS.map((k) => (
                  <select key={k} aria-label={`${teamName(i)}, ${k === 0 ? 'captain' : `player ${k + 1}`}`} value={t[k]?.file ?? ''} onChange={(e) => seat(i * TEAM_PLAYERS + k, e.target.value)}>
                    <option value="">No deck</option>
                    {(t[k] && hidden.has(t[k].file) ? [t[k], ...shown] : shown).map((d) => (
                      <option key={d.file} value={d.file}>
                        {d.deck.name}
                      </option>
                    ))}
                  </select>
                ))}
              </div>
            ))}
          </div>
        </details>
        {h2h === null && (
          <p className="small muted" style={{ margin: 0 }}>
            The head-to-head file could not be loaded, so the captains take every game to be even.
          </p>
        )}
        {unknown && unknown.length > 0 && (
          <p className="small muted" style={{ margin: 0 }}>
            Without a rating, taken as average by the captains: {unknown.join(', ')}.
          </p>
        )}
      </fieldset>
    </TeamFields>
  );
}
