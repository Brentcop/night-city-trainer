// What is kept of a video's details (docs/VIDEO.md): a few keys of our own, read from yt-dlp's answer as untrusted input
// (cleaned, capped, checked), and why a video is not read at all. Pure.
import { cleanText } from '../cleanText';

export interface VideoMeta {
  kind: 'nct-video';
  schema: 1;
  id: string;
  /** a key of SOURCES, or 'file' */
  source: string;
  title: string;
  channel: string;
  /** the address the video was asked for; '' for a file on this computer */
  url: string;
  /** seconds, 0 when not known */
  duration: number;
  /** YYYY-MM-DD, '' when not known */
  published: string;
  /** YYYY-MM-DD: the day it was fetched */
  fetched: string;
  /** the language of the captions kept, '' for none */
  captions: string;
  /** made by a machine */
  automatic: boolean;
}

const str = (x: unknown, max: number) => cleanText(x, max);
const num = (x: unknown) => (typeof x === 'number' && Number.isFinite(x) && x >= 0 ? x : 0);
const day = (x: unknown) => (typeof x === 'string' && /^\d{8}$/.test(x) ? `${x.slice(0, 4)}-${x.slice(4, 6)}-${x.slice(6)}` : '');

/** A stored meta.json, read defensively; null when it is not one. */
export function readMeta(x: unknown): VideoMeta | null {
  const o = x as Record<string, unknown> | null;
  if (!o || typeof o !== 'object' || o.kind !== 'nct-video' || o.schema !== 1 || typeof o.id !== 'string' || !/^[A-Za-z0-9_-]{1,64}$/.test(o.id)) return null;
  const date = (v: unknown) => (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : '');
  return {
    kind: 'nct-video',
    schema: 1,
    id: o.id,
    source: str(o.source, 20),
    title: str(o.title, 200),
    channel: str(o.channel, 100),
    url: typeof o.url === 'string' && /^https:\/\//.test(o.url) ? str(o.url, 300) : '',
    duration: num(o.duration),
    published: date(o.published),
    fetched: date(o.fetched),
    captions: str(o.captions, 30),
    automatic: o.automatic === true,
  };
}

export interface CaptionChoice {
  lang: string;
  automatic: boolean;
}
export interface PictureFormat {
  id: string;
  height: number;
  codec: string;
  /** bytes of the whole video, 0 when not known */
  bytes: number;
}
export interface SoundFormat {
  id: string;
  codec: string;
  /** kilobits a second, 0 when not known */
  kbps: number;
  /** bytes of the whole video, 0 when not known */
  bytes: number;
}
export interface VideoInfo {
  meta: Omit<VideoMeta, 'fetched' | 'captions' | 'automatic'>;
  captions: CaptionChoice | null;
  pictures: PictureFormat[];
  /** sound alone, for a transcript when a video has no captions */
  sounds: SoundFormat[];
}

/** One file over https, or DASH: pieces of one file over https from the same site (yt-dlp fetches them one at a time).
 * Never HLS (m3u8), whose lists can point anywhere and run on while a stream is live. */
const PLAIN: readonly string[] = ['https', 'http_dash_segments'];

const LANG = /^[A-Za-z]{2,3}(?:-[A-Za-z0-9]{1,12}){0,3}$/;

/** yt-dlp's answer for one video → what we use of it; or a sentence when the video is not to be read. */
export function readInfo(x: unknown, want: { id: string; source: string; url: string }): { ok: true; info: VideoInfo } | { ok: false; why: string } {
  const o = x as Record<string, unknown> | null;
  if (!o || typeof o !== 'object') return { ok: false, why: 'the site’s answer could not be read' };
  if (o._type !== undefined && o._type !== 'video') return { ok: false, why: 'that link is to a list of videos, and only one video is read at a time' };
  if (o.id !== want.id) return { ok: false, why: 'the site answered with another video than the one named' };
  if (num(o.age_limit) >= 18) return { ok: false, why: 'the video is behind an age check; it is not read' };
  const availability = typeof o.availability === 'string' ? o.availability : 'public';
  if (!['public', 'unlisted'].includes(availability)) return { ok: false, why: `the video is not open to everyone (${str(availability, 30)}); it is not read` };
  const live = typeof o.live_status === 'string' ? o.live_status : '';
  if (o.is_live === true || live === 'is_live' || live === 'is_upcoming') return { ok: false, why: 'the video is live or has not begun; ask again when it is over' };
  if (o.has_drm === true || o._has_drm === true) return { ok: false, why: 'the video is copy-protected (DRM); it is not read' };
  // captions: written ones before a machine's, English before others, the original before a translation
  const keys = (v: unknown) => (v && typeof v === 'object' ? Object.keys(v).filter((k) => LANG.test(k)) : []);
  const own = typeof o.language === 'string' ? o.language : '';
  const rank = (k: string) => (k === 'en-orig' ? 0 : k === 'en' ? 1 : /^en\b/.test(k) ? 2 : k === `${own}-orig` ? 3 : k === own ? 4 : 5);
  const best = (ks: string[]) => [...ks].sort((a, b) => rank(a) - rank(b) || a.localeCompare(b))[0];
  const manual = best(keys(o.subtitles));
  const auto = best(keys(o.automatic_captions).filter((k) => rank(k) < 5));
  const captions = manual ? { lang: manual, automatic: false } : auto ? { lang: auto, automatic: true } : null;
  // pictures: video alone, plain https (one file, or DASH pieces of one file, as long VODs come), with a size; sound alone
  const pictures: PictureFormat[] = [];
  const sounds: SoundFormat[] = [];
  for (const f of Array.isArray(o.formats) ? o.formats.slice(0, 500) : []) {
    const y = f as Record<string, unknown> | null;
    if (!y || typeof y.format_id !== 'string' || !/^[\w-]{1,40}$/.test(y.format_id) || !PLAIN.includes(String(y.protocol)) || y.has_drm === true) continue;
    const bytes = num(y.filesize) || num(y.filesize_approx);
    if (y.vcodec === 'none' && typeof y.acodec === 'string' && y.acodec !== 'none') sounds.push({ id: y.format_id, codec: str(y.acodec, 30), kbps: num(y.abr), bytes });
    if (typeof y.vcodec !== 'string' || y.vcodec === 'none' || y.acodec !== 'none' || !num(y.height)) continue;
    pictures.push({ id: y.format_id, height: num(y.height), codec: str(y.vcodec, 30), bytes });
  }
  return {
    ok: true,
    info: {
      meta: { kind: 'nct-video', schema: 1, id: want.id, source: want.source, title: str(o.title, 200), channel: str(o.channel, 100), url: want.url, duration: num(o.duration), published: day(o.upload_date) },
      captions,
      pictures,
      sounds,
    },
  };
}

/** The picture fetched for a height: the tallest that is not taller, H.264 before others (every tool reads it). */
export function pickPicture(fs: readonly PictureFormat[], height: number): PictureFormat | null {
  const codec = (f: PictureFormat) => (/^avc/.test(f.codec) ? 0 : /^vp/.test(f.codec) ? 1 : 2);
  return [...fs].filter((f) => f.height <= height).sort((a, b) => b.height - a.height || codec(a) - codec(b) || b.bytes - a.bytes)[0] ?? null;
}

/** The sound fetched for a transcript: speech needs little, so the smallest of 40 kbps or more, else the largest below. */
export function pickSound(fs: readonly SoundFormat[]): SoundFormat | null {
  const enough = fs.filter((f) => f.kbps >= 40).sort((a, b) => a.kbps - b.kbps || a.bytes - b.bytes);
  return enough[0] ?? [...fs].sort((a, b) => b.kbps - a.kbps)[0] ?? null;
}

/** Bytes a picture (or a sound) will take, for the whole video or a part of it; 0 when not known. */
export const pictureBytes = (f: { bytes: number }, duration: number, part: { from: number; to: number } | null): number =>
  !part || !duration ? f.bytes : Math.round((f.bytes * Math.min(part.to - part.from, duration)) / duration);

export const megabytes = (bytes: number): string => (bytes ? `${Math.max(1, Math.round(bytes / 1_000_000))} MB` : 'size not known');

/** What a refusal by the site means, in one sentence (yt-dlp's message); null when it is not one we know. */
export function refusalWords(message: string): string | null {
  const m = message.toLowerCase();
  if (/not a bot|captcha|unusual traffic/.test(m)) return 'the site asks to prove that no robot is asking; that check is never answered here, so the video is not read';
  if (/confirm your age|age-restricted|inappropriate for some users/.test(m)) return 'the video is behind an age check; it is not read';
  if (/members-only|join this channel|requires payment|premium/.test(m)) return 'the video is for members only; it is not read';
  if (/\bdrm\b/.test(m)) return 'the video is copy-protected (DRM); it is not read';
  if (/http error 429|too many requests/.test(m)) return 'the site says it was asked too often; wait, and try another day';
  if (/private video|sign in|log ?in|cookies/.test(m)) return 'the video needs someone to be signed in; it is not read';
  if (/http error 403|forbidden/.test(m)) return 'the site refused (403); it is not asked again';
  if (/unavailable|has been removed|no longer available|does not exist|not available/.test(m)) return 'the site says the video is not available';
  return null;
}
