
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import type {
  RunSummary,
  RunHistoryResponse,
} from "../types/run";
import "./RunHistory.css";

// Format the UTC activity timestamp returned by the API.
function formatDate(value: string): string {
  const date = new Date(value.replace(" ", "T") + "Z");

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return date.toLocaleDateString("en-AU", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

// Convert duration in seconds to a readable format.
function formatDuration(seconds: number): string {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const remainingSeconds = Math.floor(seconds % 60);

  const mm = String(minutes).padStart(2, "0");
  const ss = String(remainingSeconds).padStart(2, "0");

  return hours > 0
    ? `${hours}:${mm}:${ss}`
    : `${mm}:${ss}`;
}

export default function RunHistory() {
  const [runs, setRuns] = useState<RunSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [retry, setRetry] = useState(0);

  const navigate = useNavigate();

  useEffect(() => {
    const controller = new AbortController();

    async function loadRuns() {
      try {
        const response = await fetch("/api/sessions", {
          signal: controller.signal,
        });

        if (!response.ok) {
          throw new Error(`Request failed (${response.status})`);
        }

        const data: RunHistoryResponse = await response.json();

        if (!Array.isArray(data.runs)) {
          throw new Error("Invalid API response");
        }

        setRuns(data.runs);
        setError(null);
      } catch {
        if (!controller.signal.aborted) {
          setError(
            "Unable to load saved runs. Please try again."
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    void loadRuns();

    return () => controller.abort();
  }, [retry]);

  function retryLoading() {
    setLoading(true);
    setError(null);
    setRetry((previous) => previous + 1);
  }

  return (
    <section className="run-history">
      <header className="run-history-header">
        <div>
          <h1>Run History</h1>
          <p>View and review saved running sessions.</p>
        </div>

        <Link to="/upload" className="run-history-upload">
          Upload run
        </Link>
      </header>

      {loading ? (
        <div className="run-history-state" role="status">
          Loading saved runs...
        </div>
      ) : error ? (
        <div className="run-history-state" role="alert">
          <p>{error}</p>
          <button type="button" onClick={retryLoading}>
            Try again
          </button>
        </div>
      ) : runs.length === 0 ? (
        <div className="run-history-state">
          <h2>No saved runs</h2>
          <p>Upload a running session to get started.</p>
          <Link to="/upload">Upload a run</Link>
        </div>
      ) : (
        <>
          <p className="run-history-count">
            {runs.length} saved{" "}
            {runs.length === 1 ? "run" : "runs"}
            {" · Newest first"}
          </p>

          <div className="run-history-table-wrapper">
            <table className="run-history-table">
              <thead>
                <tr>
                  <th scope="col">Runner ID</th>
                  <th scope="col">Date (UTC)</th>
                  <th scope="col">Distance</th>
                  <th scope="col">Time</th>
                  <th scope="col">Avg. cadence</th>
                  <th scope="col">Action</th>
                </tr>
              </thead>

              <tbody>
                {runs.map((run) => {
                  const runPath =
                    `/runs/${encodeURIComponent(run.id)}`;

                  return (
                    <tr
                      key={run.id}
                      onClick={() => navigate(runPath)}
                    >
                      <td>{run.runner_id}</td>
                      <td>{formatDate(run.start_time)}</td>
                      <td>
                        {(run.distance_m / 1000).toFixed(2)} km
                      </td>
                      <td>{formatDuration(run.duration_s)}</td>
                      <td>
                        {run.avg_cadence_spm === null
                          ? "No data"
                          : `${Math.round(run.avg_cadence_spm)} SPM`}
                      </td>
                      <td>
                        <Link
                          to={runPath}
                          onClick={(event) =>
                            event.stopPropagation()
                          }
                          aria-label={
                            `Review run ${run.id} for ${run.runner_id}`
                          }
                        >
                          Review run →
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}
    </section>
  );
}
