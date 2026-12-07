import type { RunData, RunPoint } from "../types/run";

type CsvValue = string | number | null | undefined;

type Row = {
  run: RunData;
  point: RunPoint;
  date?: string;
  time?: string;
};

const columns: ReadonlyArray<readonly [string, (row: Row) => CsvValue]> = [
  ["Runner ID", ({ run }) => run.runner_id],
  ["Device model", ({ run }) => run.device_model],
  ["Height", ({ run }) => run.height_m],
  ["Body mass", ({ run }) => run.body_mass_kg],
  ["Date", ({ date }) => date],
  ["Time", ({ time }) => time],
  ["Feedback hidden/visible", ({ point }) => feedbackLabel(point.feedback_visible)],
  ["Speed", ({ point }) => point.speed_mps],
  ["Heart rate", ({ point }) => point.heart_rate],
  ["Distance", ({ point }) => point.distance_m],
  ["Altitude", ({ point }) => point.altitude_m],
  ["Cadence", ({ point }) => point.cadence_spm],
  ["Vertical oscillation", ({ point }) => point.vertical_oscillation_cm],
  ["Stride length", ({ point }) => point.stride_length_m],
  ["Ground contact time", ({ point }) => point.ground_contact_ms],
];

function feedbackLabel(value: RunPoint["feedback_visible"]) {
  if (value === true || value === 1) return "visible";
  if (value === false || value === 0) return "hidden";
  return undefined;
}

function csvCell(value: CsvValue): string {
  if (typeof value === "number") return Number.isFinite(value) ? String(value) : '""';
  if (!value) return '""';

  // An apostrophe makes formula-like text literal in spreadsheet apps.
  const safeValue = /^(?:[\t\r\n]|\s*[=+\-@])/u.test(value) ? "'" + value : value;
  return /[",\r\n]/.test(safeValue) ? '"' + safeValue.replaceAll('"', '""') + '"' : safeValue;
}

function startTimeUtc(value: string): number {
  const iso = value.replace(" ", "T");
  return Date.parse(/(?:Z|[+-]\d{2}:?\d{2})$/i.test(iso) ? iso : iso + "Z");
}

export function buildRunCsv(run: RunData): string {
  // The current fixtures assume the FIT session start aligns with the first
  // FIT record, which is the reference for elapsed_s.
  const start = startTimeUtc(run.start_time);
  const header = columns.map(([label]) => label).join(",");
  const records = run.points.map((point) => {
    const timestamp = new Date(start + point.elapsed_s * 1000);
    const iso = Number.isFinite(timestamp.getTime()) ? timestamp.toISOString() : "";
    const [date, time] = iso.split("T");
    const row = { run, point, date, time: time?.slice(0, 8) };
    return columns.map(([, select]) => csvCell(select(row))).join(",");
  });
  return "\uFEFF" + [header, ...records].join("\r\n") + "\r\n";
}
