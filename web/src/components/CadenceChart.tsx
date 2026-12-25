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
import "./CadenceChartZoom.css";
import { useState } from "react";
import { hasFeedbackData, hiddenPeriods, timeInZoneByFeedback } from "../utils/feedback";

const TARGET_CADENCE = 160;
const LOWER_LIMIT = TARGET_CADENCE * 0.95;
const UPPER_LIMIT = TARGET_CADENCE * 1.05;

type CadencePoint = {
  time: number;
  cadence: number | null;
  // WEB-12: 1 = feedback visible, 0 = feedback hidden, null = not recorded
  feedback?: number | null;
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
  const h = Math.floor(total/3600);
  const mm = String(Math.floor((total%3600)/60)).padStart(2, "0");
  const ss = String(total % 60).padStart(2, "0");
  return h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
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

  // WEB-12: only show the visible vs hidden parts if the file recorded them
  const showFeedback = hasFeedbackData(data);
  const hiddenParts = hiddenPeriods(data);
  const zoneByFeedback = timeInZoneByFeedback(visible, LOWER_LIMIT, UPPER_LIMIT);

  function showPercent(value: number | null): string {
    if (value === null) {
      return "N/A";
    }
    return `${value.toFixed(1)}%`;
  }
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
    <section
      style={{
        width: "100%",
        maxWidth: "1000px",
        margin: "24px auto",
        padding: "24px",
        backgroundColor: "#ffffff",
        color: "#1f2937",
        borderRadius: "12px",
        border: "1px solid #e5e7eb",
        boxSizing: "border-box",
      }}
    >
      <h2 style={{ marginTop: 0, color: "#1f2937" }}>
        Running Cadence Analysis
      </h2>

      <p style={{ color: "#64748b" }}>
        Monitor running cadence over time and compare performance against the
        target zone.
      </p>

      {/* Summary statistics */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))",
          gap: "16px",
          marginBottom: "24px",
        }}
      >
        <div
          style={{
            backgroundColor: "#f8fafc",
            padding: "16px",
            borderRadius: "8px",
            border: "1px solid #e2e8f0",
            textAlign: "center",
          }}
        >
          <strong>Target Cadence</strong>
          <p style={{ fontSize: "22px", margin: "8px 0 0" }}>
            {TARGET_CADENCE} SPM
          </p>
        </div>

        <div
          style={{
            backgroundColor: "#f8fafc",
            padding: "16px",
            borderRadius: "8px",
            border: "1px solid #e2e8f0",
            textAlign: "center",
          }}
        >
          <strong>Target Zone</strong>
          <p style={{ fontSize: "22px", margin: "8px 0 0" }}>
            {LOWER_LIMIT} – {UPPER_LIMIT} SPM
          </p>
        </div>

        <div
          style={{
            backgroundColor: "#f0fdf4",
            padding: "16px",
            borderRadius: "8px",
            border: "1px solid #bbf7d0",
            textAlign: "center",
          }}
        >
          <strong>Time in Target Zone</strong>
          <p
            style={{
              fontSize: "22px",
              margin: "8px 0 0",
              color: "#15803d",
              fontWeight: "bold",
            }}
          >
            {percentageInZone === null
              ? "N/A"
              : `${percentageInZone.toFixed(1)}%`}
          </p>
        </div>

        {showFeedback && (
          <div
            style={{
              backgroundColor: "#eff6ff",
              padding: "16px",
              borderRadius: "8px",
              border: "1px solid #bfdbfe",
              textAlign: "center",
            }}
          >
            <strong>In zone, feedback visible</strong>
            <p style={{ fontSize: "22px", margin: "8px 0 0", fontWeight: "bold" }}>
              {showPercent(zoneByFeedback.visible)}
            </p>
          </div>
        )}

        {showFeedback && (
          <div
            style={{
              backgroundColor: "#f1f5f9",
              padding: "16px",
              borderRadius: "8px",
              border: "1px solid #cbd5e1",
              textAlign: "center",
            }}
          >
            <strong>In zone, feedback hidden</strong>
            <p style={{ fontSize: "22px", margin: "8px 0 0", fontWeight: "bold" }}>
              {showPercent(zoneByFeedback.hidden)}
            </p>
          </div>
        )}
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

            <Tooltip labelFormatter={(label) => clock(Number(label))} />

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
              label="Target: 160"
            />
            {/* WEB-12: shade the parts of the run where the feedback was hidden */}
            {hiddenParts.map((part) => (
              <ReferenceArea
                key={`hidden-${part.from}`}
                x1={part.from}
                x2={part.to}
                fill="#64748b"
                fillOpacity={0.16}
                strokeOpacity={0}
                ifOverflow="hidden"
              />
            ))}
            {drag && drag.from !== drag.to && (
              <ReferenceArea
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
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          gap: "8px",
          marginTop: "12px",
        }}
      >
        <span
          style={{
            width: "18px",
            height: "12px",
            backgroundColor: "#bbf7d0",
            border: "1px solid #22c55e",
          }}
        />
        <span>Target zone (152–168 SPM)</span>
        {showFeedback && (
          <>
            <span
              style={{
                width: "18px",
                height: "12px",
                marginLeft: "16px",
                backgroundColor: "#cbd5e1",
                border: "1px solid #64748b",
              }}
            />
            <span>Feedback hidden</span>
          </>
        )}
      </div>
    </section>
  );
}
