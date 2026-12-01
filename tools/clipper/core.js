// The clipper's rules, pure (no browser calls), so the tests run them in Node and `npm run clips` reads the same ones:
// which site an address is on, what kind of page it is, what is never saved, how an address is cleaned, how a clip is put
// together and named, and which page "Open next" would open.
import { SITES } from './sites.js';

export const CLIP_KIND = 'nct-clip';
export const CLIP_SCHEMA = 1;
export const CLIPPER_VERSION = '1.0.0';
/** The folder under Downloads. */
export const CLIP_DIR = 'nct-clips';

/** The most a clip holds (characters for texts, entries for lists; bytes for the whole clip). digest.js gets this object. */
export const LIMITS = {
  bytes: 5_000_000,
  text: 600_000,
  html: 3_000_000,
  data: 1_200_000,
  cell: 300,
  headings: 500,
  links: 4000,
  tables: 60,
  tableRows: 4000,
  rows: 3000,
  rowCells: 400,
  images: 1500,
  labels: 1500,
  times: 300,
  leaves: 60_000,
};

/** Parts of a path that are never saved or opened, on any site (a whole path part, a file ending such as ".aspx" left off). */
const COMMON_DENY =
  /^(?:log-?in|log-?out|log-?on|log-?off|sign-?in|sign-?up|sign-?out|register|registration|auth|authorize|oauth2?|sso|callback|account|accounts|my-?account|settings?|preferences|profile|profiles|users?|u|me|my|messages?|inbox|chats?|notifications?|payments?|pay|checkout|cart|billing|invoices?|orders?|wallet|subscriptions?|admin|administration|administrator|dashboard|password|passwords|reset|verify|api|edit|create|new|manage|organizer|moderation|@.*)$/;

/** A query parameter, or a key of the page's data, that looks like a token, a session or a way to reach someone. */
export const SECRET = 'token|sess|secret|passw|pwd|csrf|xsrf|jwt|api[-_]?key|signature|credential|^sid$|^sig$|^auth|^code$|^key$|^e?-?mail|^otp$|^ticket$';
const SECRET_PARAM = new RegExp(SECRET, 'i');
const JWT = /^ey[\w-]{8,}\.[\w-]+\.[\w-]+$/;
/** Parameters that say where a visitor came from, not which page this is. */
const TRACKING = /^(?:utm_.*|fbclid|gclid|msclkid|ref|referrer|source)$/i;

const asUrl = (url) => {
  try {
    return new URL(url);
  } catch {
    return null;
  }
};

/** The path as a server would read it: escapes undone, repeated slashes as one, lower case, no slash at the end. */
export function pathOf(url) {
  const u = asUrl(url);
  if (!u) return '';
  let p = u.pathname;
  try {
    p = decodeURIComponent(p);
  } catch {
    // a malformed escape: compared as written
  }
  return p.replace(/[/\\]+/g, '/').toLowerCase().replace(/(.)\/$/, '$1');
}

/** The site an address is on, or null. https only (the test pages on this computer may be http). */
export function siteOf(url, sites = SITES) {
  const u = asUrl(url);
  if (!u) return null;
  const host = u.hostname.toLowerCase();
  const site = sites.find((s) => s.hosts.includes(host) || (s.subdomains && s.hosts.some((h) => host.endsWith(`.${h}`)))) ?? null;
  if (!site) return null;
  if (u.protocol !== 'https:' && !(site.practice && u.protocol === 'http:')) return null;
  return site;
}

/** Whether this address is one that is never saved or opened. */
export function denied(site, url) {
  const p = pathOf(url);
  if (site.deny.some((r) => r.test(p))) return true;
  return p.split('/').some((part) => COMMON_DENY.test(part.replace(/\.(?:aspx?|php|html?)$/, '')));
}

const pageOf = (site, url) => site.pages.find((x) => x.path.test(pathOf(url))) ?? null;

/** What kind of page it is: deck, event, standings, report, list, or other. */
export const kindOf = (site, url) => pageOf(site, url)?.kind ?? 'other';

/** Whether a page's link holds everything the page does. */
export const inAddress = (site, url) => pageOf(site, url)?.inAddress === true;

/** Whether collect mode may save it. */
export const collectable = (site, url) => !denied(site, url) && site.collect.some((r) => r.test(pathOf(url)));

/** Why this address cannot be saved, in one sentence, or ''. */
export function refusal(url, sites = SITES) {
  if (!url) return 'The clipper cannot see this page.';
  const site = siteOf(url, sites);
  if (!site) return 'This is not one of the clipper’s sites.';
  if (denied(site, url)) return 'This looks like a login, account, message, payment or admin page: never saved.';
  return '';
}

/** An address without its fragment, any user name in it, and query parameters that look like tokens or sessions. */
export function cleanUrl(url) {
  const u = asUrl(url);
  if (!u) return '';
  u.hash = '';
  u.username = '';
  u.password = '';
  const drop = [...u.searchParams].filter(([k, v]) => SECRET_PARAM.test(k) || JWT.test(v)).map(([k]) => k);
  for (const k of drop) u.searchParams.delete(k);
  return u.href;
}

/** One key per page, however it was linked: no "www.", no slash at the end, no parameters that only say where you came from. */
export function pageKey(url) {
  const u = asUrl(cleanUrl(url));
  if (!u) return '';
  const q = [...u.searchParams].filter(([k]) => !TRACKING.test(k)).sort(([a, x], [b, y]) => (a < b ? -1 : a > b ? 1 : x < y ? -1 : x > y ? 1 : 0));
  return u.hostname.toLowerCase().replace(/^www\./, '') + u.pathname.replace(/\/+$/, '') + (q.length ? `?${new URLSearchParams(q)}` : '');
}

/** A file-name piece from the path alone: never from the title, which may name a player. */
export function slugOf(url) {
  const s = pathOf(url)
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60)
    .replace(/-+$/, '');
  return s || 'page';
}

const two = (n) => String(n).padStart(2, '0');
/** yyyymmdd-hhmmss in this computer's time. */
export const stampOf = (d) => `${d.getFullYear()}${two(d.getMonth() + 1)}${two(d.getDate())}-${two(d.getHours())}${two(d.getMinutes())}${two(d.getSeconds())}`;
/** yyyy-mm-dd in this computer's time. */
export const dayOf = (d) => `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;

export const fileOf = (site, url, when) => `${CLIP_DIR}/${site.id}/${stampOf(when)}-${slugOf(url)}.json`;

const bytes = (s) => new TextEncoder().encode(s).length;

/**
 * The clip of a digested page (digest.js), at most LIMITS.bytes as JSON: the rendered HTML goes first, then the data
 * scripts, then the end of the text; `cut` says what.
 */
export function buildClip(site, page, { when, how, settled = true, limits = LIMITS }) {
  const clip = {
    kind: CLIP_KIND,
    schema: CLIP_SCHEMA,
    clipper: CLIPPER_VERSION,
    site: site.id,
    url: cleanUrl(page.url),
    title: String(page.title ?? '').slice(0, 500),
    savedAt: when.toISOString(),
    how,
    settled,
    text: page.text,
    headings: page.headings,
    links: page.links.map((l) => ({ text: l.text, href: cleanUrl(l.href) })).filter((l) => l.href),
    tables: page.tables,
    rows: page.rows,
    images: page.images,
    labels: page.labels,
    times: page.times,
    meta: page.meta,
    data: page.data,
    html: page.html,
    cut: [...page.cut],
  };
  for (const x of [...clip.rows, ...clip.tables.flatMap((t) => t.rows)]) if (x.hrefs) x.hrefs = x.hrefs.map(cleanUrl).filter(Boolean);
  const over = () => bytes(JSON.stringify(clip)) - limits.bytes;
  if (over() > 0 && clip.html) {
    const keep = Math.max(0, clip.html.length - 2 * over());
    clip.html = clip.html.slice(0, keep);
    clip.cut.push('html');
    if (over() > 0) clip.html = '';
  }
  if (over() > 0 && clip.data.length) {
    clip.data = [];
    clip.cut.push('data');
  }
  if (over() > 0) {
    clip.text = clip.text.slice(0, Math.max(0, clip.text.length - 2 * over()));
    clip.cut.push('text');
  }
  if (over() > 0) {
    clip.rows = [];
    clip.links = clip.links.slice(0, 500);
    clip.cut.push('rows', 'links');
  }
  clip.cut = [...new Set(clip.cut)];
  return clip;
}

/** What a page's links of interest are: deck, event, standings and report pages of the same site, each once, in page order. */
export function interesting(site, url, links, sites = SITES) {
  const here = pageKey(url);
  const out = [];
  const seen = new Set();
  for (const l of links) {
    const href = cleanUrl(l.href);
    if (!href || siteOf(href, sites)?.id !== site.id || denied(site, href)) continue;
    const kind = kindOf(site, href);
    if (kind === 'other' || kind === 'list') continue;
    const key = pageKey(href);
    if (key === here) continue;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({ kind, key, href, text: String(l.text ?? '').slice(0, 120), inAddress: inAddress(site, href) });
  }
  return out;
}

/**
 * The one page "Open next unsaved page" opens. On a deck page the list you came from goes first (so a deck page's own
 * links to other decks do not lead away from the event you are working through), elsewhere the page's own links. Saved
 * pages, pages already opened from this list in this tab, pages whose list is in their link, and the page itself are
 * passed over.
 */
export function chooseNext({ kind, here, links, list = [], saved, opened = [] }) {
  const open = (l) => !l.inAddress && l.key !== here && !saved.has(l.key) && !opened.includes(l.key);
  const own = links.filter(open);
  const from = list.filter(open);
  return (kind === 'deck' ? [...from, ...own] : [...own, ...from])[0] ?? null;
}

/** The saved-pages record with one page added: { key: ISO time }, the oldest dropped past `most`. */
export function addSaved(record, key, at, most = 5000) {
  const all = Object.entries({ ...record, [key]: at });
  if (all.length > most) all.sort(([, a], [, b]) => (a < b ? -1 : a > b ? 1 : 0)).splice(0, all.length - most);
  return Object.fromEntries(all);
}

/** How many pages were saved on this day (this computer's). */
export const savedOn = (record, day) => Object.values(record).filter((at) => dayOf(new Date(at)) === day).length;
