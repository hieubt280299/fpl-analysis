import { useCallback, useMemo } from 'react';
import {
  BETWEEN_MATCHES_REFRESH_INTERVAL_MS,
  LEAGUE_RULES,
  LIVE_REFRESH_INTERVAL_MS,
} from '@/config/league';
import { hasLiveMatch } from '@/domain/fdr';
import { currentGameweek } from '@/domain/gameweek';
import {
  computeMonthStandings,
  teamValueAt,
  usedChips,
  type Gameweek,
  type MonthKey,
  type Participant,
  type PrizeRules,
  type TeamValue,
  type UsedChip,
} from '@/domain/league';
import { useEventStatus, useFixtures, useLeagueMembers, useSeasonData } from '@/lib/fpl/queries';
import { useNow } from '@/utils/useNow';
import type { MonthSnapshot } from '../model';
import { useLiveScores } from './useLiveScores';
import { useMonthOptions } from './useMonthOptions';
import { useMonthDoc } from './useMonths';

/** Shown under a player's name: chips played (current set) and team value. Display only. */
export interface SquadInfo {
  chips: UsedChip[];
  teamValue: TeamValue | null;
}

/** The GW being played in this month, and players left per entry (captain ×2, TC ×3). */
export interface LiveGameweekInfo {
  id: number;
  byEntry: ReadonlyMap<number, number>;
  average: number | null;
}

/**
 * Automatic refresh of the month page: 'match' every 90 s while a match of the month is on,
 * 'between' every 10 min while a GW of the month is live but no match is on, else none.
 */
export type AutoRefresh = 'match' | 'between' | null;

const NO_GAMEWEEKS: Gameweek[] = [];
const NO_PARTICIPANTS: Participant[] = [];
const NO_IDS: number[] = [];
const NO_ALLOWANCES: Record<number, number> = {};

/** Rules for months that are not finalized (finalized months use the rules in their snapshot). */
export const CURRENT_RULES: PrizeRules = {
  entryFee: LEAGUE_RULES.entryFee,
  monthPoolShare: LEAGUE_RULES.monthPoolShare,
  prizeSplit: [...LEAGUE_RULES.prizeSplit],
  zeroBenchOnBenchBoost: LEAGUE_RULES.zeroBenchOnBenchBoost,
};

/** Everything the month page needs: saved participants, live or frozen scores, and standings. */
export function useMonthView(monthKey: MonthKey) {
  const monthOptions = useMonthOptions();
  const monthDoc = useMonthDoc(monthKey);
  const { season, seasonMonths } = monthOptions;

  const doc = monthDoc.data ?? null;
  const snapshot = doc?.snapshot ?? null;
  const participants = doc?.participants ?? NO_PARTICIPANTS;
  const penaltyFree = doc?.penaltyFree ?? NO_ALLOWANCES;

  const gameweeks = useMemo(() => {
    if (snapshot) return snapshot.gameweeks;
    const month = seasonMonths.find((m) => m.key === monthKey);
    if (!season.data || !month) return NO_GAMEWEEKS;
    return season.data.gameweeks.filter((gw) => month.gameweekIds.includes(gw.id));
  }, [snapshot, seasonMonths, season.data, monthKey]);

  const anyStarted = gameweeks.some((gw) => gw.status !== 'upcoming');
  const needsLiveScores = !snapshot && participants.length > 0 && anyStarted;
  // Months of this season that need no live scores (finalized, or not started yet) still load
  // FPL's histories, only for the chips and team value under each name (a snapshot holds the
  // month's own GWs only). Errors are ignored there.
  const inSeason = monthOptions.options.find((o) => o.key === monthKey)?.inSeason ?? false;
  const loadHistories = needsLiveScores || (inSeason && participants.length > 0);
  const entryIds = useMemo(
    () => (loadHistories ? participants.map((p) => p.entryId) : NO_IDS),
    [loadHistories, participants],
  );

  // Refresh rhythm: every 90 s while a match of the month is on, every 10 min while one of its GWs
  // is live between matches (bonus, FPL updates), else never. Kickoff times are known in advance,
  // so a 30 s clock notices a match starting without polling anything.
  const now = useNow(30_000);
  const monthGameweekIds = useMemo(() => gameweeks.map((gw) => gw.id), [gameweeks]);
  const fixturesQuery = useFixtures();
  const matchLive =
    needsLiveScores && hasLiveMatch(fixturesQuery.data ?? [], monthGameweekIds, now);
  const gameweekLive = needsLiveScores && gameweeks.some((gw) => gw.status === 'live');
  const autoRefresh: AutoRefresh = matchLive ? 'match' : gameweekLive ? 'between' : null;
  const liveInterval =
    autoRefresh === 'match'
      ? LIVE_REFRESH_INTERVAL_MS
      : autoRefresh === 'between'
        ? BETWEEN_MATCHES_REFRESH_INTERVAL_MS
        : false;
  // Keep fixtures fresh too (we notice when the last match finishes), and the GW list while a GW
  // is live (we notice when FPL marks it finished, which stops the polling).
  useFixtures(liveInterval);
  useSeasonData(gameweekLive ? BETWEEN_MATCHES_REFRESH_INTERVAL_MS : false);
  const eventStatus = useEventStatus();

  // The league's real name from FPL (same standings call the players list uses, so it is shared
  // and cached). Finalized months keep the name they were saved with.
  const savedLeagueName = snapshot?.leagueName ?? null;
  // Its points are also our live source: FPL's entry histories say 0 until a GW is processed.
  const league = useLeagueMembers(
    doc?.leagueId || monthOptions.leagueId,
    !savedLeagueName,
    liveInterval,
  );
  const leagueName = savedLeagueName ?? league.data?.leagueName ?? null;

  // The standings' GW points belong to FPL's current GW: the latest one whose deadline passed.
  // While it is being played and belongs to this month, its points come from the picks (L17).
  const currentGw = season.data ? currentGameweek(season.data.gameweeks) : undefined;
  const liveGameweekId =
    needsLiveScores && currentGw?.status === 'live' && monthGameweekIds.includes(currentGw.id)
      ? currentGw.id
      : undefined;
  const live = useLiveScores({
    entryIds,
    enabled: loadHistories,
    currentGameweekId: currentGw?.id,
    liveGameweekId,
    leagueMembers: league.data?.members,
    refetchInterval: liveInterval,
  });
  const { histories, liveLineups } = live;
  const liveScores = live.scores;

  const scores = snapshot ? snapshot.scores : liveScores;
  const rules = snapshot?.rules ?? CURRENT_RULES;

  const standings = useMemo(
    () => computeMonthStandings({ gameweeks, participants, scores, rules, penaltyFree }),
    [gameweeks, participants, scores, rules, penaltyFree],
  );

  const squads = useMemo(() => {
    const result: Record<number, SquadInfo> = {};
    for (const p of participants) {
      // FPL's full history knows earlier chips; a snapshot alone only knows the month's GWs.
      const list = liveScores[p.entryId] ?? scores[p.entryId] ?? [];
      result[p.entryId] = {
        chips: usedChips(list, monthGameweekIds),
        teamValue: teamValueAt(list, monthGameweekIds),
      };
    }
    return result;
  }, [participants, liveScores, scores, monthGameweekIds]);

  const scoresComplete =
    !needsLiveScores || (!histories.isPending && histories.failedEntryIds.length === 0);
  // Never freeze results from cached data while FPL can't be reached.
  const refreshError =
    monthOptions.refreshError ??
    (snapshot ? null : (histories.refreshError ?? liveLineups.refreshError));
  const historiesUpdatedAt = needsLiveScores ? (histories.oldestUpdatedAt ?? 0) : 0;
  const updatedTimes = [season.dataUpdatedAt, historiesUpdatedAt].filter((t) => t > 0);
  const pointsTimes = [historiesUpdatedAt, league.dataUpdatedAt, liveLineups.updatedAt ?? 0].filter(
    (t) => t > 0,
  );
  const pointsUpdatedAt = pointsTimes.length ? new Date(Math.min(...pointsTimes)) : null;
  const { refresh: refreshScores } = live;
  const { refetch: refetchLeague } = league;
  const refreshPoints = useCallback(async () => {
    const [scoresOk, standings] = await Promise.all([refreshScores(), refetchLeague()]);
    return scoresOk && !standings.isError;
  }, [refreshScores, refetchLeague]);

  const canFinalize =
    doc !== null &&
    !snapshot &&
    participants.length > 0 &&
    gameweeks.length > 0 &&
    standings.monthState === 'final' &&
    scoresComplete &&
    refreshError === null;

  const buildSnapshot = useCallback((): MonthSnapshot => {
    const gameweekIds = new Set(gameweeks.map((gw) => gw.id));
    return {
      finalizedAt: new Date().toISOString(),
      gameweeks,
      scores: Object.fromEntries(
        participants.map((p) => [
          p.entryId,
          (scores[p.entryId] ?? []).filter((s) => gameweekIds.has(s.gameweek)),
        ]),
      ),
      rules,
      ...(leagueName ? { leagueName } : {}),
    };
  }, [gameweeks, participants, scores, rules, leagueName]);

  // A finalized month renders from its snapshot, so FPL being unavailable must not block it.
  const blockingError = monthOptions.error ?? monthDoc.error;

  return {
    ...monthOptions,
    isPending: monthOptions.isPending || monthDoc.isPending,
    error: snapshot ? (monthDoc.error ?? null) : blockingError,
    refetch: () => {
      monthOptions.refetch();
      void monthDoc.refetch();
    },
    monthDoc: doc,
    isFinalized: snapshot !== null,
    /** The FPL league's name (e.g. "FPLừa 26/27"); null while loading or if FPL is unreachable. */
    leagueName,
    eventStatus: eventStatus.data ?? null,
    refreshError,
    /** When the oldest FPL data on screen was fetched. */
    dataUpdatedAt: updatedTimes.length ? new Date(Math.min(...updatedTimes)) : null,
    gameweeks,
    participants,
    standings,
    /** Chips and team value per entry id, for the points table. */
    squads,
    /** The GW being played (its points are live), and players left per entry in it. */
    liveGameweek: (liveGameweekId === undefined
      ? null
      : { id: liveGameweekId, ...live.playersLeft }) satisfies LiveGameweekInfo | null,
    scores: {
      needed: needsLiveScores,
      /** Automatic refresh in use (see AutoRefresh). */
      autoRefresh,
      isPending: needsLiveScores && histories.isPending,
      isFetching: needsLiveScores && (histories.isFetching || liveLineups.isFetching),
      failedEntryIds: needsLiveScores ? histories.failedEntryIds : NO_IDS,
      errors: needsLiveScores ? histories.errors : [],
      refetch: histories.refetch,
      /** When the points on screen were fetched (oldest of histories, standings and live data). */
      updatedAt: pointsUpdatedAt,
      /** Refreshes histories, live points and standings; true when everything loaded. */
      refresh: refreshPoints,
    },
    canFinalize,
    buildSnapshot,
  };
}

export type MonthView = ReturnType<typeof useMonthView>;
