// An empty game record to fill in from a video (docs/VIDEO.md, `npm run record -- draft`): the header, the link, and one
// timestamp per still frame. Nothing is read from the picture. Pure.
import { PLAY_FORMATS, type PlayFormat } from '../playFormat';
import { clockText, frameTime } from './clock';
import type { VideoMeta } from './meta';

export function draftRecord(o: { meta: Pick<VideoMeta, 'id' | 'url' | 'published'>; frames: readonly string[]; at: number; to: number; format?: PlayFormat }): string {
  const frames = o.frames
    .flatMap((f) => {
      const t = frameTime(f);
      return t !== null && t >= o.at && t <= o.to ? [{ f, t }] : [];
    })
    .sort((a, b) => a.t - b.t);
  const fewer = o.format !== undefined && PLAY_FORMATS[o.format].sealed && o.format !== 'prerelease';
  const out = [
    'nct-record 1',
    '# a draft to fill in by hand (docs/GAME_RECORD.md); write ? for what the picture does not show',
    'p1 deck: ?',
    'p2 deck: ?',
    'first: ?',
    ...(o.format ? [`format: ${o.format}`] : []),
    ...(o.meta.published ? [`date: ${o.meta.published}`] : []),
    `source: ${o.meta.url || o.meta.id} from ${clockText(o.at)}`,
    '',
    `p1 legends: ?, ?, ?${fewer ? '  # as many as the list has, or none' : ''}`,
    'p2 legends: ?, ?, ?',
    'p1 hand: ?, ?, ?, ?, ?, ?',
    'p2 hand: ?, ?, ?, ?, ?, ?',
    '',
    '# turn 1 p1',
  ];
  if (frames.length) for (const x of frames) out.push(`[${clockText(x.t)}]  # frames/${x.f}`);
  else {
    out.push(`# no frames of this part yet: npm run video -- frames ${o.meta.id} --from ${clockText(o.at)} --to ${clockText(o.to)}`);
    for (let t = Math.floor(o.at); t <= o.to; t += 30) out.push(`[${clockText(t)}]`);
  }
  return `${out.join('\n')}\n`;
}
