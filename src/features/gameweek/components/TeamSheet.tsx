import { useEffect, useRef, type MouseEvent } from 'react';
import type { LineupPick, PlayerPosition } from '@/domain/gameweek';
import { Badge, ChipBadge, cn } from '@/components/ui';
import type { GameweekView } from '../hooks/useGameweekView';
import { PlayerMatchStatus } from './PlayerMatchStatus';
import { PlayerName } from './PlayerName';
import { PlayersLeft } from './PlayersLeft';

const POSITIONS: ReadonlyArray<{ id: PlayerPosition; label: string }> = [
  { id: 1, label: 'GKP' },
  { id: 2, label: 'DEF' },
  { id: 3, label: 'MID' },
  { id: 4, label: 'FWD' },
];

function PickRow({ pick, view }: { pick: LineupPick; view: GameweekView }) {
  const points = view.points.get(pick.playerId) ?? 0;
  const counted = points * pick.multiplier;
  return (
    <li className="flex items-center gap-2 py-1.5 text-sm">
      <span className="min-w-0 flex-1 truncate">
        <PlayerName playerId={pick.playerId} lookups={view.lookups} />
        {pick.isCaptain && (
          <Badge tone="info" className="ml-1">
            {pick.multiplier === 3 ? 'TC' : 'C'}
          </Badge>
        )}
        {pick.isViceCaptain && !pick.isCaptain && (
          <Badge className="ml-1" title="Vice-captain">
            V
          </Badge>
        )}
        {pick.subbedIn && (
          <span className="ml-1 text-[11px] font-medium text-emerald-700" title="Comes on as a sub">
            ↑ sub
          </span>
        )}
        {pick.subbedOut && (
          <span className="ml-1 text-[11px] font-medium text-red-700" title="Replaced by a sub">
            ↓ out
          </span>
        )}
      </span>
      <PlayerMatchStatus
        playerId={pick.playerId}
        lookups={view.lookups}
        timeZone={view.people.timeZone}
        className="shrink-0 text-right"
      />
      <span
        className={cn(
          'w-10 shrink-0 text-right tabular-nums',
          pick.active ? 'font-semibold text-slate-900' : 'text-slate-400',
        )}
        title={pick.multiplier > 1 ? `${points} × ${pick.multiplier}` : undefined}
      >
        {pick.active ? counted : points}
      </span>
    </li>
  );
}

/**
 * A manager's whole team for the current GW in a sheet (bottom sheet on phones, dialog on bigger
 * screens): the players who count after (projected) subs by position, then the bench, each with
 * match status and live points (× captaincy).
 */
export function TeamSheet({
  entryId,
  view,
  onClose,
}: {
  entryId: number;
  view: GameweekView;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, []);

  const lineup = view.lineups.find((l) => l.entryId === entryId);
  const participant = view.people.participants.find((p) => p.entryId === entryId);
  const playing = lineup?.picks.filter((p) => p.active) ?? [];
  const bench = lineup?.picks.filter((p) => !p.active) ?? [];
  const gameweekId = view.gameweek?.id;

  // A tap on the dimmed backdrop (outside the panel) closes the sheet.
  const onBackdrop = (e: MouseEvent<HTMLDialogElement>) => {
    if (e.target === e.currentTarget) e.currentTarget.close();
  };

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={onBackdrop}
      aria-label={`Team of ${participant?.playerName ?? 'player'}`}
      className="m-0 mt-auto max-h-[88dvh] w-full max-w-none overflow-hidden rounded-t-xl bg-surface p-0 text-slate-900 shadow-xl backdrop:bg-black/50 sm:m-auto sm:max-w-lg sm:rounded-xl"
    >
      <div className="flex max-h-[88dvh] flex-col">
        <header className="flex items-start justify-between gap-3 border-b border-slate-200 px-4 py-3">
          <div className="min-w-0">
            <p className="flex items-center gap-1.5 font-semibold">
              <span className="truncate">{participant?.playerName}</span>
              {lineup?.chip && <ChipBadge chip={lineup.chip} />}
            </p>
            <p className="truncate text-xs text-slate-500">
              {participant?.entryName}
              {gameweekId !== undefined && ` · GW${gameweekId}`}
            </p>
          </div>
          <div className="flex items-start gap-3">
            <div className="text-right leading-tight">
              <span className="text-2xl font-bold tabular-nums">
                {view.teamPoints.get(entryId) ?? 0}
              </span>
              <span className="ml-0.5 text-xs text-slate-500">pts</span>
              {lineup && lineup.transferCost > 0 && (
                <div className="text-[11px] text-red-700">hit −{lineup.transferCost}</div>
              )}
              {view.playersLeft.byEntry.has(entryId) && (
                <PlayersLeft
                  left={view.playersLeft.byEntry.get(entryId) ?? 0}
                  average={view.playersLeft.average}
                />
              )}
            </div>
            <button
              type="button"
              onClick={() => ref.current?.close()}
              className="inline-flex h-9 w-9 items-center justify-center rounded-md text-slate-500 hover:bg-slate-100 hover:text-slate-900"
              aria-label="Close"
            >
              ✕
            </button>
          </div>
        </header>

        <div className="safe-bottom overflow-y-auto px-4 pb-4">
          {!lineup ? (
            <p className="py-6 text-sm text-slate-500">This team could not be loaded.</p>
          ) : (
            <>
              {POSITIONS.map(({ id, label }) => {
                const picks = playing.filter((p) => p.position === id);
                if (picks.length === 0) return null;
                return (
                  <section key={id} className="mt-3">
                    <h3 className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                      {label}
                    </h3>
                    <ul className="divide-y divide-slate-100">
                      {picks.map((p) => (
                        <PickRow key={p.playerId} pick={p} view={view} />
                      ))}
                    </ul>
                  </section>
                );
              })}
              {bench.length > 0 && (
                <section className="mt-4 rounded-md bg-slate-50 px-3 pb-1 pt-2">
                  <h3 className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                    Bench
                  </h3>
                  <ul className="divide-y divide-slate-100">
                    {bench.map((p) => (
                      <PickRow key={p.playerId} pick={p} view={view} />
                    ))}
                  </ul>
                </section>
              )}
              <p className="mt-3 text-xs text-slate-500">
                {lineup.official
                  ? 'Subs and captain as FPL made them.'
                  : 'Subs are worked out until FPL makes them (a starter is replaced once he can no longer play).'}{' '}
                {gameweekId !== undefined && (
                  <a
                    href={`https://fantasy.premierleague.com/entry/${entryId}/event/${gameweekId}`}
                    target="_blank"
                    rel="noreferrer"
                    className="font-medium text-accent hover:underline"
                  >
                    Open in FPL
                  </a>
                )}
              </p>
            </>
          )}
        </div>
      </div>
    </dialog>
  );
}
