// Sideboard guide (#/sideboard, Tournaments → Sideboard guide; feature `sideboardGuide`, on by default): given my deck
// with a sideboard and what I am facing (a library deck, or one to three Legends), which sideboard cards to bring in and
// why. The logic and the words are src/lib/sideboardAdvice.ts (pure); the data is public/data/sideboard.json (fetched
// when the page opens; scripts/build-sideboard.ts), the head-to-heads public/data/h2h.json (fetched too, for the matchup
// line only). Measured answers come from the per-matchup optimizer and sideboard runs' held-out games; every other answer
// is labelled an estimate, or says there is no basis and which command would measure it.
import { useEffect, useMemo, useState } from 'react';
import { PageHead } from '../components/PageHead';
import { CardMention } from '../components/CardMention';
import { allDecks } from '../../lib/browserLibrary';
import { isShowdownWinner } from '../../lib/importedOrigin';
import { h2hFileLookup, type H2HFileLike } from '../../lib/h2hModel';
import { rateInterval, rateIntervalText } from '../../lib/rateInterval';
import { RECOMMENDATION } from '../../content/recommendation';
import {
  adviceOver,
  adviceVs,
  associationWords,
  basisWords,
  borrowedWords,
  callWhy,
  cardName,
  coverageWords,
  deckInfo,
  fieldCallWords,
  isSideboardData,
  measureCommand,
  measuredOpponents,
  measurementWords,
  opponentPool,
  opponentsFor,
  setAsideWords,
  share,
  trioGroups,
  trioWords,
  VERDICT_SHORT,
  type DeckAdvice,
  type DeckInfo,
  type FieldAdvice,
  type OpponentQuery,
  type SideboardData,
  type Verdict,
} from '../../lib/sideboardAdvice';
import { useLibraryVersion } from '../useLibrary';

const json = <T,>(f: string): Promise<T | null> =>
  fetch(`${import.meta.env.BASE_URL}${f}`)
    .then((r) => (r.ok ? (r.json() as Promise<T>) : null))
    .catch(() => null);
let dataFile: Promise<SideboardData | null> | null = null;
let h2hFile: Promise<(H2HFileLike & { manifest?: { simVersion?: number; bot?: { level?: string } } }) | null> | null = null;

/** The recommended deck's tournament build: the -eor file whose parent the recommendation links, else the first build. */
function defaultDeck(mine: readonly DeckInfo[]): DeckInfo | undefined {
  const builds = mine.filter((d) => /-eor\.txt$/.test(d.file));
  return builds.find((d) => RECOMMENDATION.includes(`d=${d.file.replace(/-eor\.txt$/, '.txt')}`)) ?? builds[0] ?? mine[0];
}

const TONE: Record<Verdict, string> = { in: 'pos', consider: 'neu', 'no-gain': 'neg', worse: 'neg', 'not-nominated': 'neg', unmeasured: 'muted' };

export function SideboardPage({ q }: { q: URLSearchParams }) {
  const [data, setData] = useState<SideboardData | null | undefined>(undefined);
  const [h2h, setH2h] = useState<Awaited<typeof h2hFile>>(null);
  useEffect(() => {
    let live = true;
    dataFile ??= json<unknown>('data/sideboard.json').then((v) => (isSideboardData(v) ? v : null));
    h2hFile ??= json<H2HFileLike>('data/h2h.json');
    void dataFile.then((d) => live && setData(d));
    void h2hFile.then((f) => live && setH2h(f && Array.isArray(f.decks) && Array.isArray(f.pairs) ? f : null));
    return () => {
      live = false;
    };
  }, []);
  return (
    <div className="grid sideboard-page">
      <PageHead
        kicker="Tournaments"
        title="Sideboard guide"
        more={
          <>
            Pick your deck and what you are facing: a deck from the library, or the one to three Legends you saw. For each card in your sideboard the guide says in or out, and why: from the
            matchup runs’ held-out games where they exist, and as a labelled estimate where they do not. It never calls a card statistic a gain.
          </>
        }
      >
        In or out for each sideboard card, by matchup.
      </PageHead>
      {data === undefined ? (
        <p className="muted" aria-live="polite">
          Loading the matchup runs…
        </p>
      ) : !data ? (
        <div className="panel">
          <h2>No sideboard data</h2>
          <p className="muted">The file data/sideboard.json did not load, so there is nothing to answer from.</p>
        </div>
      ) : (
        <SideboardTool data={data} h2h={h2h} initial={q.get('d') ?? undefined} />
      )}
    </div>
  );
}

export function SideboardTool({ data, h2h, initial }: { data: SideboardData; h2h: Awaited<typeof h2hFile>; initial?: string }) {
  const version = useLibraryVersion();
  const lib = useMemo(() => {
    void version;
    return allDecks();
  }, [version]);
  const infos = useMemo(() => lib.map((d) => ({ info: deckInfo(d.file, d.deck), lib: d })), [lib]);
  // tournament builds first (the decks made to be registered with their sideboard), then the library order
  const mine = useMemo(() => {
    const all = infos.filter((x) => x.info.sideboard.length > 0).map((x) => x.info);
    const isBuild = (d: DeckInfo) => /-eor\.txt$/.test(d.file);
    return [...all.filter(isBuild), ...all.filter((d) => !isBuild(d))];
  }, [infos]);
  const pool = useMemo(() => opponentPool(infos.filter((x) => !x.lib.file.startsWith('custom:')).map((x) => x.info)), [infos]);
  const showdown = useMemo(() => {
    const files = new Set(infos.filter((x) => isShowdownWinner(x.lib.prov?.origin)).map((x) => x.info.file));
    return pool.filter((d) => files.has(d.file));
  }, [infos, pool]);
  const legends = useMemo(() => [...new Set(pool.flatMap((d) => d.legends))].sort((a, b) => cardName(a).localeCompare(cardName(b))), [pool]);

  const [myFile, setMyFile] = useState<string>(() => (mine.find((d) => d.file === initial) ?? defaultDeck(mine))?.file ?? '');
  const my = mine.find((d) => d.file === myFile) ?? defaultDeck(mine);
  const measured = useMemo(() => (my ? measuredOpponents(data, my, pool) : []), [data, my, pool]);
  const [mode, setMode] = useState<'deck' | 'legends'>('deck');
  const [oppFile, setOppFile] = useState<string>(() => measured[0]?.file ?? pool[0]?.file ?? '');
  const [picked, setPicked] = useState<string[]>(['', '', '']);

  if (!my) return <p className="muted">No deck in the library or in this browser has a sideboard, so there is nothing to advise on.</p>;
  const query: OpponentQuery = mode === 'deck' ? { kind: 'deck', file: oppFile } : { kind: 'legends', legends: picked.filter(Boolean) };
  const set = opponentsFor(query, pool);
  const answer = set.decks.length ? adviceOver(my, set.decks, data, pool) : null;

  return (
    <>
      <section className="panel" aria-labelledby="sb-ask">
        <h2 id="sb-ask">What am I facing?</h2>
        <div className="row" style={{ flexWrap: 'wrap', gap: '0.75rem' }}>
          <label>
            My deck{' '}
            <select value={my.file} onChange={(e) => setMyFile(e.target.value)}>
              {mine.map((d) => (
                <option key={d.file} value={d.file}>
                  {d.name} ({d.sideboard.length}-card sideboard)
                </option>
              ))}
            </select>
          </label>
        </div>
        <p className="muted small">{coverageWords(data, my, pool.length)}</p>
        <fieldset className="row" style={{ flexWrap: 'wrap', gap: '0.75rem', border: 0, padding: 0 }}>
          <legend className="sr-only">The opponent, as a deck or as Legends</legend>
          <label>
            <input type="radio" name="sb-mode" checked={mode === 'deck'} onChange={() => setMode('deck')} /> A deck from the library
          </label>
          <label>
            <input type="radio" name="sb-mode" checked={mode === 'legends'} onChange={() => setMode('legends')} /> The Legends I saw
          </label>
        </fieldset>
        {mode === 'deck' ? (
          <label>
            Opponent{' '}
            <select value={oppFile} onChange={(e) => setOppFile(e.target.value)}>
              {measured.length > 0 && (
                <optgroup label="Measured against your list">
                  {measured.map((d) => (
                    <option key={d.file} value={d.file}>
                      {d.name}
                    </option>
                  ))}
                </optgroup>
              )}
              <optgroup label="Every library list">
                {pool.map((d) => (
                  <option key={d.file} value={d.file}>
                    {d.name}
                  </option>
                ))}
              </optgroup>
            </select>
          </label>
        ) : (
          <div className="row" style={{ flexWrap: 'wrap', gap: '0.5rem' }}>
            {picked.map((v, i) => (
              <label key={i}>
                Legend {i + 1}{' '}
                <select
                  value={v}
                  onChange={(e) => {
                    const next = [...picked];
                    next[i] = e.target.value;
                    setPicked(next);
                  }}
                >
                  <option value="">(not seen)</option>
                  {legends.map((id) => (
                    <option key={id} value={id}>
                      {cardName(id)}
                    </option>
                  ))}
                </select>
              </label>
            ))}
          </div>
        )}
        <p className="small">{set.words}</p>
      </section>

      {answer && (
        <section className="panel" aria-labelledby="sb-answer">
          <h2 id="sb-answer">
            Your answer{' '}
            <span className="tag" title={`From ${data.runs.length} matchup runs of bot games on simulator v${data.simVersion}; an estimate is labelled where nothing measured it`}>
              bot games · v{data.simVersion}
            </span>
          </h2>
          {answer.decks.length === 1 ? <DeckView my={my} a={answer.decks[0]!} data={data} h2h={h2h} lib={infos} /> : <FieldView my={my} f={answer} data={data} />}
        </section>
      )}

      <section className="panel" aria-labelledby="sb-general">
        <h2 id="sb-general">General: against the likely field</h2>
        <p className="muted small" title="How often each is played at a regional is not known, so each counts once and equally">
          The library’s {showdown.length} Showdown winners, equally (an assumption).
        </p>
        {showdown.length ? <FieldView my={my} f={adviceOver(my, showdown.map((deck) => ({ deck, weight: 1 / showdown.length })), data, pool)} data={data} compact /> : <p className="muted">The library has no Showdown winners.</p>}
      </section>

      <TrioTable my={my} pool={pool} data={data} />

      <section className="panel" aria-labelledby="sb-known">
        <h2 id="sb-known">By deck: the measured opponents</h2>
        {measured.length ? (
          measured.map((d) => (
            <details key={d.file}>
              <summary>{d.name}</summary>
              <DeckView my={my} a={adviceVs(my, d, data, pool)} data={data} h2h={h2h} lib={infos} />
            </details>
          ))
        ) : (
          <p className="muted">No run has measured this list against any deck. Pick an opponent above to see the command that would.</p>
        )}
      </section>

      <details className="panel" aria-labelledby="sb-how">
        <summary>
          <h2 id="sb-how" style={{ display: 'inline' }}>
            How to read this
          </h2>
        </summary>
        <ul className="small">
          <li>
            A swap’s figure is its paired gain on held-out games: the same seeds played with and without the swap, after a screening pass that only nominated it.
            Screening figures are never shown. Its range is the run’s corrected one (for its looks and nominees), and its strength word is the evidence page’s rule.
          </li>
          <li>
            Two kinds of run measure the same swaps: per-matchup optimizer runs (any card, usually the Medium bot) and sideboard runs (only the deck’s sideboard, the
            Hard bot). Where both bots measured one swap the Hard bot’s figure decides; the Hard bot has shown about three quarters of a Medium gain. Where only the
            Medium bot saw a gain or a lean with one swap, and the Hard bot measured other swaps bringing the same card in against the same deck, the Hard
            bot’s figures decide: an estimate, since a different card goes out in them, and the answer says so.
          </li>
          <li>
            In: a run adopted a swap bringing the card in. Maybe: could not tell, with a held-out gain of 2 points or more (the bar the tournament build used for its
            sideboard). Out: no gain shown, rejected, or screened and not nominated. No basis: nothing measured it.
          </li>
          <li>
            An estimate borrows the answer of the nearest measured opponent (most Legends shared, then the same colour pill). It is not a measurement of that deck.
            Sharing two Legends or more makes it a close estimate; one Legend or the pill alone, a loose estimate, which says little.
          </li>
          <li>
            The strength word is the evidence page’s rule (does the range leave “no difference”, with enough games), so a swap can read “strong” and still be
            “could not tell”: the run’s own verdict asks for its corrected range to clear a bar of 1 point, not zero.
          </li>
          <li>Card statistics are associations: games where a card was drawn, in decks that play it. They are shown for context and never as a reason to bring a card in.</li>
          <li>
            The bots’ figures are for bot games. Data: {data.runs.length} matchup runs on simulator v{data.simVersion}
            {data.leftOut.length ? `; ${data.leftOut.length} older or changed run(s) left out` : ''}.
          </li>
        </ul>
      </details>
    </>
  );
}

function Verdict({ v }: { v: Verdict }) {
  return <span className={`verdict ${TONE[v]}`}>{VERDICT_SHORT[v]}</span>;
}

/** The matchup before sideboarding, from h2h.json (shrunk estimate, and the raw record with its 95% range). */
function MatchupLine({ my, opp, h2h, lib }: { my: DeckInfo; opp: DeckInfo; h2h: Awaited<typeof h2hFile>; lib: readonly { info: DeckInfo }[] }) {
  if (!h2h) return null;
  const names = new Set(h2h.decks);
  const nameOf = (d: DeckInfo) => (names.has(d.name) ? d.name : lib.find((x) => x.info.list === d.list && names.has(x.info.name))?.info.name);
  const a = nameOf(my);
  const b = nameOf(opp);
  if (!a || !b) return <p className="muted small">No recorded games between these two lists in the head-to-head file.</p>;
  const r = h2hFileLookup(h2h)(a, b);
  const raw = r.g ? rateInterval(r.w, r.g) : null;
  return (
    <p className="small">
      Before sideboarding: {r.p !== undefined ? <b>{Math.round(100 * r.p)}% expected</b> : 'no estimate'} for your main deck against it (the head-to-head estimate,
      shrunk toward the ratings{raw ? `; raw ${Math.round((100 * r.w) / r.g)}% over ${r.g} games, 95% range ${rateIntervalText(raw)}` : '; the two have not met'}; {h2h.manifest?.bot?.level === 'hard' ? 'Hard' : h2h.manifest?.bot?.level ?? '?'} bot, simulator v
      {h2h.manifest?.simVersion ?? '?'}).
    </p>
  );
}

function DeckView({ my, a, data, h2h, lib }: { my: DeckInfo; a: DeckAdvice; data: SideboardData; h2h: Awaited<typeof h2hFile>; lib: readonly { info: DeckInfo }[] }) {
  return (
    <div className="sb-deck">
      <p>
        Against <a href={`#/deck?d=${encodeURIComponent(a.opp.file)}`}>{a.opp.name}</a> ({a.opp.pill}, {trioWords(a.opp.legends)}):{' '}
        <b>{basisWords(a)}</b>.
      </p>
      {a.borrowed && <p className="small">{borrowedWords(a.borrowed)}</p>}
      <MatchupLine my={my} opp={a.opp} h2h={h2h} lib={lib} />
      <div className="scroll-x">
        <table className="small">
          <thead>
            <tr>
              <th scope="col">Sideboard card</th>
              <th scope="col">In or out</th>
              <th scope="col">Why</th>
            </tr>
          </thead>
          <tbody>
            {a.cards.map((c) => (
              <tr key={c.card}>
                <td>
                  {c.copies} × <CardMention id={c.card}>{cardName(c.card)}</CardMention>
                </td>
                <td>
                  <Verdict v={c.verdict} />
                </td>
                <td>
                  {callWhy(c)}
                  {c.best && <div>{measurementWords(c.best)}</div>}
                  {c.all.filter((m) => m !== c.best).length > 0 && (
                    <details>
                      <summary className="muted">Other measurements ({c.all.length - 1})</summary>
                      <ul>
                        {c.all
                          .filter((m) => m !== c.best)
                          .map((m) => (
                            <li key={`${m.run.file}:${m.swap.cut}`} className="muted">
                              {measurementWords(m)}
                              {setAsideWords(m, c) && ` ${setAsideWords(m, c)}`}
                            </li>
                          ))}
                      </ul>
                    </details>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {a.basis !== 'measured' && (
        <p className="small">
          To measure it (about 8,000 Hard-bot games, roughly an hour on 4 threads): <code>{measureCommand(my, a.opp)}</code>
        </p>
      )}
      <CardStats my={my} data={data} />
    </div>
  );
}

function CardStats({ my, data }: { my: DeckInfo; data: SideboardData }) {
  const cards = [...new Set(my.sideboard)];
  return (
    <details>
      <summary className="muted small">Card statistics (association, not value)</summary>
      <ul className="small">
        {cards.map((c) => (
          <li key={c}>
            <CardMention id={c}>{cardName(c)}</CardMention>: {associationWords(data.cards.byCard[c], data.cards) ?? 'no library list plays it in its main deck, so there are no statistics.'}
          </li>
        ))}
      </ul>
    </details>
  );
}

function FieldView({ my, f, data, compact }: { my: DeckInfo; f: FieldAdvice; data: SideboardData; compact?: boolean }) {
  const n = f.decks.length;
  return (
    <div className="sb-field">
      <p className="small">
        Of these {n} list{n === 1 ? '' : 's'}: {share(f.basis.measured)} measured against your list, {share(f.basis.estimate - f.loose)} close estimates (borrowed from a measured
        opponent sharing two Legends or more), {share(f.loose)} loose estimates (one Legend or the pill alone), {share(f.basis.none)} with no basis.
      </p>
      <div className="scroll-x">
        <table className="small">
          <thead>
            <tr>
              <th scope="col">Sideboard card</th>
              <th scope="col">Mostly</th>
              <th scope="col">Across the lists</th>
            </tr>
          </thead>
          <tbody>
            {f.cards.map((c) => (
              <tr key={c.card}>
                <td>
                  {c.copies} × <CardMention id={c.card}>{cardName(c.card)}</CardMention>
                </td>
                <td>
                  <Verdict v={c.overall} />
                </td>
                <td>{fieldCallWords(c, n)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!compact && (
        <details>
          <summary className="muted small">Each list</summary>
          {f.decks.map((a) => (
            <details key={a.opp.file} style={{ marginLeft: '1rem' }}>
              <summary>
                {a.opp.name} ({basisWords(a)})
              </summary>
              <DeckView my={my} a={a} data={data} h2h={null} lib={[]} />
            </details>
          ))}
        </details>
      )}
    </div>
  );
}

function TrioTable({ my, pool, data }: { my: DeckInfo; pool: readonly DeckInfo[]; data: SideboardData }) {
  const rows = useMemo(
    () =>
      trioGroups(pool).map((g) => {
        const f = adviceOver(my, g.decks.map((deck) => ({ deck, weight: 1 / g.decks.length })), data, pool);
        return { g, f, bring: f.cards.filter((c) => c.overall === 'in'), maybe: f.cards.filter((c) => c.overall === 'consider') };
      }),
    [my, pool, data],
  );
  const based = rows.filter((r) => r.f.basis.none < 1);
  return (
    <section className="panel" aria-labelledby="sb-trios">
      <h2 id="sb-trios">By Legend trio</h2>
      <p className="muted small">
        Each trio’s library lists counted equally. {based.length} of {rows.length} trios have a measured or estimated basis; the rest have none.
      </p>
      <div className="scroll-x">
        <table className="small">
          <thead>
            <tr>
              <th scope="col">Trio</th>
              <th scope="col">Lists</th>
              <th scope="col">Basis</th>
              <th scope="col">Bring in</th>
            </tr>
          </thead>
          <tbody>
            {based.map(({ g, f, bring, maybe }) => (
              <tr key={g.key}>
                <td>
                  {trioWords(g.legends)} ({g.pill})
                </td>
                <td>{g.decks.length}</td>
                <td>{f.basis.measured > 0 ? `${share(f.basis.measured)} measured` : ''}{f.basis.measured > 0 && f.basis.estimate > 0 ? ', ' : ''}{f.basis.estimate > 0 ? `${share(f.basis.estimate)} estimated` : ''}</td>
                <td>
                  {bring.length ? bring.map((c) => cardName(c.card)).join(', ') : 'nothing shown to gain'}
                  {maybe.length ? `; maybe ${maybe.map((c) => cardName(c.card)).join(', ')}` : ''}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {rows.length > based.length && (
        <details>
          <summary className="muted small">Trios with no basis ({rows.length - based.length})</summary>
          <p className="small">{rows.filter((r) => r.f.basis.none === 1).map((r) => `${trioWords(r.g.legends)} (${r.g.pill})`).join('; ')}.</p>
        </details>
      )}
    </section>
  );
}
