/**
 * Premier League club colours (home kit), keyed by FPL team `code` (stable across seasons, unlike
 * team `id`). UI only: the ownership matrix tints a player's name cell from `primary` and draws a
 * kit bar — plain shirts: shirt colour + a thin line in the shorts colour; striped shirts: shirt |
 * `stripedWith` | shirt. Text contrast is checked in `src/utils/color.test.ts`.
 * Clubs not listed (e.g. newly promoted ones) fall back to the plain table look — add them here
 * when they join.
 */
export interface TeamColors {
  /**
   * Shirt colour, `#rrggbb`. For white shirts (Fulham, Leeds, Spurs) the club's main trim colour,
   * since white would vanish on the table.
   */
  primary: string;
  /** Home shorts colour (the thin line next to a plain shirt's bar). */
  shorts: string;
  /** Second colour of a vertically striped home shirt (e.g. Newcastle's white); absent = plain. */
  stripedWith?: string;
}

const WHITE = '#FFFFFF';
const BLACK = '#000000';

export const TEAM_COLORS: Readonly<Record<number, TeamColors>> = {
  3: { primary: '#EF0107', shorts: WHITE }, // Arsenal
  7: { primary: '#670E36', shorts: WHITE }, // Aston Villa
  91: { primary: '#DA291C', shorts: BLACK, stripedWith: BLACK }, // Bournemouth
  94: { primary: '#E30613', shorts: BLACK, stripedWith: WHITE }, // Brentford
  36: { primary: '#0057B8', shorts: WHITE, stripedWith: WHITE }, // Brighton
  90: { primary: '#6C1D45', shorts: WHITE }, // Burnley
  8: { primary: '#034694', shorts: '#034694' }, // Chelsea
  9: { primary: '#59CBE8', shorts: WHITE }, // Coventry City
  31: { primary: '#1B458F', shorts: '#1B458F', stripedWith: '#C4122E' }, // Crystal Palace
  11: { primary: '#003399', shorts: WHITE }, // Everton
  54: { primary: BLACK, shorts: BLACK }, // Fulham (white shirt)
  88: { primary: '#F5A12D', shorts: BLACK }, // Hull City
  40: { primary: '#0044A9', shorts: WHITE }, // Ipswich Town
  2: { primary: '#1D428A', shorts: WHITE }, // Leeds (white shirt)
  13: { primary: '#003090', shorts: WHITE }, // Leicester
  14: { primary: '#C8102E', shorts: '#C8102E' }, // Liverpool
  43: { primary: '#6CABDD', shorts: WHITE }, // Man City
  1: { primary: '#DA291C', shorts: WHITE }, // Man Utd
  4: { primary: '#241F20', shorts: BLACK, stripedWith: WHITE }, // Newcastle
  17: { primary: '#DD0000', shorts: WHITE }, // Nott'm Forest
  49: { primary: '#EE2737', shorts: BLACK, stripedWith: WHITE }, // Sheffield Utd
  20: { primary: '#D71920', shorts: BLACK, stripedWith: WHITE }, // Southampton
  6: { primary: '#132257', shorts: '#132257' }, // Spurs (white shirt)
  110: { primary: '#E03A3E', shorts: WHITE, stripedWith: WHITE }, // Stoke City
  56: { primary: '#EB172B', shorts: BLACK, stripedWith: WHITE }, // Sunderland
  57: { primary: '#FBEE23', shorts: BLACK }, // Watford
  21: { primary: '#7A263A', shorts: WHITE }, // West Ham
  39: { primary: '#FDB913', shorts: BLACK }, // Wolves
};
