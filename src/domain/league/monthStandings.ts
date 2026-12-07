import { sum } from '../shared/math';
import { positionChange, positionsAfterEachGameweek } from './positionHistory';
import { buildPrizeStructure } from './prizes';
import { rankWithPrizes, type RankingScore } from './ranking';
import type { GameweekCell, MonthStandings, ParticipantMonthRow } from './standingsTypes';
import type { Gameweek, GameweekScore, Participant, PrizeRules, ResultState } from './types';

export interface MonthStandingsInput {
  /** Gameweeks belonging to the month. */
  gameweeks: readonly Gameweek[];
  participants: readonly Participant[];
  /** Scores per entry id. Missing gameweeks (e.g. team created later) count as 0 points. */
  scores: Readonly<Record<number, readonly GameweekScore[]>>;
  rules: PrizeRules;
  /**
   * Penalty-free transfer-hit allowance (points) per entry id, applied to the month's FIRST
   * gameweek only. Missing entries get 0.
   */
  penaltyFree?: Readonly<Record<number, number>>;
}

/**
 * Transfer hit after the penalty-free allowance: max(0, cost − allowance).
 * e.g. allowance 8: a −4 hit becomes 0, a −16 hit becomes −8.
 */
export function effectiveTransferCost(transferCost: number, allowance: number): number {
  return Math.max(0, transferCost - Math.max(0, allowance));
}

export function gameweekResultState(gameweek: Gameweek): ResultState {
  if (gameweek.status === 'upcoming') return 'pending';
  if (gameweek.status === 'finished' && gameweek.dataChecked) return 'final';
  return 'provisional';
}

export function combineResultStates(states: readonly ResultState[]): ResultState {
  if (states.length === 0 || states.every((s) => s === 'pending')) return 'pending';
  if (states.every((s) => s === 'final')) return 'final';
  return 'provisional';
}

function emptyScore(gameweek: number): GameweekScore {
  return { gameweek, points: 0, transferCost: 0, benchPoints: 0, chip: null };
}

const PENDING_CELL: Omit<GameweekCell, 'score'> = {
  points: null,
  net: null,
  transferCost: 0,
  waivedCost: 0,
  benchPoints: 0,
  position: null,
  tieSize: 1,
  prize: 0,
};

/**
 * Computes the full month table: per-gameweek rankings and prizes, the month ranking and prize,
 * and each participant's total winnings. Pure function — safe to call on every render.
 */
export function computeMonthStandings(input: MonthStandingsInput): MonthStandings {
  const gameweeks = [...input.gameweeks].sort((a, b) => a.id - b.id);
  const prizes = buildPrizeStructure(input.participants.length, gameweeks.length, input.rules);
  const columns = gameweeks.map((gameweek) => ({ gameweek, state: gameweekResultState(gameweek) }));
  const monthState = combineResultStates(columns.map((c) => c.state));
  const lastColumn = columns[columns.length - 1];
  const monthPrizeState = !lastColumn || lastColumn.state === 'pending' ? 'pending' : monthState;
  const penaltyFreeGameweek = gameweeks[0]?.id ?? null;
  const byName = (a: Participant, b: Participant) => a.playerName.localeCompare(b.playerName);
  const tieBreakBench = (score: GameweekScore) =>
    input.rules.zeroBenchOnBenchBoost && score.chip === 'bboost' ? 0 : score.benchPoints;

  const rows: ParticipantMonthRow[] = input.participants.map((participant) => {
    const scoreByGw = new Map(
      (input.scores[participant.entryId] ?? []).map((s) => [s.gameweek, s] as const),
    );
    const allowance = input.penaltyFree?.[participant.entryId] ?? 0;
    const cells: Record<number, GameweekCell> = {};
    const started: Array<{ score: GameweekScore; cell: GameweekCell }> = [];

    for (const { gameweek, state } of columns) {
      if (state === 'pending') {
        cells[gameweek.id] = { score: null, ...PENDING_CELL };
        continue;
      }
      const recorded = scoreByGw.get(gameweek.id) ?? null;
      const score = recorded ?? emptyScore(gameweek.id);
      const transferCost = effectiveTransferCost(
        score.transferCost,
        gameweek.id === penaltyFreeGameweek ? allowance : 0,
      );
      const cell: GameweekCell = {
        score: recorded,
        points: score.points,
        net: score.points - transferCost,
        transferCost,
        waivedCost: score.transferCost - transferCost,
        benchPoints: tieBreakBench(score),
        position: null,
        tieSize: 1,
        prize: 0,
      };
      cells[gameweek.id] = cell;
      started.push({ score, cell });
    }

    return {
      participant,
      gameweeks: cells,
      month: {
        points: sum(started.map(({ cell }) => cell.net ?? 0)),
        chipsUsed: started.filter(({ score }) => score.chip !== null).length,
        benchPoints: sum(started.map(({ cell }) => cell.benchPoints)),
        transferCost: sum(started.map(({ cell }) => cell.transferCost)),
        waivedCost: sum(started.map(({ cell }) => cell.waivedCost)),
        position: null,
        tieSize: 1,
        prize: 0,
        positionChange: null,
      },
      positions: [],
      totalPrize: 0,
    };
  });

  for (const { gameweek, state } of columns) {
    if (state === 'pending') continue;
    const ranked = rankWithPrizes(
      rows,
      (row): RankingScore => {
        const cell = row.gameweeks[gameweek.id];
        // GW ranking is on GROSS points (hits ignored); only the month uses net points.
        return {
          points: cell?.points ?? 0,
          chipsUsed: cell?.score?.chip ? 1 : 0,
          benchPoints: cell?.benchPoints ?? 0,
        };
      },
      prizes.gameweekPrizes,
      (a, b) => byName(a.participant, b.participant),
    );
    for (const { item, position, tieSize, prize } of ranked) {
      const cell = item.gameweeks[gameweek.id];
      if (cell) Object.assign(cell, { position, tieSize, prize });
    }
  }

  let sortedRows = [...rows].sort((a, b) => byName(a.participant, b.participant));
  if (monthState !== 'pending') {
    const ranked = rankWithPrizes(
      rows,
      (row) => row.month,
      prizes.monthPrizes,
      (a, b) => byName(a.participant, b.participant),
    );
    // The month is ranked from its first GW, but the prize only shows from its last GW on.
    for (const { item, position, tieSize, prize } of ranked) {
      Object.assign(item.month, {
        position,
        tieSize,
        prize: monthPrizeState === 'pending' ? 0 : prize,
      });
    }
    sortedRows = ranked.map((r) => r.item);

    // Position after each started GW (for the rank arrows and the month chart).
    const startedIds = columns.filter((c) => c.state !== 'pending').map((c) => c.gameweek.id);
    const history = positionsAfterEachGameweek(rows, startedIds, (row, id) => {
      const cell = row.gameweeks[id];
      return {
        points: cell?.net ?? 0,
        chipsUsed: cell?.score?.chip ? 1 : 0,
        benchPoints: cell?.benchPoints ?? 0,
      };
    });
    for (const row of rows) {
      row.positions = history.get(row) ?? [];
      row.month.positionChange = positionChange(row.positions);
    }
  }

  for (const row of sortedRows) {
    row.totalPrize = sum(Object.values(row.gameweeks).map((c) => c.prize)) + row.month.prize;
  }

  return {
    prizes,
    columns,
    monthState,
    monthPrizeState,
    penaltyFreeGameweek,
    rows: sortedRows,
    totalAwarded: sum(sortedRows.map((r) => r.totalPrize)),
  };
}
