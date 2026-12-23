import type { RunData, RunPoint } from "../types/run";

export type QualityFinding = {
  code: string;
  message: string;
};

export type RunQualityReport = {
  issues: QualityFinding[];
  warnings: QualityFinding[];
  status: "passed" | "warnings" | "issues";
};

export function validateRunData(run: RunData): RunQualityReport {
  const issues: QualityFinding[] = [];
  const warnings: QualityFinding[] = [];

  if (!Number.isFinite(run.duration_s) || run.duration_s < 0) {
    issues.push({
      code: "invalid-duration",
      message: "Run duration is missing or invalid.",
    });
  }

  if (!Number.isFinite(run.distance_m) || run.distance_m < 0) {
    issues.push({
      code: "invalid-distance",
      message: "Run distance is missing or invalid.",
    });
  }

  if (!run.start_time || Number.isNaN(Date.parse(run.start_time.replace(" ", "T") + "Z"))) {
    issues.push({
      code: "invalid-start-time",
      message: "Run start time is missing or invalid.",
    });
  }

  if (!Array.isArray(run.points) || run.points.length === 0) {
    issues.push({
      code: "no-records",
      message: "The run contains no recorded data points.",
    });
  } else {
    let previousElapsed = -Infinity;

    run.points.forEach((point: RunPoint, index) => {
      if (!Number.isFinite(point.elapsed_s) || point.elapsed_s < 0) {
        issues.push({
          code: "invalid-elapsed-time",
          message: `Data point ${index + 1} has an invalid elapsed time.`,
        });
      } else if (point.elapsed_s < previousElapsed) {
        issues.push({
          code: "unordered-timestamps",
          message: "Recording timestamps are not in chronological order.",
        });
      }

      if (Number.isFinite(point.elapsed_s)) {
        previousElapsed = point.elapsed_s;
      }

      const numericFields: (keyof RunPoint)[] = [
        "cadence_spm",
        "speed_mps",
        "heart_rate",
        "distance_m",
        "stride_length_m",
        "vertical_oscillation_cm",
        "ground_contact_ms",
      ];

      for (const field of numericFields) {
        const value = point[field];

        if (value !== null && value !== undefined) {
          if (typeof value !== "number" || !Number.isFinite(value) || value < 0) {
            issues.push({
              code: "invalid-measurement",
              message: `Data point ${index + 1} contains an invalid ${field} value.`,
            });
          }
        }
      }
    });

    if (run.points.every((point) => point.heart_rate == null)) {
      warnings.push({
        code: "missing-heart-rate",
        message: "No heart rate measurements were recorded.",
      });
    }

    if (run.points.every((point) => point.cadence_spm == null)) {
      warnings.push({
        code: "missing-cadence",
        message: "No cadence measurements were recorded.",
      });
    }
  }

  const status =
    issues.length > 0 ? "issues" : warnings.length > 0 ? "warnings" : "passed";

  return { issues, warnings, status };
}
