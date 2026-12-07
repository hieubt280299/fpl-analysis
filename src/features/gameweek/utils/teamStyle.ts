import type { CSSProperties } from 'react';
import type { TeamColors } from '@/config/teams';
import { rowTint, rowTintDark } from '@/utils/color';

/** Width of one band of the kit bar, px. Every bar is 3 bands wide. */
const BAND_PX = 3;
const BAR_PX = 3 * BAND_PX;

/**
 * Background for a player's name cell: a light tint of the club colour plus a kit bar on the left
 * edge, so clubs of the same colour can be told apart:
 * - plain shirt: shirt colour (2 bands) + a thin line in the shorts colour (Arsenal red | white,
 *   Liverpool all red);
 * - striped shirt: shirt | second colour | shirt (Newcastle, Brentford…).
 * Leave room on the left (`pl-5`) so the bar never touches the text.
 * `undefined` = club without colours: plain table look. Use with the `team-tint` class.
 */
export function teamCellStyle(colors: TeamColors | undefined): CSSProperties | undefined {
  if (!colors) return undefined;
  const { primary, shorts, stripedWith } = colors;
  const bands = stripedWith
    ? `${primary} 0 ${BAND_PX}px, ${stripedWith} ${BAND_PX}px ${2 * BAND_PX}px, ${primary} ${2 * BAND_PX}px`
    : `${primary} 0 ${2 * BAND_PX}px, ${shorts} ${2 * BAND_PX}px`;
  // Both tints as variables; the `team-tint` class picks the one for the theme.
  const style: CSSProperties & Record<'--team-tint' | '--team-tint-dark', string> = {
    '--team-tint': rowTint(primary),
    '--team-tint-dark': rowTintDark(primary),
    backgroundImage: `linear-gradient(to right, ${bands})`,
    backgroundRepeat: 'no-repeat',
    backgroundPosition: 'left top',
    backgroundSize: `${BAR_PX}px 100%`,
  };
  return style;
}
