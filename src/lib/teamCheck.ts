// What is wrong with a recorded Chooms event (check:data; docs/CHOOMS.md): its teams, decks, pools, matches and picks. Node's
// checks only; no page loads it.
import { validateDeck } from '../engine/deck';
import type { DeckList } from '../engine/types';
import { PACK_CONTENTS } from '../content/sealed/packContents';
import { hasSameLists } from './distinctLists';
import { cutSize } from './eventFormats';
import { buildVersion } from './sealedBuild';
import { poolIds } from './sealedPools';
import { AVERAGE_TEAM_MAIN, buildTeam, reopenTeam, teamCards } from './teamSealed';
import { planTeams, playersOf, readTeams, seatName, TEAM_PLAYERS, teamCoins, teamFormatOf, teamGames, teamName, teamProblems } from './teamRecord';
import { hashBit, type MatchRec, type TourneyConfig, type TourneyEvent } from './tournament';

const CONFIG_KEYS: readonly string[] = ['name', 'rounds', 'top', 'bestOf', 'bot', 'seed'];
const sorted = (xs: readonly string[]) => [...xs].sort().join();

/** Empty for an event that is not a team event and carries no team block. */
export function teamEventProblems(e: object): string[] {
  const ev = e as Partial<TourneyEvent> & { teams?: unknown };
  const format = teamFormatOf(ev);
  if (!format) return ev.teams === undefined ? [] : ['it carries a teams block, but it is not a Chooms event (playFormat)'];
  if (ev.teams === undefined) return [`a ${format} event without its teams block`];
  const out: string[] = [];
  const manifest = ev.manifest as { playFormat?: unknown } | undefined;
  if (!manifest || manifest.playFormat !== format) out.push(`its manifest does not name the format ${format}`);
  if (ev.setup !== undefined || ev.custom !== undefined || (ev as { played?: unknown }).played !== undefined) out.push('a team event is plain Swiss: it has no setup, custom flag or people');
  const cfg = ev.config as (TourneyConfig & Record<string, unknown>) | undefined;
  if (!cfg || typeof cfg !== 'object') return [...out, 'a team event without its config'];
  const extra = Object.keys(cfg).filter((k) => !CONFIG_KEYS.includes(k));
  if (extra.length) out.push(`its config has ${extra.join(', ')}`);
  if (cfg.bestOf !== 1) out.push('its config’s best-of is not 1 (its games are best of one)');
  if (!Number.isSafeInteger(cfg.seed)) out.push('its config has no whole-number seed');
  const b = readTeams(ev);
  if (!b) return [...out, 'its teams block does not read (three players a team, each with one list; estimates for every player; the packs of a sealed event)'];
  const teams = Object.keys(b.teams);
  const decks = ev.decks!;
  out.push(...teamProblems({ format, teams: teams.length, rounds: cfg.rounds, top: cfg.top }).map((p) => `config: ${p}`));
  if (teams.some((t, i) => t !== teamName(i))) out.push(`its teams are not Team 1 to Team ${teams.length}`);

  // ---- decks
  const listOfDeck = (p: string): DeckList => ({ name: p, legends: [...decks[p]!.legends], main: [...decks[p]!.main], sideboard: [...(decks[p]!.sideboard ?? [])] });
  if (format === 'chooms') {
    for (const p of playersOf(b)) for (const why of validateDeck({ ...listOfDeck(p), sideboard: [] })) out.push(`${p}'s deck: ${why}`);
    if (hasSameLists(playersOf(b).map((p) => ({ file: '', deck: listOfDeck(p) })))) out.push('a list is played twice (each list once in the event)');
  } else if (b.sealed) {
    const current = b.sealed.contents === PACK_CONTENTS.version;
    const scores = 'players' in b.estimates ? b.estimates : null;
    teams.forEach((team, i) => {
      const players = b.teams[team]!;
      if (players.some((p, k) => p !== seatName(team, k))) out.push(`${team}'s players are not ${[0, 1, 2].map((k) => seatName(team, k)).join(', ')}`);
      const all = teamCards({ decks }, b, team);
      const again = reopenTeam({ ...ev, decks } as Parameters<typeof reopenTeam>[0], team);
      if (!again.pool) {
        if (current) out.push(`${team}: its packs do not open to the stored pool`);
      } else if (sorted(poolIds(again.pool)) !== sorted(all)) out.push(`${team}: its three decks and the cards left over are not the cards it opened`);
      for (const p of players) {
        for (const why of validateDeck(listOfDeck(p), format, all)) out.push(`${p}'s deck: ${why}`);
        if (decks[p]!.sideboard?.length) out.push(`${p} has a sideboard (a team's unused cards are the team's)`);
      }
      if (again.pool && b.sealed!.builder === buildVersion()) {
        const built = buildTeam(cfg.seed, team);
        if (built.decks.some((d, k) => [...d.legends, ...d.main].join() !== [...decks[players[k]!]!.legends, ...decks[players[k]!]!.main].join())) out.push(`${team}'s decks are not what this deck builder (version ${b.sealed!.builder}) builds`);
        else if (scores && (scores.main !== AVERAGE_TEAM_MAIN || built.scores.some((s, k) => s.join() !== scores.players[i * TEAM_PLAYERS + k]!.join()))) out.push(`${team}: the stored estimates are not the deck builder's scores`);
      }
    });
  }

  // ---- rounds, bracket and standings
  const rounds = Array.isArray(ev.rounds) ? ev.rounds : [];
  const bracket = Array.isArray(ev.bracket) ? ev.bracket : [];
  if (rounds.length !== cfg.rounds) out.push(`${rounds.length} Swiss rounds recorded, ${cfg.rounds} planned`);
  const cut = cutSize(cfg.top, teams.length);
  if ((bracket[0]?.matches.length ?? 0) * 2 !== cut) out.push(`its bracket is not the top ${cut} its config asks for`);
  if (sorted((ev.standings ?? []).map((s) => s.deck)) !== sorted(teams)) out.push('its standings do not list each team once');

  // ---- matches: three games each, with the right seeds and the captains' own picks
  const match = (m: MatchRec, base: number, where: string) => {
    if (!Object.hasOwn(b.teams, m.a) || (m.b !== null && !Object.hasOwn(b.teams, m.b))) return void out.push(`${where}: a side is not a team of the event`);
    if (m.b === null) return;
    const name = `${where}, ${m.a} vs ${m.b}`;
    if (m.games.length !== TEAM_PLAYERS) out.push(`${name}: ${m.games.length} games, a match has three`);
    if (!teamGames(b, m)) return void out.push(`${name}: its picks are not three pairs of different players`);
    if (JSON.stringify(m.pick) !== JSON.stringify(planTeams(b, m.a, m.b, base))) out.push(`${name}: its picks are not the captains' from the stored estimates`);
    const { first } = teamCoins(base);
    m.games.forEach((g, k) => {
      if (g.seed !== base + k) out.push(`${name}: game ${k + 1} has the seed ${g.seed}, not ${base + k}`);
      if (g.first !== first[k]) out.push(`${name}: game ${k + 1} was not started by the side its seed says`);
    });
    const won = (s: 0 | 1) => m.games.filter((g) => g.winner === s).length;
    if (m.score[0] !== won(0) || m.score[1] !== won(1)) out.push(`${name}: its score is not its games'`);
    const winner = won(0) > won(1) ? m.a : won(1) > won(0) ? m.b : hashBit(base, 17) ? m.a : m.b;
    if (m.winner !== winner) out.push(`${name}: its winner is not who won more games`);
  };
  rounds.forEach((r) => r.matches.forEach((m, k) => match(m, cfg.seed * 1_000_000 + r.round * 10_000 + k * 10, `round ${r.round}`)));
  bracket.forEach((r, i) => r.matches.forEach((m, k) => match(m, cfg.seed * 1_000_000 + 900_000 + i * 10_000 + k * 10, r.name)));
  return out;
}
