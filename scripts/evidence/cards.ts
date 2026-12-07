// Card and package findings (associations).
// Part of the findings builder (scripts/evidence-build.ts, docs/EVIDENCE.md), split from that one file by kind of
// finding on 2026-12-07; the code is as it was there.
import { CARDS } from '../../src/engine/cards';
import { cardAnalysis, packageFact } from '../../src/lib/cardFacts';
import { cardSellShare } from '../../src/lib/sellShare';
import { Z95, type AdjustedEstimate, type GapNote } from '../../src/lib/findings';
import { type Draft, finite } from './common';
import type { EvidenceDeck } from './inputs';
import type { Ctx } from './results';

/** The adjusted estimate of a card on a list from an --adjusted file (null without one). */
function adjustedOf(ctx: Ctx, listId: string, deckName: string, cardId: string): AdjustedEstimate | undefined {
  const a = ctx.inputs.adjusted;
  if (!a) return undefined;
  const di = a.data.decks.findIndex((x) => x.id === listId || (!x.id && x.deck === deckName));
  const deck = a.data.decks[di];
  const ci = deck ? deck.cards.findIndex((c) => c.id === cardId) : -1;
  const c = deck?.cards[ci];
  if (!deck || !c || !finite(c.adj) || !finite(c.se) || !finite(c.shrunk)) return undefined;
  // the shrunk value's posterior: normal prior N(0, τ²) and the estimate's normal likelihood
  const sdPost = Math.sqrt((deck.tau ** 2 * c.se ** 2) / (deck.tau ** 2 + c.se ** 2));
  return {
    method: 'landmark-stratified-shrunk',
    estimate: c.adj,
    lower: c.lo,
    upper: c.hi,
    shrunk: c.shrunk,
    shrunkLower: c.shrunk - Z95 * sdPost,
    shrunkUpper: c.shrunk + Z95 * sdPost,
    simVersion: a.data.manifest?.simVersion ?? 0,
    bot: a.data.manifest?.bot?.level ?? '?',
    source: { file: a.file, path: `decks[${di}].cards[${ci}].shrunk` },
  };
}

/** Each card's type, for the sell share (a Program cast in a reaction window is a use from hand). */
const CARD_TYPE = new Map(CARDS.map((c) => [c.id, c.type]));

export function cards(ctx: Ctx, d: EvidenceDeck, listId: string, gaps: GapNote[]): Draft[] {
  const an = ctx.inputs.analysis;
  const di = an ? an.decks.findIndex((x) => x.id === listId) : -1;
  const deck = an?.decks[di];
  if (!an || !deck) {
    gaps.push({ code: 'no-card-data' });
    return [];
  }
  if (!ctx.inputs.adjusted) gaps.push({ code: 'no-adjusted' });
  const p = ctx.inputs.paths.analysis;
  const dec = ctx.inputs.decisions ?? null;
  // a card's modes are in its deck's part of the decision report, beside the index in a directory of its name
  // (public/data/decisions/<listId>.json, src/lib/telemetrySlices.ts)
  const dp = `${(ctx.inputs.paths.decisions ?? 'public/data/decisions.json').replace(/\.json$/, '')}/${listId}.json`;
  const ddi = dec ? dec.decks.findIndex((x) => x.listId === listId) : -1;
  const out: Draft[] = [];
  let thin = 0;
  deck.cards.forEach((c, ci) => {
    const fact = cardAnalysis(an, p, c.id, listId);
    if (!fact?.gap || fact.wonDrawn.rate === null || fact.wonNotDrawn.rate === null) {
      thin++;
      return;
    }
    const adjusted = adjustedOf(ctx, listId, deck.deck, c.id);
    // how often the bot sold it, from the decision telemetry of this list (a Program's reactions are uses from hand too)
    const sold = dec && ddi >= 0 ? cardSellShare(dec, c.id, { listId, reactFromHand: CARD_TYPE.get(c.id) === 'Program' }) : null;
    const dci = sold ? dec!.decks[ddi]!.cards.findIndex((x) => x.id === c.id) : -1;
    const dm = dec?.manifest;
    out.push({
      test: 'bh',
      kind: 'card-assoc',
      subject: { listId, deck: d.deck.name, file: d.file, card: { id: c.id, name: c.name } },
      estimate: fact.gap.gap,
      lower: fact.gap.low95,
      upper: fact.gap.high95,
      level: 0.95,
      baseline: 0,
      games: fact.deckGames,
      n: Math.min(fact.wonDrawn.games, fact.wonNotDrawn.games),
      method: 'association',
      simVersion: fact.basis.simVersion ?? 0,
      bot: fact.basis.bot ?? '?',
      field: an.manifest?.field?.mode ?? '?',
      sources: [
        { file: p, path: `decks[${di}].cards[${ci}].wrSeen` },
        { file: p, path: `decks[${di}].cards[${ci}].wrNotSeen` },
        { file: p, path: `decks[${di}].cards[${ci}].seenGames` },
        { file: p, path: `decks[${di}].games` },
        ...(sold ? [{ file: dp, path: `cards[${dci}].modes` }] : []),
      ],
      family: { key: `${listId}:cards`, size: 0, correction: 'bh' },
      flags: [],
      ...(adjusted ? { adjusted } : {}),
      detail: {
        rates: { a: fact.wonDrawn.rate, aGames: fact.wonDrawn.games, b: fact.wonNotDrawn.rate, bGames: fact.wonNotDrawn.games, aLabel: 'drawn', bLabel: 'not drawn' },
        ...(sold ? { sold: { n: sold.sold, of: sold.uses, bot: dm?.bot?.level ?? '?', simVersion: typeof dm?.simVersion === 'number' ? dm.simVersion : 0, run: dm?.runId ?? null, date: dm?.createdAt ?? null } } : {}),
      },
    });
  });
  if (thin) gaps.push({ code: 'thin-cards', n: thin });
  return out;
}

export function packages(ctx: Ctx, d: EvidenceDeck, listId: string, gaps: GapNote[]): Draft[] {
  const rep = ctx.inputs.synergies;
  const di = rep ? rep.decks.findIndex((x) => x.listId === listId) : -1;
  const deck = rep?.decks[di];
  if (!rep || !deck) return [];
  if (rep.catalogueVersion !== ctx.inputs.catalogueVersion) {
    gaps.push({ code: 'catalogue-changed' });
    return [];
  }
  const p = ctx.inputs.paths.synergies;
  const out: Draft[] = [];
  let thin = 0;
  deck.synergies.forEach((s, si) => {
    const fact = packageFact(rep, p, s.id, { listId, catalogueVersion: ctx.inputs.catalogueVersion });
    if (!fact?.lift || fact.wonOnline.rate === null || fact.wonNever.rate === null) {
      thin++;
      return;
    }
    out.push({
      test: 'bh',
      kind: 'package-assoc',
      subject: { listId, deck: d.deck.name, file: d.file, package: { id: s.id, name: s.name } },
      estimate: fact.lift.gap,
      lower: fact.lift.low95,
      upper: fact.lift.high95,
      level: 0.95,
      baseline: 0,
      games: fact.games,
      n: Math.min(fact.wonOnline.games, fact.wonNever.games),
      method: 'association',
      simVersion: fact.basis.simVersion ?? 0,
      bot: fact.basis.bot ?? '?',
      field: rep.manifest?.field?.mode ?? '?',
      sources: [
        { file: p, path: `decks[${di}].synergies[${si}].online` },
        { file: p, path: `decks[${di}].synergies[${si}].never` },
      ],
      family: { key: `${listId}:packages`, size: 0, correction: 'bh' },
      flags: [],
      detail: {
        rates: { a: fact.wonOnline.rate, aGames: fact.wonOnline.games, b: fact.wonNever.rate, bGames: fact.wonNever.games, aLabel: 'online', bLabel: 'never online' },
        ...(fact.assembled.rate !== null ? { assembled: fact.assembled.rate } : {}),
        ...(fact.online.rate !== null ? { online: fact.online.rate } : {}),
      },
    });
  });
  if (thin) gaps.push({ code: 'thin-packages', n: thin });
  return out;
}
