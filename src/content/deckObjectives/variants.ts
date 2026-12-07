// Deck objectives for the variants of a library list in data/decks/custom/: the list with one change measured on held-out
// games, kept as a copy so its parent (a meta deck the tuning tools play against) does not move. Agent-written drafts
// read off the list and the cards' texts (`source: 'list'`) until the owner checks them.
import type { ObjectiveTable } from './vocabulary';

export const VARIANT_OBJECTIVES: ObjectiveTable = {
  'rrg-dexter-midrange-maxtac.txt': {
    listId: 'dd5d8f2d6ae28de9',
    objective:
      'Red/Green Arasaka midrange: a Unit costing 4 every turn from your second, Red removal for the blockers, then 10-power attacks that steal two Gigs; MaxTac AV adds an 8-power Unit at 5 that may swap a friendly Gig with a rival Gig.',
    plan: [
      {
        phase: 'early',
        text: 'Sell and Call on your first turn, then 6th Street Recruits or Pepe Najarro: Working Doubles (6 power) or Meredith Stout: Stone Cold Corpo (a 5-power Blocker) at 4. Field Operator draws 1 if your Street Cred is an even number. Industrial Assembly increases a Gig by up to 4 and draws 1 if you control a Gig with 8+ value; Peace Offering may set a Gig’s value to the value of another Gig, then draws 1 if you control a value-pair.',
      },
      {
        phase: 'mid',
        text: 'Attack the Gig area with the 6-power Units when the swing back is safe. Clear blockers with Bonnie and Clyde (a rival Unit with power 4 or less, two if a rival controls at least 2 Gigs more than you), Carnage at the Colosseum (a rival Unit with less power than a friendly Unit; 1 €$ cheaper for each friendly Gig with 8+ value) or Gunpoint Diplomacy (a friendly Unit has +3 power this turn and its next attack this turn may attack ready Units; if you have less Street Cred than a rival, they choose one of the two). MaxTac AV at 5 is 8 power and may swap a friendly Gig with a rival Gig when played.',
      },
      {
        phase: 'closing',
        text: 'Steal two Gigs at a time with 10 power: Animals Wrecker on its own, or with Saburo face-up Yorinobu Arasaka: Steel Dragon (who may play a Unit with cost 4 or less from your hand or trash for free) and a Go Solo Adam Smasher: Ender of Legends (who defeats a rival Unit). When Pepe Najarro attacks and you control a value-pair of Gigs, he readies up to 2 MERC Legends in your Legends area; here that is Adam Smasher.',
      },
    ],
    keyCards: [
      { id: 'saburo_arasaka_stubborn_patriarch', role: 'Legend: friendly ARASAKA Units have +1 power while attacking, so the 9-power Yorinobu and Adam Smasher steal two Gigs.' },
      { id: 'adam_smasher_ender_of_legends', role: 'Legend: Go Solo for 9; when played, defeats a rival Unit, and attacks the same turn.' },
      { id: 'yorinobu_arasaka_steel_dragon', role: 'Plays a Unit with cost 4 or less from your hand or trash for free; draws 1 the first time an ARASAKA Unit is defeated each turn.' },
      { id: 'animals_wrecker', role: '10 power for 6: a two-Gig steal with no help.' },
      { id: 'maxtac_av', role: 'The one card changed from the meta list: 8 power for 5, and may swap a friendly Gig with a rival Gig when played.' },
      { id: 'carnage_at_the_colosseum', role: 'Defeats a rival Unit with less power than a friendly Unit; 1 €$ cheaper for each friendly Gig with 8+ value, to a minimum of 1.' },
    ],
    signals: [
      { text: 'a 4-cost Unit played on curve in round 2', terms: ['unit-on-curve', 'round'] },
      { text: 'first Gig stolen by round 3', terms: ['first-steal', 'round'] },
      { text: 'a 10-power attack (two-Gig steal) by round 6', terms: ['ten-power', 'double-steal', 'round'] },
      { text: 'Gig lead held entering round 5', terms: ['gig-lead', 'round'] },
    ],
    risks: [
      'Meredith Stout: Stone Cold Corpo is the list’s only Blocker, and it now has two of them, not three.',
      'Saburo boosts only ARASAKA Units (Yorinobu, Adam Smasher, Field Operator); MaxTac AV, the 6-power Units and Animals Wrecker get nothing from him.',
      'The change is measured, not certain: +2.0 points (95% +1.01 to +2.96) over 4,480 fresh paired Hard games on SIM_VERSION 13, just clear of the 1-point bar set before the games; the forge’s own staged rule could not tell it from no change.',
      'Against BBG Cunningham Econ, YYB Rogue Gear and the V / Jackie / Padre list of the common-trio field the change showed nothing (+0.3, 0.0 and −0.3 points over 320 paired games each); the per-opponent figures did not differ by more than chance.',
    ],
    source: 'list',
    status: 'draft',
  },
};
