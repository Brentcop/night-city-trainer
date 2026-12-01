// What a sealed player opens (docs/SEALED.md; docs/ROADMAP3.md MOD-4): the one table of pack and kit contents, to be edited
// here and nowhere else. Data only; src/lib/sealedPools.ts opens packs by it.
//
//   - Every fact carries its source (SOURCES: link and day), or `assumption: true` with the reason: nobody has published it.
//     Facts are in our own words; no text of a source is copied.
//   - Which card has which rarity is not repeated here: the pools read it from src/data/cards.json (set and rarity), and
//     `contentsProblems` checks that it agrees with the published counts.
//   - To change a fact: edit it (with its source, or keep the assumption label), raise `version`, take the pinned pools in
//     tests/sealed-pools.test.ts again, and update docs/SEALED.md. A pool names the version it was opened by, and the same
//     seed can open other cards under another one.
import type { PlayFormat } from '../../lib/playFormat';

/** The formats decks are built in from opened packs. */
export type SealedFormat = Exclude<PlayFormat, 'chooms'>;
export const SEALED_FORMATS: readonly SealedFormat[] = ['prerelease', 'six-pack', 'chroming-up', 'chooms-sealed'];

export interface SourceRef {
  title: string;
  /** who says it: the publisher itself, a site reporting the publisher's announcement, or a card database */
  kind: 'official' | 'reported' | 'database';
  url: string;
  /** the day the page carries, YYYY-MM-DD, when it carries one */
  published?: string;
  /** the day it was read or saved, YYYY-MM-DD */
  read: string;
}

export const SOURCES = {
  kit: { title: 'Welcome to Night City Pre-Release kit, cyberpunktcg.com', kind: 'official', url: 'https://cyberpunktcg.com/blog/wnc-pr-kit', published: '2026-09-23', read: '2026-12-01' },
  primer: { title: 'Sealed primer, cyberpunktcg.com', kind: 'official', url: 'https://cyberpunktcg.com/blog/sealed-primer', published: '2026-08-19', read: '2026-12-01' },
  guide: { title: 'Pre-Release event guide, cyberpunktcg.com', kind: 'official', url: 'https://cyberpunktcg.com/prerelease-event-guide', read: '2026-12-01' },
  sideEvents: { title: 'Side-event preview, cyberpunktcg.com', kind: 'official', url: 'https://cyberpunktcg.com/blog/side-event-preview', published: '2026-10-19', read: '2026-12-01' },
  rules: { title: 'Official tournament rules, sections D.2.1 to D.2.4', kind: 'official', url: 'https://api.netdeck.gg/api/cyberpunk/tournament-rules', read: '2026-12-01' },
  breakdown: { title: 'Welcome to Night City set breakdown (the publisher’s announcement as reported by choom.gg)', kind: 'reported', url: 'https://choom.gg/blog/welcome-to-night-city-set-breakdown', published: '2026-04-10', read: '2026-12-01' },
  catalogue: { title: 'Printings in the card catalogue src/data/cards.json is built from', kind: 'database', url: 'https://cyberpunk-tcg-sim.online/', read: '2026-10-19' },
} as const satisfies Record<string, SourceRef>;
export type SourceKey = keyof typeof SOURCES;

/** A value with where it comes from; `also` names further sources that say the same. */
export type Fact<T> = { value: T; note?: string } & ({ source: SourceKey; also?: readonly SourceKey[] } | { assumption: true; why: string });

/** The rarities of cards.json that a booster holds. */
export type BoosterRarity = 'Common' | 'Uncommon' | 'Rare' | 'Epic' | 'Secret';
/** What a Rare+ slot can show instead of a Rare; an Iconic is another art of a card of the set. */
export type RarePlus = 'Epic' | 'Secret' | 'Iconic';

export interface PackContents {
  /** raised with every edit */
  version: number;
  /** the set the boosters hold (CardDef.set); only its cards are in them */
  set: Fact<string>;
  /** distinct cards of the set by rarity (cards.json must agree) */
  setCounts: Fact<Readonly<Record<BoosterRarity, number>>>;
  booster: {
    cards: Fact<number>;
    slots: Fact<{ Common: number; Uncommon: number; rarePlus: number }>;
    /** one pack in this many holds at least one of the rarity */
    onePackIn: Fact<Readonly<Record<RarePlus, number>>>;
    /** how the Rare+ slots are drawn: each on its own, alike, with the odds that give `onePackIn` */
    rarePlusDraw: Fact<'independent'>;
    /** the cards of a rarity are equally likely */
    cardDraw: Fact<'uniform'>;
    /** whether two ordinary cards of one rarity in a pack can be the same card */
    repeats: Fact<boolean>;
    /** how Legends come: as ordinary cards of their rarity (so a pack can hold none or several) */
    legends: Fact<'by-rarity'>;
    /** whether one pack's cards say anything about the next one's (box collation) */
    packs: Fact<'independent'>;
  };
  /** the cards with an Iconic Rare printing (card ids): the same game card in another art */
  iconic: Fact<readonly string[]>;
  iconicDraw: Fact<'uniform'>;
  /** booster packs opened before the first game, per player (per team in Chooms) */
  boosters: Readonly<Record<SealedFormat, Fact<number>>>;
  /** Chroming Up's later packs: so many boosters after that round */
  later: Fact<readonly { afterRound: number; boosters: number }[]>;
  kit: {
    /** Legends in a kit beside its boosters */
    legends: Fact<number>;
    legendPool: Fact<readonly string[]>;
    legendDraw: Fact<'uniform-different'>;
    /** the playable promo card in every kit */
    promo: Fact<string>;
  };
}

export const PACK_CONTENTS: PackContents = {
  version: 1,
  set: { value: 'welcometonightcityretail', source: 'kit', note: 'Welcome to Night City, Retail. The ten cards found only in the two starter decks are of other sets, so no booster holds one.' },
  setCounts: { value: { Common: 60, Uncommon: 32, Rare: 32, Epic: 12, Secret: 4 }, source: 'breakdown', note: '140 different cards. V: Streetkid has two ordinary printings (005a, 005b) and is one Rare.' },
  booster: {
    cards: { value: 12, source: 'breakdown' },
    slots: { value: { Common: 7, Uncommon: 3, rarePlus: 2 }, source: 'breakdown', note: 'A Rare+ slot shows a Rare, an Epic Rare, a Secret Rare or an Iconic Rare.' },
    onePackIn: { value: { Epic: 4, Secret: 24, Iconic: 18 }, source: 'breakdown', note: 'Published as rough rates ("about one in").' },
    rarePlusDraw: {
      value: 'independent',
      assumption: true,
      why: 'How the two Rare+ slots are filled is not published. Two like slots, each drawn on its own with the odds that give the published rates, is the plainest reading; a pack with two Epic Rares is then possible.',
    },
    cardDraw: { value: 'uniform', assumption: true, why: 'No source says that a card of a rarity is printed more often than another of it.' },
    repeats: { value: false, assumption: true, why: 'Not published. A pack rarely repeats a card within a rarity; an Iconic Rare may still come with the ordinary card.' },
    legends: {
      value: 'by-rarity',
      assumption: true,
      why: 'No Legend slot is published. cards.json gives the set’s 20 Legends ordinary rarities (15 Rare, 3 Epic, 2 Secret), so they come in the Rare+ slots like any card of their rarity. The sealed rules provide for players with fewer than three Legends (D.2.2 to D.2.4), which agrees.',
    },
    packs: { value: 'independent', assumption: true, why: 'How a display of 24 packs is collated is not published.' },
  },
  iconic: {
    value: [
      'adam_smasher_ender_of_legends',
      'adam_smasher_metal_over_meat',
      'alt_cunningham_mother_of_daemons',
      'alt_cunningham_soulkiller_architect',
      'dexter_deshawn_off_the_grid',
      'dum_dum_maelstrom_triggerman',
      'evelyn_parker_beautiful_enigma',
      'goro_takemura_vengeful_bodyguard',
      'hanako_arasaka_daughter_of_the_emperor',
      'hanako_arasaka_in_a_gilded_cage',
      'jackie_welles_mama_s_favorite',
      'johnny_silverhand_never_stop_fighting',
      'johnny_silverhand_rocking_renegade',
      'judy_alvarez_braindance_maestro',
      'judy_alvarez_nothing_to_doubt',
      'kerry_eurodyne_axe_attitude_audience',
      'muamar_reyes_el_capitan',
      'overwatch_panam_s_gift',
      'padre_man_of_the_cross',
      'panam_palmer_nomad_cavalry',
      'panam_palmer_strength_through_family',
      'river_ward_detective_on_the_hunt',
      'rogue_amendiares_preem_solo',
      'rogue_amendiares_queen_of_the_afterlife',
      'royce_psycho_on_the_edge',
      'sandayu_oda_hanako_s_guardian',
      'sasha_yakovleva_won_t_let_you_down',
      'the_relic_experimental_biochip',
      'towerfall',
      'v_streetkid',
      'wakako_okada_peace_and_harmony',
    ],
    source: 'catalogue',
    note: 'The set’s printings 141 to 171: 31, the published number (breakdown). They are the set’s 20 Legends, 8 Units, 2 Gear and a Program; by the cards’ own rarity 18 Rare, 9 Epic and 4 Secret.',
  },
  iconicDraw: {
    value: 'uniform',
    assumption: true,
    why: 'Only the rate for any Iconic Rare is published. The catalogue labels three kinds (Legend, other, Secret), and the four Secret ones may well be rarer; with no rate for a kind, each of the 31 is equally likely.',
  },
  boosters: {
    prerelease: { value: 6, source: 'rules', also: ['kit', 'primer', 'guide'] },
    'six-pack': { value: 6, source: 'rules', also: ['sideEvents'] },
    'chroming-up': { value: 6, source: 'rules', also: ['sideEvents'] },
    'chooms-sealed': { value: 18, source: 'rules', also: ['sideEvents'], note: 'One pool for the team of three.' },
  },
  later: {
    value: [
      { afterRound: 1, boosters: 1 },
      { afterRound: 2, boosters: 1 },
    ],
    source: 'rules',
    also: ['sideEvents'],
  },
  kit: {
    legends: { value: 3, source: 'rules', also: ['kit'] },
    legendPool: {
      value: [
        'adam_smasher_ender_of_legends',
        'alt_cunningham_soulkiller_architect',
        'dexter_deshawn_off_the_grid',
        'dum_dum_maelstrom_triggerman',
        'goro_takemura_vengeful_bodyguard',
        'muamar_reyes_el_capitan',
        'padre_man_of_the_cross',
        'rogue_amendiares_preem_solo',
        'royce_psycho_on_the_edge',
        'wakako_okada_peace_and_harmony',
      ],
      source: 'kit',
      also: ['catalogue'],
      note: 'Also the catalogue’s Pre-Release printings 001 to 010.',
    },
    legendDraw: {
      value: 'uniform-different',
      assumption: true,
      why: 'Whether a kit’s three Legends always differ is not said. A kit with one Legend twice could not field three by itself, so three different ones, each equally likely.',
    },
    promo: { value: 'gorilla_arms', source: 'kit', also: ['catalogue'], note: 'A promo printing (Pre-Release 011) of the set’s Gorilla Arms: the same game card, so boosters can add more copies.' },
  },
};

/** Every fact of the table with the path to it, for the checks. */
export function factsOf(contents: PackContents = PACK_CONTENTS): { path: string; fact: Fact<unknown> }[] {
  const out: { path: string; fact: Fact<unknown> }[] = [];
  const walk = (x: unknown, path: string) => {
    if (!x || typeof x !== 'object') return;
    if ('value' in x) out.push({ path, fact: x as Fact<unknown> });
    else for (const [k, v] of Object.entries(x)) walk(v, path ? `${path}.${k}` : k);
  };
  walk(contents, '');
  return out;
}
