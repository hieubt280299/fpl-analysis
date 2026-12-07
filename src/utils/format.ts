import { CURRENCY_LABEL } from '@/config/league';

const amountFormatter = new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 });
const percentFormatter = new Intl.NumberFormat('en-US', {
  style: 'percent',
  maximumFractionDigits: 1,
});

/** 112.5 → "112.5", 53.3333 → "53.33". */
export function formatAmount(value: number): string {
  return amountFormatter.format(value);
}

export function formatGold(value: number): string {
  return `${formatAmount(value)} ${CURRENCY_LABEL}`;
}

/** FPL money in £0.1m: 1021 → "102.1m". */
export function formatTeamValue(tenths: number): string {
  return `${(tenths / 10).toFixed(1)}m`;
}

export function formatPercent(fraction: number): string {
  return percentFormatter.format(fraction);
}

/** "Fri 6 Nov, 18:30" in the given time zone (browser zone when omitted). */
export function formatDateTime(iso: string, timeZone?: string): string {
  return new Intl.DateTimeFormat('en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    timeZone,
  }).format(new Date(iso));
}

/** 1 → "1st", 2 → "2nd", 11 → "11th", 22 → "22nd". */
export function ordinal(n: number): string {
  const teen = n % 100 >= 11 && n % 100 <= 13;
  const suffix = teen ? 'th' : ({ 1: 'st', 2: 'nd', 3: 'rd' } as Record<number, string>)[n % 10];
  return `${n}${suffix ?? 'th'}`;
}

/**
 * Time left until a deadline, short: "3 days 4h", "5h 20m", "42 min", "under 1 min".
 * Null once it has passed.
 */
export function formatCountdown(ms: number): string | null {
  if (!Number.isFinite(ms) || ms <= 0) return null;
  const minutes = Math.floor(ms / 60_000);
  if (minutes < 1) return 'under 1 min';
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  if (hours < 48) return `${hours}h ${minutes % 60}m`;
  const days = Math.floor(hours / 24);
  return `${days} days ${hours % 24}h`;
}

/** FPL chip ids → short labels used in tables. */
const CHIP_LABELS: Record<string, { short: string; long: string }> = {
  wildcard: { short: 'WC', long: 'Wildcard' },
  freehit: { short: 'FH', long: 'Free Hit' },
  bboost: { short: 'BB', long: 'Bench Boost' },
  '3xc': { short: 'TC', long: 'Triple Captain' },
  manager: { short: 'AM', long: 'Assistant Manager' },
};

export function chipLabel(chip: string): { short: string; long: string } {
  return CHIP_LABELS[chip] ?? { short: chip.slice(0, 2).toUpperCase(), long: chip };
}
