import { useEffect, useMemo, useState } from "react";
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { RunHistoryResponse, RunSummary } from "../types/run";
import "./Trends.css";

type ProgressPoint = RunSummary & {
  paceSeconds: number | null;
  dateLabel: string;
};

function formatPace(seconds: number | null): string {
  if (seconds === null || !Number.isFinite(seconds) || seconds <= 0) return "No data";
  const rounded = Math.round(seconds);
  return `${Math.floor(rounded / 60)}:${String(rounded % 60).padStart(2, "0")} /km`;
}

function formatDuration(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return "No data";
  const total = Math.round(seconds);
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")}`;
}

function formatDate(value: string): string {
  const date = new Date(`${value.replace(" ", "T")}Z`);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString("en-AU", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

function average(values: (number | null)[]): number | null {
  const valid = values.filter(
    (value): value is number =>
      typeof value === "number" && Number.isFinite(value) && value > 0,
  );
  return valid.length
    ? valid.reduce((sum, value) => sum + value, 0) / valid.length
    : null;
}

function MetricCard({ label, value, note }: {
  label: string;
  value: string;
  note: string;
}) {
  return (
    <article className="progress-metric">
      <span>{label}</span>
      <strong>{value}</strong>
      <small>{note}</small>
    </article>
  );
}

export default function Trends() {
  const [runs, setRuns] = useState<RunSummary[]>([]);
  const [runnerId, setRunnerId] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);
  const [olderRunId, setOlderRunId] = useState("");
  const [newerRunId, setNewerRunId] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    async function loadRuns() {
      try {
        const response = await fetch("/api/sessions", {
          signal: controller.signal,
        });
        if (!response.ok) throw new Error("Could not load saved runs.");

        const data: RunHistoryResponse = await response.json();
        if (!Array.isArray(data.runs)) throw new Error("Invalid run data.");

        setRuns(data.runs);
        setRunnerId((current) =>
          current && data.runs.some((run) => run.runner_id === current)
            ? current
            : [...new Set(data.runs.map((run) => run.runner_id))].sort()[0] ?? "",
        );
        setError("");
      } catch {
        if (!controller.signal.aborted) {
          setError("Unable to load running data. Please try again.");
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    void loadRuns();
    return () => controller.abort();
  }, [retry]);

  const runnerIds = useMemo(
    () => [...new Set(runs.map((run) => run.runner_id))].sort(),
    [runs],
  );

  const progress = useMemo<ProgressPoint[]>(() => {
    return runs
      .filter((run) => run.runner_id === runnerId)
      .map((run) => ({
        ...run,
        paceSeconds:
          run.distance_m > 0 && run.duration_s > 0
            ? run.duration_s / (run.distance_m / 1000)
            : null,
        dateLabel: formatDate(run.start_time),
      }))
      .sort((a, b) => {
        const dateDifference =
          new Date(a.start_time.replace(" ", "T") + "Z").getTime() -
          new Date(b.start_time.replace(" ", "T") + "Z").getTime();
        return dateDifference || Number(a.id) - Number(b.id);
      });
  }, [runs, runnerId]);

  const effectiveOlderRunId = progress.some((run) => run.id === olderRunId)
    ? olderRunId
    : progress.length > 1 ? progress[progress.length - 2].id : "";

  const effectiveNewerRunId = progress.some((run) => run.id === newerRunId)
    ? newerRunId
    : progress.length > 0 ? progress[progress.length - 1].id : "";

  const olderRun = progress.find((run) => run.id === effectiveOlderRunId);
  const newerRun = progress.find((run) => run.id === effectiveNewerRunId);

  function comparisonValue(
    older: number | null,
    newer: number | null,
    unit: string,
    decimals = 1,
  ): string {
    if (
      older === null || newer === null ||
      !Number.isFinite(older) || !Number.isFinite(newer) ||
      older <= 0 || newer <= 0
    ) return "No data";

    const difference = newer - older;
    const percentage = (difference / older) * 100;
    const sign = difference > 0 ? "+" : "";
    return `${sign}${difference.toFixed(decimals)} ${unit} (${sign}${percentage.toFixed(1)}%)`;
  }

  const comparisonRows = olderRun && newerRun ? [
    {
      metric: "Distance",
      older: `${(olderRun.distance_m / 1000).toFixed(2)} km`,
      newer: `${(newerRun.distance_m / 1000).toFixed(2)} km`,
      change: comparisonValue(olderRun.distance_m / 1000, newerRun.distance_m / 1000, "km", 3),
    },
    {
      metric: "Duration",
      older: formatDuration(olderRun.duration_s),
      newer: formatDuration(newerRun.duration_s),
      change: comparisonValue(olderRun.duration_s, newerRun.duration_s, "sec"),
    },
    {
      metric: "Average pace",
      older: formatPace(olderRun.paceSeconds),
      newer: formatPace(newerRun.paceSeconds),
      change: comparisonValue(olderRun.paceSeconds, newerRun.paceSeconds, "sec/km"),
    },
    {
      metric: "Cadence",
      older: olderRun.avg_cadence_spm == null ? "No data" : `${Math.round(olderRun.avg_cadence_spm)} SPM`,
      newer: newerRun.avg_cadence_spm == null ? "No data" : `${Math.round(newerRun.avg_cadence_spm)} SPM`,
      change: comparisonValue(olderRun.avg_cadence_spm, newerRun.avg_cadence_spm, "SPM"),
    },
    {
      metric: "Heart rate",
      older: olderRun.avg_heart_rate == null ? "No data" : `${Math.round(olderRun.avg_heart_rate)} bpm`,
      newer: newerRun.avg_heart_rate == null ? "No data" : `${Math.round(newerRun.avg_heart_rate)} bpm`,
      change: comparisonValue(olderRun.avg_heart_rate, newerRun.avg_heart_rate, "bpm"),
    },
  ] : [];

  const totalDistance = progress.reduce(
    (sum, run) => sum + (Number.isFinite(run.distance_m) ? run.distance_m : 0),
    0,
  );
  const averagePace = average(progress.map((run) => run.paceSeconds));
  const averageCadence = average(progress.map((run) => run.avg_cadence_spm));
  const averageHeartRate = average(progress.map((run) => run.avg_heart_rate));

  if (loading) {
    return <p className="progress-state" role="status">Loading runner progress…</p>;
  }

  if (error) {
    return (
      <section className="progress-state" role="alert">
        <p>{error}</p>
        <button type="button" onClick={() => {
          setLoading(true);
          setRetry((value) => value + 1);
        }}>Try again</button>
      </section>
    );
  }

  if (runs.length === 0) {
    return (
      <section className="progress-state">
        <h1>Runner Progress</h1>
        <p>No saved runs are available yet. Upload a run to start tracking progress.</p>
      </section>
    );
  }

  return (
    <section className="runner-progress">
      <header className="progress-header">
        <div>
          <h1>Runner Progress</h1>
          <p>Track recorded running metrics across sessions.</p>
        </div>
        <label className="progress-runner-select">
          Runner ID
          <select value={runnerId} onChange={(event) => setRunnerId(event.target.value)}>
            {runnerIds.map((id) => <option key={id} value={id}>{id}</option>)}
          </select>
        </label>
      </header>

      <div className="progress-metrics">
        <MetricCard label="Recorded runs" value={String(progress.length)} note="Saved sessions" />
        <MetricCard label="Total distance" value={`${(totalDistance / 1000).toFixed(2)} km`} note="Across recorded runs" />
        <MetricCard label="Average pace" value={formatPace(averagePace)} note="Calculated from run duration and distance" />
        <MetricCard label="Average cadence" value={averageCadence === null ? "No data" : `${Math.round(averageCadence)} SPM`} note="Recorded session averages" />
        <MetricCard label="Average heart rate" value={averageHeartRate === null ? "No data" : `${Math.round(averageHeartRate)} bpm`} note="Recorded session averages" />
      </div>

      <div className="progress-charts">
        <article className="progress-card">
          <h2>Average pace</h2>
          <p>Minutes per kilometre. Lower values indicate a faster pace.</p>
          {progress.filter((run) => run.paceSeconds !== null).length < 2 ? (
            <p className="progress-no-data">At least two runs with valid distance and duration are needed to show a trend.</p>
          ) : (
            <ResponsiveContainer width="100%" height={260}>
              <LineChart data={progress.filter((run) => run.paceSeconds !== null)}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="dateLabel" tick={{ fontSize: 11 }} />
                <YAxis tickFormatter={(value: number) => formatPace(value)} width={75} domain={["auto", "auto"]} />
                <Tooltip labelFormatter={(label) => `Date: ${label}`} formatter={(value) => [formatPace(Number(value)), "Pace"]} />
                <Line type="monotone" dataKey="paceSeconds" name="Pace" stroke="#2563eb" strokeWidth={2} dot />
              </LineChart>
            </ResponsiveContainer>
          )}
        </article>

        <article className="progress-card">
          <h2>Average cadence</h2>
          <p>Recorded average steps per minute for each session.</p>
          {progress.filter((run) => run.avg_cadence_spm !== null && run.avg_cadence_spm > 0).length < 2 ? (
            <p className="progress-no-data">At least two runs with cadence data are needed to show a trend.</p>
          ) : (
            <ResponsiveContainer width="100%" height={260}>
              <LineChart data={progress}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="dateLabel" tick={{ fontSize: 11 }} />
                <YAxis unit=" SPM" width={65} />
                <Tooltip labelFormatter={(label) => `Date: ${label}`} />
                <Line type="monotone" dataKey="avg_cadence_spm" name="Cadence" stroke="#16845b" strokeWidth={2} connectNulls={false} dot />
              </LineChart>
            </ResponsiveContainer>
          )}
        </article>

        <article className="progress-card">
          <h2>Average heart rate</h2>
          <p>Recorded average beats per minute for each session.</p>
          {progress.filter((run) => run.avg_heart_rate !== null && run.avg_heart_rate > 0).length < 2 ? (
            <p className="progress-no-data">At least two runs with heart-rate data are needed to show a trend.</p>
          ) : (
            <ResponsiveContainer width="100%" height={260}>
              <LineChart data={progress}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="dateLabel" tick={{ fontSize: 11 }} />
                <YAxis unit=" bpm" width={65} />
                <Tooltip labelFormatter={(label) => `Date: ${label}`} />
                <Line type="monotone" dataKey="avg_heart_rate" name="Heart rate" stroke="#c45a45" strokeWidth={2} connectNulls={false} dot />
              </LineChart>
            </ResponsiveContainer>
          )}
        </article>
      </div>

      <article className="progress-card progress-history">
        <h2>Session history</h2>
        <div className="progress-table-wrap">
          <table>
            <thead>
              <tr>
                <th>Date (UTC)</th>
                <th>Distance</th>
                <th>Duration</th>
                <th>Average pace</th>
                <th>Cadence</th>
                <th>Heart rate</th>
              </tr>
            </thead>
            <tbody>
              {[...progress].reverse().map((run) => (
                <tr key={run.id}>
                  <td>{run.dateLabel}</td>
                  <td>{(run.distance_m / 1000).toFixed(2)} km</td>
                  <td>{formatDuration(run.duration_s)}</td>
                  <td>{formatPace(run.paceSeconds)}</td>
                  <td>{run.avg_cadence_spm == null ? "No data" : `${Math.round(run.avg_cadence_spm)} SPM`}</td>
                  <td>{run.avg_heart_rate == null ? "No data" : `${Math.round(run.avg_heart_rate)} bpm`}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </article>
      <article className="progress-card progress-comparison">
        <h2>Compare running sessions</h2>
        <p>Select two sessions from this runner to compare their recorded metrics.</p>
        {progress.length < 2 ? (
          <p className="progress-no-data">At least two saved sessions are needed for comparison.</p>
        ) : (
          <>
            <div className="progress-compare-selects">
              <label>
                First session
                <select value={effectiveOlderRunId} onChange={(event) => setOlderRunId(event.target.value)}>
                  {progress.map((run) => (
                    <option key={run.id} value={run.id}>{run.dateLabel} · {run.id}</option>
                  ))}
                </select>
              </label>
              <label>
                Second session
                <select value={effectiveNewerRunId} onChange={(event) => setNewerRunId(event.target.value)}>
                  {progress.map((run) => (
                    <option key={run.id} value={run.id}>{run.dateLabel} · {run.id}</option>
                  ))}
                </select>
              </label>
            </div>
            {effectiveOlderRunId === effectiveNewerRunId ? (
              <p className="progress-no-data">Choose two different sessions to compare.</p>
            ) : (
              <div className="progress-table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Metric</th>
                      <th>First session</th>
                      <th>Second session</th>
                      <th>Difference</th>
                    </tr>
                  </thead>
                  <tbody>
                    {comparisonRows.map((row) => (
                      <tr key={row.metric}>
                        <td>{row.metric}</td>
                        <td>{row.older}</td>
                        <td>{row.newer}</td>
                        <td>{row.change}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}
      </article>

      <p className="progress-footnote">
        Trends are calculated from saved session summaries. Missing measurements are shown as unavailable and are not estimated.
      </p>
    </section>
  );
}
