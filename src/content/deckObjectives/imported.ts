// Deck objectives for library decks imported from shared links (scripts/import-links.ts, docs/DECK_IMPORT.md): decks
// other players built and shared on choom.gg or cyberpunk-tcg-sim.online, whose header's Origin starts "Imported from".
// Every entry below is an agent-written draft the owner asked for (the first 18 on 2026-11-16, the 44 placeholders
// replaced on 2026-12-07): each is read off its list (Legends, curve, card text and scripts) with the synergy packages
// it is built around, and has not been checked by the owner.
// To correct one, edit it and set `status: 'owner'`. A deck the import step adds later still gets one line above the
// marker, `'<file>': importedPlaceholder('<listId>', [<the three Legends>]),`: a `needs-owner` placeholder tied to the
// list, so the test suite passes, until its note is written.
import type { DeckObjective, ObjectiveTable } from './vocabulary';

/**
 * The placeholder note of an imported deck, the one definition of its words: tied to the list, the Legends as its key
 * cards, two plan lines and two signals for the owner to replace. A fresh object on every call.
 */
export function importedPlaceholder(listId: string, legends: readonly string[]): DeckObjective {
  return {
    listId,
    objective: 'Placeholder: an imported deck; the owner writes its note.',
    plan: [
      { phase: 'early', text: 'Placeholder: to be written by the owner.' },
      { phase: 'closing', text: 'Placeholder: to be written by the owner.' },
    ],
    keyCards: [...new Set(legends)].map((id) => ({ id, role: 'Legend.' })),
    signals: [
      { text: 'A Unit on curve by round 2', terms: ['unit-on-curve', 'round'] },
      { text: 'The first Gig stolen by round 4', terms: ['first-steal', 'round'] },
    ],
    risks: [],
    source: 'list',
    status: 'needs-owner',
    placeholder: true,
  };
}

export const IMPORTED_OBJECTIVES: ObjectiveTable = {
  'import-discord-5k-1-smasher-river-reyes-ryy.txt': {
    listId: 'b304c27396a06e82',
    objective: 'Red/Yellow Gear midrange: cheap Gear on cheap bodies, blocks turned into removal by Safety Override, and Johnny Silverhand: Never Stop Fighting and a geared Adam Smasher: Ender of Legends to close.',
    plan: [
      { phase: 'early', text: 'Sell and Call on turn one. Equip Secondhand Bombus, Sketchy Ripper and Dexter DeShawn: One Last Chance with the 1- and 2-cost Gear (Mantis Blades, Satori: Sword of Saburo, Zetatech Faceplate, Adrenaline Converter); Sketchy Ripper digs a Gear out of the top three cards each time it attacks. Once River Ward is face-up, River’s Quick Spend plays such a Gear for free, even during the rival’s attack.' },
      { phase: 'mid', text: 'Block with Meredith Stout (5 power, 7 against a Legend), Secondhand Bombus or a Unit carrying Mandibular Upgrade, then arm Safety Override on the blocker: if it loses the fight, the attacker is defeated too. If a Call during that attack turns up Muamar Reyes, his Call also keeps the blocker from being defeated.' },
      { phase: 'mid', text: 'Royce: Don’t Call Me Simon defeats a rival Unit of 2 power or less (3 with more Street Cred); Live with the Aftermath makes each player defeat one of their Units, so give up a Bombus when the rival has only one. Keep an even and an odd Gig (Dexter and Zetatech Faceplate adjust one by up to 1, Muamar’s Spend by exactly 1) so Bootleg Black Sapphire Show draws 2 besides making an Eddie.' },
      { phase: 'closing', text: 'Johnny Silverhand readies after the first fight he wins each turn, so he attacks a spent Unit and then the Gig area; he wins every fight against a CORPO Unit. Adam Smasher Goes Solo for 9, defeats a rival Unit and attacks at once, keeping Gear equipped while he was a face-up Legend: with Mantis Blades or Satori he steals two.' },
    ],
    keyCards: [
      { id: 'river_ward_detective_on_the_hunt', role: 'Legend: Quick Spend plays a Gear costing 2 or less from hand for free.' },
      { id: 'muamar_reyes_el_capitan', role: 'Legend: Call keeps a friendly Unit from being defeated in a fight this turn, or draws; Spend adjusts a Gig by 1.' },
      { id: 'safety_override', role: 'Quick: the next time a friendly Unit loses a fight this turn, the rival Unit it fought is defeated.' },
      { id: 'secondhand_bombus', role: 'A 2-cost 0-power Blocker: the body to block with, or to give up to Live with the Aftermath.' },
      { id: 'johnny_silverhand_never_stop_fighting', role: '8 power for 6: readies after his first won fight each turn.' },
      { id: 'adam_smasher_ender_of_legends', role: 'Legend: Go Solo for 9 defeats a rival Unit and attacks at once, with the Gear he carried as a Legend.' },
    ],
    signals: [
      { text: 'Two Units or Legends with Gear equipped by round 3', terms: ['gear-equipped', 'round'] },
      { text: 'First Gig stolen by round 3', terms: ['first-steal', 'round'] },
      { text: 'A rival Unit defeated by Safety Override, Royce or Live with the Aftermath by round 4', terms: ['removal', 'round'] },
      { text: 'Adam Smasher Goes Solo and attacks at 10+ power by round 6', terms: ['go-solo', 'ten-power', 'round'] },
    ],
    risks: [
      'Five of the 16 Units have 0 power (Secondhand Bombus, Sketchy Ripper) and steal nothing until they carry Gear.',
      'Double steals come from Gear on the 8- and 9-power bodies (one Rockn’ Rockerboy, three Johnny Silverhand, Adam Smasher); smaller Units need two Gear to reach 10, and the single Gorilla Arms is the only other extra steal.',
      'Live with the Aftermath costs you a Unit too: with no cheap body on the field it takes one of your attackers.',
    ],
    source: 'list',
    status: 'draft',
    synergies: ['block-punish', 'gear-equipped', 'gig-spread'],
  },

  'import-discord-5k-2-jackie-alt-hanako-bbg.txt': {
    listId: 'ea9c3ecbf1a7f9de',
    objective: 'Blue/Green control: lower your own Gigs to 1 so the Programs draw, dig and cost less, bottom-deck or lock down every rival Unit, and win by stealing a Gig at a time with Pepe Najarro and the small Units once the rival’s board is empty.',
    plan: [
      { phase: 'early', text: 'Sell and Call on turn one, and roll your d4 in among the first dice. Trust No One lowers a Gig by up to 3 and draws if you then hold a Gig at 1; Jackie Welles: Pour One Out For Me lowers a friendly Gig by up to 2 on your first Blue Unit each turn (Jacked-In Voodoo Boy, Maman Brigitte) and draws if it lands on 1. Floor It (three copies) and Three Mouths, One Desire keep the cards coming.' },
      { phase: 'mid', text: 'Two Gigs at 1 are min Gigs and a value-pair at once: Hanako Arasaka: Daughter of the Emperor draws 1 more each turn, and Alt Cunningham: Soulkiller Architect’s Spend takes 1 €$ per min Gig off your next Program. Peace Offering copies a Gig’s value to make the pair; Pepe Najarro attacking with a pair readies Jackie and Alt, so Alt can Spend twice in a turn.' },
      { phase: 'mid', text: 'Answer threats one at a time: Pyramid Song (both modes while your d4 shows 1: a Unit of 4 power or less), Les Élémens (the lowest-power Unit), Maman Brigitte (discard 2 Programs: any unequipped Unit). Save Towerfall for a turn your Street Cred is below the rival’s: both modes bottom-deck every rival Unit of 5 power or less, and a Floor It first brings a 6 into range.' },
      { phase: 'closing', text: 'Chrome Reverie and Nocturne OP55 N1 stop a Unit from attacking until your next turn, Take Control makes an attacker steal one fewer Gig, and Riot Shield makes a Blocker. Each of your Units steals one Gig (Jacked-In Voodoo Boy only on a turn you played a Program), so attack once the rival’s field is clear.' },
    ],
    keyCards: [
      { id: 'alt_cunningham_soulkiller_architect', role: 'Legend: Spend takes 1 €$ off the next Program per min Gig, or replays a Program from the trash and bottom-decks it.' },
      { id: 'hanako_arasaka_daughter_of_the_emperor', role: 'Legend: draws 1 per friendly value-pair at the start of your turn; Spend swaps a friendly Gig with a rival Gig.' },
      { id: 'trust_no_one', role: '1 €$: lowers a Gig by up to 3, then draws if you hold a Gig at 1.' },
      { id: 'towerfall', role: 'With less Street Cred than the rival, bottom-decks every rival Unit of 5 power or less.' },
      { id: 'maman_brigitte_spirit_of_death', role: 'Discard 2 Programs as she enters to bottom-deck a rival unequipped Unit of any power.' },
      { id: 'pepe_najarro_working_doubles', role: '6 power for 4, the strongest attacker; with a value-pair it readies Jackie and Alt.' },
    ],
    signals: [
      { text: 'A Gig at 1 by round 2', terms: ['min-gig', 'round'] },
      { text: 'Three or more extra cards drawn by round 4', terms: ['cards-drawn', 'round'] },
      { text: 'Three rival Units removed by card effects by round 6', terms: ['removal', 'round'] },
      { text: 'A Gig lead by round 7', terms: ['gig-lead', 'round'] },
    ],
    risks: [
      'No Unit has more than 6 power, so every attack steals one Gig: the rival’s board must stay clear for several turns, and three of the ten Units are 2-power Voodoo Boys.',
      'A big equipped Unit beside a smaller one is hard to remove: Les Élémens takes the lowest-power Unit, Maman Brigitte only unequipped ones, and Pyramid Song and Towerfall reach only 4 and 5 power.',
      'Hanako’s swap gives you the rival’s higher Gig, which can lift your Street Cred above theirs and leave Towerfall with one mode.',
    ],
    source: 'list',
    status: 'draft',
    synergies: ['min-gig', 'program-fuel', 'low-cred'],
  },

  'import-discord-5k-3-smasher-river-viktor-ryy.txt': {
    listId: '7d4d4fa3bc95f94d',
    objective: 'Red/Yellow Gear midrange with removal: cheap Gear found by Viktor Vektor: Sit Down and Relax and played free by River Ward, Blockers and Safety Override on defence, and 8-power Units and a geared Adam Smasher: Ender of Legends to win.',
    plan: [
      { phase: 'early', text: 'Call on turn one: if Viktor Vektor turns up, his Call adds up to two Gear costing 2 or less from your top five (16 of your 40 cards qualify). Equip Secondhand Bombus, Sketchy Ripper and Dexter DeShawn: One Last Chance with Mantis Blades, Satori: Sword of Saburo, Zetatech Faceplate or Adrenaline Converter; River Ward’s Quick Spend plays one for free, even during the rival’s attack.' },
      { phase: 'mid', text: 'Arasaka Emergency Radioport looks at a face-down Legend each time its holder is spent: if it is Adam Smasher and you have not Called this turn, Call him for free; if not, you know what your next Call turns up. Meredith Stout blocks at 5 (7 against a Legend), Safety Override defeats the attacker when your blocker loses, and MaxTac Suppression Team stops rival Units attacking the turn they are played.' },
      { phase: 'mid', text: 'Royce: Don’t Call Me Simon defeats a small Unit, Heywood Ripperdoc (8 power) may defeat a Gear as it enters, and Live with the Aftermath makes each player defeat one of their Units (yours a 0-power body). Shattered Memories refills both hands to five when yours is nearly empty; Bootleg Black Sapphire Show makes an Eddie and draws 2 while you hold an even and an odd Gig.' },
      { phase: 'closing', text: 'Johnny Silverhand: Never Stop Fighting readies after the first fight he wins each turn and attacks again. Adam Smasher Goes Solo for 9, defeats a Unit and attacks: a +2 Gear equipped while he was face-up, or a free one from River after he lands, makes him a double steal; Gorilla Arms takes one more Gig on its holder’s first steal each turn, one whose value none of your Gigs shows.' },
    ],
    keyCards: [
      { id: 'viktor_vektor_sit_down_and_relax', role: 'Legend: Call adds up to two Gear costing 2 or less from the top five cards.' },
      { id: 'river_ward_detective_on_the_hunt', role: 'Legend: Quick Spend plays a Gear costing 2 or less from hand for free.' },
      { id: 'arasaka_emergency_radioport', role: 'When its Unit or Legend is spent, look at a face-down Legend; if it is Adam Smasher, Call him for free.' },
      { id: 'heywood_ripperdoc', role: '8 power for 6 that defeats a Gear as it enters.' },
      { id: 'johnny_silverhand_never_stop_fighting', role: '8 power for 6: readies after his first won fight each turn and wins every fight against a CORPO Unit.' },
      { id: 'adam_smasher_ender_of_legends', role: 'Legend: Go Solo for 9 defeats a rival Unit and attacks at once.' },
    ],
    signals: [
      { text: 'Two Units or Legends with Gear equipped by round 3', terms: ['gear-equipped', 'round'] },
      { text: 'Adam Smasher face-up by round 4', terms: ['legend-face-up', 'round'] },
      { text: 'Two rival Units removed by card effects by round 5', terms: ['removal', 'round'] },
      { text: 'A two-Gig steal by round 6', terms: ['double-steal', 'round'] },
    ],
    risks: [
      'Four of the 16 Units have 0 power (Secondhand Bombus, Sketchy Ripper), so the early steals need Gear on them first.',
      'Unit removal is thin: one Royce (small Units only), two Live with the Aftermath (which cost you a Unit too) and Safety Override, which needs one of your Units to lose a fight.',
      'Shattered Memories empties your hand as well as the rival’s; played from a full hand it throws away your own plan.',
    ],
    source: 'list',
    status: 'draft',
    synergies: ['gear-equipped', 'cyberware', 'gig-spread'],
  },

  'import-discord-5k-4-jackie-alt-hanako-bbg.txt': {
    listId: 'ce2f062981fe76d2',
    objective: 'Blue/Green control that keeps its own Street Cred low: drive your Gigs to 1 for cheap, card-drawing Programs, clear the rival’s Units with bottom-deck effects and two-mode Towerfalls, and steal one Gig per attack with Pepe Najarro and a Unit carrying Dying Night: V’s Pistol.',
    plan: [
      { phase: 'early', text: 'Call on turn one and roll the d4 in among your first dice: Pyramid Song is at its best while it shows 1. Lower Gigs with Trust No One (up to 3) and with Jackie Welles: Pour One Out For Me, who takes a friendly Gig down by up to 2 on your first Blue Unit or Gear each turn (Jacked-In Voodoo Boy, Maman Brigitte, Dying Night) and draws if it lands on 1.' },
      { phase: 'mid', text: 'Dying Night on a Unit lowers a Gig by up to 2 each time that Unit attacks, so a Voodoo Boy or Pepe Najarro keeps pushing your Gigs down while it steals. Peace Offering copies one Gig’s value onto another: Hanako Arasaka: Daughter of the Emperor draws 1 per value-pair each turn, and Pepe attacking with a pair readies Jackie and Alt Cunningham: Soulkiller Architect to pay or Spend again.' },
      { phase: 'mid', text: 'Remove Units one at a time with Les Élémens (the lowest-power one), Maman Brigitte (discard 2 Programs: any unequipped Unit) and Pyramid Song; Alt’s Spend takes 1 €$ per min Gig off your next Program, or replays a Program from the trash. With your Street Cred below the rival’s, Towerfall bottom-decks every rival Unit of 5 power or less.' },
      { phase: 'closing', text: 'Take Control (an attacker steals one fewer Gig), Chrome Reverie and Nocturne OP55 N1 (a Unit can’t attack until your next turn; Nocturne costs 1 €$ once all your dice are rolled in) and a Riot Shield Blocker keep the rival from stealing back while each of your Units steals one Gig a turn.' },
    ],
    keyCards: [
      { id: 'jackie_welles_pour_one_out_for_me', role: 'Legend: your first Blue Unit or Gear each turn lowers a friendly Gig by up to 2, and draws if it lands on 1.' },
      { id: 'alt_cunningham_soulkiller_architect', role: 'Legend: Spend for 1 €$ off the next Program per min Gig, or 1 €$ and Spend to replay a Program from the trash.' },
      { id: 'dying_night_v_s_pistol', role: 'Blue Gear (+2 power): lowers a Gig by up to 2 each time its Unit attacks.' },
      { id: 'pyramid_song', role: 'Both modes while your d4 shows 1: −4 power to a rival Unit, then bottom-deck a 0-power rival Unit.' },
      { id: 'les_elemens', role: 'Bottom-decks the rival’s lowest-power Unit; against a lone Unit, whatever its size.' },
      { id: 'towerfall', role: 'With less Street Cred than the rival, removes every rival Unit of 5 power or less.' },
    ],
    signals: [
      { text: 'A Gig at 1 by round 2', terms: ['min-gig', 'round'] },
      { text: 'Your d4 at 1 when you play Pyramid Song', terms: ['min-gig'] },
      { text: 'Two rival Units removed by card effects by round 5', terms: ['removal', 'round'] },
      { text: 'A Towerfall with less Street Cred than the rival removes two or more Units', terms: ['sweep'] },
    ],
    risks: [
      'Only ten Units, none above 6 power: each attack steals one Gig, and losing Pepe Najarro and Maman Brigitte leaves little to steal with.',
      'Dying Night is a single copy, and Jackie only triggers on Blue Units and Gear (Pepe Najarro, Valentino Street Racer and Riot Shield are Green), so Trust No One does much of the lowering.',
      'Hanako’s swap gives you the rival’s higher Gig, which can lift your Street Cred above theirs and leave Towerfall with one mode.',
    ],
    source: 'list',
    status: 'draft',
    synergies: ['min-gig', 'low-cred', 'value-pair'],
  },

  'import-discord-5k-5-v-smasher-padre-rrg.txt': {
    listId: 'ed49b03d1aaca128',
    objective: 'Red/Green midrange: curve 4-cost 6-power Units, push Gigs to 8 or more and into value-pairs with Industrial Assembly, Peace Offering and Padre, clear blockers with Braindance removal, and close with Animals Wrecker, Yorinobu Arasaka: Steel Dragon and a Go Solo Adam Smasher: Ender of Legends.',
    plan: [
      { phase: 'early', text: 'Sell and Call on turn one, then a 4-cost Unit each turn: 6th Street Recruits or Pepe Najarro (6 power), or Meredith Stout (5 power) as a Blocker. Valentino Street Racer gives another Unit of cost 5 or less Adrenaline, so a 4-drop played just before the Racer attacks that same turn. Industrial Assembly (+4 to a Gig, draws with an 8+ Gig) and Peace Offering (copies a Gig’s value, draws with a pair) cost 1 each.' },
      { phase: 'mid', text: 'Padre’s Spend sets a Gig to the value of a Gig on the other side of the table: copy a rival’s 8+ onto a die big enough to show it, for Carnage at the Colosseum (1 €$ less per friendly 8+ Gig), or copy a rival value that one of your Gigs already shows, for a value-pair (Peace Offering pairs two of your own Gigs directly). With a pair, Pepe Najarro’s attack readies a face-up V: Streetkid and Adam Smasher in the Legends area, so they can pay again that turn. When a friendly Unit steals a d6, 6th Street Recruits raises a Gig by up to 6.' },
      { phase: 'mid', text: 'Clear the way with Bonnie and Clyde (a Unit of 4 power or less, two while the rival has 2 more Gigs), Carnage (a Unit weaker than your strongest) and Memory Relapse, which spends a rival Unit until your next turn so it can’t block and can be attacked, and draws with even Street Cred. Padre’s Call spends a rival Unit or draws; V’s Call trashes 3 and returns a Braindance Program from the trash. Synapse Burnout gives a fighting Unit +1 per face-up Legend.' },
      { phase: 'closing', text: 'Animals Wrecker steals two at 10 power. Yorinobu (9) plays a Unit costing 4 or less from hand or trash for free, which may attack rival Units that turn; with Mantis Blades or Satori: Sword of Saburo he is an 11-power double steal. Adam Smasher Goes Solo for 9, defeats a Unit and attacks the same turn; a Gear put on him while he was face-up carries over.' },
    ],
    keyCards: [
      { id: 'padre_man_of_the_cross', role: 'Legend: Call spends a rival Unit or draws; Spend sets a Gig to another player’s Gig value.' },
      { id: 'industrial_assembly', role: '1 €$: raises a Gig by up to 4 and draws with an 8+ Gig.' },
      { id: 'pepe_najarro_working_doubles', role: 'A 4/6 whose attack, with a value-pair, readies face-up V and Adam Smasher.' },
      { id: 'memory_relapse', role: 'Spends a rival Unit that then can’t ready until your next turn; draws with even Street Cred.' },
      { id: 'carnage_at_the_colosseum', role: 'Defeats a rival Unit weaker than your strongest; 1 €$ cheaper per friendly 8+ Gig.' },
      { id: 'animals_wrecker', role: '10 power for 6: a double steal with no help.' },
    ],
    signals: [
      { text: 'A 4-cost Unit on curve by round 2', terms: ['unit-on-curve', 'round'] },
      { text: 'An 8+ Gig held by round 4', terms: ['high-gig', 'round'] },
      { text: 'A value-pair held by round 4', terms: ['value-pair', 'round'] },
      { text: 'A two-Gig steal by round 5', terms: ['double-steal', 'round'] },
    ],
    risks: [
      'Only the two Animals Wrecker reach 10 by themselves: Yorinobu and a Go Solo Adam Smasher steal one Gig unless they carry Mantis Blades or Satori.',
      'Synapse Burnout counts only in fights against rival Units, so it adds nothing to an attack on the Gig area.',
    ],
    source: 'list',
    status: 'draft',
    synergies: ['high-gig', 'value-pair', 'braindance'],
  },

  'import-discord-5k-6-jackie-alt-hanako-bbg.txt': {
    listId: '1f877a91f82bb1bb',
    objective: 'Blue/Green control with more Units: lower your Gigs to 1 to power the Programs, remove or lock down the rival’s Units, and steal with Pepe Najarro, Valentino Street Racer’s Adrenaline and a Modded Kusanagi that hits for 8 and goes back to your hand.',
    plan: [
      { phase: 'early', text: 'Call on turn one and get a Gig to 1 with Trust No One or with Jackie Welles: Pour One Out For Me, who lowers a friendly Gig by up to 2 on your first Blue Unit or Gear each turn. Eight of the 13 Units are Blue (Jacked-In Voodoo Boy among them), so Jackie works on most turns you add to the board.' },
      { phase: 'mid', text: 'With a Gig at 1, Three Mouths, One Desire keeps an extra card, Chrome Reverie adds a free Call, and Alt Cunningham: Soulkiller Architect’s Spend cuts the next Program’s cost. Lizzy Wizzy plays a Program costing 3 or less from hand or trash for free as she enters, then stays as a Blocker. Peace Offering makes value-pairs for Hanako Arasaka: Daughter of the Emperor’s draws and Pepe Najarro’s readying of Jackie and Alt.' },
      { phase: 'mid', text: 'Remove Units with Les Élémens, Maman Brigitte and Pyramid Song, and keep Towerfall for a turn your Street Cred is below the rival’s (every rival Unit of 5 power or less goes). Mox Inciters makes a rival Unit attack on their next turn if it can, which leaves it spent on your turn for your Units to attack; Riot Shield on Pepe makes a 7-power Blocker to meet it.' },
      { phase: 'closing', text: 'Modded Kusanagi has Adrenaline: it attacks for 8 the turn you play it and returns to your hand at the end of your turn, so it can’t be attacked back and triggers Jackie again when replayed. Valentino Street Racer gives another Unit of cost 5 or less Adrenaline, so one played just before it attacks that turn too. Chrome Reverie, Nocturne OP55 N1 and Take Control keep the rival from stealing back.' },
    ],
    keyCards: [
      { id: 'jackie_welles_pour_one_out_for_me', role: 'Legend: the first Blue Unit or Gear you play each turn lowers a friendly Gig by up to 2, and draws if it lands on 1.' },
      { id: 'alt_cunningham_soulkiller_architect', role: 'Legend: Spend for 1 €$ off the next Program per min Gig, or replay a Program from the trash.' },
      { id: 'lizzy_wizzy_delicate_weapon', role: 'Plays a Program costing 3 or less from hand or trash for free as she enters, then blocks.' },
      { id: 'modded_kusanagi', role: '8 power with Adrenaline: steals the turn it is played, then returns to your hand.' },
      { id: 'towerfall', role: 'Both modes with less Street Cred than the rival: −5 power to every rival Unit, then bottom-deck those at 0.' },
      { id: 'pepe_najarro_working_doubles', role: '6 power for 4; attacking with a value-pair readies Jackie and Alt.' },
    ],
    signals: [
      { text: 'A Gig at 1 by round 2', terms: ['min-gig', 'round'] },
      { text: 'A Program played for free by Lizzy Wizzy or from the trash', terms: ['program-played'] },
      { text: 'Two rival Units removed by card effects by round 5', terms: ['removal', 'round'] },
      { text: 'Modded Kusanagi or a Unit given Adrenaline attacks the turn it is played', terms: ['same-turn-attack'] },
    ],
    risks: [
      'Apart from the single Modded Kusanagi no Unit has more than 6 power, so each attack steals one Gig and the rival’s board must stay clear for several turns.',
      'Large equipped Units are hard to remove: Maman Brigitte skips equipped Units, Les Élémens takes the lowest-power one, and Pyramid Song and Towerfall reach only 4 and 5 power.',
      'Mox Inciters forces an attack the rival may want anyway: without a Blocker that wins the fight or a Take Control, it can cost you a Gig.',
    ],
    source: 'list',
    status: 'draft',
    synergies: ['min-gig', 'program-fuel', 'low-cred'],
  },

  'import-discord-5k-7-smasher-river-viktor-ryy.txt': {
    listId: '95e79a39a67668bb',
    objective: 'Red/Yellow Gear beatdown: equip a wide board of cheap and 8-power Units with Gear found by Viktor Vektor: Sit Down and Relax, block with Meredith Stout and Secondhand Bombus, and take two Gigs at a time with a geared Rockn’ Rockerboy, Johnny Silverhand: Never Stop Fighting or Adam Smasher: Ender of Legends.',
    plan: [
      { phase: 'early', text: 'Call on turn one; when Viktor Vektor turns up, his Call adds up to two Gear costing 2 or less from the top five, and every one of your 18 Gear costs 2 or less. Put Gear on Secondhand Bombus and Sketchy Ripper (Mantis Blades or Satori: Sword of Saburo makes them 2-power attackers) and, once River Ward is face-up, play a Gear for free with River’s Quick Spend.' },
      { phase: 'mid', text: '6th Street Recruits and Meredith Stout come down at 4, Rockn’ Rockerboy (8 power) at 5. Any +2 Gear on Rockerboy or Johnny Silverhand makes a 10-power attacker that steals two Gigs; Adrenaline Converter gives +3 and lets the Unit carrying it attack the turn it is played while the rival holds 2 more Gigs than you. When a friendly Unit steals a d6, 6th Street Recruits raises a Gig by up to 6.' },
      { phase: 'mid', text: 'Three Arasaka Emergency Radioport look at a face-down Legend whenever their holder is spent (attacking, blocking, or paying from the Legends area): if it is Adam Smasher, Call him for free. Zetatech Faceplate adjusts a Gig by up to 1 each time its holder is spent and draws with three different Gig values; Bootleg Black Sapphire Show draws 2 with an even and an odd Gig. Live with the Aftermath is best when the rival has a single Unit and you have a Bombus to give.' },
      { phase: 'closing', text: 'Adam Smasher Goes Solo for 9, defeats a rival Unit and attacks at once; Gear equipped to him while he is face-up stays on him, so he steals two. Meredith Stout, Bombus and Units with Mandibular Upgrade block the swing back.' },
    ],
    keyCards: [
      { id: 'viktor_vektor_sit_down_and_relax', role: 'Legend: Call adds up to two Gear costing 2 or less from the top five; every Gear in this list qualifies.' },
      { id: 'arasaka_emergency_radioport', role: 'When its holder is spent, look at a face-down Legend and Call it for free if it is Adam Smasher.' },
      { id: 'rockn_rockerboy', role: '8 power for 5: with any +2 Gear it steals two Gigs.' },
      { id: 'mantis_blades', role: '+2 power for 1 €$: turns an 8-power Unit into a double steal.' },
      { id: 'johnny_silverhand_never_stop_fighting', role: '8 power for 6: readies after his first won fight each turn.' },
      { id: 'adam_smasher_ender_of_legends', role: 'Legend: Go Solo for 9 defeats a rival Unit and attacks the same turn.' },
    ],
    signals: [
      { text: 'Three Units or Legends with Gear equipped by round 3', terms: ['gear-equipped', 'round'] },
      { text: 'A 4-cost Unit on curve by round 2', terms: ['unit-on-curve', 'round'] },
      { text: 'A two-Gig steal by round 5', terms: ['double-steal', 'round'] },
      { text: 'Adam Smasher Goes Solo by round 6', terms: ['go-solo', 'round'] },
    ],
    risks: [
      'Extra Gigs come only from 10-power attacks, and a block only removes the attacker when your blocker wins the fight: the list has no card that punishes a lost block.',
      'Five Units have 0 power (Secondhand Bombus, Sketchy Ripper) and Mandibular Upgrade adds no power: a draw heavy in them steals slowly.',
      'Live with the Aftermath costs a Unit of yours too; with only 8-power Units on the field it trades one of them.',
    ],
    source: 'list',
    status: 'draft',
    synergies: ['gear-equipped', 'cyberware', 'gig-spread'],
  },

  'import-discord-5k-8-v-smasher-saburo-rrg.txt': {
    listId: '8f9412a543230da8',
    objective: 'Red/Green ARASAKA curve deck: Saburo Arasaka lifts Yorinobu Arasaka: Steel Dragon and a Go Solo Adam Smasher: Ender of Legends to 10 while attacking, Arasaka Emergency Radioport flips Legends for free, and Saul Bright: Stormrider makes every other attacker 2 stronger.',
    plan: [
      { phase: 'early', text: 'Sell and Call on turn one, then Pepe Najarro, Meredith Stout or Maelstrom Zealots at 4. Arasaka Emergency Radioport looks at a face-down Legend whenever its holder is spent; every Legend in this trio is ARASAKA or has Go Solo, so you may Call the one you looked at for free (if you have not Called this turn). All is Lost trashes 3 and keeps a Unit from them.' },
      { phase: 'mid', text: 'Clear blockers with Bonnie and Clyde, Carnage at the Colosseum (1 €$ less per friendly 8+ Gig; Industrial Assembly raises a Gig by up to 4) and Memory Relapse, which spends a Unit until your next turn so you can attack it. Maelstrom Zealots defeats the Unit it loses a fight to: Yorinobu can play it free from hand or trash and it may attack a spent rival Unit at once. Detonate defeats a rival Gear of 2 power or less.' },
      { phase: 'mid', text: 'MaxTac AV (8 power) may swap your low Gig for a rival’s high one as it enters. Peace Offering makes a value-pair, so Pepe Najarro’s attack readies a face-up V: Streetkid and Adam Smasher to pay again; V’s Call trashes 3 and returns a Braindance Program from the trash.' },
      { phase: 'closing', text: 'With Saburo face-up, Yorinobu attacks for 10 and Adam Smasher Goes Solo, defeats a Unit and attacks for 10: both steal two, like Animals Wrecker. Saul Bright (14 power for 8) gives your other attackers +2, which makes MaxTac AV a 10, and readies up to three of your Units at the end of your turn, so they are ready again on the rival’s turn.' },
    ],
    keyCards: [
      { id: 'saburo_arasaka_stubborn_patriarch', role: 'Legend: friendly ARASAKA Units get +1 power while attacking, making Yorinobu and a Go Solo Adam Smasher 10.' },
      { id: 'arasaka_emergency_radioport', role: 'When its holder is spent, look at a face-down Legend and Call it for free: all three Legends here qualify.' },
      { id: 'yorinobu_arasaka_steel_dragon', role: '9 power for 7: plays a Unit costing 4 or less from hand or trash for free as it enters.' },
      { id: 'adam_smasher_ender_of_legends', role: 'Legend: Go Solo for 9 defeats a rival Unit and attacks at once, at 10 with Saburo.' },
      { id: 'saul_bright_stormrider', role: '14 power for 8: your other attackers get +2, and up to three of your Units ready at the end of your turn.' },
      { id: 'maelstrom_zealots', role: '0 power for 4: when it loses a fight, the rival Unit it fought is defeated.' },
    ],
    signals: [
      { text: 'Two Legends face-up by round 3', terms: ['legend-face-up', 'round'] },
      { text: 'Saburo face-up before the first Yorinobu or Adam Smasher attack', terms: ['legend-face-up'] },
      { text: 'Two rival Units removed by card effects by round 5', terms: ['removal', 'round'] },
      { text: 'A two-Gig steal by round 6', terms: ['double-steal', 'round'] },
    ],
    risks: [
      'Saburo’s bonus needs him face-up and reaches only ARASAKA Units (Yorinobu, Adam Smasher): Pepe Najarro, MaxTac AV and Animals Wrecker gain nothing from him.',
      'Saul Bright is a single 8-cost copy; without him MaxTac AV and Pepe Najarro steal one Gig each.',
      'Maelstrom Zealots has no Blocker and 0 power: it only works when it attacks a spent Unit or is attacked while spent.',
    ],
    source: 'list',
    status: 'draft',
    synergies: ['arasaka', 'braindance', 'units-in-trash'],
  },

  'import-ladder-s1-1-v-smasher-padre-rrg.txt': {
    listId: '8ae99326b1f93b7d',
    objective: 'Red/Green curve deck: a 4-cost 6-power Unit each turn, Padre and Memory Relapse to spend the rival’s blockers, Gigs pushed to 8+ and into value-pairs, and three Animals Wrecker and three Yorinobu Arasaka: Steel Dragon as the top end.',
    plan: [
      { phase: 'early', text: 'Sell and Call on turn one, then 6th Street Recruits, Pepe Najarro or Meredith Stout on curve. Peace Offering copies one Gig’s value onto another and draws with a value-pair; Industrial Assembly raises a Gig by up to 4 and draws with an 8+ Gig. Detonate answers a rival Gear of 2 power or less at Quick speed.' },
      { phase: 'mid', text: 'Spend the rival’s best blocker with Padre’s Call or Memory Relapse (it then can’t ready until your next turn) and attack it, or remove it: Bonnie and Clyde takes a Unit of 4 power or less, Carnage at the Colosseum one weaker than your strongest Unit and costs 1 less per friendly 8+ Gig. Maelstrom Zealots has 0 power but defeats the Unit it loses a fight to, so send it at a spent rival Unit.' },
      { phase: 'mid', text: 'Padre’s Spend sets a Gig to the value of a Gig on the other side of the table: copy a rival’s 8+ for Carnage, or a rival value one of your Gigs already shows, for a pair (Peace Offering pairs two of your own Gigs directly). With a pair, Pepe Najarro’s attack readies a face-up V: Streetkid and Adam Smasher: Ender of Legends to pay again. Synapse Burnout gives +1 per face-up Legend to a Unit fighting a rival Unit this turn; V’s Call trashes 3 and returns a Braindance Program from the trash.' },
      { phase: 'closing', text: 'Animals Wrecker attacks for 10 and steals two. Yorinobu plays a Unit costing 4 or less from hand or trash for free, which may attack rival Units that turn (a Zealots from the trash trades with a spent rival Unit at once); Mantis Blades or Satori: Sword of Saburo make him a double steal. Adam Smasher Goes Solo for 9 and defeats a Unit as he enters.' },
    ],
    keyCards: [
      { id: 'padre_man_of_the_cross', role: 'Legend: Call spends a rival Unit or draws; Spend sets a Gig to another player’s Gig value.' },
      { id: 'memory_relapse', role: 'Spends a rival Unit until your next turn, so it can neither block nor attack; draws with even Street Cred.' },
      { id: 'yorinobu_arasaka_steel_dragon', role: 'Plays a Unit costing 4 or less from hand or trash for free; 9 power, 11 with a +2 Gear.' },
      { id: 'animals_wrecker', role: '10 power for 6, three copies: the main double steal.' },
      { id: 'maelstrom_zealots', role: '0 power, but the rival Unit it loses a fight to is defeated.' },
      { id: 'carnage_at_the_colosseum', role: 'Defeats a rival Unit weaker than your strongest; 1 €$ cheaper per friendly 8+ Gig.' },
    ],
    signals: [
      { text: 'A 4-cost Unit on curve by round 2', terms: ['unit-on-curve', 'round'] },
      { text: 'A fight won against a Unit you spent with Padre or Memory Relapse', terms: ['fight-won'] },
      { text: 'An 8+ Gig held by round 5', terms: ['high-gig', 'round'] },
      { text: 'A two-Gig steal by round 5', terms: ['double-steal', 'round'] },
    ],
    risks: [
      'Only Animals Wrecker reaches 10 by itself; Yorinobu and Adam Smasher need one of the six +2 Gear for a double steal.',
      'An 8+ Gig comes from a high roll on one of the bigger dice, the two Industrial Assembly, a d6 steal with 6th Street Recruits out, or a high Gig to copy with Padre or Peace Offering: without one, Carnage stays at full price.',
    ],
    source: 'list',
    status: 'draft',
    synergies: ['braindance', 'high-gig', 'value-pair'],
  },

  'import-ladder-s1-2-v-smasher-saburo-rrg.txt': {
    listId: '16141b3be2bf22c2',
    objective: 'Red/Green Program-heavy midrange: twenty Programs clear and spend the rival’s Units while a few big threats (three Animals Wrecker, three Yorinobu Arasaka: Steel Dragon, a Go Solo Adam Smasher: Ender of Legends) attack for 10 with Saburo Arasaka’s help.',
    plan: [
      { phase: 'early', text: 'Sell and Call on turn one; the 1-cost Programs (Industrial Assembly, Peace Offering, Synapse Burnout, Detonate) fill the early turns while Pepe Najarro and Meredith Stout come down at 4. Industrial Assembly raises a Gig by up to 4 and draws with an 8+ Gig; Peace Offering sets a Gig to another’s value and draws with a pair.' },
      { phase: 'mid', text: 'Remove what blocks: Bonnie and Clyde (power 4 or less, two Units when the rival has 2 more Gigs), Carnage at the Colosseum (weaker than your strongest Unit, 1 €$ less per 8+ Gig), and Memory Relapse to spend a Unit until your next turn so it can be attacked. Synapse Burnout is Quick: a Unit fighting a rival Unit gets +1 per face-up Legend, up to +3, so a Meredith Stout block or a Pepe attack can win a fight it would lose.' },
      { phase: 'mid', text: 'V: Streetkid’s Call trashes 3 and returns a Braindance Program (Bonnie and Clyde, Carnage, Memory Relapse, Industrial Assembly, Peace Offering) from the trash; Yorinobu later plays a Unit costing 4 or less from hand or trash for free. With a value-pair, Pepe’s attack readies a face-up V and Adam Smasher to pay again.' },
      { phase: 'closing', text: 'Animals Wrecker is 10 by itself; with Saburo face-up, Yorinobu attacks for 10 and Adam Smasher Goes Solo, defeats a Unit and attacks for 10. Mantis Blades and Satori: Sword of Saburo add 2 to anything else; Riot Shield makes a Blocker and charges the rival 2 more to Go Solo.' },
    ],
    keyCards: [
      { id: 'saburo_arasaka_stubborn_patriarch', role: 'Legend: friendly ARASAKA Units get +1 power while attacking: Yorinobu and a Go Solo Adam Smasher hit 10.' },
      { id: 'animals_wrecker', role: '10 power for 6, three copies: a double steal with no help.' },
      { id: 'yorinobu_arasaka_steel_dragon', role: '9 power for 7 that plays a Unit costing 4 or less from hand or trash for free.' },
      { id: 'memory_relapse', role: 'Spends a rival Unit that can’t ready until your next turn; draws with even Street Cred.' },
      { id: 'synapse_burnout', role: 'Quick, 1 €$: +1 power per face-up Legend to a Unit fighting a rival Unit this turn.' },
      { id: 'carnage_at_the_colosseum', role: 'Defeats a rival Unit weaker than your strongest; 1 €$ cheaper per friendly 8+ Gig.' },
    ],
    signals: [
      { text: 'A 4-cost Unit on curve by round 2', terms: ['unit-on-curve', 'round'] },
      { text: 'Saburo face-up before the first Yorinobu or Adam Smasher attack', terms: ['legend-face-up'] },
      { text: 'Two rival Units removed by card effects by round 5', terms: ['removal', 'round'] },
      { text: 'A two-Gig steal by round 5', terms: ['double-steal', 'round'] },
    ],
    risks: [
      'Only twelve Units: if the first Animals Wrecker or Yorinobu is answered, the Programs have little to protect and the deck can run short of attackers.',
      'Saburo’s +1 reaches only Yorinobu and Adam Smasher, and only while he is face-up; Pepe Najarro and Meredith Stout stay at their printed power.',
      'Synapse Burnout does nothing for an attack on the Gig area: it only counts in fights against rival Units.',
    ],
    source: 'list',
    status: 'draft',
    synergies: ['braindance', 'arasaka', 'high-gig'],
  },

  'import-ladder-s1-3-smasher-dexter-saburo-rrg.txt': {
    listId: '3c962618a3babce7',
    objective: 'Red/Green midrange: a 4-cost 6-power Unit every turn, Gigs raised past 8 by Dexter DeShawn: Off the Grid and 6th Street Recruits, removal for blockers, and Saburo Arasaka turning Yorinobu Arasaka: Steel Dragon, Minotaur and a Go Solo Adam Smasher: Ender of Legends into 10-power attackers.',
    plan: [
      { phase: 'early', text: 'Sell and Call on turn one, then 6th Street Recruits, Pepe Najarro, Meredith Stout or Maelstrom Zealots at 4. Once Dexter is face-up, his Spend raises a Gig by up to 2 every turn, so a big die reaches 8 for Carnage at the Colosseum; if he turns up on a Call during the rival’s attack or before your own, his Call gives your Unit +2 this turn; otherwise take the draw.' },
      { phase: 'mid', text: 'Spend blockers with Memory Relapse (no readying until your next turn) and attack them, or remove them with Bonnie and Clyde (4 power or less) and Carnage (weaker than your strongest Unit, 1 €$ less per 8+ Gig). Maelstrom Zealots defeats the Unit it loses a fight to; Yorinobu plays it free from hand or trash and it may attack a spent rival Unit at once. Riot Shield makes a Blocker and charges the rival 2 more to Go Solo.' },
      { phase: 'mid', text: 'Minotaur (9 power) defeats a rival Unit of 5 power or less as it enters if your Street Cred is higher, which Dexter’s Spend and 6th Street Recruits (up to +6 when a friendly Unit steals a d6) help with. Synapse Burnout gives a Unit +1 per face-up Legend while it fights rival Units this turn; Detonate defeats a rival Gear of 2 power or less.' },
      { phase: 'closing', text: 'With Saburo face-up, Yorinobu and Minotaur attack for 10 and Adam Smasher Goes Solo, defeats a Unit and attacks for 10: each steals two, like the three Animals Wrecker. Mantis Blades or Satori: Sword of Saburo push any of them further.' },
    ],
    keyCards: [
      { id: 'dexter_deshawn_off_the_grid', role: 'Legend: Spend raises a Gig by up to 2; Call gives a friendly Unit +2 this turn or draws.' },
      { id: 'saburo_arasaka_stubborn_patriarch', role: 'Legend: friendly ARASAKA Units get +1 power while attacking: Yorinobu, Minotaur and a Go Solo Adam Smasher hit 10.' },
      { id: 'yorinobu_arasaka_steel_dragon', role: '9 power for 7 that plays a Unit costing 4 or less from hand or trash for free.' },
      { id: 'minotaur', role: '9-power ARASAKA Unit that defeats a rival Unit of 5 power or less when your Street Cred is higher.' },
      { id: 'animals_wrecker', role: '10 power for 6: a double steal with no help.' },
      { id: 'carnage_at_the_colosseum', role: 'Defeats a rival Unit weaker than your strongest; 1 €$ cheaper per friendly 8+ Gig.' },
    ],
    signals: [
      { text: 'A 4-cost Unit on curve by round 2', terms: ['unit-on-curve', 'round'] },
      { text: 'An 8+ Gig held by round 4', terms: ['high-gig', 'round'] },
      { text: 'Saburo face-up before the first Yorinobu, Minotaur or Adam Smasher attack', terms: ['legend-face-up'] },
      { text: 'A two-Gig steal by round 5', terms: ['double-steal', 'round'] },
    ],
    risks: [
      'Saburo has to be face-up and only boosts ARASAKA Units (Yorinobu, Minotaur, Adam Smasher); Pepe Najarro, 6th Street Recruits and Meredith Stout stay at 5 or 6.',
      'Minotaur’s removal needs more Street Cred than the rival; against a rival with high Gigs it is a plain 9-power Unit.',
      'Pepe Najarro’s readying does little here: Adam Smasher is the only MERC Legend in the trio.',
    ],
    source: 'list',
    status: 'draft',
    synergies: ['high-gig', 'arasaka'],
  },

  'import-ladder-s1-4-v-padre-jackie-rgg.txt': {
    listId: '51a1196a3827dcb4',
    objective: 'Green/Red spend-and-punish: spend the rival’s Units with Padre, Memory Relapse and (Don’t Fear) The Reaper, defeat the spent ones with Wild in the Streets and Overwatch: Panam’s Gift, and attack past them with MaxTac AV, Johnny Silverhand: Never Stop Fighting and two Go Solo Legends.',
    plan: [
      { phase: 'early', text: 'Sell and Call on turn one. The early Units hold the ground: Corpo Security (a Blocker that can’t attack), La Llorona (a Blocker that raises a Gig by up to 3 when it blocks), MaxTac Squadron and Meredith Stout. A spent MaxTac Squadron readies a face-up Legend at the end of your turn, so that Legend can pay on the rival’s turn.' },
      { phase: 'mid', text: 'Padre’s Call or Memory Relapse spends a rival Unit (Memory Relapse also keeps it from readying until your next turn); then Wild in the Streets defeats a spent Unit, or your Units attack it. (Don’t Fear) The Reaper spends every rival Unit and defeats one, so nothing can block that turn. V: Streetkid’s Call trashes 3 and returns Memory Relapse or Peace Offering from the trash.' },
      { phase: 'mid', text: 'Overwatch: Panam’s Gift is Quick: for 1 €$ and a Spend of its ready holder, discard a card and defeat a spent rival Unit costing no more than it, even right after a rival Unit attacks. Sandevistan readies its holder at the end of your turn, so a Unit carrying both attacks on your turn and still has its Spend for the rival’s. Fool on the Hill gives you two cards either way.' },
      { phase: 'closing', text: 'MaxTac AV (8 power) may swap your low Gig for a rival’s high one; Johnny Silverhand wins every fight against a CORPO Unit and readies after his first win each turn. V Goes Solo for 5 and Jackie Welles: Mama’s Favorite for 6 (8 power), both attacking at once; while Jackie is face-up, 1 €$ lets him be defeated in place of one of your Units.' },
    ],
    keyCards: [
      { id: 'padre_man_of_the_cross', role: 'Legend: Call spends a rival Unit or draws; Spend sets a Gig to another player’s Gig value.' },
      { id: 'memory_relapse', role: 'Spends a rival Unit that can’t ready until your next turn; draws with even Street Cred.' },
      { id: 'wild_in_the_streets', role: '5 €$: defeats a spent Unit.' },
      { id: 'don_t_fear_the_reaper', role: '7 €$: spends every rival Unit, then defeats a spent one; no Blockers that turn.' },
      { id: 'overwatch_panam_s_gift', role: 'Quick Gear (+4): 1 €$ and a Spend, discard a card to defeat a spent rival Unit costing no more.' },
      { id: 'jackie_welles_mama_s_favorite', role: 'Legend: Go Solo for 6 at 8 power; pays 1 €$ to be defeated instead of a friendly Unit.' },
    ],
    signals: [
      { text: 'A ready Blocker at the start of the rival’s turn by round 2', terms: ['ready-blocker', 'round'] },
      { text: 'A fight won against a spent rival Unit', terms: ['fight-won'] },
      { text: 'Two rival Units removed by card effects by round 5', terms: ['removal', 'round'] },
      { text: 'A Legend Goes Solo by round 5', terms: ['go-solo', 'round'] },
    ],
    risks: [
      'Wild in the Streets and Overwatch only hit spent Units: on turns the rival keeps its Units home and you hold no way to spend one, the removal waits.',
      'Overwatch defeats only a Unit costing no more than the card you discard, so answering a big Unit costs one of your expensive cards.',
      'Until MaxTac AV and Johnny Silverhand arrive at 5 and 6 €$, the Units are 2 to 5 power, and Corpo Security never attacks.',
    ],
    source: 'list',
    status: 'draft',
    synergies: ['spend-punish', 'braindance'],
  },

  'import-ladder-s1-5-v-smasher-dum-dum-rry.txt': {
    listId: '550cfc2b7b685094',
    objective: 'Red/Yellow big-Unit midrange: Blockers that cost the rival cards, Red removal for what stands in the way, and 8- to 10-power attackers (Rockn’ Rockerboy, Animals Wrecker, Yorinobu Arasaka: Steel Dragon) carrying Gear for two-Gig steals, with Dum Dum’s pump on top.',
    plan: [
      { phase: 'early', text: 'Sell and Call on turn one. Augmented Negotiators (3 €$) is a Blocker that makes the rival discard each time it blocks; 6th Street Recruits follows at 4 and raises a Gig by up to 6 whenever a friendly Unit steals a d6. All is Lost trashes 3 and keeps a Unit from them, which also stocks the trash for Yorinobu.' },
      { phase: 'mid', text: 'Rockn’ Rockerboy is 8 power for 5: Mantis Blades, Satori: Sword of Saburo or Zetatech Faceplate (+2 each) make it a 10-power double steal. Dum Dum: Maelstrom Triggerman’s Quick Spend (1 €$) gives a Unit +1 per equipped Gear, in a fight or to reach 10, and his Call draws 2 if you defeat one of your own Gear, else 1.' },
      { phase: 'mid', text: 'Clear the way with Bonnie and Clyde (4 power or less), Carnage at the Colosseum (weaker than your strongest Unit, 1 €$ less per 8+ Gig; Industrial Assembly raises a Gig by up to 4) and, once your d20 is rolled in, Over the Edge (a Unit with power up to the d20’s value). Appetite for Destruction lets a Unit that wins a fight by 3 or more this turn also steal a Gig.' },
      { phase: 'closing', text: 'Animals Wrecker is 10 by itself; Yorinobu (9) plays a Unit costing 4 or less for free and becomes 11 with a Gear. Adam Smasher: Ender of Legends Goes Solo for 9 and defeats a Unit as he enters; with a Gear put on him while face-up he steals two. V: Streetkid’s Call trashes 3 and returns Bonnie and Clyde, Carnage or Industrial Assembly.' },
    ],
    keyCards: [
      { id: 'rockn_rockerboy', role: '8 power for 5: any +2 Gear makes it a double steal.' },
      { id: 'animals_wrecker', role: '10 power for 6: a double steal with no help.' },
      { id: 'yorinobu_arasaka_steel_dragon', role: '9 power for 7 that plays a Unit costing 4 or less from hand or trash for free.' },
      { id: 'dum_dum_maelstrom_triggerman', role: 'Legend: Quick, 1 €$ and Spend: +1 power to a Unit per equipped Gear; Call draws 1, or 2 by defeating a friendly Gear.' },
      { id: 'augmented_negotiators', role: '3-cost Blocker: the rival discards 1 each time it blocks.' },
      { id: 'over_the_edge', role: 'Defeats a Unit with power up to your d20’s value; dead until the d20 is rolled in.' },
    ],
    signals: [
      { text: 'A 4-cost Unit on curve by round 2', terms: ['unit-on-curve', 'round'] },
      { text: 'A Unit with Gear attacks at 10+ power by round 4', terms: ['ten-power', 'gear-equipped', 'round'] },
      { text: 'An 8+ Gig held by round 5', terms: ['high-gig', 'round'] },
      { text: 'Two rival Units removed by card effects by round 5', terms: ['removal', 'round'] },
    ],
    risks: [
      'Over the Edge needs a friendly d20, the last die you roll in: unless you steal one, all three copies wait until your sixth turn.',
      'Only nine Gear: an 8-power Rockerboy without one steals a single Gig, and Dum Dum’s pump adds nothing to an unequipped Unit.',
      'Augmented Negotiators is the only Unit under 4 €$, so a slow hand meets the rival’s early attacks with 2-power blocks.',
    ],
    source: 'list',
    status: 'draft',
    synergies: ['high-gig', 'braindance', 'units-in-trash'],
  },

  'import-ladder-s1-6-dexter-v-reyes-rry.txt': {
    listId: 'dc379bb349a94491',
    objective: 'Red/Yellow midrange: Blockers that cost the rival cards, Gigs raised past 8 for cheap Carnage at the Colosseum, Red removal, and Animals Wrecker and a geared Yorinobu Arasaka: Steel Dragon for two-Gig steals.',
    plan: [
      { phase: 'early', text: 'Sell and Call on turn one, then Augmented Negotiators (a Blocker that makes the rival discard when it blocks), 6th Street Recruits and Meredith Stout (5 power, 7 against a Legend). Once Dexter DeShawn: Off the Grid is face-up, his Spend raises a Gig by up to 2 every turn and Industrial Assembly adds up to 4, so an 8+ Gig comes early.' },
      { phase: 'mid', text: 'Carnage at the Colosseum costs 1 less per friendly 8+ Gig and defeats a rival Unit weaker than your strongest; Bonnie and Clyde takes a Unit of 4 power or less; Detonate a Gear of 2 power or less at Quick speed. Once your d20 is rolled in, Over the Edge defeats a Unit with power up to its value. All is Lost trashes 3 and keeps a Unit from them.' },
      { phase: 'mid', text: 'Muamar Reyes and Dexter help most when they turn up on a Call during the rival’s attack: Muamar’s Call keeps your Unit from being defeated in that fight, Dexter’s gives it +2. Muamar’s Spend adjusts a Gig by exactly 1; Zetatech Faceplate adjusts one each time its holder is spent and draws while you hold three different Gig values.' },
      { phase: 'closing', text: 'Animals Wrecker steals two at 10 power; Yorinobu (9) plays a Unit costing 4 or less from hand or trash for free and steals two with Mantis Blades or Satori: Sword of Saburo. V: Streetkid Goes Solo for 5 and attacks at once, and V’s Call trashes 3 to return Bonnie and Clyde, Carnage or Industrial Assembly.' },
    ],
    keyCards: [
      { id: 'dexter_deshawn_off_the_grid', role: 'Legend: Spend raises a Gig by up to 2; Call gives a friendly Unit +2 this turn or draws.' },
      { id: 'muamar_reyes_el_capitan', role: 'Legend: Call keeps a friendly Unit from being defeated in a fight this turn, or draws; Spend adjusts a Gig by 1.' },
      { id: 'carnage_at_the_colosseum', role: 'Defeats a rival Unit weaker than your strongest; 1 €$ cheaper per friendly 8+ Gig.' },
      { id: 'industrial_assembly', role: '1 €$: raises a Gig by up to 4 and draws with an 8+ Gig.' },
      { id: 'animals_wrecker', role: '10 power for 6: a double steal with no help.' },
      { id: 'augmented_negotiators', role: '3-cost Blocker: the rival discards 1 each time it blocks.' },
    ],
    signals: [
      { text: 'A 4-cost Unit on curve by round 2', terms: ['unit-on-curve', 'round'] },
      { text: 'An 8+ Gig held by round 3', terms: ['high-gig', 'round'] },
      { text: 'Dexter or Muamar Called during a rival attack', terms: ['call-in-react'] },
      { text: 'A two-Gig steal by round 5', terms: ['double-steal', 'round'] },
    ],
    risks: [
      'The only Go Solo Legend is V: Streetkid at 6 power, so the double steals come from the three Animals Wrecker and from Yorinobu with a Gear.',
      'Over the Edge needs a friendly d20, the last die you roll in, so it is a late card unless you steal one.',
      'Calls are blind: Muamar’s and Dexter’s fight effects only help when they happen to turn up with a fight coming.',
    ],
    source: 'list',
    status: 'draft',
    synergies: ['high-gig', 'braindance', 'units-in-trash'],
  },

  'import-ladder-s1-7-dexter-v-padre-rrg.txt': {
    listId: '59dc83d3008d81b9',
    objective: 'Red/Green midrange that keeps its Street Cred even: Field Operator and Memory Relapse draw on an even total, Dexter DeShawn: Off the Grid and Padre set the Gigs, Braindance removal clears the way, and Animals Wrecker and Yorinobu Arasaka: Steel Dragon steal two at a time.',
    plan: [
      { phase: 'early', text: 'Sell and Call on turn one, then Field Operator (draws as it enters if your Street Cred is even), Valentino Street Racer, and 6th Street Recruits or Pepe Najarro at 4. The Racer gives a Unit played earlier that turn (cost 5 or less) Adrenaline, so it attacks at once.' },
      { phase: 'mid', text: 'Shape the Gigs before you play the cards that read them: Dexter’s Spend raises a Gig by up to 2, Industrial Assembly by up to 4 (and draws with an 8+ Gig), Padre’s Spend sets one to another player’s value, Peace Offering copies one onto another. Aim for an even Street Cred for Field Operator and Memory Relapse, an 8+ Gig for Carnage at the Colosseum, and a value-pair for Peace Offering’s draw and for Pepe Najarro, whose attack then readies a face-up V: Streetkid.' },
      { phase: 'mid', text: 'Memory Relapse spends a rival Unit until your next turn, so it can neither block nor attack and your Units can attack it; Padre’s Call spends one too, or draws. Bonnie and Clyde, Carnage (1 €$ less per 8+ Gig) and, once your d20 is rolled in, Over the Edge defeat what is left.' },
      { phase: 'closing', text: 'Animals Wrecker steals two at 10. Yorinobu (9) plays a Unit costing 4 or less from hand or trash for free and steals two with Mantis Blades or Satori: Sword of Saburo. V Goes Solo for 5 and attacks that same turn; V’s Call trashes 3 and returns a Braindance Program from the trash.' },
    ],
    keyCards: [
      { id: 'field_operator', role: '3-cost Unit that draws as it enters while your Street Cred is even.' },
      { id: 'memory_relapse', role: 'Spends a rival Unit that can’t ready until your next turn; draws with even Street Cred.' },
      { id: 'dexter_deshawn_off_the_grid', role: 'Legend: Spend raises a Gig by up to 2; Call gives a friendly Unit +2 this turn or draws.' },
      { id: 'padre_man_of_the_cross', role: 'Legend: Spend sets a Gig to another player’s Gig value; Call spends a rival Unit or draws.' },
      { id: 'carnage_at_the_colosseum', role: 'Defeats a rival Unit weaker than your strongest; 1 €$ cheaper per friendly 8+ Gig.' },
      { id: 'animals_wrecker', role: '10 power for 6: a double steal with no help.' },
    ],
    signals: [
      { text: 'A 4-cost Unit on curve by round 2', terms: ['unit-on-curve', 'round'] },
      { text: 'Field Operator or Memory Relapse played with even Street Cred, drawing a card', terms: ['cards-drawn'] },
      { text: 'An 8+ Gig held by round 4', terms: ['high-gig', 'round'] },
      { text: 'A two-Gig steal by round 5', terms: ['double-steal', 'round'] },
    ],
    risks: [
      'The Gig changes serve three goals at once (even Street Cred, an 8+ Gig, a value-pair): raising a Gig by an odd amount for Carnage turns an even total odd and switches off Field Operator’s and Memory Relapse’s draw.',
      'Over the Edge needs a friendly d20, the last die you roll in, so all three copies wait until your sixth turn unless you steal one.',
    ],
    source: 'list',
    status: 'draft',
    synergies: ['cred-even', 'high-gig', 'braindance'],
  },

  'import-ladder-s1-8-smasher-river-viktor-ryy.txt': {
    listId: '3750a5b13c344cae',
    objective: 'Red/Yellow Gear aggro: dig for Gear with Viktor Vektor: Sit Down and Relax and Sketchy Ripper, arm 8-power Units for two-Gig steals, and protect them with Mandibular Upgrade blocks and Safety Override.',
    plan: [
      { phase: 'early', text: 'Call on turn one; when Viktor Vektor turns up he adds up to two Gear costing 2 or less from your top five (17 of the 18 Gear qualify). Sketchy Ripper finds another Gear in the top three each time it attacks; with Mantis Blades or Satori: Sword of Saburo it attacks for 2 and steals as well.' },
      { phase: 'mid', text: '6th Street Recruits on curve, then Rockn’ Rockerboy and Johnny Silverhand: Never Stop Fighting (8 power each): a +2 Gear (Mantis Blades, Satori, Zetatech Faceplate, Arasaka Emergency Radioport) makes either a 10-power double steal, and the single Gorilla Arms takes one more Gig on its holder’s first steal each turn, one whose value none of your Gigs shows. River Ward’s Quick Spend plays a cheap Gear for free, even during the rival’s attack to win a block.' },
      { phase: 'mid', text: 'The only Unit with Blocker of its own is the 0-power Secondhand Bombus; any other Unit needs Mandibular Upgrade to block. Arm Safety Override on the blocker, and if it loses, the attacker is defeated too. Live with the Aftermath clears a lone rival Unit at the cost of your weakest body; Bootleg Black Sapphire Show makes an Eddie and draws 2 while you hold an even and an odd Gig, which Zetatech Faceplate helps arrange.' },
      { phase: 'closing', text: 'Adam Smasher: Ender of Legends Goes Solo for 9, defeats a rival Unit and attacks at once; Arasaka Emergency Radioport on an attacker or on River Ward can find him and Call him for free. A +2 Gear given to him while he is face-up makes his attack a double steal.' },
    ],
    keyCards: [
      { id: 'viktor_vektor_sit_down_and_relax', role: 'Legend: Call adds up to two Gear costing 2 or less from the top five.' },
      { id: 'sketchy_ripper', role: '0-power 2-drop whose attacks dig a Gear out of the top three cards.' },
      { id: 'rockn_rockerboy', role: '8 power for 5, the base for a 10-power Gear attack.' },
      { id: 'mandibular_upgrade', role: '1 €$ Gear that gives any Unit Blocker.' },
      { id: 'safety_override', role: 'Quick: the next time a friendly Unit loses a fight this turn, the rival Unit it fought is defeated too.' },
      { id: 'adam_smasher_ender_of_legends', role: 'Legend: Go Solo for 9 defeats a rival Unit and attacks the same turn.' },
    ],
    signals: [
      { text: 'Two Units or Legends with Gear equipped by round 3', terms: ['gear-equipped', 'round'] },
      { text: 'First Gig stolen by round 3', terms: ['first-steal', 'round'] },
      { text: 'A 10-power attack by round 5', terms: ['ten-power', 'round'] },
      { text: 'A rival attack held off with your blocker still on the field', terms: ['defence-held'] },
    ],
    risks: [
      'Five of the 14 Units have 0 power: without Gear early, Secondhand Bombus and Sketchy Ripper steal nothing.',
      'There is no Blocker with power of its own: blocking well needs Mandibular Upgrade on a real Unit, and a block that loses costs that Unit.',
      'Only one Gorilla Arms: most turns each attacker steals one Gig, or two at 10 power.',
    ],
    source: 'list',
    status: 'draft',
    synergies: ['gear-equipped', 'cyberware', 'gig-spread'],
  },

  'import-ladder-s1-9-river-reyes-rogue-yyy.txt': {
    listId: 'd4c58ffe5fbbc984',
    objective: 'Yellow Gear toolbox: keep Gig values mixed for draws and extra steals, block with Augmented Negotiators and Safety Override, and use The Relic: Experimental Biochip to bring Adam Smasher: Metal Over Meat back from the trash and defeat every other Unit.',
    plan: [
      { phase: 'early', text: 'Sell and Call on turn one. Dexter DeShawn: One Last Chance adjusts a Gig by up to 1 when played and when it attacks, Zetatech Faceplate each time its holder is spent, Muamar Reyes’s Spend by exactly 1: keep an even and an odd Gig for Bootleg Black Sapphire Show’s 2 cards. River Ward’s Quick Spend plays a Gear costing 2 or less for free.' },
      { phase: 'mid', text: 'The Heist trashes 4 and keeps a Gear, played free if its cost equals one of your Gig values (Mandibular Upgrade 1, Adrenaline Converter and Zetatech Faceplate 2, Gorilla Arms 4, The Relic 5). Augmented Negotiators blocks and makes the rival discard; arm Safety Override on the blocker and the attacker is defeated when it loses. MaxTac Suppression Team stops rival Units attacking the turn they are played.' },
      { phase: 'mid', text: 'The Relic on a Unit plays a Unit costing 9 or less from your trash for free when that Unit is defeated. With Metal Over Meat in the trash (The Heist and River Ward’s trigger can put it there), let the Relic’s Unit die in a block, a fight or to Live with the Aftermath: a 15-power Smasher comes back and defeats every other Unit.' },
      { phase: 'closing', text: 'Rogue Amendiares: Preem Solo Goes Solo for 7 and attacks at once; each Gig a friendly Legend steals draws a card if even or makes the rival discard if odd. Gorilla Arms or Adrenaline Converter equipped while she is face-up comes with her and makes her a 10-power double steal. Jackie Welles: Ride or Die Choom gets +2 per even friendly Gig when he attacks.' },
    ],
    keyCards: [
      { id: 'the_relic_experimental_biochip', role: 'Gear (+3): when its Unit is defeated, play a Unit costing 9 or less from your trash for free.' },
      { id: 'adam_smasher_metal_over_meat', role: '15 power for 9 that defeats every other Unit as it enters, from hand or brought back by The Relic.' },
      { id: 'rogue_amendiares_preem_solo', role: 'Legend: Go Solo for 7; Gigs a friendly Legend steals draw a card (even) or make the rival discard (odd).' },
      { id: 'the_heist', role: 'Trashes 4 and keeps a Gear, free if its cost matches one of your Gig values.' },
      { id: 'gorilla_arms', role: 'Gear (+3): the first steal each turn takes one more rival Gig whose value none of yours shows.' },
      { id: 'safety_override', role: 'Quick: the next time a friendly Unit loses a fight this turn, the rival Unit it fought is defeated.' },
    ],
    signals: [
      { text: 'Two Units or Legends with Gear equipped by round 3', terms: ['gear-equipped', 'round'] },
      { text: 'A rival Unit defeated by Safety Override by round 4', terms: ['removal', 'round'] },
      { text: 'Adam Smasher: Metal Over Meat removes two or more rival Units at once', terms: ['sweep'] },
      { text: 'Rogue Amendiares Goes Solo and steals two or more Gigs in one attack', terms: ['go-solo', 'double-steal'] },
    ],
    risks: [
      'The Relic loop needs Metal Over Meat in your trash first (two copies in 40 cards), and its wipe takes your own Units with it.',
      'The Relic costs 5 for +3 power: on a Unit that is never defeated it is an expensive Gear.',
      'Few Units steal early: Augmented Negotiators has 2 power and Dexter DeShawn: One Last Chance 4, and the 5- to 9-cost Units come late.',
    ],
    source: 'list',
    status: 'draft',
    synergies: ['relic-loop', 'gig-spread', 'block-punish'],
  },

  'import-ladder-s1-10-jackie-judy-hanako-bbg.txt': {
    listId: '7cd8fe59c2bc6286',
    objective: 'Blue/Green draw-and-control: lower your Gigs to 1 for cheap card draw, bottom-deck or lock the rival’s Units, replay Programs with Lizzy Wizzy, and win late with Placide: Voodoo Sentinel, a 10-power double steal that bottom-decks a Unit each time it attacks.',
    plan: [
      { phase: 'early', text: 'Sell and Call on turn one. Delamain: Rideshare AI draws 2 as it enters, Three Mouths, One Desire keeps an extra card per friendly Gig at 1, and Trust No One lowers a Gig by up to 3 and draws if you hold a Gig at 1. Jackie Welles: Pour One Out For Me lowers a friendly Gig by up to 2 the first time each turn you play a Blue Unit, and every Unit in this list is Blue.' },
      { phase: 'mid', text: 'Judy Álvarez: Braindance Maestro gives a friendly Unit +1 power this turn each time you play a Braindance Program (Trust No One, Peace Offering, Three Mouths, One Desire, Chrome Reverie, Pyramid Song, Memory Relapse, Towerfall); her Spend trashes your top card and keeps it if it is a Program. Peace Offering makes value-pairs, and Hanako Arasaka: Daughter of the Emperor draws 1 per pair at the start of your turn.' },
      { phase: 'mid', text: 'Remove Units with Pyramid Song (both modes while your d4 shows 1), Les Élémens, Maman Brigitte (discard 2 Programs) and Memory Relapse, which spends one until your next turn; with less Street Cred than the rival, Towerfall removes every rival Unit of 5 power or less. Lizzy Wizzy plays a Program costing 3 or less from hand or trash for free as she enters, then blocks; Chrome Reverie and Nocturne OP55 N1 stop a Unit attacking until your next turn.' },
      { phase: 'closing', text: 'Placide costs 8 and attacks for 10: as it enters and each time it attacks, discard a Program to bottom-deck a rival Unit, before the rival can block, so it clears a Blocker and steals two Gigs in the same attack.' },
    ],
    keyCards: [
      { id: 'judy_alvarez_braindance_maestro', role: 'Legend: +1 power to a friendly Unit per Braindance Program you play; Spend trashes your top card and keeps it if it is a Program.' },
      { id: 'jackie_welles_pour_one_out_for_me', role: 'Legend: your first Blue Unit or Gear each turn lowers a friendly Gig by up to 2, and draws if it lands on 1.' },
      { id: 'delamain_rideshare_ai', role: '3-cost Unit that draws 2 as it enters.' },
      { id: 'lizzy_wizzy_delicate_weapon', role: 'Plays a Program costing 3 or less from hand or trash for free as she enters, then blocks.' },
      { id: 'towerfall', role: 'With less Street Cred than the rival, removes every rival Unit of 5 power or less.' },
      { id: 'placide_voodoo_sentinel', role: '10 power for 8: discards a Program to bottom-deck a rival Unit as it enters and on each attack.' },
    ],
    signals: [
      { text: 'A Gig at 1 by round 2', terms: ['min-gig', 'round'] },
      { text: 'Three or more extra cards drawn by round 4', terms: ['cards-drawn', 'round'] },
      { text: 'A Towerfall that removes two or more rival Units', terms: ['sweep'] },
      { text: 'Placide attacks at 10 power by round 7', terms: ['ten-power', 'round'] },
    ],
    risks: [
      'The three Delamain have 0 power and steal nothing, and Lizzy Wizzy and Jacked-In Voodoo Boy have 2: until Placide arrives, each attack steals one Gig at most.',
      'Placide needs a Program in hand to discard for its bottom-deck; late in a long game it may attack with nothing to throw away.',
      'Hanako’s swap gives you the rival’s higher Gig, which can lift your Street Cred above theirs and cost Towerfall its second mode.',
    ],
    source: 'list',
    status: 'draft',
    synergies: ['min-gig', 'braindance', 'low-cred'],
  },

  'import-collectors-campus-friendly-2-smasher-v-saburo-rrg.txt': {
    listId: 'c3305790a4c49adf',
    objective: 'Red/Green Arasaka curve: a 4-cost Unit every turn, removal for blockers, then Yorinobu Arasaka: Steel Dragon and a Go Solo Adam Smasher: Ender of Legends attacking for 10 with Saburo face-up.',
    plan: [
      { phase: 'early', text: 'Sell and Call on turn one, then 6th Street Recruits, Pepe Najarro: Working Doubles or Meredith Stout: Stone Cold Corpo at 4; Mantis Blades and Satori: Sword of Saburo go on them. Industrial Assembly raises a Gig by up to 4 and draws 1 if you control a Gig with 8+ value; Peace Offering sets a Gig to another Gig’s value and draws 1 with a value-pair, which also lets Pepe Najarro ready Adam Smasher when he attacks.' },
      { phase: 'mid', text: 'Clear blockers with Bonnie and Clyde (a rival Unit with power 4 or less), Memory Relapse (spend a rival Unit; it can’t ready until your next turn) and Carnage at the Colosseum (a rival Unit with less power than a friendly Unit, 1 €$ cheaper per friendly 8+ Gig). Synapse Burnout gives a Unit +1 power per friendly face-up Legend in a fight. V: Streetkid’s Call trashes 3 and returns a BRAINDANCE Program, such as Bonnie and Clyde or Carnage, from your trash to your hand.' },
      { phase: 'closing', text: 'With Saburo face-up, Yorinobu (who plays a Unit costing 4 or less from your hand or trash for free) and a Go Solo Adam Smasher (who defeats a rival Unit) attack for 10, and Animals Wrecker is 10 on its own: each steals two Gigs. MaxTac AV may swap a friendly Gig with a rival Gig.' },
    ],
    keyCards: [
      { id: 'saburo_arasaka_stubborn_patriarch', role: 'Legend: friendly ARASAKA Units have +1 power while attacking, so Yorinobu and a Go Solo Adam Smasher steal two.' },
      { id: 'adam_smasher_ender_of_legends', role: 'Legend: Go Solo for 9 defeats a rival Unit and attacks at once.' },
      { id: 'v_streetkid', role: 'Legend: Call trashes 3 and returns a BRAINDANCE Program from your trash.' },
      { id: 'yorinobu_arasaka_steel_dragon', role: 'Plays a Unit costing 4 or less from hand or trash for free; 10 power attacking with Saburo.' },
      { id: 'animals_wrecker', role: '10 power for 6: a double steal with no help.' },
      { id: 'carnage_at_the_colosseum', role: 'Defeats a rival Unit with less power than a friendly Unit, cheaper with 8+ Gigs.' },
    ],
    signals: [
      { text: 'A 4-cost Unit on curve by round 2', terms: ['unit-on-curve', 'round'] },
      { text: 'Saburo face-up before the first Yorinobu or Adam Smasher attack', terms: ['legend-face-up'] },
      { text: 'A two-Gig steal by round 6', terms: ['double-steal', 'ten-power', 'round'] },
      { text: 'Gig lead held entering round 5', terms: ['gig-lead', 'round'] },
    ],
    risks: [
      'Saburo only boosts ARASAKA Units (Yorinobu and Adam Smasher); the 4-cost Units stay at 5 or 6 power unless they carry Gear.',
      'No Unit costs less than 4: a hand without one has only Gear and Programs to play in the first rounds.',
      'Bonnie and Clyde reaches power 4 or less and Carnage needs a bigger friendly Unit on the field: a large rival Unit facing an empty board has to be answered by Adam Smasher.',
    ],
    source: 'list',
    status: 'draft',
  },

  'import-showdown-2026-11-29-dexter-jackie-padre-rgg.txt': {
    listId: '58c0dce89f5900fd',
    objective: 'Green/Red spend-and-punish: spend the rival’s Units with Memory Relapse, Padre and (Don’t Fear) The Reaper, defeat them with Wild in the Streets and Overwatch: Panam’s Gift, and steal with MaxTac AV, Johnny Silverhand and Saul Bright: Stormrider.',
    plan: [
      { phase: 'early', text: 'Sell and Call on turn one. Corpo Security (it can’t attack) and Meredith Stout: Stone Cold Corpo block; Sandevistan readies its Unit at the end of your turn, so an attacker still stands ready on the rival’s turn. Dexter DeShawn: Off the Grid’s Call gives a Unit +2 power or draws 1, and Fool on the Hill and Panam Palmer: Strength Through Family keep cards coming.' },
      { phase: 'mid', text: 'A rival Unit that attacked on its turn is still spent on yours, and Memory Relapse or Padre’s Call spends another. Wild in the Streets defeats a spent Unit, Overwatch: Panam’s Gift does it at Quick speed by discarding a card costing at least as much, and (Don’t Fear) The Reaper spends every rival Unit, then defeats one. Detonate defeats a rival Gear with power 2 or less.' },
      { phase: 'closing', text: 'MaxTac AV (8 power) may swap a friendly Gig with a rival Gig, and a Mantis Blades or Satori: Sword of Saburo on it or on Johnny Silverhand: Never Stop Fighting makes a 10-power double steal. Saul Bright gives your other attackers +2 and readies up to three Units at the end of your turn. MaxTac Squadron, Synapse Burnout and Panam Palmer all gain from face-up Legends.' },
    ],
    keyCards: [
      { id: 'padre_man_of_the_cross', role: 'Legend: Call spends a rival Unit or draws; Spend sets a Gig to another player’s Gig value.' },
      { id: 'don_t_fear_the_reaper', role: 'Spends every rival Unit, then defeats a spent one.' },
      { id: 'wild_in_the_streets', role: 'Defeats a spent Unit.' },
      { id: 'overwatch_panam_s_gift', role: 'Gear: at Quick speed, discard a card to defeat a spent rival Unit costing that much or less.' },
      { id: 'maxtac_av', role: '8 power for 5 that may swap a friendly Gig with a rival Gig.' },
      { id: 'saul_bright_stormrider', role: '14 power for 8: other attackers +2, and up to three Units ready at the end of your turn.' },
    ],
    signals: [
      { text: 'A rival Unit defeated by Wild in the Streets, Overwatch or The Reaper by round 4', terms: ['removal', 'round'] },
      { text: 'Two friendly Legends face-up by round 4', terms: ['legend-face-up', 'round'] },
      { text: 'A two-Gig steal by round 6', terms: ['double-steal', 'round'] },
    ],
    risks: [
      'Wild in the Streets and Overwatch need a spent target: a rival who keeps its Units home and ready dodges them until Memory Relapse, Padre or The Reaper spends one.',
      'Without Gear, Saul Bright or Dexter DeShawn: Off the Grid’s Call (a friendly Unit +2 power this turn) no Unit reaches 10 power, so most attacks steal one Gig.',
      'The list runs 41 cards, one over the minimum.',
    ],
    source: 'list',
    status: 'draft',
    synergies: ['spend-punish', 'legends-up'],
  },

  'import-showdown-week-dec-3-4-smasher-v-saburo-rrg.txt': {
    listId: 'a4b9b4ef8cf2126f',
    objective: 'Red/Green Arasaka curve: 4-cost Units each turn, removal for blockers, and Yorinobu Arasaka: Steel Dragon, a Go Solo Adam Smasher: Ender of Legends and Animals Wrecker stealing two Gigs at a time.',
    plan: [
      { phase: 'early', text: 'Sell and Call on turn one, then 6th Street Recruits, Pepe Najarro: Working Doubles, Meredith Stout: Stone Cold Corpo or Maelstrom Zealots at 4, with Mantis Blades or Satori: Sword of Saburo on them. Industrial Assembly raises a Gig by up to 4 and draws with an 8+ Gig; Peace Offering copies a Gig’s value and draws with a value-pair, so Pepe readies your MERC Legends when he attacks.' },
      { phase: 'mid', text: 'Bonnie and Clyde defeats a rival Unit with power 4 or less, Memory Relapse spends one until your next turn, Carnage at the Colosseum defeats one with less power than a friendly Unit (cheaper per friendly 8+ Gig). Maelstrom Zealots has 0 power, but the rival Unit that beats it in a fight is defeated too. V: Streetkid’s Call returns a BRAINDANCE Program from the trash after trashing 3.' },
      { phase: 'closing', text: 'With Saburo face-up, Yorinobu (who replays a Unit costing 4 or less for free) and a Go Solo Adam Smasher (who defeats a rival Unit) attack for 10; Animals Wrecker is 10 on its own. MaxTac AV may swap a friendly Gig with a rival Gig.' },
    ],
    keyCards: [
      { id: 'saburo_arasaka_stubborn_patriarch', role: 'Legend: friendly ARASAKA Units have +1 power while attacking.' },
      { id: 'adam_smasher_ender_of_legends', role: 'Legend: Go Solo for 9 defeats a rival Unit and attacks at once.' },
      { id: 'yorinobu_arasaka_steel_dragon', role: 'Plays a Unit costing 4 or less from hand or trash for free; 10 power attacking with Saburo.' },
      { id: 'animals_wrecker', role: '10 power for 6.' },
      { id: 'bonnie_and_clyde', role: 'Defeats a rival Unit with power 4 or less (two when a rival leads by 2 Gigs).' },
    ],
    signals: [
      { text: 'A 4-cost Unit on curve by round 2', terms: ['unit-on-curve', 'round'] },
      { text: 'A rival blocker removed by a Program by round 4', terms: ['removal', 'round'] },
      { text: 'A two-Gig steal by round 6', terms: ['double-steal', 'ten-power', 'round'] },
    ],
    risks: [
      'Saburo boosts only Yorinobu and Adam Smasher; the other Units need Gear to reach 10.',
      'No Unit costs less than 4, so slow hands play only Gear and Programs at first.',
    ],
    source: 'list',
    status: 'draft',
    synergies: ['braindance', 'high-gig', 'value-pair'],
  },

  'import-showdown-week-dec-3-29-v-jackie-padre-rgg.txt': {
    listId: '6b61876bfbb38f7c',
    objective: 'Green/Red spend-and-punish with Blockers: hold the board with Corpo Security, La Llorona and Riot Shield, spend rival Units and defeat them with Wild in the Streets, Overwatch: Panam’s Gift and (Don’t Fear) The Reaper, and steal with MaxTac AV and Johnny Silverhand.',
    plan: [
      { phase: 'early', text: 'Sell and Call on turn one. Corpo Security, Meredith Stout: Stone Cold Corpo, La Llorona: Ghost of the Past and a Unit carrying Riot Shield block; Riot Shield also makes the rival pay 2 more to Go Solo. Sandevistan readies its Unit at the end of your turn, so your attacker is still ready on the rival’s turn.' },
      { phase: 'mid', text: 'A rival Unit that attacked is still spent on your turn; Memory Relapse (which draws on an even Street Cred) and Padre’s Call spend others. Wild in the Streets defeats a spent Unit, Overwatch does it at Quick speed by discarding a card costing at least as much, and The Reaper spends every rival Unit, then defeats one. V: Streetkid’s Call trashes 3 and returns Memory Relapse or Peace Offering.' },
      { phase: 'closing', text: 'Peace Offering makes a value-pair (Padre’s Spend can too, when a rival Gig shows the value of one of yours): Pepe Najarro: Working Doubles then readies Jackie and V when it attacks. MaxTac AV (8) and Johnny Silverhand: Never Stop Fighting (8, readies after his first won fight each turn) steal two with a Mantis Blades or Satori: Sword of Saburo. Jackie Welles: Mama’s Favorite, face-up, can be removed for 1 €$ in place of a friendly Unit being defeated.' },
    ],
    keyCards: [
      { id: 'padre_man_of_the_cross', role: 'Legend: Call spends a rival Unit or draws; Spend sets a Gig to another player’s Gig value.' },
      { id: 'jackie_welles_mama_s_favorite', role: 'Legend: Go Solo for 6 as an 8-power Unit; can take a friendly Unit’s defeat for 1 €$.' },
      { id: 'don_t_fear_the_reaper', role: 'Spends every rival Unit, then defeats a spent one.' },
      { id: 'overwatch_panam_s_gift', role: 'Gear: at Quick speed, discard a card to defeat a spent rival Unit costing that much or less.' },
      { id: 'sandevistan', role: 'Gear: readies its Unit at the end of your turn.' },
      { id: 'maxtac_av', role: '8 power for 5 that may swap a friendly Gig with a rival Gig.' },
    ],
    signals: [
      { text: 'A ready Blocker on every rival turn from round 2', terms: ['ready-blocker', 'round'] },
      { text: 'Two rival Units defeated by Wild in the Streets, Overwatch or The Reaper by round 5', terms: ['removal', 'round'] },
      { text: 'A value-pair when Pepe Najarro attacks', terms: ['value-pair'] },
      { text: 'A Gig lead by round 6', terms: ['gig-lead', 'round'] },
    ],
    risks: [
      'The spend payoffs need a spent target: a rival who keeps its Units ready gives Wild in the Streets and Overwatch nothing until Memory Relapse, Padre or The Reaper spends one.',
      'Corpo Security can’t attack and La Llorona has 3 power: steals come from MaxTac AV, Johnny and Pepe.',
    ],
    source: 'list',
    status: 'draft',
    synergies: ['spend-punish', 'braindance', 'value-pair'],
  },

  'import-showdown-week-dec-3-25-v-jackie-padre-rgg.txt': {
    listId: '59d16d3a820f6ef2',
    objective: 'Green/Red spend-and-punish: Blockers early, spent rival Units defeated by three Wild in the Streets, Overwatch: Panam’s Gift and (Don’t Fear) The Reaper, and Gear on MaxTac AV and Johnny Silverhand to steal.',
    plan: [
      { phase: 'early', text: 'Sell and Call on turn one. Block with Corpo Security, La Llorona: Ghost of the Past (two copies: it raises a Gig by up to 3 each time it blocks), Meredith Stout: Stone Cold Corpo or a Unit with Riot Shield. Sandevistan readies its Unit at the end of your turn, and Industrial Assembly raises a Gig by up to 4.' },
      { phase: 'mid', text: 'Rival Units that attacked stay spent through your turn; Memory Relapse and Padre’s Call spend more. Wild in the Streets defeats a spent Unit, Overwatch does it at Quick speed by discarding a card costing at least as much, and The Reaper spends every rival Unit, then defeats one. V: Streetkid’s Call trashes 3 and returns a BRAINDANCE Program.' },
      { phase: 'closing', text: 'Peace Offering makes a value-pair (Padre’s Spend can too, when a rival Gig shows the value of one of yours) for Pepe Najarro: Working Doubles. MaxTac AV may swap a friendly Gig with a rival Gig, and with Mantis Blades or Satori: Sword of Saburo it or Johnny Silverhand: Never Stop Fighting attacks for 10. Jackie Welles: Mama’s Favorite Goes Solo for 6 as an 8-power attacker.' },
    ],
    keyCards: [
      { id: 'padre_man_of_the_cross', role: 'Legend: Call spends a rival Unit or draws; Spend sets a Gig to another player’s Gig value.' },
      { id: 'wild_in_the_streets', role: 'Defeats a spent Unit (three copies).' },
      { id: 'don_t_fear_the_reaper', role: 'Spends every rival Unit, then defeats a spent one.' },
      { id: 'la_llorona_ghost_of_the_past', role: 'Blocker that raises a Gig by up to 3 when it blocks.' },
      { id: 'johnny_silverhand_never_stop_fighting', role: '8 power for 6: readies after his first won fight each turn.' },
    ],
    signals: [
      { text: 'A ready Blocker on the rival’s turn by round 2', terms: ['ready-blocker', 'round'] },
      { text: 'Two rival Units defeated by card effects by round 5', terms: ['removal', 'round'] },
      { text: 'A two-Gig steal by round 6', terms: ['double-steal', 'round'] },
    ],
    risks: [
      'Wild in the Streets and Overwatch do nothing against a board of ready Units until something spends them.',
      'Only MaxTac AV and Johnny reach 10 power, and only with Gear.',
    ],
    source: 'list',
    status: 'draft',
    synergies: ['spend-punish', 'braindance', 'value-pair'],
  },

  'import-showdown-week-dec-3-28-v-jackie-padre-rgg.txt': {
    listId: 'ac74a0cbb56fc366',
    objective: 'Green/Red spend-and-punish with full sets of Industrial Assembly, Peace Offering, Memory Relapse and Overwatch: Panam’s Gift: spend the rival’s Units, defeat them, and steal with MaxTac AV and Pepe Najarro.',
    plan: [
      { phase: 'early', text: 'Sell and Call on turn one. Corpo Security and Meredith Stout: Stone Cold Corpo block, MaxTac Squadron readies a face-up Legend at the end of your turn when it is spent, and Sandevistan readies its own Unit then. Industrial Assembly raises a Gig by up to 4 and Peace Offering copies one Gig’s value onto another.' },
      { phase: 'mid', text: 'A rival Unit that attacked is still spent on your turn; Memory Relapse and Padre’s Call spend others. Wild in the Streets defeats a spent Unit, Overwatch does it at Quick speed (discard a card costing at least as much), and (Don’t Fear) The Reaper spends every rival Unit, then defeats one.' },
      { phase: 'closing', text: 'With a value-pair, Pepe Najarro: Working Doubles readies Jackie and V when it attacks. MaxTac AV may swap a friendly Gig with a rival Gig; with Mantis Blades or Satori: Sword of Saburo, it or Johnny Silverhand: Never Stop Fighting steals two. V: Streetkid’s Call returns a BRAINDANCE Program from the trash.' },
    ],
    keyCards: [
      { id: 'padre_man_of_the_cross', role: 'Legend: Call spends a rival Unit or draws; Spend sets a Gig to another player’s Gig value.' },
      { id: 'overwatch_panam_s_gift', role: 'Gear: at Quick speed, discard a card to defeat a spent rival Unit costing that much or less.' },
      { id: 'memory_relapse', role: 'Spends a rival Unit until your next turn; draws with an even Street Cred.' },
      { id: 'don_t_fear_the_reaper', role: 'Spends every rival Unit, then defeats a spent one.' },
      { id: 'maxtac_av', role: '8 power for 5 that may swap a friendly Gig with a rival Gig.' },
    ],
    signals: [
      { text: 'A rival Unit spent by Memory Relapse or Padre and defeated the same turn by round 4', terms: ['removal', 'round'] },
      { text: 'A value-pair by round 3', terms: ['value-pair', 'round'] },
      { text: 'A Gig lead by round 6', terms: ['gig-lead', 'round'] },
    ],
    risks: [
      'Only two Johnny Silverhand and three MaxTac AV hit 8 power; without Gear every steal takes one Gig.',
      'The payoffs need spent targets: a rival who holds its Units back is slower to punish.',
    ],
    source: 'list',
    status: 'draft',
    synergies: ['spend-punish', 'braindance', 'value-pair'],
  },

  'import-showdown-week-dec-3-21-v-jackie-padre-rgg.txt': {
    listId: '12ea0608135e3a85',
    objective: 'Green/Red spend-and-punish that leans on face-up Legends: spend and defeat the rival’s Units, ready Jackie and V with Pepe Najarro and MaxTac Squadron, and steal with MaxTac AV and three Johnny Silverhand.',
    plan: [
      { phase: 'early', text: 'Sell and Call on turn one. Corpo Security and Meredith Stout: Stone Cold Corpo block; MaxTac Squadron readies a face-up Legend at the end of your turn when it is spent, and Sandevistan readies its own Unit then. Peace Offering copies a Gig’s value: Pepe Najarro: Working Doubles with a value-pair readies up to two MERC Legends when it attacks.' },
      { phase: 'mid', text: 'Memory Relapse and Padre’s Call spend rival Units; Units that attacked are spent already. Wild in the Streets defeats a spent Unit, Overwatch: Panam’s Gift does it at Quick speed by discarding a card costing at least as much, and (Don’t Fear) The Reaper spends them all, then defeats one. Synapse Burnout gives a Unit +1 power per friendly face-up Legend while it fights.' },
      { phase: 'closing', text: 'Johnny Silverhand: Never Stop Fighting readies after his first won fight each turn and wins every fight against a CORPO Unit; with Mantis Blades or Satori: Sword of Saburo he, or MaxTac AV, steals two. Jackie Welles: Mama’s Favorite Goes Solo for 6, or takes a friendly Unit’s defeat for 1 €$.' },
    ],
    keyCards: [
      { id: 'padre_man_of_the_cross', role: 'Legend: Call spends a rival Unit or draws; Spend sets a Gig to another player’s Gig value.' },
      { id: 'maxtac_squadron', role: '4 power for 3: readies a face-up Legend at the end of your turn when it is spent.' },
      { id: 'pepe_najarro_working_doubles', role: 'With a value-pair, readies up to two MERC Legends when it attacks.' },
      { id: 'don_t_fear_the_reaper', role: 'Spends every rival Unit, then defeats a spent one.' },
      { id: 'johnny_silverhand_never_stop_fighting', role: '8 power for 6: readies after his first won fight each turn.' },
    ],
    signals: [
      { text: 'Two friendly Legends face-up by round 4', terms: ['legend-face-up', 'round'] },
      { text: 'Two rival Units defeated by card effects by round 5', terms: ['removal', 'round'] },
      { text: 'A two-Gig steal by round 6', terms: ['double-steal', 'round'] },
    ],
    risks: [
      'Synapse Burnout and MaxTac Squadron do little before your Legends are face-up.',
      'The spend payoffs need spent targets; a rival holding its Units back dodges Wild in the Streets and Overwatch.',
    ],
    source: 'list',
    status: 'draft',
    synergies: ['spend-punish', 'braindance', 'value-pair', 'legends-up'],
  },

  'import-showdown-week-dec-3-13-v-jackie-padre-rgg.txt': {
    listId: '3dfb72838f01ac76',
    objective: 'Green/Red spend-and-punish: spend and defeat the rival’s Units, keep Jackie and V ready with Pepe Najarro and MaxTac Squadron, and steal with Gear on MaxTac AV and Johnny Silverhand.',
    plan: [
      { phase: 'early', text: 'Sell and Call on turn one. Corpo Security, La Llorona: Ghost of the Past and Meredith Stout: Stone Cold Corpo block; MaxTac Squadron readies a face-up Legend at the end of your turn when it is spent, and Sandevistan readies its own Unit then. Mantis Blades and Satori: Sword of Saburo (three each) arm the attackers.' },
      { phase: 'mid', text: 'Memory Relapse and Padre’s Call spend rival Units, and Units that attacked are spent already. Wild in the Streets defeats a spent Unit, Overwatch: Panam’s Gift does it at Quick speed by discarding a card costing at least as much, and (Don’t Fear) The Reaper spends them all, then defeats one. Synapse Burnout adds +1 power per friendly face-up Legend in a fight.' },
      { phase: 'closing', text: 'Peace Offering makes a value-pair (Padre’s Spend can too, when a rival Gig shows the value of one of yours), so Pepe Najarro: Working Doubles readies Jackie and V when it attacks. MaxTac AV and Johnny Silverhand: Never Stop Fighting reach 10 with a Gear; Satori draws each time its Unit wins a fight against a rival Unit.' },
    ],
    keyCards: [
      { id: 'padre_man_of_the_cross', role: 'Legend: Call spends a rival Unit or draws; Spend sets a Gig to another player’s Gig value.' },
      { id: 'wild_in_the_streets', role: 'Defeats a spent Unit.' },
      { id: 'don_t_fear_the_reaper', role: 'Spends every rival Unit, then defeats a spent one.' },
      { id: 'satori_sword_of_saburo', role: 'Gear (+2): draws when its Unit wins a fight against a rival Unit.' },
      { id: 'johnny_silverhand_never_stop_fighting', role: '8 power for 6: readies after his first won fight each turn.' },
    ],
    signals: [
      { text: 'Two Units with Gear equipped by round 4', terms: ['gear-equipped', 'round'] },
      { text: 'Two rival Units defeated by card effects by round 5', terms: ['removal', 'round'] },
      { text: 'A two-Gig steal by round 6', terms: ['double-steal', 'round'] },
    ],
    risks: [
      'The spend payoffs need spent targets; a rival who keeps its Units ready is slower to punish.',
      'Without Gear the biggest attackers have 8 power (MaxTac AV, Johnny, a Go Solo Jackie), so nothing steals two.',
    ],
    source: 'list',
    status: 'draft',
    synergies: ['spend-punish', 'braindance', 'value-pair', 'legends-up'],
  },

  'import-showdown-2026-12-01-smasher-saburo-v-rrg.txt': {
    listId: '65f5f34a3783564e',
    objective: 'Red/Green Arasaka curve with defence: Blockers and Units that punish a lost fight, removal for blockers, then Yorinobu Arasaka: Steel Dragon and a Go Solo Adam Smasher: Ender of Legends at 10 power with Saburo face-up.',
    plan: [
      { phase: 'early', text: 'Sell and Call on turn one, then Pepe Najarro: Working Doubles, Meredith Stout: Stone Cold Corpo or Maelstrom Zealots at 4. Riot Shield makes a Blocker and makes the rival pay 2 more to Go Solo; Deadman Transmitter is defeated in place of its Unit. Industrial Assembly raises a Gig by up to 4, Peace Offering copies a Gig’s value.' },
      { phase: 'mid', text: 'Bonnie and Clyde defeats a rival Unit with power 4 or less, Memory Relapse spends one until your next turn, and Carnage at the Colosseum defeats one with less power than a friendly Unit (cheaper per friendly 8+ Gig). Maelstrom Zealots has 0 power, but the rival Unit that beats it in a fight is defeated. V: Streetkid’s Call returns a BRAINDANCE Program after trashing 3.' },
      { phase: 'closing', text: 'With Saburo face-up, Yorinobu (who plays a Unit costing 4 or less from hand or trash for free) and a Go Solo Adam Smasher (who defeats a rival Unit) attack for 10; Animals Wrecker is 10 on its own. MaxTac AV may swap a friendly Gig with a rival Gig.' },
    ],
    keyCards: [
      { id: 'saburo_arasaka_stubborn_patriarch', role: 'Legend: friendly ARASAKA Units have +1 power while attacking.' },
      { id: 'adam_smasher_ender_of_legends', role: 'Legend: Go Solo for 9 defeats a rival Unit and attacks at once.' },
      { id: 'yorinobu_arasaka_steel_dragon', role: 'Plays a Unit costing 4 or less from hand or trash for free; 10 power attacking with Saburo.' },
      { id: 'maelstrom_zealots', role: '0 power for 4: defeats the rival Unit that wins a fight against it.' },
      { id: 'carnage_at_the_colosseum', role: 'Defeats a rival Unit with less power than a friendly Unit, cheaper with 8+ Gigs.' },
    ],
    signals: [
      { text: 'A ready Blocker on the rival’s turn by round 3', terms: ['ready-blocker', 'round'] },
      { text: 'A rival Unit defeated by a Program or Maelstrom Zealots by round 4', terms: ['removal', 'round'] },
      { text: 'A two-Gig steal by round 6', terms: ['double-steal', 'ten-power', 'round'] },
    ],
    risks: [
      'Fewer threats than the other Smasher / Saburo lists: two Animals Wrecker and no 6th Street Recruits, so Yorinobu and Adam Smasher carry the steals.',
      'Maelstrom Zealots steals nothing (0 power).',
    ],
    source: 'list',
    status: 'draft',
    synergies: ['braindance', 'high-gig', 'value-pair'],
  },

  'import-showdown-2026-12-01-jackie-padre-v-rgg.txt': {
    listId: 'a32762cac2547cc9',
    objective: 'Green/Red spend-and-punish with extra removal: three Corpo Security and Overwatch: Panam’s Gift on defence, Royce: Don’t Call Me Simon and the spend payoffs to clear the board, and MaxTac AV and Johnny Silverhand to steal.',
    plan: [
      { phase: 'early', text: 'Sell and Call on turn one. Corpo Security (three; it can’t attack) and Meredith Stout: Stone Cold Corpo block. MaxTac Squadron readies a face-up Legend at the end of your turn when it is spent, Sandevistan readies its own Unit then. Industrial Assembly raises a Gig by up to 4 and Peace Offering copies a Gig’s value.' },
      { phase: 'mid', text: 'Royce: Don’t Call Me Simon defeats a rival Unit with power 2 or less as it enters (3 or less with more Street Cred than a rival). Memory Relapse and Padre’s Call spend rival Units; Wild in the Streets defeats a spent one, Overwatch does it at Quick speed by discarding a card costing at least as much, and (Don’t Fear) The Reaper spends them all, then defeats one.' },
      { phase: 'closing', text: 'MaxTac AV may swap a friendly Gig with a rival Gig; with Mantis Blades or Satori: Sword of Saburo it, or Johnny Silverhand: Never Stop Fighting, steals two. Jackie Welles: Mama’s Favorite Goes Solo for 6, or takes a friendly Unit’s defeat for 1 €$. V: Streetkid’s Call returns a BRAINDANCE Program from the trash.' },
    ],
    keyCards: [
      { id: 'padre_man_of_the_cross', role: 'Legend: Call spends a rival Unit or draws; Spend sets a Gig to another player’s Gig value.' },
      { id: 'overwatch_panam_s_gift', role: 'Gear: at Quick speed, discard a card to defeat a spent rival Unit costing that much or less.' },
      { id: 'royce_don_t_call_me_simon', role: 'Defeats a rival Unit with power 2 or less as it enters (3 with more Street Cred).' },
      { id: 'don_t_fear_the_reaper', role: 'Spends every rival Unit, then defeats a spent one.' },
      { id: 'corpo_security', role: '2-cost Blocker that can’t attack.' },
    ],
    signals: [
      { text: 'A ready Blocker on the rival’s turn by round 2', terms: ['ready-blocker', 'round'] },
      { text: 'Three rival Units removed by card effects by round 6', terms: ['removal', 'round'] },
      { text: 'A Gig lead by round 6', terms: ['gig-lead', 'round'] },
    ],
    risks: [
      'Only one Pepe Najarro, so value-pairs matter less here and the Legends are seldom readied.',
      'Few attackers: three Corpo Security can’t attack, and the steals rest on two MaxTac AV, two Johnny and Jackie.',
    ],
    source: 'list',
    status: 'draft',
    synergies: ['spend-punish', 'braindance', 'value-pair'],
  },

  'import-collectors-campus-friendly-6-v-jackie-padre-rgg.txt': {
    listId: '635c9676e9444f6a',
    objective: 'Green/Red spend-and-punish: Blockers and Riot Shield early, spent rival Units defeated by Wild in the Streets, Overwatch: Panam’s Gift and (Don’t Fear) The Reaper, and three Pepe Najarro, MaxTac AV and Johnny Silverhand to steal.',
    plan: [
      { phase: 'early', text: 'Sell and Call on turn one. Corpo Security, Meredith Stout: Stone Cold Corpo and a Unit carrying Riot Shield block (Riot Shield also makes the rival pay 2 more to Go Solo). MaxTac Squadron readies a face-up Legend at the end of your turn when it is spent, and Sandevistan readies its own Unit then. Fool on the Hill gives you the top 2 cards or 2 fresh ones, the rival’s choice.' },
      { phase: 'mid', text: 'Memory Relapse and Padre’s Call spend rival Units, and Units that attacked are spent already. Wild in the Streets defeats a spent Unit, Overwatch does it at Quick speed by discarding a card costing at least as much, and The Reaper spends every rival Unit, then defeats one.' },
      { phase: 'closing', text: 'Peace Offering makes a value-pair (Padre’s Spend can too, when a rival Gig shows the value of one of yours), so Pepe Najarro: Working Doubles readies Jackie and V when it attacks. MaxTac AV may swap a friendly Gig with a rival Gig; with a Mantis Blades or Satori: Sword of Saburo it, or Johnny Silverhand: Never Stop Fighting, steals two.' },
    ],
    keyCards: [
      { id: 'padre_man_of_the_cross', role: 'Legend: Call spends a rival Unit or draws; Spend sets a Gig to another player’s Gig value.' },
      { id: 'pepe_najarro_working_doubles', role: '6 power for 4: with a value-pair, readies up to two MERC Legends when it attacks.' },
      { id: 'don_t_fear_the_reaper', role: 'Spends every rival Unit, then defeats a spent one.' },
      { id: 'overwatch_panam_s_gift', role: 'Gear: at Quick speed, discard a card to defeat a spent rival Unit costing that much or less.' },
      { id: 'maxtac_av', role: '8 power for 5 that may swap a friendly Gig with a rival Gig.' },
    ],
    signals: [
      { text: 'A value-pair by round 3', terms: ['value-pair', 'round'] },
      { text: 'Two rival Units defeated by card effects by round 5', terms: ['removal', 'round'] },
      { text: 'A Gig lead by round 6', terms: ['gig-lead', 'round'] },
    ],
    risks: [
      'The spend payoffs need spent targets; a rival who keeps its Units ready dodges them until something spends one.',
      'The list runs 41 cards, one over the minimum.',
    ],
    source: 'list',
    status: 'draft',
    synergies: ['spend-punish', 'braindance', 'value-pair'],
  },

  'import-showdown-week-dec-3-1-smasher-v-padre-rrg.txt': {
    listId: '50897182de4f4b5f',
    objective: 'Red/Green curve with Padre: 4-cost Units each turn, removal for blockers, Gig values set by Padre and Peace Offering, then Animals Wrecker, Yorinobu Arasaka: Steel Dragon and a Go Solo Adam Smasher: Ender of Legends carrying Gear.',
    plan: [
      { phase: 'early', text: 'Sell and Call on turn one, then 6th Street Recruits, Pepe Najarro: Working Doubles or Meredith Stout: Stone Cold Corpo at 4, with Mantis Blades or Satori: Sword of Saburo. Valentino Street Racer gives another Unit costing 5 or less Adrenaline, so it attacks the turn it is played. Industrial Assembly raises a Gig by up to 4 and draws with an 8+ Gig.' },
      { phase: 'mid', text: 'Padre’s Spend sets a Gig to another player’s Gig value and Peace Offering copies one: a value-pair lets Pepe ready Adam Smasher and V when it attacks, and a copied 8+ Gig makes Carnage at the Colosseum cheaper. Bonnie and Clyde, Memory Relapse and Carnage clear blockers; Padre’s Call spends a rival Unit, and V: Streetkid’s Call returns a BRAINDANCE Program after trashing 3.' },
      { phase: 'closing', text: 'Animals Wrecker attacks for 10 on its own. Yorinobu (9) and Adam Smasher (9, defeating a rival Unit as he Goes Solo) need a Gear for 10: equip Smasher while he is a face-up Legend and it comes with him. Synapse Burnout gives +1 power per face-up Legend in a fight.' },
    ],
    keyCards: [
      { id: 'padre_man_of_the_cross', role: 'Legend: Call spends a rival Unit or draws; Spend sets a Gig to another player’s Gig value.' },
      { id: 'adam_smasher_ender_of_legends', role: 'Legend: Go Solo for 9 defeats a rival Unit and attacks at once.' },
      { id: 'animals_wrecker', role: '10 power for 6: a double steal with no help.' },
      { id: 'yorinobu_arasaka_steel_dragon', role: 'Plays a Unit costing 4 or less from hand or trash for free.' },
      { id: 'carnage_at_the_colosseum', role: 'Defeats a rival Unit with less power than a friendly Unit, cheaper with 8+ Gigs.' },
    ],
    signals: [
      { text: 'A 4-cost Unit on curve by round 2', terms: ['unit-on-curve', 'round'] },
      { text: 'A value-pair by round 3', terms: ['value-pair', 'round'] },
      { text: 'A two-Gig steal by round 6', terms: ['double-steal', 'ten-power', 'round'] },
    ],
    risks: [
      'Without Saburo, Yorinobu and Adam Smasher stay at 9: they need Gear to steal two.',
      'Only the two Valentino Street Racer cost less than 4: slow hands play Gear and Programs at first.',
    ],
    source: 'list',
    status: 'draft',
    synergies: ['braindance', 'high-gig', 'value-pair'],
  },

  'import-showdown-2026-11-29-smasher-saburo-v-rrg.txt': {
    listId: '9b9dc6b4592dfd00',
    objective: 'Red/Green Arasaka curve without value-pairs: 4-cost Units, removal and Maelstrom Zealots against attackers, then Yorinobu Arasaka: Steel Dragon, Minotaur and a Go Solo Adam Smasher: Ender of Legends at 10 power with Saburo face-up.',
    plan: [
      { phase: 'early', text: 'Sell and Call on turn one, then 6th Street Recruits, Pepe Najarro: Working Doubles, Meredith Stout: Stone Cold Corpo or Maelstrom Zealots at 4. Riot Shield makes a Blocker and makes the rival pay 2 more to Go Solo; Detonate defeats a rival Gear with power 2 or less. Industrial Assembly raises a Gig by up to 4 and draws with an 8+ Gig.' },
      { phase: 'mid', text: 'Bonnie and Clyde defeats a rival Unit with power 4 or less, Memory Relapse spends one until your next turn, Carnage at the Colosseum defeats one with less power than a friendly Unit (cheaper per friendly 8+ Gig). Maelstrom Zealots has 0 power, but the rival Unit that beats it in a fight is defeated. V: Streetkid’s Call returns a BRAINDANCE Program after trashing 3.' },
      { phase: 'closing', text: 'With Saburo face-up, Yorinobu, Minotaur (which defeats a rival Unit with power 5 or less as it enters when your Street Cred is higher) and a Go Solo Adam Smasher all attack for 10; Animals Wrecker is 10 on its own.' },
    ],
    keyCards: [
      { id: 'saburo_arasaka_stubborn_patriarch', role: 'Legend: friendly ARASAKA Units have +1 power while attacking.' },
      { id: 'adam_smasher_ender_of_legends', role: 'Legend: Go Solo for 9 defeats a rival Unit and attacks at once.' },
      { id: 'yorinobu_arasaka_steel_dragon', role: 'Plays a Unit costing 4 or less from hand or trash for free; 10 power attacking with Saburo.' },
      { id: 'animals_wrecker', role: '10 power for 6.' },
      { id: 'maelstrom_zealots', role: '0 power for 4: defeats the rival Unit that wins a fight against it.' },
    ],
    signals: [
      { text: 'A 4-cost Unit on curve by round 2', terms: ['unit-on-curve', 'round'] },
      { text: 'Saburo face-up before the first Yorinobu or Adam Smasher attack', terms: ['legend-face-up'] },
      { text: 'A two-Gig steal by round 6', terms: ['double-steal', 'ten-power', 'round'] },
    ],
    risks: [
      'No Peace Offering: Pepe Najarro readies Legends only when a value-pair happens by itself.',
      'Maelstrom Zealots steals nothing, and Saburo boosts only the ARASAKA Units.',
    ],
    source: 'list',
    status: 'draft',
    synergies: ['braindance', 'high-gig'],
  },

  'import-showdown-week-dec-3-10-smasher-v-padre-rrg.txt': {
    listId: 'c946cee870b907bd',
    objective: 'Red/Green curve with Padre: 4-cost Units, removal for blockers and Gear, Gig values set by Padre, then Animals Wrecker, Yorinobu Arasaka: Steel Dragon and a Go Solo Adam Smasher: Ender of Legends.',
    plan: [
      { phase: 'early', text: 'Sell and Call on turn one, then 6th Street Recruits, Pepe Najarro: Working Doubles, Meredith Stout: Stone Cold Corpo or Maelstrom Zealots at 4, armed with Mantis Blades or Satori: Sword of Saburo. Riot Shield makes a Blocker; Valentino Street Racer gives another Unit costing 5 or less Adrenaline.' },
      { phase: 'mid', text: 'Bonnie and Clyde, Memory Relapse and Carnage at the Colosseum clear blockers, and Detonate defeats a rival Gear with power 2 or less. Padre’s Spend and Peace Offering make a value-pair, so Pepe readies Adam Smasher and V when it attacks; Industrial Assembly and a copied 8+ Gig make Carnage cheaper.' },
      { phase: 'closing', text: 'Animals Wrecker attacks for 10 on its own; Yorinobu (9, who replays a Unit costing 4 or less for free) and a Go Solo Adam Smasher (9, who defeats a rival Unit) reach 10 with a Gear. V: Streetkid’s Call returns a BRAINDANCE Program after trashing 3.' },
    ],
    keyCards: [
      { id: 'padre_man_of_the_cross', role: 'Legend: Call spends a rival Unit or draws; Spend sets a Gig to another player’s Gig value.' },
      { id: 'adam_smasher_ender_of_legends', role: 'Legend: Go Solo for 9 defeats a rival Unit and attacks at once.' },
      { id: 'animals_wrecker', role: '10 power for 6.' },
      { id: 'bonnie_and_clyde', role: 'Defeats a rival Unit with power 4 or less (two when a rival leads by 2 Gigs).' },
      { id: 'yorinobu_arasaka_steel_dragon', role: 'Plays a Unit costing 4 or less from hand or trash for free.' },
    ],
    signals: [
      { text: 'A 4-cost Unit on curve by round 2', terms: ['unit-on-curve', 'round'] },
      { text: 'A rival blocker removed by a Program by round 4', terms: ['removal', 'round'] },
      { text: 'A two-Gig steal by round 6', terms: ['double-steal', 'ten-power', 'round'] },
    ],
    risks: [
      'Without Saburo, Yorinobu and Adam Smasher need Gear to steal two.',
      'Many one-ofs (Riot Shield, Valentino Street Racer, Maelstrom Zealots): the list draws differently from game to game.',
    ],
    source: 'list',
    status: 'draft',
    synergies: ['braindance', 'high-gig', 'value-pair'],
  },

  'import-showdown-week-dec-3-16-smasher-river-viktor-ryy.txt': {
    listId: 'd32e4e5876fa9116',
    objective: 'Red/Yellow Gear midrange with MaxTac Suppression Team: cheap Gear found by Viktor Vektor and played free by River Ward, Gig values kept mixed for draws and Gorilla Arms, and Johnny Silverhand and a geared Adam Smasher: Ender of Legends to win.',
    plan: [
      { phase: 'early', text: 'Call on turn one: if Viktor Vektor: Sit Down and Relax turns up, his Call adds up to two Gear costing 2 or less from your top five. Equip Secondhand Bombus and Dexter DeShawn: One Last Chance with Mantis Blades, Satori: Sword of Saburo, Zetatech Faceplate or Adrenaline Converter; River Ward’s Quick Spend plays one for free, even during the rival’s turn. Mandibular Upgrade makes a Blocker.' },
      { phase: 'mid', text: 'MaxTac Suppression Team (7 power) stops rival Units attacking the turn they are played. Dexter and Zetatech Faceplate adjust a Gig by up to 1: keep an even and an odd Gig so Bootleg Black Sapphire Show draws 2. Live with the Aftermath makes each player defeat one of their Units, Offduty Malfini spends itself and a rival Unit, and Detonate defeats a rival Gear with power 2 or less.' },
      { phase: 'closing', text: 'Johnny Silverhand: Never Stop Fighting readies after his first won fight each turn. Adam Smasher Goes Solo for 9, defeats a Unit and attacks, with any Gear equipped while he was face-up; Gorilla Arms steals one more Gig on its holder’s first steal each turn, one whose value none of your Gigs shows.' },
    ],
    keyCards: [
      { id: 'viktor_vektor_sit_down_and_relax', role: 'Legend: Call adds up to two Gear costing 2 or less from the top five cards.' },
      { id: 'river_ward_detective_on_the_hunt', role: 'Legend: Quick Spend plays a Gear costing 2 or less from hand for free.' },
      { id: 'maxtac_suppression_team', role: '7 power for 5: rival Units can’t attack the turn they are played.' },
      { id: 'bootleg_black_sapphire_show', role: 'Sells your top card; draws 2 with an even and an odd Gig.' },
      { id: 'adam_smasher_ender_of_legends', role: 'Legend: Go Solo for 9 defeats a rival Unit and attacks at once.' },
    ],
    signals: [
      { text: 'Two Units or Legends with Gear equipped by round 3', terms: ['gear-equipped', 'round'] },
      { text: 'Adam Smasher face-up by round 4', terms: ['legend-face-up', 'round'] },
      { text: 'A two-Gig steal by round 6', terms: ['double-steal', 'round'] },
    ],
    risks: [
      'Few cheap bodies (two Secondhand Bombus, two Dexter) for the Gear to go on before round 3.',
      'Live with the Aftermath costs you a Unit too.',
    ],
    source: 'list',
    status: 'draft',
    synergies: ['gear-equipped', 'cyberware', 'gig-spread'],
  },

  'import-showdown-week-dec-3-22-smasher-river-viktor-ryy.txt': {
    listId: 'ffc639af47444795',
    objective: 'Red/Yellow Gear midrange: cheap Gear on cheap bodies, found by Viktor Vektor and Sketchy Ripper and played free by River Ward, then Rockn’ Rockerboy, Johnny Silverhand and a geared Adam Smasher: Ender of Legends stealing two.',
    plan: [
      { phase: 'early', text: 'Call on turn one: if Viktor Vektor: Sit Down and Relax turns up, his Call adds up to two Gear costing 2 or less from your top five. Equip Secondhand Bombus, Sketchy Ripper and Dexter DeShawn: One Last Chance; Sketchy Ripper finds a Gear in the top three cards each time it attacks, and River Ward’s Quick Spend plays a Gear costing 2 or less for free.' },
      { phase: 'mid', text: 'Arasaka Emergency Radioport looks at a face-down Legend each time its holder is spent, and Calls it free if it is Adam Smasher and you have not Called this turn. Meredith Stout: Stone Cold Corpo blocks at 5 (7 against a Legend). Keep an even and an odd Gig (Dexter, Zetatech Faceplate) for Bootleg Black Sapphire Show’s 2 cards; Live with the Aftermath makes each player defeat one of their Units.' },
      { phase: 'closing', text: 'Rockn’ Rockerboy and Johnny Silverhand: Never Stop Fighting have 8 power: a Mantis Blades, Satori: Sword of Saburo or Adrenaline Converter makes either a double steal. Adam Smasher Goes Solo for 9, defeats a Unit and attacks, with any Gear equipped while he was face-up.' },
    ],
    keyCards: [
      { id: 'viktor_vektor_sit_down_and_relax', role: 'Legend: Call adds up to two Gear costing 2 or less from the top five cards.' },
      { id: 'river_ward_detective_on_the_hunt', role: 'Legend: Quick Spend plays a Gear costing 2 or less from hand for free.' },
      { id: 'sketchy_ripper', role: '0 power for 2: finds a Gear in the top three cards each time it attacks.' },
      { id: 'arasaka_emergency_radioport', role: 'Gear: when its holder is spent, look at a face-down Legend and Call Adam Smasher free.' },
      { id: 'adam_smasher_ender_of_legends', role: 'Legend: Go Solo for 9 defeats a rival Unit and attacks at once.' },
    ],
    signals: [
      { text: 'Two Units or Legends with Gear equipped by round 3', terms: ['gear-equipped', 'round'] },
      { text: 'First Gig stolen by round 3', terms: ['first-steal', 'round'] },
      { text: 'A two-Gig steal by round 6', terms: ['double-steal', 'round'] },
    ],
    risks: [
      'Four of the 16 Units have 0 power and steal nothing until they carry Gear.',
      'Removal is Live with the Aftermath alone, which costs you a Unit too.',
    ],
    source: 'list',
    status: 'draft',
    synergies: ['gear-equipped', 'cyberware', 'gig-spread'],
  },

  'import-showdown-week-dec-3-20-smasher-v-padre-rrg.txt': {
    listId: '90bedd462f03dbfd',
    objective: 'Red/Green curve with Padre and three Maelstrom Zealots: 4-cost Units that punish a lost fight, removal for blockers, then Animals Wrecker, Yorinobu Arasaka: Steel Dragon and a Go Solo Adam Smasher: Ender of Legends.',
    plan: [
      { phase: 'early', text: 'Sell and Call on turn one, then Maelstrom Zealots, 6th Street Recruits, Pepe Najarro: Working Doubles or Meredith Stout: Stone Cold Corpo at 4. Maelstrom Zealots has 0 power, but the rival Unit that beats it in a fight is defeated; Riot Shield makes a Blocker and makes the rival pay 2 more to Go Solo.' },
      { phase: 'mid', text: 'Bonnie and Clyde, Memory Relapse and Carnage at the Colosseum clear blockers. Padre’s Spend and Peace Offering make a value-pair, so Pepe readies Adam Smasher and V when it attacks; Industrial Assembly raises a Gig by up to 4 and makes Carnage cheaper with an 8+ Gig. V: Streetkid’s Call returns a BRAINDANCE Program after trashing 3.' },
      { phase: 'closing', text: 'Animals Wrecker attacks for 10; Yorinobu and a Go Solo Adam Smasher (who defeats a rival Unit) reach 10 with Mantis Blades or Satori: Sword of Saburo. Synapse Burnout gives +1 power per face-up Legend in a fight.' },
    ],
    keyCards: [
      { id: 'maelstrom_zealots', role: '0 power for 4: defeats the rival Unit that wins a fight against it.' },
      { id: 'padre_man_of_the_cross', role: 'Legend: Call spends a rival Unit or draws; Spend sets a Gig to another player’s Gig value.' },
      { id: 'adam_smasher_ender_of_legends', role: 'Legend: Go Solo for 9 defeats a rival Unit and attacks at once.' },
      { id: 'animals_wrecker', role: '10 power for 6.' },
      { id: 'carnage_at_the_colosseum', role: 'Defeats a rival Unit with less power than a friendly Unit, cheaper with 8+ Gigs.' },
    ],
    signals: [
      { text: 'A rival Unit defeated by Maelstrom Zealots or a Program by round 4', terms: ['removal', 'round'] },
      { text: 'A value-pair by round 3', terms: ['value-pair', 'round'] },
      { text: 'A two-Gig steal by round 6', terms: ['double-steal', 'ten-power', 'round'] },
    ],
    risks: [
      'Three Maelstrom Zealots steal nothing: the early pressure comes from Pepe and 6th Street Recruits.',
      'Without Saburo, Yorinobu and Adam Smasher need Gear to steal two.',
    ],
    source: 'list',
    status: 'draft',
    synergies: ['braindance', 'high-gig', 'value-pair', 'block-punish'],
  },

  'import-showdown-week-dec-3-27-alt-jackie-hanako-bbg.txt': {
    listId: '37aa8e5f9de5096e',
    objective: 'Blue/Green control: lower your own Gigs to 1 for cheap card draw and cheap Programs, bottom-deck or lock the rival’s Units, and win late with Pepe Najarro and two Placide: Voodoo Sentinel.',
    plan: [
      { phase: 'early', text: 'Sell and Call on turn one. Trust No One lowers a Gig by up to 3 and draws with a min Gig; Jackie Welles: Pour One Out For Me lowers a friendly Gig by up to 2 on your first Blue Unit or Gear each turn and draws if it lands on 1. Three Mouths, One Desire keeps one more card per min Gig, and Nocturne OP55 N1 draws 2 or stops a Unit attacking.' },
      { phase: 'mid', text: 'Peace Offering makes value-pairs: Hanako Arasaka: Daughter of the Emperor draws 1 per pair each turn, and Pepe Najarro: Working Doubles attacking with a pair readies Jackie and Alt. Alt Cunningham: Soulkiller Architect’s Spend takes 1 €$ per min Gig off your next Program. Remove Units with Pyramid Song (both modes while your d4 is a min Gig), Les Élémens and Maman Brigitte: Spirit of Death; Chrome Reverie stops one attacking and Calls free with a min Gig.' },
      { phase: 'closing', text: 'With less Street Cred than the rival, Towerfall bottom-decks every rival Unit of 5 power or less. Placide (10 power for 8) discards a Program to bottom-deck a rival Unit as it enters and each time it attacks, then steals two; Lizzy Wizzy: Delicate Weapon replays a cheap Program from the trash and blocks.' },
    ],
    keyCards: [
      { id: 'alt_cunningham_soulkiller_architect', role: 'Legend: Spend takes 1 €$ off the next Program per min Gig, or replays a Program from the trash.' },
      { id: 'hanako_arasaka_daughter_of_the_emperor', role: 'Legend: draws 1 per friendly value-pair at the start of your turn; Spend swaps a friendly Gig with a rival Gig.' },
      { id: 'trust_no_one', role: '1 €$: lowers a Gig by up to 3, then draws with a min Gig.' },
      { id: 'towerfall', role: 'With less Street Cred than the rival, bottom-decks every rival Unit of 5 power or less.' },
      { id: 'placide_voodoo_sentinel', role: '10 power for 8: discards a Program to bottom-deck a rival Unit as it enters and on each attack.' },
    ],
    signals: [
      { text: 'A Gig at 1 by round 2', terms: ['min-gig', 'round'] },
      { text: 'Three or more extra cards drawn by round 4', terms: ['cards-drawn', 'round'] },
      { text: 'A Towerfall that removes two or more rival Units', terms: ['sweep'] },
      { text: 'Placide attacks at 10 power by round 7', terms: ['ten-power', 'round'] },
    ],
    risks: [
      'Until Placide arrives no Unit has more than 6 power, so each attack steals one Gig.',
      'Jacked-In Voodoo Boy can’t attack on a turn you played no Program.',
      'Hanako’s swap can lift your Street Cred above the rival’s and cost Towerfall its second mode.',
    ],
    source: 'list',
    status: 'draft',
    synergies: ['min-gig', 'program-fuel', 'low-cred', 'value-pair'],
  },

  'import-showdown-week-dec-3-11-smasher-river-viktor-ryy.txt': {
    listId: '0c8edc9cabad7bb0',
    objective: 'Red/Yellow Gear midrange with blocks: cheap Gear found by Viktor Vektor and played free by River Ward, Blockers and Safety Override on defence, and Johnny Silverhand and a geared Adam Smasher: Ender of Legends to win.',
    plan: [
      { phase: 'early', text: 'Call on turn one: if Viktor Vektor: Sit Down and Relax turns up, his Call adds up to two Gear costing 2 or less from your top five. Equip Secondhand Bombus (three) and Dexter DeShawn: One Last Chance with Mantis Blades, Satori: Sword of Saburo, Zetatech Faceplate or Adrenaline Converter; River Ward’s Quick Spend plays one free, even during the rival’s turn.' },
      { phase: 'mid', text: 'Block with Meredith Stout: Stone Cold Corpo (7 against a Legend), Secondhand Bombus or a Unit carrying Mandibular Upgrade, then arm Safety Override: when your blocker loses the fight, the attacker is defeated too. Live with the Aftermath makes each player defeat one of their Units (give up a Bombus), and Detonate defeats a rival Gear with power 2 or less.' },
      { phase: 'closing', text: 'Keep an even and an odd Gig (Dexter, Zetatech Faceplate) so Bootleg Black Sapphire Show draws 2. Johnny Silverhand: Never Stop Fighting readies after his first won fight each turn; Adam Smasher Goes Solo for 9, defeats a Unit and attacks, with any Gear equipped while he was face-up.' },
    ],
    keyCards: [
      { id: 'viktor_vektor_sit_down_and_relax', role: 'Legend: Call adds up to two Gear costing 2 or less from the top five cards.' },
      { id: 'river_ward_detective_on_the_hunt', role: 'Legend: Quick Spend plays a Gear costing 2 or less from hand for free.' },
      { id: 'safety_override', role: 'Quick: the next time a friendly Unit loses a fight this turn, the rival Unit it fought is defeated.' },
      { id: 'johnny_silverhand_never_stop_fighting', role: '8 power for 6: readies after his first won fight each turn.' },
      { id: 'adam_smasher_ender_of_legends', role: 'Legend: Go Solo for 9 defeats a rival Unit and attacks at once.' },
    ],
    signals: [
      { text: 'Two Units or Legends with Gear equipped by round 3', terms: ['gear-equipped', 'round'] },
      { text: 'A rival attack stopped by a block by round 4', terms: ['defence-held', 'round'] },
      { text: 'A two-Gig steal by round 6', terms: ['double-steal', 'round'] },
    ],
    risks: [
      'Four of the 14 Units have 0 power and steal nothing until they carry Gear.',
      'Only one Rockn’ Rockerboy and three Johnny carry 8 power; most double steals need Adam Smasher.',
    ],
    source: 'list',
    status: 'draft',
    synergies: ['gear-equipped', 'cyberware', 'gig-spread'],
  },

  'import-showdown-week-dec-3-24-smasher-river-viktor-ryy.txt': {
    listId: 'cbd68a923c910e55',
    objective: 'Red/Yellow Gear aggro: cheap Gear on cheap bodies, found by Viktor Vektor and three Sketchy Ripper, then a top end of Rockn’ Rockerboy, Jackie Welles: Ride or Die Choom and Johnny Silverhand, all 8 power, and a geared Adam Smasher: Ender of Legends.',
    plan: [
      { phase: 'early', text: 'Call on turn one: if Viktor Vektor: Sit Down and Relax turns up, his Call adds up to two Gear costing 2 or less from your top five. Equip Secondhand Bombus and Sketchy Ripper (it finds a Gear in the top three cards each time it attacks); River Ward’s Quick Spend plays a Gear costing 2 or less for free.' },
      { phase: 'mid', text: 'Augmented Negotiators blocks and makes the rival discard 1. 6th Street Recruits (three) raises a Gig by up to 6 whenever a friendly Unit steals a d6. Zetatech Faceplate adjusts a Gig by up to 1: an even and an odd Gig make Bootleg Black Sapphire Show draw 2, and even Gigs give Jackie Welles +2 each when he attacks. Live with the Aftermath makes each player defeat one of their Units.' },
      { phase: 'closing', text: 'Rockn’ Rockerboy, Jackie and Johnny Silverhand: Never Stop Fighting steal two with one Gear (Jackie with one even Gig). Adam Smasher Goes Solo for 9, defeats a Unit and attacks, with any Gear equipped while he was face-up.' },
    ],
    keyCards: [
      { id: 'viktor_vektor_sit_down_and_relax', role: 'Legend: Call adds up to two Gear costing 2 or less from the top five cards.' },
      { id: 'sketchy_ripper', role: '0 power for 2: finds a Gear in the top three cards each time it attacks.' },
      { id: 'jackie_welles_ride_or_die_choom', role: '8 power for 6: +2 per even friendly Gig when he attacks; draws per odd Gig when defeated.' },
      { id: 'johnny_silverhand_never_stop_fighting', role: '8 power for 6: readies after his first won fight each turn.' },
      { id: 'adam_smasher_ender_of_legends', role: 'Legend: Go Solo for 9 defeats a rival Unit and attacks at once.' },
    ],
    signals: [
      { text: 'Two Units or Legends with Gear equipped by round 3', terms: ['gear-equipped', 'round'] },
      { text: 'First Gig stolen by round 3', terms: ['first-steal', 'round'] },
      { text: 'A two-Gig steal by round 5', terms: ['double-steal', 'round'] },
    ],
    risks: [
      'Five of the 18 Units have 0 power, and there is no Meredith Stout: blocks rest on Bombus and Augmented Negotiators.',
      'Removal is Live with the Aftermath alone, which costs you a Unit too.',
    ],
    source: 'list',
    status: 'draft',
    synergies: ['gear-equipped', 'cyberware', 'gig-spread'],
  },

  'import-showdown-week-dec-3-31-smasher-river-viktor-ryy.txt': {
    listId: '90c3ee46a5f4559a',
    objective: 'Red/Yellow Gear midrange built to block: Blockers and three Safety Override turn the rival’s attacks into removal, cheap Gear arrives through Viktor Vektor and River Ward, and Johnny Silverhand and a geared Adam Smasher: Ender of Legends steal.',
    plan: [
      { phase: 'early', text: 'Call on turn one: if Viktor Vektor: Sit Down and Relax turns up, his Call adds up to two Gear costing 2 or less from your top five. Equip Secondhand Bombus and Dexter DeShawn: One Last Chance; River Ward’s Quick Spend plays a Gear costing 2 or less for free. Kiroshi Optics looks at a face-down Legend each time its holder attacks.' },
      { phase: 'mid', text: 'Block with Meredith Stout: Stone Cold Corpo (7 against a Legend), Secondhand Bombus or a Unit carrying Mandibular Upgrade, then arm Safety Override: when your blocker loses, the attacker is defeated too. Royce: Don’t Call Me Simon defeats a small Unit as it enters, and Offduty Malfini spends itself and a rival Unit.' },
      { phase: 'closing', text: 'Keep an even and an odd Gig (Dexter, Zetatech Faceplate) so Bootleg Black Sapphire Show draws 2. Rockn’ Rockerboy and Johnny Silverhand: Never Stop Fighting steal two with one Gear; Adam Smasher Goes Solo for 9, defeats a Unit and attacks.' },
    ],
    keyCards: [
      { id: 'safety_override', role: 'Quick: the next time a friendly Unit loses a fight this turn, the rival Unit it fought is defeated.' },
      { id: 'secondhand_bombus', role: 'A 2-cost 0-power Blocker.' },
      { id: 'river_ward_detective_on_the_hunt', role: 'Legend: Quick Spend plays a Gear costing 2 or less from hand for free.' },
      { id: 'johnny_silverhand_never_stop_fighting', role: '8 power for 6: readies after his first won fight each turn.' },
      { id: 'adam_smasher_ender_of_legends', role: 'Legend: Go Solo for 9 defeats a rival Unit and attacks at once.' },
    ],
    signals: [
      { text: 'A ready Blocker on the rival’s turn by round 2', terms: ['ready-blocker', 'round'] },
      { text: 'A rival Unit defeated by Safety Override by round 4', terms: ['removal', 'round'] },
      { text: 'A two-Gig steal by round 6', terms: ['double-steal', 'round'] },
    ],
    risks: [
      'Safety Override needs the rival to attack into your blocker; against a rival who does not attack it does nothing.',
      'Four of the 16 Units have 0 power and steal nothing until they carry Gear.',
    ],
    source: 'list',
    status: 'draft',
    synergies: ['block-punish', 'gear-equipped', 'gig-spread'],
  },

  'import-showdown-2026-12-01-alt-hanako-jackie-bbg.txt': {
    listId: '2d3847327ab17904',
    objective: 'Blue/Green control: lower your own Gigs to 1 for card draw and cheap Programs, bottom-deck or lock the rival’s Units, and steal a Gig at a time with Pepe Najarro and the small Units once the board is clear.',
    plan: [
      { phase: 'early', text: 'Sell and Call on turn one. Trust No One lowers a Gig by up to 3 and draws with a min Gig; Jackie Welles: Pour One Out For Me lowers a friendly Gig by up to 2 on your first Blue Unit or Gear each turn and draws if it lands on 1. Floor It, Three Mouths, One Desire and Nocturne OP55 N1 keep the cards coming.' },
      { phase: 'mid', text: 'Peace Offering makes value-pairs: Hanako Arasaka: Daughter of the Emperor draws 1 per pair each turn, and Pepe Najarro: Working Doubles attacking with a pair readies Jackie and Alt. Alt Cunningham: Soulkiller Architect’s Spend takes 1 €$ per min Gig off your next Program. Pyramid Song, Les Élémens and Maman Brigitte: Spirit of Death (three) bottom-deck Units; Memory Relapse spends one until your next turn.' },
      { phase: 'closing', text: 'With less Street Cred than the rival, Towerfall bottom-decks every rival Unit of 5 power or less. Take Control makes an attacker steal one fewer Gig and Riot Shield makes a Blocker. Each Unit steals one Gig, so attack once the rival’s field is clear.' },
    ],
    keyCards: [
      { id: 'alt_cunningham_soulkiller_architect', role: 'Legend: Spend takes 1 €$ off the next Program per min Gig, or replays a Program from the trash.' },
      { id: 'hanako_arasaka_daughter_of_the_emperor', role: 'Legend: draws 1 per friendly value-pair at the start of your turn; Spend swaps a friendly Gig with a rival Gig.' },
      { id: 'trust_no_one', role: '1 €$: lowers a Gig by up to 3, then draws with a min Gig.' },
      { id: 'towerfall', role: 'With less Street Cred than the rival, bottom-decks every rival Unit of 5 power or less.' },
      { id: 'maman_brigitte_spirit_of_death', role: 'Discard 2 Programs as she enters to bottom-deck a rival unequipped Unit.' },
    ],
    signals: [
      { text: 'A Gig at 1 by round 2', terms: ['min-gig', 'round'] },
      { text: 'Three or more extra cards drawn by round 4', terms: ['cards-drawn', 'round'] },
      { text: 'Three rival Units removed by card effects by round 6', terms: ['removal', 'round'] },
    ],
    risks: [
      'No Unit has more than 6 power, so every attack steals one Gig: the rival’s board must stay clear for several turns.',
      'The list runs 41 cards, one over the minimum.',
    ],
    source: 'list',
    status: 'draft',
    synergies: ['min-gig', 'program-fuel', 'low-cred', 'value-pair'],
  },

  'import-showdown-week-dec-3-7-alt-judy-hanako-bbg.txt': {
    listId: 'd150f5d86625e571',
    objective: 'Blue/Green Braindance control: cheap BRAINDANCE Programs that draw, lock and remove, Judy Álvarez pumping a Unit with each one, Mox Inciters forcing attacks into your Blockers, and Pepe Najarro and Sandayu Oda to steal.',
    plan: [
      { phase: 'early', text: 'Sell and Call on turn one. Trust No One lowers a Gig by up to 3 and draws with a min Gig; Three Mouths, One Desire keeps one more card per min Gig, and Nocturne OP55 N1 draws 2 or stops a Unit attacking. Judy Álvarez: Braindance Maestro gives a friendly Unit +1 power this turn for each BRAINDANCE Program you play, and her Spend trashes your top card and keeps it if it is a Program.' },
      { phase: 'mid', text: 'Mox Inciters makes a rival Unit attack next turn if it can, then blocks. Pyramid Song (both modes while your d4 is a min Gig), Les Élémens and Maman Brigitte: Spirit of Death bottom-deck Units; Memory Relapse and Chrome Reverie stop them. Peace Offering makes value-pairs: Hanako Arasaka: Daughter of the Emperor draws 1 per pair each turn, and Pepe Najarro: Working Doubles with a pair readies Alt when it attacks.' },
      { phase: 'closing', text: 'With less Street Cred than the rival, Towerfall bottom-decks every rival Unit of 5 power or less. Sandayu Oda: Hanako’s Guardian spends a rival Unit per value-pair as it enters and can attack rival Units that turn. Alt Cunningham: Soulkiller Architect’s Spend makes the next Program cheaper per min Gig or replays one from the trash.' },
    ],
    keyCards: [
      { id: 'judy_alvarez_braindance_maestro', role: 'Legend: +1 power to a friendly Unit per BRAINDANCE Program you play; Spend digs a Program off the top.' },
      { id: 'hanako_arasaka_daughter_of_the_emperor', role: 'Legend: draws 1 per friendly value-pair at the start of your turn; Spend swaps a friendly Gig with a rival Gig.' },
      { id: 'towerfall', role: 'With less Street Cred than the rival, bottom-decks every rival Unit of 5 power or less.' },
      { id: 'pyramid_song', role: '-4 power or bottom-deck a 0-power Unit; both while your d4 is a min Gig.' },
      { id: 'mox_inciters', role: 'Blocker that makes a rival Unit attack next turn.' },
    ],
    signals: [
      { text: 'Three or more BRAINDANCE Programs played by round 4', terms: ['program-played', 'round'] },
      { text: 'Three or more extra cards drawn by round 4', terms: ['cards-drawn', 'round'] },
      { text: 'A Towerfall that removes two or more rival Units', terms: ['sweep'] },
    ],
    risks: [
      'Only Trust No One lowers your Gigs, so the min-Gig payoffs (Pyramid Song’s second mode, Three Mouths) come late without it.',
      'Few attackers: Pepe Najarro (6) and one Sandayu Oda (8) are the only Units above 3 power.',
    ],
    source: 'list',
    status: 'draft',
    synergies: ['braindance', 'min-gig', 'value-pair', 'low-cred'],
  },

  'import-showdown-week-dec-3-12-smasher-v-saburo-rrg.txt': {
    listId: 'cf958a08e9f61ea0',
    objective: 'Red/Green Arasaka curve that fills its trash: All is Lost and V: Streetkid trash cards for Yorinobu Arasaka: Steel Dragon to replay, removal clears blockers, and Yorinobu and a Go Solo Adam Smasher: Ender of Legends attack for 10 with Saburo face-up.',
    plan: [
      { phase: 'early', text: 'Sell and Call on turn one. All is Lost trashes 3 and adds a Unit from among them; Field Operator draws as it enters on an even Street Cred. Pepe Najarro: Working Doubles, Meredith Stout: Stone Cold Corpo and Maelstrom Zealots come at 4; Riot Shield makes a Blocker and makes the rival pay 2 more to Go Solo.' },
      { phase: 'mid', text: 'Bonnie and Clyde, Memory Relapse and Carnage at the Colosseum clear blockers; Maelstrom Zealots has 0 power, but the rival Unit that beats it in a fight is defeated. Industrial Assembly raises a Gig by up to 4 and draws with an 8+ Gig; Peace Offering copies a Gig’s value, so Pepe readies Adam Smasher and V when it attacks.' },
      { phase: 'closing', text: 'Yorinobu plays a Unit costing 4 or less from your hand or trash for free and draws the first time an ARASAKA Unit is defeated each turn. With Saburo face-up he and a Go Solo Adam Smasher (who defeats a rival Unit) attack for 10, and Animals Wrecker is 10 on its own.' },
    ],
    keyCards: [
      { id: 'saburo_arasaka_stubborn_patriarch', role: 'Legend: friendly ARASAKA Units have +1 power while attacking.' },
      { id: 'yorinobu_arasaka_steel_dragon', role: 'Plays a Unit costing 4 or less from hand or trash for free; 10 power attacking with Saburo.' },
      { id: 'all_is_lost', role: '1 €$: trashes 3 and adds a Unit from among them.' },
      { id: 'adam_smasher_ender_of_legends', role: 'Legend: Go Solo for 9 defeats a rival Unit and attacks at once.' },
      { id: 'carnage_at_the_colosseum', role: 'Defeats a rival Unit with less power than a friendly Unit, cheaper with 8+ Gigs.' },
    ],
    signals: [
      { text: 'A Unit costing 4 or less in the trash before the first Yorinobu', terms: ['trash-size'] },
      { text: 'A rival blocker removed by a Program by round 4', terms: ['removal', 'round'] },
      { text: 'A two-Gig steal by round 6', terms: ['double-steal', 'ten-power', 'round'] },
    ],
    risks: [
      'Two Animals Wrecker and no 6th Street Recruits: Yorinobu and Adam Smasher carry most of the steals.',
      'Field Operator and Maelstrom Zealots have 2 and 0 power.',
    ],
    source: 'list',
    status: 'draft',
    synergies: ['braindance', 'arasaka', 'units-in-trash', 'high-gig'],
  },

  'import-showdown-week-dec-3-26-smasher-river-viktor-ryy.txt': {
    listId: '39e4415a5990a921',
    objective: 'Red/Yellow Gear midrange: cheap Gear on cheap bodies, found by Viktor Vektor and three Sketchy Ripper and played free by River Ward, then Rockn’ Rockerboy, Johnny Silverhand and a geared Adam Smasher: Ender of Legends stealing two.',
    plan: [
      { phase: 'early', text: 'Call on turn one: if Viktor Vektor: Sit Down and Relax turns up, his Call adds up to two Gear costing 2 or less from your top five. Equip Secondhand Bombus, Sketchy Ripper (it finds a Gear in the top three cards each time it attacks) and Dexter DeShawn: One Last Chance; River Ward’s Quick Spend plays a Gear costing 2 or less for free.' },
      { phase: 'mid', text: 'Arasaka Emergency Radioport looks at a face-down Legend each time its holder is spent and Calls Adam Smasher free when it finds him. Meredith Stout: Stone Cold Corpo blocks at 5 (7 against a Legend). Dexter and Zetatech Faceplate keep an even and an odd Gig for Bootleg Black Sapphire Show’s 2 cards; Live with the Aftermath makes each player defeat one of their Units.' },
      { phase: 'closing', text: 'Rockn’ Rockerboy and Johnny Silverhand: Never Stop Fighting reach 10 with one Gear; 6th Street Recruits raises a Gig by up to 6 when a friendly Unit steals a d6. Adam Smasher Goes Solo for 9, defeats a Unit and attacks, with any Gear equipped while he was face-up.' },
    ],
    keyCards: [
      { id: 'viktor_vektor_sit_down_and_relax', role: 'Legend: Call adds up to two Gear costing 2 or less from the top five cards.' },
      { id: 'river_ward_detective_on_the_hunt', role: 'Legend: Quick Spend plays a Gear costing 2 or less from hand for free.' },
      { id: 'sketchy_ripper', role: '0 power for 2: finds a Gear in the top three cards each time it attacks.' },
      { id: 'johnny_silverhand_never_stop_fighting', role: '8 power for 6: readies after his first won fight each turn.' },
      { id: 'adam_smasher_ender_of_legends', role: 'Legend: Go Solo for 9 defeats a rival Unit and attacks at once.' },
    ],
    signals: [
      { text: 'Two Units or Legends with Gear equipped by round 3', terms: ['gear-equipped', 'round'] },
      { text: 'First Gig stolen by round 3', terms: ['first-steal', 'round'] },
      { text: 'A two-Gig steal by round 6', terms: ['double-steal', 'round'] },
    ],
    risks: [
      'Five of the 16 Units have 0 power and steal nothing until they carry Gear.',
      'Removal is Live with the Aftermath alone, which costs you a Unit too.',
    ],
    source: 'list',
    status: 'draft',
    synergies: ['gear-equipped', 'cyberware', 'gig-spread'],
  },

  'import-showdown-week-dec-3-18-smasher-river-viktor-ryy.txt': {
    listId: '3c977cbe45971503',
    objective: 'Red/Yellow Gear midrange with removal on bodies: cheap Gear from Viktor Vektor and River Ward, Offduty Malfini and Royce to clear the way, two Gorilla Arms for extra steals, and Johnny Silverhand and a geared Adam Smasher: Ender of Legends to win.',
    plan: [
      { phase: 'early', text: 'Call on turn one: if Viktor Vektor: Sit Down and Relax turns up, his Call adds up to two Gear costing 2 or less from your top five. Equip Secondhand Bombus and Dexter DeShawn: One Last Chance; River Ward’s Quick Spend plays a Gear costing 2 or less for free. Mandibular Upgrade makes a Blocker.' },
      { phase: 'mid', text: 'Offduty Malfini spends itself and a rival Unit as it enters; Royce: Don’t Call Me Simon defeats a small rival Unit; Live with the Aftermath makes each player defeat one of their Units (give up a Bombus). Meredith Stout: Stone Cold Corpo blocks at 5 (7 against a Legend), and Safety Override defeats the attacker when your blocker loses.' },
      { phase: 'closing', text: 'Keep an even and an odd Gig (Dexter, Zetatech Faceplate) so Bootleg Black Sapphire Show draws 2; Gorilla Arms finds a rival Gig whose value none of yours shows. Johnny Silverhand: Never Stop Fighting readies after his first won fight each turn; Adam Smasher Goes Solo for 9, defeats a Unit and attacks.' },
    ],
    keyCards: [
      { id: 'river_ward_detective_on_the_hunt', role: 'Legend: Quick Spend plays a Gear costing 2 or less from hand for free.' },
      { id: 'gorilla_arms', role: 'Gear (+3): the first steal each turn takes one more rival Gig whose value none of yours shows.' },
      { id: 'offduty_malfini', role: '5 power for 4: spends itself and a rival Unit as it enters.' },
      { id: 'johnny_silverhand_never_stop_fighting', role: '8 power for 6: readies after his first won fight each turn.' },
      { id: 'adam_smasher_ender_of_legends', role: 'Legend: Go Solo for 9 defeats a rival Unit and attacks at once.' },
    ],
    signals: [
      { text: 'Two Units or Legends with Gear equipped by round 3', terms: ['gear-equipped', 'round'] },
      { text: 'A rival Unit removed by a card effect by round 4', terms: ['removal', 'round'] },
      { text: 'A two-Gig steal by round 6', terms: ['double-steal', 'round'] },
    ],
    risks: [
      'Only one Rockn’ Rockerboy and three Johnny have 8 power; other Units need two Gear or Gorilla Arms to steal two.',
      'Live with the Aftermath costs you a Unit too.',
    ],
    source: 'list',
    status: 'draft',
    synergies: ['gear-equipped', 'cyberware', 'gig-spread'],
  },

  'import-showdown-week-dec-3-5-smasher-river-viktor-ryy.txt': {
    listId: 'a3e58d1b6118ea64',
    objective: 'Red/Yellow Gear midrange with removal: cheap Gear from Viktor Vektor and River Ward, Royce and Heywood Ripperdoc as removal on bodies, Augmented Negotiators and Meredith Stout on defence, and Johnny Silverhand and a geared Adam Smasher: Ender of Legends to win.',
    plan: [
      { phase: 'early', text: 'Call on turn one: if Viktor Vektor: Sit Down and Relax turns up, his Call adds up to two Gear costing 2 or less from your top five. Equip Secondhand Bombus, Sketchy Ripper and Augmented Negotiators; River Ward’s Quick Spend plays a Gear costing 2 or less for free. Augmented Negotiators blocks and makes the rival discard 1.' },
      { phase: 'mid', text: 'Royce: Don’t Call Me Simon defeats a rival Unit with power 2 or less (3 with more Street Cred), Heywood Ripperdoc may defeat a Gear as it enters, Offduty Malfini spends itself and a rival Unit, and Live with the Aftermath makes each player defeat one of their Units. Arasaka Emergency Radioport looks at a face-down Legend when its holder is spent and Calls Adam Smasher free.' },
      { phase: 'closing', text: 'Zetatech Faceplate keeps an even and an odd Gig for Bootleg Black Sapphire Show’s 2 cards; Gorilla Arms steals one more Gig on its holder’s first steal each turn, one whose value no friendly Gig shares. Johnny Silverhand: Never Stop Fighting and Heywood (8 power) steal two with one Gear; Adam Smasher Goes Solo for 9, defeats a Unit and attacks.' },
    ],
    keyCards: [
      { id: 'viktor_vektor_sit_down_and_relax', role: 'Legend: Call adds up to two Gear costing 2 or less from the top five cards.' },
      { id: 'river_ward_detective_on_the_hunt', role: 'Legend: Quick Spend plays a Gear costing 2 or less from hand for free.' },
      { id: 'royce_don_t_call_me_simon', role: 'Defeats a rival Unit with power 2 or less as it enters (3 with more Street Cred).' },
      { id: 'johnny_silverhand_never_stop_fighting', role: '8 power for 6: readies after his first won fight each turn.' },
      { id: 'adam_smasher_ender_of_legends', role: 'Legend: Go Solo for 9 defeats a rival Unit and attacks at once.' },
    ],
    signals: [
      { text: 'Two Units or Legends with Gear equipped by round 3', terms: ['gear-equipped', 'round'] },
      { text: 'Two rival Units removed by card effects by round 5', terms: ['removal', 'round'] },
      { text: 'A two-Gig steal by round 6', terms: ['double-steal', 'round'] },
    ],
    risks: [
      'No Dexter DeShawn: One Last Chance, so only Zetatech Faceplate adjusts Gigs for Bootleg Black Sapphire Show and Gorilla Arms.',
      'Live with the Aftermath costs you a Unit too.',
    ],
    source: 'list',
    status: 'draft',
    synergies: ['gear-equipped', 'cyberware', 'gig-spread'],
  },

  'import-showdown-week-dec-3-9-alt-jackie-hanako-bbg.txt': {
    listId: '2dd42c590ff65f8a',
    objective: 'Blue/Green control: lower your own Gigs to 1 so the Programs draw and cost less, bottom-deck or lock the rival’s Units, and steal a Gig at a time with Pepe Najarro and the small Units once the board is clear.',
    plan: [
      { phase: 'early', text: 'Sell and Call on turn one. Trust No One lowers a Gig by up to 3 and draws with a min Gig; Jackie Welles: Pour One Out For Me lowers a friendly Gig by up to 2 on your first Blue Unit or Gear each turn and draws if it lands on 1. Floor It (three), Three Mouths, One Desire and Nocturne OP55 N1 keep the cards coming.' },
      { phase: 'mid', text: 'Peace Offering makes value-pairs: Hanako Arasaka: Daughter of the Emperor draws 1 per pair each turn, and Pepe Najarro: Working Doubles with a pair readies Jackie and Alt when it attacks. Alt Cunningham: Soulkiller Architect’s Spend takes 1 €$ per min Gig off your next Program. Pyramid Song, Les Élémens and three Maman Brigitte: Spirit of Death bottom-deck Units one at a time.' },
      { phase: 'closing', text: 'With less Street Cred than the rival, Towerfall bottom-decks every rival Unit of 5 power or less. Chrome Reverie and Nocturne stop an attacker until your next turn, and Take Control makes one steal one fewer Gig. Attack once the rival’s field is clear.' },
    ],
    keyCards: [
      { id: 'alt_cunningham_soulkiller_architect', role: 'Legend: Spend takes 1 €$ off the next Program per min Gig, or replays a Program from the trash.' },
      { id: 'jackie_welles_pour_one_out_for_me', role: 'Legend: your first Blue Unit or Gear each turn lowers a friendly Gig by up to 2, and draws if it lands on 1.' },
      { id: 'trust_no_one', role: '1 €$: lowers a Gig by up to 3, then draws with a min Gig.' },
      { id: 'towerfall', role: 'With less Street Cred than the rival, bottom-decks every rival Unit of 5 power or less.' },
      { id: 'maman_brigitte_spirit_of_death', role: 'Discard 2 Programs as she enters to bottom-deck a rival unequipped Unit.' },
    ],
    signals: [
      { text: 'A Gig at 1 by round 2', terms: ['min-gig', 'round'] },
      { text: 'Three or more extra cards drawn by round 4', terms: ['cards-drawn', 'round'] },
      { text: 'Three rival Units removed by card effects by round 6', terms: ['removal', 'round'] },
    ],
    risks: [
      'No Unit has more than 6 power, so every attack steals one Gig.',
      'Hanako’s swap can lift your Street Cred above the rival’s and cost Towerfall its second mode.',
    ],
    source: 'list',
    status: 'draft',
    synergies: ['min-gig', 'program-fuel', 'low-cred', 'value-pair'],
  },

  'import-showdown-week-dec-3-6-v-alt-jackie-rbb.txt': {
    listId: 'c474adabb1dd5d12',
    objective: 'Blue/Red Program control: lower your Gigs to 1 for cheap draw, remove or lock the rival’s Units with Blue Programs and Over the Edge, return BRAINDANCE Programs with V: Streetkid, and steal with Psycho Squad, Meredith Stout and a Go Solo V.',
    plan: [
      { phase: 'early', text: 'Sell and Call on turn one. Trust No One lowers a Gig by up to 3 and draws with a min Gig; Jackie Welles: Pour One Out For Me lowers a friendly Gig by up to 2 on your first Blue Unit or Gear each turn (Jacked-In Voodoo Boy, Psycho Squad) and draws if it lands on 1. Three Mouths, One Desire and Nocturne OP55 N1 keep the cards coming.' },
      { phase: 'mid', text: 'Pyramid Song (both modes while your d4 is a min Gig), Les Élémens and Maman Brigitte: Spirit of Death bottom-deck Units; Over the Edge defeats a Unit with power up to your d20’s value, so keep the d20 high while the other Gigs go low. Chrome Reverie stops an attacker and Calls free with a min Gig. V: Streetkid’s Call trashes 3 and returns a BRAINDANCE Program.' },
      { phase: 'closing', text: 'Alt Cunningham: Soulkiller Architect’s Spend makes the next Program cheaper per min Gig or replays one from the trash. With less Street Cred than the rival, Towerfall bottom-decks every rival Unit of 5 power or less. Psycho Squad (6), Meredith Stout: Stone Cold Corpo and V Going Solo with Mantis Blades steal; Placide: Voodoo Sentinel is the one 10-power Unit.' },
    ],
    keyCards: [
      { id: 'v_streetkid', role: 'Legend: Call trashes 3 and returns a BRAINDANCE Program; Go Solo for 5 as a 6-power Unit.' },
      { id: 'alt_cunningham_soulkiller_architect', role: 'Legend: Spend takes 1 €$ off the next Program per min Gig, or replays a Program from the trash.' },
      { id: 'trust_no_one', role: '1 €$: lowers a Gig by up to 3, then draws with a min Gig.' },
      { id: 'over_the_edge', role: 'Defeats a Unit with power up to the value of a friendly d20.' },
      { id: 'les_elemens', role: 'Bottom-decks the rival’s lowest-power Unit.' },
    ],
    signals: [
      { text: 'A Gig at 1 by round 2', terms: ['min-gig', 'round'] },
      { text: 'Three or more extra cards drawn by round 4', terms: ['cards-drawn', 'round'] },
      { text: 'Three rival Units removed by card effects by round 6', terms: ['removal', 'round'] },
    ],
    risks: [
      'Over the Edge wants a high d20 while the rest of the plan lowers Gigs: lower the others, not the d20.',
      'Only one Placide reaches 10 power; most attacks steal one Gig.',
    ],
    source: 'list',
    status: 'draft',
    synergies: ['min-gig', 'program-fuel', 'braindance'],
  },

  'import-showdown-week-dec-3-2-v-alt-wakako-rbb.txt': {
    listId: 'd94ec4e380499337',
    objective: 'Blue/Red Program control: Wakako Okada and Trust No One lower your Gigs for cheap draw, Blue Programs and Over the Edge remove or lock the rival’s Units, V: Streetkid returns BRAINDANCE Programs, and Lizzy Wizzy replays the cheap ones.',
    plan: [
      { phase: 'early', text: 'Sell and Call on turn one. Wakako Okada: Peace and Harmony’s Spend lowers a Gig by up to 2 (her Call gives a rival Unit -2 power or draws 1), and Trust No One lowers one by up to 3 and draws with a min Gig. Floor It, Three Mouths, One Desire and Nocturne OP55 N1 draw.' },
      { phase: 'mid', text: 'Pyramid Song (both modes while your d4 is a min Gig), Les Élémens and Maman Brigitte: Spirit of Death bottom-deck Units; Over the Edge defeats a Unit with power up to your d20’s value. Industrial Assembly raises any Gig by up to 4: your d20 for Over the Edge, or a rival’s to keep your Street Cred below theirs. Lizzy Wizzy: Delicate Weapon plays a Program costing 3 or less from hand or trash for free, then blocks.' },
      { phase: 'closing', text: 'With less Street Cred than the rival, Towerfall bottom-decks every rival Unit of 5 power or less. Alt Cunningham: Soulkiller Architect’s Spend makes the next Program cheaper per min Gig or replays one; V: Streetkid’s Call returns a BRAINDANCE Program. Meredith Stout: Stone Cold Corpo and a Go Solo V steal once the field is clear.' },
    ],
    keyCards: [
      { id: 'wakako_okada_peace_and_harmony', role: 'Legend: Spend lowers a Gig by up to 2; Call gives a rival Unit -2 power or draws.' },
      { id: 'alt_cunningham_soulkiller_architect', role: 'Legend: Spend takes 1 €$ off the next Program per min Gig, or replays a Program from the trash.' },
      { id: 'lizzy_wizzy_delicate_weapon', role: 'Plays a Program costing 3 or less from hand or trash for free as she enters, then blocks.' },
      { id: 'towerfall', role: 'With less Street Cred than the rival, bottom-decks every rival Unit of 5 power or less.' },
      { id: 'over_the_edge', role: 'Defeats a Unit with power up to the value of a friendly d20.' },
    ],
    signals: [
      { text: 'A Gig at 1 by round 2', terms: ['min-gig', 'round'] },
      { text: 'Five or more Programs played by round 5', terms: ['program-played', 'round'] },
      { text: 'Three rival Units removed by card effects by round 6', terms: ['removal', 'round'] },
    ],
    risks: [
      'No Unit has more than 5 power (Meredith Stout; V Goes Solo as a 6): every attack steals one Gig.',
      'Shattered Memories empties your hand as well as the rival’s.',
    ],
    source: 'list',
    status: 'draft',
    synergies: ['min-gig', 'program-fuel', 'braindance'],
  },

  'import-showdown-week-dec-3-19-alt-jackie-hanako-bbg.txt': {
    listId: '1586fa35e9527736',
    objective: 'Blue/Green control: lower your Gigs to 1 for card draw and cheap Programs, bottom-deck or lock the rival’s Units, and steal with Pepe Najarro, given Adrenaline by Valentino Street Racer.',
    plan: [
      { phase: 'early', text: 'Sell and Call on turn one. Trust No One lowers a Gig by up to 3 and draws with a min Gig; Jackie Welles: Pour One Out For Me lowers a friendly Gig by up to 2 on your first Blue Unit or Gear each turn and draws if it lands on 1. Floor It, Three Mouths, One Desire and Nocturne OP55 N1 draw.' },
      { phase: 'mid', text: 'Peace Offering makes value-pairs: Hanako Arasaka: Daughter of the Emperor draws 1 per pair each turn, and Pepe Najarro: Working Doubles with a pair readies Jackie and Alt when it attacks. Valentino Street Racer gives Pepe Adrenaline, so it attacks the turn it is played. Pyramid Song, Les Élémens and three Maman Brigitte: Spirit of Death bottom-deck Units.' },
      { phase: 'closing', text: 'With less Street Cred than the rival, Towerfall bottom-decks every rival Unit of 5 power or less. Take Control makes an attacker steal one fewer Gig, Riot Shield makes a Blocker, and Alt Cunningham: Soulkiller Architect replays a Program from the trash.' },
    ],
    keyCards: [
      { id: 'alt_cunningham_soulkiller_architect', role: 'Legend: Spend takes 1 €$ off the next Program per min Gig, or replays a Program from the trash.' },
      { id: 'hanako_arasaka_daughter_of_the_emperor', role: 'Legend: draws 1 per friendly value-pair at the start of your turn; Spend swaps a friendly Gig with a rival Gig.' },
      { id: 'pepe_najarro_working_doubles', role: '6 power for 4: with a value-pair, readies up to two MERC Legends when it attacks.' },
      { id: 'towerfall', role: 'With less Street Cred than the rival, bottom-decks every rival Unit of 5 power or less.' },
      { id: 'valentino_street_racer', role: 'Gives another Unit costing 5 or less Adrenaline as it enters.' },
    ],
    signals: [
      { text: 'A Gig at 1 by round 2', terms: ['min-gig', 'round'] },
      { text: 'A value-pair by round 3', terms: ['value-pair', 'round'] },
      { text: 'Three rival Units removed by card effects by round 6', terms: ['removal', 'round'] },
    ],
    risks: [
      'No Unit has more than 6 power, so every attack steals one Gig.',
      'Hanako’s swap can lift your Street Cred above the rival’s and cost Towerfall its second mode.',
    ],
    source: 'list',
    status: 'draft',
    synergies: ['min-gig', 'program-fuel', 'low-cred', 'value-pair'],
  },

  'import-collectors-campus-friendly-3-smasher-river-viktor-ryy.txt': {
    listId: '8cb4fa246d5e3337',
    objective: 'Red/Yellow Gear midrange: cheap Gear found by Viktor Vektor and Sketchy Ripper and played free by River Ward, Blockers and Safety Override on defence, and Rockn’ Rockerboy, Johnny Silverhand and a geared Adam Smasher: Ender of Legends to steal two.',
    plan: [
      { phase: 'early', text: 'Call on turn one: if Viktor Vektor: Sit Down and Relax turns up, his Call adds up to two Gear costing 2 or less from your top five. Equip Secondhand Bombus and Sketchy Ripper (three each); Sketchy Ripper finds a Gear in the top three cards each time it attacks, and River Ward’s Quick Spend plays a Gear costing 2 or less for free.' },
      { phase: 'mid', text: 'Block with Meredith Stout: Stone Cold Corpo (7 against a Legend), Secondhand Bombus or a Unit carrying Mandibular Upgrade, and arm Safety Override: when your blocker loses, the attacker is defeated too. Detonate (three) defeats a rival Gear with power 2 or less. Arasaka Emergency Radioport looks at a face-down Legend when its holder is spent and Calls Adam Smasher free.' },
      { phase: 'closing', text: 'Zetatech Faceplate keeps an even and an odd Gig for Bootleg Black Sapphire Show’s 2 cards; Gorilla Arms’ extra steal takes a rival Gig whose value no friendly Gig shares. Rockn’ Rockerboy and Johnny Silverhand: Never Stop Fighting reach 10 with one Gear; Adam Smasher Goes Solo for 9, defeats a Unit and attacks.' },
    ],
    keyCards: [
      { id: 'viktor_vektor_sit_down_and_relax', role: 'Legend: Call adds up to two Gear costing 2 or less from the top five cards.' },
      { id: 'river_ward_detective_on_the_hunt', role: 'Legend: Quick Spend plays a Gear costing 2 or less from hand for free.' },
      { id: 'sketchy_ripper', role: '0 power for 2: finds a Gear in the top three cards each time it attacks.' },
      { id: 'rockn_rockerboy', role: '8 power for 5: a double steal with one Gear.' },
      { id: 'adam_smasher_ender_of_legends', role: 'Legend: Go Solo for 9 defeats a rival Unit and attacks at once.' },
    ],
    signals: [
      { text: 'Two Units or Legends with Gear equipped by round 3', terms: ['gear-equipped', 'round'] },
      { text: 'A rival attack stopped by a block by round 4', terms: ['defence-held', 'round'] },
      { text: 'A two-Gig steal by round 6', terms: ['double-steal', 'round'] },
    ],
    risks: [
      'Six of the 15 Units have 0 power and steal nothing until they carry Gear.',
      'No Unit removal besides Safety Override and Adam Smasher: Detonate hits Gear only.',
    ],
    source: 'list',
    status: 'draft',
    synergies: ['gear-equipped', 'cyberware', 'gig-spread'],
  },

  'import-showdown-week-dec-3-17-alt-jackie-hanako-bbg.txt': {
    listId: 'c8056a85a1e71a97',
    objective: 'Blue/Green control with a wide toolbox: lower your Gigs to 1 for draw and cheap Programs, bottom-deck, spend or lock the rival’s Units, and steal with Pepe Najarro and Placide: Voodoo Sentinel.',
    plan: [
      { phase: 'early', text: 'Sell and Call on turn one. Trust No One lowers a Gig by up to 3 and draws with a min Gig; Jackie Welles: Pour One Out For Me lowers a friendly Gig by up to 2 on your first Blue Unit or Gear each turn and draws if it lands on 1. Floor It, Three Mouths, One Desire and Nocturne OP55 N1 draw.' },
      { phase: 'mid', text: 'Peace Offering makes value-pairs for Hanako Arasaka: Daughter of the Emperor’s draw and Pepe Najarro: Working Doubles, which readies Jackie and Alt when it attacks with one. Pyramid Song, Les Élémens and Maman Brigitte: Spirit of Death bottom-deck Units; Memory Relapse spends one until your next turn; Mox Inciters makes a rival Unit attack next turn, then blocks.' },
      { phase: 'closing', text: 'Towerfall clears every rival Unit of 5 power or less while your Street Cred is below the rival’s. When the rival leads by 2 Gigs, We Gotta Live Together costs 3 and replays up to two Units costing 3 or less from your trash. Placide discards a Program to bottom-deck a rival Unit as it enters and on each attack, at 10 power.' },
    ],
    keyCards: [
      { id: 'alt_cunningham_soulkiller_architect', role: 'Legend: Spend takes 1 €$ off the next Program per min Gig, or replays a Program from the trash.' },
      { id: 'hanako_arasaka_daughter_of_the_emperor', role: 'Legend: draws 1 per friendly value-pair at the start of your turn; Spend swaps a friendly Gig with a rival Gig.' },
      { id: 'three_mouths_one_desire', role: 'Searches the top 3 and keeps one more card per min Gig.' },
      { id: 'pyramid_song', role: '-4 power or bottom-deck a 0-power Unit; both while your d4 is a min Gig.' },
      { id: 'placide_voodoo_sentinel', role: '10 power for 8: discards a Program to bottom-deck a rival Unit as it enters and on each attack.' },
    ],
    signals: [
      { text: 'A Gig at 1 by round 2', terms: ['min-gig', 'round'] },
      { text: 'Three or more extra cards drawn by round 4', terms: ['cards-drawn', 'round'] },
      { text: 'Three rival Units removed by card effects by round 6', terms: ['removal', 'round'] },
    ],
    risks: [
      'Many one- and two-ofs make each game play differently, and the list runs 42 cards, two over the minimum.',
      'Only one Placide reaches 10 power; other attacks steal one Gig.',
    ],
    source: 'list',
    status: 'draft',
    synergies: ['min-gig', 'program-fuel', 'value-pair'],
  },

  'import-collectors-campus-friendly-1-v-wakako-rogue-bby.txt': {
    listId: 'bb03f38b2a138c84',
    objective: 'Blue/Yellow control with Go Solo Legends: lower your Gigs for cheap draw, bottom-deck or lock the rival’s Units with Blue Programs, and steal with V: Corporate Exile, Rogue Amendiares, MaxTac Suppression Team and Placide: Voodoo Sentinel.',
    plan: [
      { phase: 'early', text: 'Sell and Call on turn one. Trust No One lowers a Gig by up to 3 and draws with a min Gig; Wakako Okada: Peace and Harmony’s Spend lowers a Gig by up to 2, and her Call gives a rival Unit -2 power or draws. Floor It, Three Mouths, One Desire and Nocturne OP55 N1 draw; Dying Night: V’s Pistol lowers a Gig by up to 2 each time its Unit attacks.' },
      { phase: 'mid', text: 'Pyramid Song (both modes while your d4 is a min Gig) and Les Élémens bottom-deck Units; Chrome Reverie stops an attacker and Calls free with a min Gig. MaxTac Suppression Team (7) stops rival Units attacking the turn they are played, and Heywood Ripperdoc may defeat a Gear as it enters. With less Street Cred than the rival, Towerfall bottom-decks every rival Unit of 5 power or less.' },
      { phase: 'closing', text: 'V: Corporate Exile Goes Solo for 5 as an 8-power Unit, and with Dying Night it readies 2 Eddies at the end of your turn; Nocturne can cut a Go Solo cost by 2. Rogue Amendiares: Preem Solo Goes Solo for 7: each Gig a friendly Legend steals then draws a card (even) or makes the rival discard (odd). Placide discards a Program to bottom-deck a rival Unit as it enters and on each attack.' },
    ],
    keyCards: [
      { id: 'v_corporate_exile', role: 'Legend: Go Solo for 5 as an 8-power Unit.' },
      { id: 'rogue_amendiares_preem_solo', role: 'Legend: Go Solo for 7; each Gig a friendly Legend steals draws a card (even) or makes the rival discard (odd).' },
      { id: 'wakako_okada_peace_and_harmony', role: 'Legend: Spend lowers a Gig by up to 2; Call gives a rival Unit -2 power or draws.' },
      { id: 'dying_night_v_s_pistol', role: 'Gear: lowers a Gig on each attack; on V it readies 2 Eddies at the end of your turn.' },
      { id: 'towerfall', role: 'With less Street Cred than the rival, bottom-decks every rival Unit of 5 power or less.' },
    ],
    signals: [
      { text: 'A Gig at 1 by round 2', terms: ['min-gig', 'round'] },
      { text: 'A friendly Legend Goes Solo by round 4', terms: ['go-solo', 'round'] },
      { text: 'Three rival Units removed by card effects by round 6', terms: ['removal', 'round'] },
    ],
    risks: [
      'A Legend that Goes Solo is removed from the game when it leaves the field.',
      'Zetatech Faceplate adjusts Gigs both ways; keep the d4 low for Pyramid Song.',
    ],
    source: 'list',
    status: 'draft',
    synergies: ['min-gig', 'low-cred'],
  },

  'import-showdown-week-dec-3-32-smasher-reyes-river-ryy.txt': {
    listId: '2f8784d9f81f2481',
    objective: 'Red/Yellow Gear midrange built to block: Blockers and Safety Override turn attacks into removal, Royce and Live with the Aftermath clear the rest, and Johnny Silverhand, Rockn’ Rockerboy and a geared Adam Smasher: Ender of Legends steal two.',
    plan: [
      { phase: 'early', text: 'Sell and Call on turn one. Equip Secondhand Bombus, Augmented Negotiators and Dexter DeShawn: One Last Chance with Mantis Blades, Satori: Sword of Saburo, Zetatech Faceplate or Adrenaline Converter; River Ward’s Quick Spend plays a Gear costing 2 or less for free, even during the rival’s turn.' },
      { phase: 'mid', text: 'Block with Meredith Stout: Stone Cold Corpo (7 against a Legend), Secondhand Bombus, Augmented Negotiators (the rival discards 1) or a Unit carrying Mandibular Upgrade, then arm Safety Override: when your blocker loses, the attacker is defeated too. If a Call during that attack turns up Muamar Reyes, his Call also keeps the blocker from being defeated. Royce: Don’t Call Me Simon defeats a small Unit; Live with the Aftermath makes each player defeat one of their Units.' },
      { phase: 'closing', text: 'Muamar’s Spend adjusts a Gig by 1: an even and an odd Gig make Bootleg Black Sapphire Show draw 2. Johnny Silverhand: Never Stop Fighting and Rockn’ Rockerboy steal two with one Gear; Adam Smasher Goes Solo for 9, defeats a Unit and attacks.' },
    ],
    keyCards: [
      { id: 'muamar_reyes_el_capitan', role: 'Legend: Call keeps a friendly Unit from being defeated in a fight this turn, or draws; Spend adjusts a Gig by 1.' },
      { id: 'river_ward_detective_on_the_hunt', role: 'Legend: Quick Spend plays a Gear costing 2 or less from hand for free.' },
      { id: 'safety_override', role: 'Quick: the next time a friendly Unit loses a fight this turn, the rival Unit it fought is defeated.' },
      { id: 'johnny_silverhand_never_stop_fighting', role: '8 power for 6: readies after his first won fight each turn.' },
      { id: 'adam_smasher_ender_of_legends', role: 'Legend: Go Solo for 9 defeats a rival Unit and attacks at once.' },
    ],
    signals: [
      { text: 'A ready Blocker on the rival’s turn by round 2', terms: ['ready-blocker', 'round'] },
      { text: 'A rival Unit defeated by Safety Override, Royce or Live with the Aftermath by round 4', terms: ['removal', 'round'] },
      { text: 'A two-Gig steal by round 6', terms: ['double-steal', 'round'] },
    ],
    risks: [
      'No Viktor Vektor: the Gear comes from your draws and River Ward alone.',
      'Safety Override needs the rival to attack into your blocker.',
    ],
    source: 'list',
    status: 'draft',
    synergies: ['block-punish', 'gear-equipped', 'gig-spread'],
  },

  'import-showdown-week-dec-3-3-alt-jackie-hanako-bbg.txt': {
    listId: 'beb1d111a388e209',
    objective: 'Blue/Green control with one-of answers: lower your Gigs to 1 for draw and cheap Programs, bottom-deck or lock the rival’s Units, and steal with Pepe Najarro and a late Placide: Voodoo Sentinel.',
    plan: [
      { phase: 'early', text: 'Sell and Call on turn one. Trust No One lowers a Gig by up to 3 and draws with a min Gig; Jackie Welles: Pour One Out For Me lowers a friendly Gig by up to 2 on your first Blue Unit or Gear each turn and draws if it lands on 1. Three Mouths, One Desire and Nocturne OP55 N1 draw; Riot Shield makes a Blocker.' },
      { phase: 'mid', text: 'Peace Offering makes value-pairs: Hanako Arasaka: Daughter of the Emperor draws 1 per pair each turn, and Pepe Najarro: Working Doubles with a pair readies Jackie and Alt when it attacks. Pyramid Song and Les Élémens bottom-deck Units; Memory Relapse spends one until your next turn, and Chrome Reverie stops an attacker.' },
      { phase: 'closing', text: 'With less Street Cred than the rival, Towerfall bottom-decks every rival Unit of 5 power or less. Alt Cunningham: Soulkiller Architect replays a Program from the trash; Placide (10 power) discards a Program to bottom-deck a rival Unit as it enters and on each attack.' },
    ],
    keyCards: [
      { id: 'alt_cunningham_soulkiller_architect', role: 'Legend: Spend takes 1 €$ off the next Program per min Gig, or replays a Program from the trash.' },
      { id: 'hanako_arasaka_daughter_of_the_emperor', role: 'Legend: draws 1 per friendly value-pair at the start of your turn; Spend swaps a friendly Gig with a rival Gig.' },
      { id: 'peace_offering', role: '1 €$: sets a Gig to another Gig’s value, then draws with a value-pair.' },
      { id: 'towerfall', role: 'With less Street Cred than the rival, bottom-decks every rival Unit of 5 power or less.' },
      { id: 'les_elemens', role: 'Bottom-decks the rival’s lowest-power Unit.' },
    ],
    signals: [
      { text: 'A Gig at 1 by round 2', terms: ['min-gig', 'round'] },
      { text: 'A value-pair by round 3', terms: ['value-pair', 'round'] },
      { text: 'A Towerfall that removes two or more rival Units', terms: ['sweep'] },
    ],
    risks: [
      'Many single copies (Maman Brigitte, Lizzy Wizzy, Mox Inciters, Placide): each game sees a different part of the list.',
      'Hanako’s swap can lift your Street Cred above the rival’s and cost Towerfall its second mode.',
    ],
    source: 'list',
    status: 'draft',
    synergies: ['min-gig', 'program-fuel', 'low-cred', 'value-pair'],
  },

  'import-showdown-2026-11-30-river-rogue-v-byy.txt': {
    listId: 'a1bfe3037cae96cb',
    objective: 'Yellow/Blue blocking midrange: Blockers, Safety Override and Reboot Optics win the rival’s attacks, Caliber and Placide remove Units, and V: Corporate Exile and Rogue Amendiares Go Solo with Gear to steal.',
    plan: [
      { phase: 'early', text: 'Sell and Call on turn one. Equip Secondhand Bombus, Augmented Negotiators and Dexter DeShawn: One Last Chance; River Ward’s Quick Spend plays a Gear costing 2 or less for free, even during the rival’s turn. Dying Night: V’s Pistol lowers a Gig by up to 2 each time its Unit attacks, and on V: Corporate Exile it readies 2 Eddies at the end of your turn.' },
      { phase: 'mid', text: 'Block with Augmented Negotiators (the rival discards 1), Bombus, Rita Wheeler or a Unit carrying Mandibular Upgrade. Safety Override defeats the attacker when your blocker loses, and Reboot Optics keeps a rival Unit from defeating yours in its next fight. Caliber: Totentanz’s Top Dog defeats a rival Unit costing 2 or less as it enters; Live with the Aftermath makes each player defeat one of their Units.' },
      { phase: 'closing', text: 'Dexter and Zetatech Faceplate keep an even and an odd Gig for Bootleg Black Sapphire Show’s 2 cards; Gorilla Arms’ extra steal takes a rival Gig whose value no friendly Gig shares. V Goes Solo for 5 at 8 power and Rogue Amendiares: Preem Solo for 7, carrying the Gear they had as face-up Legends; Gigs they steal draw (even) or make the rival discard (odd). Placide: Voodoo Sentinel discards a Program to bottom-deck a rival Unit.' },
    ],
    keyCards: [
      { id: 'river_ward_detective_on_the_hunt', role: 'Legend: Quick Spend plays a Gear costing 2 or less from hand for free.' },
      { id: 'rogue_amendiares_preem_solo', role: 'Legend: Go Solo for 7; each Gig a friendly Legend steals draws a card (even) or makes the rival discard (odd).' },
      { id: 'safety_override', role: 'Quick: the next time a friendly Unit loses a fight this turn, the rival Unit it fought is defeated.' },
      { id: 'reboot_optics', role: 'Quick: the next time a rival Unit fights this turn, it doesn’t defeat your Unit.' },
      { id: 'caliber_totentanz_s_top_dog', role: 'Defeats a rival Unit costing 2 or less as it enters; the rival discards when it is defeated.' },
    ],
    signals: [
      { text: 'A ready Blocker on the rival’s turn by round 2', terms: ['ready-blocker', 'round'] },
      { text: 'A rival attack stopped with your blocker still on the field by round 4', terms: ['defence-held', 'round'] },
      { text: 'A friendly Legend Goes Solo with Gear by round 6', terms: ['go-solo', 'gear-equipped', 'round'] },
    ],
    risks: [
      'The blocking tricks need the rival to attack; a rival who builds a board and waits gives them nothing to do.',
      'The list runs 41 cards, one over the minimum.',
    ],
    source: 'list',
    status: 'draft',
    synergies: ['block-punish', 'gig-spread', 'gear-equipped'],
  },

  'import-showdown-week-dec-3-8-alt-jackie-hanako-bbg.txt': {
    listId: '1b7d9a3c82845a55',
    objective: 'Blue/Green tempo-control without value-pairs: lower your Gigs to 1 for cheap Programs, lock or bottom-deck the rival’s Units, and attack with MT0D12 Flathead, which can’t be blocked while your Street Cred is lower.',
    plan: [
      { phase: 'early', text: 'Sell and Call on turn one. Trust No One lowers a Gig by up to 3 and draws with a min Gig; Jackie Welles: Pour One Out For Me lowers a friendly Gig by up to 2 on your first Blue Unit or Gear each turn and draws if it lands on 1. Floor It draws and gives a rival Unit -1 power.' },
      { phase: 'mid', text: 'Pyramid Song (both modes while your d4 is a min Gig), Les Élémens and Maman Brigitte: Spirit of Death bottom-deck Units; Chrome Reverie and Nocturne OP55 N1 stop one attacking, and Take Control makes an attacker steal one fewer Gig. Lizzy Wizzy: Delicate Weapon replays a Program costing 3 or less and blocks. Synapse Burnout gives +1 power per face-up Legend in a fight.' },
      { phase: 'closing', text: 'With low Gigs your Street Cred stays below the rival’s, so MT0D12 Flathead (7 power) can’t be blocked. Modded Kusanagi attacks the turn it is played and returns to your hand, so Jackie lowers a Gig again when you replay it. Placide: Voodoo Sentinel discards a Program to bottom-deck a rival Unit and attacks for 10.' },
    ],
    keyCards: [
      { id: 'jackie_welles_pour_one_out_for_me', role: 'Legend: your first Blue Unit or Gear each turn lowers a friendly Gig by up to 2, and draws if it lands on 1.' },
      { id: 'alt_cunningham_soulkiller_architect', role: 'Legend: Spend takes 1 €$ off the next Program per min Gig, or replays a Program from the trash.' },
      { id: 'mt0d12_flathead', role: '7 power for 5: can’t be blocked while your Street Cred is below a rival’s.' },
      { id: 'pyramid_song', role: '-4 power or bottom-deck a 0-power Unit; both while your d4 is a min Gig.' },
      { id: 'placide_voodoo_sentinel', role: '10 power for 8: discards a Program to bottom-deck a rival Unit as it enters and on each attack.' },
    ],
    signals: [
      { text: 'A Gig at 1 by round 2', terms: ['min-gig', 'round'] },
      { text: 'MT0D12 Flathead steals while your Street Cred is lower', terms: ['gig-steal'] },
      { text: 'Two rival Units removed by card effects by round 5', terms: ['removal', 'round'] },
    ],
    risks: [
      'No Peace Offering or Three Mouths, One Desire: Hanako’s draw needs a value-pair that comes by itself.',
      'No Towerfall: rival boards are answered one Unit at a time.',
    ],
    source: 'list',
    status: 'draft',
    synergies: ['min-gig', 'low-cred', 'program-fuel'],
  },

  'import-showdown-week-dec-3-15-alt-jackie-hanako-bbg.txt': {
    listId: '6a2731f533499212',
    objective: 'Blue/Green control with more attackers: lower your Gigs to 1 for draw and cheap Programs, bottom-deck or lock the rival’s Units, and steal with Pepe Najarro and Psycho Squad.',
    plan: [
      { phase: 'early', text: 'Sell and Call on turn one. Trust No One lowers a Gig by up to 3 and draws with a min Gig; Jackie Welles: Pour One Out For Me lowers a friendly Gig by up to 2 on your first Blue Unit or Gear each turn and draws if it lands on 1. Floor It, Three Mouths, One Desire and Nocturne OP55 N1 draw.' },
      { phase: 'mid', text: 'Peace Offering makes value-pairs: Hanako Arasaka: Daughter of the Emperor draws 1 per pair each turn, and Pepe Najarro: Working Doubles with a pair readies Jackie and Alt when it attacks. Pyramid Song, Les Élémens and Maman Brigitte: Spirit of Death bottom-deck Units; Mox Inciters makes a rival Unit attack next turn, then blocks.' },
      { phase: 'closing', text: 'Psycho Squad and Pepe (6 power each) steal a Gig at a time once the field is clear; Chrome Reverie stops an attacker until your next turn. One Towerfall and one Placide: Voodoo Sentinel are the late answers.' },
    ],
    keyCards: [
      { id: 'alt_cunningham_soulkiller_architect', role: 'Legend: Spend takes 1 €$ off the next Program per min Gig, or replays a Program from the trash.' },
      { id: 'hanako_arasaka_daughter_of_the_emperor', role: 'Legend: draws 1 per friendly value-pair at the start of your turn; Spend swaps a friendly Gig with a rival Gig.' },
      { id: 'three_mouths_one_desire', role: 'Searches the top 3 and keeps one more card per min Gig.' },
      { id: 'pepe_najarro_working_doubles', role: '6 power for 4: with a value-pair, readies up to two MERC Legends when it attacks.' },
      { id: 'psycho_squad', role: '6 power for 4.' },
    ],
    signals: [
      { text: 'A Gig at 1 by round 2', terms: ['min-gig', 'round'] },
      { text: 'Three or more extra cards drawn by round 4', terms: ['cards-drawn', 'round'] },
      { text: 'A Gig lead by round 6', terms: ['gig-lead', 'round'] },
    ],
    risks: [
      'One Towerfall: a wide rival board is answered one Unit at a time.',
      'No Unit but Placide has more than 6 power, so most attacks steal one Gig.',
    ],
    source: 'list',
    status: 'draft',
    synergies: ['min-gig', 'program-fuel', 'value-pair'],
  },

  'import-collectors-campus-friendly-4-v-jackie-river-bby.txt': {
    listId: '58a0fb067e5241ba',
    objective: 'Blue/Yellow Gear tempo: Blue Gear played free by River Ward lowers your Gigs through Jackie Welles, V: Corporate Exile carries Dying Night for Eddies, and Rockn’ Rockerboy, Jackie Welles: Ride or Die Choom and Placide steal.',
    plan: [
      { phase: 'early', text: 'Sell and Call on turn one. River Ward’s Quick Spend plays a Gear costing 2 or less for free (Dying Night: V’s Pistol, Tetratronic Rippler, Zetatech Faceplate); Jackie Welles: Pour One Out For Me lowers a friendly Gig by up to 2 on your first Blue Unit or Gear each turn and draws if it lands on 1. Trust No One, Floor It and Three Mouths, One Desire draw.' },
      { phase: 'mid', text: 'Augmented Negotiators blocks and makes the rival discard 1. Les Élémens and Pyramid Song bottom-deck Units; Chrome Reverie and Nocturne OP55 N1 stop one attacking. V: Corporate Exile Goes Solo for 5 at 8 power; with Dying Night equipped it lowers a Gig on each attack and readies 2 Eddies at the end of your turn.' },
      { phase: 'closing', text: 'Zetatech Faceplate keeps Gig values mixed: Jackie Welles: Ride or Die Choom gets +2 per even Gig when he attacks and draws per odd Gig when defeated. Rockn’ Rockerboy (8) steals two with one Gear; MT0D12 Flathead can’t be blocked while your Street Cred is lower, and Placide: Voodoo Sentinel bottom-decks a Unit and attacks for 10.' },
    ],
    keyCards: [
      { id: 'river_ward_detective_on_the_hunt', role: 'Legend: Quick Spend plays a Gear costing 2 or less from hand for free.' },
      { id: 'jackie_welles_pour_one_out_for_me', role: 'Legend: your first Blue Unit or Gear each turn lowers a friendly Gig by up to 2, and draws if it lands on 1.' },
      { id: 'v_corporate_exile', role: 'Legend: Go Solo for 5 as an 8-power Unit.' },
      { id: 'dying_night_v_s_pistol', role: 'Gear: lowers a Gig on each attack; on V it readies 2 Eddies at the end of your turn.' },
      { id: 'rockn_rockerboy', role: '8 power for 5: a double steal with one Gear.' },
    ],
    signals: [
      { text: 'Two Units or Legends with Gear equipped by round 3', terms: ['gear-equipped', 'round'] },
      { text: 'A Gig at 1 by round 3', terms: ['min-gig', 'round'] },
      { text: 'A two-Gig steal by round 6', terms: ['double-steal', 'round'] },
    ],
    risks: [
      'Low Gigs and mixed values pull against each other: lowering a Gig can leave no even one for Jackie Welles: Ride or Die Choom.',
      'Two Pyramid Song and no Towerfall: removal is one Unit at a time.',
    ],
    source: 'list',
    status: 'draft',
    synergies: ['min-gig', 'gig-spread'],
  },

  'import-showdown-week-dec-3-23-v-river-viktor-ryy.txt': {
    listId: '0a71c0be834a647e',
    objective: 'Red/Yellow Gear midrange with V: Streetkid: cheap Gear from Viktor Vektor and River Ward on cheap bodies, Gig values pushed high by 6th Street Recruits for Over the Edge and Kerry Eurodyne, and 8-power Units carrying Gear to steal two.',
    plan: [
      { phase: 'early', text: 'Call on turn one: if Viktor Vektor: Sit Down and Relax turns up, his Call adds up to two Gear costing 2 or less from your top five. Equip Secondhand Bombus with Mantis Blades, Satori: Sword of Saburo, Zetatech Faceplate or Adrenaline Converter; River Ward’s Quick Spend plays one for free, even during the rival’s turn.' },
      { phase: 'mid', text: '6th Street Recruits raises a Gig by up to 6 when a friendly Unit steals a d6; Over the Edge defeats a Unit with power up to your d20’s value, and Kerry Eurodyne: The Last Rockerboy’s Spend draws 2 with an 8+ Gig. Meredith Stout: Stone Cold Corpo blocks at 5 (7 against a Legend); Live with the Aftermath makes each player defeat one of their Units.' },
      { phase: 'closing', text: 'Keep an even and an odd Gig for Bootleg Black Sapphire Show’s 2 cards; V: Streetkid’s Call returns it (a BRAINDANCE Program) from the trash. Johnny Silverhand: Never Stop Fighting and Jackie Welles: Ride or Die Choom (+2 per even Gig when he attacks) steal two; Gorilla Arms takes one more Gig on its holder’s first steal each turn.' },
    ],
    keyCards: [
      { id: 'viktor_vektor_sit_down_and_relax', role: 'Legend: Call adds up to two Gear costing 2 or less from the top five cards.' },
      { id: 'river_ward_detective_on_the_hunt', role: 'Legend: Quick Spend plays a Gear costing 2 or less from hand for free.' },
      { id: '6th_street_recruits', role: '6 power for 4: raises a Gig by up to 6 when a friendly Unit steals a d6.' },
      { id: 'over_the_edge', role: 'Defeats a Unit with power up to the value of a friendly d20.' },
      { id: 'johnny_silverhand_never_stop_fighting', role: '8 power for 6: readies after his first won fight each turn.' },
    ],
    signals: [
      { text: 'Two Units or Legends with Gear equipped by round 3', terms: ['gear-equipped', 'round'] },
      { text: 'A friendly Gig at 8 or more by round 4', terms: ['high-gig', 'round'] },
      { text: 'A two-Gig steal by round 6', terms: ['double-steal', 'round'] },
    ],
    risks: [
      'No Adam Smasher: the double steals come from Gear on the 8-power Units and from Jackie’s even Gigs.',
      'Three Secondhand Bombus have 0 power, and Live with the Aftermath costs you a Unit too.',
    ],
    source: 'list',
    status: 'draft',
    synergies: ['gear-equipped', 'gig-spread', 'high-gig'],
  },

  'import-showdown-week-dec-3-14-sasha-jackie-padre-bgg.txt': {
    listId: 'b71749f26b06ceb9',
    objective: 'Green/Blue spend-and-punish with big Units: spend the rival’s Units and defeat them with Wild in the Streets, Overwatch: Panam’s Gift and (Don’t Fear) The Reaper, draw with Panam Palmer and NetWatch Netdriver, and steal with MaxTac AV and Placide.',
    plan: [
      { phase: 'early', text: 'Sell and Call on turn one. Riot Shield makes a Blocker and makes the rival pay 2 more to Go Solo; Sandevistan readies its Unit at the end of your turn, and NetWatch Netdriver draws each time its holder is spent. Pepe Najarro: Working Doubles and Psycho Squad (6 power each) are the first attackers.' },
      { phase: 'mid', text: 'A rival Unit that attacked is still spent on your turn; Padre’s Call and Memory Relapse spend another. Wild in the Streets defeats a spent Unit, Overwatch does it at Quick speed by discarding a card costing at least as much, and The Reaper spends every rival Unit, then defeats one. Panam Palmer: Strength Through Family lets you Call a Legend for free on your turn and draws per face-up Legend when it attacks.' },
      { phase: 'closing', text: 'Sasha Yakovleva: Won’t Let You Down Goes Solo for 5 and gains power equal to the cost of the top card she reveals and keeps on each attack. MaxTac AV may swap a friendly Gig with a rival Gig, and Placide: Voodoo Sentinel discards a Program to bottom-deck a rival Unit and attacks for 10.' },
    ],
    keyCards: [
      { id: 'padre_man_of_the_cross', role: 'Legend: Call spends a rival Unit or draws; Spend sets a Gig to another player’s Gig value.' },
      { id: 'don_t_fear_the_reaper', role: 'Spends every rival Unit, then defeats a spent one.' },
      { id: 'overwatch_panam_s_gift', role: 'Gear: at Quick speed, discard a card to defeat a spent rival Unit costing that much or less.' },
      { id: 'panam_palmer_strength_through_family', role: 'Calls a Legend for free on your turn; draws per face-up Legend when it attacks.' },
      { id: 'sasha_yakovleva_won_t_let_you_down', role: 'Legend: Go Solo for 5; each attack keeps the top card and adds its cost to her power.' },
    ],
    signals: [
      { text: 'Two rival Units defeated by card effects by round 5', terms: ['removal', 'round'] },
      { text: 'Two friendly Legends face-up by round 4', terms: ['legend-face-up', 'round'] },
      { text: 'A two-Gig steal by round 7', terms: ['double-steal', 'round'] },
    ],
    risks: [
      'Sasha has 0 power before her attack reveals a card: a cheap card leaves her a small attacker.',
      'The spend payoffs need spent targets; a rival who keeps its Units ready dodges them.',
    ],
    source: 'list',
    status: 'draft',
    synergies: ['spend-punish', 'legends-up'],
  },

  'import-showdown-week-dec-3-30-royce-v-river-rry.txt': {
    listId: '4b9fb01ea244dc45',
    objective: 'Red/Yellow Gear aggro around Royce: Psycho on the Edge: cheap Gear on cheap Units and Legends, replayed by Viktor Vektor and played free by River Ward, removal from Bonnie and Clyde and Carnage, and a geared Royce Going Solo for a big steal.',
    plan: [
      { phase: 'early', text: 'Sell and Call on turn one. Swordwise Huscle and Viktor Vektor: You Might Feel a Little Pinch (who plays a CYBERWARE Gear costing 2 or less from your trash onto another Unit) come at 3; Kiroshi Optics, Mantis Blades, Satori: Sword of Saburo and Zetatech Faceplate go on them, and River Ward’s Quick Spend plays one for free. Swordwise Huscle draws when it attacks with 5+ power.' },
      { phase: 'mid', text: 'Royce: Psycho on the Edge has +2 power on your turn for each Gear equipped on him: equip him while he is a face-up Legend. Bonnie and Clyde defeats a rival Unit with power 4 or less and Carnage at the Colosseum one with less power than a friendly Unit; Detonate defeats a rival Gear with power 2 or less. Deadman Transmitter is defeated in place of its Unit.' },
      { phase: 'closing', text: 'Royce Goes Solo for 6 and attacks with his Gear: with two Gear he attacks for 10 or more. Rockn’ Rockerboy, Johnny Silverhand: Never Stop Fighting and Yorinobu Arasaka: Steel Dragon steal two with one Gear; Yorinobu plays a Unit costing 4 or less from hand or trash for free. V: Streetkid’s Call returns a BRAINDANCE Program after trashing 3.' },
    ],
    keyCards: [
      { id: 'royce_psycho_on_the_edge', role: 'Legend: Go Solo for 6; +2 power on your turn per equipped Gear.' },
      { id: 'viktor_vektor_you_might_feel_a_little_pinch', role: 'Plays a CYBERWARE Gear costing 2 or less from your trash onto another Unit.' },
      { id: 'river_ward_detective_on_the_hunt', role: 'Legend: Quick Spend plays a Gear costing 2 or less from hand for free.' },
      { id: 'swordwise_huscle', role: '3 power for 3: draws when it attacks with 5+ power.' },
      { id: 'carnage_at_the_colosseum', role: 'Defeats a rival Unit with less power than a friendly Unit, cheaper with 8+ Gigs.' },
    ],
    signals: [
      { text: 'Two Units or Legends with Gear equipped by round 3', terms: ['gear-equipped', 'round'] },
      { text: 'Royce Goes Solo with two Gear', terms: ['go-solo', 'ten-power'] },
      { text: 'A two-Gig steal by round 6', terms: ['double-steal', 'round'] },
    ],
    risks: [
      'Royce leaves the game when he leaves the field after Going Solo, Gear and all.',
      'Royce’s bonus counts only on your turn: on defence he is a 6-power Unit.',
    ],
    source: 'list',
    status: 'draft',
    synergies: ['gear-equipped', 'cyberware', 'braindance'],
  },

  'import-video-dec-6-smasher-reyes-river-ryy.txt': {
    listId: 'f10717f773448d5b',
    objective: 'Red/Yellow Gear midrange built to block: Blockers and three Safety Override turn the rival’s attacks into removal, Sketchy Ripper and River Ward bring the Gear, and Johnny Silverhand and a geared Adam Smasher: Ender of Legends steal two.',
    plan: [
      { phase: 'early', text: 'Sell and Call on turn one. Equip Sketchy Ripper (it finds a Gear in the top three cards each time it attacks) and Augmented Negotiators with Mantis Blades, Satori: Sword of Saburo, Zetatech Faceplate or Adrenaline Converter; River Ward’s Quick Spend plays a Gear costing 2 or less for free, even during the rival’s turn.' },
      { phase: 'mid', text: 'Block with Meredith Stout: Stone Cold Corpo (7 against a Legend), Augmented Negotiators (the rival discards 1) or a Unit carrying Mandibular Upgrade, then arm Safety Override: when your blocker loses, the attacker is defeated too. If a Call during that attack turns up Muamar Reyes, his Call also keeps the blocker from being defeated. MaxTac Suppression Team stops rival Units attacking the turn they are played.' },
      { phase: 'closing', text: 'Muamar’s Spend and Zetatech Faceplate keep an even and an odd Gig for Bootleg Black Sapphire Show’s 2 cards; Gorilla Arms’ extra steal takes a rival Gig whose value no friendly Gig shares. Johnny Silverhand: Never Stop Fighting steals two with one Gear; Adam Smasher Goes Solo for 9, defeats a Unit and attacks.' },
    ],
    keyCards: [
      { id: 'muamar_reyes_el_capitan', role: 'Legend: Call keeps a friendly Unit from being defeated in a fight this turn, or draws; Spend adjusts a Gig by 1.' },
      { id: 'river_ward_detective_on_the_hunt', role: 'Legend: Quick Spend plays a Gear costing 2 or less from hand for free.' },
      { id: 'safety_override', role: 'Quick: the next time a friendly Unit loses a fight this turn, the rival Unit it fought is defeated.' },
      { id: 'augmented_negotiators', role: '2-power Blocker for 3: the rival discards 1 when it blocks.' },
      { id: 'adam_smasher_ender_of_legends', role: 'Legend: Go Solo for 9 defeats a rival Unit and attacks at once.' },
    ],
    signals: [
      { text: 'A ready Blocker on the rival’s turn by round 2', terms: ['ready-blocker', 'round'] },
      { text: 'A rival Unit defeated by Safety Override by round 4', terms: ['removal', 'round'] },
      { text: 'A two-Gig steal by round 6', terms: ['double-steal', 'round'] },
    ],
    risks: [
      'Johnny Silverhand (8) reaches 10 with any one Gear, MaxTac Suppression Team (7) only with a 3-power Gear (Adrenaline Converter or Gorilla Arms), and a Go Solo Adam Smasher (9) with any; the smaller Units need two.',
      'Safety Override needs the rival to attack into your blocker.',
    ],
    source: 'list',
    status: 'draft',
    synergies: ['block-punish', 'gear-equipped', 'gig-spread'],
  },
  'import-community-2-3-5-6.txt': importedPlaceholder('ffc575354134e2c3', ['panam_palmer_nomad_cavalry', 'river_ward_detective_on_the_hunt', 'rogue_amendiares_preem_solo']),
  'import-community-bby-go-solo.txt': importedPlaceholder('594253b4206bf947', ['sasha_yakovleva_won_t_let_you_down', 'v_corporate_exile', 'rogue_amendiares_preem_solo']),
  'import-community-royce-get-big.txt': importedPlaceholder('bfe8f63d47ed6d1d', ['muamar_reyes_el_capitan', 'river_ward_detective_on_the_hunt', 'royce_psycho_on_the_edge']),
  'import-community-ggy-goro.txt': importedPlaceholder('7f9351adb61cab74', ['muamar_reyes_el_capitan', 'goro_takemura_hands_unclean', 'jackie_welles_mama_s_favorite']),
  'import-community-ggy-panam.txt': importedPlaceholder('45165649bdfa2d2f', ['panam_palmer_nomad_cavalry', 'river_ward_detective_on_the_hunt', 'jackie_welles_mama_s_favorite']),
  'import-community-myas-0-3.txt': importedPlaceholder('123989ac62178a69', ['muamar_reyes_el_capitan', 'river_ward_detective_on_the_hunt', 'rogue_amendiares_preem_solo']),
  'import-community-geary-noble.txt': importedPlaceholder('c4f2f718e212f56c', ['muamar_reyes_el_capitan', 'panam_palmer_nomad_cavalry', 'river_ward_detective_on_the_hunt']),
  'import-community-vry.txt': importedPlaceholder('0539fb74020463be', ['river_ward_detective_on_the_hunt', 'v_corporate_exile', 'rogue_amendiares_preem_solo']),
  'import-community-goro-mill.txt': importedPlaceholder('e6073b180f9d4a9a', ['goro_takemura_vengeful_bodyguard', 'muamar_reyes_el_capitan', 'river_ward_detective_on_the_hunt']),
  'import-community-gry-panam-klumsy.txt': importedPlaceholder('52cc6b6777ad629c', ['panam_palmer_nomad_cavalry', 'river_ward_detective_on_the_hunt', 'adam_smasher_ender_of_legends']),
  'import-community-ryg-trauma-team.txt': importedPlaceholder('836166b274cd9618', ['goro_takemura_vengeful_bodyguard', 'river_ward_detective_on_the_hunt', 'v_streetkid']),
  'import-community-azul-amarillo-descartes.txt': importedPlaceholder('02126cf85ba68609', ['muamar_reyes_el_capitan', 'v_corporate_exile', 'rogue_amendiares_preem_solo']),
  'import-community-bby-netrunner.txt': importedPlaceholder('b2088944c5811540', ['alt_cunningham_soulkiller_architect', 'jackie_welles_pour_one_out_for_me', 'viktor_vektor_sit_down_and_relax']),
  'import-community-bald-guys.txt': importedPlaceholder('bfcda79ac1ba4c26', ['padre_man_of_the_cross', 'river_ward_detective_on_the_hunt', 'adam_smasher_ender_of_legends']),
  'import-community-yyg-jacksolo.txt': importedPlaceholder('2007c55d07d62718', ['river_ward_detective_on_the_hunt', 'jackie_welles_mama_s_favorite', 'rogue_amendiares_preem_solo']),
  'import-community-ggy-v3.txt': importedPlaceholder('97b3ba989f14257b', ['hanako_arasaka_daughter_of_the_emperor', 'muamar_reyes_el_capitan', 'padre_man_of_the_cross']),
  'import-community-yyr-eor-list.txt': importedPlaceholder('d31810f10b7f8d75', ['river_ward_detective_on_the_hunt', 'viktor_vektor_sit_down_and_relax', 'adam_smasher_ender_of_legends']),
  'import-community-yyr-you-re-a-rockstar-johnny.txt': importedPlaceholder('587a404379acfcae', ['johnny_silverhand_rocking_renegade', 'muamar_reyes_el_capitan', 'river_ward_detective_on_the_hunt']),
  'import-community-yyr-let-s-gear-up.txt': importedPlaceholder('c8944ce36ed911ae', ['kerry_eurodyne_axe_attitude_audience', 'river_ward_detective_on_the_hunt', 'adam_smasher_ender_of_legends']),
  'import-community-mono-yellow.txt': importedPlaceholder('225d5dbb9efe20d4', ['dum_dum_maelstrom_triggerman', 'muamar_reyes_el_capitan', 'river_ward_detective_on_the_hunt']),
  'import-community-v-s-last-score.txt': importedPlaceholder('403e1b9b7534595b', ['muamar_reyes_el_capitan', 'river_ward_detective_on_the_hunt', 'v_corporate_exile']),
  'import-community-mill-value.txt': importedPlaceholder('a3670222facaf3fb', ['dexter_deshawn_off_the_grid', 'muamar_reyes_el_capitan', 'v_streetkid']),
  'import-community-more-than-placide-ramp.txt': importedPlaceholder('d2ebd71d92bba06d', ['muamar_reyes_el_capitan', 'river_ward_detective_on_the_hunt', 'v_corporate_exile']),
  'import-community-raretotem-s-eor-yyr-deck.txt': importedPlaceholder('d48aab881adf10dc', ['river_ward_detective_on_the_hunt', 'viktor_vektor_sit_down_and_relax', 'adam_smasher_ender_of_legends']),
  'import-community-rry-v-johnny.txt': importedPlaceholder('177e2161df000e49', ['johnny_silverhand_rocking_renegade', 'river_ward_detective_on_the_hunt', 'v_streetkid']),
  'import-community-rry.txt': importedPlaceholder('bd160d7fd0f5debb', ['dexter_deshawn_off_the_grid', 'river_ward_detective_on_the_hunt', 'royce_psycho_on_the_edge']),
  'import-community-yyr-2x-showdown-winner.txt': importedPlaceholder('25765b8825db97fc', ['muamar_reyes_el_capitan', 'river_ward_detective_on_the_hunt', 'adam_smasher_ender_of_legends']),
  'import-community-yyr-johnny.txt': importedPlaceholder('67a7ca1cd02d47a0', ['johnny_silverhand_rocking_renegade', 'river_ward_detective_on_the_hunt', 'rogue_amendiares_preem_solo']),
  // new imported decks are added above this line (scripts/import-links.ts)
};
