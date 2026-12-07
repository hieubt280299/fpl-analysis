import type { ImportanceItem, Lineup, TransferSummary } from '@/domain/gameweek';
import type { Participant } from '@/domain/league';
import { ChipBadge } from '@/components/ui';
import type { Lookups } from '../hooks/useGameweekView';
import { ImportanceList } from './ImportanceList';
import { PlayersLeft } from './PlayersLeft';
import { TransfersList } from './TransfersList';

/** One manager in Team insights: live points, players left, differentials, threats, transfers. */
export function ManagerPanel({
  participant,
  lineup,
  points,
  rank,
  differentials,
  threats,
  transfers,
  transfersStatus,
  lookups,
  timeZone,
  playersLeft,
  averageLeft,
  onOpenTeam,
}: {
  participant: Participant;
  lineup: Lineup;
  points: number;
  /** Live position among the managers ("=2" when shared). */
  rank: string;
  differentials: ImportanceItem[];
  threats: ImportanceItem[];
  transfers: TransferSummary | undefined;
  transfersStatus: 'loading' | 'failed' | 'ready';
  lookups: Lookups;
  timeZone: string;
  /** Players still to play (captain ×2, TC ×3) and the teams' average. */
  playersLeft: number | undefined;
  averageLeft: number | null;
  onOpenTeam: () => void;
}) {
  return (
    <div className="space-y-3 rounded-md border border-slate-200 p-3">
      <div className="flex items-start justify-between gap-2">
        <button
          type="button"
          className="group min-w-0 rounded text-left"
          onClick={onOpenTeam}
          aria-label={`Show the team of ${participant.playerName}`}
        >
          <p className="flex items-center gap-1.5 font-semibold text-slate-900">
            <span className="text-xs font-normal text-slate-400">{rank}</span>
            <span className="truncate group-hover:underline">{participant.playerName}</span>
            {lineup.chip && <ChipBadge chip={lineup.chip} />}
          </p>
          <p className="truncate text-xs text-slate-500">
            {participant.entryName}
            <span className="ml-1.5 font-medium text-accent">Team ›</span>
          </p>
        </button>
        <div className="shrink-0 text-right leading-tight">
          <span
            className="text-2xl font-bold tabular-nums text-slate-900"
            title="Live GW points (before hits)"
          >
            {points}
          </span>
          <span className="ml-0.5 text-xs text-slate-500">pts</span>
          {lineup.transferCost > 0 && (
            <div className="text-[11px] text-red-700">hit −{lineup.transferCost}</div>
          )}
          {playersLeft !== undefined && <PlayersLeft left={playersLeft} average={averageLeft} />}
        </div>
      </div>
      <ImportanceList
        title="Differentials"
        tone="good"
        items={differentials}
        lineup={lineup}
        lookups={lookups}
        timeZone={timeZone}
      />
      <ImportanceList
        title="Threats"
        tone="bad"
        items={threats}
        lineup={lineup}
        lookups={lookups}
        timeZone={timeZone}
      />
      <TransfersList
        chip={lineup.chip}
        summary={transfers}
        status={transfersStatus}
        lookups={lookups}
      />
    </div>
  );
}
