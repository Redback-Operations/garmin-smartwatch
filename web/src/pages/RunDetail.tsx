import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import CadenceChart, { type ChartRange } from "../components/CadenceChart";
import sampleRun1 from "../../sample-data/R001_run1.json";
import sampleRun2 from "../../sample-data/R001_run2.json";
import type { RunData, RunPoint } from "../types/run";
import { buildRunCsv } from "../utils/runCsv";
import "./RunDetail.css";

type Split = {
  km: number;
  durationSec: number;
  cadence: number | null;
  heartRate: number | null;
  // Elapsed seconds where this kilometre starts and ends, used to zoom the chart to it.
  fromSec: number;
  toSec: number;
};

type DetailRow = {
  label: string;
  durationSec: number;
  distanceM: number | null;
  cadence: number | null;
  heartRate: number | null;
};

type DetailMode = "distance" | "time";

const sampleRuns: Record<string, RunData> = {
  R001: sampleRun1,
  R001_run1: sampleRun1,
  R001_run2: sampleRun2,
};

// Shown when the page is opened without a run id.
const DEFAULT_RUN_ID = "R001_run1";

const TARGET_CADENCE = 160;
const ZONE_LOW = TARGET_CADENCE * 0.95;
const ZONE_HIGH = TARGET_CADENCE * 1.05;

const DISTANCE_STEPS = [50, 100, 200, 500, 1000];
const TIME_STEPS = [10, 15, 30, 60, 120, 300];
const MAX_DETAIL_ROWS = 12;

function formatDuration(totalSeconds: number): string {
  const whole = Math.round(totalSeconds);
  const h = Math.floor(whole / 3600);
  const m = Math.floor((whole % 3600) / 60);
  const s = whole % 60;
  const mm = String(m).padStart(2, "0");
  return `${h > 0 ? `${h}:` : ""}${mm}:${String(s).padStart(2, "0")}`;
}

function formatDate(startTime: string): string {
  // Sample files store "YYYY-MM-DD HH:MM:SS" in UTC.
  const date = new Date(`${startTime.replace(" ", "T")}Z`);
  return date.toLocaleDateString("en-AU", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

function average(values: (number | null | undefined)[]): number | null {
  const valid = values.filter(
    (v): v is number => typeof v === "number" && Number.isFinite(v) && v > 0,
  );
  return valid.length === 0
    ? null
    : valid.reduce((sum, v) => sum + v, 0) / valid.length;
}

function show(value: number | null, unit: string, digits = 0): string {
  return value === null ? "No data" : `${value.toFixed(digits)} ${unit}`;
}

// The sample files have no lap records, so each kilometre split is worked out
// from the distance on the points. Time counts only while the runner is moving,
// so a pause does not inflate a split.
const MOVING_SPEED_MPS = 0.5;

function buildSplits(points: RunPoint[]): Split[] {
  const withDistance = points.filter(
    (p) => typeof p.distance_m === "number",
  ) as (RunPoint & { distance_m: number })[];
  const splits: Split[] = [];
  let movingTime = 0;
  let startIndex = 0;

  for (let i = 1; i < withDistance.length; i++) {
    const prev = withDistance[i - 1];
    const cur = withDistance[i];
    const elapsed = cur.elapsed_s - prev.elapsed_s;
    const span = cur.distance_m - prev.distance_m;
    // Speed over this step, from distance covered. A paused watch leaves a long gap with little distance.
    const moving = elapsed > 0 && span / elapsed > MOVING_SPEED_MPS;
    const step = moving ? elapsed : 0;
    const target = (splits.length + 1) * 1000;

    if (cur.distance_m < target) {
      movingTime += step;
      continue;
    }

    const fraction = span > 0 ? (target - prev.distance_m) / span : 1;
    const inSplit = withDistance.slice(startIndex, i + 1);
    const cadence = average(inSplit.map((p) => p.cadence_spm));
    const heartRate = average(inSplit.map((p) => p.heart_rate));

    splits.push({
      fromSec: withDistance[startIndex].elapsed_s,
      toSec: cur.elapsed_s,
      km: splits.length + 1,
      durationSec: movingTime + fraction * step,
      cadence: cadence === null ? null : Math.round(cadence),
      heartRate: heartRate === null ? null : Math.round(heartRate),
    });
    movingTime = (1 - fraction) * step;
    startIndex = i;
  }
  return splits;
}

function CadenceCell({ cadence }: { cadence: number | null }) {
  if (cadence === null) {
    return <>-</>;
  }
  const zone =
    cadence < ZONE_LOW ? "below" : cadence > ZONE_HIGH ? "above" : "in";
  const text = zone === "in" ? "In zone" : zone === "below" ? "Below" : "Above";
  return (
    <>
      {cadence} <span className={`run-zone is-${zone}`}>{text}</span>
    </>
  );
}

function pickStep(total: number, steps: number[]): number {
  return (
    steps.find((step) => total / step <= MAX_DETAIL_ROWS) ??
    steps[steps.length - 1]
  );
}

function buildDetail(
  points: RunPoint[],
  mode: DetailMode,
): { rows: DetailRow[]; step: number } {
  const position = (p: RunPoint) =>
    mode === "distance" ? p.distance_m : p.elapsed_s;
  const usable = points.filter((p) => typeof position(p) === "number");
  if (usable.length < 2) return { rows: [], step: 0 };

  const start = position(usable[0]) as number;
  const end = position(usable[usable.length - 1]) as number;
  const step = pickStep(
    end - start,
    mode === "distance" ? DISTANCE_STEPS : TIME_STEPS,
  );

  const groups: RunPoint[][] = [];
  for (const point of usable) {
    const index = Math.floor(((position(point) as number) - start) / step);
    (groups[index] ??= []).push(point);
  }

  const filled = groups.filter((group) => group && group.length > 0);
  const rows = filled.map((group, i) => {
    const from = group[0];
    const to = filled[i + 1]?.[0] ?? group[group.length - 1];
    const cadence = average(group.map((p) => p.cadence_spm));
    const heartRate = average(group.map((p) => p.heart_rate));

    return {
      label:
        mode === "distance"
          ? `${((from.distance_m ?? 0) / 1000).toFixed(2)} km`
          : formatDuration(from.elapsed_s),
      durationSec: to.elapsed_s - from.elapsed_s,
      distanceM:
        typeof from.distance_m === "number" && typeof to.distance_m === "number"
          ? to.distance_m - from.distance_m
          : null,
      cadence: cadence === null ? null : Math.round(cadence),
      heartRate: heartRate === null ? null : Math.round(heartRate),
    };
  });
  return { rows, step };
}

function Tile({ label, value }: { label: string; value: string }) {
  return (
    <div className="run-tile">
      <div className="run-label">{label}</div>
      <div className="run-value">{value}</div>
    </div>
  );
}

function downloadRunCsv(run: RunData) {
  const blob = new Blob([buildRunCsv(run)], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "run-export.csv";
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function RunDetail() {
  const { id = DEFAULT_RUN_ID } = useParams();
  if (Object.hasOwn(sampleRuns, id)) {
    return <RunReview id={id} run={sampleRuns[id]} sample />;
  }
  if (!/^[1-9]\d*$/.test(id) || !Number.isSafeInteger(Number(id))) {
    return <h1>Run not found</h1>;
  }
  return <SavedRunReview key={id} id={id} />;
}

type SavedRunState =
  | { status: "loading" | "not-found" | "error" }
  | { status: "loaded"; run: RunData };

function SavedRunReview({ id }: { id: string }) {
  const [state, setState] = useState<SavedRunState>({ status: "loading" });

  useEffect(() => {
    const controller = new AbortController();
    async function loadRun() {
      try {
        const response = await fetch(`/api/sessions/${id}`, { signal: controller.signal });
        if (response.status === 404) {
          if (!controller.signal.aborted) setState({ status: "not-found" });
          return;
        }
        if (!response.ok) throw new Error("Could not load run");
        const run: RunData & { id: string } = await response.json();
        if (run.id !== id || !Array.isArray(run.points)) throw new Error("Invalid run response");
        if (!controller.signal.aborted) setState({ status: "loaded", run });
      } catch {
        if (!controller.signal.aborted) setState({ status: "error" });
      }
    }
    void loadRun();
    return () => controller.abort();
  }, [id]);

  if (state.status === "loaded") return <RunReview id={id} run={state.run} />;
  if (state.status === "not-found") return <h1>Run not found</h1>;
  if (state.status === "error") return <p role="alert">Could not load this run. Refresh to try again.</p>;
  return <p role="status">Loading run…</p>;
}

// WEB-12: saved runs can store feedback as true/false or 1/0, so use 1/0 for the chart
function feedbackNumber(value: RunPoint["feedback_visible"]): number | null {
  if (value === true || value === 1) return 1;
  if (value === false || value === 0) return 0;
  return null;
}

function RunReview({ id, run, sample = false }: { id: string; run: RunData; sample?: boolean }) {
  const cadenceData = run.points.map((point) => ({
    time: point.elapsed_s / 60,
    cadence: point.cadence_spm,
    feedback: feedbackNumber(point.feedback_visible),
  }));
  const [zoom, setZoom] = useState<{ id: string; range: ChartRange } | null>(
    null,
  );
  const [detailMode, setDetailMode] = useState<DetailMode>("distance");
  
  const range = zoom && zoom.id === id ? zoom.range : null;
  const setRange = (next: ChartRange | null) =>
    setZoom(next ? { id, range: next } : null);

  // Everything below is worked out from the points that are shown on the chart.
  const shown = range
    ? run.points.slice(range.startIndex, range.endIndex + 1)
    : run.points;
  const first = shown[0];
  const last = shown[shown.length - 1];
  const shownFromSec = first?.elapsed_s ?? 0;
  const shownToSec = last?.elapsed_s ?? 0;
  const shownDistanceM =
    range &&
    typeof first?.distance_m === "number" &&
    typeof last?.distance_m === "number"
      ? last.distance_m - first.distance_m
      : run.distance_m;
  const shownDurationS = range ? shownToSec - shownFromSec : run.duration_s;
  const shownCadence = range
    ? average(shown.map((p) => p.cadence_spm))
    : (run.avg_cadence_spm ?? null);
  const shownHeartRate = range
    ? average(shown.map((p) => p.heart_rate))
    : (run.avg_heart_rate ?? null);

  const splits = buildSplits(run.points);
  const detail = range ? buildDetail(shown, detailMode) : null;
  const strideLength = average(shown.map((p) => p.stride_length_m));
  const verticalOscillation = average(
    shown.map((p) => p.vertical_oscillation_cm),
  );
  const groundContact = average(shown.map((p) => p.ground_contact_ms));
  // Vertical ratio is vertical oscillation as a percentage of stride length.
  const verticalRatio = average(
    shown.map((p) =>
      p.vertical_oscillation_cm && p.stride_length_m
        ? p.vertical_oscillation_cm / p.stride_length_m
        : null,
    ),
  );
  // Share of ground contact time on the left foot. The right foot is the remainder.
  const balanceLeft = average(shown.map((p) => p.ground_contact_balance_pct));

  // Zoom the chart to one kilometre when its number in the splits table is chosen.
  function zoomToSplit(split: Split) {
    const startIndex = run.points.findIndex(
      (p) => p.elapsed_s >= split.fromSec,
    );
    let endIndex = run.points.length - 1;
    while (endIndex > 0 && run.points[endIndex].elapsed_s > split.toSec)
      endIndex--;
    if (startIndex >= 0 && endIndex > startIndex)
      setRange({ startIndex, endIndex });
  }

  return (
    <div className="run">
      <header className="run-header">
        <div className="run-heading">
          <h1>Run on {formatDate(run.start_time)}</h1>
          <p className="run-muted">
            Runner {run.runner_id}, recorded on {run.device_model}. {sample ? "Sample data" : "Saved run"} ({id}).
          </p>
        </div>
        <button
          className="run-export"
          type="button"
          onClick={() => downloadRunCsv(run)}
        >
          Export CSV
        </button>
      </header>

      <section
        className="run-tiles"
        aria-label={range ? "Summary of the selected part" : "Summary"}
      >
        <Tile
          label="Distance"
          value={`${(shownDistanceM / 1000).toFixed(2)} km`}
        />
        <Tile label="Time" value={formatDuration(shownDurationS)} />
        <Tile label="Avg cadence" value={show(shownCadence, "spm")} />
        <Tile label="Avg heart rate" value={show(shownHeartRate, "bpm")} />
      </section>
      {range && (
        <p className="run-range-note" role="status">
          These numbers are for the selected part of the run,{" "}
          {formatDuration(shownFromSec)} to {formatDuration(shownToSec)}.{" "}
          <button
            type="button"
            className="run-range-reset"
            onClick={() => setRange(null)}
          >
            Show the whole run
          </button>
        </p>
      )}

      <CadenceChart data={cadenceData} range={range} onRangeChange={setRange} />

      <div className="run-columns">
        <section className="run-card">
          {detail ? (
            <>
              <h2>
                Detail for {formatDuration(shownFromSec)} to{" "}
                {formatDuration(shownToSec)}
              </h2>
              <div className="run-detail-bar">
                <div
                  className="run-switch"
                  role="group"
                  aria-label="Split the selected part by"
                >
                  <button
                    type="button"
                    aria-pressed={detailMode === "distance"}
                    onClick={() => setDetailMode("distance")}
                  >
                    By distance
                  </button>
                  <button
                    type="button"
                    aria-pressed={detailMode === "time"}
                    onClick={() => setDetailMode("time")}
                  >
                    By time
                  </button>
                </div>
                <span className="run-muted">
                  One row every{" "}
                  {detailMode === "distance"
                    ? `${detail.step} m`
                    : `${detail.step} s`}
                </span>
              </div>
              <div className="run-scroll">
                <table className="run-table">
                  <thead>
                    <tr>
                      <th>From</th>
                      <th>Time</th>
                      <th>Distance</th>
                      <th>Cadence</th>
                      <th>Heart rate</th>
                    </tr>
                  </thead>
                  <tbody>
                    {detail.rows.map((row) => (
                      <tr key={row.label}>
                        <td>{row.label}</td>
                        <td>{formatDuration(row.durationSec)}</td>
                        <td>
                          {row.distanceM === null
                            ? "-"
                            : `${Math.round(row.distanceM)} m`}
                        </td>
                        <td>
                          <CadenceCell cadence={row.cadence} />
                        </td>
                        <td>{row.heartRate ?? "-"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <button
                type="button"
                className="run-range-reset"
                onClick={() => setRange(null)}
              >
                Show the whole run
              </button>
            </>
          ) : (
            <>
              <h2>Splits</h2>
              <p className="run-muted run-hint">
                Choose a kilometre to zoom the chart to it.
              </p>
              <div className="run-scroll">
                <table className="run-table">
                  <thead>
                    <tr>
                      <th>Km</th>
                      <th>Time</th>
                      <th>Cadence</th>
                      <th>Heart rate</th>
                    </tr>
                  </thead>
                  <tbody>
                    {splits.map((split) => (
                      <tr key={split.km}>
                        <td>
                          <button
                            type="button"
                            className="run-split-zoom"
                            onClick={() => zoomToSplit(split)}
                            aria-label={`Zoom the chart to kilometre ${split.km}`}
                          >
                            {split.km}
                          </button>
                        </td>
                        <td>{formatDuration(split.durationSec)}</td>
                        <td>
                          <CadenceCell cadence={split.cadence} />
                        </td>
                        <td>{split.heartRate ?? "-"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </section>

        <section className="run-card">
          <h2>Running dynamics{range ? " (selected part)" : ""}</h2>
          <dl className="run-list">
            <dt>Cadence</dt>
            <dd>{show(shownCadence, "spm")}</dd>
            <dt>Stride length</dt>
            <dd>{show(strideLength, "m", 2)}</dd>
            <dt>Vertical oscillation</dt>
            <dd>{show(verticalOscillation, "cm", 1)}</dd>
            <dt>Vertical ratio</dt>
            <dd>
              {verticalRatio === null
                ? "No data"
                : `${verticalRatio.toFixed(1)}%`}
            </dd>
            <dt>Ground contact time</dt>
            <dd>{show(groundContact, "ms")}</dd>
            <dt>Ground contact balance</dt>
            <dd>
              {balanceLeft === null
                ? "No data"
                : `${balanceLeft.toFixed(1)}% L / ${(100 - balanceLeft).toFixed(1)}% R`}
            </dd>
          </dl>
        </section>
      </div>
    </div>
  );
}
