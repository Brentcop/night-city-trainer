// MOD-6 (docs/SEALED.md "Events"), the pages: the runner's "What is played" and its sealed form, setup links and re-runs, the
// players panel, the Tournaments page with a sealed event (players, not decks; the newest constructed event opens), the
// feature switch, and a deck saved here that is called "Player 1". Server-rendered (no DOM here).
import fs from 'node:fs';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { BUILTIN, CUSTOM_KEY } from '../src/lib/browserLibrary';
import { TOURNEY_BOTS } from '../src/ai/tiers';
import { PACK_CONTENTS } from '../src/content/sealed/packContents';
import { buildVersion } from '../src/lib/sealedBuild';
import { hasPlayers, matchPlay, PACKS_OTHER_CONTENTS, readSealed, runSealed, SEALED_UNREADABLE, sealedDefaults, type SealedEventFormat, type SealedSetup } from '../src/lib/sealedEvent';
import { SIM_VERSION, type GameJob, type GameRec, type TourneyEvent } from '../src/lib/tournament';
import { defaultSiteConfig, FEATURE_INFO, parseSiteConfigText, siteConfigText } from '../src/lib/siteConfig';
import { PLAYERS_LIB } from '../src/ui/deckLookup';
import { eventRerun, rerunNote, sealedRerun, type RecordedEvent, type Rerun } from '../src/ui/eventRerun';
import { parseRunParams, runParamsQuery, sealedLinkQuery, toEvent } from '../src/ui/runParams';
import { previewDraft } from '../src/ui/useSiteConfig';
import { setArtEnabled } from '../src/ui/art';
import { MatchModal, StandingsTable, useEventLib } from '../src/ui/components/TourneyViews';
import SealedPanel from '../src/ui/components/sealed/SealedPanel';
import SealedRerun from '../src/ui/components/sealed/SealedRerun';
import SealedSetupForm from '../src/ui/components/sealed/SealedSetupForm';
import { TournamentRunnerPage } from '../src/ui/pages/TournamentRunner';
import { importGraph, rel } from './importGraph';

const ROOT = path.resolve(__dirname, '..');
const BOTS = TOURNEY_BOTS.map((b) => b.key);

// the recorded index: a constructed event, then a newer sealed one
const row = (deck: string, mp: number) => ({ deck, mp, record: `${mp / 3}-0`, games: '2-0', omw: 0.5 });
vi.mock('../src/data/tournaments.json', () => ({
  default: {
    updated: '',
    events: [
      { id: 1, date: '2026-11-12T00:00:00Z', simVersion: 5, bot: 'hard', format: 'Swiss 3 rounds (Bo3)', champion: 'Alpha', entrants: 4, games: 10, top8: [], bracket: [], standings: [row('Alpha', 9), row('Bravo', 6)] },
      {
        id: 2,
        date: '2026-12-02T00:00:00Z',
        simVersion: 13,
        bot: 'hard',
        format: 'Swiss 3 rounds (Bo3) + top 2',
        playFormat: 'six-pack',
        champion: 'Player 1',
        entrants: 8,
        games: 30,
        top8: [{ deck: 'Player 1', mp: 9, record: '3-0', omw: 0.5 }, { deck: 'Player 2', mp: 6, record: '2-1', omw: 0.5 }],
        bracket: [{ name: 'Final', matches: [{ a: 'Player 1', b: 'Player 2', score: [2, 0], winner: 'Player 1' }] }],
        standings: [row('Player 1', 9), row('Player 2', 6), row('Player 3', 0)],
      },
    ],
  },
}));

const fake = async (j: GameJob): Promise<GameRec> => ({ seed: j.seed, first: j.first, winner: (j.seed * 7 + j.a.main.length + j.a.name.length) % 3 ? 0 : 1, turns: 8, reason: 'test' });
const run = async (format: SealedEventFormat, o: Partial<SealedSetup> = {}, opts: Parameters<typeof runSealed>[2] = {}) =>
  JSON.parse(JSON.stringify(await runSealed({ ...sealedDefaults(format), players: 6, ...o, seed: 900, bot: 'easy' }, fake, { id: 'run-x', ...opts }))) as TourneyEvent;
const none = () => undefined;
const page = (q = '') => renderToStaticMarkup(<TournamentRunnerPage q={new URLSearchParams(q)} />);
/** Both of the runner's other kinds of event: on or off (one alone: tests/team-event-ui.test.tsx). */
const withFeature = (on: boolean, f: () => void) => {
  const c = defaultSiteConfig();
  c.features.sealedEvents = on;
  c.features.teamEvents = on;
  previewDraft(siteConfigText(c));
  try {
    f();
  } finally {
    previewDraft(null);
  }
};

beforeEach(() => {
  const m = new Map<string, string>();
  vi.stubGlobal('localStorage', { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, String(v)), removeItem: (k: string) => void m.delete(k) });
  setArtEnabled(false);
});
afterEach(() => vi.unstubAllGlobals());

describe('the runner', () => {
  it('asks what is played; constructed is today’s page', () => {
    const html = page('s=5');
    expect(html).toContain('aria-label="What is played"');
    for (const [label, on] of [['Constructed', true], ['Pre-Release', false], ['6-Pack', false], ['Chroming Up', false]] as const) expect(html).toMatch(new RegExp(`aria-pressed="${on}"[^>]*>${label}<`));
    expect(html).toContain('1 · Entrants');
    expect(html).not.toContain('turned off on this site');
  });
  it('a sealed link opens the sealed form (loaded apart), not the constructed one', () => {
    const html = page('play=six-pack&players=12&s=77');
    expect(html).toMatch(/aria-pressed="true"[^>]*>6-Pack</);
    expect(html).toContain('Loading the packs…');
    expect(html).not.toContain('1 · Entrants');
  });
  it('switched off, the page is what it was, and a sealed link says why it is not followed', () => {
    const before = page('s=5').replace(/<div class="row small"><span class="muted">What is played<.*?<\/div><\/div>/, '');
    withFeature(false, () => {
      expect(page('s=5')).toBe(before);
      const html = page('play=six-pack&s=5');
      expect(html).toContain('This setup link is for a sealed event, and sealed events are turned off on this site. You can set up a constructed event here.');
      expect(html).toContain('1 · Entrants');
      expect(html).not.toContain('What is played');
    });
    expect(page('play=draft')).toContain('This setup link is for a format this page does not know.');
    expect(page('play=constructed')).not.toContain('This setup link is for');
  });
  it('the switch is on by default, in the owner’s editor, and the committed file does not name it', () => {
    expect(FEATURE_INFO.sealedEvents.default).toBe(true);
    const c = parseSiteConfigText(fs.readFileSync(path.join(ROOT, 'public/site-config.json'), 'utf8'));
    expect([c.errors, c.warnings, c.config.features.sealedEvents]).toEqual([[], [], true]);
    expect(fs.readFileSync(path.join(ROOT, 'docs/SITE_CONFIG.md'), 'utf8')).toContain('`features.sealedEvents`');
  });
  it('a stopped sealed run can be carried on when its record reads, the feature is on', async () => {
    let n = 0;
    const part = await run('chroming-up', {}, { onUpdate: () => void n++, shouldStop: () => n > 12 });
    expect(part.phase).toBe('stopped');
    const broken = { ...JSON.parse(JSON.stringify(part)), id: 'run-y', name: 'Broken run', sealed: { players: 4 } };
    const keep = (runs: unknown[]) => localStorage.setItem('nct.runs.v1', JSON.stringify(runs));
    keep([part]);
    expect(page()).toContain('▶ Resume');
    expect(page()).toContain('Chroming Up · 6 players');
    withFeature(false, () => expect(page()).not.toContain('▶ Resume'));
    keep([broken]);
    expect(page()).toContain('Broken run');
    expect(page()).not.toContain('▶ Resume');
    // a finished one never counted toward deck stats, and its ✕ does not say it does
    const done = await run('six-pack');
    keep([done]);
    expect(page()).not.toContain('keep counting');
  });
  it('the form: options, notes, problems, the plan and the shared fields', () => {
    const form = (value: SealedSetup) =>
      renderToStaticMarkup(
        <SealedSetupForm value={value} onChange={none} choices={{ bot: 'hard', onBot: none, seed: { seed: 4242, keep: true }, onSeed: none, threads: 4, onThreads: none }} mode="all" onMode={none} measured={null} onStart={none} onShare={none} shared="" />,
      );
    const html = form(sealedDefaults('prerelease'));
    for (const s of ['each player builds a deck from one Pre-Release kit', 'All players are bots', 'value="8"', 'Seed 4242 is kept', 'Keep this seed', 'Round by round', 'This event plays 12 matches', '▶ Start the event', 'Copy setup link', 'no cards are changed between games']) expect(html).toContain(s);
    expect(html).not.toContain('⚠');
    expect(form({ ...sealedDefaults('chroming-up'), rounds: 2 })).toContain('the pack after round 2 is never opened');
    const bad = form({ ...sealedDefaults('six-pack'), players: 1 });
    expect(bad).toContain('⚠ A sealed event has 2 to 64 players.');
    expect(bad).toMatch(/class="primary" disabled/);
  });
  it('neither page’s own chunk, nor the entry, reaches the packs, the deck builder or its weights', () => {
    const heavy = /^src\/(content\/sealed\/|lib\/sealed(Event|Build|Pools)\.ts|ui\/components\/sealed\/)/;
    for (const f of ['src/main.tsx', 'src/ui/pages/TournamentRunner.tsx', 'src/ui/pages/Tournaments.tsx']) {
      const g = [...importGraph([path.join(ROOT, f)])].map(rel);
      expect(g.filter((x) => heavy.test(x)), f).toEqual([]);
      if (f === 'src/main.tsx') expect(g.filter((x) => /sealed/i.test(x))).toEqual([]);
    }
  });
});

describe('setup links and re-runs', () => {
  it('a link carries the sealed options, and reads back the same', () => {
    const s: SealedSetup = { format: 'chroming-up', players: 16, rounds: 4, top: 4, bestOf: 1 };
    const q = sealedLinkQuery(s, 'hard', 1234);
    expect(q.toString()).toBe('play=chroming-up&players=16&r=4&t=4&bo=1&bot=hard&s=1234');
    const p = parseRunParams(q, BOTS);
    expect([p.sealed, p.bot, p.seed, p.decks]).toEqual([s, 'hard', 1234, null]);
    expect(parseRunParams(runParamsQuery(p), BOTS)).toEqual(p);
    // nothing given: the defaults; nonsense: the defaults
    expect(parseRunParams(new URLSearchParams('play=six-pack'), BOTS).sealed).toEqual(sealedDefaults('six-pack'));
    expect(parseRunParams(new URLSearchParams('play=six-pack&players=900&r=0&t=7&bo=5'), BOTS).sealed).toEqual(sealedDefaults('six-pack'));
    for (const x of ['chooms', 'chooms-sealed', 'Six-pack', 'constructor', '']) expect(parseRunParams(new URLSearchParams(`play=${x}&players=4&f=meta`), BOTS).sealed).toBeUndefined();
    // and a constructed link is what it was
    expect('sealed' in parseRunParams(new URLSearchParams('f=meta&players=8'), BOTS)).toBe(false);
  });
  it('a recorded sealed event opens in the runner; the same games only with the same versions of everything', async () => {
    const ev = { ...(await run('six-pack', { players: 8, top: 4 })), id: 2 } as unknown as RecordedEvent & { sealed: { contents: number; builder: string } };
    const now = { contents: PACK_CONTENTS.version, builder: buildVersion() };
    const o = { bots: BOTS, simVersion: SIM_VERSION, now };
    const r = sealedRerun(ev, o) as Extract<Rerun, { open: true }>;
    expect(r).toMatchObject({ open: true, same: true, otherVersion: false, sealed: [] });
    expect(parseRunParams(new URLSearchParams(r.query), BOTS)).toMatchObject({ sealed: { format: 'six-pack', players: 8, rounds: 3, top: 4, bestOf: 3 }, bot: 'easy', seed: 900 });
    expect(rerunNote(r, SIM_VERSION)).toBe('Opens the tournament runner with this event’s format, settings and seed, which give its packs: the run plays the same games as recorded here, stays in this browser and changes nothing recorded.');
    const other = sealedRerun({ ...ev, simVersion: 12, sealed: { ...ev.sealed, contents: 9, builder: '0-x' } }, o) as Extract<Rerun, { open: true }>;
    expect(other.same).toBe(false);
    const note = rerunNote(other, SIM_VERSION);
    for (const s of ['recorded on simulator v12', 'what packs hold has changed since', 'the deck builder has changed since']) expect(note).toContain(s);
    // what a link cannot carry, and what cannot be read
    expect(sealedRerun({ ...ev, sealed: {} }, o)).toEqual({ open: false, why: 'format' });
    expect(sealedRerun({ ...ev, config: undefined }, o)).toEqual({ open: false, why: 'no-config' });
    expect(sealedRerun({ ...ev, config: { ...ev.config!, top: 32 } }, o)).toEqual({ open: false, why: 'settings' });
    expect(sealedRerun({ ...ev, config: { ...ev.config!, bot: 'deep' } }, o)).toEqual({ open: false, why: 'bot' });
    // the constructed button does not take it
    expect(eventRerun(ev, BUILTIN, { bots: BOTS, simVersion: SIM_VERSION })).toEqual({ open: false, why: 'format' });
    expect(renderToStaticMarkup(<SealedRerun event={ev} />)).toContain('href="#/run?play=six-pack&amp;players=8&amp;r=3&amp;t=4&amp;bo=3&amp;bot=easy&amp;s=900"');
  });
});

describe('the players panel', () => {
  const panel = (ev: unknown) => renderToStaticMarkup(<SealedPanel ev={ev as never} />);
  it('lists every player in standings order with record, colours, Legends, counts and blank Eddies', async () => {
    const ev = await run('six-pack');
    const html = panel(ev);
    expect([...html.matchAll(/<b>(Player \d)<\/b>/g)].map((m) => m[1])).toEqual(ev.standings.map((s) => s.deck));
    const top = ev.standings[0]!;
    expect(html).toContain(`<b>${top.deck}</b> · ${top.mw}–${top.ml}`);
    expect(html).toContain('1 blank Eddie'); // Player 5 opened two Legends
    expect(html).toMatch(/\d+ Units, \d+ Gear, \d+ Programs?, average cost \d\.\d/);
    expect(html).toContain('class="dot Red"');
    // once: the builder is a bot, what is published, what is assumed, the sources
    expect(html.split('A deck builder (a bot) built every deck').length).toBe(2);
    expect(html).toContain('Our assumption:');
    expect(html).toContain('https://choom.gg/blog/welcome-to-night-city-set-breakdown');
    // no deck link anywhere
    expect(html).not.toContain('#/deck');
    expect(panel(await run('prerelease'))).not.toContain('blank Eddie');
  });
  it('a running Chroming Up event does not give away the decks of later rounds', async () => {
    const ev = await run('chroming-up');
    const at = (rounds: number) => panel({ ...ev, phase: 'swiss', rounds: ev.rounds.slice(0, rounds) });
    expect(at(1)).not.toBe(at(3));
    expect(at(3)).toBe(panel(ev));
  });
  it('a malformed record shows one sentence and never throws', async () => {
    const ev = await run('chroming-up');
    const broken = [{ sealed: undefined }, { sealed: null }, { sealed: 7 }, { sealed: { players: {} } }, { sealed: { ...ev.sealed, players: { 'Player 1': 3 } } }, { decks: {} }];
    for (const b of broken) {
      expect(panel({ ...ev, ...b })).toContain('can’t be read, so they are not shown');
      expect(renderToStaticMarkup(<MatchModal m={ev.rounds[0]!.matches[0]!} {...matchPlay({ ...ev, ...b } as never, ev.rounds[0]!.matches[0]!)} bot="easy" lib={PLAYERS_LIB} onClose={none} />)).toContain(SEALED_UNREADABLE);
    }
    // unknown cards are left out; odd standings do not matter
    const odd = JSON.parse(JSON.stringify(ev)) as TourneyEvent;
    odd.decks['Player 1']!.main[0] = 'no_such_card';
    odd.decks['Player 1']!.legends = ['constructor'];
    for (const standings of [null, 'x', [null], [{ deck: 'Player 1' }], [{ deck: 'toString', mw: 1, ml: 0 }]]) expect(panel({ ...odd, standings })).toContain('Player 6');
    expect(panel({})).toBe('');
    expect(readSealed({ ...ev, playFormat: 'draft' })).toBeNull();
  });
  it('a file with a sealed block opens in the runner whatever is in it', async () => {
    const ev = await run('six-pack');
    for (const sealed of [undefined, null, 4, [], {}, ev.sealed]) expect(toEvent({ ...ev, sealed })).not.toBeNull();
    expect(PACKS_OTHER_CONTENTS).toContain('has changed since this event');
  });
});

describe('players, not decks', async () => {
  const { TournamentsPage } = await import('../src/ui/pages/Tournaments');
  /** A deck saved here under a player's name. */
  const savePlayer1 = () => {
    const d = BUILTIN[0]!.deck;
    localStorage.setItem(CUSTOM_KEY, JSON.stringify([{ name: 'Player 1', legends: d.legends, main: d.main, sideboard: [] }]));
  };
  it('the Tournaments page opens the newest constructed event, and the sealed one when asked', () => {
    expect(renderToStaticMarkup(<TournamentsPage />)).toContain('Event #1');
    expect(renderToStaticMarkup(<TournamentsPage initial="abc" />)).toContain('Event #1');
    const html = renderToStaticMarkup(<TournamentsPage initial="2" />);
    expect(html).toContain('Event #2');
    expect(html).toContain('8 players · 30 games');
    expect(html).toContain('<th>Player</th>');
    expect(html).toContain('6-Pack: not counted as a title');
    expect(html).not.toContain('Sim: each deck’s tier now');
    expect(html).not.toContain('8 decks');
    // the constructed one is as before
    const std = renderToStaticMarkup(<TournamentsPage initial="1" />);
    expect(std).toContain('4 decks · 10 games');
    expect(std).toContain('<th>Deck</th>');
    expect(std).toContain('Sim: each deck’s tier now');
  });
  it('a deck saved here as "Player 1" is not that player', async () => {
    savePlayer1();
    const html = renderToStaticMarkup(<TournamentsPage initial="2" />);
    expect(html).toContain('Player 1');
    expect(html).not.toContain('custom%3APlayer');
    expect(html).not.toContain('#/deck?');
    const ev = await run('six-pack');
    const Views = ({ players }: { players: boolean }) => {
      const lib = useEventLib(undefined, players);
      return <StandingsTable rows={ev.standings} cut={0} lib={lib} full tiers={!lib.players} />;
    };
    expect(hasPlayers(ev)).toBe(true);
    expect(renderToStaticMarkup(<Views players />)).not.toContain('href');
    // the same name in a constructed event is that deck
    expect(renderToStaticMarkup(<Views players={false} />)).toContain('custom%3APlayer');
    const m = ev.rounds[0]!.matches.find((x) => x.a === 'Player 1' || x.b === 'Player 1')!;
    const play = matchPlay(ev, m);
    const modal = renderToStaticMarkup(<MatchModal m={m} decks={play.decks} blankEddies={play.blankEddies} refused={play.refused} bot="easy" lib={PLAYERS_LIB} onClose={none} simVersion={ev.simVersion} bestOf={3} />);
    expect(modal).not.toContain('#/deck');
    for (const s of ['Watch the match', '▶ Replay', '🔍 Review', 'Decklists']) expect(modal).toContain(s);
    const refused = renderToStaticMarkup(<MatchModal m={m} decks={ev.decks} refused={SEALED_UNREADABLE} bot="easy" lib={PLAYERS_LIB} onClose={none} simVersion={ev.simVersion} bestOf={3} />);
    for (const s of ['👁 Watch', '▶ Replay', '🔍 Review', 'Decklists']) expect(refused).not.toContain(s);
  });
});
