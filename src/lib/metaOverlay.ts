// The meta overlay (docs/META_OVERLAY.md): what people play, laid beside how strong our numbers say it is, by colour pill.
// Pure, plain data; the view is src/ui/components/MetaOverlay.tsx (lazy, Power ratings only, feature `metaOverlay`).
//
// Three kinds of outside figure, never mixed with each other or with ours:
//   - each cyberpunk-tcg-sim.online report's field (src/data/outsideMeta.json): a pill's share is the sum of the listed
//     trios of that pill; a trio with a Legend that matched no card is "not placed"; what the report does not list trio
//     by trio is "not listed";
//   - the library's Night City Showdown winning lists (isShowdownWinner): what WON store events, one list per win, not
//     what was played;
//   - choom.gg's hand tiers (src/data/meta.json through choomArchetypes): rated by editors, no shares.
// Our side is the power rating (`wrField` in ratings.json, the lead number, src/lib/deckLead.ts) of the library's lists of
// the pill, each list once (distinctLists): how many are rated, the median, and the best with its 90% range. The best
// of several noisy estimates reads high by chance, so the median is given beside it. The pill is the one definition of
// src/lib/colorSplit.ts (comboOf), so a pill here is the pill on every tile.
import { comboOf } from './colorSplit';
import { deckLead, type DeckLead } from './deckLead';
import { distinctLists } from './distinctLists';
import { isShowdownWinner } from './importedOrigin';
import { legendsKey, sourceWhen, trioKey, type ChoomRow, type OutsideMetaFile } from './outsideMeta';
import type { RatingRow, RatingsFile } from './playedRecord';
import type { DeckList } from '../engine/types';

/** What the overlay reads of a library deck. */
export interface OverlayDeck {
  file: string;
  deck: Pick<DeckList, 'name' | 'legends' | 'main'>;
  prov?: { origin?: string; via?: string; added?: string };
}

/** One outside report as the overlay names it. */
export interface OverlaySource {
  id: string;
  site: string;
  title: string;
  link: string;
  /** the day the figures were collected */
  collected: string;
  /** the report's own period or day, in words ('' when it gives none) */
  when: string;
  /** what a share is a share of */
  shareOf: string;
  /** the share (percent) of its field the report does not list trio by trio */
  unlisted: number;
  /** the share (percent) of listed trios with a Legend that matched no card, so no pill */
  unplaced: number;
}

/** Our side of a pill: the library's lists of it, each once. */
export interface OverlayOurs {
  /** library lists of the pill (each list once) */
  lists: number;
  /** of them, with a power rating on their current list */
  rated: number;
  /** the median expected win rate against the library of the rated ones (0 to 1), or null */
  median: number | null;
  /** the rated list with the highest lead number, preferring lists with SMALL_SAMPLE games or more */
  best: { name: string; file: string; lead: DeckLead } | null;
}

export interface OverlayRow {
  pill: string;
  /** each source's share (percent of its field) for this pill, by source id; absent when the source lists none */
  shares: Record<string, number>;
  /** library Night City Showdown winning lists of this pill */
  showdown: number;
  /** choom.gg's archetypes of this pill with their hand tier */
  choom: { title: string; tier: string; link: string }[];
  ours: OverlayOurs;
}

export interface MetaOverlay {
  /** pills some outside figure names, most Showdown wins first, then the largest share in any report, then the pill */
  rows: OverlayRow[];
  /** library pills no outside figure names, with our side only, best rating first */
  libraryOnly: OverlayRow[];
  sources: OverlaySource[];
  showdown: { lists: number; from: string; to: string };
  /** the day choom.gg's ratings were collected ('' when not said) */
  choomCollected: string;
}

const round1 = (x: number) => Math.round(x * 10) / 10;

function median(xs: readonly number[]): number | null {
  if (!xs.length) return null;
  const s = [...xs].sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 ? s[m]! : (s[m - 1]! + s[m]!) / 2;
}

/** The days a Showdown list's Via line says it was played (its first part: "played 2026-11-29", "played between 2026-11-26 and 2026-12-03"). */
function playedDays(via: string | undefined): string[] {
  const played = (via ?? '').split(';')[0] ?? '';
  return /\bplayed\b/.test(played) ? (played.match(/\d{4}-\d{2}-\d{2}/g) ?? []) : [];
}

/**
 * Lay the outside figures over ours by colour pill.
 *
 * `lib` is the library as shipped (every file: a Showdown win is a file, even when its list is another deck's); our
 * side reads it one list each. `ratingsRows` are ratings.json's rows (looked up by deck name, as RATED is elsewhere),
 * `ratings` the file for the historical mark. `outside` is null when the sim site's figures are off or not in the build.
 */
export function metaOverlay(
  lib: readonly OverlayDeck[],
  ratingsRows: readonly RatingRow[],
  ratings: RatingsFile,
  outside: Pick<OutsideMetaFile, 'sources'> | null,
  choom: readonly ChoomRow[] = [],
): MetaOverlay {
  const rows = new Map<string, OverlayRow>();
  const row = (pill: string): OverlayRow => {
    let r = rows.get(pill);
    if (!r) rows.set(pill, (r = { pill, shares: {}, showdown: 0, choom: [], ours: { lists: 0, rated: 0, median: null, best: null } }));
    return r;
  };

  // Our side: each list once.
  const rated = new Map(ratingsRows.map((r) => [r.name, r]));
  const leads = new Map<string, { name: string; file: string; lead: DeckLead }[]>();
  for (const d of distinctLists(lib).kept) {
    const pill = comboOf(d.deck.legends);
    const r = row(pill);
    r.ours.lists++;
    const lead = deckLead(rated.get(d.deck.name), ratings);
    if (lead) (leads.get(pill) ?? leads.set(pill, []).get(pill)!).push({ name: d.deck.name, file: d.file, lead });
  }
  for (const [pill, ls] of leads) {
    const r = row(pill);
    r.ours.rated = ls.length;
    r.ours.median = median(ls.map((x) => x.lead.v));
    const pool = ls.some((x) => !x.lead.small) ? ls.filter((x) => !x.lead.small) : ls;
    r.ours.best = pool.reduce((a, b) => (b.lead.v > a.lead.v ? b : a));
  }

  // The Showdown winners: every file, one win each.
  const winners = lib.filter((d) => isShowdownWinner(d.prov?.origin));
  for (const d of winners) row(comboOf(d.deck.legends)).showdown++;
  const days = winners.flatMap((d) => playedDays(d.prov?.via)).sort();

  // Each report's field by pill.
  const sources: OverlaySource[] = [];
  for (const s of outside?.sources ?? []) {
    let listed = 0;
    let unplaced = 0;
    for (const f of s.field) {
      listed += f.share;
      if (!trioKey(f.trio)) {
        unplaced += f.share;
        continue;
      }
      const r = row(comboOf(f.trio.ids.filter((x): x is string => x !== null)));
      r.shares[s.id] = round1((r.shares[s.id] ?? 0) + f.share);
    }
    sources.push({ id: s.id, site: s.site, title: s.title, link: s.link, collected: s.collected, when: sourceWhen(s), shareOf: s.shareOf, unlisted: round1(Math.max(0, 100 - listed)), unplaced: round1(unplaced) });
  }

  // choom.gg's hand tiers.
  for (const c of choom) if (legendsKey(c.legends)) row(comboOf(c.legends)).choom.push({ title: c.title, tier: c.tier, link: c.link });

  const named = (r: OverlayRow) => r.showdown > 0 || r.choom.length > 0 || Object.keys(r.shares).length > 0;
  const topShare = (r: OverlayRow) => Math.max(0, ...Object.values(r.shares));
  const all = [...rows.values()];
  const shown = all.filter(named).sort((a, b) => b.showdown - a.showdown || topShare(b) - topShare(a) || a.pill.localeCompare(b.pill));
  const libraryOnly = all.filter((r) => !named(r)).sort((a, b) => (b.ours.best?.lead.v ?? -1) - (a.ours.best?.lead.v ?? -1) || a.pill.localeCompare(b.pill));
  const choomCollected = choom.map((c) => c.collected).filter(Boolean).sort()[0] ?? '';
  return { rows: shown, libraryOnly, sources, showdown: { lists: winners.length, from: days[0] ?? '', to: days[days.length - 1] ?? '' }, choomCollected };
}

/**
 * How well a count of winning lists pins a pill's share of the wins: the widest 90% range of a proportion out of `lists`
 * (at a share of one half, normal approximation), in whole points. 38 lists: about ±13 points.
 */
export function showdownPrecisionWords(lists: number): string {
  if (lists < 1) return '';
  const pts = Math.round(164.5 * Math.sqrt(0.25 / lists));
  return `With ${lists} list${lists === 1 ? '' : 's'}, a pill's share of the wins is known to about ±${pts} points (90%), so a difference of a few lists between two pills is chance as often as not.`;
}

/** The words the view uses, defined once. */
export const OVERLAY_WORDS = {
  what: 'What people play, beside how strong our numbers say it is, by colour pill (one letter per Legend).',
  pills: 'A pill holds many lists: two decks of one pill can play very differently, so a pill’s row says what is played and won with those colours, not how one list does.',
  shares: 'A report’s share is the share of its own field whose Legend trio has this pill; its figures are another site’s, collected on the day named, and never mixed into ours.',
  showdown: 'Showdown winning lists are what won store events (one list per win, read off melee.gg by the owner), not what was played: a pill many people bring wins more often for that reason alone.',
  choom: 'choom.gg’s tiers are rated by hand by its editors, not computed from results.',
  ours: 'Our figure is the power rating: the expected win rate against our library with the Hard bot on both seats, a simulation, not people’s results. The best of several lists reads high by chance, so the median is beside it.',
  notAgainst: 'Our rating is against our library, not against the field a report shows. The Regionals forecast takes a report’s field as its own when asked.',
} as const;
