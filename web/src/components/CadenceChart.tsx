import {
  Brush,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceArea,
  ReferenceLine,
  ResponsiveContainer,
  Legend,
} from "recharts";
import { formatCadenceValue, formatPercentInZone } from "../utils/chartFormat";
import "./CadenceChart.css";
import "./CadenceChartZoom.css";
import { useState } from "react";

const TARGET_CADENCE = 160;
const LOWER_LIMIT = TARGET_CADENCE * 0.95;
const UPPER_LIMIT = TARGET_CADENCE * 1.05;

type CadencePoint = {
  time: number;
  cadence: number | null;
};

const dummyData: CadencePoint[] = [
  { time: 0, cadence: 140 },
  { time: 1, cadence: 150 },
  { time: 2, cadence: 156 },
  { time: 3, cadence: 162 },
  { time: 4, cadence: 165 },
  { time: 5, cadence: 172 },
  { time: 6, cadence: 175 },
  { time: 7, cadence: 164 },
  { time: 8, cadence: 160 },
  { time: 9, cadence: 155 },
  { time: 10, cadence: 148 },
  { time: 11, cadence: 158 },
  { time: 12, cadence: 166 },
  { time: 13, cadence: 170 },
  { time: 14, cadence: 162 },
  { time: 15, cadence: 154 },
];

export type ChartRange = { startIndex: number; endIndex: number };

type CadenceChartProps = {
  data?: CadencePoint[];

  range?: ChartRange | null;

  onRangeChange?: (range: ChartRange | null) => void;
};

function clock(minutes: number): string {
  const total = Math.round(minutes * 60);
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")}`;
}

function nearestIndex(data: CadencePoint[], time: number): number {
  let best = 0;
  for (let i = 1; i < data.length; i++) {
    if (Math.abs(data[i].time - time) < Math.abs(data[best].time - time)) {
      best = i;
    }
  }
  return best;
}

// Calculate the percentage of valid recorded time
// spent within the target cadence zone.
function calculateTimeInZone(data: CadencePoint[]) {
  let totalTime = 0;
  let timeInZone = 0;

  for (let i = 0; i < data.length - 1; i++) {
    const cadence = data[i].cadence;
    const duration = data[i + 1].time - data[i].time;

    if (
      cadence === null ||
      !Number.isFinite(cadence) ||
      cadence <= 0 ||
      !Number.isFinite(duration) ||
      duration <= 0
    ) {
      continue;
    }

    totalTime += duration;

    if (cadence >= LOWER_LIMIT && cadence <= UPPER_LIMIT) {
      timeInZone += duration;
    }
  }

  return totalTime > 0 ? (timeInZone / totalTime) * 100 : null;
}

export default function CadenceChart({
  data = dummyData,
  range = null,
  onRangeChange,
}: CadenceChartProps) {
  const [drag, setDrag] = useState<{ from: number; to: number } | null>(null);
  const lastIndex = data.length - 1;
  const startIndex = range
    ? Math.max(0, Math.min(range.startIndex, lastIndex))
    : 0;
  const endIndex = range
    ? Math.max(startIndex, Math.min(range.endIndex, lastIndex))
    : lastIndex;

  const isZoomed = startIndex > 0 || endIndex < lastIndex;
  const canZoom = Boolean(onRangeChange) && data.length > 2;

  const visible = data.slice(startIndex, endIndex + 1);

  const percentageInZone = calculateTimeInZone(visible);
  const cadences = visible
    .map((point) => point.cadence)
    .filter((value): value is number => typeof value === "number" && value > 0);

  const yDomain: [number, number] | [number, "auto"] =
    isZoomed && cadences.length > 0
      ? [
          Math.floor((Math.min(...cadences, LOWER_LIMIT) - 5) / 5) * 5,
          Math.ceil((Math.max(...cadences, UPPER_LIMIT) + 5) / 5) * 5,
        ]
      : [0, "auto"];

  function setRange(next: ChartRange | null) {
    if (!onRangeChange) return;
    if (!next || (next.startIndex <= 0 && next.endIndex >= lastIndex)) {
      onRangeChange(null);
    } else {
      onRangeChange(next);
    }
  }

  function finishDrag() {
    if (!drag) return;
    setDrag(null);
    const a = nearestIndex(data, Math.min(drag.from, drag.to));
    const b = nearestIndex(data, Math.max(drag.from, drag.to));

    if (b - a >= 2) {
      setRange({ startIndex: a, endIndex: b });
    }
  }

  return (
    <section className="cadence-chart">
      <div className="cadence-chart-heading">
        <h2>Running Cadence Analysis</h2>
        <p className="cadence-chart-intro">
          Monitor running cadence over time and compare performance against the
          target zone.
        </p>
      </div>

      {/* Summary statistics */}
      <div className="cadence-chart-stats">
        <div className="cadence-chart-stat">
          <span className="cadence-chart-stat-label">Target Cadence</span>
          <span className="cadence-chart-stat-value">{TARGET_CADENCE} SPM</span>
        </div>

        <div className="cadence-chart-stat">
          <span className="cadence-chart-stat-label">Target Zone</span>
          <span className="cadence-chart-stat-value">
            {LOWER_LIMIT} – {UPPER_LIMIT} SPM
          </span>
        </div>

        <div className="cadence-chart-stat is-highlight">
          <span className="cadence-chart-stat-label">Time in Target Zone</span>
          <span className="cadence-chart-stat-value">
            {formatPercentInZone(percentageInZone)}
          </span>
        </div>
      </div>
      {canZoom && (
        <div className="cadence-zoom-bar">
          <span
            className={
              isZoomed ? "cadence-zoom-label is-zoomed" : "cadence-zoom-label"
            }
          >
            {isZoomed
              ? `Showing ${clock(data[startIndex].time)} – ${clock(data[endIndex].time)} of ${clock(data[lastIndex].time)}`
              : "Drag across the chart, or use the bar under it, to zoom in"}
          </span>
          <button
            type="button"
            className="cadence-zoom-reset"
            onClick={() => setRange(null)}
            disabled={!isZoomed}
          >
            Reset Zoom
          </button>
        </div>
      )}

      <div
        className={canZoom ? "cadence-zoom-plot can-zoom" : "cadence-zoom-plot"}
        onDoubleClick={() => setRange(null)}
        onMouseLeave={() => setDrag(null)}
      >
        <ResponsiveContainer width="100%" height={canZoom ? 400 : 350}>
          <LineChart
            data={data}
            margin={{ top: 20, right: 20, left: 15, bottom: canZoom ? 8 : 30 }}
            onMouseDown={(state) => {
              if (!canZoom) return;
              const time = Number(state?.activeLabel);
              if (Number.isFinite(time)) setDrag({ from: time, to: time });
            }}
            onMouseMove={(state) => {
              if (!drag) return;
              const time = Number(state?.activeLabel);
              if (Number.isFinite(time)) setDrag({ from: drag.from, to: time });
            }}
            onMouseUp={finishDrag}
          >
            <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
            <XAxis
              dataKey="time"
              type="number"
              domain={["dataMin", "dataMax"]}
              height={canZoom ? 52 : 30}
              tickFormatter={(value) => clock(Number(value))}
              label={{
                value: "Elapsed time (min:sec)",
                position: "insideBottom",
                offset: canZoom ? 2 : -15,
              }}
            />
            <YAxis
              domain={yDomain}
              allowDataOverflow
              label={{
                value: "Cadence (SPM)",
                angle: -90,
                position: "insideLeft",
              }}
            />

            <Tooltip
              contentStyle={{
                background: "var(--color-surface)",
                border: "1px solid var(--color-line)",
                borderRadius: "var(--radius)",
                color: "var(--color-text)",
              }}
              labelFormatter={(label) => clock(Number(label))}
              formatter={(value) => [formatCadenceValue(value), "Cadence"]}
            />

            <Legend verticalAlign="top" />
            <ReferenceArea
              y1={LOWER_LIMIT}
              y2={UPPER_LIMIT}
              fill="#22c55e"
              fillOpacity={0.18}
              strokeOpacity={0}
              ifOverflow="extendDomain"
            />
            <ReferenceLine
              y={TARGET_CADENCE}
              stroke="#16a34a"
              strokeDasharray="5 5"
              label={{
                value: `Target: ${TARGET_CADENCE}`,
                position: "insideTopRight",
                fill: "#16a34a",
              }}
            />
            {drag && drag.from !== drag.to && (
              <ReferenceArea
                className="cadence-zoom-selection"
                x1={Math.min(drag.from, drag.to)}
                x2={Math.max(drag.from, drag.to)}
                fill="#1f2937"
                fillOpacity={0.14}
                strokeOpacity={0}
              />
            )}

            <Line
              type="linear"
              dataKey="cadence"
              name="Running Cadence"
              stroke="#2563eb"
              strokeWidth={2.5}
              dot={false}
              activeDot={{ r: 5 }}
              connectNulls={false}
              isAnimationActive={false}
            />
            {canZoom && (
              <Brush
                className="cadence-zoom-brush"
                dataKey="time"
                height={44}
                travellerWidth={12}
                startIndex={startIndex}
                endIndex={endIndex}
                tickFormatter={(value) => clock(Number(value))}
                onDragEnd={(next) => {
                  if (
                    typeof next.startIndex === "number" &&
                    typeof next.endIndex === "number"
                  ) {
                    setRange({
                      startIndex: next.startIndex,
                      endIndex: next.endIndex,
                    });
                  }
                }}
              />
            )}
          </LineChart>
        </ResponsiveContainer>
      </div>

      {/* Target zone legend */}
      <div className="cadence-chart-zone-key">
        <span className="cadence-chart-zone-swatch" aria-hidden="true" />
        <span>Target zone ({LOWER_LIMIT}–{UPPER_LIMIT} SPM)</span>
      </div>
    </section>
  );
}
