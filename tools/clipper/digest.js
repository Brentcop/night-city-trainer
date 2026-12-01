// Reading a page: digestPage runs inside the page the person asked to save (chrome.scripting.executeScript sends the
// function's text, so it may use nothing from outside itself) and only reads: it changes nothing, opens nothing and
// touches no form. It refuses a page with a password field, a bot check and an error page. The tests call it with a fake
// document.

/**
 * @param limits  LIMITS of core.js, and `secret`: the pattern of names whose values are never kept
 * @param docIn   the document (absent in the page)
 * @param status  the page's HTTP status when known (absent in the page: read from the browser's own timing record)
 */
export function digestPage(limits, docIn, status) {
  const doc = docIn || document;
  const secret = new RegExp(limits.secret, 'i');
  const privateKey = new RegExp(`${limits.secret}|email|phone|address|birth|cookie|^ip$`, 'i');
  const cut = [];
  const cutOnce = (what) => {
    if (!cut.includes(what)) cut.push(what);
  };
  const squash = (s) => String(s == null ? '' : s).replace(/\s+/g, ' ').trim();
  const cap = (s) => squash(s).slice(0, limits.cell);
  const upper = (el) => String(el.tagName || '').toUpperCase();
  const attr = (el, name) => (el.getAttribute && el.getAttribute(name)) || '';
  const absolute = (href) => {
    try {
      const u = new URL(href, doc.baseURI);
      return u.protocol === 'https:' || u.protocol === 'http:' ? u.href : '';
    } catch {
      return '';
    }
  };

  // ---------------------------------------------------------------- what is never saved
  const root = doc.documentElement;
  const body = doc.body;
  if (!root || !body) return { refuse: 'The page is empty.' };
  if (doc.prerendering) return { refuse: 'The page is not open yet.' };
  let code = status;
  if (code === undefined && !docIn) {
    try {
      const nav = performance.getEntriesByType('navigation')[0];
      code = nav ? nav.responseStatus : undefined;
    } catch {
      code = undefined;
    }
  }
  if (code >= 400) return { refuse: `The site answered with an error (${code}): nothing saved.` };
  const title = squash(doc.title);
  if (/^(?:just a moment|attention required|access denied|checking your browser|verify(?:ing)? you are human|are you (?:a )?(?:human|robot)|security check|one more step|ddos-guard|please wait)/i.test(title))
    return { refuse: 'This is a bot check or a block, not the page: nothing saved. The clipper never answers one.' };
  if (/^(?:error\b|page not found|not found|server error|service unavailable|bad gateway|too many requests|forbidden|maintenance|site under maintenance|(?:error )?[45]\d\d\b)/i.test(title)) return { refuse: 'This is an error page: nothing saved.' };

  // ---------------------------------------------------------------- one walk over the page
  const SKIP = new Set(['SCRIPT', 'STYLE', 'NOSCRIPT', 'TEMPLATE', 'IFRAME', 'OBJECT', 'EMBED', 'LINK', 'SVG', 'CANVAS', 'VIDEO', 'AUDIO', 'MAP', 'BASE']);
  const VOID = new Set(['AREA', 'BR', 'COL', 'HR', 'IMG', 'INPUT', 'META', 'SOURCE', 'TRACK', 'WBR']);
  const INLINE = new Set(['A', 'ABBR', 'B', 'BDI', 'BDO', 'CITE', 'CODE', 'DFN', 'EM', 'FONT', 'I', 'KBD', 'LABEL', 'MARK', 'Q', 'S', 'SAMP', 'SMALL', 'SPAN', 'STRONG', 'SUB', 'SUP', 'TIME', 'U', 'VAR', 'IMG', 'PICTURE', 'BUTTON']);
  const KEEP_ATTR = /^(?:id|class|href|alt|title|role|lang|datetime|colspan|rowspan|headers|scope|name|aria-[a-z-]+|data-[a-z0-9-]+)$/;

  const leaves = []; // { text, alt, h: the heading it stands under }
  const headings = [];
  const links = [];
  const images = [];
  const labels = [];
  const times = [];
  const meta = {};
  const data = [];
  const nodes = []; // elements in page order, with the range of leaves inside them
  const html = [];
  let htmlLeft = limits.html;
  let dataLeft = limits.data;
  let refuse = '';
  let editable = false;

  const out = (s) => {
    if (s.length > htmlLeft) {
      cutOnce('html');
      htmlLeft = 0;
      return;
    }
    htmlLeft -= s.length;
    html.push(s);
  };
  const escape = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const scrubHref = (href) => {
    const full = absolute(href);
    if (!full) return '';
    const u = new URL(full);
    u.hash = '';
    u.username = '';
    u.password = '';
    const names = [];
    u.searchParams.forEach((v, k) => {
      if (secret.test(k) || /^ey[\w-]{8,}\.[\w-]+\.[\w-]+$/.test(v)) names.push(k);
    });
    for (const k of names) u.searchParams.delete(k);
    return u.href;
  };
  const openTag = (el, tag) => {
    const parts = [`<${tag.toLowerCase()}`];
    for (const a of Array.from(el.attributes || [])) {
      const name = String(a.name).toLowerCase();
      if (!KEEP_ATTR.test(name) || name.startsWith('on') || secret.test(name.replace(/^data-/, '')) || privateKey.test(name.replace(/^data-/, ''))) continue;
      if (name.startsWith('data-') && String(a.value).length > 200) continue;
      const value = name === 'href' ? scrubHref(a.value) : String(a.value).slice(0, 2000);
      if (name === 'href' && !value) continue;
      parts.push(` ${name}="${escape(value)}"`);
    }
    parts.push('>');
    return parts.join('');
  };
  /** The page's embedded data without values whose names look private, or undefined when it is not JSON. */
  const scrub = (v, depth) => {
    if (depth > 60) return null;
    if (Array.isArray(v)) return v.map((x) => scrub(x, depth + 1));
    if (v && typeof v === 'object') {
      const o = {};
      for (const k of Object.keys(v)) if (k !== '__proto__' && !privateKey.test(k)) o[k] = scrub(v[k], depth + 1);
      return o;
    }
    return v;
  };
  const readData = (el) => {
    const type = attr(el, 'type').toLowerCase().split(';')[0].trim();
    if (type !== 'application/json' && type !== 'application/ld+json') return;
    let value;
    try {
      value = scrub(JSON.parse(el.textContent || ''), 0);
    } catch {
      return;
    }
    const size = JSON.stringify(value).length;
    if (size > dataLeft) {
      cutOnce('data');
      return;
    }
    dataLeft -= size;
    data.push({ id: attr(el, 'id').slice(0, 80), type, value });
  };
  const shown = (el) => {
    if (typeof el.checkVisibility !== 'function') return true;
    try {
      return el.checkVisibility();
    } catch {
      return true;
    }
  };

  const walk = (el, parent, link, depth) => {
    if (refuse || depth > 400) return;
    const tag = upper(el);
    if (tag === 'SCRIPT') {
      if (/_cf_chl_opt/.test(el.textContent || '')) refuse = 'This is a bot check, not the page: nothing saved. The clipper never answers one.';
      else readData(el);
      return;
    }
    // a login box that is not on screen (many sites keep one hidden on every page) does not count: inputs are never kept
    if (tag === 'INPUT' && attr(el, 'type').toLowerCase() === 'password' && shown(el)) {
      refuse = 'This page shows a password field: never saved.';
      return;
    }
    if (tag === 'FORM' && /challenge-form|cf-challenge/i.test(`${attr(el, 'id')} ${attr(el, 'class')}`)) {
      refuse = 'This is a bot check, not the page: nothing saved. The clipper never answers one.';
      return;
    }
    if (tag === 'META') {
      const name = (attr(el, 'property') || attr(el, 'name')).toLowerCase();
      if (/^(?:description|og:title|og:type|og:description|article:published_time|article:modified_time)$/.test(name)) meta[name] = cap(attr(el, 'content'));
      return;
    }
    if (SKIP.has(tag) || tag === 'TITLE') return;
    // what a person typed or chose on the page is theirs: form controls and editable boxes are passed over whole
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || tag === 'OPTION' || tag === 'DATALIST') return;
    const edit = attr(el, 'contenteditable').toLowerCase();
    if ((el.getAttribute && el.getAttribute('contenteditable') !== null && edit !== 'false') || attr(el, 'role') === 'textbox') {
      editable = true;
      return;
    }
    const me = { el, tag, parent, start: leaves.length, end: leaves.length, link };
    nodes.push(me);
    const label = cap(attr(el, 'aria-label'));
    if (label && labels.length < limits.labels && !labels.includes(label)) labels.push(label);
    if (tag === 'TIME' && times.length < limits.times) times.push({ datetime: cap(attr(el, 'datetime')), text: cap(el.textContent) });
    if (tag === 'IMG') {
      const alt = cap(attr(el, 'alt'));
      if (alt) {
        if (images.length < limits.images) images.push(alt);
        if (leaves.length < limits.leaves) leaves.push({ text: alt, alt: true, h: headings.length - 1, block: false });
      }
    }
    let mine = link;
    if (tag === 'A') {
      const href = absolute(attr(el, 'href'));
      mine = null;
      if (href && attr(el, 'href')) {
        mine = { href, start: leaves.length, end: leaves.length };
        if (links.length < limits.links) links.push(mine);
        else cutOnce('links');
      }
    }
    const isHeading = /^H[1-6]$/.test(tag) || attr(el, 'role') === 'heading';
    if (isHeading && headings.length < limits.headings) {
      const text = cap(el.textContent);
      if (text) headings.push({ level: /^H[1-6]$/.test(tag) ? +tag[1] : +attr(el, 'aria-level') || 2, text });
    }
    if (!INLINE.has(tag) && leaves.length) leaves[leaves.length - 1].block = true;
    out(openTag(el, tag));
    for (const child of Array.from(el.childNodes || [])) {
      if (refuse) return;
      if (child.nodeType === 3) {
        const text = squash(child.nodeValue);
        if (!text) continue;
        out(escape(child.nodeValue));
        if (leaves.length < limits.leaves) leaves.push({ text: text.slice(0, 4000), alt: false, h: headings.length - 1, block: false });
        else cutOnce('rows');
      } else if (child.nodeType === 1) walk(child, me, mine, depth + 1);
    }
    if (!VOID.has(tag)) out(`</${tag.toLowerCase()}>`);
    if (!INLINE.has(tag) && leaves.length) leaves[leaves.length - 1].block = true;
    me.end = leaves.length;
    if (tag === 'A' && mine) mine.end = leaves.length;
  };
  walk(root, null, null, 0);
  if (refuse) return { refuse };

  // ---------------------------------------------------------------- the text as it is read
  let text = !editable && typeof body.innerText === 'string' ? body.innerText : leaves.filter((l) => !l.alt).map((l) => l.text + (l.block ? '\n' : ' ')).join('');
  text = text
    .split('\n')
    .map((l) => squash(l))
    .filter(Boolean)
    .join('\n');
  if (!text) return { refuse: 'There is nothing to read on this page yet: wait until it has loaded, then save again.' };
  if (text.length < 1500 && /(?:checking (?:if the site connection is secure|your browser)|verify(?:ing)? (?:that )?you are (?:a )?human|enable javascript and cookie|you have been blocked|unusual traffic|complete the security check|are you a robot)/i.test(text))
    return { refuse: 'This is a bot check or a block, not the page: nothing saved. The clipper never answers one.' };
  if (text.length < 600 && /(?:page (?:could )?not (?:be )?found|something went wrong|internal server error|too many requests|access denied|(?:error|http)\s*[45]\d\d\b|\b[45]\d\d\s*(?:error|forbidden|not found|bad gateway))/i.test(text)) return { refuse: 'This is an error page: nothing saved.' };
  if (text.length > limits.text) {
    text = text.slice(0, limits.text);
    cutOnce('text');
  }

  // ---------------------------------------------------------------- tables and rows
  const under = (h) => (h >= 0 ? headings[h].text : '');
  const cellOf = (n) => {
    const parts = leaves.slice(n.start, n.end).map((l) => cap(l.text));
    return { text: cap(leaves.slice(n.start, n.end).filter((l) => !l.alt).map((l) => l.text).join(' ')), parts };
  };
  const hrefsIn = (n) => {
    const got = links.filter((l) => l.start >= n.start && l.end <= n.end && l.end > l.start).map((l) => l.href);
    if (n.link) got.push(n.link.href);
    return [...new Set(got)].slice(0, 20);
  };
  const inside = (n, test) => {
    for (let p = n.parent; p; p = p.parent) if (test(p)) return p;
    return null;
  };
  const roleOf = (n) => attr(n.el, 'role').toLowerCase();
  const isTable = (n) => n.tag === 'TABLE' || ['table', 'grid', 'treegrid'].includes(roleOf(n));
  const isRow = (n) => n.tag === 'TR' || roleOf(n) === 'row';
  const isCell = (n) => n.tag === 'TD' || n.tag === 'TH' || ['cell', 'gridcell', 'columnheader', 'rowheader'].includes(roleOf(n));

  const tableOf = new Map();
  const tables = [];
  let tableRows = 0;
  const rowOf = new Map();
  for (const n of nodes) {
    if (isTable(n)) {
      if (tables.length >= limits.tables) {
        cutOnce('tables');
        continue;
      }
      const at = n.start < leaves.length ? leaves[n.start].h : -1;
      const t = { under: under(at), h: at, hidden: !shown(n.el), rows: [] };
      tableOf.set(n, t);
      tables.push(t);
    } else if (isRow(n)) {
      const t = tableOf.get(inside(n, isTable));
      if (!t) continue;
      if (tableRows >= limits.tableRows) {
        cutOnce('tables');
        continue;
      }
      tableRows++;
      const row = { head: false, cells: [], parts: [] };
      const hrefs = hrefsIn(n);
      if (hrefs.length) row.hrefs = hrefs;
      rowOf.set(n, row);
      t.rows.push(row);
    } else if (isCell(n)) {
      const row = rowOf.get(inside(n, isRow));
      if (!row || row.cells.length >= 60) continue;
      const c = cellOf(n);
      row.cells.push(c.text);
      row.parts.push(c.parts);
      if (n.tag === 'TH' || roleOf(n) === 'columnheader') row.head = row.cells.length === 1 || row.head;
      else row.head = false;
    }
  }
  for (const t of tables) for (const r of t.rows) if (r.parts.every((p, i) => p.join(' ') === r.cells[i] && p.length < 2)) delete r.parts;

  // rows marked up without a table: for each number standing alone, the smallest piece of the page that holds it and
  // some words ("3" beside "Card name"), as the texts in it in order
  const NUMBER = /^(?:[x×]\s*\d{1,3}|\d{1,6}(?:[.,]\d+)?\s*[x×%]?|\d+\s*[-–/]\s*\d+(?:\s*[-–/]\s*\d+)?)$/i;
  const wordy = (s) => /\p{L}{2,}/u.test(s);
  const holder = new Array(leaves.length).fill(null);
  for (const n of nodes) for (let i = n.start; i < n.end; i++) holder[i] = n; // the innermost element wins: it comes last
  const rows = [];
  const taken = new Set();
  leaves.forEach((leaf, i) => {
    if (leaf.alt || !NUMBER.test(leaf.text)) return;
    let n = holder[i];
    while (n && !leaves.slice(n.start, n.end).some((l) => wordy(l.text))) n = n.parent;
    if (!n || taken.has(n) || n.tag === 'BODY' || n.tag === 'HTML') return;
    taken.add(n);
    if (n.end - n.start > limits.rowCells) {
      cutOnce('rows');
      return;
    }
    if (rows.length >= limits.rows) {
      cutOnce('rows');
      return;
    }
    if (isCell(n) || isRow(n) || inside(n, isRow)) return; // in the tables already
    const part = leaves.slice(n.start, n.end);
    const row = { under: under(part[0].h), h: part[0].h, cells: part.filter((l) => !l.alt).map((l) => cap(l.text)) };
    const alts = part.filter((l) => l.alt).map((l) => l.text);
    if (alts.length) row.alts = alts;
    const hrefs = hrefsIn(n);
    if (hrefs.length) row.hrefs = hrefs;
    if (!shown(n.el)) row.hidden = true;
    rows.push(row);
  });

  const linkText = (l) => cap(leaves.slice(l.start, l.end).map((x) => x.text).join(' '));
  const href = doc.location ? doc.location.href : doc.baseURI;
  return {
    url: String(href),
    title,
    text,
    headings,
    links: links.map((l) => ({ text: linkText(l), href: l.href })),
    tables: tables.filter((t) => t.rows.length),
    rows,
    images: [...new Set(images)],
    labels,
    times,
    meta,
    data,
    html: html.join(''),
    cut,
  };
}
