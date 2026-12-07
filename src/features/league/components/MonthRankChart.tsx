import type { MonthStandings } from '@/domain/league';
import { Card, LineChart, type ChartSeries } from '@/components/ui';
import { ordinal } from '@/utils/format';

/**
 * "Month position by points" (above the Points table): each player's place in the month table
 * after every started GW (same ranking and tie-breakers as the table). Shown once two GWs of the
 * month have started.
 */
export function MonthRankChart({ standings }: { standings: MonthStandings }) {
  const started = standings.columns.filter((c) => c.state !== 'pending');
  if (started.length < 2 || standings.rows.length < 2) return null;

  const xLabels = started.map((c) => `GW${c.gameweek.id}`);
  const series: ChartSeries[] = standings.rows.map((row) => ({
    id: row.participant.entryId,
    label: row.participant.playerName,
    values: started.map(
      (c) => row.positions.find((p) => p.gameweek === c.gameweek.id)?.position ?? null,
    ),
  }));

  return (
    <Card
      title="Month position by points"
      collapsible={{ id: 'league-month-position' }}
      info={
        <ul className="list-disc space-y-0.5 pl-4">
          <li>
            Each player’s place in the month table after every GW (1st at the top), by month points
            after hits, like the Month column. Not by prizes.
          </li>
          <li>Tap a name to highlight it. Tap the chart (or use the arrow keys) to read a GW.</li>
          <li>Table: the same numbers as a table.</li>
        </ul>
      }
    >
      <LineChart
        xLabels={xLabels}
        series={series}
        variant="rank"
        formatValue={ordinal}
        valueLabel="Month position by points after each GW"
      />
    </Card>
  );
}
