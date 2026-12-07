import { describe, expect, it } from 'vitest';
import { TEAM_COLORS } from '@/config/teams';
import { rowTint, rowTintDark } from '@/utils/color';
import { teamCellStyle } from './teamStyle';

describe('teamCellStyle', () => {
  it('is undefined for a club without colours', () => {
    expect(teamCellStyle(undefined)).toBeUndefined();
  });

  it('draws shirt + a thin shorts line for a plain shirt', () => {
    const style = teamCellStyle({ primary: '#EF0107', shorts: '#FFFFFF' }); // Arsenal
    expect(style).toMatchObject({
      // Both theme tints; the `team-tint` class picks one (styles/index.css).
      '--team-tint': rowTint('#EF0107'),
      '--team-tint-dark': rowTintDark('#EF0107'),
      backgroundImage: 'linear-gradient(to right, #EF0107 0 6px, #FFFFFF 6px)',
      backgroundSize: '9px 100%',
      backgroundRepeat: 'no-repeat',
    });
  });

  it('draws shirt | second | shirt stripes for a striped shirt (shorts not used)', () => {
    const style = teamCellStyle({ primary: '#241F20', shorts: '#000000', stripedWith: '#FFFFFF' }); // Newcastle
    expect(style).toMatchObject({
      '--team-tint': rowTint('#241F20'),
      '--team-tint-dark': rowTintDark('#241F20'),
      backgroundImage: 'linear-gradient(to right, #241F20 0 3px, #FFFFFF 3px 6px, #241F20 6px)',
      backgroundSize: '9px 100%',
    });
  });

  it('tells apart clubs whose shirts share a colour', () => {
    const bars = [3, 14, 56].map((code) => teamCellStyle(TEAM_COLORS[code])?.backgroundImage);
    // Arsenal (red | white shorts), Liverpool (all red), Sunderland (red/white stripes).
    expect(new Set(bars).size).toBe(3);
  });
});
