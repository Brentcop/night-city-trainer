// A library deck finds its own telemetry by its list (src/data/analysisData.ts telemetryRowFor), which the deck page's
// Telemetry insights and the "Going first / second" tile read. Until 2026-12-04 both looked it up by the meta and season
// decks' names only (src/lib/deckStats.ts statsName, else the file name), so a player list, a ladder list or an NC deck
// found no row although the analysis had measured it.
import { describe, expect, it } from 'vitest';
import { ANALYSIS_SUMMARY, telemetryRowFor } from '../src/data/analysisData';
import { BUILTIN } from '../src/lib/browserLibrary';
import { statsName } from '../src/lib/deckStats';
import { isTournamentBuild, listOf } from '../src/lib/listTwin';
import { deckSource } from '../src/lib/deckSource';
import { recordedSource } from '../src/ui/components/TierBadges';

describe('a deck finds its telemetry by its list', () => {
  const measured = new Set(ANALYSIS_SUMMARY.decks.map((r) => r.id));
  const decks = BUILTIN.filter((d) => measured.has(listOf(d.deck)));

  it('every library deck the analysis measured finds its own row', () => {
    expect(decks.length).toBeGreaterThan(0);
    for (const d of decks) expect(telemetryRowFor(listOf(d.deck), statsName(d.file))?.id, d.file).toBe(listOf(d.deck));
  });

  it('player lists are among them, not only the meta and season decks', () => {
    expect(decks.some((d) => d.file.startsWith('import-'))).toBe(true);
  });

  it('a deck the analysis did not measure falls back to the name lookup, which finds nothing for an unknown name', () => {
    expect(telemetryRowFor('no-such-list', 'no such deck')).toBeUndefined();
  });
});

describe('a tournament build (<deck>-eor.txt) is its parent’s list', () => {
  const builds = BUILTIN.filter((d) => isTournamentBuild(d.file));
  it('shows its parent’s recorded results, and the parent keeps its own', () => {
    for (const b of builds) {
      const twin = recordedSource(b)?.twin;
      expect(twin, b.file).toBeTruthy();
      expect(listOf(twin!.deck), b.file).toBe(listOf(b.deck));
      expect(isTournamentBuild(twin!.file), b.file).toBe(false);
      expect(recordedSource(twin!)?.twin, twin!.file).toBeNull();
    }
  });
  it('is the trainer’s own list in the gallery, never one of My decks', () => {
    for (const b of builds) expect(deckSource(b), b.file).toBe('nc');
    expect(isTournamentBuild('custom:My list-eor.txt')).toBe(false);
  });
});
