// The page clipper (tools/clipper/, docs/CLIPS.md): the guard on its source (it may never request anything by itself), its
// pure rules, the digest of a page on a tiny fake document, and the service worker and the collect script on a fake
// browser. Every page here is invented; nothing is fetched.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { addSaved, buildClip, chooseNext, cleanUrl, collectable, denied, fileOf, interesting, kindOf, LIMITS, pageKey, refusal, savedOn, siteOf, slugOf, type PageLink } from '../tools/clipper/core.js';
import { SITES } from '../tools/clipper/sites.js';
import { digest, fakeDocument, page } from './clipperDom';
import { digestPage } from '../tools/clipper/digest.js';

const DIR = path.resolve(__dirname, '../tools/clipper');
const read = (f: string) => fs.readFileSync(path.join(DIR, f), 'utf8');
const SOURCES = fs.readdirSync(DIR).filter((f) => /\.(?:js|html|json|css)$/.test(f));
const manifest = JSON.parse(read('manifest.json')) as Record<string, any>;
const site = (id: string) => SITES.find((s) => s.id === id)!;

const DECK = 'https://choom.gg/decks/01234567-89ab-4cde-8f01-23456789abcd';
const DECK2 = 'https://choom.gg/decks/11234567-89ab-4cde-8f01-23456789abcd';
const EVENT = 'https://choom.gg/events/tournaments/invented-cup';

describe('the guard: what the extension’s source may never hold', () => {
  it('reads every source file', () => {
    expect(SOURCES).toEqual(expect.arrayContaining(['background.js', 'collect.js', 'core.js', 'digest.js', 'manifest.json', 'offscreen.html', 'offscreen.js', 'popup.html', 'popup.js', 'sites.js']));
    // nothing executable hides in a folder of it but the two test pages, which hold no script
    for (const e of fs.readdirSync(DIR, { withFileTypes: true })) if (e.isDirectory()) expect(e.name).toBe('test');
    for (const f of fs.readdirSync(path.join(DIR, 'test'))) expect(read(`test/${f}`)).not.toMatch(/<script|https?:\/\//i);
  });

  it.each([
    ['requests', /fetch\s*\(|XMLHttpRequest|WebSocket|EventSource|sendBeacon|WebTransport|RTCPeerConnection/],
    ['repeats and alarms', /setInterval|chrome\.alarms|requestAnimationFrame|"alarms"/],
    ['more tabs or windows', /tabs\.create|tabs\.duplicate|windows\.create|window\.open|target\s*=\s*['"]?_blank/],
    ['cookies, traffic, history and the site’s storage', /cookies|webRequest|declarativeNetRequest|chrome\.history|browsingData|localStorage|sessionStorage|indexedDB|document\.cookie/],
    ['code that is not in the folder', /eval\s*\(|new Function|importScripts|import\s*\(|<script[^>]+https?:|src\s*=\s*["']https?:|insertAdjacentHTML|innerHTML\s*=|document\.write/],
    ['pressing things on the page', /\.click\s*\(|\.submit\s*\(|requestSubmit|dispatchEvent|\.focus\s*\(/],
    ['moving the page by itself', /location\s*=|location\.(?:assign|replace|reload|href\s*=)|history\.(?:pushState|replaceState|go|back|forward)|tabs\.reload|tabs\.goForward|tabs\.goBack/],
    ['a debugger or native programs', /chrome\.debugger|nativeMessaging|connectNative/],
  ])('%s', (_what, pattern) => {
    for (const f of SOURCES) expect(read(f).match(pattern)?.[0] ?? null, f).toBeNull();
  });

  it('moves a tab in one place only, and waits only in the collect script, twice, once each', () => {
    const all = SOURCES.map(read).join('\n');
    expect(all.match(/tabs\.update\s*\(/g)).toHaveLength(1);
    expect(all.match(/setTimeout\s*\(/g)).toHaveLength(2);
    expect(read('collect.js').match(/setTimeout\s*\(/g)).toHaveLength(2);
  });

  it('asks for no more than it needs, and no host without the person switching it on', () => {
    expect(manifest.permissions.sort()).toEqual(['activeTab', 'downloads', 'offscreen', 'scripting', 'storage']);
    expect(manifest.host_permissions).toBeUndefined();
    expect(manifest.optional_permissions).toBeUndefined();
    expect(manifest.content_scripts).toBeUndefined();
    expect(manifest.web_accessible_resources).toBeUndefined();
    expect(manifest.externally_connectable).toBeUndefined();
    expect([...manifest.optional_host_permissions].sort()).toEqual([...SITES.flatMap((s) => s.origins)].sort());
    for (const o of manifest.optional_host_permissions) expect(o).toMatch(/^https:\/\/(?:\*\.)?(?:melee\.gg|choom\.gg|cyberpunk-tcg-sim\.online)\/\*$/);
    // the browser itself refuses any request from the extension's own pages
    expect(manifest.content_security_policy.extension_pages).toBe("default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'");
    expect(manifest.manifest_version).toBe(3);
    expect(read('background.js')).toContain('persistAcrossSessions: false');
  });

  it('loads in Chrome, Edge and Firefox: one background script, a service worker there and an event page here', () => {
    // Chrome and Edge (121 and later) take the service worker and pass over `scripts`; Firefox takes `scripts`
    expect(manifest.background).toEqual({ service_worker: 'background.js', scripts: ['background.js'], type: 'module' });
    expect(manifest.minimum_chrome_version).toBe('121');
    expect(manifest.browser_specific_settings).toEqual({
      gecko: { id: 'page-clipper@night-city-trainer', strict_min_version: '128.0', data_collection_permissions: { required: ['none'] } },
    });
    expect(manifest.incognito).toBe('not_allowed');
  });

  it('names one version', () => {
    expect(read('core.js')).toContain(`CLIPPER_VERSION = '${manifest.version}'`);
  });
});

describe('sites, kinds and what is never saved', () => {
  it('knows its sites by host, over https only', () => {
    expect(siteOf('https://melee.gg/x')?.id).toBe('melee');
    expect(siteOf('https://www.melee.gg/x')?.id).toBe('melee');
    expect(siteOf('https://choom.gg/x')?.id).toBe('choom');
    expect(siteOf('https://cyberpunk-tcg-sim.online/meta')?.id).toBe('sim');
    for (const u of ['http://melee.gg/x', 'https://notmelee.gg/x', 'https://melee.gg.example.com/x', 'https://sub.choom.gg/x', 'https://example.com', 'javascript:alert(1)', 'file:///c:/x', '', 'nonsense']) expect(siteOf(u), u).toBeNull();
    expect(siteOf('http://localhost:8000/test/event.html')?.id).toBe('practice');
  });

  it('tells the kinds of page apart', () => {
    const kind = (u: string) => kindOf(siteOf(u)!, u);
    expect(kind(DECK)).toBe('deck');
    expect(kind(EVENT)).toBe('event');
    expect(kind(`${EVENT}/decklists/01234567-89ab-4cde-8f01-23456789abcd`)).toBe('deck');
    expect(kind('https://choom.gg/events/tournaments/')).toBe('list');
    expect(kind('https://choom.gg/meta')).toBe('report');
    expect(kind('https://choom.gg/blog/x')).toBe('other');
    expect(kind('https://cyberpunk-tcg-sim.online/meta/season-1/')).toBe('report');
    expect(kind('https://cyberpunk-tcg-sim.online/deck-builder/?deck=cb-x:1')).toBe('deck');
    expect(kind('https://melee.gg/Tournament/View/12345')).toBe('event');
    expect(kind('https://melee.gg/Decklist/View/abc-def')).toBe('deck');
  });

  it.each([
    'https://melee.gg/Account/SignIn',
    'https://melee.gg/Login.aspx',
    'https://melee.gg/Profile/Index/somebody',
    'https://melee.gg/messages',
    'https://melee.gg/%61ccount/x',
    'https://melee.gg//Admin//x',
    'https://melee.gg/tournament/view/1/checkout',
    'https://choom.gg/admin',
    'https://choom.gg/API/decks',
    'https://choom.gg/settings/profile',
    'https://choom.gg/u/somebody',
    'https://choom.gg/@somebody',
    'https://choom.gg/decks/x/edit',
    'https://cyberpunk-tcg-sim.online/dashboard',
    'https://cyberpunk-tcg-sim.online/metrics/x',
    'https://cyberpunk-tcg-sim.online/api/x',
  ])('never saves %s', (u) => {
    expect(denied(siteOf(u)!, u)).toBe(true);
    expect(collectable(siteOf(u)!, u)).toBe(false);
    expect(refusal(u)).toMatch(/never saved/);
  });

  it('collect mode saves only the listed paths; the button saves any page that is not denied', () => {
    expect(collectable(site('choom'), DECK)).toBe(true);
    expect(collectable(site('choom'), 'https://choom.gg/blog/x')).toBe(false);
    expect(refusal('https://choom.gg/blog/x')).toBe('');
    expect(collectable(site('sim'), 'https://cyberpunk-tcg-sim.online/deck-builder?deck=cb-x:1')).toBe(false);
    expect(refusal('https://example.com/x')).toMatch(/not one of/);
    expect(refusal(undefined)).toMatch(/cannot see/);
  });

  it('cleans addresses, keys a page once, and names files from the path alone', () => {
    expect(cleanUrl('https://u:p@melee.gg/a?page=2&access_token=x&sid=1&Session=q#frag')).toBe('https://melee.gg/a?page=2');
    expect(cleanUrl('https://melee.gg/a?q=eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxIn0.abc')).toBe('https://melee.gg/a');
    const sim = 'https://cyberpunk-tcg-sim.online/deck-builder/?deck=cb-a:1,cb-b:2&name=X';
    expect(cleanUrl(sim)).toBe(sim); // nothing to drop: as written
    expect(cleanUrl('nonsense')).toBe('');
    expect(pageKey('https://www.choom.gg/decks/1/?utm_source=x#y')).toBe(pageKey('https://choom.gg/decks/1'));
    expect(pageKey('https://melee.gg/t?page=2')).not.toBe(pageKey('https://melee.gg/t?page=3'));
    expect(slugOf('https://melee.gg/Decklist/View/AbC-1')).toBe('decklist-view-abc-1');
    expect(slugOf('https://melee.gg/')).toBe('page');
    expect(slugOf(`https://melee.gg/${'x'.repeat(300)}`).length).toBeLessThanOrEqual(60);
    expect(fileOf(site('melee'), 'https://melee.gg/Tournament/View/1', new Date(2026, 11, 1, 9, 5, 7))).toBe('nct-clips/melee/20261201-090507-tournament-view-1.json');
  });
});

describe('the next page', () => {
  const link = (n: number, extra: Partial<PageLink> = {}): PageLink => ({ kind: 'deck', key: `k${n}`, href: `https://choom.gg/${n}`, text: `${n}`, inAddress: false, ...extra });

  it('lists the deck, event, standings and report pages of the same site, each once', () => {
    const links = interesting(site('choom'), EVENT, [
      { text: 'a', href: DECK },
      { text: 'a again', href: `${DECK}#x` },
      { text: 'this page', href: `${EVENT}/` },
      { text: 'elsewhere', href: 'https://example.com/decks/1' },
      { text: 'another site of ours', href: 'https://melee.gg/Decklist/View/1' },
      { text: 'admin', href: 'https://choom.gg/admin' },
      { text: 'blog', href: 'https://choom.gg/blog/x' },
      { text: 'list', href: 'https://choom.gg/decks' },
    ]);
    expect(links.map((l) => l.text)).toEqual(['a']);
  });

  it('opens one unsaved page: the page’s own links first, but on a deck page the list you came from', () => {
    const links = [link(1), link(2), link(3)];
    expect(chooseNext({ kind: 'event', here: 'e', links, saved: new Set(['k1']) })?.key).toBe('k2');
    expect(chooseNext({ kind: 'event', here: 'e', links, saved: new Set(['k1']), opened: ['k2'] })?.key).toBe('k3');
    expect(chooseNext({ kind: 'deck', here: 'k1', links: [link(9)], list: links, saved: new Set(['k1']) })?.key).toBe('k2');
    expect(chooseNext({ kind: 'deck', here: 'k1', links: [link(9)], saved: new Set() })?.key).toBe('k9');
    expect(chooseNext({ kind: 'event', here: 'e', links: [link(1, { inAddress: true })], saved: new Set() })).toBeNull();
    expect(chooseNext({ kind: 'event', here: 'k1', links: [link(1)], saved: new Set() })).toBeNull();
  });

  it('remembers saved pages, the oldest dropped first', () => {
    const r = addSaved({ a: '2026-11-01T00:00:00.000Z', b: '2026-11-02T00:00:00.000Z' }, 'c', '2026-12-01T12:00:00.000Z', 2);
    expect(Object.keys(r).sort()).toEqual(['b', 'c']);
    const d = new Date('2026-12-01T12:00:00.000Z');
    expect(savedOn(r, `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`)).toBe(1);
  });
});

describe('the digest of a page', () => {
  const HTML = page(
    `<!-- a comment --><nav><a href="/events/tournaments/invented-cup?access_token=zzz">The cup</a> <a href="mailto:a@b.c">mail</a> <a>no address</a></nav>
     <h1>An invented list</h1>
     <h2>Units</h2>
     <ul><li><span>3</span><span>Card A</span><span>5</span></li><li><div>2x</div><a href="/c/b">Card <b>B</b></a></li><li><img alt="Card C" src="x"><em>1</em></li></ul>
     <table><tr><th>Place</th><th>Legends</th></tr><tr onclick="evil()"><td>1st</td><td><img alt="L1"><img alt="L2"> <a href="${DECK}">list</a></td></tr></table>
     <form><input type="text" value="typed"><textarea>typed too</textarea><select><option selected>chosen</option></select></form>
     <p style="color:red" data-user-token="t0" data-kind="x">Text &amp; more. <time datetime="2026-11-29">29 Nov</time></p>
     <script>var s = "executable";</script><script type="application/json" id="d">{"a":1,"email":"x@y.z","deep":{"sessionId":"s","b":[2]}}</script>
     <script type="application/ld+json">{"broken</script><style>.x{}</style><iframe src="https://x"></iframe>
     <div aria-label="Some Legend, RAM 2"></div>`,
    'An invented list | Site',
    '<meta property="og:title" content="OG"><meta name="csrf-token" content="secret-value">',
  );
  const d = digest(HTML, EVENT);

  it('keeps text, headings, links, tables, rows, image texts, labels, times and data', () => {
    expect(d.refuse).toBeUndefined();
    expect(d.url).toBe(EVENT);
    expect(d.title).toBe('An invented list | Site');
    expect(d.headings).toEqual([{ level: 1, text: 'An invented list' }, { level: 2, text: 'Units' }]);
    expect(d.text).toContain('Text & more.');
    expect(d.links.map((l) => l.href)).toEqual([`${EVENT}?access_token=zzz`, 'https://choom.gg/c/b', DECK]); // cleaned when the clip is built
    expect(d.links[1]!.text).toBe('Card B');
    expect(d.tables).toHaveLength(1);
    expect(d.tables[0]).toMatchObject({ under: 'Units', hidden: false });
    expect(d.tables[0]!.rows[0]).toEqual({ head: true, cells: ['Place', 'Legends'] });
    expect(d.tables[0]!.rows[1]).toEqual({ head: false, cells: ['1st', 'list'], parts: [['1st'], ['L1', 'L2', 'list']], hrefs: [DECK] });
    expect(d.rows.map((r) => [r.under, r.cells, r.alts ?? null])).toEqual([
      ['Units', ['3', 'Card A', '5'], null],
      ['Units', ['2x', 'Card', 'B'], null],
      ['Units', ['1'], ['Card C']],
    ]);
    expect(d.images).toEqual(['Card C', 'L1', 'L2']);
    expect(d.labels).toEqual(['Some Legend, RAM 2']);
    expect(d.times).toEqual([{ datetime: '2026-11-29', text: '29 Nov' }]);
    expect(d.meta).toEqual({ 'og:title': 'OG' });
    expect(d.data).toEqual([{ id: 'd', type: 'application/json', value: { a: 1, deep: { b: [2] } } }]);
  });

  it('keeps no script, style, comment, event attribute, typed value, token or private value', () => {
    const all = JSON.stringify(d);
    for (const x of ['executable', 'typed', 'chosen', 'evil', 'onclick', 'a comment', 'color:red', 't0', 'secret-value', 'x@y.z', 'sessionId', '<iframe', '.x{}']) expect(all, x).not.toContain(x);
    expect(d.html).toContain('data-kind="x"');
    const clip = buildClip(site('choom'), d, { when: new Date('2026-12-01T10:00:00Z'), how: 'button' });
    expect(JSON.stringify(clip)).not.toContain('zzz');
    expect(clip).toMatchObject({ kind: 'nct-clip', schema: 1, site: 'choom', url: EVENT, savedAt: '2026-12-01T10:00:00.000Z', how: 'button', settled: true });
  });

  it('runs with nothing from outside itself (the browser sends the function’s text alone)', () => {
    const alone = vm.runInNewContext(`(${digestPage.toString()})`, { URL, performance }) as typeof digestPage;
    const doc = fakeDocument(HTML, EVENT);
    expect(JSON.parse(JSON.stringify(alone({ ...LIMITS, secret: 'token|sess' }, doc))).rows).toHaveLength(3);
  });

  it('a login box that is not on screen does not stop a save, and nothing of it is kept', () => {
    const got = digestPage({ ...LIMITS, secret: 'token|sess' }, fakeDocument(page('<p>Hello</p><form><input type="password" value="hunter2" hidden></form>'), EVENT));
    expect(got.refuse).toBeUndefined();
    expect(JSON.stringify(got)).not.toMatch(/hunter2|type="password"/);
  });

  it.each([
    ['a password field', page('<p>Hello</p><form><input type="PASSWORD"></form>'), /password field/],
    ['a bot check by title', page('<p>Please wait</p>', 'Just a moment...'), /bot check/],
    ['a bot check by script', page('<p>x</p><script>window._cf_chl_opt={}</script>'), /bot check/],
    ['a bot check by form', page('<p>x</p><form id="challenge-form"></form>'), /bot check/],
    ['a bot check by words', page('<p>Verify you are human by completing the action below.</p>'), /bot check/],
    ['a block', page('<p>Sorry, you have been blocked</p>', 'choom.gg'), /bot check or a block/],
    ['an error page by title', page('<p>Nope</p>', '404 Not Found'), /error page/],
    ['an error page by words', page('<p>Something went wrong. Try again.</p>'), /error page/],
    ['an empty page', page(''), /nothing to read/],
  ])('refuses %s and keeps nothing', (_w, html, why) => {
    const r = digest(html, EVENT);
    expect(r.refuse).toMatch(why);
    expect(Object.keys(r)).toEqual(['refuse']);
  });

  it('refuses a page the site answered with an error, and is not put off by numbers', () => {
    expect(digest(page('<p>Fine</p>'), EVENT, LIMITS, 503).refuse).toMatch(/503/);
    expect(digest(page('<p>500 players came. 404 decks.</p>'), EVENT, LIMITS, 200).refuse).toBeUndefined();
  });

  it('says what it cut, and a clip never passes its size', () => {
    const rows = Array.from({ length: 400 }, (_, i) => `<div><b>${i % 9}</b><i>Name number ${i}</i></div>`).join('');
    const small = digest(page(rows), EVENT, { ...LIMITS, rows: 50, html: 500, text: 300 });
    expect(small.rows).toHaveLength(50);
    expect(small.cut.sort()).toEqual(['html', 'rows', 'text']);
    const limits = { ...LIMITS, bytes: 20_000 };
    const clip = buildClip(site('choom'), digest(page(rows), EVENT), { when: new Date(), how: 'key', limits });
    expect(JSON.stringify(clip).length).toBeLessThanOrEqual(20_000);
    expect(clip.cut).toContain('html');
  });
});

// ---------------------------------------------------------------- the background script on a fake browser
// Chrome and Edge run it as a service worker, where an offscreen page holds each file; Firefox runs it as an event page,
// which has no offscreen API and holds the file itself. Every test below runs on both.

type Browser = 'chrome' | 'firefox';
let BROWSER: Browser = 'chrome';

type Listener = (...a: any[]) => any;
interface Fake {
  chrome: any;
  files: { filename: string; json: string }[];
  updates: any[];
  badges: string[];
  titles: string[];
  fire: (name: string, ...a: any[]) => any;
  send: (msg: any, sender?: any) => Promise<any>;
  tab: any;
  pageDoc: ReturnType<typeof fakeDocument>;
  granted: string[];
  scripts: any[];
  injected: any[];
  session: Record<string, any>;
  local: Record<string, any>;
  /** Files held for the downloads and not yet let go (an offscreen page, or an object URL). */
  held: number;
  base: string;
}

async function extension(html: string, url: string, browser: Browser = BROWSER): Promise<Fake> {
  const listeners: Record<string, Listener[]> = {};
  const on = (name: string) => ({ addListener: (l: Listener) => void (listeners[name] ??= []).push(l) });
  const store = (o: Record<string, any>) => ({
    get: async (k: string) => (k in o ? { [k]: structuredClone(o[k]) } : {}),
    set: async (v: Record<string, any>) => void Object.assign(o, structuredClone(v)),
    remove: async (k: string) => void delete o[k],
  });
  const f = { files: [], updates: [], badges: [], titles: [], granted: [], scripts: [], injected: [], session: {}, local: {}, tab: { id: 7, url, status: 'complete', active: true }, pageDoc: fakeDocument(html, url), held: 0 } as unknown as Fake;
  f.base = browser === 'firefox' ? 'moz-extension://ext/' : 'chrome-extension://ext/';
  const fileUrl = `blob:${f.base}1`;
  let blob: string | Blob = '';
  if (browser === 'firefox')
    vi.spyOn(URL, 'createObjectURL').mockImplementation((b) => {
      blob = b as Blob;
      f.held++;
      return fileUrl;
    });
  if (browser === 'firefox')
    vi.spyOn(URL, 'revokeObjectURL').mockImplementation((u) => {
      expect(u).toBe(fileUrl);
      f.held--;
    });
  const links = () => [...(html.matchAll(/<a[^>]*href="([^"]+)"[^>]*>(.*?)<\/a>/g))].map((m) => ({ href: new URL(m[1]!, f.tab.url).href, innerText: m[2]! }));
  f.chrome = {
    runtime: {
      id: 'ext',
      getURL: (p: string) => `${f.base}${p}`,
      getContexts: browser === 'firefox' ? undefined : async () => [],
      onMessage: on('message'),
      onStartup: on('startup'),
      onInstalled: on('installed'),
      sendMessage: async (m: any) => {
        expect(browser).toBe('chrome');
        expect(m.to).toBe('offscreen');
        blob = m.json;
        return { url: fileUrl };
      },
    },
    storage: { local: store(f.local), session: store(f.session) },
    downloads: {
      onChanged: on('download'),
      download: async (o: any) => {
        expect(o).toMatchObject({ url: fileUrl, saveAs: false, conflictAction: 'uniquify' });
        expect(f.held).toBe(1);
        f.files.push({ filename: o.filename, json: typeof blob === 'string' ? blob : await blob.text() });
        return f.files.length;
      },
      search: async () => [{ state: 'complete' }],
    },
    offscreen:
      browser === 'firefox'
        ? undefined
        : {
            createDocument: async (o: any) => {
              expect(o).toMatchObject({ url: 'offscreen.html', reasons: ['BLOBS'] });
              f.held++;
            },
            closeDocument: async () => {
              if (!f.held) throw new Error('No current offscreen document.');
              f.held--;
            },
          },
    action: { setBadgeText: async (o: any) => void f.badges.push(o.text), setBadgeBackgroundColor: async () => {}, setTitle: async (o: any) => void f.titles.push(o.title) },
    tabs: { get: async () => f.tab, update: async (id: number, o: any) => void f.updates.push([id, o]), onUpdated: on('updated'), onRemoved: on('removed') },
    scripting: {
      executeScript: async (o: any) => {
        f.injected.push(o.files ?? o.func.name);
        if (!o.func) return [];
        if (o.func.name === 'digestPage') return [{ result: digestPage(o.args[0], f.pageDoc) }];
        vi.stubGlobal('document', { links: links() });
        const result = o.func();
        vi.unstubAllGlobals();
        vi.stubGlobal('chrome', f.chrome);
        return [{ result }];
      },
      getRegisteredContentScripts: async () => f.scripts,
      registerContentScripts: async (s: any[]) => void f.scripts.push(...s),
      unregisterContentScripts: async () => void f.scripts.splice(0),
    },
    permissions: {
      contains: async (o: any) => o.origins.every((x: string) => f.granted.includes(x)),
      remove: async (o: any) => void (f.granted = f.granted.filter((x) => !o.origins.includes(x))),
      onAdded: on('granted'),
      onRemoved: on('ungranted'),
    },
    commands: { onCommand: on('command') },
  };
  f.fire = async (name, ...a) => {
    for (const l of listeners[name] ?? []) await l(...a);
  };
  f.send = (msg, sender = { id: 'ext', url: `${f.base}popup.html` }) =>
    new Promise((resolve) => {
      let used = false;
      for (const l of listeners.message!) used = l({ to: 'background', tabId: 7, ...msg }, sender, resolve) === true || used;
      if (!used) resolve('not heard');
    });
  vi.stubGlobal('chrome', f.chrome);
  vi.resetModules();
  // @ts-expect-error the service worker is plain JavaScript without types
  await import('../tools/clipper/background.js');
  return f;
}

const PAGE = page(`<h1>The invented cup</h1><p>Some words here.</p><a href="${DECK}">one</a><a href="${DECK2}">two</a><a href="https://choom.gg/admin">x</a>`);

describe.each(['chrome', 'firefox'] as const)('the background script on a fake %s', (browser) => {
  beforeEach(() => void (BROWSER = browser));
  afterEach(() => {
    BROWSER = 'chrome';
    vi.restoreAllMocks();
  });

  it('does nothing until something is pressed', async () => {
    const f = await extension(PAGE, EVENT);
    expect(f.files).toEqual([]);
    expect(f.injected).toEqual([]);
    expect(f.updates).toEqual([]);
  });

  it('saves the open page as one file when asked, and remembers it', async () => {
    const f = await extension(PAGE, EVENT);
    expect(await f.send({ type: 'save' })).toEqual({ ok: true, words: 'Saved.' });
    expect(f.files).toHaveLength(1);
    expect(f.files[0]!.filename).toMatch(/^nct-clips\/choom\/\d{8}-\d{6}-events-tournaments-invented-cup\.json$/);
    expect(JSON.parse(f.files[0]!.json)).toMatchObject({ kind: 'nct-clip', url: EVENT, how: 'button' });
    expect(f.badges).toEqual(['ok']);
    // the file is let go once it is written: no offscreen page or object URL is left behind
    expect(f.held).toBe(0);
    expect(Object.keys(f.local.saved.choom)).toEqual(['choom.gg/events/tournaments/invented-cup']);
    const seen = await f.send({ type: 'look' });
    expect(seen).toMatchObject({ kind: 'event', saved: true, today: 1, total: 1, collect: false });
    expect(seen.links.map((l: any) => [l.key, l.saved])).toEqual([[pageKey(DECK), false], [pageKey(DECK2), false]]);
    await f.send({ type: 'forget', site: 'choom' });
    expect(f.local.saved).toEqual({});
  });

  it('saves by key, and says why not on a page it never saves', async () => {
    const f = await extension(page('<p>x</p>'), 'https://choom.gg/settings');
    await f.fire('command', 'save-page', { id: 7 });
    expect(f.files).toEqual([]);
    expect(f.injected).toEqual([]);
    expect(f.badges).toEqual(['!']);
    const g = await extension(page('<p>hello</p><input type="password">'), EVENT);
    await g.fire('command', 'save-page', { id: 7 });
    expect(g.files).toEqual([]);
    expect(g.titles[0]).toMatch(/password/);
  });

  it('judges the address that was read: a page that moved to an account page meanwhile is not saved', async () => {
    const f = await extension(PAGE, EVENT);
    f.pageDoc = fakeDocument(PAGE, 'https://choom.gg/account');
    expect((await f.send({ type: 'save' })).ok).toBe(false);
    expect(f.files).toEqual([]);
  });

  it('opens one page per press in the same tab, and comes back to the list from a deck page', async () => {
    const f = await extension(PAGE, EVENT);
    await f.fire('command', 'next-page', { id: 7 });
    expect(f.updates).toEqual([[7, { url: DECK }]]);
    // a held key: nothing more
    await f.fire('command', 'next-page', { id: 7 });
    expect(f.updates).toHaveLength(1);
    f.session['tab-7'].at = 0;
    f.tab.status = 'loading';
    expect((await f.send({ type: 'next' })).words).toMatch(/still loading/);
    Object.assign(f.tab, { status: 'complete', url: DECK });
    expect((await f.send({ type: 'next' })).ok).toBe(true);
    expect(f.updates[1]).toEqual([7, { url: DECK2 }]);
    f.session['tab-7'].at = 0;
    f.tab.url = DECK2;
    expect((await f.send({ type: 'next' })).ok).toBe(false);
    expect(f.updates).toHaveLength(2);
    // the files are the person's to save: next saved none
    expect(f.files).toEqual([]);
  });

  it('collects only where it was switched on, only listed pages, once a day', async () => {
    const f = await extension(PAGE, EVENT);
    const sender = { id: 'ext', frameId: 0, url: EVENT, tab: f.tab };
    expect(await f.send({ type: 'ask' }, sender)).toEqual({ watch: false });
    // without the permission it stays off
    expect((await f.send({ type: 'collect-on', site: 'choom' })).ok).toBe(false);
    f.granted.push('https://choom.gg/*');
    expect((await f.send({ type: 'collect-on', site: 'choom' })).ok).toBe(true);
    expect(f.scripts).toEqual([{ id: 'collect-choom', matches: ['https://choom.gg/*'], js: ['collect.js'], runAt: 'document_idle', allFrames: false, persistAcrossSessions: false }]);
    expect(await f.send({ type: 'ask' }, sender)).toEqual({ watch: true });
    await f.send({ type: 'settled', still: true }, sender);
    expect(f.files).toHaveLength(1);
    expect(JSON.parse(f.files[0]!.json)).toMatchObject({ how: 'collect', settled: true });
    await f.send({ type: 'settled', still: true }, sender);
    expect(f.files).toHaveLength(1);
    // a page that is not on the list, a frame, a tab in the background, another extension, a page posing as the popup
    for (const s of [
      { ...sender, tab: { ...f.tab, url: 'https://choom.gg/blog/x' } },
      { ...sender, frameId: 3 },
      { ...sender, tab: { ...f.tab, active: false } },
    ])
      expect(await f.send({ type: 'ask' }, s)).toEqual({ watch: false });
    expect(await f.send({ type: 'save' }, { ...sender, id: 'other' })).toBe('not heard');
    expect(await f.send({ type: 'save' }, sender)).toEqual({});
    expect(f.files).toHaveLength(1);
    await f.send({ type: 'collect-off', site: 'choom' });
    expect(f.scripts).toEqual([]);
    expect(f.granted).toEqual([]);
    expect(await f.send({ type: 'ask' }, sender)).toEqual({ watch: false });
  });

  it('finishes the switch when the permission prompt closed the popup, and is off after a restart', async () => {
    const f = await extension(PAGE, EVENT);
    f.session.pending = { site: 'choom', tabId: 7 };
    f.granted.push('https://choom.gg/*');
    await f.fire('granted', { origins: ['https://choom.gg/*'] });
    expect(f.session.collect).toEqual({ choom: true });
    expect(f.injected).toEqual([['collect.js']]);
    await f.fire('startup');
    await vi.waitFor(() => expect(f.granted).toEqual([]));
    await vi.waitFor(() => expect(f.session.collect).toEqual({}));
  });
});

describe('the collect script', () => {
  function run(o: { visible?: boolean; prerendering?: boolean; watch?: boolean } = {}) {
    const timers = new Map<number, { fn: () => void; ms: number }>();
    let id = 0;
    let mutate: () => void = () => {};
    let connected = false;
    const sent: any[] = [];
    const docL: Record<string, Set<() => void>> = {};
    const navL: (() => void)[] = [];
    const location = { href: EVENT };
    const document = {
      prerendering: o.prerendering ?? false,
      visibilityState: o.visible === false ? 'hidden' : 'visible',
      documentElement: {},
      addEventListener: (n: string, l: () => void) => void (docL[n] ??= new Set()).add(l),
      removeEventListener: (n: string, l: () => void) => void docL[n]?.delete(l),
    };
    const ctx = vm.createContext({
      location,
      document,
      navigation: { addEventListener: (_n: string, l: () => void) => void navL.push(l) },
      chrome: {
        runtime: {
          sendMessage: async (m: any) => {
            sent.push(m);
            return { watch: o.watch !== false };
          },
        },
      },
      setTimeout: (fn: () => void, ms: number) => (timers.set(++id, { fn, ms }), id),
      clearTimeout: (n: number) => void timers.delete(n),
      MutationObserver: class {
        constructor(l: () => void) {
          mutate = l;
        }
        observe() {
          connected = true;
        }
        disconnect() {
          connected = false;
        }
      },
    });
    vm.runInContext(read('collect.js'), ctx);
    const tick = () => new Promise((r) => setTimeout(r, 0));
    const fireTimer = (ms: number) => {
      const t = [...timers].find(([, x]) => x.ms === ms)!;
      timers.delete(t[0]);
      t[1].fn();
    };
    return { sent, timers, tick, fireTimer, mutate: () => mutate(), connected: () => connected, document, docL, location, navigate: () => navL.forEach((l) => l()), again: () => vm.runInContext(read('collect.js'), ctx) };
  }

  it('tells once, after the page has been still, and then nothing runs', async () => {
    const c = run();
    await c.tick();
    expect(c.sent.map((m) => m.type)).toEqual(['ask']);
    expect([...c.timers.values()].map((t) => t.ms).sort()).toEqual([1500, 15000]);
    c.mutate();
    c.mutate();
    expect([...c.timers.values()].map((t) => t.ms).sort()).toEqual([1500, 15000]);
    c.fireTimer(1500);
    expect(c.sent.slice(1)).toEqual([{ to: 'background', type: 'settled', still: true }]);
    expect(c.timers.size).toBe(0);
    expect(c.connected()).toBe(false);
    c.again(); // injected twice: one script
    await c.tick();
    expect(c.sent).toHaveLength(2);
  });

  it('tells a page that never stops moving after the one longest wait, as not settled', async () => {
    const c = run();
    await c.tick();
    c.mutate();
    c.fireTimer(15000);
    expect(c.sent[1]).toMatchObject({ type: 'settled', still: false });
    expect(c.timers.size).toBe(0);
  });

  it('waits until the page is on screen: a page loaded ahead or in the background is not one the person opened', async () => {
    const c = run({ prerendering: true });
    await c.tick();
    expect(c.sent).toEqual([]);
    c.document.prerendering = false;
    for (const l of [...(c.docL.prerenderingchange ?? [])]) l();
    await c.tick();
    expect(c.sent).toHaveLength(1);
    const h = run({ visible: false });
    await h.tick();
    expect(h.sent).toEqual([]);
  });

  it('stops where the extension says no, and starts again on a new address without a load', async () => {
    const c = run({ watch: false });
    await c.tick();
    expect(c.timers.size).toBe(0);
    const d = run();
    await d.tick();
    d.fireTimer(1500);
    d.navigate(); // same address: nothing
    await d.tick();
    expect(d.sent).toHaveLength(2);
    d.location.href = DECK;
    d.navigate();
    await d.tick();
    expect(d.sent.map((m) => m.type)).toEqual(['ask', 'settled', 'ask']);
    // left before it settled: not told
    d.location.href = DECK2;
    d.fireTimer(1500);
    expect(d.sent).toHaveLength(3);
  });
});
