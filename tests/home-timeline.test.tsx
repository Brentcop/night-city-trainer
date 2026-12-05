// Home's data timeline and the dates on its blocks (2026-12-04): every figure Home leans on says when it was measured,
// the timeline lists them newest first with the next event ahead, and the hero says when and why its deck was picked,
// with a warning when the ratings changed after the pick was made (src/lib/homeTimeline.ts, Home.tsx).
import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { dayOf, daysAgo, homeTimeline, measuredWords, pickStaleNote, relativeDay, shortDay, type RecommendationFacts, type TimelineInput } from '../src/lib/homeTimeline';
import { DataTimelineView } from '../src/ui/components/DataTimeline';
import { newestDecks, PickWhen, RatingsWhen, RecommendedHeroView } from '../src/ui/pages/Home';
import { RECOMMENDATION, RECOMMENDATION_FACTS } from '../src/content/recommendation';
import { BUILTIN } from '../src/lib/browserLibrary';
import { RATINGS } from '../src/data/index';
import { setArtEnabled } from '../src/ui/art';
import type { LibraryDeck } from '../src/lib/library';

/** Noon on a day in the reader's time zone, so the local day is that day wherever the test runs. */
const noon = (day: string) => new Date(`${day}T12:00:00`).getTime();
const NOW = noon('2026-12-04');

const facts = (o: Partial<RecommendationFacts> = {}): RecommendationFacts => ({
  generated: '2026-12-04',
  pick: 'Deck A',
  reason: 'Highest power rating.',
  ratings: { updated: '2026-12-04', simVersion: 13, bot: 'hard', games: 82071, events: 25, runs: 9 },
  ...o,
});

describe('days', () => {
  it('reads a bare day as it is and a timestamp as the reader’s day', () => {
    expect(dayOf('2026-12-04')).toBe('2026-12-04');
    expect(dayOf(new Date(noon('2026-11-30')).toISOString())).toBe('2026-11-30');
    expect(dayOf('')).toBe('');
    expect(dayOf('not a date')).toBe('');
    expect(dayOf(undefined)).toBe('');
  });
  it('words a day short and relative to today', () => {
    expect(shortDay('2026-12-04')).toBe('Dec 4');
    expect(shortDay('2026-01-15')).toBe('Jan 15');
    expect(daysAgo('2026-12-01', NOW)).toBe(3);
    expect(relativeDay('2026-12-04', NOW)).toBe('today');
    expect(relativeDay('2026-12-03', NOW)).toBe('yesterday');
    expect(relativeDay('2026-11-26', NOW)).toBe('8 days ago');
    expect(relativeDay('2026-12-05', NOW)).toBe('tomorrow');
    expect(relativeDay('2026-12-11', NOW)).toBe('in 7 days');
  });
  it('says how figures were measured, leaving out what is not recorded', () => {
    expect(measuredWords({ bot: 'hard', simVersion: 13 })).toBe('Hard bot · simulator v13');
    expect(measuredWords({ bot: 'lookahead' })).toBe('Medium bot');
    expect(measuredWords({})).toBe('');
  });
});

describe('homeTimeline', () => {
  const full: TimelineInput = {
    now: NOW,
    event: { name: 'Chicago', start: noon('2026-12-11'), started: false },
    ratings: { updated: new Date(noon('2026-12-04')).toISOString(), games: 82071, events: 25, runs: 9, simVersion: 13, bot: 'hard' },
    facts: facts(),
    pickFinals: { date: '2026-12-04', games: 700, simVersion: 13, bot: 'hard' },
    pickH2H: { days: ['2026-12-04', '2026-12-04'], games: 3400, opponents: 7, simVersion: 13, bot: 'hard' },
    cardStats: { date: new Date(noon('2026-12-04')).toISOString(), games: 59048, lists: 122, simVersion: 13, bot: 'hard' },
    latestEvent: { id: 50, date: new Date(noon('2026-12-03')).toISOString(), format: 'Swiss', entrants: 64, simVersion: 13 },
    newestDecks: { day: '2026-12-03', count: 32, unrated: 4 },
    season: { n: 4, date: new Date(noon('2026-12-02')).toISOString(), simVersion: 13, bot: 'hard' },
  };

  it('puts the next event first, then every figure newest first (on one day, the ratings before what was made from them)', () => {
    const t = homeTimeline(full, 13);
    expect(t.map((e) => e.id)).toEqual(['next', 'ratings', 'pick', 'finals', 'h2h', 'cards', 'event', 'decks', 'season']);
    expect(t[0]).toMatchObject({ ahead: true, what: 'Next event: Chicago', detail: 'starts in 7 days' });
    expect(t.find((e) => e.id === 'ratings')!.detail).toBe('82,071 games from 25 events and 9 rating runs · Hard bot · simulator v13');
    expect(t.find((e) => e.id === 'pick')!.what).toBe('Recommended deck: Deck A');
    expect(t.find((e) => e.id === 'h2h')!.detail).toBe('7 opponents, 3,400 games · Hard bot · simulator v13');
    expect(t.find((e) => e.id === 'cards')!.detail).toBe('59,048 games on 122 lists · Hard bot · simulator v13');
    expect(t.find((e) => e.id === 'decks')!.detail).toBe('4 library decks not rated yet');
    expect(t.every((e) => !e.note)).toBe(true);
  });

  it('marks figures of an older simulator, and a pick made before its ratings changed', () => {
    const t = homeTimeline({ ...full, pickFinals: { ...full.pickFinals!, simVersion: 9 }, facts: facts({ ratings: { ...facts().ratings!, updated: '2026-11-30' } }) }, 13);
    expect(t.find((e) => e.id === 'finals')!.note).toBe('older simulator (v9; the current one is v13)');
    expect(t.find((e) => e.id === 'pick')!.note).toBe('made from the ratings of Nov 30; they have changed since (Dec 4)');
  });

  it('leaves out what is not there or has no day, and says an event that has started is underway', () => {
    const t = homeTimeline({ now: NOW, event: { name: 'Chicago', start: noon('2026-12-03'), started: true }, cardStats: { date: '', games: 1, lists: 1 } }, 13);
    expect(t.map((e) => e.id)).toEqual(['next']);
    expect(t[0]).toMatchObject({ detail: 'underway' });
    expect(t[0]!.ahead).toBeFalsy();
    expect(homeTimeline({ now: NOW })).toEqual([]);
  });
});

describe('pickStaleNote', () => {
  it('is quiet while the ratings are the ones the pick was made from', () => {
    expect(pickStaleNote(facts(), new Date(noon('2026-12-04')).toISOString())).toBeUndefined();
    expect(pickStaleNote(facts({ ratings: undefined }), '2026-12-05')).toBeUndefined();
    expect(pickStaleNote(null, '2026-12-05')).toBeUndefined();
    expect(pickStaleNote(facts(), '2026-12-06')).toBe('made from the ratings of Dec 4; they have changed since (Dec 6)');
  });
});

describe('the views', () => {
  it('the timeline view shows each day, how long ago, the line, its detail, a link and a warning', () => {
    const html = renderToStaticMarkup(
      <DataTimelineView
        now={NOW}
        loading
        entries={[
          { id: 'next', day: '2026-12-11', what: 'Next event: Chicago', detail: 'starts in 7 days', ahead: true },
          { id: 'finals', day: '2026-11-16', what: 'Finals', detail: '420 games', href: '#/x', note: 'older simulator' },
        ]}
      />,
    );
    expect(html).toContain('Dec 11');
    expect(html).toContain('in 7 days');
    expect(html).toContain('class="is-ahead"');
    expect(html).toContain('18 days ago');
    expect(html).toContain('href="#/x"');
    expect(html).toContain('⚠ older simulator');
    expect(html).toContain('Loading the rest');
    expect(renderToStaticMarkup(<DataTimelineView now={NOW} entries={[]} />)).toBe('');
  });

  it('the hero says why and when its deck was picked, with the ratings’ day on the power rating, and nothing of it for the owner’s featured deck', () => {
    setArtEnabled(false);
    const d = BUILTIN.find((x) => x.deck.name === RECOMMENDATION_FACTS.pick) ?? BUILTIN[0]!;
    const f = facts({ pick: d.deck.name, reason: 'Tied, so the tie goes to the better record.', ratings: { ...facts().ratings!, updated: RATINGS.updated } });
    const html = renderToStaticMarkup(<RecommendedHeroView d={d} lib={BUILTIN} rep={{}} facts={f} />);
    expect(html).toContain('Why this deck:');
    expect(html).toContain('Tied, so the tie goes to the better record.');
    expect(html).toContain(`Picked Dec 4`);
    expect(html).not.toContain('they have changed since');
    const own = renderToStaticMarkup(<RecommendedHeroView d={d} lib={BUILTIN} rep={{}} own />);
    expect(own).not.toContain('Why this deck:');
    expect(own).not.toContain('Picked ');
  });

  it('the pick line warns when the ratings changed after the pick', () => {
    const html = renderToStaticMarkup(<PickWhen facts={facts({ ratings: { ...facts().ratings!, updated: '2026-11-01' } })} now={NOW} />);
    expect(html).toContain('Picked Dec 4 (today) from the power ratings of Nov 1 · Hard bot · simulator v13');
    expect(html).toContain('they have changed since');
  });

  it('the top decks say what the ratings rest on and when they changed', () => {
    const html = renderToStaticMarkup(<RatingsWhen now={NOW} />);
    expect(html).toContain(`${RATINGS.games.toLocaleString('en-US')} games from ${RATINGS.events} events`);
    expect(html).toContain(`updated ${shortDay(dayOf(RATINGS.updated))}`);
  });
});

describe('newestDecks', () => {
  const deck = (file: string, added?: string): LibraryDeck => ({ file, deck: { name: file, legends: [], main: [], sideboard: [] }, kind: 'shared', prov: added ? { added } : {} });
  it('finds the newest Added day and its count, and counts the unrated library decks, leaving browser decks and tournament builds out', () => {
    const lib = [deck('a.txt', '2026-12-03'), deck('b.txt', '2026-12-03'), deck('c.txt', '2026-11-16'), deck('d.txt'), deck('custom:Mine', '2026-12-04'), deck('a-eor.txt', '2026-12-05')];
    expect(newestDecks(lib, (d) => d.file !== 'b.txt' && d.file !== 'custom:Mine' && d.file !== 'a-eor.txt')).toEqual({ day: '2026-12-03', count: 2, unrated: 1 });
    expect(newestDecks([deck('x.txt')], () => true)).toBeNull();
  });
});

describe('the generated recommendation', () => {
  it('its facts name the deck its text names first, a library deck, with the day it was made and the ratings it rests on', () => {
    expect(RECOMMENDATION.match(/\*\*([^*]+)\*\*/)?.[1]).toBe(RECOMMENDATION_FACTS.pick);
    expect(BUILTIN.some((d) => d.deck.name === RECOMMENDATION_FACTS.pick)).toBe(true);
    expect(RECOMMENDATION_FACTS.generated).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(RECOMMENDATION_FACTS.reason.length).toBeGreaterThan(0);
    expect(RECOMMENDATION_FACTS.ratings?.games).toBeGreaterThan(0);
  });
  it('a tie is broken on the same opponents for every deck (a meta deck’s mirror counted as even), and the words say so', () => {
    if (/Statistically tied/.test(RECOMMENDATION_FACTS.reason)) expect(RECOMMENDATION_FACTS.reason).toContain('every deck against all of them');
    // the old wording called the chosen deck the highest rated even when it was not
    if (!RECOMMENDATION_FACTS.reason.startsWith('Highest power rating')) expect(RECOMMENDATION_FACTS.reason).toMatch(/within 1\.5 points of the highest/);
  });
});
