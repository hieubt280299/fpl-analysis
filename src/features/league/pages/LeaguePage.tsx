import { Link, Navigate, useParams } from 'react-router';
import { isMonthKey } from '@/domain/league';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui';
import { useMonthOptions } from '../hooks/useMonthOptions';
import { MonthPage } from './MonthPage';

/** Route `/league/:monthKey?` — redirects to the current month when none is given. */
export function LeaguePage() {
  const { monthKey } = useParams();

  if (!monthKey) return <RedirectToDefaultMonth />;
  if (!isMonthKey(monthKey)) {
    return (
      <EmptyState
        title="Unknown month"
        action={
          <Link to="/league" className="text-sm font-medium text-accent hover:underline">
            Go to the current month
          </Link>
        }
      >
        Months look like <code>/league/2026-11</code>.
      </EmptyState>
    );
  }
  // Keyed so local UI state (e.g. the participants editor) resets when the month changes.
  return <MonthPage key={monthKey} monthKey={monthKey} />;
}

function RedirectToDefaultMonth() {
  const { defaultMonthKey, isPending, error, refetch } = useMonthOptions();
  if (defaultMonthKey) return <Navigate to={`/league/${defaultMonthKey}`} replace />;
  if (isPending) return <LoadingState />;
  if (error) return <ErrorState error={error} onRetry={refetch} />;
  return (
    <EmptyState title="No gameweeks found">
      FPL has not published this season’s schedule yet.
    </EmptyState>
  );
}
