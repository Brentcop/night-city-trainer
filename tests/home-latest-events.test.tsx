// Home's "Latest events": the newest constructed events of the index, newest first, a copy champion linked to its
// base deck, other formats left out, and events from an older simulator marked (not hidden). An invented index.
import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { LATEST_EVENTS, latestEvents, LatestEventsView, type LatestEventRow } from '../src/ui/pages/Home';
import type { LibraryDeck } from '../src/lib/library';
import { CURRENT_SIM_VERSION } from '../src/lib/playedRecord';
import { parseSiteConfig, SITE_CONFIG_KIND } from '../src/lib/siteConfig';

const lib = [
  { file: 'alpha.txt', deck: { name: 'Alpha Deck' } },
  { file: 'beta.txt', deck: { name: 'Beta Deck' } },
] as unknown as LibraryDeck[];

const row = (id: number, day: string, over: Partial<LatestEventRow> = {}): LatestEventRow => ({
  id,
  date: `2026-12-${day}T10:00:00.000Z`,
  simVersion: CURRENT_SIM_VERSION,
  format: 'Swiss 9 rounds (Bo3) + top 8',
  entrants: 64,
  champion: 'Alpha Deck',
  ...over,
});

const index: LatestEventRow[] = [
  row(31, '01', { simVersion: CURRENT_SIM_VERSION - 1 }),
  row(32, '02'),
  row(33, '03', { playFormat: 'six-pack', champion: 'Player 3' }),
  row(34, '04', { champion: 'Beta Deck #2' }),
  row(35, '05'),
  row(36, '06', { champion: 'Not In The Library' }),
  row(37, '07'),
];

describe('latestEvents', () => {
  it('keeps constructed events only, newest first, capped', () => {
    expect(LATEST_EVENTS).toBe(5);
    expect(latestEvents(index).map((e) => e.id)).toEqual([37, 36, 35, 34, 32]);
    expect(latestEvents(index, 10).map((e) => e.id)).toEqual([37, 36, 35, 34, 32, 31]);
  });
  it('breaks a tie in the recorded date by id', () => {
    const same = [row(40, '09'), row(42, '09'), row(41, '09')];
    expect(latestEvents(same).map((e) => e.id)).toEqual([42, 41, 40]);
  });
});

describe('LatestEventsView', () => {
  const html = (events: LatestEventRow[]) => renderToStaticMarkup(<LatestEventsView events={events} lib={lib} />);

  it('links each event to its page and lists its format and entrants', () => {
    const out = html(latestEvents(index));
    expect(out.indexOf('Event 37')).toBeLessThan(out.indexOf('Event 32'));
    expect(out).toContain('href="#/tournaments?e=37"');
    expect(out).toContain('Swiss 9 rounds (Bo3) + top 8 · 64 entrants');
    expect(out).toContain('<time dateTime="2026-12-07T10:00:00.000Z"');
    expect(out).not.toContain('Event 33');
    expect(out).not.toContain('Player 3');
  });

  it('links a copy champion to its base deck, a library champion to its deck, and shows any other as text', () => {
    const out = html(latestEvents(index));
    expect(out).toMatch(/<a href="#\/deck\?d=beta\.txt"[^>]*title="An entry of Beta Deck">Beta Deck #2<\/a>/);
    expect(out).toMatch(/<a href="#\/deck\?d=alpha\.txt">Alpha Deck<\/a>/);
    expect(out).toContain('Champion: Not In The Library</div>');
  });

  it('marks an event from an older simulator', () => {
    const out = html(latestEvents(index, 10));
    const old = out.slice(out.indexOf('Event 31'));
    expect(old).toContain('older simulator');
    expect(html(latestEvents(index))).not.toContain('older simulator');
  });

  it('renders nothing for no events', () => {
    expect(html([])).toBe('');
  });
});

describe('site config', () => {
  it('shows the section by default, after the top decks, and adds it to a file that does not name it', () => {
    const d = parseSiteConfig({ kind: SITE_CONFIG_KIND, schema: 1 });
    const ids = d.config.home.sections.map((s) => s.id);
    expect(ids.indexOf('latestEvents')).toBe(ids.indexOf('topDecks') + 1);
    const older = parseSiteConfig({ kind: SITE_CONFIG_KIND, schema: 1, home: { sections: [{ id: 'topDecks', hidden: false }] } });
    expect(older.errors).toEqual([]);
    expect(older.warnings).toEqual([]);
    expect(older.config.home.sections.find((s) => s.id === 'latestEvents')).toEqual({ id: 'latestEvents', hidden: false });
  });
});
