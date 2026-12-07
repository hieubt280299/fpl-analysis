import { useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { ChartAxes, ChartLegend, ChartTable, ChartTooltip, type ChartSeries } from './ChartParts';
import { linePath, nearestIndex, rankTicks, seriesColor, valueTicks, xLabelIndexes } from './scale';
import { useElementWidth } from './useElementWidth';

export type { ChartSeries } from './ChartParts';

interface LineChartProps {
  /** Label of each x position ("GW10"). */
  xLabels: readonly string[];
  series: readonly ChartSeries[];
  /** 'rank': positions, 1 at the top. 'value': numbers around a 0 baseline. */
  variant: 'rank' | 'value';
  formatValue: (value: number) => string;
  /** What the values are, for screen readers and the table view ("Month position"). */
  valueLabel: string;
}

const MARGIN = { top: 12, right: 44, bottom: 26, left: 36 };
const GREY = 'rgb(var(--slate-300))';
const SURFACE = 'rgb(var(--surface))';

function lastPoint(values: ReadonlyArray<number | null>): { index: number; value: number } | null {
  for (let i = values.length - 1; i >= 0; i -= 1) {
    const v = values[i];
    if (v !== null && v !== undefined) return { index: i, value: v };
  }
  return null;
}

/**
 * A hand-drawn SVG line chart (dataviz rules): 2px lines, hairline grid, a legend that highlights
 * a line on tap, a crosshair + tooltip listing every series at a GW (pointer, tap or arrow keys),
 * the highlighted line's value at its end, and a table view. Colours follow the player (stable
 * alphabetical slots), never the rank; past 8 players lines are grey except the highlighted one.
 */
export function LineChart({ xLabels, series, variant, formatValue, valueLabel }: LineChartProps) {
  const { ref, width } = useElementWidth<HTMLDivElement>();
  const svgRef = useRef<SVGSVGElement>(null);
  const [selected, setSelected] = useState<number | null>(null);
  const [active, setActive] = useState<number | null>(null);
  const [showTable, setShowTable] = useState(false);

  const n = xLabels.length;
  const count = series.length;
  const height =
    variant === 'rank'
      ? Math.min(360, Math.max(170, 22 * count + MARGIN.top + MARGIN.bottom))
      : 240;
  const plotW = Math.max(1, width - MARGIN.left - MARGIN.right);
  const plotH = height - MARGIN.top - MARGIN.bottom;
  const stepX = n > 1 ? plotW / (n - 1) : 0;
  const x = (i: number) => MARGIN.left + (n > 1 ? i * stepX : plotW / 2);

  const allValues = useMemo(
    () => series.flatMap((s) => s.values.filter((v): v is number => v !== null)),
    [series],
  );
  const domain = useMemo(() => {
    if (variant === 'rank') {
      const maxRank = Math.max(count, ...allValues, 1);
      return { min: 1, max: maxRank, ticks: rankTicks(maxRank) };
    }
    return valueTicks(allValues);
  }, [variant, allValues, count]);
  const span = domain.max - domain.min || 1;
  const y = (v: number) =>
    variant === 'rank'
      ? MARGIN.top + ((v - domain.min) / span) * plotH
      : MARGIN.top + ((domain.max - v) / span) * plotH;

  // Stable colour order (alphabetical), independent of rank or values.
  const colorOf = useMemo(() => {
    const ordered = [...series].sort((a, b) => a.label.localeCompare(b.label) || a.id - b.id);
    const index = new Map(ordered.map((s, i) => [s.id, i] as const));
    return (id: number) => seriesColor(index.get(id) ?? 0, ordered.length, id === selected);
  }, [series, selected]);

  const better = (a: number, b: number) => (variant === 'rank' ? a - b : b - a);
  const legendOrder = [...series].sort(
    (a, b) =>
      better(lastPoint(a.values)?.value ?? Infinity, lastPoint(b.values)?.value ?? Infinity) ||
      a.label.localeCompare(b.label),
  );
  const drawOrder = [...series].sort(
    (a, b) => Number(a.id === selected) - Number(b.id === selected),
  );

  const pointAt = (clientX: number) => {
    const box = svgRef.current?.getBoundingClientRect();
    if (!box) return;
    setActive(nearestIndex(clientX - box.left - MARGIN.left, stepX, n));
  };
  const onPointerMove = (e: PointerEvent) => pointAt(e.clientX);
  const onPointerLeave = (e: PointerEvent) => {
    if (e.pointerType === 'mouse') setActive(null); // a tap keeps its readout
  };
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault();
      const delta = e.key === 'ArrowRight' ? 1 : -1;
      setActive((i) => Math.min(n - 1, Math.max(0, (i ?? n - 1) + delta)));
    } else if (e.key === 'Escape') {
      setActive(null);
    }
  };

  const readout =
    active === null
      ? []
      : series
          .flatMap((s) => {
            const v = s.values[active];
            return v === null || v === undefined ? [] : [{ s, v }];
          })
          .sort((a, b) => better(a.v, b.v) || a.s.label.localeCompare(b.s.label));
  const activeX = active === null ? 0 : x(active);

  return (
    <div className="space-y-3">
      {showTable ? (
        <ChartTable
          xLabels={xLabels}
          series={legendOrder}
          formatValue={formatValue}
          valueLabel={valueLabel}
        />
      ) : (
        <div
          ref={ref}
          className="relative select-none rounded-md focus-visible:ring-2"
          tabIndex={0}
          role="group"
          aria-label={`${valueLabel} chart. Use the arrow keys to read each GW.`}
          onKeyDown={onKeyDown}
          onFocus={() => setActive((i) => i ?? n - 1)}
          onBlur={() => setActive(null)}
        >
          <svg
            ref={svgRef}
            width={width}
            height={height}
            role="img"
            aria-label={valueLabel}
            className="block touch-pan-y"
          >
            <ChartAxes
              ticks={domain.ticks}
              y={y}
              left={MARGIN.left}
              width={plotW}
              baseline={variant === 'value' ? 0 : null}
              formatTick={(t) =>
                variant === 'value' && t > 0 ? `+${t}` : t < 0 ? `−${Math.abs(t)}` : String(t)
              }
              xLabels={xLabelIndexes(n, plotW).map((i) => ({ text: xLabels[i] ?? '', x: x(i) }))}
              bottom={height - 8}
            />

            {active !== null && (
              <line
                x1={activeX}
                x2={activeX}
                y1={MARGIN.top}
                y2={MARGIN.top + plotH}
                strokeWidth={1}
                style={{ stroke: 'rgb(var(--slate-400))' }}
              />
            )}

            {drawOrder.map((s) => {
              const color = colorOf(s.id);
              const dimmed = selected !== null && s.id !== selected && color !== null;
              const end = lastPoint(s.values);
              const points = s.values.map((v, i) => (v === null ? null : { x: x(i), y: y(v) }));
              return (
                <g key={s.id} opacity={dimmed ? 0.25 : 1}>
                  <path
                    d={linePath(points)}
                    fill="none"
                    strokeWidth={2}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    style={{ stroke: color ?? GREY }}
                  />
                  {end && color && (
                    <circle
                      cx={x(end.index)}
                      cy={y(end.value)}
                      r={4}
                      strokeWidth={2}
                      style={{ fill: color, stroke: SURFACE }}
                    />
                  )}
                  {end && s.id === selected && (
                    <text
                      x={x(end.index) + 8}
                      y={y(end.value)}
                      dy="0.32em"
                      className="fill-slate-700 text-[11px] font-semibold tabular-nums"
                    >
                      {formatValue(end.value)}
                    </text>
                  )}
                  {active !== null && typeof s.values[active] === 'number' && (
                    <circle
                      cx={activeX}
                      cy={y(s.values[active] as number)}
                      r={3.5}
                      strokeWidth={2}
                      style={{ fill: color ?? GREY, stroke: SURFACE }}
                    />
                  )}
                </g>
              );
            })}

            {/* Hit layer: the pointer only has to be near a GW, never on a 2px line. */}
            <rect
              x={MARGIN.left - stepX / 2}
              y={0}
              width={plotW + stepX}
              height={height}
              fill="transparent"
              onPointerMove={onPointerMove}
              onPointerDown={onPointerMove}
              onPointerLeave={onPointerLeave}
            />
          </svg>

          {active !== null && readout.length > 0 && (
            <ChartTooltip
              title={xLabels[active] ?? ''}
              rows={readout.map(({ s, v }) => ({
                id: s.id,
                label: s.label,
                value: formatValue(v),
                color: colorOf(s.id),
              }))}
              side={activeX < width / 2 ? { left: activeX + 12 } : { right: width - activeX + 12 }}
            />
          )}
        </div>
      )}

      <div className="flex items-start justify-between gap-3">
        <ChartLegend
          items={legendOrder.map((s) => ({ series: s, color: colorOf(s.id) }))}
          selected={selected}
          onSelect={setSelected}
        />
        <button
          type="button"
          className="min-h-8 shrink-0 text-xs text-slate-500 hover:text-slate-800 hover:underline"
          aria-pressed={showTable}
          onClick={() => setShowTable((v) => !v)}
        >
          {showTable ? 'Chart' : 'Table'}
        </button>
      </div>
    </div>
  );
}
