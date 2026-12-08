import {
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
import { formatCadenceValue, formatElapsedMinutes, formatPercentInZone } from "../utils/chartFormat";
import "./CadenceChart.css";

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

type CadenceChartProps = {
  data?: CadencePoint[];
};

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

  return totalTime > 0
    ? (timeInZone / totalTime) * 100
    : null;
}

export default function CadenceChart({
  data = dummyData,
}: CadenceChartProps) {
  const percentageInZone = calculateTimeInZone(data);

  return (
    <section className="cadence-chart">
      <div className="cadence-chart-heading">
        <h2>Running Cadence Analysis</h2>
        <p className="muted">
          Monitor running cadence over time and compare
          performance against the target zone.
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

      {/* Cadence line chart */}
      <ResponsiveContainer width="100%" height={350}>
        <LineChart
          data={data}
          margin={{
            top: 20,
            right: 20,
            left: 15,
            bottom: 30,
          }}
        >
          <CartesianGrid
            strokeDasharray="3 3"
            stroke="#e5e7eb"
          />

          <XAxis
            dataKey="time"
            type="number"
            domain={["dataMin", "dataMax"]}
            tickFormatter={(value) =>
              Number(value).toFixed(1)
            }
            label={{
              value: "Elapsed Time (minutes)",
              position: "insideBottom",
              offset: -15,
            }}
          />

          <YAxis
            domain={[0, "auto"]}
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
            labelFormatter={(label) => formatElapsedMinutes(label)}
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

          <Line
            type="linear"
            dataKey="cadence"
            name="Running Cadence"
            stroke="#2563eb"
            strokeWidth={2.5}
            dot={false}
            activeDot={{ r: 5 }}
            connectNulls={false}
          />
        </LineChart>
      </ResponsiveContainer>

      {/* Target zone legend */}
      <div className="cadence-chart-zone-key">
        <span className="cadence-chart-zone-swatch" aria-hidden="true" />
        <span>Target zone ({LOWER_LIMIT}–{UPPER_LIMIT} SPM)</span>
      </div>
    </section>
  );
}
