import { allDecks } from '../../lib/browserLibrary';
import { deckColors } from '../../engine/deck';
import { safeHref } from '../components/Markdown';
import { PageHead } from '../components/PageHead';
import { useOutsideCreditRow } from '../components/OutsidePicture';

const SOURCES: [string, string, string][] = [
  ['Card data (all 150 cards)', 'cyberpunk-tcg-sim.online public card catalog (sourced from netdeck.gg / the official card database)', 'https://cyberpunk-tcg-sim.online/'],
  ['Official rules', 'WeirdCo — Comprehensive Rules (Oct 29 2026) and Tournament Rules; this site paraphrases them with rule numbers', 'https://cyberpunktcg.com/comprehensive-rules'],
  ['Meta tiers & archetype lists', 'choom.gg editors (Night City Meta page)', 'https://choom.gg/meta'],
  ['Archetype decklists (4)', 'Troy Yamaguchi (Plus Two) — "The Cyberpunk Primer", via choom.gg', 'https://choom.gg/meta'],
  ['Archetype reference lists (3)', 'UltPotatoe, Armbarred, MMantanza — public decks on choom.gg', 'https://choom.gg/decks'],
  ['Community guide lists (11)', 'choom.gg guide authors, credited on each deck', 'https://choom.gg/guides'],
  [
    'Decks imported from shared links',
    'Players who shared their lists on choom.gg or cyberpunk-tcg-sim.online (including its tournament and season reports); each imported deck names its author and links back',
    'https://cyberpunk-tcg-sim.online/',
  ],
  ['Choom Table statistics', 'choom.gg simulator data (snapshot 9 Nov 2026)', 'https://choom.gg/meta'],
  ['Typefaces', 'Inter (The Inter Project Authors) and Rajdhani (Indian Type Foundry), SIL Open Font License 1.1, served from this site', 'https://openfontlicense.org/'],
  ['Community stats & event info', 'gamertagmythras.com, tcgcontender.com (referenced by choom.gg), cyberpunktcg.com/eor', 'https://cyberpunktcg.com/eor'],
];

export function CreditsPage() {
  const decks = allDecks();
  const outside = useOutsideCreditRow();
  // the sim site's figures sit after the line about decks imported from shared links, while `features.outsideMeta` is on
  const at = SOURCES.findIndex(([what]) => what === 'Decks imported from shared links') + 1;
  const sources = outside ? [...SOURCES.slice(0, at), outside, ...SOURCES.slice(at)] : SOURCES;
  const groups = new Map<string, typeof decks>();
  for (const d of decks) {
    const k = (d.prov.origin ?? d.kind).replace(/ \(season \d+, \w+\)/, '').replace(/ \(.*\)$/, '');
    groups.set(k, [...(groups.get(k) ?? []), d]);
  }
  return (
    <div className="grid">
      <PageHead
        kicker="Learn"
        title="Credits & deck provenance"
        more="Lists collected from other sites keep their author and a link back. Lists made here say how they were made (hand-designed, bred, optimized) and what they were derived from."
      >
        Where every deck and figure came from, and who made it.
        <br />
        <span className="small">Unofficial fan tool, not affiliated with CD PROJEKT RED, WeirdCo, choom.gg or cyberpunk-tcg-sim.online.</span>
      </PageHead>
      <div className="panel scroll-x">
        <h2 style={{ marginTop: 0 }}>Data sources</h2>
        {/* phones (under 600 px, styles.css): stacked blocks, like the deck tables below */}
        <table className="small stack-rows">
          <tbody>
            {sources.map(([what, who, url]) => (
              <tr key={what}>
                <td>
                  <b>{what}</b>
                </td>
                <td>{who}</td>
                <td>
                  <a href={url} target="_blank" rel="noreferrer">
                    {url.replace(/^https?:\/\//, '')}
                  </a>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {[...groups.entries()].map(([origin, ds]) => (
        <div className="panel scroll-x" key={origin}>
          <h2 style={{ marginTop: 0 }}>
            {origin} <span className="muted small">({ds.length})</span>
          </h2>
          <table className="small stack-rows">
            <thead>
              <tr>
                <th>Deck</th>
                <th>By</th>
                <th>Derived from / credits</th>
                <th>Added</th>
                <th>Source</th>
              </tr>
            </thead>
            <tbody>
              {ds.map((d) => (
                <tr key={d.file}>
                  <td>
                    <span className="tag">{deckColors(d.deck)}</span> <a href={`#/decks?d=${encodeURIComponent(d.file)}`}>{d.deck.name}</a>
                    {d.prov.origin && /season/.test(d.prov.origin) && <div className="muted">{d.prov.origin}</div>}
                  </td>
                  <td data-label="By">{d.prov.author ?? '—'}</td>
                  <td data-label="Derived from">{[d.prov.parents, d.prov.credits].filter(Boolean).join(' · ') || '—'}</td>
                  <td data-label="Added">{d.prov.added ?? '—'}</td>
                  <td data-label="Source">
                    {safeHref(d.prov.source) ? (
                      <a href={safeHref(d.prov.source)!} target="_blank" rel="noreferrer">
                        link
                      </a>
                    ) : (
                      '—'
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ))}
    </div>
  );
}
