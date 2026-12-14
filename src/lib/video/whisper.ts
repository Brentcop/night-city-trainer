// The words Whisper is primed with when it makes a transcript of a video's sound (`npm run video -- transcribe`,
// docs/VIDEO.md): the game's terms and the Legends' names, so that it spells them as the cards do. Whisper reads only the
// last ~220 tokens of a prompt, so the hint stays short. Pure.
import { CARDS } from '../../engine/cards';

const TERMS = 'Cyberpunk TCG tournament broadcast. Eddies, Gig, Gigs, Street Cred, RAM, Call, Go Solo, Unit, Gear, Program, Legend, sell, mulligan.';

/** The hint: the terms, then every Legend's name once, at most `max` characters. */
export function whisperHint(max = 700): string {
  const names = [...new Set(CARDS.filter((c) => c.type === 'Legend').map((c) => c.name.trim()).filter(Boolean))].sort();
  let out = `${TERMS} Legends:`;
  for (const n of names) {
    if (out.length + n.length + 2 > max) break;
    out += ` ${n},`;
  }
  return `${out.replace(/,$/, '.')}\n`;
}
