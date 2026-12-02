// The regionals forecast on the command line (docs/FORECAST.md; the page is #/forecast): each deck's chance to make a top
// cut of a Swiss tournament of N players drawn from a field, with 90% ranges from the ratings' uncertainty, and the
// opponents that decide it. Reads public/data/h2h.json (the power ratings and head-to-heads of the recorded events) and
// writes nothing. Same code and seed as the page, so the same numbers.
//
//   npx tsx scripts/forecast.ts [--players 128] [--rounds N] [--best-of 3] [--top 8] [--no-cut-play]
//     [--preset chicago|warsaw] [--day2-points P --day2-rounds R]
//     [--field uniform|outside|outside:<source id>|FILE] [--trials 300] [--draws 100] [--seed 1] [--rows N] [--json]
//     [--for-people]
//
// --preset        a regional's two-day format: chicago (2,048 players, 8 + 3 rounds, 18 points, top 16) or warsaw (1,536
//                 players, 8 + 2); any of its numbers given as a flag too takes the flag's value
// --day2-points   a two-day event: after the Swiss rounds (--rounds, then needed) the players with at least this many match
// --day2-rounds   points play this many more rounds; then the top cut. Both flags together, or a preset
// --rounds        Swiss rounds (default ⌈log₂ players⌉, enough for one undefeated player; the regionals' own count may differ)
// --best-of       1 or 3 (5 also works)
// --top           top cut, rounded down to a power of two that fits (0 = none)
// --no-cut-play   do not play the cut (no title chance)
// --field         uniform (default): every rated library deck equally often, "no information about what people play";
//                 FILE: your field, `deck name: weight` lines, or JSON ({ "weights": { "<deck>": 3 } } or
//                 [{ "deck": "<deck>", "weight": 3 }], with an optional "label" and "source");
//                 outside[:id]: an outside source's shares (src/data/outsideMeta.json, only when that file exists)
// --draws         parameter draws (each a set of ratings drawn from the fit's covariance); --trials tournaments per draw
//                 (default 300; a two-day event of more than 512 players plays fewer, 200 up to 2,048 players)
// --rows          print only the first N decks (default all)
// --json          print the result as JSON (the field included) instead of the table
// --for-people    also the "for people" estimate (src/lib/forPeople.ts, docs/FORECAST.md "For people"): the same forecast
//                 played three more times with the bots' edges shrunk on the logit (0.35, then 0.2 and 0.6 for its range)
//                 and the going-first edge to people's size; about four times as long in all. An estimate, beside the bot
//                 figures; the bot columns are unchanged
import fs from 'node:fs';
import path from 'node:path';
import { ArgError, bool, cli, int, loadLibrary, oneOf, Refusal, runMain, str } from './lib-node';
import { defaultTrials, FORECAST_DEFAULTS, modelFromH2HFile, PEOPLE_SCALES, peopleFigures, peopleOption, runForecast, TOP64, tournamentOf, type ForecastTournament, type PeopleDeck } from '../src/lib/forecast';
import { FOR_PEOPLE_FORECAST_WORDS, forPeopleShort } from '../src/lib/forPeople';
import { FieldError, jsonField, outsideField, uniformField, userField, type ForecastFieldInput } from '../src/lib/forecastField';
import { decidesNote, decidesWords, FORECAST_WORDS, forecastVersionNote, pct, rangeText, runWords, sourceWords, tournamentWords, twoDayForecastWords, widthWords } from '../src/lib/forecastWords';
import type { OutsideMetaFile } from '../src/lib/outsideMeta';
import { REGIONAL_PRESETS, regionalPreset } from '../src/lib/twoDay';

const { values: V } = cli(import.meta.url, {
  preset: oneOf(REGIONAL_PRESETS.map((p) => p.key)),
  players: int(undefined, { min: 2, max: 4096 }),
  rounds: int(undefined, { min: 1, max: 20 }),
  'day2-points': int(undefined, { min: 1 }),
  'day2-rounds': int(undefined, { min: 1 }),
  'best-of': int(undefined, { min: 1, max: 5 }),
  top: int(undefined, { min: 0, max: 4096 }),
  'no-cut-play': bool(),
  field: str('uniform'),
  trials: int(undefined, { min: 1, max: 100_000 }),
  draws: int(FORECAST_DEFAULTS.draws, { min: 1, max: 10_000 }),
  seed: int(FORECAST_DEFAULTS.seed),
  rows: int(undefined, { min: 1, max: 10_000 }),
  json: bool(),
  'for-people': bool(),
});

const OUTSIDE = 'src/data/outsideMeta.json';

function fieldOf(names: string[]): ForecastFieldInput {
  const f = V.field;
  if (f === 'uniform') return uniformField(names);
  if (f === 'outside' || f.startsWith('outside:')) {
    if (!fs.existsSync(OUTSIDE)) throw new Refusal(`${OUTSIDE} is not in this checkout, so there is no outside field (docs/FORECAST.md "The field")`);
    const file = JSON.parse(fs.readFileSync(OUTSIDE, 'utf8')) as OutsideMetaFile;
    const id = f.slice('outside:'.length);
    const source = id ? file.sources.find((s) => s.id === id) : file.sources[0];
    if (!source) throw new Refusal(`no outside source ${JSON.stringify(id)}; the file has ${file.sources.map((s) => s.id).join(', ')}`);
    return outsideField(names, loadLibrary(), source);
  }
  if (!fs.existsSync(f)) throw new Refusal(`no field file ${f} (or use --field uniform)`);
  const text = fs.readFileSync(f, 'utf8');
  const label = `Your field (${path.basename(f)})`;
  if (/\.json$/i.test(f)) return jsonField(names, JSON.parse(text), label);
  return userField(names, text, label);
}

/** The tournament from the flags: a preset's numbers where no flag gives one (exit 2 for numbers that make none). */
function tournamentFromFlags(): ForecastTournament {
  const preset = V.preset ? regionalPreset(V.preset) : undefined;
  const bestOf = V['best-of'] ?? preset?.bestOf ?? 3;
  if (![1, 3, 5].includes(bestOf)) throw new ArgError('--best-of must be 1, 3 or 5');
  const minPoints = V['day2-points'] ?? preset?.day2.minPoints;
  const day2Rounds = V['day2-rounds'] ?? preset?.day2.rounds;
  if ((minPoints === undefined) !== (day2Rounds === undefined)) throw new ArgError('--day2-points and --day2-rounds go together (or use --preset)');
  const rounds = V.rounds ?? preset?.rounds;
  const day2 = minPoints !== undefined && day2Rounds !== undefined ? { minPoints, rounds: day2Rounds } : undefined;
  if (day2 && rounds === undefined) throw new ArgError('a two-day event needs its day-1 rounds: --rounds N');
  try {
    return tournamentOf({ players: V.players ?? preset?.players ?? 128, rounds, bestOf: bestOf as 1 | 3 | 5, top: V.top ?? preset?.top ?? 8, playCut: !V['no-cut-play'], ...(day2 ? { day2 } : {}) });
  } catch (e) {
    throw new ArgError((e as Error).message);
  }
}

let T: ForecastTournament;
try {
  T = tournamentFromFlags();
} catch (e) {
  if (!(e instanceof ArgError)) throw e;
  console.error(`error: ${e.message}\nRun with --help for usage.`);
  process.exit(2);
}
const TRIALS = V.trials ?? defaultTrials(T);

runMain(async () => {
  const model = modelFromH2HFile(JSON.parse(fs.readFileSync('public/data/h2h.json', 'utf8')));
  const versionNote = forecastVersionNote(model.source);
  // with --json on stderr, so the output stays one document (the table prints it beside the model)
  if (versionNote && V.json) console.error(`Warning: ${versionNote}`);
  let field: ForecastFieldInput;
  try {
    field = fieldOf(model.names);
  } catch (e) {
    if (e instanceof FieldError) throw new Refusal(`the field: ${e.message}${e.problems.length ? `\n  ${e.problems.join('\n  ')}` : ''}`);
    throw e;
  }
  const started = Date.now();
  const opts = { draws: V.draws, trials: TRIALS, seed: V.seed };
  const res = runForecast(model, { weights: field.weights }, T, opts);
  // for people: the same tournaments on shrunk chances, at the figure's scale and its range's two ends
  const people: Map<string, PeopleDeck> | null = V['for-people']
    ? peopleFigures(PEOPLE_SCALES.map((k) => runForecast(model, { weights: field.weights }, T, { ...opts, people: peopleOption(k) })) as [ReturnType<typeof runForecast>, ReturnType<typeof runForecast>, ReturnType<typeof runForecast>])
    : null;
  const secs = (Date.now() - started) / 1000;
  if (V.json) {
    console.log(JSON.stringify({ field, result: res, ...(people ? { forPeople: Object.fromEntries(people) } : {}) }, null, 1));
    return;
  }
  const rows = [...res.decks].sort((a, b) => b.conversion.mean - a.conversion.mean || a.name.localeCompare(b.name)).slice(0, V.rows ?? Infinity);
  const two = !!res.tournament.day2;
  const top64 = rows.some((d) => d.top64);
  const out = [
    `Regionals forecast: ${tournamentWords(res.tournament)}.`,
    ...twoDayForecastWords(res.tournament),
    FORECAST_WORDS.what,
    `Model: ${sourceWords(res.source)}.${versionNote ? ` Warning: ${versionNote}` : ''}`,
    `Field: ${field.label}. Source: ${field.source}.${field.leftOutShare > 0 ? ` Left out: ${pct(field.leftOutShare)} of it (${field.leftOut.slice(0, 4).map((x) => `${x.name}: ${x.why}`).join('; ')}${field.leftOut.length > 4 ? '; …' : ''}).` : ''}`,
    ...field.problems.map((p) => `  note: ${p}`),
    `Run: ${runWords(res)}; ${secs.toFixed(1)} s.`,
    FORECAST_WORDS.ranges,
    widthWords(res),
    '',
    `${'#'.padStart(3)}  ${'Deck'.padEnd(46)} ${'Share'.padStart(6)} ${'Players'.padStart(7)}  ${two ? `${'Reaches day 2 (one player)'.padEnd(26)} ` : ''}${'Makes the cut (one player)'.padEnd(26)} ${top64 ? `${`First ${TOP64}`.padEnd(20)} ` : ''}${'At least one'.padEnd(20)} ${'Cut seats'.padEnd(20)} ${res.tournament.playCut && res.tournament.top ? 'Title' : ''}`,
    ...rows.map((d, i) =>
      [
        String(i + 1).padStart(3),
        ' ',
        d.name.slice(0, 46).padEnd(46),
        pct(d.weight).padStart(6),
        d.expectedPlayers.toFixed(1).padStart(7),
        ' ',
        ...(d.day2 ? [rangeText(d.day2).padEnd(26)] : []),
        rangeText(d.conversion).padEnd(26),
        ...(d.top64 ? [rangeText(d.top64).padEnd(20)] : []),
        rangeText(d.anyInCut).padEnd(20),
        rangeText(d.cutShare).padEnd(20),
        d.title ? rangeText(d.title) : '',
      ].join(' '),
    ),
    ...(people
      ? [
          '',
          FOR_PEOPLE_FORECAST_WORDS,
          ...rows.map((d) => {
            const f = people.get(d.name);
            const parts = f ? [f.day2 ? `day 2 ${forPeopleShort(f.day2)}` : '', `cut ${forPeopleShort(f.conversion)}`, f.title ? `title ${forPeopleShort(f.title)}` : ''].filter(Boolean) : ['—'];
            return `  ${d.name}: for people (estimate) ${parts.join(', ')}`;
          }),
        ]
      : []),
    '',
    decidesNote(res.tournament),
    ...rows.slice(0, Math.min(rows.length, 10)).map((d) => `  ${d.name}: ${decidesWords(d)}`),
  ];
  console.log(out.join('\n'));
});
