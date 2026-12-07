import { combineResultStates } from './monthStandings';
import type { MonthStandings, ParticipantMonthRow } from './standingsTypes';
import type { Gameweek, GameweekScore, MonthKey, Participant, ResultState } from './types';

/** One month of the season, already computed (`computeMonthStandings`). */
export interface SeasonMonthInput {
  monthKey: MonthKey;
  standings: MonthStandings;
  /** Gold each player paid for this month (its rules' entry fee). */
  entryFee: number;
}

/** A player's season so far, over every month he played that has started. */
export interface SeasonPlayerRow {
  /** Name as in the player's latest month. */
  participant: Participant;
  monthsPlayed: number;
  /** Entry fees of those months. */
  paid: number;
  /** GW and month prizes. */
  won: number;
  /** won − paid. */
  net: number;
  /** GWs finished 1st (shared 1st counts). */
  gameweekWins: number;
  /** GWs finished 2nd (shared 2nd counts). */
  gameweekRunnerUps: number;
  /** Months finished 1st (counted once the month's last GW has started). */
  monthWins: number;
  /** Months finished 2nd (counted once the month's last GW has started). */
  monthRunnerUps: number;
  /** Provisional while any of these months is not final. */
  state: ResultState;
}

/**
 * The season money table: per player, months played, gold paid and won, net gold, and GW and
 * month wins and runner-up finishes (kept apart). A month counts once its first GW has started (no fee is counted
 * for a month still to come). Ordered by net gold, then gold won, then name.
 */
export function seasonTable(months: readonly SeasonMonthInput[]): SeasonPlayerRow[] {
  const rows = new Map<number, SeasonPlayerRow & { states: ResultState[] }>();
  const ordered = [...months].sort((a, b) => a.monthKey.localeCompare(b.monthKey));

  for (const { standings, entryFee } of ordered) {
    if (standings.monthState === 'pending') continue;
    const monthCounts = standings.monthPrizeState !== 'pending';
    for (const row of standings.rows) {
      const id = row.participant.entryId;
      const current = rows.get(id) ?? {
        participant: row.participant,
        monthsPlayed: 0,
        paid: 0,
        won: 0,
        net: 0,
        gameweekWins: 0,
        gameweekRunnerUps: 0,
        monthWins: 0,
        monthRunnerUps: 0,
        state: 'final' as ResultState,
        states: [],
      };
      const cells = Object.values(row.gameweeks).filter((c) => c.points !== null);
      current.participant = row.participant; // latest month's name
      current.monthsPlayed += 1;
      current.paid += entryFee;
      current.won += row.totalPrize;
      current.gameweekWins += cells.filter((c) => c.position === 1).length;
      current.gameweekRunnerUps += cells.filter((c) => c.position === 2).length;
      if (monthCounts && row.month.position === 1) current.monthWins += 1;
      if (monthCounts && row.month.position === 2) current.monthRunnerUps += 1;
      current.states.push(standings.monthState);
      rows.set(id, current);
    }
  }

  return [...rows.values()]
    .map(({ states, ...row }) => ({
      ...row,
      net: row.won - row.paid,
      state: combineResultStates(states),
    }))
    .sort(
      (a, b) =>
        b.net - a.net ||
        b.won - a.won ||
        a.participant.playerName.localeCompare(b.participant.playerName),
    );
}

/** A month's winner(s) and runner(s)-up, once its month prize shows (last GW started). */
export interface MonthPodium {
  winners: ParticipantMonthRow[];
  runnersUp: ParticipantMonthRow[];
  state: ResultState;
}

export function monthPodium(standings: MonthStandings): MonthPodium | null {
  if (standings.monthPrizeState === 'pending') return null;
  return {
    winners: standings.rows.filter((r) => r.month.position === 1),
    runnersUp: standings.rows.filter((r) => r.month.position === 2),
    state: standings.monthPrizeState,
  };
}

/** One player's line in the season race chart. */
export interface RaceSeries {
  entryId: number;
  /** Season points (after FPL hits) minus FPL's average, after each gameweek of the race. */
  values: number[];
}

export interface SeasonRace {
  /** Gameweeks in the race: started ones that FPL has an average score for, ascending. */
  gameweekIds: number[];
  series: RaceSeries[];
}

/**
 * Season race: after each gameweek, every player's total FPL points (after hits) compared with
 * the total of FPL's average scores (`average_entry_score`) over the same gameweeks — 0 = the FPL
 * average, +20 = 20 points better than the average FPL manager. Comparing with all of FPL (not the
 * mini-league) shows players behind in the league that they still beat most managers.
 * Gameweeks without an FPL average yet (not started, or live before FPL publishes it) are left
 * out, so a missing average never lifts every line. A missing score counts as 0.
 */
export function seasonRace(
  scores: Readonly<Record<number, readonly GameweekScore[]>>,
  entryIds: readonly number[],
  gameweeks: ReadonlyArray<Pick<Gameweek, 'id' | 'averageScore'>>,
): SeasonRace {
  const raced = gameweeks
    .filter((gw) => typeof gw.averageScore === 'number' && gw.averageScore > 0)
    .sort((a, b) => a.id - b.id);
  let fplRunning = 0;
  const fplTotals = raced.map((gw) => (fplRunning += gw.averageScore ?? 0));
  const series = entryIds.map((entryId) => {
    const byGw = new Map((scores[entryId] ?? []).map((s) => [s.gameweek, s] as const));
    let running = 0;
    return {
      entryId,
      values: raced.map((gw, i) => {
        const s = byGw.get(gw.id);
        running += s ? s.points - s.transferCost : 0;
        return running - (fplTotals[i] ?? 0);
      }),
    };
  });
  return { gameweekIds: raced.map((gw) => gw.id), series };
}
