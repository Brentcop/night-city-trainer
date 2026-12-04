// Take in the page clips the browser extension saved (tools/clipper/, docs/CLIPS.md) and say what they hold.
//
//   npm run clips [-- --from DIR] [--watch] [--dry-run] [--list] [--show CLIP] [--store DIR]
//
// Moves every readable clip of --from into data/raw/clips/<site>/ (gitignored; never over a file), drops exact copies,
// sets aside a clip that adds nothing to a fuller one of the same page and day (data/raw/clips/superseded/), and leaves
// anything that is not a clip where it is, with a sentence. Then it reads all kept clips again and writes
// data/raw/clips/index.json, decks.json, field.json, results.json (the rounds and standings Melee's deck pages show) and
// deck-import.json (choom.gg and the simulator site only), and prints what was recognised and which page to open next.
// No player's name is in any of it. No network.
//
//   --from DIR    where the clips are (default <home>/Downloads/nct-clips)
//   --watch       keep running and take in clips as they arrive (Ctrl+C stops)
//   --dry-run     only print; move and write nothing
//   --list        name the kept clips
//   --show CLIP   what one clip holds: part of a kept clip's name, or a clip file (also one of the clipper's test pages)
//   --store DIR   where clips are kept (default data/raw/clips)
//
// Exits 2 on a bad command line, 1 when --show finds nothing it can read, else 0.
import { clipsCommand } from './clips-run';
import { loadLibrary } from './lib-node';

let stop: (() => void) | null = null;
const code = clipsCommand(process.argv.slice(2), {
  out: (l) => console.log(l),
  err: (l) => console.error(l),
  library: loadLibrary,
  watching: (s) => {
    stop = s;
  },
});
if (stop) process.on('SIGINT', () => process.exit(0));
else process.exitCode = code;
