// The looser reader (docs/GAME_RECORD.md "Records as people type them"): a record as a person types it from a video becomes
// the canonical one plus a list of what was assumed, each with the line it belongs to. Two steps:
//  1. the text, line by line (looseText): header lines left out, the players' own names for p1 and p2, and the ways people
//     write a move ("swings at gigs with X", "flips X", "draws a card", "rolls 5 on d8", "equips X on Y");
//  2. the game (./sample.ts with `loose`): what was not written because it goes without saying (no reaction, the draw of a
//     turn, a hidden opening hand, the end of a turn), a draw written after the play it enabled, a copy not named.
// Every line keeps its own number and timestamp, so a reader finds the place in the video. Nothing is guessed about a move:
// a choice the game needs and the record does not give stops the reading with a sentence. Pure.
import { GIG_SIDES, parseRecord, RECORD_FORMAT, RECORD_MAGIC, resolveCardName, writeRecord, type GameRecord, type ParseError } from './notation';
import { sampleRecord, type Assumption, type SampleOptions } from './sample';

export interface LooseText {
  /** the text in the notation's own words; its line k was line `from[k - 1]` of what was typed */
  text: string;
  from: number[];
  assumptions: Assumption[];
}

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** How people write a move → the notation's words (the part after `p1`). Returns one or two lines, or null when it says nothing new. */
function loosenMove(rest: string): { lines: string[]; note?: string } | null {
  const t = rest.trim().replace(/[.!]+$/, '');
  let m: RegExpMatchArray | null;
  const die = `d(${GIG_SIDES.join('|')})`;
  // dice
  if ((m = t.match(new RegExp(`^rolls?(?:\\s+in)?(?:\\s+(?:a|the|her|his|their))?\\s+${die}\\s*(?:[=:,]|for|shows?|->|→)?\\s*\\(?(\\d+|\\?)\\)?$`, 'i')))) return { lines: [`rolls in d${m[1]}: ${m[2]}`] };
  if ((m = t.match(new RegExp(`^rolls?\\s+(?:a\\s+)?(\\d+|\\?)\\s+(?:on|with)\\s+(?:a|the|her|his|their)?\\s*${die}$`, 'i')))) return { lines: [`rolls in d${m[2]}: ${m[1]}`] };
  if ((m = t.match(new RegExp(`^rolls?(?:\\s+in)?(?:\\s+(?:a|the|her|his|their))?\\s+${die}$`, 'i')))) return { lines: [`rolls in d${m[1]}: ?`] };
  if ((m = t.match(new RegExp(`^re-?rolls?(?:\\s+(?:a|the|her|his|their))?\\s+${die}\\s*(?:[=:,]|for|to|shows?|->|→)?\\s*\\(?(\\d+|\\?)\\)?$`, 'i')))) return { lines: [`rerolls d${m[1]}: ${m[2]}`] };
  if ((m = t.match(new RegExp(`^(?:steals?|takes?)\\s+(?:(p[12])(?:'s|’s)?\\s+)?(?:the\\s+)?${die}(?:\\s*[=(]?\\s*(\\d+)\\)?)?$`, 'i')))) return { lines: [`steals ${m[1] ? `${m[1]}'s ` : ''}d${m[2]}${m[3] ? `=${m[3]}` : ''}`] };
  // draws
  if ((m = t.match(/^draws?(?:\s+(a|one|1|two|2|three|3|\d+)(?:\s+(?:cards?|more))?)?$/i))) {
    const n = { a: 1, one: 1, two: 2, three: 3 }[(m[1] ?? 'a').toLowerCase()] ?? Number(m[1]);
    if (n >= 1 && n <= 10) return { lines: [`draws ${Array(n).fill('?').join(', ')}`] };
  }
  if ((m = t.match(/^hand\s*:\s*(\d)(?:\s+cards?)?$/i))) return { lines: [`hand: ${Array(Math.max(1, Number(m[1]))).fill('?').join(', ')}`] };
  // attacks
  if ((m = t.match(/^(?:attacks?|swings?(?:\s+at)?|hits?)\s+(?:the\s+)?(.+?)\s+with\s+(.+)$/i))) {
    const target = /^(?:gigs?|gig\s+area|rival(?:'s)?\s+gigs?)$/i.test(m[1]!) ? 'gigs' : m[1]!;
    return { lines: [`attacks ${m[2]} > ${target}`] };
  }
  if ((m = t.match(/^(?:attacks?|swings?)\s+(?:with\s+)?(.+?)\s*(?:->|→|>|\s+into\s+|\s+at\s+)\s*(.+)$/i))) {
    const target = /^(?:the\s+)?(?:gigs?|gig\s+area)$/i.test(m[2]!) ? 'gigs' : m[2]!;
    return { lines: [`attacks ${m[1]} > ${target}`] };
  }
  if ((m = t.match(/^(?:attacks?|swings?)\s+(?:with\s+)?(.+)$/i))) return { lines: [`attacks ${m[1]} > gigs`], note: 'no target is written: read as an attack on the Gigs' };
  // cards; a name may hold the word itself ("Fool on the Hill")
  const whole = t.match(/^(?:equips?|puts?|plays?)\s+(.+)$/i);
  if (whole && resolveCardName(whole[1]!)) return { lines: [`plays ${whole[1]}`] };
  if ((m = t.match(/^(?:equips?|puts?)\s+(.+?)\s+(?:on|to|onto)\s+(.+)$/i))) return { lines: [`plays ${m[1]}`, `chooses ${m[2]}`] };
  if ((m = t.match(/^plays?\s+(.+?)\s+(?:on|onto|targeting)\s+(.+)$/i))) return { lines: [`plays ${m[1]}`, `chooses ${m[2]}`] };
  if ((m = t.match(/^(?:calls?|flips?)(?:\s+(?:in|up|over))?\s+(.+)$/i))) return { lines: [`calls ${/^(?:a\s+)?legend$/i.test(m[1]!) ? '?' : m[1]}`] };
  if ((m = t.match(/^(?:goes?\s+solo\s+with|solos?)\s+(.+)$/i))) return { lines: [`goes solo ${m[1]}`] };
  if (/^sells?\s+(?:a\s+card|something|unknown)$/i.test(t)) return { lines: ['sells ?'] };
  if ((m = t.match(/^(play|sell|use|block|choose|discard|steal|mill|reveal|keep|mulligan|draw)\b(.*)$/i))) return { lines: [`${m[1]!.toLowerCase()}s${m[2]}`] };
  // ends
  if (/^(?:pass(?:es)?|ends?(?:\s+(?:the|her|his|their))?(?:\s+turn)?)$/i.test(t)) return { lines: ['ends turn'] };
  if (/^(?:no\s+(?:reactions?|blocks?|response)|doesn'?t\s+(?:react|block)|does\s+not\s+(?:react|block))$/i.test(t)) return { lines: ['no reaction'] };
  if (/^keeps?(?:\s+(?:hand|the\s+hand|it))?$/i.test(t)) return { lines: ['keeps'] };
  if (/^(?:takes\s+a\s+mulligan|mulls?)$/i.test(t)) return { lines: ['mulligans'] };
  return null;
}

/** The typed text in the notation's own words, line by line. */
export function looseText(typed: string): LooseText {
  const raw = typed.replace(/^﻿/, '').split(/\r?\n/);
  const assumptions: Assumption[] = [];
  const out: string[] = [];
  const from: number[] = [];
  const put = (s: string, n: number) => {
    out.push(s);
    from.push(n);
  };
  const find = (re: RegExp) => raw.map((l) => l.match(re)).find(Boolean) ?? null;
  const nameOf = (p: 1 | 2) => {
    const m = find(new RegExp(`^\\s*p${p}\\s*:\\s*([^#]+?)\\s*(?:#.*)?$`, 'i'));
    const name = m?.[1]?.trim();
    return name && /^[\p{L}\p{N}][\p{L}\p{N} ._-]{0,39}$/u.test(name) && !/^(p[12]|turn|result|game)$/i.test(name) ? name : null;
  };
  const names = [nameOf(1), nameOf(2)];
  if (names[0] && names[1] && names[0].toLowerCase() === names[1].toLowerCase()) names.fill(null);
  // the header
  const first = raw.findIndex((l) => l.trim());
  let i = 0;
  if (first >= 0 && /^\s*nct-record\b/i.test(raw[first]!)) {
    for (; i <= first; i++) put(raw[i]!, i + 1);
  } else {
    put(`${RECORD_MAGIC} ${RECORD_FORMAT}`, 1);
    assumptions.push({ line: null, text: 'The format line is not written: read as nct-record 1.' });
  }
  for (const p of [1, 2] as const)
    if (!find(new RegExp(`^\\s*p${p}\\s+deck\\s*:`, 'i'))) {
      put(`p${p} deck: ?`, first + 1);
      assumptions.push({ line: null, text: `p${p}'s deck is not written: read as not known.` });
    }
  if (!find(/^\s*first\s*:/i)) {
    const t1 = find(/^\s*(?:\[[\d:]+\]\s*)?turn\s+1\s+(\S+)/i);
    const who = t1 ? (names.findIndex((n) => n && n.toLowerCase().startsWith(t1[1]!.toLowerCase())) + 1 || (/^p[12]$/i.test(t1[1]!) ? Number(t1[1]![1]) : 0)) : 0;
    put(`first: ${who ? `p${who}` : '?'}`, first + 1);
    assumptions.push({ line: null, text: who ? `Who goes first is not written: p${who}, whose turn 1 is.` : 'Who goes first is not written.' });
  }
  const say = /^(\s*(?:\[\s*[\d:]+\s*\]\s*|\d{1,2}:\d{2}(?::\d{2})?\s+)?)(.*)$/;
  let deckList = false;
  for (; i < raw.length; i++) {
    const line = raw[i]!;
    const n = i + 1;
    if (/^\s*p[12]\s+deck\s*:/i.test(line)) deckList = true;
    else if (deckList && !/^\s+\S/.test(line)) deckList = false;
    if (deckList || /^\s*(?:p[12]\s*:|first\s*:|date\s*:|source\s*:|format\s*:|blank\s+eddies\s*:|max\s+turns\s*:|result\s*:|#|$)/i.test(line)) {
      put(line, n);
      continue;
    }
    const [, lead = '', body0 = ''] = line.match(say) ?? [];
    const hash = body0.indexOf('#');
    const comment = hash >= 0 ? `  ${body0.slice(hash)}` : '';
    let body = (hash >= 0 ? body0.slice(0, hash) : body0).trim();
    // the players' names
    names.forEach((name, p) => {
      if (!name) return;
      body = body.replace(new RegExp(`^${esc(name)}(?:\\s*:|\\b)\\s*`, 'i'), `p${p + 1} `).replace(new RegExp(`\\b${esc(name)}(?:'s|’s)\\s`, 'gi'), `p${p + 1}'s `);
      body = body.replace(new RegExp(`^(turn\\s+\\d+)\\s+${esc(name)}$`, 'i'), `$1 p${p + 1}`);
    });
    body = body.replace(/^t(\d+)\b/i, 'turn $1').replace(/^(turn\s+\d+)\s*[:,-]\s*/i, '$1 ').trim();
    const m = body.match(/^(p[12])\s*[:,-]?\s+(.*)$/i) ?? body.match(/^(p[12]):\s*(.*)$/i);
    const move = m ? loosenMove(m[2]!) : null;
    if (!m || !move) {
      put(`${lead}${m ? `${m[1]} ${m[2]}` : body}${comment}`, n);
      continue;
    }
    move.lines.forEach((x, k) => put(`${k === 0 ? lead : ''}${m[1]} ${x}${k === 0 ? comment : ''}`, n));
    if (move.note) assumptions.push({ line: n, text: `“${body}”: ${move.note}.` });
  }
  return { text: out.join('\n'), from, assumptions };
}

export type LooseResult =
  | { ok: true; record: GameRecord; text: string; assumptions: Assumption[]; partial: boolean }
  | { ok: false; errors: ParseError[]; assumptions: Assumption[] };

/** A typed record parsed, with the numbers of the lines as typed; what it assumes comes from readLoose. */
export function parseLoose(typed: string): { record: GameRecord | null; errors: ParseError[]; assumptions: Assumption[] } {
  const lt = looseText(typed);
  const pr = parseRecord(lt.text);
  const back = (n: number) => lt.from[n - 1] ?? n;
  const record = pr.record ? { ...pr.record, lines: pr.record.lines.map((l) => ({ ...l, line: back(l.line) })) } : null;
  return { record, errors: pr.errors.map((e) => ({ ...e, line: back(e.line) })), assumptions: lt.assumptions };
}

/** Read a record as people type it: the canonical record (`?` kept where cards stay hidden) and everything assumed. */
export async function readLoose(typed: string, o: Omit<SampleOptions, 'loose'>): Promise<LooseResult> {
  const p = parseLoose(typed);
  if (!p.record) return { ok: false, errors: p.errors, assumptions: p.assumptions };
  const r = await sampleRecord(p.record, { ...o, loose: true });
  if (!r.ok) return { ok: false, errors: [{ line: r.line ?? 0, message: r.message }], assumptions: p.assumptions };
  return { ok: true, record: r.sample.open, text: writeRecord(r.sample.open), assumptions: [...p.assumptions, ...r.sample.assumptions], partial: r.sample.partial };
}
