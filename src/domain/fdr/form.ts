import type { Player } from '@/domain/gameweek';

/**
 * Each team's players with the highest FPL form — transfer ideas for the coming GWs. Players who
 * can't play (injured, suspended, left the club) are left out; doubtful players stay (the UI
 * shows their chance of playing). Players without form (0) are left out. Ties: higher price,
 * then name.
 */
export function topFormPlayersByTeam(
  players: readonly Player[],
  limit: number,
): Map<number, Player[]> {
  const byTeam = new Map<number, Player[]>();
  for (const p of players) {
    if (p.availability === 'unavailable' || p.form <= 0) continue;
    const list = byTeam.get(p.teamId) ?? [];
    list.push(p);
    byTeam.set(p.teamId, list);
  }
  for (const [teamId, list] of byTeam) {
    list.sort((a, b) => b.form - a.form || b.price - a.price || a.webName.localeCompare(b.webName));
    byTeam.set(teamId, list.slice(0, Math.max(0, limit)));
  }
  return byTeam;
}
