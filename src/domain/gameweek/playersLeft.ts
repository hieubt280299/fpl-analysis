import { matchState, type TeamFixture } from './matches';
import type { Lineup, Match } from './types';

/**
 * How many players a team still has to play this GW: every match not kicked off yet of each
 * counting player, times his multiplier (captain ×2, Triple Captain ×3). Players in play or done
 * count 0; a double-GW player counts once per match still to come. Bench players (multiplier 0)
 * don't count — subs only come on for players who are certain not to play.
 */
export function playersLeft(
  lineup: Lineup,
  teamOf: (playerId: number) => number | undefined,
  teamFixtures: (teamId: number) => readonly TeamFixture[],
): number {
  let left = 0;
  for (const pick of lineup.picks) {
    if (pick.multiplier <= 0) continue;
    const team = teamOf(pick.playerId);
    if (team === undefined) continue;
    const toCome = teamFixtures(team).filter((f) => f.state === 'upcoming').length;
    left += toCome * pick.multiplier;
  }
  return left;
}

export interface PlayersLeftSummary {
  /** Players left by entry id. */
  byEntry: Map<number, number>;
  /** Average over the teams compared; null with no teams. */
  average: number | null;
}

const NONE: PlayersLeftSummary = { byEntry: new Map(), average: null };

/**
 * Players left for every team, and the average the teams are compared with. Empty once no match
 * of the GW is still to come (everyone would have 0: nothing worth showing).
 */
export function playersLeftSummary(
  lineups: readonly Lineup[],
  teamOf: (playerId: number) => number | undefined,
  teamFixtures: (teamId: number) => readonly TeamFixture[],
  matches: readonly Match[],
): PlayersLeftSummary {
  if (!matches.some((m) => matchState(m) === 'upcoming')) return NONE;
  const byEntry = new Map(
    lineups.map((l) => [l.entryId, playersLeft(l, teamOf, teamFixtures)] as const),
  );
  let total = 0;
  for (const value of byEntry.values()) total += value;
  return { byEntry, average: byEntry.size ? total / byEntry.size : null };
}
