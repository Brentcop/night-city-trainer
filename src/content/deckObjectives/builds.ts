// Deck objectives for the ready-to-register tournament builds in the active library (data/decks/custom/<deck>-eor.txt,
// scripts/eor-build.ts): the parent's main deck with a 7-card sideboard, so each note is the parent's plan plus what the
// matchup runs found between games. Agent-written drafts (`source: 'parent'`) until the owner checks them.
import type { ObjectiveTable } from './vocabulary';

export const BUILD_OBJECTIVES: ObjectiveTable = {
  'import-collectors-campus-friendly-2-smasher-v-saburo-rrg-eor.txt': {
    listId: 'c3305790a4c49adf',
    objective: 'Red/Green Arasaka curve: a 4-cost Unit every turn, removal for blockers, then Yorinobu Arasaka: Steel Dragon and a Go Solo Adam Smasher: Ender of Legends attacking for 10 with Saburo face-up, registered with a sideboard chosen by matchup runs.',
    plan: [
      {
        phase: 'early',
        text: 'Sell and Call on turn one, then 6th Street Recruits, Pepe Najarro: Working Doubles or Meredith Stout: Stone Cold Corpo at 4. Industrial Assembly raises a Gig by up to 4 and draws 1 if you control a Gig with 8+ value; Peace Offering sets a Gig to another Gig’s value and draws 1 with a value-pair, which also lets Pepe Najarro ready Adam Smasher when he attacks.',
      },
      {
        phase: 'mid',
        text: 'Clear blockers with Bonnie and Clyde (a rival Unit with power 4 or less), Memory Relapse (spend a rival Unit; it can’t ready until your next turn) and Carnage at the Colosseum (a rival Unit with less power than a friendly Unit, 1 €$ cheaper per friendly 8+ Gig). V: Streetkid’s Call trashes 3 and returns a BRAINDANCE Program (these three) from your trash to your hand.',
      },
      {
        phase: 'closing',
        text: 'With Saburo face-up, Yorinobu (who plays a Unit costing 4 or less from your hand or trash for free) and a Go Solo Adam Smasher (who defeats a rival Unit) attack for 10, and Animals Wrecker is 10 on its own: each steals two Gigs. MaxTac AV may swap a friendly Gig with a rival Gig.',
      },
      {
        phase: 'closing',
        text: 'Between games, by the Hard bot’s matchup runs: against the Green/Red Padre lists (tested on Showdown Nov 29: Dexter / Jackie / Padre) bring in the third MaxTac AV for a 6th Street Recruits, the one swap adopted; against Jackie / Alt / Hanako (BBG) a MaxTac AV for a Mantis Blades looked better but could not be told from no change; against RRG Dexter Midrange and Smasher / River / Viktor (RYY) no swap helped, so keep the main deck. The figures are in the tournament plan.',
      },
    ],
    keyCards: [
      { id: 'saburo_arasaka_stubborn_patriarch', role: 'Legend: friendly ARASAKA Units have +1 power while attacking, so Yorinobu and a Go Solo Adam Smasher steal two.' },
      { id: 'adam_smasher_ender_of_legends', role: 'Legend: Go Solo for 9 defeats a rival Unit and attacks at once.' },
      { id: 'v_streetkid', role: 'Legend: Call trashes 3 and returns Bonnie and Clyde, Memory Relapse or Carnage at the Colosseum.' },
      { id: 'yorinobu_arasaka_steel_dragon', role: 'Plays a Unit costing 4 or less from hand or trash for free; 10 power attacking with Saburo.' },
      { id: 'animals_wrecker', role: '10 power for 6: a double steal with no help.' },
      { id: 'maxtac_av', role: 'Swaps a friendly Gig with a rival Gig; the third copy is the sideboard’s card against Padre lists.' },
    ],
    signals: [
      { text: 'A 4-cost Unit on curve by round 2', terms: ['unit-on-curve', 'round'] },
      { text: 'Saburo face-up before the first Yorinobu or Adam Smasher attack', terms: ['legend-face-up'] },
      { text: 'A two-Gig steal by round 6', terms: ['double-steal', 'ten-power', 'round'] },
      { text: 'Gig lead held entering round 5', terms: ['gig-lead', 'round'] },
    ],
    risks: [
      'Saburo only boosts ARASAKA Units (Yorinobu and Adam Smasher); the 4-cost Units stay at 5 or 6 power.',
      'Before sideboarding, the Showdown Nov 29 Dexter / Jackie / Padre (RGG) list was the closest of the matchups tested with the Hard bot: about even.',
      'The other six sideboard cards are the player’s own (Nadia: Fighting Through Grief, Detonate, Valentino Street Racer, Riot Shield): none of them gained in the four matchups tested with the Hard bot, and one Riot Shield, the card that tested worst, gave way to the MaxTac AV.',
    ],
    source: 'parent',
    status: 'draft',
    basedOn: ['import-collectors-campus-friendly-2-smasher-v-saburo-rrg.txt'],
  },
};
