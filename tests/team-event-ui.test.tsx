// MOD-7 (docs/CHOOMS.md), the pages: the runner's Chooms choices and forms, setup links and re-runs, the teams panel, the match
// dialog of three games between six players, the Tournaments page with a team event (teams, not decks; a constructed player's
// deck linked by its file), and the feature switch. Server-rendered (no DOM here).
import fs from 'node:fs';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { BUILTIN, CUSTOM_KEY } from '../src/lib/browserLibrary';
import { TOURNEY_BOTS } from '../src/ai/tiers';
import { PACK_CONTENTS } from '../src/content/sealed/packContents';
import { buildVersion } from '../src/lib/sealedBuild';
import { runnerPool } from '../src/lib/eventDraft';
import { hasPlayers, matchPlay, TEAMS_UNREADABLE } from '../src/lib/sealedRecord';
import { makeTeams, pairEstimates, playersOf, prepareChooms, readTeams, runTeams, TEAM_FORMATS, teamDefaults, teamDraft, teamField, type EstimateFile, type TeamDraft } from '../src/lib/teamEvent';
import { AVERAGE_TEAM_MAIN, prepareChoomsSealed } from '../src/lib/teamSealed';
import { SIM_VERSION, type GameJob, type GameRec, type TourneyEvent } from '../src/lib/tournament';
import type { WatchMatch } from '../src/lib/watchMatch';
import { HIDDEN_KEY } from '../src/lib/hiddenDecks';
import { defaultSiteConfig, FEATURE_INFO, siteConfigText } from '../src/lib/siteConfig';
import { playerDeckLink, TEAMS_LIB } from '../src/ui/deckLookup';
import { eventRerun, rerunNote, teamRerun, type RecordedEvent, type Rerun, type TeamNow } from '../src/ui/eventRerun';
import { parseRunParams, runParamsQuery, teamLinkQuery, toEvent } from '../src/ui/runParams';
import { previewDraft } from '../src/ui/useSiteConfig';
import { setArtEnabled } from '../src/ui/art';
import { Champion, MatchModal, StandingsTable, useEventLib } from '../src/ui/components/TourneyViews';
import { WatchView } from '../src/ui/components/watch/WatchOverlay';
import { initialPlayback } from '../src/ui/components/watch/playback';
import ConstructedTeamsForm from '../src/ui/components/teams/ConstructedTeamsForm';
import SealedTeamsForm from '../src/ui/components/teams/SealedTeamsForm';
import TeamPanel from '../src/ui/components/teams/TeamPanel';
import TeamPool from '../src/ui/components/teams/TeamPool';
import { TournamentRunnerPage } from '../src/ui/pages/TournamentRunner';
import { importGraph, rel } from './importGraph';

const ROOT = path.resolve(__dirname, '..');
const BOTS = TOURNEY_BOTS.map((b) => b.key);
const H2H = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/h2h.json'), 'utf8')) as EstimateFile;
const POOL = runnerPool(BUILTIN);

// the recorded index: a constructed event, then a newer team event
const row = (deck: string, mp: number) => ({ deck, mp, record: `${mp / 3}-0`, games: '2-0', omw: 0.5 });
vi.mock('../src/data/tournaments.json', () => ({
  default: {
    updated: '',
    events: [
      { id: 1, date: '2026-11-12T00:00:00Z', simVersion: 5, bot: 'hard', format: 'Swiss 3 rounds (Bo3)', champion: 'Alpha', entrants: 4, games: 10, top8: [], bracket: [], standings: [row('Alpha', 9), row('Bravo', 6)] },
      { id: 2, date: '2026-12-02T00:00:00Z', simVersion: 13, bot: 'hard', format: 'Swiss 3 rounds (three best-of-one games)', playFormat: 'chooms', champion: 'Team 1', entrants: 4, games: 18, top8: [], bracket: [], standings: [row('Team 1', 9), row('Team 2', 6)] },
    ],
  },
}));

const fake = async (j: GameJob): Promise<GameRec> => ({ seed: j.seed, first: j.first, winner: (j.seed * 7 + j.a.main.length) % 3 ? 0 : 1, turns: 8, reason: 'test' });
const decksFor = (teams: number) => makeTeams(teamField(POOL, teams * 3, () => undefined).decks, teams, 'order', 1, () => undefined);
async function run(format: 'chooms' | 'chooms-sealed', o: { teams?: number; top?: number } = {}, opts: Parameters<typeof runTeams>[2] = {}): Promise<TourneyEvent> {
  const s = { ...teamDefaults(format), teams: 4, ...o };
  const p = format === 'chooms' ? prepareChooms(s, decksFor(s.teams), { bot: 'easy', seed: 900, h2h: H2H }) : prepareChoomsSealed(s, { bot: 'easy', seed: 900 });
  return JSON.parse(JSON.stringify(await runTeams(p, fake, { id: 'run-t', ...opts }))) as TourneyEvent;
}
const none = () => undefined;
const page = (q = '') => renderToStaticMarkup(<TournamentRunnerPage q={new URLSearchParams(q)} />);
const withFeatures = (sealedEvents: boolean, teamEvents: boolean, f: () => void) => {
  const c = defaultSiteConfig();
  Object.assign(c.features, { sealedEvents, teamEvents });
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
  it('offers Chooms and Chooms sealed beside the others, and a link opens the form', () => {
    const html = page('s=5');
    for (const label of ['Constructed', 'Pre-Release', '6-Pack', 'Chroming Up', 'Chooms', 'Chooms sealed']) expect(html).toMatch(new RegExp(`aria-pressed="(true|false)"[^>]*>${label}<`));
    for (const [play, label] of [['chooms', 'Chooms'], ['chooms-sealed', 'Chooms sealed']]) {
      const on = page(`play=${play}&teams=6&s=77`);
      expect(on).toMatch(new RegExp(`aria-pressed="true"[^>]*>${label}<`));
      expect(on).toMatch(/Loading the teams…|1 · Teams and rounds/);
      expect(on).not.toContain('1 · Entrants');
      expect(on).not.toContain('Tournaments you finish here count');
    }
  });
  it('each switch is its own; off, the choices are gone and a link says so', () => {
    expect(FEATURE_INFO.teamEvents.default).toBe(true);
    withFeatures(true, false, () => {
      const html = page('play=chooms&s=5');
      expect(html).toContain('This setup link is for a team event, and team events are turned off on this site.');
      expect(html).toContain('>6-Pack<');
      expect(html).not.toContain('>Chooms<');
      expect(html).toContain('1 · Entrants');
    });
    withFeatures(false, true, () => {
      const html = page('play=chooms-sealed&s=5');
      expect(html).toContain('>Chooms sealed<');
      expect(html).not.toContain('>6-Pack<');
      expect(html).toMatch(/Loading the teams…|1 · Teams and rounds/);
    });
    withFeatures(false, false, () => expect(page('s=5')).not.toContain('What is played'));
    expect(fs.readFileSync(path.join(ROOT, 'docs/SITE_CONFIG.md'), 'utf8')).toContain('`features.teamEvents`');
  });
  it('a stopped team run can be carried on when its record reads and the feature is on', async () => {
    let n = 0;
    const part = await run('chooms-sealed', {}, { onUpdate: () => void n++, shouldStop: () => n > 9 });
    expect(part.phase).toBe('stopped');
    const keep = (runs: unknown[]) => localStorage.setItem('nct.runs.v1', JSON.stringify(runs));
    keep([part]);
    expect(page()).toContain('▶ Resume');
    expect(page()).toContain('Chooms sealed · 4 teams');
    withFeatures(true, false, () => expect(page()).not.toContain('▶ Resume'));
    withFeatures(false, true, () => expect(page()).toContain('▶ Resume'));
    keep([{ ...part, teams: { teams: 3 } }]);
    expect(page()).not.toContain('▶ Resume');
  });
  const props = { onChange: none, choices: { bot: 'hard' as const, onBot: none, seed: { seed: 4242, keep: true }, onSeed: none, threads: 4, onThreads: none }, mode: 'all' as const, onMode: none, measured: null, onStart: none, onShare: none, shared: '' };
  it('the sealed form: options, the plan, what a captain sees', () => {
    const html = renderToStaticMarkup(<SealedTeamsForm {...props} value={teamDraft('chooms-sealed')} />);
    for (const s of ['Teams of three building from one shared pool', 'All players are bots', 'three best-of-one games, all of them played', 'our reading of', 'This event plays 12 matches: 36 games', 'a captain sees a rival’s Legends, not the deck', 'Keep this seed', 'Round by round', '▶ Start the event']) expect(html).toContain(s);
    expect(html).not.toContain('⚠');
    const bad = renderToStaticMarkup(<SealedTeamsForm {...props} value={{ ...teamDraft('chooms-sealed'), teams: 1 }} />);
    expect(bad).toContain('⚠ A team event has 2 to 32 teams.');
    expect(renderToStaticMarkup(<SealedTeamsForm {...props} value={{ ...teamDraft('chooms-sealed'), teams: 6, top: 8 }} />)).toContain('With 6 teams the top cut is 4.');
  });
  it('the constructed form: the field, how teams are made, every seat, and a list twice', () => {
    const form = (d: Partial<TeamDraft> = {}) => renderToStaticMarkup(<ConstructedTeamsForm {...props} pool={POOL} value={{ ...teamDraft('chooms'), ...d }} />);
    const html = form();
    for (const s of ['2 · Decks and teams', 'The best rated', 'Even teams', 'Random teams', 'In order', '<b>Team 8:</b>', 'aria-label="Team 8, captain"', 'Change the seats', 'Loading the estimates the captains judge by']) expect(html).toContain(s);
    expect(html).not.toContain('⚠');
    expect(html).toMatch(/class="primary" disabled/); // until the head-to-heads are in
    expect(form({ field: 'meta' })).toContain('8 teams need 24 decks with different lists; this field has');
    expect(form({ by: 'random' })).toContain('The seed also draws the teams.');
    const seats = decksFor(2).flat().map((d) => d.file);
    const set = form({ teams: 2, seats });
    expect(set).toContain('Set by hand');
    expect(set).not.toContain('⚠');
    expect(form({ teams: 2, seats: [...seats.slice(0, 5), seats[0]!] })).toContain('⚠ A list can be played once in the event');
    expect(form({ teams: 2, seats: [...seats.slice(0, 5), 'gone.txt'] })).toContain('⚠ Team 2 needs three decks.');
    // a hidden deck is in no team made here, but stays where a link put it
    localStorage.setItem(HIDDEN_KEY, JSON.stringify([seats[0]]));
    const name = POOL.find((d) => d.file === seats[0])!.deck.name;
    expect(form({ teams: 8 })).not.toContain(`value="${seats[0]}"`);
    const kept = form({ teams: 2, seats });
    expect(kept.split(`value="${seats[0]}"`).length - 1).toBe(1);
    expect(kept).toContain(name.split(':')[0]!);
  });
  it('neither page’s own chunk, nor the entry, reaches the team code that is loaded on demand', () => {
    const heavy = /^src\/(content\/sealed\/|lib\/(sealed(Event|Build|Pools)|team(Event|Sealed|Check))\.ts|ui\/components\/(sealed|teams)\/|ui\/teamData)/;
    for (const f of ['src/main.tsx', 'src/ui/pages/TournamentRunner.tsx', 'src/ui/pages/Tournaments.tsx']) expect([...importGraph([path.join(ROOT, f)])].map(rel).filter((x) => heavy.test(x)), f).toEqual([]);
    expect([...importGraph([path.join(ROOT, 'src/main.tsx')])].map(rel).filter((x) => /team(Record|Event)/.test(x))).toEqual([]);
    // the constructed form brings no packs and no deck builder, and the panel loads them only for a sealed team
    for (const f of ['ConstructedTeamsForm', 'TeamPanel', 'TeamRerun']) expect([...importGraph([path.join(ROOT, `src/ui/components/teams/${f}.tsx`)])].map(rel).filter((x) => /content\/sealed|lib\/sealed(Build|Pools)/.test(x)), f).toEqual([]);
  });
});

describe('setup links and re-runs', () => {
  it('a link carries the options, and the seats as deck files in order', () => {
    const seats = decksFor(2).flat().map((d) => d.file);
    const d: TeamDraft = { ...teamDraft('chooms'), teams: 2, rounds: 4, top: 2, seats };
    const q = teamLinkQuery(d, 'hard', 1234);
    const p = parseRunParams(q, BOTS);
    expect([p.team, p.bot, p.seed, p.decks, p.sealed]).toEqual([d, 'hard', 1234, null, undefined]);
    expect(parseRunParams(runParamsQuery(p), BOTS)).toEqual(p);
    expect(teamLinkQuery({ ...teamDraft('chooms-sealed'), teams: 12 }, 'easy', 7).toString()).toBe('play=chooms-sealed&teams=12&r=3&t=0&bot=easy&s=7');
    expect(parseRunParams(new URLSearchParams('play=chooms-sealed&teams=12'), BOTS).team).toEqual({ ...teamDraft('chooms-sealed'), teams: 12 });
    // nonsense: the defaults, and seats only as whole teams
    expect(parseRunParams(new URLSearchParams('play=chooms&teams=99&r=0&t=7&d=a,b'), BOTS).team).toEqual(teamDraft('chooms'));
    expect(parseRunParams(new URLSearchParams('play=chooms-sealed&d=a,b,c,d,e,f'), BOTS).team!.seats).toBeNull();
    expect('team' in parseRunParams(new URLSearchParams('f=meta&teams=8'), BOTS)).toBe(false);
  });
  it('a recorded event opens in the runner; the same games only with the same decks, estimates and versions', async () => {
    const ev = { ...(await run('chooms')), id: 2 } as unknown as RecordedEvent;
    const b = readTeams(ev)!;
    const players = playersOf(b).map((name) => ({ name, file: ev.decks[name]!.file }));
    const pairs = pairEstimates(players, H2H).pairs;
    const o = (now: TeamNow, simVersion = SIM_VERSION) => ({ bots: BOTS, simVersion, now });
    const open = (r: Rerun) => r as Extract<Rerun, { open: true }>;
    const r = open(teamRerun(ev, BUILTIN, o({ pairs })));
    expect(r).toMatchObject({ open: true, same: true, changed: 0, estimates: 'same' });
    expect(parseRunParams(new URLSearchParams(r.query), BOTS).team!.seats).toEqual(players.map((x) => x.file));
    expect(rerunNote(r, SIM_VERSION)).toContain('the run plays the same games as recorded here');
    const moved = open(teamRerun(ev, BUILTIN, o({ pairs: pairs.map((x, i) => (i ? x : x - 1)) })));
    expect([moved.same, rerunNote(moved, SIM_VERSION)]).toEqual([false, expect.stringContaining('the estimates its captains pick by have changed since')]);
    const list = JSON.parse(JSON.stringify(ev)) as RecordedEvent;
    list.decks[players[0]!.name]!.main.reverse();
    expect(open(teamRerun(list, BUILTIN, o({ pairs })))).toMatchObject({ same: false, changed: 1 });
    expect(teamRerun(ev, BUILTIN.filter((d) => d.file !== players[0]!.file), o({ pairs }))).toEqual({ open: false, why: 'missing-deck' });
    expect(teamRerun({ ...ev, teams: {} }, BUILTIN, o({ pairs }))).toEqual({ open: false, why: 'format' });
    expect(eventRerun(ev, BUILTIN, { bots: BOTS, simVersion: SIM_VERSION })).toEqual({ open: false, why: 'format' });
    const sealed = { ...(await run('chooms-sealed')), id: 3 } as unknown as RecordedEvent;
    const now = { contents: PACK_CONTENTS.version, builder: buildVersion(), main: AVERAGE_TEAM_MAIN };
    expect(open(teamRerun(sealed, BUILTIN, o(now)))).toMatchObject({ same: true, query: 'play=chooms-sealed&teams=4&r=3&t=0&bot=easy&s=900' });
    // a later simulator than the one the event was recorded on (written relative to SIM_VERSION, so a bump leaves it true)
    const other = open(teamRerun(sealed, BUILTIN, o({ contents: 9, builder: 'x', main: 1 }, SIM_VERSION + 1)));
    for (const s of [`simulator v${SIM_VERSION}`, 'what packs hold', 'the deck builder has changed', 'the estimates']) expect(rerunNote(other, SIM_VERSION + 1)).toContain(s);
  });
});

describe('the teams panel', () => {
  const link = (ev: TourneyEvent) => (p: string) => playerDeckLink(ev, p, (f) => BUILTIN.find((d) => d.file === f));
  const panel = (ev: TourneyEvent) => renderToStaticMarkup(<TeamPanel ev={ev} deckLink={link(ev)} />);
  it('lists the teams in standings order with their players’ own records, and what the captains judged by', async () => {
    for (const f of TEAM_FORMATS) {
      const ev = await run(f);
      const html = panel(ev);
      expect([...html.matchAll(/<b>(Team \d)<\/b>/g)].map((m) => m[1])).toEqual(ev.standings.map((s) => s.deck));
      const top = ev.standings[0]!;
      expect(html).toContain(`<b>${top.deck}</b> · ${top.mw}–${top.ml}`);
      expect(html).toContain('Our reading of “take turns picking”');
      expect(html).toContain(f === 'chooms' ? 'The captains judged a game by our head-to-heads: ' : 'a rival’s by its Legends only');
      expect(html).not.toContain('#/deck'); // closed: no deck links yet, and a team is never one
    }
  });
  it('a sealed team’s packs and the cards nobody plays', async () => {
    const ev = await run('chooms-sealed');
    const html = renderToStaticMarkup(<TeamPool ev={ev} b={readTeams(ev)!} team="Team 2" />);
    for (const s of ['The team’s 18 packs', 'Published: the packs a team gets', 'Not played (']) expect(html).toContain(s);
    const old = { ...ev, teams: { ...ev.teams!, sealed: { ...ev.teams!.sealed!, contents: 99 } } };
    expect(renderToStaticMarkup(<TeamPool ev={old} b={readTeams(old)!} team="Team 2" />)).toContain('has changed since this event');
  });
  it('a malformed record shows one sentence and never throws', async () => {
    const ev = await run('chooms');
    for (const teams of [undefined, null, 7, {}, { teams: {} }, { teams: { 'Team 1': ['a'] } }]) {
      const e = { ...ev, teams } as TourneyEvent;
      expect(panel(e)).toContain('can’t be read, so they are not shown');
      const m = ev.rounds[0]!.matches[0]!;
      const play = matchPlay(e, m);
      const html = renderToStaticMarkup(<MatchModal m={m} decks={play.decks} refused={play.refused} games={play.games} bot="easy" lib={TEAMS_LIB} onClose={none} />);
      expect(html).toContain(TEAMS_UNREADABLE);
      for (const s of ['👁 Watch', '▶ Replay', 'Decklists']) expect(html).not.toContain(s);
      expect(toEvent(e)).not.toBeNull();
    }
    for (const standings of [null, 'x', [null], [{ deck: 'Team 1' }], [{ deck: 'toString', mw: 1, ml: 0 }]]) expect(panel({ ...ev, standings } as TourneyEvent)).toContain('Team 4');
  });
});

describe('the match dialog', () => {
  it('shows the coin flip, the picks, a row a game with both players, and the six lists', async () => {
    const ev = await run('chooms');
    const m = ev.rounds[0]!.matches[0]!;
    const play = matchPlay(ev, m);
    const link = (p: string) => playerDeckLink(ev, p, (f) => BUILTIN.find((d) => d.file === f));
    const html = renderToStaticMarkup(<MatchModal m={m} decks={play.decks} blankEddies={play.blankEddies} refused={play.refused} games={play.games} deckLink={link} bot="easy" lib={TEAMS_LIB} onClose={none} simVersion={ev.simVersion} bestOf={1} />);
    const first = m.pick!.first === 0 ? m.a : m.b!;
    expect(html).toContain(`The coin flip let ${first} pick first: `);
    expect(html).toContain('All three games are played.');
    expect(html).toContain('<th>Players</th>');
    const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/'/g, '&#x27;').replace(/"/g, '&quot;');
    for (const g of play.games!) for (const p of [g.a, g.b]) expect(html).toContain(`<a href="#/deck?d=${encodeURIComponent(ev.decks[p]!.file!)}">${esc(p)}</a>`);
    expect(html.split('▶ Replay').length - 1).toBe(3);
    expect(html).toContain('👁 Watch the match');
    expect(html.split('class="dp-section-title rule-head"').length - 1).toBe(6);
  });
  it('Watch shows the teams’ score and the two players of the game on the table', async () => {
    const ev = await run('chooms-sealed');
    const m = ev.rounds[0]!.matches[0]!;
    const games = matchPlay(ev, m).games!;
    const target: WatchMatch = { kind: 'match', names: [m.a, m.b!], lists: [ev.decks[games[0]!.a]!, ev.decks[games[0]!.b]!], sides: (i) => (games[i] ? { names: [games[i]!.a, games[i]!.b], lists: [ev.decks[games[i]!.a]!, ev.decks[games[i]!.b]!] } : null), bot: 'easy', recorded: () => m.games, complete: () => true };
    const st = { ...initialPlayback(false), entries: [{ index: 1, source: {} as never }] };
    const html = renderToStaticMarkup(<WatchView target={target} st={st} act={none} onClose={none} narrow={false} />);
    expect(html).toContain(`${m.a}: ${games[1]!.a} · ${m.b}: ${games[1]!.b}`);
    expect(html).toContain('Team match, three games');
  });
});

describe('teams, not decks', async () => {
  const { TournamentsPage } = await import('../src/ui/pages/Tournaments');
  it('the Tournaments page opens the newest constructed event, and says teams for the other', () => {
    expect(renderToStaticMarkup(<TournamentsPage />)).toContain('Event #1');
    const html = renderToStaticMarkup(<TournamentsPage initial="2" />);
    for (const s of ['Event #2', '4 teams · 18 games', '<th>Team</th>', 'Chooms: not counted as a title', '>Chooms</span>']) expect(html).toContain(s);
    expect(html).not.toContain('Sim: each deck’s tier now');
  });
  it('a deck saved here as "Team 1" is not that team', async () => {
    const d = BUILTIN[0]!.deck;
    localStorage.setItem(CUSTOM_KEY, JSON.stringify([{ name: 'Team 1', legends: d.legends, main: d.main, sideboard: [] }]));
    expect(renderToStaticMarkup(<TournamentsPage initial="2" />)).not.toContain('#/deck?');
    const ev = await run('chooms');
    expect([hasPlayers(ev), hasPlayers({ playFormat: 'chooms-sealed' })]).toEqual([true, true]);
    const Views = ({ kind }: { kind: 'teams' | false }) => <StandingsTable rows={ev.standings} cut={0} lib={useEventLib(undefined, kind)} full />;
    expect(renderToStaticMarkup(<Views kind="teams" />)).not.toContain('href');
    expect(renderToStaticMarkup(<Views kind={false} />)).toContain('custom%3ATeam');
    // the champion is a team with its three decks; a deck of the same name is not shown as its list
    const players = readTeams(ev)!.teams['Team 1']!;
    const champ = renderToStaticMarkup(<Champion name="Team 1" lib={TEAMS_LIB} list={d} team={players.map((p) => ({ player: p, list: ev.decks[p]!, href: playerDeckLink(ev, p, (f) => BUILTIN.find((x) => x.file === f)) }))} />);
    expect(champ).not.toContain('Winning decklist');
    expect(champ.split('Deck page').length - 1).toBe(3);
  });
  it('a player’s deck is linked by its file, and only while the deck there has the name', async () => {
    const ev = await run('chooms');
    const p = playersOf(readTeams(ev)!)[0]!;
    const of = (file: string) => BUILTIN.find((d) => d.file === file);
    expect(playerDeckLink(ev, p, of)).toBe(`#/deck?d=${encodeURIComponent(ev.decks[p]!.file!)}`);
    expect(playerDeckLink(ev, p, (f) => ({ ...of(f)!, deck: { ...of(f)!.deck, name: 'Another' } }))).toBeUndefined();
    expect(playerDeckLink(ev, 'constructor', of)).toBeUndefined();
    expect(playerDeckLink(null, p, of)).toBeUndefined();
    const sealed = await run('chooms-sealed');
    expect(playerDeckLink(sealed, 'Team 1 · A', of)).toBeUndefined();
  });
});
