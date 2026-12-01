// The Matchup Lab's seeds (docs/RANDOMNESS.md §7.2). Every game of a run has a seed of its own, opponent × games + game from
// a base drawn when the run starts. Until 2026-12-01 the seed was 10,000 + 7 × game + opponent: with 70 opponents, 2,800 games
// shared 343 seeds (games with one seed and one seat share your opening hand and draws, so the overall figure was 1.56
// times as noisy as that many separate games), and pressing the button again replayed the very same games. Pure.

/** Bases are drawn from here: above the recorded events' seeds (event × 1,000,000), below the rating series' (from 1,000,000,000). */
export const LAB_BASE_MIN = 300_000_000;
export const LAB_BASE_SPAN = 600_000_000;

/** A new run's base (`random`: Math.random). */
export const labBase = (random: () => number = Math.random): number => LAB_BASE_MIN + Math.floor(random() * LAB_BASE_SPAN);

/** The seed of game `game` (0-based) against opponent `opponent` (0-based) in a run of `games` games a pairing. */
export const labSeed = (base: number, opponent: number, game: number, games: number): number => base + opponent * games + game;
