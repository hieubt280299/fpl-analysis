import { useCallback, useMemo } from 'react';
import { applyLiveScores, applyLiveStandings, type GameweekScore } from '@/domain/league';
import type { LeagueMember } from '@/lib/fpl/mappers';
import { useEntryHistories, type RefetchInterval } from '@/lib/fpl/queries';
import { useLiveGameweekScores } from './useLiveGameweekScores';

interface LiveScoresInput {
  entryIds: readonly number[];
  /** Load FPL's histories at all. */
  enabled: boolean;
  /** FPL's current GW: the league standings' GW points belong to it. */
  currentGameweekId: number | undefined;
  /** Work this GW's points out from the picks (L17). Pass it only while the GW is live. */
  liveGameweekId: number | undefined;
  /** FPL league standings (live `event_total`), the fallback for teams without live picks. */
  leagueMembers: readonly LeagueMember[] | undefined;
  refetchInterval: RefetchInterval;
}

/**
 * Every entry's FPL scores for the season, with the live GW worked out like the Current GW page:
 * FPL's entry histories (0 for a GW until FPL processes it) → league standings' live GW points
 * (`applyLiveStandings`) → live points from the picks with projected auto-subs (`applyLiveScores`).
 * Shared by the month page and the season page; the queries are shared too.
 */
export function useLiveScores({
  entryIds,
  enabled,
  currentGameweekId,
  liveGameweekId,
  leagueMembers,
  refetchInterval,
}: LiveScoresInput) {
  const histories = useEntryHistories(entryIds, enabled, refetchInterval);
  const liveLineups = useLiveGameweekScores(liveGameweekId, entryIds, refetchInterval);

  const scores = useMemo<Record<number, GameweekScore[]>>(() => {
    let result: Record<number, GameweekScore[]> = histories.scores;
    if (leagueMembers && currentGameweekId !== undefined) {
      const live = new Map(leagueMembers.map((m) => [m.entryId, m] as const));
      result = applyLiveStandings(result, currentGameweekId, live);
    }
    return liveLineups.scores.size ? applyLiveScores(result, liveLineups.scores) : result;
  }, [histories.scores, leagueMembers, currentGameweekId, liveLineups.scores]);

  const { refresh: refreshHistories } = histories;
  const { refresh: refreshLive } = liveLineups;
  /** Refetches histories and live points; resolves to true when everything loaded. */
  const refresh = useCallback(async () => {
    const [historiesOk, liveOk] = await Promise.all([refreshHistories(), refreshLive()]);
    return historiesOk && liveOk;
  }, [refreshHistories, refreshLive]);

  return {
    scores,
    histories,
    liveLineups,
    /** Players left per entry in the live GW (empty when no GW is live). */
    playersLeft: liveLineups.playersLeft,
    refresh,
  };
}
