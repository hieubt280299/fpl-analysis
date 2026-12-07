import { describe, expect, it } from 'vitest';
import type { Player } from '@/domain/gameweek';
import { topFormPlayersByTeam } from './form';

function player(id: number, teamId: number, form: number, extra: Partial<Player> = {}): Player {
  return {
    id,
    webName: `P${id}`,
    teamId,
    position: 3,
    form,
    price: 50,
    availability: 'available',
    chanceOfPlaying: null,
    ...extra,
  };
}

describe('topFormPlayersByTeam', () => {
  const players = [
    player(1, 1, 5.2),
    player(2, 1, 8.5),
    player(3, 1, 6.0),
    player(4, 1, 7.1),
    player(5, 2, 4.0),
    player(6, 2, 9.9, { availability: 'unavailable' }),
    player(7, 2, 3.0, { availability: 'doubtful', chanceOfPlaying: 75 }),
    player(8, 2, 0),
  ];

  it('keeps the highest form per team', () => {
    const top = topFormPlayersByTeam(players, 3);
    expect(top.get(1)?.map((p) => p.id)).toEqual([2, 4, 3]);
  });

  it('leaves out players who cannot play or have no form, keeps doubtful ones', () => {
    expect(
      topFormPlayersByTeam(players, 3)
        .get(2)
        ?.map((p) => p.id),
    ).toEqual([5, 7]);
  });

  it('breaks ties on price, then name', () => {
    const top = topFormPlayersByTeam(
      [
        player(1, 3, 6, { webName: 'B' }),
        player(2, 3, 6, { price: 90 }),
        player(3, 3, 6, { webName: 'A' }),
      ],
      3,
    );
    expect(top.get(3)?.map((p) => p.id)).toEqual([2, 3, 1]);
  });

  it('has no entry for a team without players in form', () => {
    expect(topFormPlayersByTeam(players, 3).has(9)).toBe(false);
  });
});
