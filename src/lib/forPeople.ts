// "For people": what a bot win rate against a field would read in people's games, as an estimate shown beside the bots'
// figure, never in its place and never as the lead number (docs/REVIEW_2026-12-01.md row 3, P1). The review compared the
// Hard bot's results with people's public results (the simulator's Season-1 ladder over 14 line-ups, 51 matchups and 6,533
// games): on the logit scale people's results are the bots' scaled by about 0.35 (0.29 to 0.32 by the different methods,
// with 0.2 to 0.6 plausible; 1.0, the bots' numbers as they are, is ruled out). So the figure is σ(k·logit(p)) at k = 0.35,
// and its range is the same at k = 0.2 and 0.6: a range for the scale, not a measurement of the deck, not luck and not the
// bot figure's confidence interval. Going first (P2): Hard wins 60.6% on the play and people 56% ± 2, so people keep about
// 0.56 of the bots' going-first term on the logit scale; the forecast's "for people" runs use it (src/lib/forecast.ts,
// ForecastOptions.people).
//
// Display only: no bot, breeder, rating, evidence, knowledge-pack or series code reads it. Pure, no imports, tiny (the
// deck page and Power ratings use it; the feature switch is `forPeople`, src/lib/siteConfig.ts).

const logit = (p: number) => Math.log(p / (1 - p));
const σ = (x: number) => 1 / (1 + Math.exp(-x));

/** The scale on the logit (REVIEW_2026-12-01 P1) and its plausible range; `first`: the going-first term's own scale (P2). */
export const FOR_PEOPLE = { scale: 0.35, lo: 0.2, hi: 0.6, first: logit(0.56) / logit(0.606) } as const;

/** A win rate (0 to 1) scaled on the logit by k. */
export function scaleRate(p: number, k: number): number {
  if (!(p > 0)) return 0;
  if (!(p < 1)) return 1;
  return σ(k * logit(p));
}

export interface ForPeople {
  /** at FOR_PEOPLE.scale */
  v: number;
  /** at FOR_PEOPLE.lo and FOR_PEOPLE.hi (lo ≤ v ≤ hi for either side of 50%) */
  lo: number;
  hi: number;
}

/** The "for people" estimate of a bot win rate against a field (0 to 1). */
export function forPeople(p: number): ForPeople {
  const a = scaleRate(p, FOR_PEOPLE.lo);
  const b = scaleRate(p, FOR_PEOPLE.hi);
  return { v: scaleRate(p, FOR_PEOPLE.scale), lo: Math.min(a, b), hi: Math.max(a, b) };
}

/** Whole points (it is an estimate); tenths under 10%, so a small chance (a title) does not read as 0. */
const num = (x: number, small: boolean) => (small ? (x * 100).toFixed(1) : String(Math.round(x * 100)));

/** "about 56% (53–60%)": the figure and its range; "about 2.4% (1.8–3.1%)" for a figure under 10%. */
export function forPeopleShort(f: ForPeople): string {
  const small = f.v < 0.095;
  const lo = num(f.lo, small);
  const hi = num(f.hi, small);
  return `about ${num(f.v, small)}% (${lo === hi ? `${lo}%` : `${lo}–${hi}%`})`;
}

/** "For people (estimate): about 56% (53–60%)" */
export const forPeopleLine = (f: ForPeople): string => `For people (estimate): ${forPeopleShort(f)}`;

/** A column or block heading. */
export const FOR_PEOPLE_LABEL = 'For people (estimate)';

/** What the figure is and is not, once where it is shown. */
export const FOR_PEOPLE_WORDS =
  "For people (estimate): our figures are the Hard bot playing these lists, and a bot's edge shows in people's results at only about a third of its size (measured on public ladder results). The estimate shrinks the bot figure by that much, with a range for how much carries over (a fifth to three fifths). It is a range for that one assumption, not a measurement of this deck, not luck and not the bot figure's confidence range.";

/** The same, for the forecast's chances (worked out by playing the forecast again with the strength differences shrunk). */
export const FOR_PEOPLE_FORECAST_WORDS =
  "For people (estimate): the same forecast played again with every deck's strength differences shrunk to about a third, as a bot's edge shows in people's results (measured on public ladder results), and the going-first edge to people's size (56% on the play against the bots' 61%). The range is the forecast at a fifth and at three fifths. It is a range for that one assumption, not a measurement, and it leaves the forecast's own 90% ranges out.";
