import { SQUAD_CHIPS, type TransferSummary } from '@/domain/gameweek';
import { ChipBadge, cn } from '@/components/ui';
import { chipLabel } from '@/utils/format';
import type { Lookups } from '../hooks/useGameweekView';
import { formatSignedPoints, playerLabel } from '../utils/labels';
import { PlayerName } from './PlayerName';

function Points({ value, muted = false }: { value: number; muted?: boolean }) {
  return (
    <span
      className={cn(
        'text-right tabular-nums',
        muted ? 'text-slate-500' : 'font-semibold text-slate-900',
      )}
    >
      {value}
    </span>
  );
}

/**
 * A manager's transfers this GW: player out → player in with their live points, the hit and the
 * points gained (in − out − hit). With Wildcard / Free Hit only the chip is shown.
 */
export function TransfersList({
  chip,
  summary,
  status,
  lookups,
}: {
  chip: string | null;
  summary: TransferSummary | undefined;
  status: 'loading' | 'failed' | 'ready';
  lookups: Lookups;
}) {
  const squadChip = chip !== null && SQUAD_CHIPS.includes(chip);
  const showTotal = !squadChip && summary && summary.rows.length > 0;

  let body;
  if (squadChip) {
    body = (
      <p className="flex items-center gap-1.5 text-xs text-slate-500">
        <ChipBadge chip={chip} />
        {chipLabel(chip).long} played
      </p>
    );
  } else if (!summary) {
    body = (
      <p className="text-xs text-slate-400">
        {status === 'failed' ? 'Could not load transfers' : 'Loading…'}
      </p>
    );
  } else if (summary.rows.length === 0) {
    body = <p className="text-xs text-slate-400">No transfers</p>;
  } else {
    body = (
      // One grid for all rows (rows use its columns via subgrid), sized to the names: the player in
      // gets his full name first; the struck-out player takes what's left and is cut if needed.
      <ul className="grid grid-cols-[minmax(0,1fr)_auto_auto_minmax(0,max-content)_auto] items-center gap-x-1.5 gap-y-1 text-sm">
        {summary.rows.map((row, index) => (
          <li
            key={`${index}-${row.playerOut}-${row.playerIn}`}
            className="col-span-5 grid grid-cols-subgrid items-center"
            title={`${playerLabel(row.playerOut, lookups)} ${row.outPoints} pts → ${playerLabel(row.playerIn, lookups)} ${row.inPoints} pts`}
          >
            <span className="min-w-0 truncate">
              <PlayerName
                playerId={row.playerOut}
                lookups={lookups}
                nameClassName="text-slate-500 line-through"
              />
            </span>
            <Points value={row.outPoints} muted />
            <span className="text-slate-400" aria-label="replaced by">
              →
            </span>
            <span className="min-w-0 truncate">
              <PlayerName
                playerId={row.playerIn}
                lookups={lookups}
                nameClassName="text-slate-900"
              />
            </span>
            <Points value={row.inPoints} />
          </li>
        ))}
      </ul>
    );
  }

  return (
    // Separates the transfers from the differentials & threats above.
    <div className="border-t border-slate-200 pt-3">
      <div className="mb-1 flex items-baseline justify-between gap-2">
        <h4 className="text-[11px] font-semibold uppercase tracking-wide text-slate-600">
          Transfers
        </h4>
        {showTotal && (
          <span
            className="text-xs"
            title="Points of players in − players out − hit (live, no captain or bench)"
          >
            {summary.cost > 0 && <span className="mr-2 text-red-600">hit −{summary.cost}</span>}
            <span
              className={cn(
                'font-semibold tabular-nums',
                summary.difference > 0 && 'text-emerald-700',
                summary.difference < 0 && 'text-red-700',
                summary.difference === 0 && 'text-slate-500',
              )}
            >
              {formatSignedPoints(summary.difference)} pts
            </span>
          </span>
        )}
      </div>
      {body}
    </div>
  );
}
