// Whole events of real Easy games, pinned from the code before team events (MOD-7; commit e61a3a8): a constructed event and
// one of each sealed format come out byte for byte as they did, the clock's fields and the data versions blanked. A
// `SIM_VERSION` bump or a change of the sealed weights moves them; re-take them only from code before another change.
// Re-taken 2026-12-09 for SIM_VERSION 14 (Hard's CPF settings): Easy plays every game as before, and with the events'
// simVersion fields set back to 13 each pin is the version-13 one (bba55506…, 2a2da47e…, fa430199…, 79054635…).
// Re-taken 2026-12-14 for SIM_VERSION 15 (Hard's modeFix): Easy plays every game as before, and with SIM_VERSION set back
// to 14 each pin is the version-14 one (91c59284…, 4a5134fb…, 3c74a635…, a2dd0dc2…).
// Re-taken 2026-12-15 for SIM_VERSION 16 (Hard's D6W3): Easy plays every game as before, and with SIM_VERSION set back to
// 15 and Hard's v15 settings each pin is the version-15 one (1b457408…, 56011ee4…, cfd460bf…, a8ec337f…).
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { Game } from '../src/engine/engine';
import { runSealed, sealedDefaults, SEALED_EVENT_FORMATS } from '../src/lib/sealedEvent';
import { makeBot, runTournament, type GameJob, type GameRec, type TourneyEvent } from '../src/lib/tournament';

async function play(j: GameJob): Promise<GameRec> {
  const s = await Game.create([j.a, j.b], [makeBot(j.bot, j.seed), makeBot(j.bot, j.seed + 7777)], { seed: j.seed, first: j.first, log: false, blankEddies: j.blankEddies }).run();
  return { seed: j.seed, first: j.first, winner: s.winner ?? 'tie', turns: s.turn, reason: s.winReason ?? '' };
}
/** The event's bytes (and the jobs it was played with), without what the clock and the data files put in it. */
function pin(ev: TourneyEvent, jobs: GameJob[]): string {
  const x = JSON.parse(JSON.stringify(ev)) as TourneyEvent;
  x.date = '';
  Object.assign(x.manifest!, { createdAt: '', runId: '', cardDataVersion: '', rulesVersion: null, faqVersion: null, errataVersion: null });
  return crypto.createHash('sha256').update(JSON.stringify([x, [...jobs].sort((a, b) => a.seed - b.seed)])).digest('hex').slice(0, 16);
}
const noting = () => {
  const jobs: GameJob[] = [];
  return { jobs, play: (j: GameJob) => (jobs.push(j), play(j)) };
};

describe('events are what they were before team events', () => {
  it('a constructed event (four decks of archived event 1)', async () => {
    const e = JSON.parse(fs.readFileSync(path.resolve(__dirname, '../data/events/archive/event-1.json'), 'utf8')) as TourneyEvent;
    const decks = Object.entries(e.decks).slice(0, 4).map(([name, d]) => ({ name, legends: d.legends, main: d.main, sideboard: [] }));
    const n = noting();
    const ev = await runTournament(decks, { name: 'pin', rounds: 2, top: 2, bestOf: 3, bot: 'easy', seed: 7 }, n.play, { id: 7 });
    expect(pin(ev, n.jobs)).toBe('9004ca2d2a9eb395');
  });
  it('each sealed format', async () => {
    const pins: string[] = [];
    for (const f of SEALED_EVENT_FORMATS) {
      const n = noting();
      const ev = await runSealed({ ...sealedDefaults(f), players: 5, rounds: 3, bestOf: 1, top: 2, seed: 900, bot: 'easy' }, n.play, { id: 900 });
      pins.push(pin(ev, n.jobs));
    }
    expect(pins).toEqual(['17c49b7aa8444ec0', '705d9c304bb5d534', 'a6a8900ff5ffb89a']);
  });
});
