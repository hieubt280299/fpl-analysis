import type { GameweekView } from '../hooks/useGameweekView';
import { IMPORTANCE_LIST_SIZE } from '@/config/gameweek';
import { competitionRanks } from '@/domain/shared/math';
import { Card } from '@/components/ui';
import { ManagerPanel } from './ManagerPanel';

/**
 * Each manager's live points with the players that matter most against the others, and the
 * manager's transfers this GW.
 */
export function ImportanceSection({
  view,
  onOpenTeam,
}: {
  view: GameweekView;
  /** Opens a manager's full team (team sheet). */
  onOpenTeam: (entryId: number) => void;
}) {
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
          <li>
            “5 left”: players still to play (captain ×2, Triple Captain ×3; a double GW player once
            per match), against the average of all teams. Tap a name to see the whole team.
          </li>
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
              playersLeft={view.playersLeft.byEntry.get(lineup.entryId)}
              averageLeft={view.playersLeft.average}
              onOpenTeam={() => onOpenTeam(lineup.entryId)}
            />
          ))}
        </div>
      )}
    </Card>
  );
}
