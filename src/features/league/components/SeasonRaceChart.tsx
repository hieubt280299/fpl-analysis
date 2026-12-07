import type { SeasonRace } from '@/domain/league';
import { Card, LineChart, type ChartSeries } from '@/components/ui';

function formatGap(value: number): string {
  const rounded = Math.round(value);
  if (rounded === 0) return '0';
  return `${rounded > 0 ? '+' : '−'}${Math.abs(rounded)}`;
}

/**
 * "Season points vs FPL average" (the season race): every player's FPL total (after hits) above
 * or below FPL's average manager after each GW, so players behind in the league still see when
 * they beat most of FPL. Tap a name to highlight it.
 */
export function SeasonRaceChart({
  race,
  playerName,
}: {
  race: SeasonRace;
  playerName: (entryId: number) => string;
}) {
  const { gameweekIds } = race;
  if (race.series.length === 0 || gameweekIds.length < 2) return null;
  const series: ChartSeries[] = race.series.map((r) => ({
    id: r.entryId,
    label: playerName(r.entryId),
    values: r.values,
  }));

  return (
    <Card
      title="Season points vs FPL average"
      collapsible={{ id: 'season-points-vs-fpl' }}
      info={
        <ul className="list-disc space-y-0.5 pl-4">
          <li>
            Each player’s FPL points this season (after hits) against the FPL average: 0 = the
            average FPL manager, +50 = 50 points better. Points only, not prizes.
          </li>
          <li>Above 0 = better than most FPL managers, even when behind in our league.</li>
          <li>Everyone who played at least one month this season is shown.</li>
          <li>A GW shows once FPL has its average score.</li>
          <li>Tap a name to highlight it. Tap the chart (or use the arrow keys) to read a GW.</li>
        </ul>
      }
    >
      <LineChart
        xLabels={gameweekIds.map((id) => `GW${id}`)}
        series={series}
        variant="value"
        formatValue={formatGap}
        valueLabel="Season points above or below the FPL average after each GW"
      />
    </Card>
  );
}
