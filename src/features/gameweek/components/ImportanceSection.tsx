import { useState } from 'react';
import { IMPORTANCE_LIST_SIZE } from '@/config/gameweek';
import type { ImportanceItem, Lineup, TransferSummary } from '@/domain/gameweek';
import type { Participant } from '@/domain/league';
import { competitionRanks } from '@/domain/shared/math';
import { Badge, Card, ChipBadge, cn } from '@/components/ui';
import type { GameweekView, Lookups } from '../hooks/useGameweekView';
import { formatGap, formatSignedPoints, playerLabel } from '../utils/labels';
import { PlayerMatchStatus } from './PlayerMatchStatus';
import { PlayerName } from './PlayerName';
import { TransfersList } from './TransfersList';

function ImportanceList({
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

function ManagerPanel({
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
}) {
  return (
    <div className="space-y-3 rounded-md border border-slate-200 p-3">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="flex items-center gap-1.5 font-semibold text-slate-900">
            <span className="text-xs font-normal text-slate-400">{rank}</span>
            <span className="truncate">{participant.playerName}</span>
            {lineup.chip && <ChipBadge chip={lineup.chip} />}
          </p>
          <p className="truncate text-xs text-slate-500">{participant.entryName}</p>
        </div>
        <div className="text-right leading-tight" title="Live GW points (before hits)">
          <span className="text-2xl font-bold tabular-nums text-slate-900">{points}</span>
          <span className="ml-0.5 text-xs text-slate-500">pts</span>
          {lineup.transferCost > 0 && (
            <div className="text-[11px] text-red-600">hit −{lineup.transferCost}</div>
          )}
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

/**
 * Each manager's live points with the players that matter most against the others, and the
 * manager's transfers this GW.
 */
export function ImportanceSection({ view }: { view: GameweekView }) {
  const byEntry = new Map(view.people.participants.map((p) => [p.entryId, p] as const));
  const importance = new Map(view.importance.map((i) => [i.entryId, i] as const));
  const panels = view.lineups
    .flatMap((lineup) => {
      const participant = byEntry.get(lineup.entryId);
      return participant
        ? [{ lineup, participant, points: view.teamPoints.get(lineup.entryId) ?? 0 }]
        : [];
    })
    .sort(
      (a, b) =>
        b.points - a.points || a.participant.playerName.localeCompare(b.participant.playerName),
    );

  const ranks = competitionRanks(
    panels.map((p) => p.points),
    false,
  );
  const shared = (rank: number) => ranks.filter((r) => r === rank).length > 1;

  return (
    <Card
      title="Team insights"
      info={
        <ul className="list-disc space-y-0.5 pl-4">
          <li>Differentials: your players the others have less of. Their points help you most.</li>
          <li>Threats: players the others have more of than you. Their points hurt you most.</li>
          <li>
            % = your share minus the others’ average (captain counts 2×, Triple Captain 3×). +100% =
            you gain 1 point on the others for each point the player scores.
          </li>
          <li>Points are live, with bonus and subs worked out before FPL adds them.</li>
          <li>Next to each player: Done, In play (minute), or the match still to come (H/A).</li>
          <li>
            Top {IMPORTANCE_LIST_SIZE} are shown. Players with the same % as the last one are behind
            “+ more”, highest points first.
          </li>
          <li>
            Transfers: player out → player in, with their points this GW (no captain or bench). The
            total is in − out − hit. With Wildcard or Free Hit only the chip is shown.
          </li>
        </ul>
      }
    >
      {panels.length === 0 ? (
        <p className="text-sm text-slate-500">No teams to show.</p>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {panels.map(({ lineup, participant, points }, index) => (
            <ManagerPanel
              key={lineup.entryId}
              participant={participant}
              lineup={lineup}
              points={points}
              rank={`${shared(ranks[index] ?? 0) ? '=' : ''}${ranks[index] ?? ''}.`}
              differentials={importance.get(lineup.entryId)?.differentials ?? []}
              threats={importance.get(lineup.entryId)?.threats ?? []}
              transfers={view.transfers.byEntry.get(lineup.entryId)}
              transfersStatus={
                view.transfers.failedEntryIds.includes(lineup.entryId)
                  ? 'failed'
                  : view.transfers.isPending
                    ? 'loading'
                    : 'ready'
              }
              lookups={view.lookups}
              timeZone={view.people.timeZone}
            />
          ))}
        </div>
      )}
    </Card>
  );
}
