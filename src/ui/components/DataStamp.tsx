// The short muted line that says which bot, simulator version and day a section's figures come from (src/lib/dataStamp.ts).
import { stampAttr, stampWords, type DataStamp } from '../../lib/dataStamp';

export function StampLine({ s }: { s: DataStamp | null | undefined }) {
  if (!s) return null;
  return (
    <p className="data-stamp small muted" data-stamp={stampAttr(s)}>
      {stampWords(s)}
    </p>
  );
}
