// Judgement notes (docs/VIDEO.md): what players say about their decisions, in our own words, each with its time in the video.
// They are kept beside the video (data/raw/video/<id>/notes.json, gitignored): nobody is named (speakers are A and B), and no
// caption is quoted. This reads such a file as untrusted input, groups the notes by the kind of decision, and puts the notes
// of all videos together so that a rule several players give counts up. Pure.
import { cleanText } from '../cleanText';
import { clockText, parseClock } from './clock';

/** The kinds of decision: the telemetry's uses and windows (docs/DECISION_TELEMETRY.md), then what is decided outside them. */
export const DECISIONS = {
  mulligan: 'Keep or mulligan',
  play: 'Playing a card',
  sell: 'Selling',
  call: 'Calling a Legend',
  solo: 'Going Solo',
  ability: 'An ability',
  attack: 'Attacking',
  react: 'Reacting (Calls, blocks, Quick cards)',
  rollin: 'Which die to roll in',
  effect: 'A choice inside an effect',
  pass: 'Ending the turn, keeping Eddies',
  order: 'The order of a turn',
  plan: 'The plan of a game',
  deck: 'Deck building',
  practice: 'Practice, pace and table habits',
} as const;
export type DecisionType = keyof typeof DECISIONS;
export const STAGE_NAMES = ['early', 'middle', 'late', 'any'] as const;
export const GIG_STANDINGS = ['ahead', 'even', 'behind', 'any'] as const;
export const SEATS = ['first', 'second', 'any'] as const;

export interface VideoNote {
  /** seconds */
  t: number;
  /** who speaks: one capital letter a speaker, never a name */
  by: string;
  stage: (typeof STAGE_NAMES)[number];
  gigs: (typeof GIG_STANDINGS)[number];
  seat: (typeof SEATS)[number];
  /** the situation in a few words, '' when the fields say it */
  situation: string;
  decision: DecisionType;
  /** in our own words */
  judgement: string;
  scope: 'rule' | 'position';
  /** what would test it with our bots, '' when nothing would */
  test: string;
  /** the same short name for the same rule, in every video ("pressure-gigs-early"); '' for none */
  rule: string;
}
export interface VideoNotes {
  video: string;
  notes: VideoNote[];
}

export const NOTE_LIMITS = { notes: 500, judgement: 200, situation: 120, test: 200 } as const;

const one = <T extends string>(xs: readonly T[], v: unknown): v is T => typeof v === 'string' && (xs as readonly string[]).includes(v);

/** A notes file; the problems name each note that is left out and why. Null when it is not a notes file at all. */
export function readNotes(x: unknown): { notes: VideoNotes; problems: string[] } | null {
  const o = x as Record<string, unknown> | null;
  if (!o || typeof o !== 'object' || o.kind !== 'nct-video-notes' || o.schema !== 1 || typeof o.video !== 'string' || !/^[A-Za-z0-9_-]{1,64}$/.test(o.video) || !Array.isArray(o.notes)) return null;
  const problems: string[] = [];
  const notes: VideoNote[] = [];
  if (o.notes.length > NOTE_LIMITS.notes) problems.push(`more than ${NOTE_LIMITS.notes} notes: the rest are left out`);
  o.notes.slice(0, NOTE_LIMITS.notes).forEach((raw, i) => {
    const n = raw as Record<string, unknown> | null;
    const bad = (why: string) => {
      problems.push(`note ${i + 1}: ${why}`);
    };
    if (!n || typeof n !== 'object') return bad('not a note');
    const t = typeof n.at === 'string' ? parseClock(n.at) : null;
    if (t === null) return bad('“at” is a time of the video, like "12:34"');
    if (typeof n.by !== 'string' || !/^[A-Z]$/.test(n.by)) return bad('“by” is one letter a speaker (A, B, C…), never a name');
    if (typeof n.decision !== 'string' || !Object.hasOwn(DECISIONS, n.decision)) return bad(`“decision” is one of ${Object.keys(DECISIONS).join(', ')}`);
    if (n.scope !== 'rule' && n.scope !== 'position') return bad('“scope” is "rule" or "position"');
    const long = typeof n.judgement === 'string' && [...n.judgement].length > NOTE_LIMITS.judgement;
    const judgement = cleanText(n.judgement, NOTE_LIMITS.judgement);
    if (!judgement || long) return bad(`“judgement” is 1 to ${NOTE_LIMITS.judgement} characters`);
    const s = (n.situation && typeof n.situation === 'object' ? n.situation : {}) as Record<string, unknown>;
    const rule = typeof n.rule === 'string' && n.rule.length <= 60 && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(n.rule) ? n.rule : '';
    if (n.rule !== undefined && !rule) bad('“rule” is small letters and hyphens; it is left out');
    notes.push({
      t,
      by: n.by,
      stage: one(STAGE_NAMES, s.stage) ? s.stage : 'any',
      gigs: one(GIG_STANDINGS, s.gigs) ? s.gigs : 'any',
      seat: one(SEATS, s.seat) ? s.seat : 'any',
      situation: cleanText(s.text, NOTE_LIMITS.situation),
      decision: n.decision as DecisionType,
      judgement,
      scope: n.scope,
      test: cleanText(n.test, NOTE_LIMITS.test),
      rule,
    });
  });
  return { notes: { video: o.video, notes: notes.sort((a, b) => a.t - b.t) }, problems };
}

const SEAT_TEXT = { first: 'going first', second: 'going second', any: '' } as const;
const situationText = (n: VideoNote) =>
  [n.stage === 'any' ? '' : n.stage, n.gigs === 'any' ? '' : n.gigs === 'even' ? 'even on Gigs' : `${n.gigs} on Gigs`, SEAT_TEXT[n.seat], n.situation].filter(Boolean).join(', ');

/** One video's notes as text, by kind of decision. */
export function notesText(v: VideoNotes, link: (seconds: number) => string): string {
  const out: string[] = [];
  for (const d of Object.keys(DECISIONS) as DecisionType[]) {
    const ns = v.notes.filter((n) => n.decision === d);
    if (!ns.length) continue;
    out.push('', `${DECISIONS[d]} (${ns.length})`);
    for (const n of ns) {
      const where = situationText(n);
      out.push(`  [${clockText(n.t)}] ${n.by}, ${n.scope === 'rule' ? 'a rule' : 'this position'}${where ? ` (${where})` : ''}: ${n.judgement}`);
      if (n.test) out.push(`      test: ${n.test}`);
      const l = link(n.t);
      if (l) out.push(`      ${l}`);
    }
  }
  const rules = v.notes.filter((n) => n.scope === 'rule').length;
  return [`${v.notes.length} notes of ${v.video}: ${rules} rules, ${v.notes.length - rules} about one position.`, ...out].join('\n');
}

export interface MergedRule {
  key: string;
  decision: DecisionType;
  judgement: string;
  /** different speakers who said it (a speaker of one video is one person) */
  people: number;
  times: { video: string; t: number; by: string }[];
  test: string;
}

const fold = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

/**
 * The rules of every video in one table: notes with the same rule name, or else the same judgement word for word, are one
 * rule, and it counts the people who gave it. The first wording stays. Judgements about one position are left out.
 */
export function mergeNotes(all: readonly VideoNotes[]): MergedRule[] {
  const by = new Map<string, MergedRule & { who: Set<string> }>();
  for (const v of all)
    for (const n of v.notes) {
      if (n.scope !== 'rule') continue;
      const key = n.rule || fold(n.judgement);
      const r = by.get(key) ?? { key, decision: n.decision, judgement: n.judgement, people: 0, times: [], test: n.test, who: new Set<string>() };
      r.who.add(`${v.video}:${n.by}`);
      r.people = r.who.size;
      r.times.push({ video: v.video, t: n.t, by: n.by });
      r.test ||= n.test;
      by.set(key, r);
    }
  return [...by.values()].map(({ who: _who, ...r }) => r).sort((a, b) => b.people - a.people || b.times.length - a.times.length || a.key.localeCompare(b.key));
}

export function mergedText(rules: readonly MergedRule[], videos: number): string {
  const out = [`${rules.length} rules from ${videos} video${videos === 1 ? '' : 's'}. This is what players say, not what our games show; the test is how our bots could check it.`, ''];
  for (const r of rules) {
    out.push(`${r.people} ${r.people === 1 ? 'person' : 'people'}, ${r.times.length} ${r.times.length === 1 ? 'time' : 'times'}  [${DECISIONS[r.decision]}]  ${r.judgement}`);
    out.push(`    ${r.times.map((x) => `${x.video} ${clockText(x.t)} (${x.by})`).join(', ')}`);
    if (r.test) out.push(`    test: ${r.test}`);
  }
  return out.join('\n');
}
