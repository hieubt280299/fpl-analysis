/** Highlight of a finishing position in the points table: 1st green, 2nd light green. */
export function placeClass(position: number | null): string | undefined {
  if (position === 1) return 'bg-emerald-300/70 font-semibold';
  if (position === 2) return 'bg-emerald-100';
  return undefined;
}

/** "3", or "=2" for a shared place; "–" before the GW has started. */
export function positionLabel(position: number | null, tieSize: number): string {
  if (position === null) return '–';
  return tieSize > 1 ? `=${position}` : String(position);
}
