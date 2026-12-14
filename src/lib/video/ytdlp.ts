// The command lines for yt-dlp and ffmpeg (docs/VIDEO.md): the one place they are built, so that a test can hold them to
// the rules: one named video, no sign-in, no cookies, nothing that pretends to be a browser, no proxy, no plug-ins, no
// parts fetched from elsewhere, no settings file of the person's, one request at a time with pauses. Pure.
import type { CaptionChoice } from './meta';

/** The version `npm run video -- setup` installs. */
export const YTDLP_VERSION = '2026.11.23';

/** Every call: nothing but what is asked, and slowly. */
export const SAFE_FLAGS: readonly string[] = [
  '--ignore-config',
  '--no-plugin-dirs',
  '--no-js-runtimes',
  '--no-remote-components',
  '--no-cookies',
  '--no-cookies-from-browser',
  '--no-cache-dir',
  '--no-update',
  '--no-exec',
  '--no-playlist',
  // an empty proxy is a direct connection, whatever the environment says; no made-up X-Forwarded-For header
  ...['--proxy', ''],
  ...['--xff', 'never'],
  ...['--sleep-requests', '2'],
  ...['--sleep-subtitles', '3'],
  ...['--retries', '1'],
  ...['--fragment-retries', '1'],
  ...['--extractor-retries', '0'],
  ...['--concurrent-fragments', '1'],
  ...['--socket-timeout', '30'],
  '--abort-on-error',
  '--no-progress',
  '--no-mtime',
];

/** What no call may hold (tests/video.test.ts): flags that sign in, disguise, search, run things or get past a check. */
export const FORBIDDEN_FLAGS: readonly RegExp[] = [
  /^--cookies/,
  /^--impersonate/,
  /^--(username|password|twofactor|video-password|netrc|ap-)/,
  /^--client-certificate/,
  /^--(remote-components|js-runtimes|plugin-dirs|use-extractors|extractor-args|add-headers?|user-agent|referer)$/,
  /^--(exec|batch-file|default-search|yes-playlist|download-archive|config-locations|geo-|allow-unplayable)/,
  /^ytsearch/i,
];

/** The details of one video (nothing is written). */
export const infoArgs = (url: string): string[] => [...SAFE_FLAGS, '--dump-single-json', '--skip-download', '--no-write-comments', '--', url];

/** Its captions, from the details already read. */
export const captionArgs = (infoFile: string, c: CaptionChoice, out: string): string[] => [
  ...SAFE_FLAGS,
  '--load-info-json',
  infoFile,
  '--skip-download',
  c.automatic ? '--write-auto-subs' : '--write-subs',
  '--sub-langs',
  c.lang,
  '--sub-format',
  'vtt',
  '--output',
  out,
];

/** Its picture (no sound), whole or a part, from the details already read. */
export const pictureArgs = (infoFile: string, format: string, out: string, o: { part: { from: number; to: number } | null; maxBytes: number }): string[] => [
  ...SAFE_FLAGS,
  '--load-info-json',
  infoFile,
  '--format',
  format,
  '--no-overwrites',
  ...(o.part ? ['--download-sections', `*${o.part.from}-${o.part.to}`] : ['--max-filesize', String(o.maxBytes)]),
  '--output',
  out,
];

/** Its sound alone (for a transcript), whole or a part: the same call as a picture, with a sound format. */
export const soundArgs = pictureArgs;

/** Still frames: every `every` seconds, or at each change of scene; showinfo prints the time of each on stderr. */
export function frameArgs(file: string, out: string, o: { every: number; scene: boolean; from: number | null; to: number | null; height: number }): string[] {
  const pick = o.scene ? 'isnan(prev_selected_t)+gt(scene,0.2)' : `isnan(prev_selected_t)+gte(t-prev_selected_t,${o.every})`;
  return [
    '-hide_banner',
    '-nostdin',
    '-nostats',
    '-y',
    ...(o.from !== null ? ['-ss', String(o.from)] : []),
    ...(o.to !== null ? ['-to', String(o.to)] : []),
    ...['-protocol_whitelist', 'file'],
    ...['-i', file],
    '-an',
    ...['-vf', `select='${pick}',showinfo,scale=-2:'min(${o.height},ih)'`],
    ...['-fps_mode', 'vfr'],
    ...['-q:v', '3'],
    out,
  ];
}

/** The times showinfo printed, in order. */
export const shownTimes = (stderr: string): number[] => [...stderr.matchAll(/showinfo[^\n]*\bpts_time:\s*(-?[\d.]+)/g)].map((m) => Math.max(0, Number(m[1])));
