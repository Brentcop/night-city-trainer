// The clipper's background script (a service worker in Chrome and Edge, an event page in Firefox): it acts only when the
// person presses something (the popup, a key) or, on a site they switched "Collect while I browse" on for, when a page
// they opened has settled. It asks no site for anything: it reads the page that is already open (digest.js), writes one
// file through the browser's own downloads, and "Open next" moves the current tab to one page per press.
import { addSaved, buildClip, chooseNext, collectable, dayOf, denied, fileOf, interesting, kindOf, LIMITS, pageKey, refusal, savedOn, SECRET, siteOf } from './core.js';
import { digestPage } from './digest.js';
import { SITES } from './sites.js';

const scriptId = (site) => `collect-${site.id}`;
/** One press opens one page: a second press this soon after (a held key) does nothing. */
const NEXT_GAP_MS = 1000;

// ---------------------------------------------------------------- what is remembered
// storage.local `saved`: { <site id>: { <page key>: ISO time } } (the pages saved from this browser, until "Forget").
// storage.session (gone when the browser closes): `collect` { <site id>: true }, `pending` (a switch waiting for the
// permission prompt), `tab-<id>` { list, title, opened, at } (the list you came from in that tab).

const savedOf = async (site) => (await chrome.storage.local.get('saved')).saved?.[site.id] ?? {};
const collectSites = async () => (await chrome.storage.session.get('collect')).collect ?? {};
const tabKey = (id) => `tab-${id}`;
const tabState = async (id) => (await chrome.storage.session.get(tabKey(id)))[tabKey(id)] ?? { list: [], title: '', opened: [], at: 0 };

// ---------------------------------------------------------------- saving one page

let queue = Promise.resolve();
/** One save at a time: the blob page and the saved record are shared. */
function oneAtATime(job) {
  const run = queue.then(job, job);
  queue = run.then(
    () => {},
    () => {},
  );
  return run;
}

const finished = new Map();
chrome.downloads.onChanged.addListener((d) => {
  const state = d.state?.current;
  const done = finished.get(d.id);
  if (!done || (state !== 'complete' && state !== 'interrupted')) return;
  finished.delete(d.id);
  done(state);
});

/**
 * The clip as a file the downloads can read, and how to let it go. Chrome and Edge run this script as a service worker,
 * which cannot make one, so the offscreen page holds it. Firefox runs it as an event page (the manifest's
 * `background.scripts`), which has no offscreen pages and can make the file itself.
 */
async function holdFile(json) {
  if (!chrome.offscreen) {
    const url = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
    return { url, release: async () => URL.revokeObjectURL(url) };
  }
  if (!(await chrome.runtime.getContexts({ contextTypes: ['OFFSCREEN_DOCUMENT'] })).length)
    await chrome.offscreen.createDocument({ url: 'offscreen.html', reasons: ['BLOBS'], justification: 'Holds the clip as a file for the browser to write to the Downloads folder.' });
  const release = () => chrome.offscreen.closeDocument().catch(() => {});
  try {
    const { url } = await chrome.runtime.sendMessage({ to: 'offscreen', json });
    return { url, release };
  } catch (e) {
    await release();
    throw e;
  }
}

async function writeFile(filename, json) {
  const { url, release } = await holdFile(json);
  try {
    const id = await chrome.downloads.download({ url, filename, saveAs: false, conflictAction: 'uniquify' });
    const state = await new Promise((resolve) => {
      finished.set(id, resolve);
      // it may have ended before the line above
      chrome.downloads.search({ id }).then(([item]) => {
        if (item && item.state !== 'in_progress' && finished.delete(id)) resolve(item.state);
      });
    });
    return state === 'complete';
  } finally {
    await release();
  }
}

async function badge(tabId, text, color, words) {
  try {
    await chrome.action.setBadgeText({ tabId, text });
    await chrome.action.setBadgeBackgroundColor({ tabId, color });
    await chrome.action.setTitle({ tabId, title: words });
  } catch {
    // the tab has gone
  }
}
const badgeSaved = (tabId, words = 'Saved.') => badge(tabId, 'ok', '#2e7d32', words);
const badgeNot = (tabId, words) => badge(tabId, '!', '#b3261e', words);
const badgeNew = (tabId) => badge(tabId, 'new', '#5f6368', 'Not saved yet.');

/** Save the page open in this tab. Answers { ok, words }; a page that must not be saved says why and leaves nothing. */
async function savePage(tabId, how, settled = true) {
  const tab = await chrome.tabs.get(tabId);
  const why = refusal(tab.url);
  if (why) return { ok: false, words: why };
  let page;
  try {
    const [r] = await chrome.scripting.executeScript({ target: { tabId }, func: digestPage, args: [{ ...LIMITS, secret: SECRET }] });
    page = r?.result;
  } catch {
    return { ok: false, words: 'The browser does not let the clipper read this page. Click the clipper’s icon on the page first.' };
  }
  if (!page) return { ok: false, words: 'The page could not be read.' };
  if (page.refuse) return { ok: false, words: page.refuse };
  // the page may have moved on while it was read: judge the address that was read
  const moved = refusal(page.url);
  if (moved) return { ok: false, words: moved };
  const site = siteOf(page.url);
  const when = new Date();
  if (how === 'collect') {
    if (!collectable(site, page.url)) return { ok: false, words: 'Collect mode does not save this kind of page.' };
    const before = (await savedOf(site))[pageKey(page.url)];
    if (before && dayOf(new Date(before)) === dayOf(when)) return { ok: true, words: 'Saved today already. Press Save to save it again.' };
  }
  const clip = buildClip(site, page, { when, how, settled });
  if (!(await writeFile(fileOf(site, page.url, when), JSON.stringify(clip)))) return { ok: false, words: 'The browser did not write the file. Look at its downloads.' };
  const all = (await chrome.storage.local.get('saved')).saved ?? {};
  await chrome.storage.local.set({ saved: { ...all, [site.id]: addSaved(all[site.id] ?? {}, pageKey(page.url), when.toISOString()) } });
  return { ok: true, words: clip.cut.length ? `Saved, but the page was too large: cut short (${clip.cut.join(', ')}).` : 'Saved.' };
}

async function saveAndSay(tabId, how, settled) {
  const r = await oneAtATime(() => savePage(tabId, how, settled)).catch((e) => ({ ok: false, words: `Not saved: ${e?.message ?? e}` }));
  if (r.ok) await badgeSaved(tabId, r.words);
  // collect mode passes over pages it does not save without an alarm
  else if (how !== 'collect' || !/^Collect mode/.test(r.words)) await badgeNot(tabId, r.words);
  return r;
}

// ---------------------------------------------------------------- the links on the page, and the next one

/** The addresses on the page, read when the popup opens or "Open next" is pressed; nothing is opened. */
function readLinks() {
  return Array.from(document.links)
    .slice(0, 4000)
    .map((a) => ({ text: (a.innerText || a.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 120), href: a.href }));
}

async function linksOf(tab, site) {
  try {
    const [r] = await chrome.scripting.executeScript({ target: { tabId: tab.id }, func: readLinks });
    return interesting(site, tab.url, r?.result ?? []);
  } catch {
    return [];
  }
}

/** Everything the popup shows about a tab. */
async function look(tabId) {
  const tab = await chrome.tabs.get(tabId);
  const site = siteOf(tab.url ?? '');
  if (!site) return { site: null, words: refusal(tab.url) };
  const words = refusal(tab.url);
  const saved = await savedOf(site);
  const state = await tabState(tabId);
  const links = words ? [] : await linksOf(tab, site);
  const kind = kindOf(site, tab.url);
  const here = pageKey(tab.url);
  const savedKeys = new Set(Object.keys(saved));
  return {
    site: { id: site.id, name: site.name, origins: site.origins },
    kind,
    words,
    saved: !!saved[here],
    links: links.map((l) => ({ ...l, saved: savedKeys.has(l.key) })),
    next: words ? null : chooseNext({ kind, here, links, list: state.list, saved: savedKeys, opened: state.opened }),
    today: savedOn(saved, dayOf(new Date())),
    total: savedKeys.size,
    collect: !!(await collectSites())[site.id],
  };
}

/** Move this tab to the next unsaved page: one page, one press. */
async function openNext(tabId) {
  const tab = await chrome.tabs.get(tabId);
  if (tab.status === 'loading') return { ok: false, words: 'This page is still loading.' };
  const site = siteOf(tab.url ?? '');
  const why = refusal(tab.url);
  if (!site || why) return { ok: false, words: why };
  const state = await tabState(tabId);
  const now = Date.now();
  if (now - state.at < NEXT_GAP_MS) return { ok: false, words: 'One page per press.' };
  const links = await linksOf(tab, site);
  const kind = kindOf(site, tab.url);
  const next = chooseNext({ kind, here: pageKey(tab.url), links, list: state.list, saved: new Set(Object.keys(await savedOf(site))), opened: state.opened });
  if (!next || denied(site, next.href)) return { ok: false, words: 'No unsaved deck, event, standings or report page is linked from here.' };
  // an event's (or any other non-deck page's) links are the list to come back to from its deck pages
  const list = kind !== 'deck' && links.length ? links : state.list;
  await chrome.storage.session.set({ [tabKey(tabId)]: { list, opened: [...state.opened, next.key].slice(-500), at: now } });
  await chrome.tabs.update(tabId, { url: next.href });
  return { ok: true, words: `Opening ${next.text || next.href}` };
}

// ---------------------------------------------------------------- collect mode

async function collectOn(site, tabId) {
  if (!(await chrome.permissions.contains({ origins: site.origins }))) return { ok: false, words: 'Permission was not given.' };
  await chrome.storage.session.set({ collect: { ...(await collectSites()), [site.id]: true } });
  const there = await chrome.scripting.getRegisteredContentScripts({ ids: [scriptId(site)] });
  if (!there.length)
    await chrome.scripting.registerContentScripts([{ id: scriptId(site), matches: site.origins, js: ['collect.js'], runAt: 'document_idle', allFrames: false, persistAcrossSessions: false }]).catch(() => {}); // registered meanwhile
  // the page you are on counts as one you opened
  if (tabId !== undefined) await chrome.scripting.executeScript({ target: { tabId }, files: ['collect.js'] }).catch(() => {});
  return { ok: true, words: `Collecting on ${site.name}.` };
}

async function collectOff(site) {
  const on = await collectSites();
  delete on[site.id];
  await chrome.storage.session.set({ collect: on });
  await chrome.scripting.unregisterContentScripts({ ids: [scriptId(site)] }).catch(() => {});
  if (site.origins.length) await chrome.permissions.remove({ origins: site.origins }).catch(() => {});
  return { ok: true, words: `Not collecting on ${site.name}.` };
}

const siteById = (id) => SITES.find((s) => s.id === id) ?? null;

// a fresh browser start, or a new copy of the extension: collect mode is off everywhere
async function allOff() {
  for (const s of SITES) if (s.origins.length) await collectOff(s);
}
chrome.runtime.onStartup.addListener(() => void allOff());
chrome.runtime.onInstalled.addListener(() => void allOff());

// the permission prompt closes the popup, so the switch is finished here
chrome.permissions.onAdded.addListener(async () => {
  const { pending } = await chrome.storage.session.get('pending');
  const site = pending && siteById(pending.site);
  if (!site) return;
  await chrome.storage.session.remove('pending');
  await collectOn(site, pending.tabId);
});
chrome.permissions.onRemoved.addListener(async (p) => {
  for (const s of SITES) if (s.origins.some((o) => p.origins?.includes(o)) && (await collectSites())[s.id]) await collectOff(s);
});

// ---------------------------------------------------------------- what the person presses

chrome.commands.onCommand.addListener(async (command, tab) => {
  if (tab?.id === undefined) return;
  if (command === 'save-page') await saveAndSay(tab.id, 'key');
  if (command === 'next-page') {
    const r = await openNext(tab.id);
    if (!r.ok) await badgeNot(tab.id, r.words);
  }
});

/** A message from collect.js in a page: only for a site that is being collected, judged by the page's own address. */
async function fromPage(msg, sender) {
  const url = sender.tab?.url ?? sender.url ?? '';
  const site = siteOf(url);
  if (!site || sender.frameId !== 0 || !sender.tab?.active || !(await collectSites())[site.id] || !collectable(site, url)) return { watch: false };
  if (msg.type === 'ask') return { watch: true };
  if (msg.type === 'settled') await saveAndSay(sender.tab.id, 'collect', msg.still === true);
  return {};
}

/** A message from the popup. */
async function fromPopup(msg) {
  const site = siteById(msg.site);
  if (msg.type === 'look') return look(msg.tabId);
  if (msg.type === 'save') return saveAndSay(msg.tabId, 'button');
  if (msg.type === 'next') return openNext(msg.tabId);
  if (msg.type === 'collect-on' && site) return collectOn(site, msg.tabId);
  if (msg.type === 'collect-off' && site) return collectOff(site);
  if (msg.type === 'forget' && site) {
    const all = (await chrome.storage.local.get('saved')).saved ?? {};
    delete all[site.id];
    await chrome.storage.local.set({ saved: all });
    return { ok: true, words: 'Forgotten. The files in Downloads stay.' };
  }
  return { ok: false, words: 'Not understood.' };
}

chrome.runtime.onMessage.addListener((msg, sender, answer) => {
  if (sender.id !== chrome.runtime.id || msg?.to !== 'background') return false;
  const own = !sender.tab && (sender.url ?? '').startsWith(chrome.runtime.getURL(''));
  (own ? fromPopup(msg) : fromPage(msg, sender)).then(answer, (e) => answer({ ok: false, words: String(e?.message ?? e) }));
  return true;
});

// the badge of a page the clipper may see: saved, or not yet
chrome.tabs.onUpdated.addListener(async (tabId, change, tab) => {
  if (change.status !== 'complete' || !tab.url) return;
  const site = siteOf(tab.url);
  if (!site || denied(site, tab.url)) return;
  if ((await savedOf(site))[pageKey(tab.url)]) await badgeSaved(tabId, 'Saved before.');
  else await badgeNew(tabId);
});
chrome.tabs.onRemoved.addListener((tabId) => void chrome.storage.session.remove(tabKey(tabId)));
