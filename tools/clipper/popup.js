// The toolbar popup: shows what the service worker says about the open tab and passes on what the person presses. Page
// titles and link texts are other people's text: shown as text only.
const $ = (id) => document.getElementById(id);
const KIND = { deck: 'a deck', event: 'an event', standings: 'standings', report: 'a report', list: 'a list of pages', other: 'another page' };
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
const ask = (type, extra = {}) => chrome.runtime.sendMessage({ to: 'background', type, tabId: tab.id, ...extra });
let seen = null;

function say(words) {
  $('say').textContent = words ?? '';
}

function linkRow(l) {
  const li = document.createElement('li');
  for (const [cls, text] of [
    ['kind', l.kind],
    ['text', l.text || l.href],
    ['mark', l.saved ? 'saved' : l.inAddress ? 'in the link' : 'not saved'],
  ]) {
    const span = document.createElement('span');
    span.className = cls;
    span.textContent = text;
    li.append(span);
  }
  return li;
}

async function show() {
  seen = await ask('look');
  $('where').textContent = seen.site ? `${seen.site.name}: ${KIND[seen.kind] ?? KIND.other}${seen.saved ? ' (saved)' : ''}` : 'Not one of the clipper’s sites';
  $('main').hidden = !seen.site;
  if (!seen.site) {
    say(seen.words || 'Open a page on melee.gg, choom.gg or cyberpunk-tcg-sim.online.');
    return;
  }
  if (seen.words) say(seen.words);
  $('save').disabled = !!seen.words;
  $('save').textContent = seen.saved ? 'Save this page again' : 'Save this page';
  $('next').disabled = !seen.next;
  $('next-words').textContent = seen.next ? `Next: ${seen.next.text || seen.next.href}` : 'No unsaved deck, event, standings or report page is linked from here.';
  const can = seen.site.origins.length > 0;
  $('collect-line').hidden = !can;
  $('collect-words').hidden = !can;
  $('collect').checked = seen.collect;
  $('collect-name').textContent = `Collect while I browse ${seen.site.name}`;
  $('collect-words').textContent = 'On: saves each deck, event, standings or report page you open on this site, once it has finished loading, at most once a day. It opens nothing by itself, and turns off when the browser closes.';
  const links = seen.links;
  const saved = links.filter((l) => l.saved).length;
  $('links-head').textContent = links.length ? `${plural(links.length, 'page')} linked from here, ${saved} saved` : 'No deck, event, standings or report page is linked from here';
  $('links').replaceChildren(...links.slice(0, 200).map(linkRow));
  $('today').textContent = `${plural(seen.today, 'page')} saved today, ${seen.total} remembered.`;
  $('forget').hidden = seen.total === 0;
}

$('save').addEventListener('click', async () => {
  $('save').disabled = true;
  say('Saving…');
  const r = await ask('save');
  await show();
  say(r.words);
});

$('next').addEventListener('click', async () => {
  $('next').disabled = true;
  const r = await ask('next');
  if (r.ok) window.close();
  else say(r.words);
});

$('collect').addEventListener('change', async () => {
  const site = seen.site;
  if (!$('collect').checked) {
    const r = await ask('collect-off', { site: site.id });
    await show();
    say(r.words);
    return;
  }
  // the prompt below must come straight from the click, and may close this popup: the service worker finishes the switch
  chrome.storage.session.set({ pending: { site: site.id, tabId: tab.id } });
  const given = await chrome.permissions.request({ origins: site.origins });
  await chrome.storage.session.remove('pending');
  const r = given ? await ask('collect-on', { site: site.id }) : { words: 'Permission was not given.' };
  await show();
  say(r.words);
});

let sure = false;
$('forget').addEventListener('click', async () => {
  if (!sure) {
    sure = true;
    $('forget').textContent = `Press again to forget ${plural(seen.total, 'page')} (the files stay)`;
    return;
  }
  sure = false;
  $('forget').textContent = 'Forget saved pages';
  const r = await ask('forget', { site: seen.site.id });
  await show();
  say(r.words);
});

await show();
