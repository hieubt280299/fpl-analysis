import { useMemo } from 'react';
import {
  groupGameweeksByMonth,
  pickDefaultMonth,
  toMonthKey,
  type GameweekMonthOverrides,
  type MonthKey,
} from '@/domain/league';
import { seasonLabels } from '@/domain/shared/season';
import { DEFAULT_LEAGUE, useCalendarSettings, useLeagueSettings } from '@/features/settings';
import { splitQueryError, useSeasonData } from '@/lib/fpl/queries';
import { monthsAwaitingFinalization } from '../model';
import { useSavedMonths } from './useMonths';

export interface MonthOption {
  key: MonthKey;
  finalized: boolean;
  /** Belongs to the season currently served by the FPL API. */
  inSeason: boolean;
}

const NO_OVERRIDES: GameweekMonthOverrides = {};

/** Every month the picker can show: this season's months plus any saved month from Firestore. */
export function useMonthOptions() {
  const settings = useLeagueSettings();
  const season = useSeasonData();
  const saved = useSavedMonths();
  const calendar = useCalendarSettings();
  const timeZone = settings.data?.timeZone ?? DEFAULT_LEAGUE.timeZone;

  const firstDeadline = season.data?.gameweeks[0]?.deadline;
  const currentSeason = firstDeadline ? (seasonLabels(firstDeadline)?.current ?? null) : null;
  // Admin GW moves only apply to the season they were made for (GW ids repeat every season).
  const overrides =
    calendar.data && currentSeason !== null && calendar.data.season === currentSeason
      ? calendar.data.gameweekMonths
      : NO_OVERRIDES;

  const seasonMonths = useMemo(
    () => (season.data ? groupGameweeksByMonth(season.data.gameweeks, timeZone, overrides) : []),
    [season.data, timeZone, overrides],
  );
  /** Each gameweek's month by deadline alone (before admin moves). */
  const automaticMonths = useMemo(
    () =>
      new Map(
        (season.data?.gameweeks ?? []).map((gw) => [gw.id, toMonthKey(gw.deadline, timeZone)]),
      ),
    [season.data, timeZone],
  );
  const finalizedMonths = useMemo(
    () =>
      new Set((saved.data ?? []).filter((d) => d.status === 'finalized').map((d) => d.monthKey)),
    [saved.data],
  );

  const options = useMemo<MonthOption[]>(() => {
    const byKey = new Map<MonthKey, MonthOption>();
    for (const m of seasonMonths)
      byKey.set(m.key, { key: m.key, finalized: false, inSeason: true });
    for (const doc of saved.data ?? []) {
      byKey.set(doc.monthKey, {
        key: doc.monthKey,
        finalized: doc.status === 'finalized',
        inSeason: byKey.get(doc.monthKey)?.inSeason ?? false,
      });
    }
    return [...byKey.values()].sort((a, b) => a.key.localeCompare(b.key));
  }, [seasonMonths, saved.data]);

  const awaitingFinalization = useMemo(
    () =>
      season.data
        ? monthsAwaitingFinalization(saved.data ?? [], seasonMonths, season.data.gameweeks)
        : [],
    [saved.data, seasonMonths, season.data],
  );
  const seasonComplete =
    season.data?.gameweeks.length !== undefined &&
    season.data.gameweeks.length > 0 &&
    season.data.gameweeks.every((gw) => gw.status === 'finished');

  const defaultMonthKey = useMemo(
    () =>
      (season.data && pickDefaultMonth(seasonMonths, season.data.gameweeks)) ??
      options[options.length - 1]?.key,
    [season.data, seasonMonths, options],
  );

  return {
    options,
    seasonMonths,
    automaticMonths,
    overrides,
    finalizedMonths,
    currentSeason,
    defaultMonthKey,
    timeZone,
    leagueId: settings.data?.leagueId ?? DEFAULT_LEAGUE.leagueId,
    season,
    awaitingFinalization,
    seasonComplete,
    isPending: settings.isPending || season.isPending || calendar.isPending,
    error:
      splitQueryError(settings).blocking ??
      splitQueryError(season).blocking ??
      splitQueryError(calendar).blocking,
    /** FPL could not be refreshed; cached season data is shown instead. */
    refreshError: splitQueryError(season).refresh,
    refetch: () => {
      void settings.refetch();
      void season.refetch();
      void calendar.refetch();
    },
  };
}
