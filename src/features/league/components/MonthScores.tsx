import { ErrorState, LoadingState, RefreshPointsButton } from '@/components/ui';
import type { AutoRefresh, MonthView } from '../hooks/useMonthView';
import { MonthRankChart } from './MonthRankChart';
import { PointsTable } from './PointsTable';
import { PrizesTable } from './PrizesTable';

/** "Live · auto-updates" during a match, "Auto-updates every 10 min" between matches. */
function AutoRefreshNote({ mode }: { mode: AutoRefresh }) {
  if (mode === 'match') {
    return (
      <span
        className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700"
        title="A match is on: points update by themselves every 90 seconds"
      >
        <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-500" />
        Live · auto-updates
      </span>
    );
  }
  if (mode === 'between') {
    return (
      <span
        className="text-xs text-slate-500"
        title="The GW is live but no match is on: points update every 10 minutes (bonus, FPL updates)"
      >
        Auto-updates every 10 min
      </span>
    );
  }
  return null;
}

/** Month position chart, points and prizes of a month, with their loading and error states. */
export function MonthScores({ view }: { view: MonthView }) {
  const { scores, standings } = view;

  if (scores.isPending) return <LoadingState label="Loading FPL points…" />;
  if (scores.failedEntryIds.length > 0) {
    const names = view.participants
      .filter((p) => scores.failedEntryIds.includes(p.entryId))
      .map((p) => p.playerName)
      .join(', ');
    return (
      <ErrorState
        title={`Could not load points for ${names}`}
        error={scores.errors[0]}
        onRetry={scores.refetch}
      />
    );
  }

  return (
    <>
      {scores.needed && (
        <div className="flex flex-wrap items-center justify-end gap-x-3 gap-y-1">
          <AutoRefreshNote mode={scores.autoRefresh} />
          <RefreshPointsButton
            refresh={scores.refresh}
            isFetching={scores.isFetching}
            updatedAt={scores.updatedAt}
          />
        </div>
      )}
      <MonthRankChart standings={standings} />
      <PointsTable
        standings={standings}
        penaltyFree={view.monthDoc?.penaltyFree ?? {}}
        squads={view.squads}
        liveGameweek={view.liveGameweek}
      />
      <PrizesTable standings={standings} />
    </>
  );
}
