import type { PositionAfterGameweek } from './positionHistory';
import type { PrizeStructure } from './prizes';
import type { RankingScore } from './ranking';
import type { Gameweek, GameweekScore, Participant, ResultState } from './types';

/** Output types of `computeMonthStandings` (monthStandings.ts). */

export interface GameweekCell {
  /** Null when the gameweek has not started, or the manager has no score for it. */
  score: GameweekScore | null;
  /**
   * Gross FPL points (before transfer hits) — the GW ranking uses these, so a manager who took
   * hits still has a fair shot at the GW prize. Null when the gameweek has not started.
   */
  points: number | null;
  /** Points after (adjusted) transfer hits — what counts towards the month total. */
  net: number | null;
  /** Transfer hit actually deducted, after any penalty-free allowance. */
  transferCost: number;
  /** Part of FPL's transfer hit waived by the penalty-free allowance. */
  waivedCost: number;
  /**
   * Bench points used by the tie-breaker: FPL's bench points, but 0 in a Bench Boost GW (when the
   * rules say so — see `PrizeRules.zeroBenchOnBenchBoost`).
   */
  benchPoints: number;
  position: number | null;
  tieSize: number;
  prize: number;
}

/** Month totals. `points` is the NET total (after hits) — the month ranking uses it. */
export interface MonthTotals extends RankingScore {
  /** Transfer hits deducted this month (after allowances). */
  transferCost: number;
  /** Transfer hits waived this month by the penalty-free allowance. */
  waivedCost: number;
  position: number | null;
  tieSize: number;
  prize: number;
  /**
   * Places moved in the month ranking since the month's previous started GW (+2 = up two).
   * Null until two GWs of the month have started.
   */
  positionChange: number | null;
}

export interface ParticipantMonthRow {
  participant: Participant;
  /** Keyed by gameweek id. */
  gameweeks: Record<number, GameweekCell>;
  month: MonthTotals;
  /** Month position after each started gameweek of the month, in order. */
  positions: PositionAfterGameweek[];
  /** Gameweek prizes + month prize. */
  totalPrize: number;
}

export interface GameweekColumn {
  gameweek: Gameweek;
  state: ResultState;
}

export interface MonthStandings {
  prizes: PrizeStructure;
  columns: GameweekColumn[];
  /** State of the month's points and ranking (provisional from the first GW's deadline). */
  monthState: ResultState;
  /**
   * State of the month prize: pending until the month's LAST gameweek has started (no month prize
   * is shown during earlier GWs), then the same as `monthState`.
   */
  monthPrizeState: ResultState;
  /** The gameweek the penalty-free allowance applies to (the month's first), if any. */
  penaltyFreeGameweek: number | null;
  /** Sorted by month position (then name). */
  rows: ParticipantMonthRow[];
  /** Sum of all prizes awarded so far (pending gameweeks award nothing). */
  totalAwarded: number;
}
