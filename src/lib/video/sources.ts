// Where a video may come from (docs/VIDEO.md): one entry a site. A link is reduced to the video's id, so nothing that
// follows the person about (tracking parameters, playlists, accounts) is kept or asked for, and only one video is meant.
// Pure: nothing is fetched here.

export interface VideoSource {
  key: string;
  label: string;
  hosts: readonly string[];
  /** the video's id in a link, null when the link is not to one video */
  idOf(u: URL): string | null;
  /** the address asked for */
  url(id: string): string;
  /** a link to a second of it, for a person */
  at(id: string, seconds: number): string;
}

const YT_ID = /^[A-Za-z0-9_-]{11}$/;

export const SOURCES: readonly VideoSource[] = [
  {
    key: 'youtube',
    label: 'YouTube',
    hosts: ['youtube.com', 'www.youtube.com', 'm.youtube.com', 'youtu.be', 'www.youtu.be'],
    idOf(u) {
      const path = u.pathname.split('/').filter(Boolean);
      const first = path[0] ?? '';
      const id = u.hostname.toLowerCase().endsWith('youtu.be') ? first : first === 'watch' ? u.searchParams.get('v') : ['live', 'shorts', 'embed'].includes(first) ? path[1] : null;
      return id && YT_ID.test(id) ? id : null;
    },
    url: (id) => `https://www.youtube.com/watch?v=${id}`,
    at: (id, s) => `https://youtu.be/${id}?t=${Math.max(0, Math.floor(s))}`,
  },
];

/** A video's folder name: what every command takes as <id>. */
export const VIDEO_ID = /^[A-Za-z0-9_-]{1,64}$/;

export type VideoRef = { ok: true; source: VideoSource; id: string; url: string } | { ok: false; why: string };

/** The one video a link names, or why it is not one. */
export function videoOf(link: string): VideoRef {
  let u: URL;
  try {
    u = new URL(link.trim());
  } catch {
    return { ok: false, why: 'that is not a link to a video' };
  }
  if (u.protocol !== 'https:' && u.protocol !== 'http:') return { ok: false, why: 'only an http(s) link names a video' };
  if (u.username || u.password) return { ok: false, why: 'a link with a user name or password in it is not read' };
  const source = SOURCES.find((s) => s.hosts.includes(u.hostname.toLowerCase()));
  if (!source) return { ok: false, why: `videos are read from ${SOURCES.map((s) => s.label).join(', ')} or a file on this computer only` };
  const id = source.idOf(u);
  if (!id) return { ok: false, why: `that ${source.label} link is not to one video (channels, playlists and searches are not read)` };
  return { ok: true, source, id, url: source.url(id) };
}
