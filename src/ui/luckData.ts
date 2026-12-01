// What the luck panels load and compute (src/lib/luck.ts; components/luck/): the head-to-head file, the recorded events, and
// an event field's chances, worked out here in slices between paints (as the Forecast page does) and kept for the visit.
// Loaded only with a luck panel, never with a page.
import { BUILTIN } from '../lib/browserLibrary';
import { listFingerprint } from '../engine/deck';
import { modelFromH2HFile, type ForecastModel, type H2HForecastFile } from '../lib/forecast';
import { CURRENT_SIM_VERSION } from '../lib/playedRecord';
import { entrantBase } from '../lib/entrants';
import { profileHref } from './components/DeckStats';
import type { StoredList } from '../lib/ratingGames';
import { fieldKey, fieldProblem, FieldRun, pooledIn, withoutEvents, type EventField, type FieldChances, type LuckEvent } from '../lib/luck';

const json = async <T,>(path: string): Promise<T | null> => {
  try {
    const r = await fetch(`${import.meta.env.BASE_URL}${path}`);
    return r.ok ? ((await r.json()) as T) : null;
  } catch {
    return null;
  }
};

let h2h: Promise<H2HForecastFile | null> | null = null;
/** The head-to-head file with a model of the current simulator, or null (missing, or fitted on another version). */
export function loadLuckFile(): Promise<H2HForecastFile | null> {
  h2h ??= json<H2HForecastFile>('data/h2h.json').then((f) => {
    if (!f) h2h = null; // let a later visit try again
    return f && Array.isArray(f.decks) && Array.isArray(f.pairs) && f.model && f.manifest?.simVersion === CURRENT_SIM_VERSION ? f : null;
  });
  return h2h;
}

const events = new Map<string, Promise<LuckEvent | null>>();
export function loadLuckEvent(id: number | string): Promise<LuckEvent | null> {
  const key = String(id);
  const hit = events.get(key);
  if (hit) return hit;
  const p = json<LuckEvent>(`tournaments/event-${encodeURIComponent(key)}.json`).then((e) => {
    if (!e) events.delete(key);
    return e && Array.isArray(e.rounds) && e.decks && Array.isArray(e.standings) ? { ...e, bracket: Array.isArray(e.bracket) ? e.bracket : [] } : null;
  });
  events.set(key, p);
  return p;
}

const lists = new Map<string, Set<string>>();
for (const d of BUILTIN) lists.set(d.deck.name, (lists.get(d.deck.name) ?? new Set<string>()).add(listFingerprint(d.deck)));
/** Whether a deck's stored list is the library's current list of it (what the ratings' pool asks: scripts/event-pool.ts currentListGate). */
export const sameList = (deck: string, list: StoredList): boolean => {
  const want = lists.get(deck);
  return !!want && !!list.legends && !!list.main && want.has(listFingerprint({ legends: [...list.legends], main: [...list.main] }));
};

const FILES = new Map(BUILTIN.map((d) => [d.deck.name, d.file]));
/** A library deck's page, by name. */
export const luckHref = (name: string): string | undefined => (FILES.has(name) ? profileHref(FILES.get(name)!) : undefined);

/** A model with the ratings fitted without these events' games, when the file pooled them on these lists; else the file's own. */
export function modelWithout(file: H2HForecastFile, evs: readonly LuckEvent[]): { model: ForecastModel; without: (number | string)[] } {
  const own = evs.filter((e) => pooledIn(file, e) && Object.entries(e.decks).every(([name, list]) => sameList(entrantBase(e.setup?.entrants ? { entrants: e.setup.entrants } : null, name), list)));
  if (own.length === evs.length && evs.length)
    try {
      return { model: modelFromH2HFile(withoutEvents(file, own)), without: own.map((e) => e.id) };
    } catch {
      // a game of theirs is not in the file: judged by the file's own ratings, and said so
    }
  return { model: modelFromH2HFile(file), without: [] };
}

const chances = new Map<string, Promise<FieldChances>>();
/** An event field's chances, in slices of about 30 ms; worked out once per model and field in a visit. */
export function chancesOf(model: ForecastModel, without: readonly (number | string)[], field: EventField, onProgress?: (x: number) => void): Promise<FieldChances> {
  const key = `${without.join(',')}|${fieldKey(field)}`;
  const hit = chances.get(key);
  if (hit) return hit;
  const p = new Promise<FieldChances>((resolve, reject) => {
    let run: FieldRun;
    const tick = () => {
      try {
        const t0 = performance.now();
        run ??= new FieldRun(model, field);
        run.advance(() => performance.now() - t0 >= 30);
        onProgress?.(run.progress);
        if (run.finished) resolve(run.result());
        else setTimeout(tick, 0);
      } catch (e) {
        chances.delete(key);
        reject(e instanceof Error ? e : new Error(String(e)));
      }
    };
    setTimeout(tick, 0);
  });
  chances.set(key, p);
  return p;
}

/** The events of a list whose finishes can be judged, and the others with why not. */
export function judgeable(file: H2HForecastFile, evs: readonly { id: number | string; ev: LuckEvent | null }[]): { ok: LuckEvent[]; left: { id: number | string; why: string }[] } {
  const ok: LuckEvent[] = [];
  const left: { id: number | string; why: string }[] = [];
  for (const { id, ev } of evs) {
    const why = ev ? fieldProblem(ev, file, sameList) : 'its file could not be loaded';
    if (why || !ev) left.push({ id, why: why ?? '' });
    else ok.push(ev);
  }
  return { ok, left };
}
