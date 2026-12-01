// Figures quoted inside a deck's prose (a game-plan risk, the breeder's idea, the forge's change line): the deck page shows
// the words in the open and the figures only under History when the runs they quote are older (ROADMAP3 STAT-4). Pure.

/** A recorded figure: a percentage, a place, or a gain over a number of games. */
const FIGURE = /\d+(?:\.\d+)?%|\b\d+(?:st|nd|rd|th) of \d+\b|\bpoints over\b|\bover [\d,]+(?: |\)|;|\.)/;
export const hasFigure = (text: string): boolean => FIGURE.test(text);

/** A note split into the clauses without a figure and the ones with one (either may be empty). */
export function splitFigures(text: string): { plain: string; figures: string } {
  if (!hasFigure(text)) return { plain: text, figures: '' };
  // clauses end at a semicolon outside parentheses, or at a sentence
  const parts: string[] = [];
  let depth = 0;
  let from = 0;
  for (let i = 0; i < text.length; i++) {
    const c = text[i]!;
    if (c === '(') depth++;
    else if (c === ')') depth--;
    else if (depth === 0 && (c === ';' || /^\. [A-Z]/.test(text.slice(i, i + 3)))) {
      parts.push(text.slice(from, i).trim());
      from = i + 1;
    }
  }
  parts.push(text.slice(from).trim().replace(/\.$/, ''));
  const sentence = (xs: string[]) => (xs.length ? `${xs.join('; ').replace(/^./, (c) => c.toUpperCase())}.` : '');
  return { plain: sentence(parts.filter((p) => p && !hasFigure(p))), figures: sentence(parts.filter((p) => p && hasFigure(p))) };
}

/** A line without its bracketed figures: "(52% vs them)", "(held-out +4.6 pts [+2.0, +7.2], 672 games)". */
export const withoutBracketed = (text: string): string => text.replace(/ ?\((?:\d+(?:\.\d+)?%[^()]*|held-out [^()]*)\)/g, '');
