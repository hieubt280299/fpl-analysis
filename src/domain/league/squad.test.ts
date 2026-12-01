import { describe, expect, it } from 'vitest';
import { chipSetOf, teamValueAt, usedChips } from './squad';
import type { GameweekScore } from './types';

function score(
  gameweek: number,
  chip: string | null = null,
  teamValue?: number,
  bank?: number,
): GameweekScore {
  return {
    gameweek,
    points: 50,
    transferCost: 0,
    benchPoints: 0,
    chip,
    ...(teamValue !== undefined ? { teamValue } : {}),
    ...(bank !== undefined ? { bank } : {}),
  };
}

// Real history of a league member (Dec 2026): TC GW3, FH GW5, WC GW9, BB GW10.
const history = [
  score(3, '3xc'),
  score(5, 'freehit'),
  score(9, 'wildcard', 1000, 3),
  score(10, 'bboost', 1010, 1),
  score(11, null, 1017, 0),
  score(12, null, 1021, 0),
];

describe('chipSetOf', () => {
  it('splits the season into GW1–19 and GW20–38', () => {
    expect([1, 19, 20, 38].map(chipSetOf)).toEqual([1, 1, 2, 2]);
  });
});

describe('usedChips', () => {
  it('lists every chip of the set played up to the month, ordered BB, FH, TC, WC', () => {
    expect(usedChips(history, [10, 11, 12]).map((c) => `${c.chip}${c.set}@${c.gameweek}`)).toEqual([
      'bboost1@10',
      'freehit1@5',
      '3xc1@3',
      'wildcard1@9',
    ]);
  });

  it('leaves out chips played after the month', () => {
    expect(usedChips(history, [6, 7, 8]).map((c) => c.chip)).toEqual(['freehit', '3xc']);
  });

  it('drops the expired first set once the month is in the second half', () => {
    const season = [...history, score(21, 'wildcard'), score(25, '3xc')];
    expect(usedChips(season, [24, 25, 26]).map((c) => `${c.chip}${c.set}`)).toEqual([
      '3xc2',
      'wildcard2',
    ]);
  });

  it('shows both sets for a month that spans GW19 and GW20', () => {
    const season = [...history, score(20, 'freehit')];
    expect(usedChips(season, [18, 19, 20]).map((c) => `${c.chip}${c.set}`)).toEqual([
      'bboost1',
      'freehit1',
      '3xc1',
      'wildcard1',
      'freehit2',
    ]);
  });

  it('returns nothing without chips or gameweeks', () => {
    expect(usedChips([score(10)], [10])).toEqual([]);
    expect(usedChips(history, [])).toEqual([]);
  });
});

describe('teamValueAt', () => {
  it("takes the month's latest gameweek with a value", () => {
    expect(teamValueAt(history, [10, 11, 12])).toEqual({ gameweek: 12, value: 1021, bank: 0 });
    expect(teamValueAt(history, [9, 10])).toEqual({ gameweek: 10, value: 1010, bank: 1 });
  });

  it('falls back to an earlier gameweek before the month has started', () => {
    expect(teamValueAt(history, [13, 14])).toEqual({ gameweek: 12, value: 1021, bank: 0 });
  });

  it('is null without any value (e.g. an old snapshot)', () => {
    expect(teamValueAt([score(10), score(11)], [10, 11])).toBeNull();
    expect(teamValueAt(history, [])).toBeNull();
    expect(teamValueAt([score(10, null, 1003)], [10])).toEqual({
      gameweek: 10,
      value: 1003,
      bank: null,
    });
  });
});
