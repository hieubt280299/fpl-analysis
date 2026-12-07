import { cn } from '../cn';

export interface ChartSeries {
  id: number;
  label: string;
  /** One value per x position; null = no point there. */
  values: Array<number | null>;
}

/** A short stroke in the series colour: the key used by the legend and the tooltip. */
export function LineKey({ color }: { color: string | null }) {
  return (
    <svg width="14" height="8" aria-hidden className="shrink-0">
      <line
        x1="1"
        y1="4"
        x2="13"
        y2="4"
        strokeWidth={color ? 2.5 : 2}
        strokeLinecap="round"
        style={{ stroke: color ?? 'rgb(var(--slate-400))' }}
      />
    </svg>
  );
}

/** Legend: one button per series. Tapping one highlights its line; tapping it again clears. */
export function ChartLegend({
  items,
  selected,
  onSelect,
}: {
  items: Array<{ series: ChartSeries; color: string | null }>;
  selected: number | null;
  onSelect: (id: number | null) => void;
}) {
  return (
    <ul className="flex flex-wrap gap-1.5" aria-label="Players (tap to highlight)">
      {items.map(({ series, color }) => {
        const active = selected === series.id;
        return (
          <li key={series.id}>
            <button
              type="button"
              aria-pressed={active}
              onClick={() => onSelect(active ? null : series.id)}
              className={cn(
                'inline-flex min-h-8 items-center gap-1.5 rounded-full border px-2.5 text-xs',
                active
                  ? 'border-slate-700 font-semibold text-slate-900'
                  : 'border-slate-200 text-slate-600 hover:border-slate-400',
                selected !== null && !active && 'opacity-60',
              )}
            >
              <LineKey color={color} />
              {series.label}
            </button>
          </li>
        );
      })}
    </ul>
  );
}

/** The same data as a table: the chart's accessible fallback (and for exact numbers). */
export function ChartTable({
  xLabels,
  series,
  formatValue,
  valueLabel,
}: {
  xLabels: readonly string[];
  series: readonly ChartSeries[];
  formatValue: (value: number) => string;
  valueLabel: string;
}) {
  return (
    <div className="overflow-x-auto rounded-md border border-slate-200">
      <table className="data-table">
        <caption className="sr-only">{valueLabel}</caption>
        <thead>
          <tr>
            <th className="sticky left-0 z-10">Player</th>
            {xLabels.map((x) => (
              <th key={x} className="num">
                {x}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {series.map((s) => (
            <tr key={s.id}>
              <td className="sticky left-0 z-10 bg-inherit font-medium">{s.label}</td>
              {s.values.map((v, i) => (
                <td key={xLabels[i] ?? i} className="num">
                  {v === null ? <span className="text-slate-300">–</span> : formatValue(v)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Hairline grid with y tick labels (a stronger line at the baseline) and x labels. */
export function ChartAxes({
  ticks,
  y,
  left,
  width,
  baseline,
  formatTick,
  xLabels,
  bottom,
}: {
  ticks: readonly number[];
  y: (value: number) => number;
  left: number;
  width: number;
  /** Value drawn as the baseline (0 for values around an average); null = none. */
  baseline: number | null;
  formatTick: (value: number) => string;
  xLabels: ReadonlyArray<{ text: string; x: number }>;
  bottom: number;
}) {
  return (
    <>
      {ticks.map((t) => (
        <g key={t}>
          <line
            x1={left}
            x2={left + width}
            y1={y(t)}
            y2={y(t)}
            strokeWidth={1}
            style={{
              stroke: t === baseline ? 'rgb(var(--slate-400))' : 'rgb(var(--slate-200))',
            }}
          />
          <text
            x={left - 8}
            y={y(t)}
            dy="0.32em"
            textAnchor="end"
            className="fill-slate-500 text-[11px] tabular-nums"
          >
            {formatTick(t)}
          </text>
        </g>
      ))}
      {xLabels.map((label) => (
        <text
          key={label.text}
          x={label.x}
          y={bottom}
          textAnchor="middle"
          className="fill-slate-500 text-[11px]"
        >
          {label.text}
        </text>
      ))}
    </>
  );
}

/** The crosshair readout: every series at one x position, values first (dataviz rule). */
export function ChartTooltip({
  title,
  rows,
  side,
}: {
  title: string;
  rows: ReadonlyArray<{ id: number; label: string; value: string; color: string | null }>;
  /** Placed beside the crosshair, on the side with more room. */
  side: { left: number } | { right: number };
}) {
  return (
    <div
      className="pointer-events-none absolute top-1 z-10 max-w-[13rem] rounded-md border border-slate-200 bg-surface px-2.5 py-2 text-xs shadow-lg"
      style={side}
    >
      <p className="mb-1 font-semibold text-slate-900">{title}</p>
      <ul className="space-y-0.5">
        {rows.map((row) => (
          <li key={row.id} className="flex items-center gap-1.5">
            <LineKey color={row.color} />
            <span className="w-9 shrink-0 text-right font-semibold tabular-nums text-slate-900">
              {row.value}
            </span>
            <span className="truncate text-slate-500">{row.label}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
