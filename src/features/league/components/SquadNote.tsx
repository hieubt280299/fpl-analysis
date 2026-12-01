import { ChipBadge } from '@/components/ui';
import { chipLabel, formatTeamValue } from '@/utils/format';
import type { SquadInfo } from '../hooks/useMonthView';

/**
 * Under a player's name (behind "Show more info"): team value on one line —
 * "100.2m (97.2m + 3.0m bank)" — and the chips played so far on the next ("BB1 TC1").
 */
export function SquadNote({ squad }: { squad: SquadInfo | undefined }) {
  if (!squad || (squad.chips.length === 0 && !squad.teamValue)) return null;
  const { chips, teamValue } = squad;
  return (
    <div className="mt-0.5 max-w-[8rem] space-y-0.5 sm:max-w-none">
      {teamValue && (
        <div
          className="text-[11px] font-normal tabular-nums leading-tight text-slate-500"
          title={`Team value after GW${teamValue.gameweek}`}
        >
          {formatTeamValue(teamValue.value)}
          {teamValue.bank !== null && (
            // Wraps as one piece on narrow phones.
            <span className="whitespace-nowrap">
              {' '}
              ({formatTeamValue(teamValue.value - teamValue.bank)} +{' '}
              {formatTeamValue(teamValue.bank)} bank)
            </span>
          )}
        </div>
      )}
      {chips.length > 0 && (
        <div className="flex flex-wrap gap-1">
          {chips.map((c) => (
            <ChipBadge
              key={`${c.chip}-${c.gameweek}`}
              chip={c.chip}
              set={c.set}
              title={`${chipLabel(c.chip).long} (set ${c.set}) · GW${c.gameweek}`}
            />
          ))}
        </div>
      )}
    </div>
  );
}
