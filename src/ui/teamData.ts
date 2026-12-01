// What the team events' form and re-run load: the head-to-head file the captains' estimates come from (src/lib/teamEvent.ts).
// Fetched once a visit, when one of them is opened.
import type { EstimateFile } from '../lib/teamEvent';

let file: Promise<EstimateFile | null> | null = null;

/** The head-to-head file, or null when there is none to read (then every pairing counts as even). */
export function loadEstimates(): Promise<EstimateFile | null> {
  file ??= fetch(`${import.meta.env.BASE_URL}data/h2h.json`)
    .then((r) => (r.ok ? (r.json() as Promise<EstimateFile>) : null))
    .then((f) => (f && Array.isArray(f.decks) && Array.isArray(f.pairs) ? f : null))
    .catch(() => null)
    .then((f) => {
      if (!f) file = null; // let a later visit try again
      return f;
    });
  return file;
}
