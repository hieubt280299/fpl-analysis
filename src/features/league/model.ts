import {
  gameweekResultState,
  type Gameweek,
  type GameweekScore,
  type LeagueMonth,
  type MonthKey,
  type Participant,
  type PrizeRules,
} from '@/domain/league';

/**
 * Frozen inputs of a finalized month. Results are always recomputed from these with the domain
 * functions, so a finalized month renders identically forever — even after the FPL API resets for
 * a new season or the league rules change.
 */
export interface MonthSnapshot {
  finalizedAt: string;
  gameweeks: Gameweek[];
  /** Keyed by entry id (stored as string keys in Firestore). */
  scores: Record<number, GameweekScore[]>;
  rules: PrizeRules;
  /** FPL league name when finalized — kept because FPL removes old leagues each summer. */
  leagueName?: string;
}

/** Firestore `months/{YYYY-MM}`. */
export interface MonthDoc {
  monthKey: MonthKey;
  /** League the participants were picked from. */
  leagueId: number;
  participants: Participant[];
  /**
   * Penalty-free transfer-hit allowance (points) by entry id, applied to the month's first GW
   * only. Only positive allowances are stored; everyone else gets 0.
   */
  penaltyFree: Record<number, number>;
  status: 'open' | 'finalized';
  snapshot: MonthSnapshot | null;
  updatedBy: string | null;
  updatedAt: Date | null;
}

/** Highest allowance an admin may grant (points). */
export const MAX_PENALTY_FREE_POINTS = 100;

export function isValidPenaltyFree(value: unknown): value is number {
  return (
    typeof value === 'number' &&
    Number.isInteger(value) &&
    value >= 0 &&
    value <= MAX_PENALTY_FREE_POINTS
  );
}

/** Keeps only valid, positive allowances for current participants. */
export function cleanPenaltyFree(
  penaltyFree: Readonly<Record<number, number>>,
  participants: readonly Participant[],
): Record<number, number> {
  const ids = new Set(participants.map((p) => p.entryId));
  return Object.fromEntries(
    Object.entries(penaltyFree)
      .map(([id, points]) => [Number(id), points] as const)
      .filter(([id, points]) => ids.has(id) && isValidPenaltyFree(points) && points > 0),
  );
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function toNumber(value: unknown, fallback = 0): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

function parseParticipant(value: unknown): Participant | null {
  if (!isRecord(value)) return null;
  const entryId = toNumber(value.entryId, NaN);
  if (!Number.isInteger(entryId) || entryId <= 0) return null;
  return {
    entryId,
    playerName: typeof value.playerName === 'string' ? value.playerName : `Entry ${entryId}`,
    entryName: typeof value.entryName === 'string' ? value.entryName : '',
  };
}

function parseGameweek(value: unknown): Gameweek | null {
  if (!isRecord(value) || typeof value.id !== 'number') return null;
  const status = value.status;
  return {
    id: value.id,
    name: typeof value.name === 'string' ? value.name : `Gameweek ${value.id}`,
    deadline: typeof value.deadline === 'string' ? value.deadline : '',
    status:
      status === 'upcoming' || status === 'live' || status === 'finished' ? status : 'finished',
    dataChecked: value.dataChecked === true,
    averageScore: typeof value.averageScore === 'number' ? value.averageScore : null,
    highestScore: typeof value.highestScore === 'number' ? value.highestScore : null,
  };
}

function parseScore(value: unknown): GameweekScore | null {
  if (!isRecord(value) || typeof value.gameweek !== 'number') return null;
  return {
    gameweek: value.gameweek,
    points: toNumber(value.points),
    transferCost: toNumber(value.transferCost),
    benchPoints: toNumber(value.benchPoints),
    chip: typeof value.chip === 'string' ? value.chip : null,
    ...(typeof value.teamValue === 'number' ? { teamValue: value.teamValue } : {}),
    ...(typeof value.bank === 'number' ? { bank: value.bank } : {}),
  };
}

function parseSnapshot(value: unknown): MonthSnapshot | null {
  if (!isRecord(value)) return null;
  const scores: Record<number, GameweekScore[]> = {};
  if (isRecord(value.scores)) {
    for (const [entryId, list] of Object.entries(value.scores)) {
      if (!Array.isArray(list)) continue;
      scores[Number(entryId)] = list.map(parseScore).filter((s): s is GameweekScore => s !== null);
    }
  }
  const rules = isRecord(value.rules) ? value.rules : {};
  return {
    finalizedAt: typeof value.finalizedAt === 'string' ? value.finalizedAt : '',
    ...(typeof value.leagueName === 'string' && value.leagueName
      ? { leagueName: value.leagueName }
      : {}),
    gameweeks: Array.isArray(value.gameweeks)
      ? value.gameweeks.map(parseGameweek).filter((g): g is Gameweek => g !== null)
      : [],
    scores,
    rules: {
      entryFee: toNumber(rules.entryFee),
      monthPoolShare: toNumber(rules.monthPoolShare),
      prizeSplit: Array.isArray(rules.prizeSplit)
        ? rules.prizeSplit.filter((n): n is number => typeof n === 'number')
        : [],
      // Months finalized before the Bench Boost rule have no flag: they keep FPL's bench points.
      ...(rules.zeroBenchOnBenchBoost === true ? { zeroBenchOnBenchBoost: true } : {}),
    },
  };
}

interface TimestampLike {
  toDate: () => Date;
}

function isTimestampLike(value: unknown): value is TimestampLike {
  return isRecord(value) && typeof value.toDate === 'function';
}

export function parseMonthDoc(monthKey: MonthKey, data: unknown): MonthDoc | null {
  if (!isRecord(data)) return null;
  const snapshot = data.status === 'finalized' ? parseSnapshot(data.snapshot) : null;
  const participants = Array.isArray(data.participants)
    ? data.participants.map(parseParticipant).filter((p): p is Participant => p !== null)
    : [];
  const rawPenaltyFree = isRecord(data.penaltyFree) ? data.penaltyFree : {};
  return {
    monthKey,
    leagueId: toNumber(data.leagueId),
    participants,
    penaltyFree: cleanPenaltyFree(rawPenaltyFree as Record<number, number>, participants),
    status: snapshot ? 'finalized' : 'open',
    snapshot,
    updatedBy: typeof data.updatedBy === 'string' ? data.updatedBy : null,
    updatedAt: isTimestampLike(data.updatedAt) ? data.updatedAt.toDate() : null,
  };
}

/**
 * Months that are complete (every gameweek final) but still open. They must be finalized before
 * FPL resets for the next season, after which their scores can no longer be recalculated.
 */
export function monthsAwaitingFinalization(
  docs: readonly MonthDoc[],
  seasonMonths: readonly LeagueMonth[],
  gameweeks: readonly Gameweek[],
): MonthKey[] {
  const byId = new Map(gameweeks.map((gw) => [gw.id, gw]));
  return docs
    .filter((doc) => doc.status === 'open' && doc.participants.length > 0)
    .filter((doc) => {
      const month = seasonMonths.find((m) => m.key === doc.monthKey);
      if (!month || month.gameweekIds.length === 0) return false;
      return month.gameweekIds.every((id) => {
        const gw = byId.get(id);
        return gw !== undefined && gameweekResultState(gw) === 'final';
      });
    })
    .map((doc) => doc.monthKey)
    .sort();
}
