// A replay file of cyberpunk-tcg-sim.online made into an imported game the Game review can rate (Profile → Game history,
// "Import a game from cyberpunk-tcg-sim.online"): read (./simFile.ts), converted to a record with `?` (./simImport.ts),
// one sample of the hidden cards dealt (./sample.ts, the rival's deck filled from the library lists that have their
// Legends), and the entry kept in this browser (src/lib/importedGames.ts) built. Pure: the page loads it on demand and
// runs it in the browser; no request is made to any site.
import type { DeckList } from '../../engine/types';
import { importedId, type ImportedGame } from '../importedGames';
import { writeRecord } from './notation';
import { sampleRecord } from './sample';
import { readSimText } from './simFile';
import { convertSimGame, legendPool, resolveInline, type SimConversion } from './simImport';

export type SimImportResult = { ok: true; game: ImportedGame; conversion: SimConversion } | { ok: false; why: string };

/** The sentence an imported game's review shows about the rival's seat. */
export const RIVAL_NOT_RATED = "The rival's moves are not rated: their hand was never seen, so the review plays one sample of it, and a rating of their moves would rate that guess.";

/**
 * Import one replay file's text. `library`: the lists a rival's deck is filled from (the site's library); `now` the
 * import's time (ISO); `breathe` lets the page paint between actions.
 */
export async function importSimGame(text: string, library: readonly Pick<DeckList, 'legends' | 'main'>[], now: string, breathe?: () => Promise<void>): Promise<SimImportResult> {
  const read = readSimText(text);
  if (!read.ok) return { ok: false, why: read.error };
  const c = await convertSimGame(read.game, { pool: (legends) => legendPool(library, legends), ...(breathe ? { breathe } : {}) });
  if (!c.record) return { ok: false, why: c.stop ?? 'The game in this file could not be followed.' };
  const rivalSeen = c.rivalLegends.filter((x): x is string => x !== null);
  const s = await sampleRecord(c.record, { seed: 1, resolveDeck: resolveInline, pool: (p) => legendPool(library, p === c.me ? [] : rivalSeen) });
  if (!s.ok) return { ok: false, why: `The game was converted, but no deal of the rival's hidden cards fits it: ${s.message}` };
  const rival = (1 - c.me) as 0 | 1;
  const decks = s.sample.decks.map((d, p) => ({ ...d, name: p === c.me ? c.myDeck.name : "Rival's deck (not known)" })) as [DeckList, DeckList];
  const w = c.result.winner;
  const notes = [...c.assumptions, ...(c.difference ? [c.difference] : []), RIVAL_NOT_RATED];
  const open = c.text;
  return {
    ok: true,
    conversion: c,
    game: {
      id: importedId(open),
      source: 'cyberpunk-tcg-sim.online',
      imported: now,
      day: read.game.day,
      me: c.me,
      deck: c.myDeck.name,
      rivalLegends: c.rivalLegends,
      result: c.stop ? 'unfinished' : w === c.me ? 'win' : w === rival ? 'loss' : 'draw',
      turns: c.result.turns,
      record: writeRecord(s.sample.record),
      open,
      decks,
      notes,
    },
  };
}
