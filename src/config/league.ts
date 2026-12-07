/**
 * Mini-league business rules and defaults.
 *
 * ⚠️ Changing anything in LEAGUE_RULES changes payouts. Update AGENT_GUIDE.md and the tests in
 * src/domain/league/*.test.ts in the same change. Finalized months keep the rules they were
 * finalized with (stored in their snapshot), so changes only affect open months.
 */
export const LEAGUE_RULES = {
  /** Gold each participant contributes per month. */
  entryFee: 200,
  /** Share of the pot paid out as the monthly prize; the rest is split equally across gameweeks. */
  monthPoolShare: 0.4,
  /** Prize ratio by finishing position: winner : runner-up = 3 : 1. Applies to GW and month prizes. */
  prizeSplit: [3, 1],
  /**
   * A gameweek played with Bench Boost counts 0 bench points in the tie-breaker (L8): the bench
   * scored for the team that week. Months finalized before this rule keep FPL's bench points.
   */
  zeroBenchOnBenchBoost: true,
} as const;

export const CURRENCY_LABEL = 'gold';

/** Used until an admin saves `settings/league` in Firestore. */
export const DEFAULT_LEAGUE_SETTINGS = {
  leagueId: 758527,
  /**
   * Time zone used to decide which calendar month a GW deadline falls in.
   * A Friday 18:30 UTC deadline on the 31st is still that month in London but the 1st of the next
   * month in Vietnam, so this matters at month boundaries.
   */
  timeZone: 'Asia/Ho_Chi_Minh',
} as const;

/** Time zones offered in the settings UI (any valid IANA zone is accepted). */
export const COMMON_TIME_ZONES = [
  'Asia/Ho_Chi_Minh',
  'Europe/London',
  'UTC',
  'Asia/Singapore',
  'Asia/Tokyo',
  'Australia/Sydney',
  'America/New_York',
] as const;

/** While a match of the month is being played, points refresh this often (Points & Prizes). */
export const LIVE_REFRESH_INTERVAL_MS = 90_000;

/**
 * While a gameweek of the month is live but no match is being played (between matches, waiting
 * for bonus), the month page refreshes this often.
 */
export const BETWEEN_MATCHES_REFRESH_INTERVAL_MS = 10 * 60_000;

/**
 * A match counts as live from kickoff until FPL marks it finished — but never longer than this
 * after kickoff, so auto-refresh still stops if FPL's "finished" flag arrives late.
 */
export const MAX_MATCH_DURATION_MS = 150 * 60_000;
