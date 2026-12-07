import type { Gameweek, GameweekCell, MonthStandings } from '@/domain/league';
import { sum } from '@/domain/shared/math';
import { ChipBadge, cn } from '@/components/ui';
import { chipLabel } from '@/utils/format';
import { placeClass, positionLabel } from '../utils/positions';

/** ▲2 / ▼1 after a month position: places moved since the GW before. Nothing when unchanged. */
export function PositionMove({ change }: { change: number | null }) {
  if (!change) return null;
  const up = change > 0;
  const places = Math.abs(change);
  const label = `${up ? 'Up' : 'Down'} ${places} place${places === 1 ? '' : 's'} since the GW before`;
  return (
    <span
      className={cn('ml-1 text-[11px] font-semibold', up ? 'text-emerald-700' : 'text-red-700')}
      title={label}
      aria-label={label}
    >
      {up ? '▲' : '▼'}
      {places}
    </span>
  );
}

/** "4 left" under a live GW score: players still to play, captain ×2 (title: the average). */
export function PlayersLeftNote({ left, average }: { left: number; average: number | null }) {
  const avg = average === null ? null : Math.round(average * 10) / 10;
  return (
    <div
      className="whitespace-nowrap text-[11px] font-normal leading-tight text-slate-500"
      title={`${left} players still to play (captain ×2, TC ×3)${avg === null ? '' : ` · average ${avg}`}`}
    >
      {left} left
    </div>
  );
}

function cellTitle(cell: GameweekCell): string | undefined {
  if (cell.points === null) return undefined;
  const parts = [`GW rank ${positionLabel(cell.position, cell.tieSize)}`];
  if (!cell.score) return [...parts, 'No FPL score'].join(' · ');
  if (cell.waivedCost > 0) {
    parts.push(`Hit −${cell.score.transferCost}, ${cell.waivedCost} free → −${cell.transferCost}`);
  } else if (cell.transferCost) {
    parts.push(`Hit −${cell.transferCost}`);
  }
  parts.push(
    cell.benchPoints === cell.score.benchPoints
      ? `Bench ${cell.benchPoints}`
      : `Bench ${cell.score.benchPoints} (counts 0: Bench Boost)`,
  );
  if (cell.score.chip) parts.push(chipLabel(cell.score.chip).long);
  return parts.join(' · ');
}

/** A footer row with an FPL-wide number per gameweek (e.g. the average score). */
export function ReferenceRow({
  label,
  columns,
  value,
  monthTotal = false,
}: {
  label: string;
  columns: MonthStandings['columns'];
  value: (gameweek: Gameweek) => number | null | undefined;
  /** Show the sum over the month's gameweeks in the Month column. */
  monthTotal?: boolean;
}) {
  const values = columns.map(({ gameweek }) => value(gameweek) ?? null);
  const known = values.filter((v): v is number => v !== null);
  return (
    <tr>
      <td />
      <td className="sticky left-0 z-10 !font-medium text-slate-600">{label}</td>
      {values.map((v, i) => (
        <td key={columns[i]?.gameweek.id} className="num !font-normal">
          {v ?? <span className="text-slate-300">–</span>}
        </td>
      ))}
      <td className="num !font-normal">
        {monthTotal && known.length > 0 ? sum(known) : <span className="text-slate-300">–</span>}
      </td>
    </tr>
  );
}

/** "−4", or "~~−16~~ −8" when part of the hit was free (penalty-free points). */
function HitNote({ charged, waived }: { charged: number; waived: number }) {
  if (charged <= 0 && waived <= 0) return null;
  return (
    <div className="text-[11px] leading-none">
      {waived > 0 && (
        <span className="mr-1 text-slate-400 line-through" title="Penalty-free points">
          −{charged + waived}
        </span>
      )}
      <span className={charged > 0 ? 'text-red-700' : 'text-emerald-700'}>
        {charged > 0 ? `−${charged}` : 'free'}
      </span>
    </div>
  );
}

/**
 * Tie-breaker stats under a score, shown only when asked for: ties are rare, so points stay the
 * focus. GW cells already show the chip as a badge, so they only need the bench.
 */
export function TieBreakerNote({ bench, chips }: { bench: number; chips?: number }) {
  return (
    <div className="whitespace-nowrap text-[11px] font-normal leading-tight text-slate-400">
      bench {bench}
      {chips !== undefined && ` · ${chips} chip${chips === 1 ? '' : 's'}`}
    </div>
  );
}

/** GW cell: gross points (what the GW is ranked on), with the hit shown underneath. */
export function ScoreCell({
  cell,
  showMoreInfo,
  playersLeft,
}: {
  cell: GameweekCell | undefined;
  showMoreInfo: boolean;
  /** Live GW only: players still to play (captain ×2) and the league average. */
  playersLeft?: { left: number; average: number | null };
}) {
  if (!cell || cell.points === null) {
    return <td className="num text-slate-300">–</td>;
  }
  return (
    <td className={cn('num', placeClass(cell.position))} title={cellTitle(cell)}>
      <div className="flex items-center justify-end gap-1.5">
        {cell.score?.chip && <ChipBadge chip={cell.score.chip} />}
        <span>{cell.points}</span>
      </div>
      <HitNote charged={cell.transferCost} waived={cell.waivedCost} />
      {playersLeft && <PlayersLeftNote {...playersLeft} />}
      {showMoreInfo && <TieBreakerNote bench={cell.benchPoints} />}
    </td>
  );
}
