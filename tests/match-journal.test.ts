// The match journal (src/lib/matchJournal.ts, src/lib/matchJournalSummary.ts): the edits a player makes at a table, the
// strict reader of storage and import files (malformed and hostile input), export without opponents' names, storage
// that refuses a write, and the summary's counts.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  addEvent,
  addGame,
  addRound,
  addSeen,
  defaultFirst,
  emptyJournal,
  exportJournal,
  hasOpponentNames,
  JOURNAL_KEY,
  JOURNAL_LIMITS,
  journalFileText,
  loadJournal,
  mergeJournal,
  opponentPill,
  readJournal,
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
} from '../src/lib/matchJournal';
import { matchResult, recordLine, summarize, tallyText } from '../src/lib/matchJournalSummary';

const V = 'v_streetkid'; // Red
const SMASHER = 'adam_smasher_ender_of_legends'; // Red
const GORO = 'goro_takemura_vengeful_bodyguard'; // Green
const REYES = 'muamar_reyes_el_capitan'; // Yellow
const ALT = 'alt_cunningham_soulkiller_architect'; // Blue
const FLOOR_IT = 'floor_it';
const TRUST = 'trust_no_one';

function memoryStorage(fail = false) {
  const m = new Map<string, string>();
  return {
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => {
      if (fail) throw new Error('QuotaExceededError');
      m.set(k, String(v));
    },
    removeItem: (k: string) => void m.delete(k),
    clear: () => m.clear(),
  };
}
beforeEach(() => vi.stubGlobal('localStorage', memoryStorage()));
afterEach(() => vi.unstubAllGlobals());

/** A journal with one event and one round, and their ids. */
function oneRound(): { doc: JournalDoc; e: string; r: string } {
  const a = addEvent(emptyJournal(), { name: 'Chicago Regional', date: '2026-12-11', format: 'Constructed' }, new Date('2026-12-11T15:00:00Z'));
  const b = addRound(a.doc, a.id, 1);
  return { doc: b.doc, e: a.id, r: b.id! };
}

describe('edits', () => {
  it('an event, a round, my deck carried forward, games in one tap each', () => {
    let { doc, e, r } = oneRound();
    expect(doc.events[0]!.name).toBe('Chicago Regional');
    expect(doc.events[0]!.rounds[0]!.round).toBe(1);
    doc = setMyDeck(doc, e, r, { file: 'meta-x.txt', name: 'My RRG', legends: [V, SMASHER, GORO] });
    doc = addGame(doc, e, r, 'win');
    doc = addGame(doc, e, r, 'loss');
    doc = addGame(doc, e, r, 'win');
    const games = doc.events[0]!.rounds[0]!.games;
    // the first game's first player is not guessed; then the loser of the game before goes first
    expect(games.map((g) => g.first)).toEqual([null, 'them', 'me']);
    expect(matchResult(doc.events[0]!.rounds[0]!)).toBe('win');
    const next = addRound(doc, e, 2);
    const r2 = next.doc.events[0]!.rounds[1]!;
    expect(r2.round).toBe(2);
    expect(r2.myDeck).toEqual({ file: 'meta-x.txt', name: 'My RRG', legends: [V, SMASHER, GORO] });
    expect(r2.games).toEqual([]);
    expect(r2.opponent.legends).toEqual([]);
  });

  it('defaultFirst: a draw keeps the order', () => {
    expect(defaultFirst([])).toBeNull();
    expect(defaultFirst([{ result: 'draw', first: 'me', myGigs: null, theirGigs: null, end: null }])).toBe('me');
  });

  it('opponent Legends: only Legends, no repeats, the pill follows', () => {
    let { doc, e, r } = oneRound();
    doc = setOpponentLegend(doc, e, r, 0, GORO);
    doc = setOpponentLegend(doc, e, r, 1, V);
    doc = setOpponentLegend(doc, e, r, 2, FLOOR_IT); // not a Legend: refused
    doc = setOpponentLegend(doc, e, r, 2, GORO); // twice: dropped
    expect(doc.events[0]!.rounds[0]!.opponent.legends).toEqual([GORO, V]);
    expect(opponentPill(doc.events[0]!.rounds[0]!.opponent.legends)).toBe('RG?');
    doc = setOpponentLegend(doc, e, r, 2, SMASHER);
    expect(opponentPill(doc.events[0]!.rounds[0]!.opponent.legends)).toBe('RRG');
    doc = setOpponentLegend(doc, e, r, 0, null);
    expect(doc.events[0]!.rounds[0]!.opponent.legends).toEqual([V, SMASHER]);
  });

  it('cards seen: known non-Legend cards, each once', () => {
    let { doc, e, r } = oneRound();
    doc = addSeen(doc, e, r, FLOOR_IT);
    doc = addSeen(doc, e, r, FLOOR_IT);
    doc = addSeen(doc, e, r, V); // a Legend is not a card seen
    doc = addSeen(doc, e, r, 'no_such_card');
    doc = addSeen(doc, e, r, TRUST);
    expect(doc.events[0]!.rounds[0]!.opponent.seen).toEqual([FLOOR_IT, TRUST]);
    doc = removeSeen(doc, e, r, FLOOR_IT);
    expect(doc.events[0]!.rounds[0]!.opponent.seen).toEqual([TRUST]);
  });

  it('games: edits are checked, Gigs are whole numbers in range', () => {
    let { doc, e, r } = oneRound();
    doc = addGame(doc, e, r, 'loss');
    doc = updateGame(doc, e, r, 0, { first: 'me', myGigs: 5, theirGigs: 7, end: 'gigs' });
    expect(doc.events[0]!.rounds[0]!.games[0]).toEqual({ result: 'loss', first: 'me', myGigs: 5, theirGigs: 7, end: 'gigs' });
    doc = updateGame(doc, e, r, 0, { myGigs: -1 as number });
    expect(doc.events[0]!.rounds[0]!.games[0]!.myGigs).toBeNull();
    doc = updateGame(doc, e, r, 0, { result: 'nope' as never });
    expect(doc.events[0]!.rounds[0]!.games[0]!.result).toBe('loss');
    doc = removeGame(doc, e, r, 0);
    expect(doc.events[0]!.rounds[0]!.games).toEqual([]);
    for (let i = 0; i < JOURNAL_LIMITS.games + 3; i++) doc = addGame(doc, e, r, 'win');
    expect(doc.events[0]!.rounds[0]!.games).toHaveLength(JOURNAL_LIMITS.games);
  });

  it('text is cleaned and capped; notes keep their line breaks', () => {
    let { doc, e, r } = oneRound();
    doc = updateEvent(doc, e, { name: '  A\u0000B‮  ' + 'x'.repeat(200), date: '2026-02-30' });
    expect(doc.events[0]!.name.startsWith('A B')).toBe(true);
    expect([...doc.events[0]!.name].length).toBeLessThanOrEqual(JOURNAL_LIMITS.eventName);
    expect(doc.events[0]!.date).toBe('');
    doc = setRoundNotes(doc, e, r, 'line one\nline\u0007 two\n\n\n\nend');
    expect(doc.events[0]!.rounds[0]!.notes).toBe('line one\nline two\n\nend');
    doc = setOpponentDeckName(doc, e, r, ' Smasher  Midrange ');
    expect(doc.events[0]!.rounds[0]!.opponent.deckName).toBe('Smasher Midrange');
    doc = setRoundNumber(doc, e, r, 0);
    expect(doc.events[0]!.rounds[0]!.round).toBe(1);
    doc = setRoundNumber(doc, e, r, 4);
    expect(doc.events[0]!.rounds[0]!.round).toBe(4);
    doc = removeRound(doc, e, r);
    expect(doc.events[0]!.rounds).toEqual([]);
  });

  it('a round is capped per event', () => {
    let { doc, e } = oneRound();
    for (let i = 0; i < JOURNAL_LIMITS.rounds + 2; i++) doc = addRound(doc, e, 10 + i).doc;
    expect(doc.events[0]!.rounds).toHaveLength(JOURNAL_LIMITS.rounds);
    expect(addRound(doc, e).id).toBeNull();
  });
});

describe('opponents’ names', () => {
  it('stay in the document, and an export leaves them out unless asked', () => {
    let { doc, e, r } = oneRound();
    expect(hasOpponentNames(doc)).toBe(false);
    doc = setOpponentName(doc, e, r, 'Somebody');
    expect(hasOpponentNames(doc)).toBe(true);
    const plain = exportJournal(doc);
    expect(JSON.stringify(plain)).not.toContain('Somebody');
    expect('opponentName' in plain.events[0]!.rounds[0]!).toBe(false);
    expect(journalFileText(doc)).not.toContain('Somebody');
    expect(journalFileText(doc, { withNames: true })).toContain('Somebody');
    // the document itself is untouched
    expect(doc.events[0]!.rounds[0]!.opponentName).toBe('Somebody');
    doc = setOpponentName(doc, e, r, '   ');
    expect('opponentName' in doc.events[0]!.rounds[0]!).toBe(false);
  });
});

describe('the strict reader', () => {
  it('reads back what it wrote, byte for byte', () => {
    let { doc, e, r } = oneRound();
    doc = setMyDeck(doc, e, r, { file: null, name: 'Typed deck', legends: [] });
    doc = setOpponentLegend(doc, e, r, 0, REYES);
    doc = addSeen(doc, e, r, TRUST);
    doc = addGame(doc, e, r, 'draw');
    doc = setRoundKind(doc, e, r, null);
    const text = journalFileText(doc, { withNames: true });
    const back = readJournal(text);
    expect(back.ok).toBe(true);
    if (!back.ok) return;
    expect(back.problems).toEqual([]);
    expect(journalFileText(back.doc, { withNames: true })).toBe(text);
  });

  it('refuses what is not a journal, and a newer schema', () => {
    for (const bad of ['', 'nope', '[]', 'null', '42', JSON.stringify({ kind: 'nct-profile', schema: 1 }), JSON.stringify({ kind: 'nct-match-journal' }), JSON.stringify({ kind: 'nct-match-journal', schema: 0 })]) {
      expect(readJournal(bad).ok, bad).toBe(false);
    }
    const newer = readJournal(JSON.stringify({ kind: 'nct-match-journal', schema: 2, events: [] }));
    expect(newer.ok).toBe(false);
    if (!newer.ok) expect(newer.why).toMatch(/newer version/);
    expect(readJournal('x'.repeat(JOURNAL_LIMITS.text + 1)).ok).toBe(false);
  });

  it('hostile input: caps, prototype keys, wrong types, unknown cards kept apart', () => {
    const hostile = {
      kind: 'nct-match-journal',
      schema: 1,
      __proto__: { polluted: true },
      events: [
        null,
        'event',
        {
          id: 'Bad Id!',
          name: '<img src=x onerror=alert(1)>\u0000',
          date: '2026-13-40',
          format: { toString: 1 },
          notes: 12,
          created: 'not a date',
          rounds: [
            7,
            {
              id: 'r1',
              round: 1e9,
              myDeck: { file: 'x'.repeat(5000), name: ['array'], legends: [V, 'evil', V, SMASHER, GORO, REYES] },
              opponent: {
                legends: [ALT, FLOOR_IT, '__proto__', ALT, GORO, V, SMASHER],
                deckName: 'Deck‮ name',
                seen: [TRUST, TRUST, V, 'constructor', 'made_up_card', 5, ...Array.from({ length: 500 }, (_, i) => `fake_${i}`)],
              },
              opponentName: 'Their name',
              kind: 'forfeit',
              games: [{ result: 'win', first: 'both', myGigs: 7.5, theirGigs: 99, end: 'boom' }, { result: 'maybe' }, null, ...Array.from({ length: 50 }, () => ({ result: 'loss' }))],
              notes: 'ok',
            },
            { id: 'r1', round: 2 },
          ],
        },
        ...Array.from({ length: 300 }, (_, i) => ({ id: `e${i}`, name: `E${i}`, rounds: [] })),
      ],
    };
    const r = readJournal(JSON.stringify(hostile));
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(({} as Record<string, unknown>).polluted).toBeUndefined();
    // two of the first 200 are not events
    expect(r.doc.events).toHaveLength(JOURNAL_LIMITS.events - 2);
    const ev = r.doc.events[0]!;
    expect(ev.id).toMatch(/^[a-z0-9]{1,24}$/);
    expect(ev.name).toBe('<img src=x onerror=alert(1)>');
    expect(ev.date).toBe('');
    expect(ev.format).toBe('');
    expect(ev.notes).toBe('');
    expect(ev.created).toBe('');
    expect(ev.rounds).toHaveLength(2);
    const [a, b] = ev.rounds;
    // a round number out of range takes its place in the list
    expect(a!.round).toBe(2);
    expect(a!.myDeck.file).toBeNull();
    expect(a!.myDeck.name).toBe('');
    expect(a!.myDeck.legends).toEqual([V, SMASHER, GORO]);
    expect(a!.opponent.legends).toEqual([ALT, GORO, V]);
    expect(a!.opponent.deckName).toBe('Deck name');
    expect(a!.opponent.seen).toEqual([TRUST]);
    // the ids the card data does not know are kept apart, capped, and a Legend among the cards seen is not one
    expect(a!.opponent.unknown).toContain('made_up_card');
    expect(a!.opponent.unknown).toContain('constructor');
    expect(a!.opponent.unknown.length).toBeLessThanOrEqual(JOURNAL_LIMITS.unknown);
    expect(a!.kind).toBeNull();
    expect(a!.games[0]).toEqual({ result: 'win', first: null, myGigs: null, theirGigs: null, end: null });
    expect(a!.games.length).toBeLessThanOrEqual(JOURNAL_LIMITS.games);
    expect(a!.opponentName).toBe('Their name');
    // a repeated round id gets one of its own
    expect(b!.id).not.toBe(a!.id);
    expect(r.problems.join(' ')).toMatch(/first 200 events/);
    expect(r.problems.join(' ')).toMatch(/not readable/);
    expect(r.problems.join(' ')).toMatch(/kept apart/);
    // the summary counts nothing it kept apart
    const s = summarize([ev]);
    expect(s.seen.map((x) => x.id)).toEqual([TRUST]);
  });

  it('a "__proto__" key in the text pollutes nothing', () => {
    const r = readJournal('{"kind":"nct-match-journal","schema":1,"__proto__":{"polluted":1},"events":[{"name":"E","__proto__":{"x":1},"rounds":[{"__proto__":{"y":1},"opponent":{"__proto__":{"z":1}}}]}]}');
    expect(r.ok).toBe(true);
    expect(({} as Record<string, unknown>).polluted).toBeUndefined();
    if (r.ok) expect(Object.getPrototypeOf(r.doc.events[0]!.rounds[0]!.opponent)).toBe(Object.prototype);
  });

  it('a stored journal from a newer version is left alone; a broken one reads as empty', () => {
    localStorage.setItem(JOURNAL_KEY, JSON.stringify({ kind: 'nct-match-journal', schema: 9, events: [] }));
    expect(loadJournal().newer).toBe(true);
    localStorage.setItem(JOURNAL_KEY, '{broken');
    const l = loadJournal();
    expect(l.newer).toBe(false);
    expect(l.doc.events).toEqual([]);
    expect(l.problems).toHaveLength(1);
  });
});

describe('storage', () => {
  it('saves and loads; a refused write says so', () => {
    const { doc } = oneRound();
    expect(saveJournal(doc, '2026-12-11T16:00:00.000Z')).toBe(true);
    const l = loadJournal();
    expect(l.doc.events[0]!.name).toBe('Chicago Regional');
    expect(l.doc.updatedAt).toBe('2026-12-11T16:00:00.000Z');
    vi.stubGlobal('localStorage', memoryStorage(true));
    expect(saveJournal(doc)).toBe(false);
  });

  it('import merges: events already here are kept, the rest added', () => {
    const a = oneRound().doc;
    const b = addEvent(emptyJournal(), { name: 'Store night', date: '2026-12-01', format: 'Constructed' }, new Date('2026-12-01T00:00:00Z')).doc;
    const m = mergeJournal(a, { ...b, events: [...b.events, a.events[0]!] });
    expect(m.added).toBe(1);
    expect(m.skipped).toBe(1);
    expect(m.doc.events.map((e) => e.name)).toEqual(['Chicago Regional', 'Store night']);
  });
});

describe('the summary', () => {
  it('records by match and game, going first or second, by pill, by Legend, by my deck, cards seen', () => {
    let { doc, e, r } = oneRound();
    doc = setMyDeck(doc, e, r, { file: 'a.txt', name: 'Deck A', legends: [] });
    doc = setOpponentLegend(doc, e, r, 0, V);
    doc = setOpponentLegend(doc, e, r, 1, SMASHER);
    doc = setOpponentLegend(doc, e, r, 2, GORO);
    doc = addSeen(doc, e, r, FLOOR_IT);
    doc = addGame(doc, e, r, 'win');
    doc = updateGame(doc, e, r, 0, { first: 'me' });
    doc = addGame(doc, e, r, 'win'); // they go first by default
    // round 2: a loss 1-2 against a Yellow Legend seen alone
    const r2 = addRound(doc, e, 2);
    doc = r2.doc;
    doc = setOpponentLegend(doc, e, r2.id!, 0, REYES);
    doc = addSeen(doc, e, r2.id!, FLOOR_IT);
    doc = addSeen(doc, e, r2.id!, TRUST);
    doc = addGame(doc, e, r2.id!, 'loss');
    doc = addGame(doc, e, r2.id!, 'win');
    doc = addGame(doc, e, r2.id!, 'loss');
    // round 3: a bye; round 4: an intentional draw; round 5: open
    const r3 = addRound(doc, e, 3);
    doc = setRoundKind(r3.doc, e, r3.id!, 'bye');
    const r4 = addRound(doc, e, 4);
    doc = setRoundKind(r4.doc, e, r4.id!, 'intentionalDraw');
    doc = addRound(doc, e, 5).doc;
    const s = summarize(doc.events);
    expect(tallyText(s.matches)).toBe('2-1-1');
    expect(s.byes).toBe(1);
    expect(s.open).toBe(1);
    expect(tallyText(s.games)).toBe('3-2-0');
    // game 1 of round 1 noted as mine; game 2 theirs; round 2: first game not noted, then me (lost before), then them
    expect(tallyText(s.onPlay)).toBe('2-0-0');
    expect(tallyText(s.onDraw)).toBe('1-1-0');
    expect(s.byPill.map((g) => [g.label, tallyText(g.matches), tallyText(g.games)])).toEqual([
      ['RRG', '1-0-0', '2-0-0'],
      ['Y??', '0-1-0', '1-2-0'],
    ]);
    expect(s.byLegend.map((g) => g.key).sort()).toEqual([GORO, REYES, SMASHER, V].sort());
    // the bye counts in the record only; the intentional draw under the deck too
    expect(s.byMyDeck.map((g) => [g.label, tallyText(g.matches)])).toEqual([['Deck A', '1-1-1']]);
    expect(s.seen.map((c) => [c.id, c.matches, c.won])).toEqual([
      [FLOOR_IT, 2, 1],
      [TRUST, 1, 0],
    ]);
    expect(recordLine(s)).toBe('2-1-1 in matches (1 bye) · 3-2-0 in games · 1 match without a result');
  });

  it('an empty journal sums to nothing', () => {
    const s = summarize([]);
    expect(tallyText(s.matches)).toBe('0-0-0');
    expect(s.byPill).toEqual([]);
  });
});
