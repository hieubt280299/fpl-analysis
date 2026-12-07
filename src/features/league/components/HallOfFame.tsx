import { formatMonthLabel, monthPodium, type ParticipantMonthRow } from '@/domain/league';
import { Card, cn } from '@/components/ui';
import type { SeasonMonth } from '../hooks/useSeasonView';
import { ResultStateBadge } from './ResultStateBadge';

function Names({ rows }: { rows: ParticipantMonthRow[] }) {
  if (rows.length === 0) return <span className="text-slate-300">–</span>;
  return (
    <>
      {rows.map((r, i) => (
        <span key={r.participant.entryId}>
          {i > 0 && ', '}
          <span className="font-medium text-slate-900">{r.participant.playerName}</span>
          <span className="ml-1 text-xs text-slate-500 tabular-nums">{r.month.points} pts</span>
        </span>
      ))}
    </>
  );
}

/**
 * Every month's winner and runner-up with their month points, newest first (earlier seasons from
 * finalized months). No prize amounts: those are in the season and month tables.
 */
export function HallOfFame({ months }: { months: readonly SeasonMonth[] }) {
  const podiums = months.flatMap((m) => {
    const podium = monthPodium(m.standings);
    return podium ? [{ month: m, podium }] : [];
  });

  return (
    <Card
      title="Hall of fame"
      collapsible={{ id: 'season-hall-of-fame' }}
      info="Month winners and runners-up with their month points (after hits). Earlier seasons show finalized months only."
      flush
    >
      {podiums.length === 0 ? (
        <p className="p-4 text-sm text-slate-500">No month has a winner yet.</p>
      ) : (
        <ul className="divide-y divide-slate-100">
          {podiums.map(({ month, podium }) => (
            <li
              key={month.monthKey}
              className={cn('grid gap-1 px-3 py-2.5 text-sm sm:grid-cols-[9rem_1fr_1fr] sm:px-4')}
            >
              <div className="flex items-center gap-2">
                <span className="font-semibold text-slate-900">
                  {formatMonthLabel(month.monthKey)}
                </span>
                {podium.state !== 'final' && <ResultStateBadge state={podium.state} />}
              </div>
              <div>
                <span className="mr-1" aria-label="Winner">
                  🏆
                </span>
                <Names rows={podium.winners} />
              </div>
              <div>
                <span className="mr-1 text-slate-400" aria-label="Runner-up">
                  2nd
                </span>
                <Names rows={podium.runnersUp} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
