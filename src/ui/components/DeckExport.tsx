// The deck editor's Export panel: the list as text, or, for cyberpunk-tcg-sim.online, a deck-builder link with the text
// below it. The link is an ordinary one the visitor may open; the page itself requests nothing from that site.
import { useState } from 'react';
import { exportChoom, exportOfficial } from '../../engine/deck';
import type { DeckList } from '../../engine/types';
import { download } from '../../lib/download';
import { simDeckLink } from '../../lib/simLink';

export type ExportFormat = 'official' | 'choom' | 'sim';

function copy(text: string) {
  navigator.clipboard?.writeText(text).catch(() => {});
}

export function DeckExport({ deck, initialFormat = 'official' }: { deck: DeckList; initialFormat?: ExportFormat }) {
  const [fmt, setFmt] = useState<ExportFormat>(initialFormat);
  const text = fmt === 'choom' ? exportChoom(deck) : exportOfficial(deck);
  const save = () => download(`${deck.name.replace(/[^\w-]+/g, '_')}.txt`, text);
  return (
    <div className="panel">
      <div className="spread">
        <h3 style={{ margin: 0 }}>Export</h3>
        <div className="row" style={{ minWidth: 0 }}>
          <select aria-label="Export format" style={{ maxWidth: '100%' }} value={fmt} onChange={(e) => setFmt(e.target.value as ExportFormat)}>
            <option value="official">Official (cyberpunktcg.com / Sim / ChoomBattler)</option>
            <option value="choom">choom.gg text (with sideboard)</option>
            <option value="sim">cyberpunk-tcg-sim.online (link + text)</option>
          </select>
          {fmt !== 'sim' && (
            <>
              <button onClick={() => copy(text)}>Copy</button>
              <button onClick={save}>Download</button>
            </>
          )}
        </div>
      </div>
      {fmt === 'sim' && (
        <>
          <SimLinkBlock deck={deck} />
          <div className="spread" style={{ marginTop: 12 }}>
            <span className="zone-label">Deck text</span>
            <div className="row">
              <button onClick={() => copy(text)}>Copy text</button>
              <button onClick={save}>Download</button>
            </div>
          </div>
        </>
      )}
      <pre style={{ maxHeight: 260 }}>{text}</pre>
    </div>
  );
}

/** The deck-builder link with its own Copy, or why there is none. */
function SimLinkBlock({ deck }: { deck: DeckList }) {
  const made = simDeckLink(deck);
  if (!made.ok) return <p className="small muted">{made.why}</p>;
  return (
    <>
      <div className="spread" style={{ marginTop: 12 }}>
        <span className="zone-label">Deck-builder link</span>
        <div className="row">
          <button onClick={() => copy(made.link)}>Copy link</button>
          <a className="btn" href={made.link} target="_blank" rel="noopener noreferrer">
            Open in the sim
          </a>
        </div>
      </div>
      <pre className="export-link">{made.link}</pre>
      <p className="small muted">The sim opened a link like this with the deck filled in when it was tried by hand (1 December 2026). If yours does not open, use the text below.</p>
    </>
  );
}
