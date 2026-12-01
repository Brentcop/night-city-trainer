// The runner's "Days" options of a Swiss event (#/run, step 2): one day, or the regional two-day format (src/lib/twoDay.ts)
// with its published presets, our scaled one for small fields, and every number editable.
import { autoRounds } from '../../../lib/eventFormats';
import type { EventDraft } from '../../../lib/eventDraft';
import { REGIONAL_PRESETS, SCALED_NOTE, scaledTwoDay, TWO_DAY_NOT_MODELLED, twoDayWords, type TwoDayFormat } from '../../../lib/twoDay';

export type TwoDayDraft = Pick<EventDraft, 'rounds' | 'day2' | 'top' | 'bestOf'>;

/** The draft's part of a two-day format. */
const applied = (f: TwoDayFormat): TwoDayDraft => ({ rounds: f.rounds, day2: { ...f.day2 }, top: f.top, bestOf: f.bestOf });
const isFormat = (d: TwoDayDraft, f: TwoDayFormat) =>
  d.rounds === f.rounds && d.top === f.top && d.bestOf === f.bestOf && d.day2?.minPoints === f.day2.minPoints && d.day2.rounds === f.day2.rounds;

export function TwoDayPicker({ value, n, onChange }: { value: TwoDayDraft; /** entrants */ n: number; onChange: (d: Partial<TwoDayDraft>) => void }) {
  const { day2 } = value;
  const scaled = scaledTwoDay(n);
  const preset = REGIONAL_PRESETS.find((p) => isFormat(value, p));
  const isScaled = isFormat(value, scaled);
  const key = preset?.key ?? (isScaled ? 'scaled' : '');
  const num = (s: string) => Math.max(1, Math.floor(Number(s)) || 1);
  return (
    <div className="ev-sub two-day-picker">
      <div className="row small">
        <label className="row muted">
          Days
          <select value={day2 ? 'two' : 'one'} onChange={(e) => onChange(e.target.value === 'two' ? applied(scaled) : { day2: null, rounds: 'auto', top: 8 })}>
            <option value="one">One day</option>
            <option value="two">Two days (regional)</option>
          </select>
        </label>
        {day2 && (
          <>
            <label className="row muted">
              Numbers
              <select
                value={key}
                onChange={(e) => {
                  const f = REGIONAL_PRESETS.find((p) => p.key === e.target.value) ?? (e.target.value === 'scaled' ? scaled : null);
                  if (f) onChange(applied(f));
                }}
              >
                {REGIONAL_PRESETS.map((p) => (
                  <option key={p.key} value={p.key}>
                    {p.label}
                  </option>
                ))}
                <option value="scaled">Scaled to {n} players (our assumption)</option>
                <option value="">Your own numbers</option>
              </select>
            </label>
            <label className="row muted">
              Points to reach day 2
              <input type="number" min={1} max={99} value={day2.minPoints} style={{ width: 64 }} onChange={(e) => onChange({ day2: { ...day2, minPoints: Math.min(99, num(e.target.value)) } })} />
            </label>
            <label className="row muted">
              Day 2 rounds
              <input type="number" min={1} max={12} value={day2.rounds} style={{ width: 56 }} onChange={(e) => onChange({ day2: { ...day2, rounds: Math.min(12, num(e.target.value)) } })} />
            </label>
          </>
        )}
      </div>
      {day2 && (
        <p className="muted small" style={{ margin: '4px 0 0' }}>
          {twoDayWords(value.rounds === 'auto' ? autoRounds(n) : value.rounds, day2)} Then the top cut, from the standings of those who made day 2 (the largest bracket that fits them).{' '}
          {preset ? preset.note : isScaled ? SCALED_NOTE : 'These numbers are yours, not a published event’s.'} {TWO_DAY_NOT_MODELLED}
        </p>
      )}
    </div>
  );
}
