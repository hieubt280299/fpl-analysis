import { chipLabel } from '@/utils/format';
import { cn } from './cn';

/** One colour per chip, the same everywhere in the app. */
const CHIP_COLORS: Record<string, string> = {
  bboost: 'bg-blue-600 text-white',
  freehit: 'bg-slate-600 text-white',
  '3xc': 'bg-emerald-600 text-white',
  wildcard: 'bg-rose-600 text-white',
  manager: 'bg-amber-500 text-white',
};

/** A chip as a small coloured label: "BB", or "BB1" with its set number. */
export function ChipBadge({
  chip,
  set,
  title,
  className,
}: {
  /** FPL chip id (`bboost`, `freehit`, `3xc`, `wildcard`, …). */
  chip: string;
  /** Chip set (1 = GW1–19, 2 = GW20–38), shown after the label. */
  set?: number;
  title?: string;
  className?: string;
}) {
  const label = chipLabel(chip);
  return (
    <span
      title={title ?? label.long}
      className={cn(
        'inline-flex items-center rounded px-1 py-0.5 text-[10px] font-bold leading-none tracking-wide',
        CHIP_COLORS[chip] ?? 'bg-slate-500 text-white',
        className,
      )}
    >
      {label.short}
      {set}
    </span>
  );
}
