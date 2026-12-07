// The match journal's page (#/journal, src/ui/pages/Journal.tsx): it renders the event list, an event with its rounds,
// and its summary from what this browser stores; what a player or a file typed is shown as text only; a journal from
// a newer version is left alone; the page follows its site switch and stays out of the entry chunk.
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import fs from 'node:fs';
import { JournalPage } from '../src/ui/pages/Journal';
import { cardMatches } from '../src/ui/components/journal/JournalParts';
import { addEvent, addGame, addRound, addSeen, emptyJournal, JOURNAL_KEY, saveJournal, setMyDeck, setOpponentDeckName, setOpponentLegend, setOpponentName, setRoundNotes } from '../src/lib/matchJournal';
import { defaultSiteConfig, FEATURES, pageOn, visibleNav } from '../src/lib/siteConfig';
import { setArtEnabled } from '../src/ui/art';
import { ROOT, rel, staticGraph } from './importGraph';

function memoryStorage() {
  const m = new Map<string, string>();
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, String(v)), removeItem: (k: string) => void m.delete(k), clear: () => m.clear() };
}
beforeEach(() => {
  vi.stubGlobal('localStorage', memoryStorage());
  setArtEnabled(false);
});
afterEach(() => vi.unstubAllGlobals());

/** A stored journal: one event of two rounds, with hostile text typed in. */
function stored() {
  const a = addEvent(emptyJournal(), { name: 'Chicago <b>Regional</b>', date: '2026-12-11', format: 'Constructed' }, new Date('2026-12-11T15:00:00Z'));
  const r1 = addRound(a.doc, a.id, 1);
  let doc = setMyDeck(r1.doc, a.id, r1.id!, { file: null, name: 'Floor It <script>alert(1)</script>', legends: [] });
  doc = setOpponentLegend(doc, a.id, r1.id!, 0, 'v_streetkid');
  doc = setOpponentLegend(doc, a.id, r1.id!, 1, 'goro_takemura_vengeful_bodyguard');
  doc = setOpponentDeckName(doc, a.id, r1.id!, 'Smasher <i>pile</i>');
  doc = setOpponentName(doc, a.id, r1.id!, 'Some Player');
  doc = addSeen(doc, a.id, r1.id!, 'floor_it');
  doc = addGame(doc, a.id, r1.id!, 'win');
  doc = addGame(doc, a.id, r1.id!, 'loss');
  doc = addGame(doc, a.id, r1.id!, 'win');
  doc = setRoundNotes(doc, a.id, r1.id!, 'They kept <u>two</u> Units back');
  const r2 = addRound(doc, a.id, 2);
  expect(saveJournal(r2.doc)).toBe(true);
  return { id: a.id };
}

describe('the page', () => {
  it('with nothing stored: the new-event form and a word on where it is kept', () => {
    const html = renderToStaticMarkup(<JournalPage sub="" />);
    expect(html).toContain('Match journal');
    expect(html).toContain('Start the event');
    expect(html).toContain('No event yet');
    expect(html).toContain('this browser only');
  });

  it('the list shows each event with its record, and the summary of every event', () => {
    const { id } = stored();
    const html = renderToStaticMarkup(<JournalPage sub="" />);
    expect(html).toContain(`#/journal/${id}`);
    expect(html).toContain('1-0-0 in matches · 2-1-0 in games · 1 match without a result');
    expect(html).toContain('Every event (1)');
    expect(html).toContain('By the opponent’s colour pill');
    expect(html).toContain('RG?');
  });

  it('an event: its rounds, my deck carried forward, the one-tap game buttons; typed text escaped', () => {
    const { id } = stored();
    const html = renderToStaticMarkup(<JournalPage sub={id} />);
    expect(html).toContain('Round 1');
    expect(html).toContain('Won 2-1');
    expect(html).toContain('Round 2');
    expect(html).toContain('No result yet');
    expect(html).toContain('+ Round 3');
    expect(html).toContain('My deck carries over from round 2');
    expect(html).toContain('Game 1:');
    // the final score is named in the game's own terms
    expect(html).toContain('My Gigs');
    expect(html).toContain('Their Gigs');
    // the opponent's name is in the editor, with the word on where it stays
    expect(html).toContain('Some Player');
    expect(html).toContain('Stays in this browser');
    // nothing typed is markup
    expect(html).not.toMatch(/<script>|<b>Regional|<i>pile|<u>two/);
    expect(html).toContain('&lt;script&gt;');
    expect(html).toContain('Smasher &lt;i&gt;pile&lt;/i&gt;');
  });

  it('an event that is not here says so', () => {
    stored();
    const html = renderToStaticMarkup(<JournalPage sub="e000nothere" />);
    expect(html).toContain('There is no event here with that link');
  });

  it('a journal saved by a newer version is left alone, with no editor', () => {
    localStorage.setItem(JOURNAL_KEY, JSON.stringify({ kind: 'nct-match-journal', schema: 5, events: [] }));
    const html = renderToStaticMarkup(<JournalPage sub="" />);
    expect(html).toContain('saved by a newer version');
    expect(html).not.toContain('Start the event');
  });

  it('typed text never goes through the card-name matcher; cards are linked by id', () => {
    const src = ['src/ui/pages/Journal.tsx', 'src/ui/components/journal/JournalParts.tsx'].map((f) => fs.readFileSync(path.join(ROOT, f), 'utf8')).join('\n');
    expect(src).not.toMatch(/MentionText/);
    expect(src).not.toMatch(/dangerouslySetInnerHTML/);
    expect(src).toMatch(/<CardMention id=/);
  });

  it('the card search: every word typed, Legends left out, cards already seen left out', () => {
    expect(cardMatches('floor', []).map((c) => c.id)).toContain('floor_it');
    expect(cardMatches('floor', ['floor_it']).map((c) => c.id)).not.toContain('floor_it');
    expect(cardMatches('streetkid', [])).toEqual([]);
    expect(cardMatches('   ', [])).toEqual([]);
    expect(cardMatches('a', [], 5)).toHaveLength(5);
  });
});

describe('site config and chunks', () => {
  it('a feature, on by default, gating a Tournaments page, described in docs/SITE_CONFIG.md', () => {
    expect(fs.readFileSync(path.join(ROOT, 'docs/SITE_CONFIG.md'), 'utf8')).toContain('`features.matchJournal`');
    expect(FEATURES).toContain('matchJournal');
    const c = defaultSiteConfig();
    expect(c.features.matchJournal).toBe(true);
    expect(pageOn(c, 'journal')).toBe(true);
    expect(visibleNav(c).find((s) => s.id === 'tournaments')!.pages.map((p) => p.path)).toContain('journal');
    c.features.matchJournal = false;
    expect(pageOn(c, 'journal')).toBe(false);
    expect(visibleNav(c).find((s) => s.id === 'tournaments')!.pages.map((p) => p.path)).not.toContain('journal');
  });

  it('the page, its parts and the model are not in the entry chunk', () => {
    const graph = [...staticGraph([path.join(ROOT, 'src/main.tsx')])].map(rel);
    expect(graph).toContain('src/App.tsx');
    for (const f of ['src/ui/pages/Journal.tsx', 'src/ui/components/journal/JournalParts.tsx', 'src/lib/matchJournal.ts', 'src/lib/matchJournalSummary.ts']) expect(graph).not.toContain(f);
  });
});
