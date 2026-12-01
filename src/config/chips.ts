/**
 * FPL chip rules (2026/27): every manager gets two sets of four chips — one for GW1–19 and a fresh
 * one for GW20–38. Unused first-set chips expire at the GW19 deadline (FPL `bootstrap-static`
 * `chips[].start_event/stop_event`).
 */
export const CHIP_SETS = [
  { number: 1, firstGameweek: 1, lastGameweek: 19 },
  { number: 2, firstGameweek: 20, lastGameweek: 38 },
] as const;

/** Display order of chips (FPL chip ids). Unknown chips go last. */
export const CHIP_ORDER: readonly string[] = ['bboost', 'freehit', '3xc', 'wildcard', 'manager'];
