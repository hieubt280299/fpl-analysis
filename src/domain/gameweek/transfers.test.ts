import { describe, expect, it } from 'vitest';
import { summarizeTransfers } from './transfers';
import type { Transfer } from './types';

const PALMER = 1;
const KOSTOULAS = 2;
const SZOBOSZLAI = 3;
const CALVERT_LEWIN = 4;

function transfer(gameweek: number, playerOut: number, playerIn: number, time: string): Transfer {
  return { gameweek, playerOut, playerIn, time };
}

// The example from fplgameweek.com: Palmer 2 → Szoboszlai 10, Kostoulas 0 → Calvert-Lewin 7 = +15.
const points = new Map([
  [PALMER, 2],
  [KOSTOULAS, 0],
  [SZOBOSZLAI, 10],
  [CALVERT_LEWIN, 7],
]);
// FPL lists the newest first.
const transfers = [
  transfer(12, KOSTOULAS, CALVERT_LEWIN, '2026-11-20T10:00:01Z'),
  transfer(12, PALMER, SZOBOSZLAI, '2026-11-20T10:00:00Z'),
  transfer(11, 9, 8, '2026-11-08T10:00:00Z'),
];

describe('summarizeTransfers', () => {
  it("lists the gameweek's transfers in the order made, with points in − out", () => {
    expect(summarizeTransfers(transfers, 12, points, 0)).toEqual({
      rows: [
        { playerOut: PALMER, outPoints: 2, playerIn: SZOBOSZLAI, inPoints: 10 },
        { playerOut: KOSTOULAS, outPoints: 0, playerIn: CALVERT_LEWIN, inPoints: 7 },
      ],
      cost: 0,
      difference: 15,
    });
  });

  it('takes the hit off the difference', () => {
    expect(summarizeTransfers(transfers, 12, points, 4).difference).toBe(11);
  });

  it('counts players without live points as 0 and can go negative', () => {
    const summary = summarizeTransfers([transfer(12, SZOBOSZLAI, 99, 't')], 12, points, 4);
    expect(summary.rows[0]?.inPoints).toBe(0);
    expect(summary.difference).toBe(-14);
  });

  it('is empty when the manager made no transfers that gameweek', () => {
    expect(summarizeTransfers(transfers, 13, points, 0)).toEqual({
      rows: [],
      cost: 0,
      difference: 0,
    });
  });
});
