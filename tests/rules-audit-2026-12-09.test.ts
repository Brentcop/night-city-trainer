// Card rulings found by the 2026-12-09 card audit (scripts against card text and the Comprehensive Rules). Each test
// failed before its fix. Rule ids are the Comprehensive Rules'; the FAQ id is the official Rules FAQ item.
import { describe, expect, it } from 'vitest';
import { equip, playCard, scene, spawn } from './faq/faq-helpers';
import type { PlayerId } from '../src/engine/types';

describe('effects that play or spend cards finish before the triggers they cause (10.2.3, 10.14)', () => {
  it('We Gotta Live Together: the first Unit\'s {Play} waits until the second Unit is played', async () => {
    const handAtSecondPick: number[] = [];
    const s = scene({
      hooks: [
        (d, g) => {
          if (d.tag === 'playFree') handAtSecondPick.push(g.P(0).hand.length);
          return undefined;
        },
        null,
      ],
    });
    const { g } = s;
    spawn(g, 0, 'delamain_rideshare_ai', 'trash'); // {Play} Draw 2
    spawn(g, 0, 'delamain_rideshare_ai', 'trash');
    await playCard(g, 0, 'we_gotta_live_together');
    // both picks were made with an empty hand: no {Play} had resolved in between
    expect(handAtSecondPick).toEqual([0, 0]);
    expect(g.P(0).field.length).toBe(2);
    expect(g.P(0).hand.length).toBe(4);
  });

  it('(Don\'t Fear) The Reaper: the rival\'s "when spent" triggers wait until the defeat is chosen', async () => {
    let rivalHandAtDefeat = -1;
    const s = scene({
      hooks: [
        (d, g) => {
          if (d.tag !== 'defeat') return undefined;
          rivalHandAtDefeat = g.P(1).hand.length;
          return d.options.length - 1; // the Unit without the Netdriver
        },
        null,
      ],
    });
    const { g } = s;
    const x = spawn(g, 1, 'psycho_squad', 'field');
    equip(g, 1, 'netwatch_netdriver', x); // when this Unit is spent, draw 1
    spawn(g, 1, 'psycho_squad', 'field');
    await playCard(g, 0, 'don_t_fear_the_reaper');
    expect(rivalHandAtDefeat).toBe(0);
    expect(g.P(1).hand.length).toBe(1);
  });

  it('The Relic: the host is bottom-decked before the played Unit\'s {Play} resolves (11.23.3)', async () => {
    let hostZoneAtPlay = '';
    let played = -1;
    const s = scene({
      hooks: [
        (d, g) => {
          if (d.source === played) hostZoneAtPlay = g.c(host.uid).zone;
          return undefined;
        },
        null,
      ],
    });
    const { g } = s;
    const host = spawn(g, 0, 'psycho_squad', 'field');
    equip(g, 0, 'the_relic_experimental_biochip', host);
    spawn(g, 0, 'psycho_squad', 'field'); // a friendly Unit for the Jonin's +2
    played = spawn(g, 0, 'japantown_jonin', 'trash').uid; // {Play} give a friendly Unit +2 power this turn
    await g.defeat(host.uid);
    await g.resolvePending();
    expect(g.c(played).zone).toBe('field');
    expect(hostZoneAtPlay).toBe('deck');
  });
});

describe('a pending effect resolves after its source leaves play (10.15)', () => {
  it('Alt Cunningham: Mother of Daemons still draws when she is gone before the trigger resolves', async () => {
    const { g } = scene();
    const alt = spawn(g, 0, 'alt_cunningham_mother_of_daemons', 'field');
    const x = spawn(g, 0, 'psycho_squad', 'field');
    equip(g, 0, 'mantis_blades', x);
    g.spend(x.uid, 'effect');
    g.move(alt.uid, 'trash');
    await g.resolvePending();
    expect(g.P(0).hand.length).toBe(1);
  });
});

describe('optional costs with no target (10.6.2, FAQ ae31fcd3 by analogy)', () => {
  it('Maman Brigitte offers the 2-Program discard when the rival has no unequipped Unit', async () => {
    const s = scene();
    const { g } = s;
    const p1 = spawn(g, 0, 'take_control', 'hand');
    const p2 = spawn(g, 0, 'take_control', 'hand');
    const u = spawn(g, 1, 'psycho_squad', 'field');
    equip(g, 1, 'mantis_blades', u); // equipped: not a legal target
    await playCard(g, 0, 'maman_brigitte_spirit_of_death');
    expect(s.asked(0, (d) => d.tag === 'discardFor').length).toBe(1);
    expect(g.c(p1.uid).zone).toBe('trash');
    expect(g.c(p2.uid).zone).toBe('trash');
    expect(g.c(u.uid).zone).toBe('field');
  });
});

describe('bottom-decking several cards at once randomizes them together (11.15.1.3)', () => {
  it('Towerfall: the 0-power rival Units do not always reach the bottom in field order', async () => {
    const orders = new Set<string>();
    for (let seed = 1; seed <= 16; seed++) {
      const { g } = scene({ seed, hooks: [(d) => (d.tag === 'mode' ? 1 : undefined), null] });
      const rival: PlayerId = 1;
      const a = spawn(g, rival, 'delamain_rideshare_ai', 'field'); // power 0
      const b = spawn(g, rival, 'tyger_s_whisper', 'field'); // power 0
      await playCard(g, 0, 'towerfall');
      const deck = g.P(rival).deck;
      const bottom = deck.slice(-2);
      expect(new Set(bottom)).toEqual(new Set([a.uid, b.uid]));
      orders.add(bottom.join(','));
    }
    expect(orders.size).toBe(2);
  });
});
