// "Luck" on a deck's page (ROADMAP3 LUCK-2, feature `luck`): how often the stronger deck loses, and on request this deck's
// recorded finishes against what chance alone gives a deck of its rating. Loaded on demand by the deck page; the numbers
// come from src/lib/luck.ts, the head-to-head file and the event files, worked out in the browser (src/ui/luckData.ts).
import { useEffect, useMemo, useRef, useState } from 'react';
import type { H2HForecastFile } from '../../../lib/forecast';
import { stampOf } from '../../../lib/dataStamp';
import { deckLuck, eventField, finishIn, finishLuck, type FieldChances, type FinishLuck } from '../../../lib/luck';
import { LOSES_WORDS } from '../../../lib/luckWords';
import { chancesOf, judgeable, loadLuckEvent, loadLuckFile, luckHref, modelWithout } from '../../luckData';
import { StampLine } from '../DataStamp';
import { DeckLuckTable, FinishLuckView, LeftOut, RunButton } from './LuckViews';

type State =
  | { status: 'idle' }
  | { status: 'busy'; progress: number }
  | { status: 'error' }
  | { status: 'done'; f: FinishLuck | null; chances: FieldChances | null; without: (number | string)[]; left: { id: number | string; why: string }[] };

/** `events`: the recorded events of the current simulator the deck finished in. */
export default function DeckLuckPanel({ name, events }: { name: string; events: readonly (number | string)[] }) {
  const [file, setFile] = useState<H2HForecastFile | null | undefined>(undefined);
  useEffect(() => {
    let live = true;
    void loadLuckFile().then((f) => live && setFile(f));
    return () => {
      live = false;
    };
  }, []);
  const luck = useMemo(() => {
    const k = file ? file.decks.indexOf(name) : -1;
    return file?.model && k >= 0 ? deckLuck({ names: file.decks, r: file.model.ratings, h: file.model.firstPlayer }, k) : null;
  }, [file, name]);
  if (file === undefined) return <LuckLoading />;
  if (!file || !luck) return null;
  return (
    <section className="panel" id="luck">
      <h3 className="dp-section-title rule-head">Luck: how often the stronger deck loses</h3>
      <p className="dp-caption">{LOSES_WORDS}</p>
      <StampLine s={stampOf(file.manifest)} />
      <DeckLuckTable name={name} luck={luck} href={luckHref} />
      {events.length > 0 && <Finishes key={`${name}:${events.join(',')}`} name={name} file={file} events={events} />}
    </section>
  );
}

function LuckLoading() {
  return (
    <section className="panel luck-wait">
      <h3 className="dp-section-title rule-head">Luck</h3>
      <p className="small muted">Loading…</p>
    </section>
  );
}

/** The deck's finishes against chance, worked out when asked. */
function Finishes({ name, file, events }: { name: string; file: H2HForecastFile; events: readonly (number | string)[] }) {
  const [state, setState] = useState<State>({ status: 'idle' });
  const live = useRef(true);
  useEffect(() => {
    live.current = true;
    return () => {
      live.current = false;
    };
  }, []);
  const set = (s: State) => {
    if (live.current) setState(s);
  };
  const start = async () => {
    set({ status: 'busy', progress: 0 });
    try {
      const { ok, left } = judgeable(file, await Promise.all(events.map(async (id) => ({ id, ev: await loadLuckEvent(id) }))));
      ok.sort((a, b) => Number(a.id) - Number(b.id));
      if (!ok.length) return set({ status: 'done', f: null, chances: null, without: [], left });
      const { model, without } = modelWithout(file, ok);
      const all: FieldChances[] = [];
      for (const ev of ok) all.push(await chancesOf(model, without, eventField(ev, model.names), (p) => set({ status: 'busy', progress: p })));
      const f = finishLuck(
        model.names.indexOf(name),
        ok.flatMap((ev) => finishIn(ev, name) ?? []),
        all,
      );
      set({ status: 'done', f, chances: all[0]!, without, left });
    } catch {
      set({ status: 'error' });
    }
  };
  const busy = state.status === 'busy';
  return (
    <div className="luck-finishes">
      <h4>Its finishes against chance</h4>
      {state.status === 'done' ? (
        state.f && state.chances ? (
          <FinishLuckView name={name} f={state.f} chances={state.chances} without={state.without} left={state.left} />
        ) : (
          <>
            <p className="small muted">None of its recorded events can be compared with chance.</p>
            <LeftOut left={state.left} />
          </>
        )
      ) : (
        <>
          <p className="small muted">The titles, top cuts and average place that chance alone gives a deck of its rating in the events it played, beside what it got.</p>
          <RunButton busy={busy} progress={busy ? state.progress : 0} onClick={() => void start()}>
            Compare its finishes with chance
          </RunButton>
          {state.status === 'error' && <p className="small">The events could not be worked out. Try again.</p>}
        </>
      )}
    </div>
  );
}
