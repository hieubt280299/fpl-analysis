import type { Transfer } from './types';

/** Chips that rebuild the squad: their many transfers are not listed, only the chip. */
export const SQUAD_CHIPS: readonly string[] = ['wildcard', 'freehit'];

export interface TransferRow {
  playerOut: number;
  outPoints: number;
  playerIn: number;
  inPoints: number;
}

export interface TransferSummary {
  /** In the order they were made. */
  rows: TransferRow[];
  /** Transfer hit, e.g. 4. */
  cost: number;
  /** Points of the players in − points of the players out − hit. */
  difference: number;
}

/**
 * A manager's transfers for one gameweek with each player's live GW points (raw points: no
 * captaincy, bench or subs). `transfers` may hold other gameweeks; they are ignored.
 */
export function summarizeTransfers(
  transfers: readonly Transfer[],
  gameweek: number,
  points: ReadonlyMap<number, number>,
  cost: number,
): TransferSummary {
  const rows = transfers
    .filter((t) => t.gameweek === gameweek)
    .sort((a, b) => a.time.localeCompare(b.time))
    .map((t) => ({
      playerOut: t.playerOut,
      outPoints: points.get(t.playerOut) ?? 0,
      playerIn: t.playerIn,
      inPoints: points.get(t.playerIn) ?? 0,
    }));
  const difference = rows.reduce((total, r) => total + r.inPoints - r.outPoints, 0) - cost;
  return { rows, cost, difference };
}
