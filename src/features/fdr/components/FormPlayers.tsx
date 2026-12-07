import type { Player, PlayerPosition } from '@/domain/gameweek';
import { formatTeamValue } from '@/utils/format';

const POSITION_LABEL: Record<PlayerPosition, string> = { 1: 'GKP', 2: 'DEF', 3: 'MID', 4: 'FWD' };

/**
 * Under a team's name (FDR "Show more info"): its top players by FPL form, e.g.
 * "Saka MID 10.2m · 7.2", with the chance of playing when FPL flags them as doubtful.
 */
export function FormPlayers({ players }: { players: readonly Player[] }) {
  if (players.length === 0) {
    return <div className="text-[11px] font-normal text-slate-400">No player in form</div>;
  }
  return (
    <ol className="mt-0.5 space-y-0.5 text-[11px] font-normal leading-tight">
      {players.map((p) => (
        <li key={p.id} className="flex items-baseline gap-1 whitespace-nowrap">
          <span className="text-slate-800">{p.webName}</span>
          <span className="text-slate-500">
            {POSITION_LABEL[p.position]} {formatTeamValue(p.price)}
          </span>
          {p.availability === 'doubtful' && (
            <span
              className="rounded bg-amber-100 px-1 font-semibold text-amber-800"
              title="Doubtful: FPL's chance of playing next round"
            >
              {p.chanceOfPlaying === null ? '?' : `${p.chanceOfPlaying}%`}
            </span>
          )}
          <span className="ml-auto pl-1 font-semibold tabular-nums text-slate-900" title="Form">
            {p.form.toFixed(1)}
          </span>
        </li>
      ))}
    </ol>
  );
}
