import { describe, expect, it } from 'vitest';
import { LEAGUE_RULES } from '@/config/league';
import { computeMonthStandings } from './monthStandings';
import { monthPodium, seasonRace, seasonTable } from './season';
import type { Gameweek, GameweekScore, Participant } from './types';

const quy: Participant = { entryId: 1, playerName: 'Quy Nguyen', entryName: 'NCQ21' };
const hieu: Participant = { entryId: 2, playerName: 'Hieu Bui', entryName: 'Lukas FC' };
const an: Participant = { entryId: 3, playerName: 'An Trần', entryName: 'gobi' };
const huy: Participant = { entryId: 4, playerName: 'Huy Pham', entryName: 'HuyJP' };

function gw(id: number, status: Gameweek['status']): Gameweek {
  return {
    id,
    name: `GW${id}`,
    deadline: '2026-11-06T18:30:00Z',
    status,
    dataChecked: status === 'finished',
  };
}

function s(gameweek: number, points: number, transferCost = 0): GameweekScore {
  return { gameweek, points, transferCost, benchPoints: 0, chip: null };
}

// November (final): 4 players → GW prizes 120 / 40, month 240 / 80.
const november = computeMonthStandings({
  gameweeks: [gw(10, 'finished'), gw(11, 'finished'), gw(12, 'finished')],
  participants: [quy, hieu, an, huy],
  scores: {
    1: [s(10, 71), s(11, 50), s(12, 60)], // net 181 → month winner
    2: [s(10, 61), s(11, 60), s(12, 50)], // 171 → runner-up
    3: [s(10, 59), s(11, 40), s(12, 70)], // 169
    4: [s(10, 44, 4), s(11, 40), s(12, 30)], // 110
  },
  rules: LEAGUE_RULES,
});

// December (GW13 live, GW14 to come): 3 players → GW prizes 135 / 45, month prize not shown yet.
const december = computeMonthStandings({
  gameweeks: [gw(13, 'live'), gw(14, 'upcoming')],
  participants: [quy, hieu, an],
  scores: { 1: [s(13, 30)], 2: [s(13, 50)], 3: [s(13, 40)] },
  rules: LEAGUE_RULES,
});

// January: players picked, nothing started → no fee counted yet.
const january = computeMonthStandings({
  gameweeks: [gw(20, 'upcoming')],
  participants: [quy, hieu, an, huy],
  scores: {},
  rules: LEAGUE_RULES,
});

const months = [
  { monthKey: '2026-12', standings: december, entryFee: 200 },
  { monthKey: '2027-01', standings: january, entryFee: 200 },
  { monthKey: '2026-11', standings: november, entryFee: 200 },
];

describe('seasonTable', () => {
  const table = seasonTable(months);
  const byName = Object.fromEntries(table.map((r) => [r.participant.playerName, r]));

  it('adds up fees and prizes of every started month', () => {
    expect(byName['Quy Nguyen']).toMatchObject({ monthsPlayed: 2, paid: 400, won: 440, net: 40 });
    expect(byName['Hieu Bui']).toMatchObject({ monthsPlayed: 2, paid: 400, won: 375, net: -25 });
    expect(byName['An Trần']).toMatchObject({ monthsPlayed: 2, paid: 400, won: 165, net: -235 });
    expect(byName['Huy Pham']).toMatchObject({ monthsPlayed: 1, paid: 200, won: 0, net: -200 });
  });

  it('counts wins and runner-up finishes', () => {
    // Quy: won GW10 and November, 2nd in GW11 and GW12.
    expect(byName['Quy Nguyen']).toMatchObject({
      gameweekWins: 1,
      gameweekRunnerUps: 2,
      monthWins: 1,
      monthRunnerUps: 0,
    });
    // Hieu: won GW11 and GW13 (live), 2nd in GW10 and November.
    expect(byName['Hieu Bui']).toMatchObject({
      gameweekWins: 2,
      gameweekRunnerUps: 1,
      monthWins: 0,
      monthRunnerUps: 1,
    });
    // An: won GW12, 2nd in GW13 (live).
    expect(byName['An Trần']).toMatchObject({
      gameweekWins: 1,
      gameweekRunnerUps: 1,
      monthWins: 0,
      monthRunnerUps: 0,
    });
  });

  it('does not count a month as won before its last GW starts', () => {
    // December's ranking exists (Hieu 1st, An 2nd after GW13), but its prize is not shown yet.
    expect(byName['Hieu Bui']?.monthWins).toBe(0);
    expect(byName['An Trần']?.monthRunnerUps).toBe(0);
  });

  it('is provisional while a month played is not final', () => {
    expect(byName['Quy Nguyen']?.state).toBe('provisional');
    expect(byName['Huy Pham']?.state).toBe('final');
  });

  it('orders by net gold', () => {
    expect(table.map((r) => r.participant.playerName)).toEqual([
      'Quy Nguyen',
      'Hieu Bui',
      'Huy Pham',
      'An Trần',
    ]);
  });
});

describe('monthPodium', () => {
  it('lists the month winner and runner-up', () => {
    const podium = monthPodium(november);
    expect(podium?.winners.map((r) => r.participant.playerName)).toEqual(['Quy Nguyen']);
    expect(podium?.runnersUp.map((r) => r.participant.playerName)).toEqual(['Hieu Bui']);
    expect(podium?.state).toBe('final');
  });

  it('is empty until the month prize shows', () => {
    expect(monthPodium(december)).toBeNull();
  });
});

describe('seasonRace', () => {
  const fpl = (id: number, averageScore: number | null) => ({ id, averageScore });

  it('compares each total (after hits) with the FPL average after every GW', () => {
    const race = seasonRace(
      { 1: [s(1, 60), s(2, 50, 4)], 2: [s(1, 40), s(2, 70)], 3: [s(2, 20)] },
      [1, 2, 3],
      [fpl(2, 45), fpl(1, 50)], // order does not matter
    );
    expect(race.gameweekIds).toEqual([1, 2]);
    // FPL average totals: GW1 50, GW2 95. Totals: 60 / 106, 40 / 110, 0 / 20.
    expect(race.series[0]?.values).toEqual([10, 11]);
    expect(race.series[1]?.values).toEqual([-10, 15]);
    expect(race.series[2]?.values).toEqual([-50, -75]);
  });

  it('shows a player behind in the league who still beats the FPL average', () => {
    // Both above FPL's average even though one is far behind the other.
    const race = seasonRace({ 1: [s(1, 90)], 2: [s(1, 60)] }, [1, 2], [fpl(1, 50)]);
    expect(race.series.map((r) => r.values[0])).toEqual([40, 10]);
  });

  it('leaves out GWs without an FPL average yet', () => {
    const race = seasonRace(
      { 1: [s(1, 60), s(2, 70), s(3, 10)] },
      [1],
      [fpl(1, 50), fpl(2, 55), fpl(3, null), fpl(4, 0)],
    );
    expect(race.gameweekIds).toEqual([1, 2]);
    expect(race.series[0]?.values).toEqual([10, 25]);
  });
});
