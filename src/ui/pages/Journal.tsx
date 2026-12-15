// #/journal and #/journal/<event id>: the match journal, a log of the in-person events a player plays (feature
// `matchJournal`). The model, the strict reader and the edits are src/lib/matchJournal.ts, the summary
// src/lib/matchJournalSummary.ts, the parts components/journal/JournalParts.tsx. Kept in this browser only, saved on
// every change; a write the browser refuses is said at once.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  addEvent,
  addGame,
  addRound,
  addSeen,
  FORMAT_CHOICES,
  hasOpponentNames,
  JOURNAL_KEY,
  JOURNAL_LIMITS,
  journalFileName,
  journalFileText,
  loadJournal,
  mergeJournal,
  readJournal,
  removeEvent,
  removeGame,
  removeRound,
  removeSeen,
  saveJournal,
  setMyDeck,
  setOpponentDeckName,
  setOpponentLegend,
  setOpponentName,
  setRoundKind,
  setRoundNotes,
  setRoundNumber,
  updateEvent,
  updateGame,
  type JournalDoc,
  type JournalEvent,
  type JournalRound,
} from '../../lib/matchJournal';
import { recordLine, summarize } from '../../lib/matchJournalSummary';
import { download } from '../../lib/download';
import { PageHead } from '../components/PageHead';
import { ConfirmDialog } from '../components/SavedGames';
import { JournalText, RoundEditor, SummaryView, type RoundActions } from '../components/journal/JournalParts';
import '../journal.css';

const STORED_HERE = 'Your journal lives in this browser only: nothing is uploaded, and there is no account. Export it to keep a copy or to move it to another device.';
const SAVE_FAILED = 'Your last change could not be saved: this browser’s storage is full or blocked. It is still on this page; export the journal now to keep it.';

const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

/** The journal, saved on every change (at once, so nothing waits for a render), re-read when another tab changes it. */
export function useJournal() {
  const [loaded] = useState(loadJournal);
  const [doc, setDoc] = useState<JournalDoc>(loaded.doc);
  const ref = useRef(doc);
  const [failed, setFailed] = useState(false);
  const blocked = loaded.newer;
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key && e.key !== JOURNAL_KEY) return;
      const r = loadJournal();
      if (r.newer) return;
      ref.current = r.doc;
      setDoc(r.doc);
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);
  /** Apply an edit, save it and return the new journal. */
  const change = useCallback(
    (f: (d: JournalDoc) => JournalDoc): JournalDoc => {
      if (blocked) return ref.current;
      const next = f(ref.current);
      if (next === ref.current) return next;
      ref.current = next;
      setDoc(next);
      setFailed(!saveJournal(next));
      return next;
    },
    [blocked],
  );
  return { doc, change, failed, newer: loaded.newer, problems: loaded.problems };
}

type Change = (f: (d: JournalDoc) => JournalDoc) => JournalDoc;

function NewEventForm({ onAdd }: { onAdd: (e: { name: string; date: string; format: string }) => void }) {
  const [name, setName] = useState('');
  const [date, setDate] = useState(today);
  const [format, setFormat] = useState<string>(FORMAT_CHOICES[0]);
  return (
    <form
      className="panel jr-new"
      onSubmit={(e) => {
        e.preventDefault();
        onAdd({ name: name || 'Event', date, format });
        setName('');
      }}
    >
      <h3 className="rule-head">New event</h3>
      <div className="jr-line">
        <input type="text" aria-label="Event name" placeholder="Event name (e.g. Chicago Regional)" maxLength={JOURNAL_LIMITS.eventName} value={name} onChange={(e) => setName(e.target.value)} />
        <input type="date" aria-label="Event date" value={date} onChange={(e) => setDate(e.target.value)} />
        <select aria-label="Event format" value={format} onChange={(e) => setFormat(e.target.value)}>
          {FORMAT_CHOICES.map((f) => (
            <option key={f}>{f}</option>
          ))}
        </select>
        <button type="submit" className="primary">
          Start the event
        </button>
      </div>
    </form>
  );
}

function EventList({ doc, change }: { doc: JournalDoc; change: Change }) {
  const all = useMemo(() => summarize(doc.events), [doc.events]);
  return (
    <>
      <NewEventForm
        onAdd={(e) => {
          let id = '';
          change((d) => {
            const r = addEvent(d, e);
            id = r.id;
            return r.doc;
          });
          if (id) window.location.hash = `#/journal/${id}`;
        }}
      />
      {doc.events.length === 0 ? (
        <p className="muted">No event yet. Start one above, then add a round per match.</p>
      ) : (
        <section className="panel" aria-label="Your events">
          <h3 className="rule-head">Your events</h3>
          <ul className="jr-events">
            {doc.events.map((e) => (
              <li key={e.id}>
                <a href={`#/journal/${e.id}`}>
                  <b>{e.name}</b>
                </a>
                <span className="muted small">
                  {' '}
                  {[e.date, e.format, `${e.rounds.length} round${e.rounds.length === 1 ? '' : 's'}`].filter(Boolean).join(' · ')}
                </span>
                <div className="small">{recordLine(summarize([e]))}</div>
              </li>
            ))}
          </ul>
        </section>
      )}
      {doc.events.length > 0 && <SummaryView s={all} title={`Every event (${doc.events.length})`} />}
    </>
  );
}

function EventView({ ev, change }: { ev: JournalEvent; change: Change }) {
  const last = ev.rounds[ev.rounds.length - 1];
  const [openIds, setOpenIds] = useState<Set<string>>(() => new Set(last ? [last.id] : []));
  const [confirm, setConfirm] = useState<{ kind: 'event' } | { kind: 'round'; r: JournalRound } | null>(null);
  const s = useMemo(() => summarize([ev]), [ev]);
  const actions = (r: JournalRound): RoundActions => ({
    setNumber: (n) => change((d) => setRoundNumber(d, ev.id, r.id, n)),
    setMyDeck: (deck) => change((d) => setMyDeck(d, ev.id, r.id, deck)),
    setLegend: (slot, id) => change((d) => setOpponentLegend(d, ev.id, r.id, slot, id)),
    setDeckName: (name) => change((d) => setOpponentDeckName(d, ev.id, r.id, name)),
    setOpponentName: (name) => change((d) => setOpponentName(d, ev.id, r.id, name)),
    addSeen: (id) => change((d) => addSeen(d, ev.id, r.id, id)),
    removeSeen: (id) => change((d) => removeSeen(d, ev.id, r.id, id)),
    setKind: (k) => change((d) => setRoundKind(d, ev.id, r.id, k)),
    addGame: (res) => change((d) => addGame(d, ev.id, r.id, res)),
    updateGame: (i, patch) => change((d) => updateGame(d, ev.id, r.id, i, patch)),
    removeGame: (i) => change((d) => removeGame(d, ev.id, r.id, i)),
    setNotes: (notes) => change((d) => setRoundNotes(d, ev.id, r.id, notes)),
    remove: () => setConfirm({ kind: 'round', r }),
  });
  const newRound = () => {
    let id = '';
    change((d) => {
      const x = addRound(d, ev.id);
      id = x.id ?? '';
      return x.doc;
    });
    // the new round opens, the others close: one round on screen at a table
    if (id) setOpenIds(new Set([id]));
  };
  const full = ev.rounds.length >= JOURNAL_LIMITS.rounds;
  return (
    <>
      <p>
        <a href="#/journal">← All events</a>
      </p>
      <section className="panel jr-event" aria-label="Event">
        <div className="jr-line">
          <JournalText label="Event name" value={ev.name} max={JOURNAL_LIMITS.eventName} onCommit={(name) => change((d) => updateEvent(d, ev.id, { name }))} className="jr-event-name" />
          <input type="date" aria-label="Event date" value={ev.date} onChange={(e) => change((d) => updateEvent(d, ev.id, { date: e.target.value }))} />
          <JournalText label="Event format" value={ev.format} max={JOURNAL_LIMITS.format} onCommit={(format) => change((d) => updateEvent(d, ev.id, { format }))} />
        </div>
        <p className="small">{recordLine(s)}</p>
        <details>
          <summary className="small muted">Event notes</summary>
          <JournalText multiline label="Event notes" placeholder="Notes about the event" value={ev.notes} max={JOURNAL_LIMITS.notes} onCommit={(notes) => change((d) => updateEvent(d, ev.id, { notes }))} />
        </details>
      </section>
      {ev.rounds.map((r) => (
        <RoundEditor
          key={r.id}
          r={r}
          act={actions(r)}
          open={openIds.has(r.id)}
          onToggle={(o) =>
            setOpenIds((prev) => {
              if (o === prev.has(r.id)) return prev;
              const n = new Set(prev);
              if (o) n.add(r.id);
              else n.delete(r.id);
              return n;
            })
          }
        />
      ))}
      <div className="jr-line">
        <button type="button" className="primary jr-new-round" onClick={newRound} disabled={full}>
          + Round {ev.rounds.length ? Math.min(99, Math.max(...ev.rounds.map((x) => x.round)) + 1) : 1}
        </button>
        {last && !full && <span className="muted small">My deck carries over from round {last.round}.</span>}
        {full && <span className="muted small">An event holds at most {JOURNAL_LIMITS.rounds} rounds.</span>}
      </div>
      <SummaryView s={s} title="This event" />
      <div className="jr-line jr-end">
        <button type="button" className="pb-danger small" onClick={() => setConfirm({ kind: 'event' })}>
          Delete this event
        </button>
      </div>
      {confirm && (
        <ConfirmDialog
          title={confirm.kind === 'event' ? `Delete “${ev.name}”?` : `Delete round ${confirm.r.round}?`}
          text={confirm.kind === 'event' ? `Its ${ev.rounds.length} round${ev.rounds.length === 1 ? '' : 's'} and notes are removed from this browser. This cannot be undone; export the journal first to keep a copy.` : 'Its games, cards seen and notes are removed. This cannot be undone.'}
          confirm="Delete"
          danger
          onCancel={() => setConfirm(null)}
          onConfirm={() => {
            if (confirm.kind === 'event') {
              change((d) => removeEvent(d, ev.id));
              window.location.hash = '#/journal';
            } else change((d) => removeRound(d, ev.id, confirm.r.id));
            setConfirm(null);
          }}
        />
      )}
    </>
  );
}

export function JournalPage({ sub }: { sub: string }) {
  const { doc, change, failed, newer, problems } = useJournal();
  const [withNames, setWithNames] = useState(false);
  const [msg, setMsg] = useState<string[] | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const ev = sub ? doc.events.find((e) => e.id === sub) : undefined;
  const names = hasOpponentNames(doc);
  const exportNow = () => {
    download(journalFileName(), journalFileText(doc, { withNames: names && withNames }), 'application/json');
    setMsg([`Exported ${doc.events.length} event${doc.events.length === 1 ? '' : 's'}${names ? (withNames ? ', with opponents’ names' : ', without opponents’ names') : ''}.`]);
  };
  const importFile = async (file: File | undefined) => {
    if (!file) return;
    if (file.size > JOURNAL_LIMITS.text * 4) return setMsg(['Nothing imported: the file is too large for a match journal.']);
    let text: string;
    try {
      text = await file.text();
    } catch {
      return setMsg(['Nothing imported: the file could not be read.']);
    }
    const r = readJournal(text);
    if (!r.ok) return setMsg([`Nothing imported: ${r.why}`]);
    let added = 0;
    let skipped = 0;
    change((d) => {
      const m = mergeJournal(d, r.doc);
      added = m.added;
      skipped = m.skipped;
      return m.doc;
    });
    setMsg([`Imported ${added} event${added === 1 ? '' : 's'}.${skipped ? ` ${skipped} ${skipped === 1 ? 'was' : 'were'} skipped (already here, or the journal is full).` : ''}`, ...r.problems]);
  };
  return (
    <div className="grid journal-page">
      <PageHead
        kicker="Tournaments"
        title="Match journal"
        actions={
          <>
            <button onClick={exportNow} disabled={!doc.events.length || newer}>
              ⤓ Export
            </button>
            <button onClick={() => fileRef.current?.click()} disabled={newer}>
              ⤒ Import
            </button>
            <input
              ref={fileRef}
              type="file"
              accept="application/json,.json"
              hidden
              aria-label="Import a match journal file"
              onChange={(e) => {
                void importFile(e.target.files?.[0]);
                e.target.value = '';
              }}
            />
          </>
        }
        more={
          <>
            Your deck, the opponent’s Legends and the cards you saw, each game’s result, who went first and the final Gigs. {STORED_HERE}
          </>
        }
      >
        Log your event matches. Stays in this browser.
      </PageHead>
      {newer && (
        <div className="panel small" role="alert">
          Saved by a newer version of the site, so left as it is. Reload the page to update.
        </div>
      )}
      {failed && (
        <div className="panel small jr-alert" role="alert">
          {SAVE_FAILED}
        </div>
      )}
      {!newer && problems.length > 0 && (
        <div className="panel small" role="status">
          {problems.join(' ')}
        </div>
      )}
      {names && (
        <label className="row small">
          <input type="checkbox" checked={withNames} onChange={(e) => setWithNames(e.target.checked)} /> Include opponents’ names in the export
        </label>
      )}
      {msg && (
        <div className="panel small" role="status">
          {msg.map((m, i) => (
            <p key={i} style={{ margin: 0 }}>
              {m}
            </p>
          ))}
        </div>
      )}
      {newer ? null : sub && !ev ? (
        <div className="panel">
          <p>There is no event here with that link: it may have been deleted, or kept in another browser.</p>
          <a href="#/journal">← All events</a>
        </div>
      ) : ev ? (
        <EventView key={ev.id} ev={ev} change={change} />
      ) : (
        <EventList doc={doc} change={change} />
      )}
    </div>
  );
}
