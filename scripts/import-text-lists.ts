// Write library deck files from community decks the owner exported from cyberpunktcg.com (docs/DECK_IMPORT.md
// "Community decks from cyberpunktcg.com"): on a deck's page there, Export → Text List → Download (or Copy into a text
// file). Nothing is fetched: the script reads only the files it is given.
//
//   npx tsx scripts/import-text-lists.ts FOLDER-OR-FILE... [--dir DIR] [--prefix TEXT] [--notes FILE] [--date YYYY-MM-DD] [--write] [--force]
//
// A folder is read for every .txt file directly inside it; one file may hold several decks, each starting with its
// "# Name" line. The site's text names no author or link: add "// Author: <name>" and "// Source: <the deck's page>"
// to a deck to credit it (src/lib/textExport.ts). A deck with a line that is not a card or a heading is refused, with
// the line. It prints each deck's colours beside how many library decks have them, then checks and writes exactly as
// scripts/import-links.ts does: without --write it only prints; with it, each deck that passes (every card matched, the
// list legal, a list the library does not have) is written as <dir>/import-community-<its name>.txt, named "Community: <its
// name>", with Origin "Imported from cyberpunktcg.com", and gets a placeholder note in
// src/content/deckObjectives/imported.ts. Never over an existing file without --force.
//
//   --dir DIR        where deck files go (default data/decks)
//   --prefix TEXT    the start of each file name (default import-; the name then starts "community-")
//   --notes FILE     the deck-note table to add placeholders to (default src/content/deckObjectives/imported.ts)
//   --date DATE      the collection date written in the header (default today, on this computer's clock)
//   --write          write the files (default: only print)
//   --force          replace a deck file that exists already
//
// It ends with what is left to do before the new decks are library decks. Exits 2 on an unknown flag, a bad value or a
// path it cannot read; 1 when no deck could be written.
import { importTextListsCommand } from './import-text-lists-run';
import { loadLibrary } from './lib-node';

process.exit(
  importTextListsCommand(process.argv.slice(2), {
    out: (l) => console.log(l),
    err: (l) => console.error(l),
    library: () => loadLibrary(),
  }),
);
