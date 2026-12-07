import { describe, expect, it } from 'vitest';
import type { TeamFixture } from './matches';
import { playersLeft, playersLeftSummary } from './playersLeft';
import type { Lineup, LineupPick, Match, MatchState } from './types';

function pick(playerId: number, multiplier: number): LineupPick {
  return {
    playerId,
    position: 3,
    active: multiplier > 0,
    multiplier,
    isCaptain: multiplier >= 2,
    isViceCaptain: false,
    subbedIn: false,
    subbedOut: false,
  };
}

function lineup(entryId: number, picks: LineupPick[]): Lineup {
  return { entryId, chip: null, picks, transferCost: 0, official: false };
}

function fixture(id: number, state: MatchState): TeamFixture {
  const match = { id } as Match;
  return { match, state, opponentTeamId: 99, home: true };
}

// Player id = team id, to keep the setup short.
const teamOf = (playerId: number) => (playerId === 404 ? undefined : playerId);
const fixtures: Record<number, TeamFixture[]> = {
  1: [fixture(1, 'done')], // played
  2: [fixture(2, 'live')], // in play: has started
  3: [fixture(3, 'upcoming')],
  4: [fixture(4, 'done-provisional'), fixture(5, 'upcoming')], // double GW, one to come
  5: [fixture(6, 'upcoming'), fixture(7, 'upcoming')], // double GW, both to come
  // 6: blank GW (no match)
};
const teamFixtures = (teamId: number) => fixtures[teamId] ?? [];

describe('playersLeft', () => {
  it('counts only matches not kicked off yet', () => {
    const team = lineup(1, [pick(1, 1), pick(2, 1), pick(3, 1), pick(6, 1)]);
    expect(playersLeft(team, teamOf, teamFixtures)).toBe(1);
  });

  it('counts the captain twice and the Triple Captain three times', () => {
    expect(playersLeft(lineup(1, [pick(3, 2)]), teamOf, teamFixtures)).toBe(2);
    expect(playersLeft(lineup(1, [pick(3, 3)]), teamOf, teamFixtures)).toBe(3);
  });

  it('counts a double-GW player once per match still to come', () => {
    expect(playersLeft(lineup(1, [pick(4, 1)]), teamOf, teamFixtures)).toBe(1);
    expect(playersLeft(lineup(1, [pick(5, 1)]), teamOf, teamFixtures)).toBe(2);
    expect(playersLeft(lineup(1, [pick(5, 2)]), teamOf, teamFixtures)).toBe(4);
  });

  it('ignores bench players and unknown players', () => {
    expect(playersLeft(lineup(1, [pick(3, 0), pick(404, 1)]), teamOf, teamFixtures)).toBe(0);
  });
});

const upcoming = { started: false, finished: false, finishedProvisional: false } as Match;
const done = { started: true, finished: true, finishedProvisional: true } as Match;

describe('playersLeftSummary', () => {
  it('gives every team and the average', () => {
    const summary = playersLeftSummary(
      [lineup(1, [pick(3, 2), pick(5, 1)]), lineup(2, [pick(1, 1)]), lineup(3, [pick(3, 1)])],
      teamOf,
      teamFixtures,
      [done, upcoming],
    );
    expect([...summary.byEntry]).toEqual([
      [1, 4],
      [2, 0],
      [3, 1],
    ]);
    expect(summary.average).toBeCloseTo(5 / 3);
  });

  it('has no average without teams', () => {
    expect(playersLeftSummary([], teamOf, teamFixtures, [upcoming]).average).toBeNull();
  });

  it('is empty once no match of the GW is still to come', () => {
    const summary = playersLeftSummary([lineup(1, [pick(1, 1)])], teamOf, teamFixtures, [done]);
    expect(summary.byEntry.size).toBe(0);
    expect(summary.average).toBeNull();
  });
});
