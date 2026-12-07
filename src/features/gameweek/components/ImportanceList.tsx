import { useState } from 'react';
import { IMPORTANCE_LIST_SIZE } from '@/config/gameweek';
import type { ImportanceItem, Lineup } from '@/domain/gameweek';
import { Badge, cn } from '@/components/ui';
import type { Lookups } from '../hooks/useGameweekView';
import { formatGap, formatSignedPoints, playerLabel } from '../utils/labels';
import { PlayerMatchStatus } from './PlayerMatchStatus';
import { PlayerName } from './PlayerName';

/** A manager's differentials or threats: top 3, plus players level with the 3rd behind "+N more". */
export function ImportanceList({
  title,
  tone,
  items,
  lineup,
  lookups,
  timeZone,
}: {
  title: string;
  tone: 'good' | 'bad';
  items: ImportanceItem[];
  lineup: Lineup;
  lookups: Lookups;
  timeZone: string;
}) {
  // The list may hold more than IMPORTANCE_LIST_SIZE players when several share the last place's
  // %. They are folded behind "+N more" (already ordered by live points within each %).
  const [expanded, setExpanded] = useState(false);
  const hidden = Math.max(0, items.length - IMPORTANCE_LIST_SIZE);
  const shown = expanded ? items : items.slice(0, IMPORTANCE_LIST_SIZE);
  return (
    <div>
      <h4
        className={cn(
          'mb-1 text-[11px] font-semibold uppercase tracking-wide',
          tone === 'good' ? 'text-emerald-700' : 'text-red-700',
        )}
      >
        {title}
      </h4>
      {items.length === 0 ? (
        <p className="text-xs text-slate-400">None</p>
      ) : (
        <ul className="space-y-1">
          {shown.map((item) => {
            const pick = lineup.picks.find((p) => p.playerId === item.playerId);
            return (
              <li
                key={item.playerId}
                className="flex items-center gap-2 text-sm"
                title={`${playerLabel(item.playerId, lookups)}: ${formatSignedPoints(item.swing)} pts against the average rival so far`}
              >
                <span className="min-w-0 flex-1 truncate">
                  <PlayerName playerId={item.playerId} lookups={lookups} />
                  {pick?.isCaptain && (
                    <Badge tone="info" className="ml-1">
                      {pick.multiplier === 3 ? 'TC' : 'C'}
                    </Badge>
                  )}
                </span>
                <PlayerMatchStatus
                  playerId={item.playerId}
                  lookups={lookups}
                  timeZone={timeZone}
                  className="shrink-0 text-right"
                />
                <span
                  className={cn(
                    'w-12 shrink-0 text-right text-xs tabular-nums',
                    tone === 'good' ? 'text-emerald-700' : 'text-red-700',
                  )}
                >
                  {formatGap(item.gap)}
                </span>
                <span className="w-12 shrink-0 text-right font-semibold tabular-nums">
                  {item.points}
                  <span className="ml-0.5 text-[11px] font-normal text-slate-400">pts</span>
                </span>
              </li>
            );
          })}
        </ul>
      )}
      {hidden > 0 && (
        <button
          type="button"
          className="mt-1 min-h-9 text-xs text-slate-500 hover:text-slate-800 hover:underline sm:min-h-0"
          aria-expanded={expanded}
          title="More players with the same % as the last one shown"
          onClick={() => setExpanded((v) => !v)}
        >
          {expanded ? 'Show less' : `+${hidden} more`}
        </button>
      )}
    </div>
  );
}
