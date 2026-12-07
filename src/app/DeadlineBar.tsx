import { nextDeadline } from '@/domain/gameweek';
import { seasonLabels } from '@/domain/shared/season';
import { cn } from '@/components/ui';
import { DEFAULT_LEAGUE, useLeagueSettings } from '@/features/settings';
import { useSeasonData } from '@/lib/fpl/queries';
import { downloadTextFile } from '@/utils/download';
import { formatCountdown, formatDateTime } from '@/utils/format';
import { buildDeadlinesCalendar } from '@/utils/ics';
import { useNow } from '@/utils/useNow';

/** Under this much time left the bar turns red. */
const URGENT_MS = 2 * 60 * 60_000;

/**
 * A slim bar under the header on every page: the next GW deadline, a countdown (red in the last
 * two hours) and "Add to calendar" (an .ics file with every deadline still to come, each with a
 * reminder two hours before). Hidden before FPL data loads and after the last deadline.
 */
export function DeadlineBar() {
  const season = useSeasonData();
  const settings = useLeagueSettings();
  const now = useNow(30_000);
  const gameweeks = season.data?.gameweeks;
  const next = gameweeks ? nextDeadline(gameweeks, now) : undefined;
  if (!gameweeks || !next) return null;

  const timeZone = settings.data?.timeZone ?? DEFAULT_LEAGUE.timeZone;
  const left = Date.parse(next.deadline) - now;
  const countdown = formatCountdown(left);
  const urgent = left < URGENT_MS;
  const seasonLabel = (gameweeks[0] && seasonLabels(gameweeks[0].deadline)?.current) ?? 'FPL';

  const addToCalendar = () => {
    const ics = buildDeadlinesCalendar(
      gameweeks.map((gw) => ({ gameweek: gw.id, deadline: gw.deadline })),
      { now: Date.now(), season: seasonLabel },
    );
    downloadTextFile(
      `fpl-deadlines-${seasonLabel.replace('/', '-')}.ics`,
      ics,
      'text/calendar;charset=utf-8',
    );
  };

  return (
    <div
      className={cn(
        'border-b',
        urgent ? 'border-red-200 bg-red-50 text-red-800' : 'border-slate-200 bg-surface',
      )}
    >
      <div className="safe-x mx-auto flex max-w-6xl items-center gap-x-3 py-1.5 text-xs">
        <p className="min-w-0 flex-1 truncate">
          <span className={cn('font-semibold', !urgent && 'text-slate-900')}>
            GW{next.id} deadline
          </span>{' '}
          <span className={urgent ? undefined : 'text-slate-600'}>
            {formatDateTime(next.deadline, timeZone)}
          </span>
          {countdown && (
            <span className={cn('ml-1.5 font-semibold tabular-nums', !urgent && 'text-accent')}>
              · in {countdown}
            </span>
          )}
        </p>
        <button
          type="button"
          onClick={addToCalendar}
          className={cn(
            'inline-flex min-h-8 shrink-0 items-center gap-1 rounded px-1.5 font-medium hover:underline',
            urgent ? 'text-red-800' : 'text-accent',
          )}
          title="Download every deadline still to come, with a reminder 2 hours before"
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
            className="h-4 w-4"
            aria-hidden
          >
            <rect x="3" y="5" width="18" height="16" rx="2" />
            <path d="M16 3v4M8 3v4M3 10h18M12 14v4M10 16h4" />
          </svg>
          <span className="hidden sm:inline">Add to calendar</span>
          <span className="sm:hidden">Calendar</span>
        </button>
      </div>
    </div>
  );
}
