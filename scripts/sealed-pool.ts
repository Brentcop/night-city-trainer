// Look at a seeded sealed pool (docs/SEALED.md): the cards by color and type, each with the packs it came from. The contents
// of packs and kits, with their sources and assumptions, are src/content/sealed/packContents.ts. With --build, the decks the
// sealed deck builder (src/lib/sealedBuild.ts) makes of it. Writes nothing.
//
//   npx tsx scripts/sealed-pool.ts --format prerelease|six-pack|chroming-up|chooms-sealed --seed N [--entrant KEY] [--build] [--json]
//
// --format    prerelease (a kit), six-pack, chroming-up (the six packs, then the two later ones) or chooms-sealed (a team's 18)
// --seed      the event's seed (a whole number): the same seed and entrant open the same cards
// --entrant   the entrant's key in the event (default: none); every entrant of one event has a pool of its own
// --build     print the deck built from it and why, instead of the pool (chroming-up: the deck and the two rebuilds with what
//             changed; chooms-sealed: the team's three decks)
// --json      print the pool as JSON instead (chroming-up: { base, later }); with --build, the decks
import { bool, cli, int, oneOf, str } from './lib-node';
import { CARD_BY_ID, cardLabel } from '../src/engine/cards';
import { exportOfficial } from '../src/engine/deck';
import type { Color } from '../src/engine/types';
import { SEALED_FORMATS } from '../src/content/sealed/packContents';
import { PLAY_FORMATS } from '../src/lib/playFormat';
import { buildChromingUp, buildPool, splitTeam, type SealedBuild } from '../src/lib/sealedBuild';
import { cardsOf, openChromingUp, openKit, openSixPack, openTeamPool, poolFingerprint, type ChromingUpOpening, type OpenedPack, type PoolCard, type SealedPool } from '../src/lib/sealedPools';

const { values: V } = cli(import.meta.url, {
  format: oneOf(SEALED_FORMATS),
  seed: int(undefined, { min: 0, max: Number.MAX_SAFE_INTEGER }),
  entrant: str(''),
  build: bool(),
  json: bool(),
});

const COLORS: readonly Color[] = ['Red', 'Blue', 'Green', 'Yellow'];
const TYPES = ['Legend', 'Unit', 'Gear', 'Program'] as const;

/** "packs 1, 4 (Iconic)": where the copies came from. */
function packWords(c: PoolCard, packs: readonly OpenedPack[]): string {
  const seen = new Map<number, number>();
  const at = c.packs.map((n) => {
    const p = packs.find((x) => x.n === n)!;
    const k = seen.get(n) ?? 0;
    seen.set(n, k + 1);
    const as = p.cards.filter((x) => x.id === c.id)[k]!.as;
    const name = p.kind === 'kit-legends' ? 'kit Legends' : p.kind === 'promo' ? 'promo' : `pack ${n}`;
    return as === 'Iconic' ? `${name} (Iconic)` : name;
  });
  return at.join(', ');
}

function cardLines(cards: readonly PoolCard[], packs: readonly OpenedPack[]): string[] {
  const out: string[] = [];
  for (const color of COLORS) {
    const mine = cards.filter((c) => CARD_BY_ID[c.id]!.color === color);
    if (!mine.length) continue;
    out.push('', `${color} (${mine.reduce((a, c) => a + c.n, 0)})`);
    for (const type of TYPES) {
      const of = mine.filter((c) => CARD_BY_ID[c.id]!.type === type);
      if (!of.length) continue;
      of.sort((a, b) => (CARD_BY_ID[a.id]!.cost ?? 0) - (CARD_BY_ID[b.id]!.cost ?? 0) || (a.id < b.id ? -1 : 1));
      out.push(`  ${type === 'Gear' ? 'Gear' : `${type}s`} (${of.reduce((a, c) => a + c.n, 0)})`);
      for (const c of of) {
        const d = CARD_BY_ID[c.id]!;
        out.push(`    ${c.n} ${cardLabel(d).padEnd(46)} ${d.rarity.padEnd(8)} ${packWords(c, packs)}`);
      }
    }
  }
  return out;
}

function poolLines(pool: SealedPool): string[] {
  const total = pool.cards.reduce((a, c) => a + c.n, 0);
  const legends = pool.cards.filter((c) => CARD_BY_ID[c.id]!.type === 'Legend');
  return [
    `${PLAY_FORMATS[pool.format].label} (${PLAY_FORMATS[pool.format].rules}), seed ${pool.seed}${pool.entrant ? `, entrant ${pool.entrant}` : ''}: ${total} cards from ${pool.packs.filter((p) => p.kind === 'booster').length} boosters${pool.format === 'prerelease' ? ', the kit’s Legends and its promo' : ''}`,
    `Legends opened: ${legends.reduce((a, c) => a + c.n, 0)} (${new Set(legends.map((c) => CARD_BY_ID[c.id]!.name)).size} names). Contents version ${pool.contents}, pool ${poolFingerprint(pool)}.`,
    ...cardLines(pool.cards, pool.packs),
  ];
}

function usageError(msg: string): never {
  console.error(`error: ${msg}\nRun with --help for usage.`);
  process.exit(2);
}
const format = V.format ?? usageError(`--format is needed (${SEALED_FORMATS.join(' | ')})`);
const seed = V.seed ?? usageError('--seed is needed');

let up: ChromingUpOpening | null = null;
let pool: SealedPool;
if (format === 'prerelease') pool = openKit(seed, V.entrant);
else if (format === 'six-pack') pool = openSixPack(seed, V.entrant);
else if (format === 'chooms-sealed') pool = openTeamPool(seed, V.entrant);
else pool = (up = openChromingUp(seed, V.entrant)).base;

/** A built deck: its cards (the sideboard is the rest of the pool) and why. */
const deckLines = (title: string, b: SealedBuild): string[] => [
  title,
  ...b.reasons.words,
  ...b.reasons.considered.map((c) => `  ${c.colors.join(', ')}: ${c.score === null ? `too few cards (${c.cards})` : `score ${c.score} (${c.cards} cards)`}`),
  ...b.problems.map((p) => `  problem: ${p}`),
  '',
  exportOfficial({ ...b.deck, sideboard: [] }),
  '',
];

if (V.build) {
  if (up) {
    const builds = buildChromingUp(up);
    if (V.json) console.log(JSON.stringify({ format, seed, entrant: V.entrant, builds }, null, 2));
    else console.log(builds.flatMap((b) => [...(b.change ? [`After round ${b.afterRound}: ${b.change.words}`] : []), ...deckLines(b.change ? '' : 'Before round 1', b.build)]).join('\n'));
  } else if (format === 'chooms-sealed') {
    const team = splitTeam(pool.cards);
    if (V.json) console.log(JSON.stringify({ format, seed, entrant: V.entrant, team }, null, 2));
    else console.log(team.decks.flatMap((d, i) => deckLines(`Deck ${i + 1}`, d)).join('\n'));
  } else {
    const b = buildPool(pool);
    if (V.json) console.log(JSON.stringify({ format, seed, entrant: V.entrant, build: b }, null, 2));
    else console.log(deckLines(PLAY_FORMATS[format].label, b).join('\n'));
  }
} else if (V.json) console.log(JSON.stringify(up ?? pool, null, 2));
else {
  const out = poolLines(pool);
  for (const l of up?.later ?? []) out.push('', `After round ${l.afterRound}:`, ...cardLines(cardsOf(l.packs), l.packs));
  console.log(out.join('\n'));
}
