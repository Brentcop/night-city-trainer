// Times in a video: "12:34", "1:02:03" or plain seconds. Pure.

/** Seconds, or null. */
export function parseClock(text: string): number | null {
  const t = text.trim();
  if (/^\d{1,6}(?:\.\d+)?$/.test(t)) return Number(t);
  const m = t.match(/^(?:(\d{1,3}):)?(\d{1,3}):(\d{2})(?:\.(\d{1,3}))?$/);
  if (!m || Number(m[3]) > 59 || (m[1] !== undefined && Number(m[2]) > 59)) return null;
  return Number(m[1] ?? 0) * 3600 + Number(m[2]) * 60 + Number(m[3]) + Number(`0.${m[4] ?? 0}`);
}

/** "12:34", "1:02:03". */
export function clockText(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const h = Math.floor(s / 3600);
  const mm = Math.floor((s % 3600) / 60);
  const ss = String(s % 60).padStart(2, '0');
  return h ? `${h}:${String(mm).padStart(2, '0')}:${ss}` : `${mm}:${ss}`;
}

/** A still frame's file name by its time: "1-02-03.5.jpg" (the tenths only when there are any). */
export function frameName(seconds: number): string {
  const tenths = Math.round(seconds * 10);
  const s = Math.floor(tenths / 10);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${Math.floor(s / 3600)}-${p(Math.floor((s % 3600) / 60))}-${p(s % 60)}${tenths % 10 ? `.${tenths % 10}` : ''}.jpg`;
}

/** The time in a frame's file name, or null. */
export function frameTime(name: string): number | null {
  const m = name.match(/^(\d+)-(\d{2})-(\d{2})(?:\.(\d))?\.jpg$/);
  return m ? Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3]) + Number(m[4] ?? 0) / 10 : null;
}
