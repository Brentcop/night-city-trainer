// "How much was luck?" on a recorded event (ROADMAP3 LUCK-2, feature `luck`): how often the stronger deck lost a match,
// against what the ratings expect, and on request the chance each deck of the top cut had before the event. Only for an event of
// the current simulator; a custom or two-day event has the match part alone. Loaded on demand by the Tournaments page.
import { useEffect, useMemo, useRef, useState } from 'react';
import type { H2HForecastFile } from '../../../lib/forecast';
import { stampOf } from '../../../lib/dataStamp';
import { CURRENT_SIM_VERSION } from '../../../lib/playedRecord';
import { eventField, eventLuck, fieldProblem, matchLuck, type EventLuck, type FieldChances, type LuckEvent } from '../../../lib/luck';
import { eventsWords, matchLuckWords } from '../../../lib/luckWords';
import { chancesOf, loadLuckFile, luckHref, modelWithout, sameList } from '../../luckData';
import { StampLine } from '../DataStamp';
import { EventLuckView, RunButton } from './LuckViews';

type State = { status: 'idle' } | { status: 'busy'; progress: number } | { status: 'error' } | { status: 'done'; e: EventLuck; chances: FieldChances };

export default function EventLuckPanel({ ev }: { ev: LuckEvent }) {
  const [file, setFile] = useState<H2HForecastFile | null | undefined>(undefined);
  useEffect(() => {
    let live = true;
    void loadLuckFile().then((f) => live && setFile(f));
    return () => {
      live = false;
    };
  }, []);
  if (!file || ev.simVersion !== CURRENT_SIM_VERSION) return null;
  return <Judged key={String(ev.id)} ev={ev} file={file} />;
}

function Judged({ ev, file }: { ev: LuckEvent; file: H2HForecastFile }) {
  const { model, without } = useMemo(() => modelWithout(file, [ev]), [file, ev]);
  const matches = useMemo(() => matchLuck(ev, model), [ev, model]);
  const problem = useMemo(() => fieldProblem(ev, file, sameList), [ev, file]);
  const [state, setState] = useState<State>({ status: 'idle' });
  const live = useRef(true);
  useEffect(() => {
    live.current = true;
    return () => {
      live.current = false;
    };
  }, []);
  if (!matches) return null; // an event people played
  const set = (s: State) => {
    if (live.current) setState(s);
  };
  const start = async () => {
    set({ status: 'busy', progress: 0 });
    try {
      const chances = await chancesOf(model, without, eventField(ev, model.names), (p) => set({ status: 'busy', progress: p }));
      set({ status: 'done', e: eventLuck(ev, model, chances), chances });
    } catch {
      set({ status: 'error' });
    }
  };
  const busy = state.status === 'busy';
  return (
    <section className="panel luck-event" aria-labelledby="luck-event-title">
      <h3 id="luck-event-title" style={{ marginTop: 0 }}>
        How much was luck?
      </h3>
      <p className="small muted">
        The stronger deck of a match is the one the power ratings put ahead
        {without.length ? `, fitted without the games of ${eventsWords(without)}` : ' (these ratings include the event’s own games)'}.
      </p>
      <StampLine s={stampOf(file.manifest)} />
      <p className="small">{matchLuckWords(matches)}</p>
      {problem ? (
        <p className="small muted">The chances each deck had before it are not worked out: {problem}.</p>
      ) : state.status === 'done' ? (
        <EventLuckView e={state.e} chances={state.chances} without={without} href={luckHref} />
      ) : (
        <>
          <RunButton busy={busy} progress={busy ? state.progress : 0} onClick={() => void start()}>
            Show the chance each deck of the top {ev.config?.top ?? ''} had
          </RunButton>
          {state.status === 'error' && <p className="small">The chances could not be worked out. Try again.</p>}
        </>
      )}
    </section>
  );
}
