// Sealed events (docs/SEALED.md "Events"; ROADMAP3 MOD-6): Pre-Release, 6-Pack and Chroming Up, played by bots. Each player
// opens packs (src/lib/sealedPools.ts), the deck builder builds a deck (src/lib/sealedBuild.ts), and runTournament plays a
// plain Swiss event with them, with a top cut if one is asked for. Pure (Node and browser; no DOM). What such an event
// stores, and the light reading of it, are src/lib/sealedRecord.ts.
//
//   - A pool depends on the event's seed, the format and the player's name alone, so more players change no earlier pool.
//   - The decks depend on the pools alone (no game, no opponent), so all of them, Chroming Up's rebuilds too, are known
//     before round 1. A later pack is opened only when another Swiss round follows; the top cut plays the last deck.
//   - Same options, same code: the same event, game for game.
import { CARD_BY_ID } from '../engine/cards';
import { counts, validateDeck } from '../engine/deck';
import type { CardType, Color, DeckList } from '../engine/types';
import { PACK_CONTENTS } from '../content/sealed/packContents';
import { cutSize } from './eventFormats';
import { buildPool, buildVersion } from './sealedBuild';
import { chromingUpPool, openChromingUp, openKit, openSixPack, poolFingerprint, poolIds, type SealedPool } from './sealedPools';
import { blankEddiesFor, decksOf, playerName, readSealed, sealedEventName, sealedFormatOf, sealedProblems, sealedRun, type SealedBlock, type SealedEventFormat, type SealedPlayer, type SealedRun, type SealedSetup, type StoredList } from './sealedRecord';
import { runTournament, type BotLevel, type PlayGame, type RunOptions, type TourneyConfig, type TourneyEvent } from './tournament';

export * from './sealedRecord';

// ---------------------------------------------------------------- packs and decks

/** Everything a player opens in an event of so many Swiss rounds, as it grows: one pool per deck, the last one complete. */
export function openPools(format: SealedEventFormat, seed: number, name: string, rounds: number): { afterRound: number; pool: SealedPool }[] {
  if (format !== 'chroming-up') return [{ afterRound: 0, pool: format === 'prerelease' ? openKit(seed, name) : openSixPack(seed, name) }];
  const o = openChromingUp(seed, name);
  return [0, ...o.later.map((l) => l.afterRound).filter((r) => r < rounds)].map((afterRound) => ({ afterRound, pool: chromingUpPool(o, afterRound) }));
}

/** What `ids` has beyond `used`, copy by copy. */
function rest(ids: readonly string[], used: readonly string[]): string[] {
  const left = counts([...used]);
  return ids.filter((id) => {
    const n = left.get(id) ?? 0;
    if (n > 0) left.set(id, n - 1);
    return n <= 0;
  });
}
const isLegend = (id: string) => Object.hasOwn(CARD_BY_ID, id) && CARD_BY_ID[id]!.type === 'Legend';

/** A player's packs and decks: the last deck (the rest of the pool as its sideboard) and what the event's record keeps. */
export function buildPlayer(format: SealedEventFormat, seed: number, name: string, rounds: number): { deck: DeckList; player: SealedPlayer } {
  const stages = openPools(format, seed, name, rounds).map((s) => {
    const { deck, problems } = buildPool(s.pool, { name });
    // a pool no legal deck can be built from (thirty cards of three colors): never seen, and never played
    if (problems.length) throw new Error(`${name} cannot build a deck: ${problems.join(' ')}`);
    return { ...s, deck };
  });
  const last = stages[stages.length - 1]!;
  const legends = rest(poolIds(last.pool).filter(isLegend), last.deck.legends);
  const earlier = stages.slice(0, -1).map((s, i) => ({ until: stages[i + 1]!.afterRound, legends: s.deck.legends, main: s.deck.main }));
  return { deck: last.deck, player: { pool: poolFingerprint(last.pool), ...(legends.length ? { legends } : {}), ...(earlier.length ? { earlier } : {}) } };
}

/** A sealed event ready to be run: its decks, its config and what its games are played with. */
export interface PreparedSealed {
  decks: DeckList[];
  cfg: TourneyConfig;
  run: SealedRun;
}

/** Open every pool and build every deck. Throws when the options cannot be run (`sealedProblems` says why beforehand). */
export function prepareSealed(s: SealedSetup & { bot: BotLevel; seed: number; name?: string }): PreparedSealed {
  const problems = sealedProblems(s);
  if (problems.length) throw new Error(problems.join(' '));
  const built = Array.from({ length: s.players }, (_, i) => buildPlayer(s.format, s.seed, playerName(i), s.rounds));
  const decks = built.map((b) => b.deck);
  const blankEddies = blankEddiesFor(s.format);
  const block: SealedBlock = {
    contents: PACK_CONTENTS.version,
    builder: buildVersion(),
    ...(blankEddies ? { blankEddies } : {}),
    players: Object.fromEntries(built.map((b) => [b.deck.name, b.player])),
  };
  return {
    decks,
    cfg: { name: s.name ?? sealedEventName(s), rounds: s.rounds, top: s.top, bestOf: s.bestOf, bot: s.bot, seed: s.seed },
    run: sealedRun(s.format, block, Object.fromEntries(decks.map((d) => [d.name, d]))),
  };
}

/** Run a whole sealed event. */
export function runSealed(s: Parameters<typeof prepareSealed>[0], play: PlayGame, opts: Omit<RunOptions, 'setup' | 'playFormat' | 'sealed' | 'blankEddies' | 'deckFor'> = {}): Promise<TourneyEvent> {
  const p = prepareSealed(s);
  return runTournament(p.decks, p.cfg, play, { ...opts, ...p.run });
}

// ---------------------------------------------------------------- reading one back

/** A list in short: colors of the main deck, counts by type, average cost. */
export interface ListFacts {
  colors: Color[];
  cards: number;
  units: number;
  gear: number;
  programs: number;
  averageCost: number;
  legends: string[];
}
const COLORS: readonly Color[] = ['Red', 'Blue', 'Green', 'Yellow'];

export function listFacts(list: Pick<DeckList, 'legends' | 'main'>): ListFacts {
  const main = list.main.flatMap((id) => (Object.hasOwn(CARD_BY_ID, id) ? [CARD_BY_ID[id]!] : []));
  const type = (t: CardType) => main.filter((c) => c.type === t).length;
  return {
    colors: COLORS.filter((k) => main.some((c) => c.color === k)),
    cards: list.main.length,
    units: type('Unit'),
    gear: type('Gear'),
    programs: type('Program'),
    averageCost: main.length ? Math.round((10 * main.reduce((a, c) => a + (c.cost ?? 0), 0)) / main.length) / 10 : 0,
    legends: list.legends,
  };
}

/** The parts of a sealed event (recorded, saved or running) its packs are opened again from. */
type SealedEventLike = { decks: Record<string, StoredList>; config?: { seed?: unknown; rounds?: unknown } };

export const PACKS_OTHER_CONTENTS = 'They are not shown pack by pack: the site’s list of what packs hold has changed since this event, so opening them again would give other cards.';
export const PACKS_DIFFER = 'They are not shown pack by pack: opening the packs again does not give the cards this event stored.';

/** A player's packs, opened again from the event's seed and checked against its record, or why they are not shown. */
export function reopen(ev: SealedEventLike, name: string): { stages: { afterRound: number; pool: SealedPool }[]; why?: undefined } | { stages: null; why: string } {
  const format = sealedFormatOf(ev);
  const block = readSealed(ev);
  const p = block?.players[name];
  const { seed, rounds } = ev.config ?? {};
  if (!format || !block || !p || !Number.isSafeInteger(seed) || !Number.isInteger(rounds)) return { stages: null, why: PACKS_DIFFER };
  if (block.contents !== PACK_CONTENTS.version) return { stages: null, why: PACKS_OTHER_CONTENTS };
  const stages = openPools(format, seed as number, name, rounds as number);
  return poolFingerprint(stages[stages.length - 1]!.pool) === p.pool ? { stages } : { stages: null, why: PACKS_DIFFER };
}

/** Every card a player opened, by what the event stored: the last deck, its sideboard and the Legends left over. */
export const storedCards = (last: StoredList, p: SealedPlayer): string[] => [...last.legends, ...last.main, ...(last.sideboard ?? []), ...(p.legends ?? [])];

// ---------------------------------------------------------------- checks (check:data)

const CONFIG_KEYS: readonly string[] = ['name', 'rounds', 'top', 'bestOf', 'bot', 'seed'];
const sorted = (xs: readonly string[]) => [...xs].sort().join();

/** What is wrong with a recorded event's sealed block, or with the lack of one; empty for a constructed event without it. */
export function sealedEventProblems(e: object): string[] {
  const ev = e as Partial<TourneyEvent> & { sealed?: unknown };
  const format = sealedFormatOf(ev);
  const manifest = ev.manifest as { playFormat?: unknown } | undefined;
  const out: string[] = [];
  if (manifest && typeof manifest === 'object' && manifest.playFormat !== undefined && manifest.playFormat !== ev.playFormat)
    out.push(`its manifest names the format ${JSON.stringify(manifest.playFormat)}, the event ${JSON.stringify(ev.playFormat) ?? 'none'}`);
  if (!format) return ev.sealed === undefined ? out : [...out, 'it carries a sealed block, but it is not a sealed event (playFormat)'];
  if (ev.sealed === undefined) return [...out, `a ${format} event without its sealed block`];
  if (!manifest || manifest.playFormat !== format) out.push(`its manifest does not name the format ${format}`);
  if (ev.setup !== undefined || ev.custom !== undefined || (ev as { played?: unknown }).played !== undefined) out.push('a sealed event is plain Swiss: it has no setup, custom flag or people');
  const decks = (ev.decks ?? {}) as Record<string, StoredList>;
  const names = Object.keys(decks);
  if (names.some((n, i) => n !== playerName(i))) out.push(`its players are not Player 1 to Player ${names.length}`);
  const cfg = ev.config as (TourneyConfig & Record<string, unknown>) | undefined;
  if (!cfg || typeof cfg !== 'object') return [...out, 'a sealed event without its config'];
  const extra = Object.keys(cfg).filter((k) => !CONFIG_KEYS.includes(k));
  if (extra.length) out.push(`its config has ${extra.join(', ')}`);
  out.push(...sealedProblems({ format, players: names.length, rounds: cfg.rounds, top: cfg.top, bestOf: cfg.bestOf as 1 | 3 }).map((p) => `config: ${p}`));
  if (!Number.isSafeInteger(cfg.seed)) out.push('its config has no whole-number seed');
  const block = readSealed(ev);
  if (!block) return [...out, 'its sealed block does not read (one pool a player, the format’s blank-Eddie rule, earlier decks in order)'];

  // every match is between its players, and no more rounds than planned
  const rounds = Array.isArray(ev.rounds) ? ev.rounds : [];
  const bracket = Array.isArray(ev.bracket) ? ev.bracket : [];
  if (rounds.length !== cfg.rounds) out.push(`${rounds.length} Swiss rounds recorded, ${cfg.rounds} planned`);
  const cut = cutSize(cfg.top, names.length);
  if ((bracket[0]?.matches.length ?? 0) * 2 !== cut) out.push(`its bracket is not the top ${cut || 0} its config asks for`);
  const strangers = [...rounds, ...bracket].flatMap((r) => r.matches).flatMap((m) => [m.a, ...(m.b === null ? [] : [m.b])]).filter((n) => !Object.hasOwn(decks, n));
  if (strangers.length) out.push(`matches name players without a deck: ${[...new Set(strangers)].join(', ')}`);
  const ranked = (ev.standings ?? []).map((s) => s.deck);
  if (sorted(ranked) !== sorted(names)) out.push('its standings do not list each player once');

  for (const name of names) {
    const last = decks[name]!;
    const p = block.players[name]!;
    const opened = reopen(ev as SealedEventLike, name);
    const all = storedCards(last, p);
    if (opened.stages === null) {
      // packs of another contents version: the stored cards are all there is to check against
      if (block.contents === PACK_CONTENTS.version) out.push(`${name}: its packs do not open to the stored pool`);
    } else {
      if (sorted(poolIds(opened.stages[opened.stages.length - 1]!.pool)) !== sorted(all)) out.push(`${name}: its deck, sideboard and left-over Legends are not the cards it opened`);
      const until = (p.earlier ?? []).map((x) => x.until);
      if (until.join() !== opened.stages.slice(1).map((s) => s.afterRound).join()) out.push(`${name}: earlier decks until round ${until.join(', ') || 'none'}, packs opened after round ${opened.stages.slice(1).map((s) => s.afterRound).join(', ') || 'none'}`);
    }
    decksOf(last, p).forEach(({ afterRound, list }, i, lists) => {
      const deck: DeckList = { name, legends: [...list.legends], main: [...list.main], sideboard: i === lists.length - 1 ? [...(last.sideboard ?? [])] : [] };
      const pool = opened.stages?.find((s) => s.afterRound === afterRound)?.pool;
      const where = afterRound ? `${name}'s deck after round ${afterRound}` : `${name}'s deck`;
      for (const why of validateDeck(deck, format, pool ? poolIds(pool) : all)) out.push(`${where}: ${why}`);
      const built = pool && block.builder === buildVersion() ? buildPool(pool).deck : null;
      if (built && [...built.legends, ...built.main].join() !== [...list.legends, ...list.main].join())
        out.push(`${where} is not what this deck builder (version ${block.builder}) builds (raise BUILD_RULES in src/lib/sealedBuild.ts when it changes)`);
    });
  }
  return out;
}
