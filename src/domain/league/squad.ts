import { CHIP_ORDER, CHIP_SETS } from '@/config/chips';
import type { GameweekScore } from './types';

/** A chip a manager has played, e.g. Bench Boost of set 1 in GW10 ("BB1"). */
export interface UsedChip {
  /** FPL chip id: `bboost`, `freehit`, `3xc`, `wildcard`, … */
  chip: string;
  /** Chip set (1 = GW1–19, 2 = GW20–38). */
  set: number;
  gameweek: number;
}

/** Team value at the end of a period, in £0.1m as FPL sends it (1021 = £102.1m). */
export interface TeamValue {
  gameweek: number;
  /** Squad value including the bank. */
  value: number;
  bank: number | null;
}

/** The chip set a gameweek belongs to (1 = GW1–19, 2 = GW20–38). */
export function chipSetOf(gameweek: number): number {
  const set = CHIP_SETS.find((s) => gameweek >= s.firstGameweek && gameweek <= s.lastGameweek);
  return set?.number ?? (gameweek < CHIP_SETS[0].firstGameweek ? 1 : CHIP_SETS.length);
}

function chipRank(chip: string): number {
  const index = CHIP_ORDER.indexOf(chip);
  return index === -1 ? CHIP_ORDER.length : index;
}

/**
 * Chips a manager has played up to the end of a period (e.g. a month's gameweeks), from the chip
 * set(s) that period belongs to — chips of an earlier, expired set are left out. A month that
 * spans GW19 and GW20 shows both sets. Ordered by set, then BB, FH, TC, WC.
 */
export function usedChips(
  scores: readonly GameweekScore[],
  gameweekIds: readonly number[],
): UsedChip[] {
  if (gameweekIds.length === 0) return [];
  const last = Math.max(...gameweekIds);
  const sets = new Set(gameweekIds.map(chipSetOf));
  return scores
    .flatMap((s) =>
      s.chip !== null && s.gameweek <= last && sets.has(chipSetOf(s.gameweek))
        ? [{ chip: s.chip, set: chipSetOf(s.gameweek), gameweek: s.gameweek }]
        : [],
    )
    .sort(
      (a, b) => a.set - b.set || chipRank(a.chip) - chipRank(b.chip) || a.gameweek - b.gameweek,
    );
}

/** Team value at the latest of the given gameweeks FPL has a value for, or null. */
export function teamValueAt(
  scores: readonly GameweekScore[],
  gameweekIds: readonly number[],
): TeamValue | null {
  if (gameweekIds.length === 0) return null;
  const last = Math.max(...gameweekIds);
  let latest: TeamValue | null = null;
  for (const s of scores) {
    if (typeof s.teamValue !== 'number' || s.gameweek > last) continue;
    if (latest && s.gameweek < latest.gameweek) continue;
    latest = { gameweek: s.gameweek, value: s.teamValue, bank: s.bank ?? null };
  }
  return latest;
}
