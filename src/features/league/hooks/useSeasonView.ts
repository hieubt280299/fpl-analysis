import { useMemo } from 'react';
import { currentGameweek } from '@/domain/gameweek';
import {
  computeMonthStandings,
  seasonRace,
  seasonTable,
  type Gameweek,
  type MonthKey,
  type MonthStandings,
  type SeasonRace,
} from '@/domain/league';
import { seasonLabels } from '@/domain/shared/season';
import { useLeagueMembers } from '@/lib/fpl/queries';
import type { MonthDoc } from '../model';
import { useLiveScores } from './useLiveScores';
import { useMonthOptions } from './useMonthOptions';
import { CURRENT_RULES } from './useMonthView';
import { useSavedMonths } from './useMonths';

/** A month with results, for the Hall of fame and the season table. */
export interface SeasonMonth {
  monthKey: MonthKey;
  standings: MonthStandings;
  /** Belongs to the season the FPL API serves now (counts in the season table). */
  inSeason: boolean;
}

const NO_DOCS: MonthDoc[] = [];
const NO_GAMEWEEKS: Gameweek[] = [];

/**
 * The season page: every saved month's standings (finalized ones from their snapshot, open ones
 * from FPL with the live GW worked out like the month page), the season money table, and the
 * season race (against FPL's average) of everyone who played a month this season. No automatic
 * refresh.
 */
export function useSeasonView() {
  const options = useMonthOptions();
  const saved = useSavedMonths();
  const { season, seasonMonths } = options;
  const docs = saved.data ?? NO_DOCS;
  const gameweeks = season.data?.gameweeks ?? NO_GAMEWEEKS;
  const seasonKeys = useMemo(() => new Set(seasonMonths.map((m) => m.key)), [seasonMonths]);

  // Everyone picked for a month of this season (latest name wins), for FPL histories and the race.
  const players = useMemo(() => {
    const byId = new Map<number, string>();
    for (const doc of [...docs].sort((a, b) => a.monthKey.localeCompare(b.monthKey))) {
      if (!seasonKeys.has(doc.monthKey)) continue;
      for (const p of doc.participants) byId.set(p.entryId, p.playerName);
    }
    return byId;
  }, [docs, seasonKeys]);
  const entryIds = useMemo(() => [...players.keys()].sort((a, b) => a - b), [players]);

  const currentGw = currentGameweek(gameweeks);
  const league = useLeagueMembers(options.leagueId);
  const live = useLiveScores({
    entryIds,
    enabled: entryIds.length > 0,
    currentGameweekId: currentGw?.id,
    liveGameweekId: currentGw?.status === 'live' && entryIds.length > 0 ? currentGw.id : undefined,
    leagueMembers: league.data?.members,
    refetchInterval: false,
  });
  const scores = live.scores;

  const months = useMemo<SeasonMonth[]>(() => {
    const result: SeasonMonth[] = [];
    for (const doc of docs) {
      if (doc.participants.length === 0) continue;
      const inSeason = seasonKeys.has(doc.monthKey);
      if (doc.snapshot) {
        const { gameweeks: gws, scores: frozen, rules } = doc.snapshot;
        result.push({
          monthKey: doc.monthKey,
          inSeason,
          standings: computeMonthStandings({
            gameweeks: gws,
            participants: doc.participants,
            scores: frozen,
            rules,
            penaltyFree: doc.penaltyFree,
          }),
        });
      } else if (inSeason) {
        const ids = seasonMonths.find((m) => m.key === doc.monthKey)?.gameweekIds ?? [];
        result.push({
          monthKey: doc.monthKey,
          inSeason,
          standings: computeMonthStandings({
            gameweeks: gameweeks.filter((gw) => ids.includes(gw.id)),
            participants: doc.participants,
            scores,
            rules: CURRENT_RULES,
            penaltyFree: doc.penaltyFree,
          }),
        });
      }
      // Open months of an earlier season can't be worked out any more (FPL resets each summer).
    }
    return result.sort((a, b) => b.monthKey.localeCompare(a.monthKey));
  }, [docs, seasonKeys, seasonMonths, gameweeks, scores]);

  const table = useMemo(
    () =>
      seasonTable(
        months
          .filter((m) => m.inSeason)
          .map((m) => ({
            monthKey: m.monthKey,
            standings: m.standings,
            entryFee: m.standings.prizes.participantCount
              ? m.standings.prizes.pot / m.standings.prizes.participantCount
              : 0,
          })),
      ),
    [months],
  );

  const race = useMemo<SeasonRace>(
    () => seasonRace(scores, entryIds, gameweeks),
    [scores, entryIds, gameweeks],
  );

  const firstDeadline = gameweeks[0]?.deadline;
  const { histories } = live;
  return {
    leagueName: league.data?.leagueName ?? null,
    seasonLabel: firstDeadline ? (seasonLabels(firstDeadline)?.current ?? null) : null,
    timeZone: options.timeZone,
    months,
    table,
    race,
    playerName: (entryId: number) => players.get(entryId) ?? `Entry ${entryId}`,
    isPending: options.isPending || saved.isPending || (entryIds.length > 0 && histories.isPending),
    error: options.error ?? saved.error ?? null,
    failedEntryIds: histories.failedEntryIds,
    scoreErrors: histories.errors,
    refreshError: options.refreshError ?? histories.refreshError ?? live.liveLineups.refreshError,
    isFetching: histories.isFetching || live.liveLineups.isFetching || league.isFetching,
    updatedAt: histories.oldestUpdatedAt ? new Date(histories.oldestUpdatedAt) : null,
    refetch: () => {
      options.refetch();
      void saved.refetch();
      histories.refetch();
    },
    refresh: async () => {
      const [ok, standings] = await Promise.all([live.refresh(), league.refetch()]);
      return ok && !standings.isError;
    },
  };
}

export type SeasonView = ReturnType<typeof useSeasonView>;
