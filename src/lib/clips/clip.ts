// Page clips (docs/CLIPS.md): reading one clip file as untrusted input. A clip is what the browser extension
// (tools/clipper/) saved of a page the owner had open: `kind: 'nct-clip'`, schema 1. Every field is checked, cleaned
// (cleanText) and capped here, only own keys are read, and the page's HTML and data scripts are not read at all (they
// stay in the file for a person to look at). What a clip's address means (which site, which kind of page, what is never
// saved) is the extension's own table, handed in as ClipSites so the two never disagree. Pure.
import { cleanText } from '../cleanText';

export const CLIP_KIND = 'nct-clip';
export const CLIP_SCHEMA = 1;

export type PageKind = 'deck' | 'event' | 'standings' | 'report' | 'list' | 'other';

/** The extension's site table (tools/clipper/core.js), as the importer needs it. */
export interface ClipSites {
  siteOf(url: string): { id: string; name: string; practice?: boolean } | null;
  denied(url: string): boolean;
  kindOf(url: string): PageKind;
  /** one key per page, however it was linked */
  pageKey(url: string): string;
  cleanUrl(url: string): string;
  /** the page's link says all the page does */
  inAddress(url: string): boolean;
}

export interface ClipTableRow {
  head: boolean;
  cells: string[];
  /** the separate texts inside each cell (image alt texts too), when any cell has more than its plain text */
  parts?: string[][];
  hrefs: string[];
}
export interface ClipTable {
  under: string;
  /** which of the headings that is (-1: before the first) */
  h: number;
  hidden: boolean;
  rows: ClipTableRow[];
}
export interface ClipRow {
  under: string;
  h: number;
  cells: string[];
  alts: string[];
  hrefs: string[];
  hidden: boolean;
}
export interface Clip {
  site: string;
  siteName: string;
  kind: PageKind;
  url: string;
  key: string;
  title: string;
  savedAt: string;
  how: string;
  settled: boolean;
  /** what the extension cut to keep the file small */
  cut: string[];
  lines: string[];
  headings: string[];
  links: { text: string; href: string }[];
  tables: ClipTable[];
  rows: ClipRow[];
  images: string[];
  labels: string[];
  times: { datetime: string; text: string }[];
  published: string;
}

/** The most a clip may hold: a larger file is refused unread, a longer list is cut. */
export const CLIP_LIMITS = { bytes: 8_000_000, lines: 20_000, line: 400, cell: 300, title: 200, url: 4000, headings: 500, links: 4000, tables: 60, tableRows: 4000, cells: 60, parts: 400, rows: 3000, rowCells: 400, hrefs: 20, images: 1500, labels: 1500, times: 300 } as const;
const L = CLIP_LIMITS;

export type ClipResult = { ok: true; clip: Clip } | { ok: false; why: string };

const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
/** An own value only: "__proto__", "constructor" and the like are never read through the prototype. */
const own = (o: Record<string, unknown>, k: string): unknown => (Object.hasOwn(o, k) ? o[k] : undefined);
const list = (v: unknown, most: number): unknown[] => (Array.isArray(v) ? v.slice(0, most) : []);
const objects = (v: unknown, most: number) => list(v, most).filter(isObj);
const texts = (v: unknown, most: number, max: number) => list(v, most).map((x) => cleanText(x, max)).filter(Boolean);

/**
 * One clip file, or one sentence why it is not one. `practice`: also read a clip of the extension's own test pages (only
 * `--show` does).
 */
export function readClip(raw: string, sites: ClipSites, o: { practice?: boolean } = {}): ClipResult {
  if (raw.length > L.bytes) return { ok: false, why: `it is too large to be a clip (over ${L.bytes / 1_000_000} MB)` };
  let v: unknown;
  try {
    v = JSON.parse(raw);
  } catch {
    return { ok: false, why: 'it is not JSON (or the download did not finish)' };
  }
  if (!isObj(v)) return { ok: false, why: 'it holds no JSON object' };
  const kind = own(v, 'kind');
  if (kind !== CLIP_KIND) return { ok: false, why: `it is not a page clip (its kind is ${typeof kind === 'string' ? `“${cleanText(kind, 40)}”` : 'missing'})` };
  const schema = own(v, 'schema');
  if (typeof schema !== 'number' || !Number.isInteger(schema) || schema < 1) return { ok: false, why: 'it has no readable schema number' };
  if (schema > CLIP_SCHEMA) return { ok: false, why: `it was written by a newer clipper (schema ${schema}; this reads ${CLIP_SCHEMA})` };
  const link = (x: unknown) => sites.cleanUrl(cleanText(x, L.url)).slice(0, L.url);
  const url = link(own(v, 'url'));
  const site = url ? sites.siteOf(url) : null;
  if (!site) return { ok: false, why: 'its address is not on one of the clipper’s sites' };
  if (own(v, 'site') !== site.id) return { ok: false, why: 'its site and its address do not agree' };
  if (sites.denied(url)) return { ok: false, why: 'its address is one the clipper never saves (login, account, admin and the like)' };
  if (site.practice && !o.practice) return { ok: false, why: 'it is from the clipper’s own test pages (npm run clips -- --show <file> reads it)' };
  const at = own(v, 'savedAt');
  if (typeof at !== 'string' || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?Z$/.test(at) || Number.isNaN(Date.parse(at))) return { ok: false, why: 'it does not say when it was saved' };
  const hrefs = (x: unknown) => list(x, L.hrefs).map(link).filter(Boolean);
  const cells = (x: unknown, most: number) => list(x, most).map((c) => cleanText(c, L.cell));
  const index = (x: unknown) => (typeof x === 'number' && Number.isInteger(x) && x >= 0 && x < L.headings ? x : -1);
  const text = own(v, 'text');
  let left: number = L.tableRows;
  const clip: Clip = {
    site: site.id,
    siteName: site.name,
    kind: sites.kindOf(url),
    url,
    key: sites.pageKey(url),
    title: cleanText(own(v, 'title'), L.title),
    savedAt: at,
    how: cleanText(own(v, 'how'), 20),
    settled: own(v, 'settled') !== false,
    cut: texts(own(v, 'cut'), 10, 20),
    lines: typeof text === 'string' ? text.split('\n', 4 * L.lines).map((l) => cleanText(l, L.line)).filter(Boolean).slice(0, L.lines) : [],
    headings: list(own(v, 'headings'), L.headings).map((h) => (isObj(h) ? cleanText(own(h, 'text'), L.cell) : '')),
    links: objects(own(v, 'links'), L.links).map((l) => ({ text: cleanText(own(l, 'text'), L.cell), href: link(own(l, 'href')) })).filter((l) => l.href),
    tables: objects(own(v, 'tables'), L.tables).map((t) => {
      const rows = objects(own(t, 'rows'), left);
      left -= rows.length;
      return {
        under: cleanText(own(t, 'under'), L.cell),
        h: index(own(t, 'h')),
        hidden: own(t, 'hidden') === true,
        rows: rows.map((r): ClipTableRow => {
          const parts = own(r, 'parts');
          return {
            head: own(r, 'head') === true,
            cells: cells(own(r, 'cells'), L.cells),
            ...(Array.isArray(parts) ? { parts: list(parts, L.cells).map((p) => cells(p, L.parts).filter(Boolean)) } : {}),
            hrefs: hrefs(own(r, 'hrefs')),
          };
        }),
      };
    }),
    rows: objects(own(v, 'rows'), L.rows).map((r) => ({
      under: cleanText(own(r, 'under'), L.cell),
      h: index(own(r, 'h')),
      cells: cells(own(r, 'cells'), L.rowCells).filter(Boolean),
      alts: texts(own(r, 'alts'), 60, L.cell),
      hrefs: hrefs(own(r, 'hrefs')),
      hidden: own(r, 'hidden') === true,
    })),
    images: texts(own(v, 'images'), L.images, L.cell),
    labels: texts(own(v, 'labels'), L.labels, L.cell),
    times: objects(own(v, 'times'), L.times).map((t) => ({ datetime: cleanText(own(t, 'datetime'), 40), text: cleanText(own(t, 'text'), 80) })),
    published: '',
  };
  const meta = own(v, 'meta');
  if (isObj(meta)) clip.published = cleanText(own(meta, 'article:published_time'), 40);
  if (!clip.lines.length && !clip.tables.length && !clip.rows.length && !clip.links.length) return { ok: false, why: 'there is nothing on it to read' };
  return { ok: true, clip };
}

/** The UTC day a clip was saved. */
export const clipDay = (c: Pick<Clip, 'savedAt'>): string => c.savedAt.slice(0, 10);

/** What a clip says, without when and how it was saved: two clips with the same content are the same page twice. */
export function contentOf(c: Clip): string {
  const { savedAt: _at, how: _how, settled: _settled, ...rest } = c;
  return JSON.stringify(rest);
}

const rowKeys = (c: Clip): Set<string> => new Set([...c.tables.flatMap((t) => t.rows.map((r) => r.cells.join('\t'))), ...c.rows.map((r) => r.cells.join('\t'))]);

/**
 * Whether `a` adds nothing to `b`: nearly every row and line of it is on `b` too (a few may have changed, such as "2
 * minutes ago"). A later clip of the same page after "load more" holds the earlier one; another page of a paged table
 * does not, although most of what surrounds the table is the same.
 */
export function heldBy(a: Clip, b: Clip): boolean {
  const share = (x: ReadonlySet<string>, y: ReadonlySet<string>) => (x.size ? [...x].filter((k) => y.has(k)).length / x.size : 1);
  return share(rowKeys(a), rowKeys(b)) >= 0.98 && share(new Set(a.lines), new Set(b.lines)) >= 0.9;
}
