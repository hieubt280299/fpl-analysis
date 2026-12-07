/** Pure helpers for the hand-drawn SVG charts (no React). */

/** Categorical colour slots (styles/index.css `--series-1…8`, the dataviz reference palette). */
export const SERIES_SLOTS = 8;

/**
 * Colour of a series from its stable order (e.g. alphabetical), never from its rank, so a line
 * keeps its colour while values change. Up to 8 series get the 8 slots; with more, every line is
 * grey and only the highlighted one is coloured (`null` = grey) — never a generated 9th hue.
 */
export function seriesColor(index: number, count: number, highlighted: boolean): string | null {
  if (count > SERIES_SLOTS) return highlighted ? 'var(--series-1)' : null;
  return `var(--series-${(index % SERIES_SLOTS) + 1})`;
}

/** A "nice" step (1, 2, 5 × 10ⁿ) giving about `target` intervals over `span`. */
export function niceStep(span: number, target: number): number {
  if (!(span > 0) || !(target > 0)) return 1;
  const raw = span / target;
  const power = 10 ** Math.floor(Math.log10(raw));
  const unit = raw / power;
  const nice = unit <= 1 ? 1 : unit <= 2 ? 2 : unit <= 5 ? 5 : 10;
  return nice * power;
}

/** Value-axis domain and ticks covering `values`, always including 0. Steps of at least 1. */
export function valueTicks(
  values: readonly number[],
  target = 4,
): { min: number; max: number; ticks: number[] } {
  const lo = Math.min(0, ...values);
  const hi = Math.max(0, ...values);
  const step = Math.max(1, niceStep(hi - lo, target));
  const min = Math.floor(lo / step) * step;
  const max = Math.ceil(hi / step) * step || step;
  const ticks: number[] = [];
  for (let t = min; t <= max + step / 2; t += step) ticks.push(Math.round(t * 1e6) / 1e6);
  return { min, max, ticks };
}

/** Position-axis ticks 1…count: all of them when few, else about six (always 1 and the last). */
export function rankTicks(count: number): number[] {
  if (count <= 1) return [1];
  const step = count <= 10 ? 1 : Math.ceil((count - 1) / 6);
  const ticks: number[] = [];
  for (let t = 1; t < count; t += step) ticks.push(t);
  ticks.push(count);
  return ticks;
}

/** Indexes of x labels to print so they don't overlap: every `step`-th, plus the last one. */
export function xLabelIndexes(count: number, width: number, minGap = 40): number[] {
  if (count <= 0) return [];
  const fit = Math.max(1, Math.floor(width / minGap));
  const step = Math.max(1, Math.ceil(count / fit));
  const indexes: number[] = [];
  for (let i = 0; i < count; i += step) indexes.push(i);
  const last = count - 1;
  if (indexes[indexes.length - 1] !== last) {
    // Replace the previous label when it would sit too close to the last one.
    if (indexes.length > 1 && last - (indexes[indexes.length - 1] ?? 0) < step) indexes.pop();
    indexes.push(last);
  }
  return indexes;
}

/** SVG path through the points; a null value breaks the line. */
export function linePath(points: ReadonlyArray<{ x: number; y: number } | null>): string {
  let path = '';
  let drawing = false;
  for (const p of points) {
    if (!p) {
      drawing = false;
      continue;
    }
    path += `${drawing ? 'L' : 'M'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`;
    drawing = true;
  }
  return path;
}

/** The x position (index) nearest to a pointer offset, clamped to the data. */
export function nearestIndex(offset: number, step: number, count: number): number {
  if (count <= 1 || step <= 0) return 0;
  return Math.min(count - 1, Math.max(0, Math.round(offset / step)));
}
