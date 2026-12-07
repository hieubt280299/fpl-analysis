import { rankWithPrizes, type RankingScore } from './ranking';

/** An entry's month position after one gameweek ("1224" ranking, like the month table). */
export interface PositionAfterGameweek {
  gameweek: number;
  position: number;
  tieSize: number;
}

function addScores(a: RankingScore, b: RankingScore): RankingScore {
  return {
    points: a.points + b.points,
    chipsUsed: a.chipsUsed + b.chipsUsed,
    benchPoints: a.benchPoints + b.benchPoints,
  };
}

const ZERO: RankingScore = { points: 0, chipsUsed: 0, benchPoints: 0 };

/**
 * Each entry's position after every given gameweek, ranking the running totals (points, then
 * fewest chips, then most bench) exactly like the month ranking. The position after the last
 * gameweek equals the month position. Gameweeks are used in the order given.
 */
export function positionsAfterEachGameweek<T>(
  items: readonly T[],
  gameweekIds: readonly number[],
  scoreAt: (item: T, gameweek: number) => RankingScore,
): Map<T, PositionAfterGameweek[]> {
  const result = new Map<T, PositionAfterGameweek[]>(items.map((item) => [item, []]));
  const running = new Map<T, RankingScore>(items.map((item) => [item, ZERO]));
  for (const gameweek of gameweekIds) {
    for (const item of items) {
      running.set(item, addScores(running.get(item) ?? ZERO, scoreAt(item, gameweek)));
    }
    const ranked = rankWithPrizes(items, (item) => running.get(item) ?? ZERO, []);
    for (const { item, position, tieSize } of ranked) {
      result.get(item)?.push({ gameweek, position, tieSize });
    }
  }
  return result;
}

/**
 * Places moved since the previous gameweek: positive = up (e.g. 4th → 2nd = +2), negative = down.
 * Null when there is no earlier gameweek to compare with.
 */
export function positionChange(history: readonly PositionAfterGameweek[]): number | null {
  const last = history[history.length - 1];
  const previous = history[history.length - 2];
  if (!last || !previous) return null;
  return previous.position - last.position;
}
