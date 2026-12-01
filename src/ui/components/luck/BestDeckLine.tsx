// One line on Power ratings (feature `luck`): how often the best-rated deck wins an event like the last recorded one, worked
// out from the ratings while the page is open (src/ui/luckData.ts), never typed. Nothing shows until it is there.
import { useEffect, useState } from 'react';
import { TOURNAMENT_INDEX } from '../../../data/tournamentIndex';
import { modelFromH2HFile } from '../../../lib/forecast';
import { byRating } from '../../../lib/luck';
import { bestDeckWords, plainFormat } from '../../../lib/luckWords';
import { isConstructedEvent } from '../../../lib/playFormat';
import { CURRENT_SIM_VERSION } from '../../../lib/playedRecord';
import { chancesOf, loadLuckFile } from '../../luckData';

export default function BestDeckLine() {
  const [text, setText] = useState('');
  useEffect(() => {
    let live = true;
    // the newest plain constructed event of the current simulator gives the format; the field is every rated deck once
    const last = [...TOURNAMENT_INDEX.events].reverse().find((e) => isConstructedEvent(e) && !e.custom && !e.kind && e.simVersion === CURRENT_SIM_VERSION) as { format?: string } | undefined;
    const label = last?.format;
    const format = label ? plainFormat(label) : null;
    if (label && format)
      void loadLuckFile()
        .then(async (file) => {
          if (!file || !live) return;
          const model = modelFromH2HFile(file);
          const c = await chancesOf(model, [], { entrants: model.names.map((_, k) => k), ...format });
          const k = byRating(model)[0]!;
          if (live) setText(bestDeckWords({ name: model.names[k]!, players: c.players, format: label, top: c.field.top, title: c.title[k]!, cut: c.cut[k]!, trials: c.trials }));
        })
        .catch(() => undefined);
    return () => {
      live = false;
    };
  }, []);
  return text ? <p className="small luck-line">{text}</p> : null;
}
