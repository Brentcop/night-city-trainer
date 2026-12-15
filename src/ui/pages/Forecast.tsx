// Regionals forecast (#/forecast, Tournaments → Regionals forecast; feature `forecast`, on by default since 2026-11-18; docs/FORECAST.md):
// each deck's chance to make a top cut of a Swiss tournament of N players drawn from a field you choose (one day, or the
// regional two-day format with its published presets: src/lib/twoDay.ts), with 90%
// ranges from the ratings' uncertainty, and the opponents that decide it. The engine is src/lib/forecast.ts (pure); it
// runs here in slices of a few tens of milliseconds between paints, so the page stays responsive and can be stopped.
// The ratings come from public/data/h2h.json (fetched when the page opens), the same file the command line reads
// (scripts/forecast.ts), so the same settings and seed give the same numbers.
import { useEffect, useMemo, useRef, useState } from 'react';
import '../forecast.css';
import { PageHead } from '../components/PageHead';
import { BUILTIN } from '../../lib/browserLibrary';
import { CURRENT_SIM_VERSION } from '../../lib/playedRecord';
import { defaultRounds, defaultTrials, FORECAST_DEFAULTS, ForecastRun, modelFromH2HFile, PEOPLE_SCALES, peopleFigures, peopleOption, TOP64, TOP64_PLAYERS, totalRounds, tournamentOf, type DeckForecast, type ForecastModel, type ForecastOptions, type ForecastResult, type ForecastTournament, type H2HForecastFile, type PeopleDeck } from '../../lib/forecast';
import { FOR_PEOPLE_FORECAST_WORDS, FOR_PEOPLE_LABEL, forPeopleShort } from '../../lib/forPeople';
import { FieldError, fieldText, outsideField, uniformField, userField, type ForecastFieldInput } from '../../lib/forecastField';
import { decidesNote, decidesWords, FORECAST_WORDS, forecastVersionNote, pct, presetOf, rangeText, runWords, sourceWords, tournamentWords, twoDayForecastWords, widthWords } from '../../lib/forecastWords';
import { dayTwoProblems, REGIONAL_PRESETS, type RegionalPreset } from '../../lib/twoDay';
import { OUTSIDE_META } from '../../data/outsideMetaData';
import { sourceTitle } from '../../lib/outsideMeta';
import { useFeature } from '../useSiteConfig';

/** How many parameter draws and tournaments a run takes. Standard is the command line's default. */
export const PRECISION = {
  quick: { draws: 40, trials: 150, label: 'Quick (40 draws × 150 tournaments)' },
  standard: { draws: FORECAST_DEFAULTS.draws, trials: FORECAST_DEFAULTS.trials, label: `Standard (${FORECAST_DEFAULTS.draws} × ${FORECAST_DEFAULTS.trials}, as the command line)` },
  fine: { draws: 200, trials: 600, label: 'Fine (200 × 600, about 8 times as long)' },
} as const;
type Precision = keyof typeof PRECISION;
/** A precision's name for this tournament: a large two-day event plays fewer tournaments a draw (`defaultTrials`). */
export const precisionLabel = (k: Precision, t: Pick<ForecastTournament, 'players' | 'day2'>): string => {
  const p = PRECISION[k];
  const trials = defaultTrials(t, p.trials);
  return trials === p.trials ? p.label : `${k === 'quick' ? 'Quick' : k === 'standard' ? 'Standard' : 'Fine'} (${p.draws} × ${trials}${k === 'standard' ? ', as the command line' : ''})`;
};
const CUTS = [2, 4, 8, 16, 32, 64, 128] as const;

let h2hFile: Promise<H2HForecastFile | null> | null = null;
function loadH2H(): Promise<H2HForecastFile | null> {
  h2hFile ??= fetch(`${import.meta.env.BASE_URL}data/h2h.json`)
    .then((r) => (r.ok ? (r.json() as Promise<H2HForecastFile>) : null))
    .then((f) => (f && Array.isArray(f.decks) && Array.isArray(f.pairs) && f.model ? f : null))
    .catch(() => null);
  return h2hFile;
}

type RunState =
  | { status: 'idle' }
  | { status: 'running'; done: number; total: number; progress: number; field: ForecastFieldInput }
  | { status: 'done' | 'stopped'; result: ForecastResult | null; field: ForecastFieldInput }
  | { status: 'error'; message: string; problems: string[] };

/** The "for people" runs of the forecast shown (three more runs, played only when asked: src/lib/forecast.ts PEOPLE_SCALES). */
type PeopleState = { status: 'idle' } | { status: 'running'; progress: number } | { status: 'stopped' } | { status: 'done'; figures: Map<string, PeopleDeck> };

/** What the last forecast was run with, so its "for people" runs play the same tournaments, and how long it took. */
interface LastRun {
  weights: readonly number[];
  t: ForecastTournament;
  opts: ForecastOptions;
  secs: number;
}

/** The button's cost line: three more runs of the same forecast. */
export const peopleCostWords = (secs: number | null) =>
  `Three more runs of this forecast (at a third, a fifth and three fifths of the bots’ edges), so about three times as long as it took${secs !== null && secs >= 1 ? ` (about ${Math.max(1, Math.round(3 * secs))} s here)` : ''}.`;

export function ForecastPage() {
  const [file, setFile] = useState<H2HForecastFile | null | undefined>(undefined);
  useEffect(() => {
    let live = true;
    void loadH2H().then((f) => live && setFile(f));
    return () => {
      live = false;
    };
  }, []);
  const model = useMemo(() => {
    if (!file) return null;
    try {
      return modelFromH2HFile(file);
    } catch {
      return null;
    }
  }, [file]);
  const versionNote = model ? forecastVersionNote(model.source, CURRENT_SIM_VERSION) : null;
  return (
    <div className="grid forecast-page">
      <PageHead
        kicker="Tournaments"
        title="Regionals forecast"
        more={
          <>
            <b>{FORECAST_WORDS.what}</b> For a tournament you describe and a field you choose, each deck’s chance to make the top cut, with a 90% range, and the opponents that decide it.
            Nothing here is a measured picture of what people play: the field is yours to set, and the page always says which one it used.
            {versionNote && <> {versionNote}</>}
          </>
        }
      >
        Each deck’s chance to make the top cut, in a field you set.{' '}
        <span className="tag ratings-caveat" title={FORECAST_WORDS.what}>
          not human results
        </span>
        {versionNote && model && (
          <>
            {' '}
            <span className="tag ratings-caveat forecast-version" title={versionNote}>
              older sim · v{model.source.simVersion ?? '?'}
            </span>
          </>
        )}
      </PageHead>
      {file === undefined ? (
        <p className="muted" aria-live="polite">
          Loading the ratings…
        </p>
      ) : !model ? (
        <div className="panel">
          <h2>No ratings to forecast from</h2>
          <p className="muted">The head-to-head file (data/h2h.json) did not load or has no model block, so there is nothing to forecast from.</p>
        </div>
      ) : (
        <ForecastTool model={model} />
      )}
    </div>
  );
}

function ForecastTool({ model }: { model: ForecastModel }) {
  const [format, setFormat] = useState<'one' | 'two'>('one');
  const [day2Points, setDay2Points] = useState('');
  const [day2Rounds, setDay2Rounds] = useState('');
  const [players, setPlayers] = useState('128');
  const [rounds, setRounds] = useState('');
  const [bestOf, setBestOf] = useState<1 | 3>(3);
  const [top, setTop] = useState(8);
  const [kind, setKind] = useState<'uniform' | 'user' | 'outside'>('uniform');
  const [text, setText] = useState('');
  const outsideOn = useFeature('outsideMeta'); // the owner's switch for the other sites' figures hides their field here too
  const sources = outsideOn ? OUTSIDE_META?.sources ?? [] : [];
  const [sourceId, setSourceId] = useState(sources[0]?.id ?? '');
  const [precision, setPrecision] = useState<Precision>('standard');
  const [seed, setSeed] = useState(String(FORECAST_DEFAULTS.seed));
  const [state, setState] = useState<RunState>({ status: 'idle' });
  const peopleOn = useFeature('forPeople');
  const [people, setPeople] = useState<PeopleState>({ status: 'idle' });
  const last = useRef<LastRun | null>(null);
  const stopRef = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(
    () => () => {
      stopRef.current = true;
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );
  const n = Math.floor(Number(players));
  const two = format === 'two';
  const maxPlayers = two ? 4096 : 1024;
  const playersOk = Number.isFinite(n) && n >= 8 && n <= maxPlayers;
  const autoRounds = playersOk && !two ? defaultRounds(n) : null;
  const roundsN = rounds.trim() ? Math.floor(Number(rounds)) : autoRounds;
  const roundsOk = roundsN !== null && Number.isFinite(roundsN) && roundsN >= 1 && roundsN <= 20;
  const day2 = two ? { minPoints: Math.floor(Number(day2Points)), rounds: Math.floor(Number(day2Rounds)) } : undefined;
  const day2Problems = day2
    ? [...dayTwoProblems(day2, roundsOk ? roundsN : undefined), ...(roundsOk && day2.rounds >= 1 && totalRounds({ rounds: roundsN, day2 }) > 20 ? ['the two days together can have at most 20 Swiss rounds'] : [])]
    : [];
  const applyPreset = (p: RegionalPreset) => {
    setPlayers(String(p.players));
    setRounds(String(p.rounds));
    setDay2Points(String(p.day2.minPoints));
    setDay2Rounds(String(p.day2.rounds));
    setTop(p.top);
    setBestOf(p.bestOf as 1 | 3);
  };
  const chooseFormat = (f: 'one' | 'two') => {
    if (f === format) return;
    setFormat(f);
    if (f === 'two') applyPreset(REGIONAL_PRESETS[0]!);
    else {
      // back to the one-day defaults: a regional's numbers mean nothing there
      setPlayers('128');
      setRounds('');
      setTop(8);
    }
  };
  /** the published preset the numbers are, if any */
  const preset = two && playersOk && roundsOk && day2 ? presetOf({ players: n, rounds: roundsN, bestOf, top, playCut: true, day2 }) : null;
  const seedN = Math.floor(Number(seed));
  const seedOk = seed.trim() !== '' && Number.isFinite(seedN) && seedN >= 0;
  const running = state.status === 'running' || people.status === 'running';
  const formOk = playersOk && roundsOk && seedOk && day2Problems.length === 0;

  const start = () => {
    let field: ForecastFieldInput;
    try {
      field =
        kind === 'uniform'
          ? uniformField(model.names)
          : kind === 'user'
            ? userField(model.names, text)
            : outsideField(
                model.names,
                BUILTIN,
                sources.find((s) => s.id === sourceId) ?? sources[0]!,
              );
    } catch (e) {
      setState({ status: 'error', message: e instanceof Error ? e.message : String(e), problems: e instanceof FieldError ? e.problems : [] });
      return;
    }
    const t = tournamentOf({ players: n, rounds: roundsN ?? undefined, bestOf, top, playCut: true, ...(day2 ? { day2 } : {}) });
    const p = PRECISION[precision];
    const opts: ForecastOptions = { draws: p.draws, trials: defaultTrials(t, p.trials), seed: seedN };
    const run = new ForecastRun(model, { weights: field.weights }, t, opts);
    stopRef.current = false;
    last.current = null;
    setPeople({ status: 'idle' });
    setState({ status: 'running', done: 0, total: run.total, progress: 0, field });
    const began = performance.now();
    const tick = () => {
      const t0 = performance.now();
      if (!stopRef.current) run.advance(() => stopRef.current || performance.now() - t0 >= 40);
      if (stopRef.current) {
        setState({ status: 'stopped', result: run.done ? run.result() : null, field });
        return;
      }
      if (run.finished) {
        last.current = { weights: field.weights, t, opts, secs: (performance.now() - began) / 1000 };
        setState({ status: 'done', result: run.result(), field });
        return;
      }
      setState({ status: 'running', done: run.done, total: run.total, progress: run.progress, field });
      timer.current = setTimeout(tick, 0);
    };
    timer.current = setTimeout(tick, 0);
  };

  /** The "for people" runs: the same forecast at each of PEOPLE_SCALES, in slices, stopped by Stop. */
  const startPeople = () => {
    const base = last.current;
    if (!base) return;
    const runs = PEOPLE_SCALES.map((k) => new ForecastRun(model, { weights: base.weights }, base.t, { ...base.opts, people: peopleOption(k) }));
    let i = 0;
    stopRef.current = false;
    setPeople({ status: 'running', progress: 0 });
    const tick = () => {
      const t0 = performance.now();
      const pause = () => stopRef.current || performance.now() - t0 >= 40;
      while (i < runs.length && !pause()) {
        runs[i]!.advance(pause);
        if (runs[i]!.finished) i++;
      }
      if (stopRef.current) {
        setPeople({ status: 'stopped' });
        return;
      }
      if (i >= runs.length) {
        setPeople({ status: 'done', figures: peopleFigures([runs[0]!.result(), runs[1]!.result(), runs[2]!.result()]) });
        return;
      }
      setPeople({ status: 'running', progress: (i + runs[i]!.progress) / runs.length });
      timer.current = setTimeout(tick, 0);
    };
    timer.current = setTimeout(tick, 0);
  };

  const fillUniform = () => setText(fieldText(model.names, uniformField(model.names).weights));
  const versionNote = forecastVersionNote(model.source, CURRENT_SIM_VERSION);

  return (
    <>
      <form
        className="panel forecast-form"
        onSubmit={(e) => {
          e.preventDefault();
          if (!running && formOk) start();
        }}
      >
        <fieldset disabled={running}>
          <legend>The tournament</legend>
          <div className="forecast-choices" role="radiogroup" aria-label="Format" style={{ marginBottom: 8 }}>
            <label className="row">
              <input type="radio" name="forecast-format" checked={!two} onChange={() => chooseFormat('one')} />
              <span>
                <b>One day</b>: Swiss rounds, then a top cut.
              </span>
            </label>
            <label className="row">
              <input type="radio" name="forecast-format" checked={two} onChange={() => chooseFormat('two')} />
              <span>
                <b>Regional, two days</b>: Swiss, a points line for day 2, then the top cut.
              </span>
            </label>
          </div>
          <div className="forecast-fields">
            {two && (
              <label>
                Numbers
                <select value={preset?.key ?? ''} onChange={(e) => REGIONAL_PRESETS.filter((p) => p.key === e.target.value).forEach(applyPreset)}>
                  {REGIONAL_PRESETS.map((p) => (
                    <option key={p.key} value={p.key}>
                      {p.label}
                    </option>
                  ))}
                  <option value="">Your own numbers</option>
                </select>
              </label>
            )}
            <label>
              Players
              <input type="number" inputMode="numeric" min={8} max={maxPlayers} value={players} onChange={(e) => setPlayers(e.target.value)} aria-invalid={!playersOk} />
            </label>
            <label>
              {two ? 'Day 1 rounds' : 'Swiss rounds'}
              <input type="number" inputMode="numeric" min={1} max={20} value={rounds} placeholder={autoRounds ? `${autoRounds} (auto)` : 'auto'} onChange={(e) => setRounds(e.target.value)} aria-invalid={!roundsOk} />
            </label>
            {two && (
              <>
                <label>
                  Points to reach day 2
                  <input type="number" inputMode="numeric" min={1} max={60} value={day2Points} onChange={(e) => setDay2Points(e.target.value)} aria-invalid={day2Problems.length > 0} />
                </label>
                <label>
                  Day 2 rounds
                  <input type="number" inputMode="numeric" min={1} max={19} value={day2Rounds} onChange={(e) => setDay2Rounds(e.target.value)} aria-invalid={day2Problems.length > 0} />
                </label>
              </>
            )}
            <label>
              Matches
              <select value={bestOf} onChange={(e) => setBestOf(Number(e.target.value) as 1 | 3)}>
                <option value={3}>Best of 3</option>
                <option value={1}>Best of 1</option>
              </select>
            </label>
            <label>
              Top cut
              <select value={top} onChange={(e) => setTop(Number(e.target.value))}>
                {CUTS.filter((c) => !playersOk || c <= n).map((c) => (
                  <option key={c} value={c}>
                    Top {c}
                  </option>
                ))}
              </select>
            </label>
          </div>
          {two ? (
            <p className="muted small forecast-two-day">
              {day2Problems.length === 0 && playersOk && roundsOk && day2
                ? twoDayForecastWords({ players: n, rounds: roundsN, bestOf, top, playCut: true, day2 }).join(' ')
                : 'Set the two days’ numbers, or pick a published regional.'}{' '}
              <span title={`A match win is 3 points. With ${TOP64_PLAYERS} players or more the forecast also gives the chance to finish in the first ${TOP64} (a prize line published for Chicago).`}>
                3 points a win.
              </span>
            </p>
          ) : (
          <details className="muted small">
            <summary>Empty rounds: {autoRounds ?? '—'} (auto)</summary>
            ⌈log₂ players⌉, enough for one undefeated player (the event’s own count may differ). Pairing, tie-breaks and the cut follow our events’ rules: points, then opponents’ match-win %,
            then game-win %. The cut is played as single elimination for a title chance.
          </details>
          )}
          {!playersOk && <p className="forecast-problem">Players: a whole number from 8 to {maxPlayers.toLocaleString('en-US')}.</p>}
          {!roundsOk && <p className="forecast-problem">{two ? 'Day 1 rounds' : 'Swiss rounds'}: a whole number from 1 to 20.</p>}
          {roundsOk &&
            day2Problems.map((p) => (
              <p key={p} className="forecast-problem">
                {p[0]!.toUpperCase() + p.slice(1)}.
              </p>
            ))}
        </fieldset>
        <fieldset disabled={running}>
          <legend>The field</legend>
          <div className="forecast-choices" role="radiogroup" aria-label="Field">
            <label className="row">
              <input type="radio" name="forecast-field" checked={kind === 'uniform'} onChange={() => setKind('uniform')} />
              <span>
                <b>Uniform</b>: our {model.names.length} rated decks, equally. <span className="muted" title="Assumed: no information about what people play">Assumed.</span>
              </span>
            </label>
            <label className="row">
              <input type="radio" name="forecast-field" checked={kind === 'user'} onChange={() => setKind('user')} />
              <span>
                <b>Your field</b>: <code>deck name: weight</code> per line. <span className="muted">Missing decks weigh 0.</span>
              </span>
            </label>
            {sources.length > 0 && (
              <label className="row">
                <input type="radio" name="forecast-field" checked={kind === 'outside'} onChange={() => setKind('outside')} />
                <span>
                  <b>An outside source</b>: <span title="Its field by Legend trio, split equally among our decks of each trio">its shares by Legend trio.</span>
                </span>
              </label>
            )}
          </div>
          {kind === 'user' && (
            <div className="forecast-user">
              <textarea
                aria-label="Your field, one deck name: weight per line"
                rows={8}
                value={text}
                spellCheck={false}
                placeholder={`${model.names[0]}: 12\n${model.names[1]}: 8\n…`}
                onChange={(e) => setText(e.target.value)}
              />
              <button type="button" className="btn" onClick={fillUniform}>
                Start from every deck at the same weight
              </button>
            </div>
          )}
          {kind === 'outside' && sources.length > 0 && (
            <label>
              Source{' '}
              <select value={sourceId} onChange={(e) => setSourceId(e.target.value)}>
                {sources.map((s) => (
                  <option key={s.id} value={s.id}>
                    {sourceTitle(s)}, collected {s.collected}
                  </option>
                ))}
              </select>
            </label>
          )}
        </fieldset>
        <fieldset disabled={running}>
          <legend>Precision</legend>
          <div className="forecast-fields">
            <label>
              Run
              <select value={precision} onChange={(e) => setPrecision(e.target.value as Precision)}>
                {(Object.keys(PRECISION) as Precision[]).map((k) => (
                  <option key={k} value={k}>
                    {precisionLabel(k, { players: playersOk ? n : 128, ...(day2 ? { day2 } : {}) })}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Seed
              <input type="number" inputMode="numeric" min={0} value={seed} onChange={(e) => setSeed(e.target.value)} aria-invalid={!seedOk} />
            </label>
          </div>
        </fieldset>
        <div className="row">
          <button type="submit" className="btn primary" disabled={running || !formOk}>
            Run the forecast
          </button>
          {state.status === 'running' && (
            <button type="button" className="btn" onClick={() => (stopRef.current = true)}>
              Stop
            </button>
          )}
          <span className="muted small" aria-live="polite">
            {state.status === 'running' ? `Draw ${state.done} of ${state.total}${two ? ` (${Math.floor(100 * state.progress)}%)` : ''}…` : state.status === 'stopped' ? 'Stopped.' : ''}
          </span>
        </div>
      </form>
      {state.status === 'error' && (
        <div className="panel" role="alert">
          <h2>The field could not be used</h2>
          <p>{state.message}</p>
          {state.problems.length > 0 && (
            <ul className="small">
              {state.problems.map((p) => (
                <li key={p}>{p}</li>
              ))}
            </ul>
          )}
        </div>
      )}
      {(state.status === 'done' || state.status === 'stopped') && state.result && (
        <ForecastResults result={state.result} field={state.field} names={model.names} versionNote={versionNote} people={peopleOn && people.status === 'done' ? people.figures : undefined} />
      )}
      {peopleOn && state.status === 'done' && state.result && last.current && people.status !== 'done' && (
        <section className="panel forecast-people" aria-labelledby="forecast-people-h">
          <h2 id="forecast-people-h">{FOR_PEOPLE_LABEL}</h2>
          <p className="small">{FOR_PEOPLE_FORECAST_WORDS}</p>
          <div className="row">
            <button type="button" className="btn" disabled={running} onClick={startPeople}>
              Work out the estimate for people
            </button>
            {people.status === 'running' && (
              <button type="button" className="btn" onClick={() => (stopRef.current = true)}>
                Stop
              </button>
            )}
            <span className="muted small" aria-live="polite">
              {people.status === 'running' ? `Working it out… ${Math.floor(100 * people.progress)}%` : people.status === 'stopped' ? 'Stopped: nothing is shown for a part-done estimate.' : peopleCostWords(last.current.secs)}
            </span>
          </div>
        </section>
      )}
      {(state.status === 'done' || state.status === 'stopped') && state.field.problems.length > 0 && (
        <div className="panel small">
          <b>Notes on your field:</b>
          <ul>
            {state.field.problems.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
        </div>
      )}
    </>
  );
}

type SortKey = 'deck' | 'share' | 'day2' | 'conversion' | 'top64' | 'any' | 'seats' | 'title';
const SORT_LABEL: Record<SortKey, string> = {
  deck: 'Deck',
  share: 'Share of the field',
  day2: 'Reaches day 2 (one player)',
  conversion: 'Makes the cut (one player)',
  top64: `Finishes in the first ${TOP64} (one player)`,
  any: 'At least one in the cut',
  seats: 'Share of the cut',
  title: 'Wins the event',
};
const value = (d: DeckForecast, k: SortKey): number | string =>
  k === 'deck' ? d.name : k === 'share' ? d.weight : k === 'day2' ? (d.day2?.mean ?? 0) : k === 'top64' ? (d.top64?.mean ?? 0) : k === 'conversion' ? d.conversion.mean : k === 'any' ? d.anyInCut.mean : k === 'seats' ? d.cutShare.mean : (d.title?.mean ?? 0);

/** The sources, the field and the table of one finished (or stopped) run. */
export function ForecastResults({
  result,
  field,
  names,
  versionNote = forecastVersionNote(result.source),
  people,
}: {
  result: ForecastResult;
  field: ForecastFieldInput;
  names: readonly string[];
  versionNote?: string | null;
  /** the "for people" estimate per deck, when worked out (a column beside the bot figures, never in their place) */
  people?: ReadonlyMap<string, PeopleDeck> | undefined;
}) {
  const [sort, setSort] = useState<{ key: SortKey; dir: 'asc' | 'desc' }>({ key: 'conversion', dir: 'desc' });
  const files = useMemo(() => new Map(BUILTIN.map((d) => [d.deck.name, d.file])), []);
  const rows = useMemo(() => {
    const out = [...result.decks];
    out.sort((a, b) => {
      const x = value(a, sort.key);
      const y = value(b, sort.key);
      const c = typeof x === 'string' ? x.localeCompare(y as string) : (x as number) - (y as number);
      return (sort.dir === 'asc' ? c : -c) || a.name.localeCompare(b.name);
    });
    return out;
  }, [result, sort]);
  const head = (key: SortKey) => (
    <th scope="col" aria-sort={sort.key === key ? (sort.dir === 'asc' ? 'ascending' : 'descending') : 'none'}>
      <button type="button" className="th-sort" onClick={() => setSort((s) => (s.key === key ? { key, dir: s.dir === 'asc' ? 'desc' : 'asc' } : { key, dir: key === 'deck' ? 'asc' : 'desc' }))}>
        {SORT_LABEL[key]}
        <span aria-hidden="true">{sort.key === key ? (sort.dir === 'asc' ? ' ▲' : ' ▼') : ''}</span>
      </button>
    </th>
  );
  const two = !!result.tournament.day2;
  const first64 = result.decks.some((d) => d.top64);
  const top = [...field.weights.map((w, k) => ({ name: names[k]!, w }))].filter((x) => x.w > 0).sort((a, b) => b.w - a.w || a.name.localeCompare(b.name));
  const lo = 0;
  const hiX = Math.max(0.05, ...result.decks.map((d) => d.conversion.hi));
  const x = (v: number) => `${((Math.min(hiX, Math.max(lo, v)) - lo) / (hiX - lo)) * 100}%`;
  return (
    <>
      <section className="panel forecast-sources" aria-labelledby="forecast-sources-h">
        <h2 id="forecast-sources-h">What these numbers are</h2>
        <dl>
          <dt>Tournament</dt>
          <dd>
            {tournamentWords(result.tournament)}.
            {two && <span className="muted"> {twoDayForecastWords(result.tournament).join(' ')}</span>}
          </dd>
          <dt>Ratings</dt>
          <dd>
            {sourceWords(result.source)}.{versionNote && <b> {versionNote}</b>}
          </dd>
          <dt>Field</dt>
          <dd>
            {field.label}. <span className="muted">Source: {field.source}.</span>
            {field.leftOutShare > 0 && <> Left out: {pct(field.leftOutShare)} of it.</>}
          </dd>
          <dt>Run</dt>
          <dd>
            {runWords(result)}.{result.drawsDone < result.draws && <b> Stopped early: the ranges rest on fewer draws.</b>}
          </dd>
        </dl>
        <p className="small">{FORECAST_WORDS.ranges}</p>
        <p className="small muted">{widthWords(result)}</p>
        <details className="small">
          <summary>
            The field’s weights ({top.length} deck{top.length === 1 ? '' : 's'}
            {field.leftOutShare > 0 ? `; ${pct(field.leftOutShare)} left out` : ''})
          </summary>
          <div className="scroll-x">
            <table className="small">
              <caption className="sr-only">Each deck’s share of the field used</caption>
              <thead>
                <tr>
                  <th scope="col">Deck</th>
                  <th scope="col">Share</th>
                  <th scope="col">Players expected</th>
                </tr>
              </thead>
              <tbody>
                {top.map((t) => (
                  <tr key={t.name}>
                    <td>{t.name}</td>
                    <td className="num">{pct(t.w)}</td>
                    <td className="num">{(t.w * result.tournament.players).toFixed(1)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {field.leftOut.length > 0 && (
            <>
              <p>{FORECAST_WORDS.leftOut}</p>
              <ul>
                {field.leftOut.map((l) => (
                  <li key={`${l.name}|${l.why}`}>
                    {l.name}: {pct(l.share)} of the field, {l.why}
                  </li>
                ))}
              </ul>
            </>
          )}
        </details>
      </section>
      <section className="panel" aria-labelledby="forecast-table-h">
        <h2 id="forecast-table-h">Each deck’s chance</h2>
        <p className="small muted">{decidesNote(result.tournament)}</p>
        {people && <p className="small muted">{FOR_PEOPLE_FORECAST_WORDS}</p>}
        <div className="scroll-x">
          <table className="small forecast-table">
            <caption className="sr-only">Each deck in the field: its share, its chance to make the top cut with the 90% range, and what decides it. Column headers sort the table.</caption>
            <thead>
              <tr>
                <th scope="col">#</th>
                {head('deck')}
                {head('share')}
                {two && head('day2')}
                {head('conversion')}
                {first64 && head('top64')}
                {head('any')}
                {head('seats')}
                {result.tournament.playCut && result.tournament.top >= 2 && head('title')}
                {people && <th scope="col">{FOR_PEOPLE_LABEL}</th>}
                <th scope="col">What decides it</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((d, i) => {
                const file = files.get(d.name);
                return (
                  <tr key={d.name}>
                    <td className="num">{i + 1}</td>
                    <th scope="row" className="forecast-deck">
                      {file ? <a href={`#/deck?d=${encodeURIComponent(file)}`}>{d.name}</a> : d.name}
                    </th>
                    <td className="num">
                      {pct(d.weight)}
                      <div className="muted">{d.expectedPlayers.toFixed(1)} players</div>
                    </td>
                    {two && <td className="num">{d.day2 ? rangeText(d.day2) : '—'}</td>}
                    <td className="forecast-conv">
                      <div className="ci" aria-hidden="true">
                        <div className="ci-range" style={{ left: x(d.conversion.lo), width: `calc(${x(d.conversion.hi)} - ${x(d.conversion.lo)})` }} />
                        <div className="ci-dot" style={{ left: x(d.conversion.mean) }} />
                      </div>
                      <span className="num">{rangeText(d.conversion)}</span>
                    </td>
                    {first64 && <td className="num">{d.top64 ? rangeText(d.top64) : '—'}</td>}
                    <td className="num">{rangeText(d.anyInCut)}</td>
                    <td className="num">{rangeText(d.cutShare)}</td>
                    {result.tournament.playCut && result.tournament.top >= 2 && <td className="num">{d.title ? rangeText(d.title) : '—'}</td>}
                    {people && <td className="forecast-people-cell">{peopleCell(people.get(d.name))}</td>}
                    <td className="forecast-decides">{decidesWords(d, 2)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}

/** A deck's "for people" cell: day 2 (a two-day event), the cut and the title, each an estimate with its range. */
function peopleCell(p: PeopleDeck | undefined) {
  if (!p) return '—';
  const lines: [string, PeopleDeck['conversion'] | null][] = [
    ['Day 2', p.day2],
    ['Cut', p.conversion],
    ['Title', p.title],
  ];
  return lines
    .filter((l): l is [string, PeopleDeck['conversion']] => l[1] !== null)
    .map(([k, f]) => (
      <div key={k}>
        {k}: {forPeopleShort(f)}
      </div>
    ));
}
