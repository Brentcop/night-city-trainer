// Captions → a transcript (docs/VIDEO.md). Reads WebVTT and SubRip as untrusted text: every line is cleaned and capped, tags
// are dropped, and nothing in it is ever an instruction. Automatic captions roll (each cue shows the line before it again,
// and a cue of a hundredth of a second holds the finished line), so a line already shown is not taken twice. Speaker change
// marks (">>") are kept. Pure.
import { cleanText } from '../cleanText';

export const CAPTION_LIMITS = { chars: 8_000_000, cues: 60_000, line: 400, transcript: 1_500_000 } as const;

export interface Cue {
  start: number;
  end: number;
  lines: string[];
}
/** One line of speech and when it begins. */
export interface Said {
  t: number;
  text: string;
}
export interface Paragraph {
  /** seconds */
  t: number;
  text: string;
}
export interface Transcript {
  kind: 'nct-video-transcript';
  schema: 1;
  /** seconds a paragraph covers */
  step: number;
  paragraphs: Paragraph[];
}

const STAMP = /^\s*((?:\d{1,3}:)?\d{1,2}:\d{2}[.,]\d{1,3})\s+-->\s+((?:\d{1,3}:)?\d{1,2}:\d{2}[.,]\d{1,3})/;
const seconds = (s: string): number => s.replace(',', '.').split(':').reduce((n, x) => n * 60 + Number(x), 0);
const ENTITY: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', lrm: '', rlm: '' };
const plain = (s: string): string =>
  cleanText(
    s
      .replace(/<[^>]{0,200}>/g, '')
      .replace(/&(amp|lt|gt|quot|apos|nbsp|lrm|rlm);/g, (_, e: string) => ENTITY[e] ?? '')
      .replace(/&#(\d{1,7});/g, (_, n: string) => (Number(n) < 0x110000 ? String.fromCodePoint(Number(n)) : '')),
    CAPTION_LIMITS.line,
  );

/** The cues of a WebVTT or SubRip text (at most CAPTION_LIMITS.cues). */
export function parseCues(text: string): Cue[] {
  const out: Cue[] = [];
  let cue: Cue | null = null;
  for (const raw of text.slice(0, CAPTION_LIMITS.chars).split(/\r?\n/)) {
    const m = raw.match(STAMP);
    if (m) {
      if (out.length >= CAPTION_LIMITS.cues) break;
      cue = { start: seconds(m[1]!), end: seconds(m[2]!), lines: [] };
      out.push(cue);
      continue;
    }
    // a cue ends at an empty line; automatic captions use a line of one space inside a cue
    if (raw === '') cue = null;
    else if (cue) {
      const t = plain(raw);
      if (t) cue.lines.push(t);
    }
  }
  return out;
}

/** The lines of speech in order, rolling repeats taken once. */
export function saidLines(cues: readonly Cue[]): Said[] {
  const out: Said[] = [];
  let shown: string[] = [];
  for (const c of cues) {
    // the lines at the top of this cue that end the one before it are shown again, not said again
    let same = 0;
    for (let k = Math.min(shown.length, c.lines.length); k > 0; k--)
      if (c.lines.slice(0, k).every((x, i) => x === shown[shown.length - k + i])) {
        same = k;
        break;
      }
    for (const text of c.lines.slice(same)) out.push({ t: c.start, text });
    if (c.lines.length) shown = c.lines;
  }
  return out;
}

/** Paragraphs of `step` seconds. */
export function paragraphs(said: readonly Said[], step = 30): Paragraph[] {
  const out: Paragraph[] = [];
  let chars = 0;
  for (const s of said) {
    const t = Math.floor(s.t / step) * step;
    chars += s.text.length + 1;
    if (chars > CAPTION_LIMITS.transcript) break;
    const last = out[out.length - 1];
    if (last && last.t === t) last.text += ` ${s.text}`;
    else out.push({ t, text: s.text });
  }
  return out;
}

export const transcriptOf = (captions: string, step = 30): Transcript => ({ kind: 'nct-video-transcript', schema: 1, step, paragraphs: paragraphs(saidLines(parseCues(captions)), step) });

/** A stored transcript, read defensively; null when it is not one. */
export function readTranscript(x: unknown): Transcript | null {
  const o = x as { kind?: unknown; schema?: unknown; step?: unknown; paragraphs?: unknown } | null;
  if (!o || typeof o !== 'object' || o.kind !== 'nct-video-transcript' || o.schema !== 1 || !Array.isArray(o.paragraphs)) return null;
  const ps: Paragraph[] = [];
  for (const p of o.paragraphs.slice(0, 20_000)) {
    const t = (p as { t?: unknown } | null)?.t;
    const text = (p as { text?: unknown } | null)?.text;
    if (typeof t === 'number' && Number.isFinite(t) && t >= 0 && typeof text === 'string') ps.push({ t, text: cleanText(text, 20_000) });
  }
  return { kind: 'nct-video-transcript', schema: 1, step: typeof o.step === 'number' && o.step > 0 ? o.step : 30, paragraphs: ps };
}

/** The paragraphs around a time. */
export const around = (t: Transcript, at: number, spread = 60): Paragraph[] => t.paragraphs.filter((p) => p.t + t.step > at - spread && p.t < at + spread);

/** The paragraphs that hold every word, in any order, whatever the case. */
export function findWords(t: Transcript, words: string): Paragraph[] {
  const ws = words.toLowerCase().split(/\s+/).filter(Boolean);
  return ws.length ? t.paragraphs.filter((p) => ws.every((w) => p.text.toLowerCase().includes(w))) : [];
}
