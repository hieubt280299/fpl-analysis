import { useMemo, useState } from 'react';
import type { MonthStandings } from '@/domain/league';
import { Card, cn, SortHeader } from '@/components/ui';
import {
  DEFAULT_POINTS_SORT,
  nextPointsSort,
  sortPointsRows,
  type PointsSort,
  type PointsSortKey,
} from '../utils/order';
import type { LiveGameweekInfo, SquadInfo } from '../hooks/useMonthView';
import { placeClass, positionLabel } from '../utils/positions';
import { PositionMove, ReferenceRow, ScoreCell, TieBreakerNote } from './PointsTableCells';
import { SquadNote } from './SquadNote';

export function PointsTable({
  standings,
  penaltyFree,
  squads,
  liveGameweek,
}: {
  standings: MonthStandings;
  penaltyFree: Readonly<Record<number, number>>;
  /** Team value and chips played, by entry id. */
  squads: Readonly<Record<number, SquadInfo>>;
  /** The GW being played, with players left per entry; null when none is live. */
  liveGameweek: LiveGameweekInfo | null;
}) {
  const { columns, rows, monthState, penaltyFreeGameweek } = standings;
  const [sort, setSort] = useState<PointsSort>(DEFAULT_POINTS_SORT);
  const [showMoreInfo, setShowMoreInfo] = useState(false);
  const sortedRows = useMemo(() => sortPointsRows(rows, sort), [rows, sort]);
  const onSort = (key: PointsSortKey) => setSort(nextPointsSort(sort, key));
  // The arrow shows "highest first" as ▼.
  const header = {
    activeKey: sort.key,
    direction: sort.direction === 'desc' ? 'desc' : 'asc',
    onSort,
  } as const;

  const allowances = rows
    .filter((r) => (penaltyFree[r.participant.entryId] ?? 0) > 0)
    .map((r) => `${r.participant.playerName} ${penaltyFree[r.participant.entryId]}`);

  return (
    <Card
      title="Points"
      collapsible={{ id: 'league-points' }}
      info={
        <ul className="list-disc space-y-0.5 pl-4">
          <li>GW: FPL points before hits. The hit (−4) is shown under the score.</li>
          <li>Month: total points after hits.</li>
          <li>Live GW: points include expected auto-subs and bonus, like the Current GW page.</li>
          <li>Green = 1st, light green = 2nd. “=” means a shared place.</li>
          <li>▲2 / ▼1 next to the place: moved up or down since the GW before.</li>
          <li>
            “4 left” in a live GW: players still to play (captain ×2, Triple Captain ×3), with the
            average of all players.
          </li>
          <li>
            Same points? Fewer chips wins, then more bench points (Show more info). A Bench Boost GW
            counts 0 bench points.
          </li>
          <li>
            Show more info: team value and chips played under each name. BB1 = Bench Boost of the
            1st set (GW1–19), BB2 = 2nd set (GW20–38).
          </li>
        </ul>
      }
      description={
        allowances.length > 0 && penaltyFreeGameweek ? (
          <span className="text-emerald-700">
            Penalty-free points (GW{penaltyFreeGameweek}): {allowances.join(', ')}
          </span>
        ) : undefined
      }
      actions={
        <button
          type="button"
          className="text-xs text-slate-400 hover:text-slate-700 hover:underline"
          aria-pressed={showMoreInfo}
          onClick={() => setShowMoreInfo((v) => !v)}
        >
          {showMoreInfo ? 'Hide' : 'Show'} more info
        </button>
      }
      flush
    >
      <div className="overflow-x-auto">
        <table className="data-table">
          <thead>
            <tr>
              <th className="w-10 num">#</th>
              <th className="sticky left-0 z-10">Player</th>
              {columns.map(({ gameweek, state }) => (
                <SortHeader
                  key={gameweek.id}
                  {...header}
                  sortKey={gameweek.id}
                  disabled={state === 'pending'}
                >
                  GW{gameweek.id}
                  {state === 'provisional' && (
                    <span className="h-2 w-2 rounded-full bg-amber-300" title="Not final yet" />
                  )}
                </SortHeader>
              ))}
              <SortHeader {...header} sortKey="month" disabled={monthState === 'pending'}>
                Month
              </SortHeader>
            </tr>
          </thead>
          <tbody>
            {sortedRows.map((row) => (
              <tr key={row.participant.entryId}>
                <td className="num whitespace-nowrap text-slate-500">
                  {positionLabel(row.month.position, row.month.tieSize)}
                  <PositionMove change={row.month.positionChange} />
                </td>
                {/* Pinned so names stay visible while swiping across GW columns on a phone. */}
                <td className="sticky left-0 z-10 bg-inherit">
                  <a
                    href={`https://fantasy.premierleague.com/entry/${row.participant.entryId}/history`}
                    target="_blank"
                    rel="noreferrer"
                    className="block max-w-[8rem] truncate font-medium text-slate-900 hover:text-accent hover:underline sm:max-w-none"
                  >
                    {row.participant.playerName}
                  </a>
                  <div className="hidden text-xs text-slate-500 sm:block">
                    {row.participant.entryName}
                  </div>
                  {showMoreInfo && <SquadNote squad={squads[row.participant.entryId]} />}
                </td>
                {columns.map(({ gameweek }) => {
                  const left =
                    liveGameweek?.id === gameweek.id
                      ? liveGameweek.byEntry.get(row.participant.entryId)
                      : undefined;
                  return (
                    <ScoreCell
                      key={gameweek.id}
                      cell={row.gameweeks[gameweek.id]}
                      showMoreInfo={showMoreInfo}
                      playersLeft={
                        left === undefined
                          ? undefined
                          : { left, average: liveGameweek?.average ?? null }
                      }
                    />
                  );
                })}
                <td
                  className={cn('num text-base', placeClass(row.month.position))}
                  title="Month total after hits"
                >
                  {monthState === 'pending' ? (
                    <span className="text-slate-300">–</span>
                  ) : (
                    <>
                      {row.month.points}
                      {showMoreInfo && (
                        <TieBreakerNote bench={row.month.benchPoints} chips={row.month.chipsUsed} />
                      )}
                    </>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot className="text-xs font-normal text-slate-500">
            <ReferenceRow
              label="FPL average"
              columns={columns}
              value={(gw) => gw.averageScore}
              monthTotal
            />
            <ReferenceRow label="FPL highest" columns={columns} value={(gw) => gw.highestScore} />
          </tfoot>
        </table>
      </div>
    </Card>
  );
}
