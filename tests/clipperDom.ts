// A tiny document for the clipper's tests (no jsdom here): an HTML string as nodes with what tools/clipper/digest.js reads
// (nodeType, tagName, attributes, getAttribute, childNodes, nodeValue, textContent, title, body, baseURI).
import { digestPage, type Digest } from '../tools/clipper/digest.js';
import { buildClip, LIMITS, SECRET, siteOf } from '../tools/clipper/core.js';

export interface FakeNode {
  nodeType: number;
  tagName?: string;
  nodeValue?: string;
  attributes?: { name: string; value: string }[];
  childNodes: FakeNode[];
  getAttribute?: (name: string) => string | null;
  checkVisibility?: () => boolean;
  readonly textContent: string;
}

const VOID = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr']);
const RAW = new Set(['script', 'style', 'textarea', 'title']);
const unescape = (s: string) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');

class El implements FakeNode {
  nodeType = 1;
  childNodes: FakeNode[] = [];
  constructor(
    public tagName: string,
    public attributes: { name: string; value: string }[],
  ) {}
  getAttribute(name: string) {
    return this.attributes.find((a) => a.name === name)?.value ?? null;
  }
  get textContent(): string {
    return this.childNodes.map((c) => c.textContent).join('');
  }
  checkVisibility() {
    return this.getAttribute('hidden') === null;
  }
}
const textNode = (value: string, nodeType = 3): FakeNode => ({ nodeType, nodeValue: value, childNodes: [], textContent: nodeType === 3 ? value : '' });

export function fakeDocument(html: string, url: string) {
  const root = new El('HTML', []);
  const stack: El[] = [root];
  const re = /<!--([\s\S]*?)-->|<!doctype[^>]*>|<\/([a-zA-Z0-9]+)\s*>|<([a-zA-Z0-9]+)((?:\s+[^\s=>/]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+))?)*)\s*(\/?)>|([^<]+)/g;
  for (let m = re.exec(html); m; m = re.exec(html)) {
    const top = stack[stack.length - 1]!;
    if (m[1] !== undefined) top.childNodes.push(textNode(m[1], 8));
    else if (m[2]) {
      const at = stack.map((e) => e.tagName.toLowerCase()).lastIndexOf(m[2].toLowerCase());
      if (at > 0) stack.length = at;
    } else if (m[3]) {
      const name = m[3].toLowerCase();
      const attributes = [...(m[4] ?? '').matchAll(/([^\s=]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s]+)))?/g)].map((a) => ({ name: a[1]!, value: unescape(a[2] ?? a[3] ?? a[4] ?? '') }));
      if (name === 'html') continue;
      const el = new El(name.toUpperCase(), attributes);
      top.childNodes.push(el);
      if (RAW.has(name)) {
        const end = html.toLowerCase().indexOf(`</${name}`, re.lastIndex);
        const stop = end < 0 ? html.length : end;
        el.childNodes.push(textNode(html.slice(re.lastIndex, stop)));
        re.lastIndex = html.indexOf('>', stop) + 1 || html.length;
      } else if (!VOID.has(name) && !m[5]) stack.push(el);
    } else if (m[6]) top.childNodes.push(textNode(unescape(m[6])));
  }
  const find = (n: FakeNode, tag: string): El | null => {
    for (const c of n.childNodes) {
      if (c.tagName === tag) return c as El;
      const deep = find(c, tag);
      if (deep) return deep;
    }
    return null;
  };
  return { documentElement: root, body: find(root, 'BODY'), title: find(root, 'TITLE')?.textContent ?? '', baseURI: url, location: { href: url } };
}

export const page = (body: string, title = 'A page', head = '') => `<!doctype html><html><head><title>${title}</title>${head}</head><body>${body}</body></html>`;

export const digest = (html: string, url: string, limits: Record<string, number> = LIMITS, status?: number): Digest => digestPage({ ...limits, secret: SECRET }, fakeDocument(html, url), status);

/** A clip as the extension writes it, from invented HTML. */
export function clipOf(html: string, url: string, savedAt = '2026-12-01T10:00:00.000Z', how = 'button'): Record<string, unknown> {
  const d = digest(html, url);
  if (d.refuse) throw new Error(d.refuse);
  return buildClip(siteOf(url)!, d, { when: new Date(savedAt), how });
}
