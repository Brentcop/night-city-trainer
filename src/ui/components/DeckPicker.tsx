import { allDecks } from '../../lib/browserLibrary';
import { deckColors } from '../../engine/deck';
import { shortCredit, type LibraryDeck } from '../../lib/library';
import { deckByFile } from '../deckLookup';
import { leadPct, leadShort, NOT_RATED, swissWords } from '../../lib/deckLead';
import { tileRecord } from '../../lib/playedRecord';
import { deckSource, SOURCES } from '../../lib/deckSource';
import { loadHidden } from '../../lib/hiddenDecks';
import { START_GROUP, startDecks } from '../../lib/startDecks';
import { useLibraryVersion } from '../useLibrary';
import { leadOf, RatingsCaveat, recordedRow, simTierOf, tierOptionText } from './TierBadges';

/**
 * The end of a deck's option text: " · 69.8%", the power rating's value alone (leadOf), or " · not rated yet". The tiers,
 * range, Swiss record and caveats are in the option's title (deckOptionTitle) and the badge beside the picker
 * (docs/systems/ui-copy.md). Recorded results are found as the tiles find them (recordedRow / simTierOf in
 * TierBadges.tsx): a library deck by its own name, a deck saved in this browser through the library deck with the same
 * list, or none.
 */
export function deckOptionTail(d: Pick<LibraryDeck, 'file' | 'deck' | 'tier'>): string {
  const lead = leadOf(d);
  return ` · ${lead ? leadPct(lead.v) : NOT_RATED.toLowerCase()}`;
}

/**
 * A deck option's title, the long form: "BBG Cunningham Econ — choom.gg meta · Troy Yamaguchi · [choom S] [Sim A±] ·
 * 69.8% ±1.6 (older simulator) · Swiss 61% in 114 games".
 */
export function deckOptionTitle(d: Pick<LibraryDeck, 'file' | 'deck' | 'tier' | 'prov' | 'kind'>): string {
  const r = tileRecord(recordedRow(d));
  const lead = leadOf(d);
  const credit = shortCredit(d);
  return [`${d.deck.name}${credit ? ` — ${credit}` : ''}`, tierOptionText(d.tier, simTierOf(d)).trim(), lead ? `Power ${leadShort(lead)}` : NOT_RATED.toLowerCase(), r ? swissWords(r) : '']
    .filter(Boolean)
    .join(' · ');
}

/**
 * A deck <select>, grouped by source after a first group of the Chicago EOR's top 8 (src/lib/startDecks.ts; each deck
 * appears once). Decks hidden in this browser are left out, except the one already picked; a picked deck that no longer
 * exists (deleted) shows as such instead of silently showing another deck. `caveat` false leaves out the older-simulator
 * badge (the second of two pickers side by side: the caveat is said once).
 */
export function DeckPicker({ value, onChange, label, caveat = true }: { value: string; onChange: (key: string) => void; label?: string; caveat?: boolean }) {
  useLibraryVersion(); // re-render after a save, delete or hide elsewhere
  const hidden = loadHidden();
  const decks = allDecks().filter((d) => !hidden.has(d.file) || d.file === value);
  const start = startDecks(decks);
  const first = new Set(start.map((d) => d.file));
  const groups: [string, LibraryDeck[]][] = [[START_GROUP, start], ...SOURCES.map((s): [string, LibraryDeck[]] => [s.label, decks.filter((d) => deckSource(d) === s.key && !first.has(d.file))])];
  const missing = !!value && !decks.some((d) => d.file === value);
  return (
    <label className="row">
      {label && <span className="muted small">{label}</span>}
      <select value={value} onChange={(e) => onChange(e.target.value)} style={{ maxWidth: 'min(340px, calc(100vw - 72px))' }} aria-label={label ? undefined : 'Deck'}>
        {missing && (
          <option value={value} disabled>
            {value.startsWith('custom:') ? `“${value.slice(7)}” (deleted from this browser)` : `${value} (not in the library)`}
          </option>
        )}
        {groups.map(([g, ds]) =>
          ds.length ? (
            <optgroup key={g} label={g}>
              {ds.map((d) => (
                <option key={d.file} value={d.file} title={deckOptionTitle(d)}>
                  {deckColors(d.deck)} · {d.deck.name.slice(0, 44)}
                  {deckOptionTail(d)}
                  {hidden.has(d.file) ? ' (hidden)' : ''}
                </option>
              ))}
            </optgroup>
          ) : null,
        )}
      </select>
      {caveat && <RatingsCaveat />}
    </label>
  );
}

/** Exact lookup by library file — use this for ?d= URL params, so a link to a deleted deck finds nothing instead of a look-alike. */
export function findDeck(key: string | undefined | null): LibraryDeck | undefined {
  return deckByFile(allDecks(), key);
}

/**
 * A new game's deck (a default pick): the best-placed list of the Chicago EOR's top 8 not hidden in this browser
 * (src/lib/startDecks.ts), else the first deck not hidden, else the first deck when every one is hidden. `skip` leaves one
 * out: Play's bot deck is firstVisibleDeck(your deck), so a new game is the winner against the runner-up.
 */
export function firstVisibleDeck(skip?: string): LibraryDeck | undefined {
  const hidden = loadHidden();
  const lib = allDecks();
  return startDecks(lib).find((d) => !hidden.has(d.file) && d.file !== skip) ?? lib.find((d) => !hidden.has(d.file) && d.file !== skip) ?? lib.find((d) => d.file !== skip);
}
