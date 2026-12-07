import type { SeasonPlayerRow } from '@/domain/league';
import { Card, cn } from '@/components/ui';
import { formatAmount } from '@/utils/format';

function Gold({
  value,
  provisional,
  signed = false,
}: {
  value: number;
  provisional: boolean;
  signed?: boolean;
}) {
  const text = `${signed && value > 0 ? '+' : ''}${formatAmount(value)}`;
  return (
    <span
      className={cn(
        signed && value > 0 && 'text-emerald-700',
        signed && value < 0 && 'text-red-700',
        provisional && 'italic',
      )}
      title={provisional ? 'Not final yet' : undefined}
    >
      {signed && value < 0 ? text.replace('-', '−') : text}
    </span>
  );
}

/** Season money table: gold paid and won per player, best net first. */
export function SeasonTable({ rows }: { rows: readonly SeasonPlayerRow[] }) {
  return (
    <Card
      title="Gold this season"
      collapsible={{ id: 'season-gold' }}
      info={
        <ul className="list-disc space-y-0.5 pl-4">
          <li>Paid: entry fee of every month played (once its first GW has started).</li>
          <li>Won: GW and month prizes. Net = won − paid.</li>
          <li>
            GW and month wins and 2nd places are counted apart. Shared places count too. A month
            counts once its last GW starts.
          </li>
          <li>Italic = not final yet (a month is still being played).</li>
        </ul>
      }
      flush
    >
      {rows.length === 0 ? (
        <p className="p-4 text-sm text-slate-500">No month has started yet.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="data-table">
            <thead>
              <tr>
                <th className="w-10 num">#</th>
                <th className="sticky left-0 z-10">Player</th>
                <th className="num" title="Months played">
                  Months
                </th>
                <th className="num">Paid</th>
                <th className="num">Won</th>
                <th className="num">Net</th>
                <th className="num" title="GWs finished 1st">
                  GW wins
                </th>
                <th className="num" title="GWs finished 2nd">
                  GW 2nd
                </th>
                <th className="num" title="Months finished 1st">
                  Month wins
                </th>
                <th className="num" title="Months finished 2nd">
                  Month 2nd
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row, index) => {
                const provisional = row.state === 'provisional';
                return (
                  <tr key={row.participant.entryId}>
                    <td className="num text-slate-500">{index + 1}</td>
                    <td className="sticky left-0 z-10 max-w-[8rem] truncate bg-inherit font-medium sm:max-w-none">
                      {row.participant.playerName}
                    </td>
                    <td className="num">{row.monthsPlayed}</td>
                    <td className="num text-slate-500">{formatAmount(row.paid)}</td>
                    <td className="num">
                      <Gold value={row.won} provisional={provisional} />
                    </td>
                    <td className="num font-semibold">
                      <Gold value={row.net} provisional={provisional} signed />
                    </td>
                    <td className="num">
                      {row.gameweekWins || <span className="text-slate-300">–</span>}
                    </td>
                    <td className="num">
                      {row.gameweekRunnerUps || <span className="text-slate-300">–</span>}
                    </td>
                    <td className="num">
                      {row.monthWins || <span className="text-slate-300">–</span>}
                    </td>
                    <td className="num">
                      {row.monthRunnerUps || <span className="text-slate-300">–</span>}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}
