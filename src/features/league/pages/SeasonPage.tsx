import { Link } from 'react-router';
import {
  ErrorState,
  LoadingState,
  PageHeader,
  RefreshPointsButton,
  StaleDataNotice,
} from '@/components/ui';
import { HallOfFame } from '../components/HallOfFame';
import { SeasonRaceChart } from '../components/SeasonRaceChart';
import { SeasonTable } from '../components/SeasonTable';
import { useSeasonView } from '../hooks/useSeasonView';

/** Route `/league/season` — gold won and paid this season, season points vs FPL average and the Hall of fame. */
export function SeasonPage() {
  const view = useSeasonView();
  const title = `${view.leagueName ?? 'Mini-league'} · ${view.seasonLabel ? `Season ${view.seasonLabel}` : 'Season'}`;

  const header = (
    <PageHeader
      title={title}
      info="The whole season so far: every month’s prizes added up, how everyone’s FPL points compare, and every month’s winners."
      actions={
        <Link
          to="/league"
          className="inline-flex h-9 items-center rounded-md border border-slate-300 bg-surface px-3 text-xs font-medium text-slate-700 hover:bg-slate-50 sm:h-8"
        >
          ‹ Months
        </Link>
      }
    />
  );

  if (view.isPending) {
    return (
      <>
        {header}
        <LoadingState label="Loading the season…" />
      </>
    );
  }
  if (view.error) {
    return (
      <>
        {header}
        <ErrorState error={view.error} onRetry={view.refetch} />
      </>
    );
  }
  if (view.failedEntryIds.length > 0) {
    const names = view.failedEntryIds.map(view.playerName).join(', ');
    return (
      <>
        {header}
        <ErrorState
          title={`Could not load points for ${names}`}
          error={view.scoreErrors[0]}
          onRetry={view.refetch}
        />
      </>
    );
  }

  return (
    <>
      {header}
      <div className="space-y-6">
        <StaleDataNotice
          error={view.refreshError}
          updatedAt={view.updatedAt}
          onRetry={view.refetch}
          retrying={view.isFetching}
        />
        <div className="flex justify-end">
          <RefreshPointsButton
            refresh={view.refresh}
            isFetching={view.isFetching}
            updatedAt={view.updatedAt}
          />
        </div>
        <SeasonTable rows={view.table} />
        <SeasonRaceChart race={view.race} playerName={view.playerName} />
        <HallOfFame months={view.months} />
      </div>
    </>
  );
}
