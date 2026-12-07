import { useState } from 'react';
import { useNavigate } from 'react-router';
import { formatMonthLabel, type MonthKey } from '@/domain/league';
import { useAuth } from '@/features/auth';
import {
  Alert,
  Button,
  EmptyState,
  ErrorState,
  LoadingState,
  PageHeader,
  StaleDataNotice,
  StatStrip,
} from '@/components/ui';
import { formatDateTime, formatGold } from '@/utils/format';
import { FinalizeReminder } from '../components/FinalizeReminder';
import { MonthAdminBar } from '../components/MonthAdminBar';
import { MonthGameweeksEditor } from '../components/MonthGameweeksEditor';
import { MonthPicker } from '../components/MonthPicker';
import { MonthScores } from '../components/MonthScores';
import { ParticipantsEditor } from '../components/ParticipantsEditor';
import { PrizeBreakdown } from '../components/PrizeBreakdown';
import { RulesNote } from '../components/RulesNote';
import { SeasonLink } from '../components/SeasonLink';
import { useMonthView } from '../hooks/useMonthView';

/** One month of the mini-league: prize pool, points, month position chart and prizes. */
export function MonthPage({ monthKey }: { monthKey: MonthKey }) {
  const navigate = useNavigate();
  const { isAdmin } = useAuth();
  const view = useMonthView(monthKey);
  const [editing, setEditing] = useState<'players' | 'gameweeks' | null>(null);

  const optionIndex = view.options.findIndex((o) => o.key === monthKey);
  const previousMonthKey = optionIndex > 0 ? view.options[optionIndex - 1]?.key : undefined;

  const header = (
    <PageHeader
      title={`${view.leagueName ?? 'Mini-league'} · ${formatMonthLabel(monthKey)}`}
      actions={
        <>
          <MonthPicker
            options={view.options}
            value={monthKey}
            onChange={(key) => void navigate(`/league/${key}`)}
          />
          <SeasonLink />
        </>
      }
    />
  );

  if (view.isPending) {
    return (
      <>
        {header}
        <LoadingState />
      </>
    );
  }
  if (view.error) {
    return (
      <>
        {header}
        <ErrorState error={view.error} onRetry={view.refetch} />
      </>
    );
  }

  const { standings, gameweeks, participants, scores } = view;
  const first = gameweeks[0];
  const last = gameweeks[gameweeks.length - 1];
  const hasNoGameweeks = gameweeks.length === 0;

  let finalizeBlockedReason: string | undefined;
  if (!participants.length) finalizeBlockedReason = 'Choose players first.';
  else if (standings.monthState !== 'final')
    finalizeBlockedReason = 'You can finalize when every GW of the month is final.';
  else if (scores.failedEntryIds.length) finalizeBlockedReason = 'Some points did not load.';
  else if (view.refreshError) finalizeBlockedReason = 'FPL can’t be reached right now. Try later.';

  const seasonKeys = view.seasonMonths.map((m) => m.key);
  const inCurrentSeason =
    seasonKeys.length > 0 &&
    monthKey >= (seasonKeys[0] as string) &&
    monthKey <= (seasonKeys[seasonKeys.length - 1] as string);
  const gameweeksEdited =
    !view.isFinalized &&
    (gameweeks.some((gw) => view.automaticMonths.get(gw.id) !== monthKey) ||
      [...view.automaticMonths].some(
        ([id, month]) => month === monthKey && !gameweeks.some((gw) => gw.id === id),
      ));

  return (
    <>
      {header}
      <div className="space-y-6">
        {isAdmin && (
          <FinalizeReminder
            // The month on screen has its own Finalize button in the admin bar.
            monthKeys={view.awaitingFinalization.filter((k) => k !== monthKey)}
            seasonComplete={view.seasonComplete}
          />
        )}

        <StaleDataNotice
          error={view.refreshError}
          updatedAt={view.dataUpdatedAt}
          onRetry={() => {
            view.refetch();
            view.scores.refetch();
          }}
          retrying={view.scores.isFetching || view.season.isFetching}
        />

        {isAdmin && !editing && (
          <MonthAdminBar
            month={view.monthDoc}
            monthKey={monthKey}
            canFinalize={view.canFinalize}
            finalizeBlockedReason={finalizeBlockedReason}
            buildSnapshot={view.buildSnapshot}
            onEditParticipants={() => setEditing('players')}
            onEditGameweeks={inCurrentSeason ? () => setEditing('gameweeks') : undefined}
          />
        )}

        {isAdmin && editing === 'gameweeks' && (
          <MonthGameweeksEditor
            monthKey={monthKey}
            months={view.seasonMonths}
            gameweeks={view.season.data?.gameweeks ?? []}
            automaticMonths={view.automaticMonths}
            overrides={view.overrides}
            finalizedMonths={view.finalizedMonths}
            currentSeason={view.currentSeason}
            timeZone={view.timeZone}
            onDone={() => setEditing(null)}
          />
        )}

        {isAdmin && editing === 'players' && (
          <ParticipantsEditor
            monthKey={monthKey}
            leagueId={view.leagueId}
            current={participants}
            currentPenaltyFree={view.monthDoc?.penaltyFree ?? {}}
            penaltyFreeGameweek={gameweeks[0]?.id ?? null}
            previousMonthKey={previousMonthKey}
            onDone={() => setEditing(null)}
          />
        )}

        {view.isFinalized && view.monthDoc?.snapshot && (
          <Alert tone="success" title="Finalized">
            Results saved on {formatDateTime(view.monthDoc.snapshot.finalizedAt, view.timeZone)}
            {isAdmin && view.monthDoc.updatedBy ? ` by ${view.monthDoc.updatedBy}` : ''}.
          </Alert>
        )}

        {hasNoGameweeks ? (
          <EmptyState title="No gameweeks in this month" />
        ) : (
          <>
            <StatStrip
              items={[
                { label: 'Players', value: participants.length },
                { label: 'Prize pool', value: formatGold(standings.prizes.pot) },
                {
                  label: 'Gameweeks',
                  value: first && last ? `GW${first.id}–${last.id}` : '–',
                  hint: gameweeksEdited ? 'changed by admin' : undefined,
                },
                {
                  label: 'Prizes so far',
                  value: formatGold(standings.totalAwarded),
                  hint: standings.monthState === 'final' ? 'final' : 'not final yet',
                },
              ]}
            />

            {participants.length === 0 ? (
              <EmptyState
                title="No players yet"
                action={
                  isAdmin &&
                  !editing && <Button onClick={() => setEditing('players')}>Choose players</Button>
                }
              >
                An admin needs to choose the players for this month.
              </EmptyState>
            ) : (
              <>
                <PrizeBreakdown
                  standings={standings}
                  timeZone={view.timeZone}
                  eventStatus={view.eventStatus}
                />
                <MonthScores view={view} />
              </>
            )}
          </>
        )}

        <RulesNote />
      </div>
    </>
  );
}
