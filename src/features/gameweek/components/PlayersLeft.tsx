import { cn } from '@/components/ui';

/**
 * "5 left · avg 3.4": players a team still has to play (captain ×2, TC ×3) against the average of
 * the teams. More than average is good news for a team chasing (and green); fewer is muted.
 */
export function PlayersLeft({
  left,
  average,
  className,
}: {
  left: number;
  average: number | null;
  className?: string;
}) {
  const avg = average === null ? null : Math.round(average * 10) / 10;
  const diff = avg === null ? 0 : Math.round((left - avg) * 10) / 10;
  return (
    <div
      className={cn('whitespace-nowrap text-[11px] tabular-nums text-slate-500', className)}
      title={`${left} players still to play (captain ×2, TC ×3)${avg === null ? '' : `; average of all teams ${avg}`}`}
    >
      <span className={cn('font-semibold', diff > 0 ? 'text-emerald-700' : 'text-slate-700')}>
        {left} left
      </span>
      {avg !== null && <span> · avg {avg}</span>}
    </div>
  );
}
