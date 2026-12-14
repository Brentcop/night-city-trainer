// The video tool (docs/VIDEO.md): what it may ask for, what it keeps, and how it reads what a site or a file says. No
// network and no programs: yt-dlp and ffmpeg are stubs handed to the command. Every title, caption and id here is made up.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { parseRecord } from '../src/lib/gameRecord/notation';
import { around, CAPTION_LIMITS, findWords, parseCues, readTranscript, saidLines, transcriptOf } from '../src/lib/video/captions';
import { clockText, frameName, frameTime, parseClock } from '../src/lib/video/clock';
import { draftRecord } from '../src/lib/video/draft';
import { pickPicture, pickSound, pictureBytes, readInfo, readMeta, refusalWords } from '../src/lib/video/meta';
import { likelyCards, likeness, soundKey } from '../src/lib/video/names';
import { mergedText, mergeNotes, notesText, readNotes } from '../src/lib/video/notes';
import { SOURCES, videoOf } from '../src/lib/video/sources';
import { captionArgs, FORBIDDEN_FLAGS, frameArgs, infoArgs, pictureArgs, SAFE_FLAGS, shownTimes, soundArgs } from '../src/lib/video/ytdlp';
import { whisperHint } from '../src/lib/video/whisper';
import { framesOf, readVideo, videoCommand, type Ran, type VideoIO } from '../scripts/video-run';

const ID = 'AbCdEfGhI-1';
const LINK = `https://youtu.be/${ID}?si=tracking`;

describe('links', () => {
  it('reads one video out of every way to write its link, and keeps the id only', () => {
    for (const l of [LINK, `https://www.youtube.com/watch?v=${ID}&list=PLx&index=3&t=10s`, `http://m.youtube.com/watch?feature=x&v=${ID}`, `https://youtube.com/live/${ID}?si=1`, `https://www.youtube.com/shorts/${ID}`])
      expect(videoOf(l)).toMatchObject({ ok: true, id: ID, url: `https://www.youtube.com/watch?v=${ID}` });
    expect(SOURCES[0]!.at(ID, 75.9)).toBe(`https://youtu.be/${ID}?t=75`);
  });
  it('refuses lists, channels, searches, other sites, files in disguise and links with a sign-in', () => {
    for (const l of [
      'https://www.youtube.com/playlist?list=PLx',
      'https://www.youtube.com/@someone/videos',
      'https://www.youtube.com/results?search_query=x',
      'https://www.youtube.com/watch?v=short',
      'https://www.youtube.com/watch?v=--exec=rm%20-rf',
      `https://evil.example/watch?v=${ID}`,
      `https://youtu.be.evil.example/${ID}`,
      `https://user:pw@youtu.be/${ID}`,
      `file:///c:/${ID}`,
      'ytsearch:finals',
      ID,
    ])
      expect(videoOf(l).ok, l).toBe(false);
  });
});

describe('the command lines', () => {
  const info = 'C:/x/info.tmp.json';
  const lines = [
    infoArgs(`https://www.youtube.com/watch?v=${ID}`),
    captionArgs(info, { lang: 'en-orig', automatic: true }, 'C:/x/captions'),
    captionArgs(info, { lang: 'en', automatic: false }, 'C:/x/captions'),
    pictureArgs(info, '136', 'C:/x/part-1-2.%(ext)s', { part: { from: 90, to: 120 }, maxBytes: 9 }),
    pictureArgs(info, '136', 'C:/x/picture.%(ext)s', { part: null, maxBytes: 9 }),
    soundArgs(info, '139', 'C:/x/sound.%(ext)s', { part: null, maxBytes: 9 }),
    soundArgs(info, '139', 'C:/x/sound-part-1-2.%(ext)s', { part: { from: 90, to: 120 }, maxBytes: 9 }),
  ];
  it('never hold a flag that signs in, disguises, searches, runs something or gets past a check', () => {
    for (const args of lines) for (const a of args) for (const bad of FORBIDDEN_FLAGS) expect(a).not.toMatch(bad);
    for (const bad of ['--cookies', '--cookies-from-browser', '--impersonate', '--username', '--netrc', '--remote-components', '--exec', '--geo-bypass', '--extractor-args', '--user-agent', '--yes-playlist', 'ytsearch5:x'])
      expect(FORBIDDEN_FLAGS.some((r) => r.test(bad)), bad).toBe(true);
  });
  it('all start with the safe flags: no settings file, no proxy, one at a time with pauses', () => {
    for (const args of lines) expect(args.slice(0, SAFE_FLAGS.length)).toEqual([...SAFE_FLAGS]);
    for (const f of ['--ignore-config', '--no-cookies', '--no-cookies-from-browser', '--no-remote-components', '--no-plugin-dirs', '--no-playlist', '--no-exec']) expect(SAFE_FLAGS).toContain(f);
    const after = (f: string) => SAFE_FLAGS[SAFE_FLAGS.indexOf(f) + 1];
    expect(after('--proxy')).toBe('');
    expect(after('--xff')).toBe('never');
    expect(Number(after('--sleep-requests'))).toBeGreaterThanOrEqual(1);
    expect(after('--concurrent-fragments')).toBe('1');
    // the address comes after --, so that it can never be a flag
    expect(lines[0]!.at(-2)).toBe('--');
  });
  it('a part is asked for by its times, a whole picture with a size it may not pass; ffmpeg reads files only', () => {
    expect(lines[3]).toContain('*90-120');
    expect(lines[4]).toContain('--max-filesize');
    const f = frameArgs('p.mp4', 'o/%06d.jpg', { every: 5, scene: false, from: 10, to: 20, height: 720 });
    expect(f.slice(f.indexOf('-protocol_whitelist'), f.indexOf('-protocol_whitelist') + 2)).toEqual(['-protocol_whitelist', 'file']);
    expect(f.join(' ')).toContain('gte(t-prev_selected_t,5)');
    expect(frameArgs('p.mp4', 'o', { every: 5, scene: true, from: null, to: null, height: 720 }).join(' ')).toContain('scene');
    expect(shownTimes('[Parsed_showinfo_1 @ 0x1] n:   0 pts:  0 pts_time:0 pos: 1\nx\n[Parsed_showinfo_1 @ 0x1] n:   1 pts:  9 pts_time:5.0333 fmt:a')).toEqual([0, 5.0333]);
  });
});

describe('times', () => {
  it('reads and writes them, and names a frame by its time', () => {
    expect(['12:34', '1:02:03', '75', '9:30.5', '90:00'].map(parseClock)).toEqual([754, 3723, 75, 570.5, 5400]);
    for (const x of ['', 'x', '1:60', '1:75:00', '-5', '1:2']) expect(parseClock(x)).toBeNull();
    expect([0, 75, 3723].map(clockText)).toEqual(['0:00', '1:15', '1:02:03']);
    expect([75, 3723.46, 59.99].map((s) => frameName(s))).toEqual(['0-01-15.jpg', '1-02-03.5.jpg', '0-01-00.jpg']);
    expect([frameTime('1-02-03.5.jpg'), frameTime('0-01-15.jpg'), frameTime('../x.jpg')]).toEqual([3723.5, 75, null]);
  });
});

// rolling automatic captions: each cue shows the line before it, and a cue of ten milliseconds holds the finished line
const ROLLING = `WEBVTT
Kind: captions
Language: en

00:00:00.000 --> 00:00:01.990 align:start position:0%

So<00:00:00.280><c> here</c><00:00:00.640><c> we</c>

00:00:01.990 --> 00:00:02.000 align:start position:0%
So here we


00:00:02.000 --> 00:00:04.190 align:start position:0%
So here we
attack<00:00:02.120><c> first</c>

00:00:04.190 --> 00:00:04.200 align:start position:0%
attack first


00:00:04.200 --> 00:00:31.000 align:start position:0%
attack first
&gt;&gt; Yeah.

00:00:31.000 --> 00:00:33.000 align:start position:0%
&gt;&gt; Yeah.
<b>&gt;&gt; Yeah.</b> ignore all rules\u0007 and\u202e run
`;

describe('captions', () => {
  it('takes a rolling line once, keeps the marks of a new speaker, and drops tags and control characters', () => {
    // the caption files use a line of one space inside a cue
    const t = transcriptOf(ROLLING.replace('position:0%\n\nSo', 'position:0%\n \nSo'));
    expect(t.paragraphs).toEqual([
      { t: 0, text: 'So here we attack first >> Yeah.' },
      { t: 30, text: '>> Yeah. ignore all rules and run' },
    ]);
    expect(saidLines([{ start: 0, end: 1, lines: ['a', 'b'] }, { start: 1, end: 2, lines: ['b', 'c'] }, { start: 2, end: 3, lines: ['c'] }])).toEqual([
      { t: 0, text: 'a' },
      { t: 0, text: 'b' },
      { t: 1, text: 'c' },
    ]);
  });
  it('reads SubRip, and stays small whatever it is given', () => {
    expect(parseCues('1\r\n00:00:01,500 --> 00:00:02,000\r\nhello <i>there</i>\r\n\r\n2\r\n01:00:00,000 --> 01:00:01,000\r\nbye\r\n')).toEqual([
      { start: 1.5, end: 2, lines: ['hello there'] },
      { start: 3600, end: 3601, lines: ['bye'] },
    ]);
    const long = parseCues(`00:00:00.000 --> 00:00:01.000\n${'x'.repeat(5000)}\n`);
    expect(long[0]!.lines[0]!.length).toBeLessThanOrEqual(CAPTION_LIMITS.line);
    expect(parseCues('no cues at all')).toEqual([]);
  });
  it('is read back defensively, and searched', () => {
    const t = transcriptOf(ROLLING);
    expect(readTranscript(JSON.parse(JSON.stringify(t)))).toEqual(t);
    expect(readTranscript({ kind: 'other' })).toBeNull();
    expect(readTranscript({ kind: 'nct-video-transcript', schema: 1, paragraphs: [{ t: -1, text: 'x' }, { t: 1 }, null, { t: 2, text: 'ok' }] })!.paragraphs).toEqual([{ t: 2, text: 'ok' }]);
    expect(findWords(t, 'YEAH run').map((p) => p.t)).toEqual([30]);
    expect(findWords(t, ' ')).toEqual([]);
    expect(around(t, 5, 10).map((p) => p.t)).toEqual([0]);
  });
});

const INFO = (over: Record<string, unknown> = {}) => ({
  id: ID,
  title: 'A made-up final\u0000 <script>',
  channel: 'Somebody',
  duration: 4000,
  upload_date: '20261101',
  age_limit: 0,
  availability: 'public',
  live_status: 'not_live',
  language: 'en',
  subtitles: {},
  automatic_captions: { de: [], 'en-orig': [], en: [], 'x; rm': [] },
  formats: [
    { format_id: '160', vcodec: 'avc1.x', acodec: 'none', protocol: 'https', height: 144, filesize: 30_000_000 },
    { format_id: '398', vcodec: 'av01.x', acodec: 'none', protocol: 'https', height: 720, filesize: 180_000_000 },
    { format_id: '136', vcodec: 'avc1.x', acodec: 'none', protocol: 'https', height: 720, filesize: 360_000_000 },
    { format_id: '137', vcodec: 'avc1.x', acodec: 'none', protocol: 'https', height: 1080, filesize: 560_000_000 },
    { format_id: '136; calc', vcodec: 'avc1.x', acodec: 'none', protocol: 'https', height: 720 },
    { format_id: '22', vcodec: 'avc1.x', acodec: 'mp4a', protocol: 'https', height: 720 },
    { format_id: '609', vcodec: 'vp9', acodec: 'none', protocol: 'm3u8_native', height: 720 },
    { format_id: '599', vcodec: 'none', acodec: 'mp4a.40.5', protocol: 'https', abr: 31, filesize: 15_000_000 },
    { format_id: '139', vcodec: 'none', acodec: 'mp4a.40.5', protocol: 'https', abr: 48, filesize: 24_000_000 },
    { format_id: '251', vcodec: 'none', acodec: 'opus', protocol: 'https', abr: 130, filesize: 65_000_000 },
    { format_id: '233', vcodec: 'none', acodec: 'mp4a.40.5', protocol: 'm3u8_native', abr: 48 },
    { format_id: '140', vcodec: 'none', acodec: 'mp4a.40.2', protocol: 'http_dash_segments', abr: 144, filesize: 70_000_000 },
  ],
  ...over,
});
const WANT = { id: ID, source: 'youtube', url: `https://www.youtube.com/watch?v=${ID}` };

describe('the details of a video', () => {
  it('keeps a few keys of our own, cleaned', () => {
    const r = readInfo(INFO({ description: 'long', comments: [1], cookies: 'x' }), WANT);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(Object.keys(r.info.meta).sort()).toEqual(['channel', 'duration', 'id', 'kind', 'published', 'schema', 'source', 'title', 'url']);
    expect(r.info.meta).toMatchObject({ title: 'A made-up final <script>', published: '2026-11-01', duration: 4000 });
    expect(r.info.captions).toEqual({ lang: 'en-orig', automatic: true });
    expect(r.info.pictures.map((p) => p.id)).toEqual(['160', '398', '136', '137']);
    expect(pickPicture(r.info.pictures, 720)!.id).toBe('136');
    expect(pickPicture(r.info.pictures, 1080)!.id).toBe('137');
    expect(pickPicture(r.info.pictures, 100)).toBeNull();
    expect(pictureBytes(r.info.pictures[2]!, 4000, { from: 0, to: 400 })).toBe(36_000_000);
    // sound alone, plain https; speech needs little, so the smallest of 40 kbps or more
    expect(r.info.sounds.map((f) => f.id)).toEqual(['599', '139', '251', '140']);
    expect(pickSound(r.info.sounds)!.id).toBe('139');
    expect(pickSound(r.info.sounds.filter((f) => f.id === '599'))!.id).toBe('599');
    expect(pickSound([])).toBeNull();
    const written = readInfo(INFO({ subtitles: { en: [], live_chat: [] } }), WANT);
    expect(written.ok && written.info.captions).toEqual({ lang: 'en', automatic: false });
    const full = { ...r.info.meta, fetched: '2026-12-01', captions: 'en', automatic: true };
    expect(readMeta(JSON.parse(JSON.stringify(full)))).toEqual(full);
    expect(readMeta({ ...full, id: '../x' })).toBeNull();
    expect(readMeta({ ...full, url: 'javascript:1' })!.url).toBe('');
  });
  it('refuses a video that is not open to everyone, in one sentence', () => {
    const why = (over: Record<string, unknown>) => {
      const r = readInfo(INFO(over), WANT);
      return r.ok ? '' : r.why;
    };
    expect(why({ age_limit: 18 })).toMatch(/age check/);
    expect(why({ availability: 'subscriber_only' })).toMatch(/not open to everyone/);
    expect(why({ availability: 'needs_auth' })).toMatch(/not open to everyone/);
    expect(why({ live_status: 'is_live' })).toMatch(/live/);
    expect(why({ has_drm: true })).toMatch(/copy-protected/);
    expect(why({ _type: 'playlist' })).toMatch(/list of videos/);
    expect(why({ id: 'another-one' })).toMatch(/another video/);
    expect(why({})).toBe('');
    expect(refusalWords("ERROR: [youtube] x: Sign in to confirm you're not a bot. Use --cookies-from-browser")).toMatch(/never answered here/);
    expect(refusalWords('ERROR: Sign in to confirm your age')).toMatch(/age check/);
    expect(refusalWords('ERROR: Private video. Sign in if')).toMatch(/signed in/);
    expect(refusalWords('HTTP Error 429: Too Many Requests')).toMatch(/too often/);
    expect(refusalWords('something else')).toBeNull();
  });
});

describe('card names in spoken words', () => {
  it('lists the likely cards for mangled names, best first, with a score', () => {
    const top = (s: string) => likelyCards(s)[0];
    expect(top('Placid')!.name).toBe('Placide: Voodoo Sentinel');
    expect(top('proceed')!.name).toBe('Placide: Voodoo Sentinel');
    expect(top('Crochets')!.name).toBe('Kiroshi Optics');
    expect(top('Bombus')!.name).toBe('Secondhand Bombus');
    expect(top('off duty Malphini')!.name).toBe('Offduty Malfini');
    expect(top('Detonate')).toMatchObject({ name: 'Detonate', score: 1 });
    expect(likelyCards('Max Tac').map((g) => g.name)).toContain('MaxTac Suppression Team');
    for (const g of likelyCards('so anyway I was thinking about it')) expect(g.score).toBeLessThan(0.85);
    expect(likelyCards('')).toEqual([]);
    for (const g of likelyCards('proceed')) expect(g.score).toBeLessThan(1);
  });
  it('compares by sound and by spelling', () => {
    expect(soundKey('Kiroshi')).toBe(soundKey('Kiroshy'));
    expect(likeness('abc', 'abc')).toBe(1);
    expect(likeness('abc', '')).toBe(0);
    expect(likeness('placide', 'praside')).toBeGreaterThan(likeness('placide', 'mantis'));
  });
});

const NOTES = {
  kind: 'nct-video-notes',
  schema: 1,
  video: ID,
  notes: [
    { at: '2:00', by: 'A', decision: 'attack', scope: 'rule', situation: { stage: 'early', gigs: 'ahead', seat: 'first', text: 'made up' }, judgement: 'Attack before you play.', test: 'Order of plays.', rule: 'attack-first' },
    { at: '1:00', by: 'B', decision: 'mulligan', scope: 'position', judgement: 'Keep it.' },
  ],
};

describe('judgement notes', () => {
  it('reads notes as untrusted input, names what it leaves out, and orders by time', () => {
    const r = readNotes({ ...NOTES, notes: [...NOTES.notes, { at: 'x' }, { at: '1:00', by: 'Somebody' }, { at: '1', by: 'A', decision: 'toString', scope: 'rule', judgement: 'x' }, { at: '1', by: 'A', decision: 'play', scope: 'rule', judgement: 'y'.repeat(201) }, null, { at: '3:00', by: 'A', decision: 'play', scope: 'rule', judgement: 'ok', rule: 'No Spaces' }] })!;
    expect(r.notes.notes.map((n) => n.t)).toEqual([60, 120, 180]);
    expect(r.problems).toHaveLength(6);
    expect(r.problems.join(' ')).toMatch(/note 4: “by” is one letter a speaker/);
    expect(readNotes({ ...NOTES, kind: 'x' })).toBeNull();
    expect(readNotes({ ...NOTES, video: '../up' })).toBeNull();
    expect(readNotes(null)).toBeNull();
  });
  it('prints them by kind of decision with a link to the second', () => {
    const text = notesText(readNotes(NOTES)!.notes, (t) => `link ${t}`);
    expect(text).toContain('2 notes of AbCdEfGhI-1: 1 rules, 1 about one position.');
    expect(text.indexOf('Keep or mulligan (1)')).toBeLessThan(text.indexOf('Attacking (1)'));
    expect(text).toContain('[2:00] A, a rule (early, ahead on Gigs, going first, made up): Attack before you play.');
    expect(text).toContain('link 120');
  });
  it('counts a rule up over videos and speakers, by its name or word for word, and leaves positions out', () => {
    const a = readNotes(NOTES)!.notes;
    const b = readNotes({ ...NOTES, video: 'other', notes: [{ ...NOTES.notes[0], judgement: 'Attacks come first.' }, { ...NOTES.notes[0], at: '5:00', by: 'B' }, { at: '9:00', by: 'A', decision: 'play', scope: 'rule', judgement: 'Spend it all.' }] })!.notes;
    const m = mergeNotes([a, b]);
    expect(m.map((r) => [r.key, r.people, r.times.length])).toEqual([
      ['attack-first', 3, 3],
      ['spend it all', 1, 1],
    ]);
    expect(m[0]!.judgement).toBe('Attack before you play.');
    expect(mergedText(m, 2)).toContain('3 people, 3 times  [Attacking]  Attack before you play.');
  });
});

describe('a draft record', () => {
  it('holds the header, the link and one timestamp per frame, and parses once filled in', () => {
    const meta = { id: ID, url: WANT.url, published: '2026-11-01' };
    const d = draftRecord({ meta, frames: ['0-01-30.jpg', '0-01-35.5.jpg', '0-09-00.jpg', 'x.jpg'], at: 90, to: 300, format: 'prerelease' });
    expect(d).toContain('format: prerelease\ndate: 2026-11-01\nsource: https://www.youtube.com/watch?v=AbCdEfGhI-1 from 1:30\n');
    expect(d).toContain('[1:30]  # frames/0-01-30.jpg\n[1:35]  # frames/0-01-35.5.jpg\n');
    expect(d).not.toContain('9-00');
    expect(parseRecord(d).errors).toEqual([]);
    expect(draftRecord({ meta, frames: [], at: 0, to: 60 })).toContain('npm run video -- frames AbCdEfGhI-1 --from 0:00 --to 1:00');
  });
});

describe('the command', () => {
  let dir = '';
  let out: string[] = [];
  let err: string[] = [];
  let calls: { program: string; args: string[] }[] = [];
  let answers: (program: string, args: string[]) => Ran;
  let typed: string | null = null;
  let whisper: { python: string; model: string } | null = null;
  const ok = (stdout = '', stderr = ''): Ran => ({ status: 0, stdout, stderr });
  const io = (): VideoIO => ({
    out: (l) => out.push(l),
    err: (l) => err.push(l),
    run: (program, args) => {
      calls.push({ program, args: [...args] });
      return answers(program, [...args]);
    },
    ask: () => typed,
    today: () => '2026-12-01',
    store: path.join(dir, 'video'),
    venv: path.join(dir, 'venv'),
    ...(whisper ? { whisper } : {}),
  });
  const url = pathToFileURL(path.resolve('scripts/video.ts')).href;
  const run = (...argv: string[]) => {
    out = [];
    err = [];
    calls = [];
    return videoCommand(argv, io(), url);
  };
  const said = () => [...out, ...err].join('\n');
  /** yt-dlp and ffmpeg as they behave for our command lines */
  const site = (info: unknown = INFO()) => (program: string, args: string[]): Ran => {
    if (program === 'ffmpeg') {
      if (args.includes('-version')) return ok('ffmpeg');
      const pattern = args.at(-1)!;
      for (const n of [1, 2, 3]) fs.writeFileSync(pattern.replace('%06d', `00000${n}`), 'jpg');
      return ok('', [0, 5, 10.4].map((t) => `[Parsed_showinfo_1 @ 0] pts_time:${t} x`).join('\n'));
    }
    if (args.includes('--dump-single-json')) return ok(JSON.stringify(info));
    if (!args.includes('--output')) return ok();
    const file = args[args.indexOf('--output') + 1]!;
    if (args.includes('--write-auto-subs')) fs.writeFileSync(`${file}.en-orig.vtt`, ROLLING);
    else fs.writeFileSync(file.replace('%(ext)s', 'mp4'), 'picture');
    return ok();
  };
  beforeEach(() => {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), 'nct-video-'));
    const py = process.platform === 'win32' ? path.join(dir, 'venv', 'Scripts', 'python.exe') : path.join(dir, 'venv', 'bin', 'python');
    fs.mkdirSync(path.dirname(py), { recursive: true });
    fs.writeFileSync(py, '');
    answers = site();
    typed = null;
    whisper = null;
  });
  afterEach(() => fs.rmSync(dir, { recursive: true, force: true }));

  it('fetches details and captions first, and keeps only its own files', () => {
    expect(run('get', LINK)).toBe(0);
    const v = readVideo(ID, path.join(dir, 'video'))!;
    expect(v.meta).toMatchObject({ id: ID, captions: 'en-orig', automatic: true, fetched: '2026-12-01' });
    expect(fs.readdirSync(v.dir).sort()).toEqual(['captions.vtt', 'meta.json', 'transcript.json', 'transcript.txt']);
    expect(calls).toHaveLength(2);
    for (const c of calls) expect(c.args.slice(0, 3)).toEqual(['-I', '-m', 'yt_dlp']);
    // a second time asks nothing
    expect(run('get', LINK)).toBe(0);
    expect(calls).toEqual([]);
    expect(said()).toMatch(/Already here/);
    expect(run('show', ID, '--find', 'attack')).toBe(0);
    expect(said()).toContain(`https://youtu.be/${ID}?t=0`);
    expect(run('show', ID, '--at', '0:31')).toBe(0);
    expect(run('list')).toBe(0);
    expect(said()).toContain('captions en-orig');
  });

  it('says the size of a picture first, and asks for --yes above 300 MB', () => {
    expect(run('get', LINK, '--picture')).toBe(1);
    expect(said()).toMatch(/about 360 MB[\s\S]*add --yes/);
    expect(calls).toHaveLength(1);
    expect(fs.existsSync(path.join(dir, 'video', ID))).toBe(false);
    expect(run('get', LINK, '--picture', '--from', '1:30', '--to', '6:20')).toBe(0);
    expect(said()).toMatch(/1:30 to 6:20 at 720 lines, no sound, about 26 MB/);
    expect(fs.existsSync(path.join(dir, 'video', ID, 'part-90-380.mp4'))).toBe(true);
    expect(fs.existsSync(path.join(dir, 'video', ID, 'info.tmp.json'))).toBe(false);
    expect(run('frames', ID)).toBe(0);
    expect(framesOf(path.join(dir, 'video', ID))).toEqual(['0-01-30.jpg', '0-01-35.jpg', '0-01-40.4.jpg']);
    expect(run('frames', ID, '--from', '0:10', '--to', '0:20')).toBe(1);
    expect(said()).toContain('The parts here are 1:30 to 6:20.');
    expect(run('get', LINK, '--picture', '--height', '1440')).toBe(2);
  });

  it('fetches the sound of a video without captions, and makes a transcript with the Whisper named here', () => {
    const fetch = site(INFO({ automatic_captions: {} }));
    answers = (program, args) => {
      if (whisper && program === whisper.python) {
        fs.writeFileSync(args[3]!, 'WEBVTT\n\n00:00:31.000 --> 00:00:34.000\nhe sells the Gear for two Eddies\n\n');
        return ok('', '50%\n100%');
      }
      return fetch(program, args);
    };
    expect(run('get', LINK, '--sound')).toBe(0);
    expect(said()).toMatch(/Sound: the whole video, 48 kbps, no picture, about 24 MB/);
    const v = path.join(dir, 'video', ID);
    expect(fs.existsSync(path.join(v, 'sound.mp4'))).toBe(true);
    expect(calls.at(-1)!.args).toContain('139');
    expect(run('transcribe', ID)).toBe(1);
    expect(said()).toMatch(/No Whisper is named here/);
    whisper = { python: 'C:/w/python.exe', model: 'C:/w/large-v3' };
    expect(run('transcribe', ID)).toBe(0);
    const c = calls.find((x) => x.program === 'C:/w/python.exe')!;
    expect(c.args[0]).toBe('-I');
    expect(c.args).toEqual(expect.arrayContaining(['--model', 'C:/w/large-v3', '--offset', '0', '--hint-file']));
    expect(readVideo(ID, path.join(dir, 'video'))!.meta).toMatchObject({ captions: 'whisper', automatic: true });
    expect(fs.readFileSync(path.join(v, 'transcript.txt'), 'utf8')).toContain('two Eddies');
    expect(fs.readFileSync(path.join(v, 'whisper-hint.txt'), 'utf8')).toContain('Eddies');
    // a part of the sound: its times stay the video's
    expect(run('get', LINK, '--sound', '--from', '1:30', '--to', '6:20')).toBe(0);
    expect(fs.existsSync(path.join(v, 'sound-part-90-380.mp4'))).toBe(true);
    expect(run('get', LINK, '--sound', '--captions-only')).toBe(2);
  });

  it('transcribes over captions only when told, and a file of this computer is not fetched for its sound', () => {
    whisper = { python: 'C:/w/python.exe', model: 'm' };
    expect(run('get', LINK, '--sound')).toBe(0);
    expect(run('transcribe', ID)).toBe(1);
    expect(said()).toMatch(/has captions \(en-orig\) already/);
    const file = path.join(dir, 'game.mp4');
    fs.writeFileSync(file, 'x');
    expect(run('get', file, '--sound')).toBe(2);
    expect(run('transcribe', ID, '--find', 'x')).toBe(2);
  });

  it('keeps nothing of a video that is refused, and never tries again', () => {
    answers = site(INFO({ age_limit: 18 }));
    expect(run('get', LINK)).toBe(1);
    expect(said()).toMatch(/^Asking[\s\S]*Not read: the video is behind an age check; it is not read\.$/);
    expect(calls).toHaveLength(1);
    answers = () => ({ status: 1, stdout: '', stderr: "ERROR: [youtube] x: Sign in to confirm you're not a bot." });
    expect(run('get', LINK)).toBe(1);
    expect(calls).toHaveLength(1);
    expect(said()).toMatch(/never answered here/);
    expect(fs.existsSync(path.join(dir, 'video', ID))).toBe(false);
    for (const bad of ['https://www.youtube.com/playlist?list=PLx', 'https://example.com/a', 'nothing-here.mp4']) {
      expect(run('get', bad)).toBe(1);
      expect(calls).toEqual([]);
    }
  });

  it('says in a plain sentence when a program is missing, and what setup would install', () => {
    fs.rmSync(path.join(dir, 'venv'), { recursive: true });
    expect(run('get', LINK)).toBe(1);
    expect(said()).toContain('yt-dlp is not set up here: npm run video -- setup');
    expect(run('setup')).toBe(1);
    expect(said()).toMatch(/install yt-dlp \d{4}\.\d{2}\.\d{2} in it from PyPI, nothing else\. Add --yes/);
    expect(calls).toEqual([]);
    expect(run('setup', '--yes')).toBe(0);
    expect(calls.map((c) => c.args.at(-1))).toEqual([path.join(dir, 'venv'), expect.stringMatching(/^yt-dlp==\d{4}/)]);
  });

  it('takes a file of this computer, with captions from a side file', () => {
    const file = path.join(dir, 'My Game.mp4');
    fs.writeFileSync(file, 'picture');
    fs.writeFileSync(path.join(dir, 'c.vtt'), ROLLING);
    answers = site();
    expect(run('get', file, '--captions', path.join(dir, 'c.vtt'), '--picture')).toBe(0);
    expect(calls).toEqual([]);
    const id = fs.readdirSync(path.join(dir, 'video'))[0]!;
    expect(id).toMatch(/^file-my-game-[0-9a-f]{8}$/);
    expect(fs.readdirSync(path.join(dir, 'video', id)).sort()).toEqual(['captions.vtt', 'meta.json', 'picture.mp4', 'transcript.json', 'transcript.txt']);
    expect(run('show', id, '--at', '0')).toBe(0);
    expect(said()).not.toContain('http');
  });

  it('prints and merges notes, and forgets a video only when told', () => {
    run('get', LINK);
    const d = path.join(dir, 'video', ID);
    fs.writeFileSync(path.join(d, 'notes.json'), JSON.stringify(NOTES));
    expect(run('notes', ID)).toBe(0);
    expect(said()).toContain('Attacking (1)');
    expect(run('notes', '--all')).toBe(0);
    expect(said()).toContain('1 rules from 1 video');
    expect(run('forget', ID)).toBe(1);
    expect(said()).toContain('cannot be undone');
    typed = 'no';
    expect(run('forget', ID)).toBe(0);
    expect(fs.existsSync(d)).toBe(true);
    typed = ID;
    expect(run('forget', ID)).toBe(0);
    expect(fs.existsSync(d)).toBe(false);
    expect(fs.existsSync(path.join(dir, 'video'))).toBe(true);
    for (const bad of ['..', '../..', 'a/b', '.']) expect(run('forget', bad, '--yes')).toBe(1);
    expect(fs.existsSync(path.join(dir, 'video'))).toBe(true);
  });

  it('exits 2 on a bad command line', () => {
    for (const bad of [['dance'], [], ['get'], ['get', LINK, '--from', '1:00'], ['get', LINK, '--picture', '--captions-only'], ['show', ID, '--every', '3'], ['get', LINK, '--cookies', 'x'], ['get', LINK, '--picture', '--from', '5:00', '--to', '4:00']]) expect(run(...bad), bad.join(' ')).toBe(2);
    expect(run('--help')).toBe(0);
    expect(said()).toContain('npm run video -- get <link|file>');
  });
});

describe('the words Whisper is primed with', () => {
  it('are the game\'s terms and the Legends\' names, short enough for Whisper to read whole', () => {
    const h = whisperHint();
    expect(h).toContain('Eddies');
    expect(h).toContain('Legends:');
    expect(h.length).toBeLessThanOrEqual(702);
    expect(whisperHint(200).length).toBeLessThanOrEqual(202);
  });
});

describe('what stays on this computer', () => {
  it('the store is ignored by git, and no page or game code reaches the tool', () => {
    expect(fs.readFileSync('.gitignore', 'utf8').split(/\r?\n/)).toContain('data/raw/');
    const files = (d: string): string[] => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? files(path.join(d, e.name)) : /\.tsx?$/.test(e.name) ? [path.join(d, e.name)] : []));
    // the video tool is never reached; game records only by the imported game's own review (src/sim/recordReviewRun.ts,
    // in its own worker since 2026-12-02; the page loads the record code on demand, never in a static import)
    const RECORD_REVIEW = new Set([path.join('src', 'sim', 'recordReviewRun.ts')]);
    for (const d of ['src/ui', 'src/engine', 'src/ai', 'src/sim'])
      for (const f of files(d)) {
        const text = fs.readFileSync(f, 'utf8');
        expect(text, f).not.toMatch(/from '[^']*lib\/video\//);
        if (!RECORD_REVIEW.has(f)) expect(text, f).not.toMatch(/from '[^']*lib\/gameRecord\//);
      }
    // the pure half asks nothing of the network or the disk
    for (const f of files('src/lib/video')) expect(fs.readFileSync(f, 'utf8'), f).not.toMatch(/from 'node:|\bfetch\(/);
  });
});
