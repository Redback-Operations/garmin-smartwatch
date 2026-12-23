// Shape of the WEB-15 sample run files in web/sample-data.
export type RunPoint = {
  elapsed_s: number;
  cadence_spm: number | null;
  speed_mps: number | null;
  heart_rate: number | null;
  distance_m: number | null;
  altitude_m?: number | null;
  feedback_visible?: boolean | number | null;
  stride_length_m?: number | null;
  vertical_oscillation_cm?: number | null;
  ground_contact_ms?: number | null;
  // Not in the sample files yet. Shown as "No data" until the files include it.
  ground_contact_balance_pct?: number | null;
};

export type RunData = {
  runner_id: string;
  device_model: string;
  start_time: string;
  height_m?: number | null;
  body_mass_kg?: number | null;
  duration_s: number;
  distance_m: number;
  avg_cadence_spm: number | null;
  avg_heart_rate: number | null;
  points: RunPoint[];
};

// Summary of a saved run returned by GET /api/sessions (WEB-08).
export type RunSummary = Pick<
  RunData,
  | "runner_id"
  | "start_time"
  | "distance_m"
  | "duration_s"
  | "avg_cadence_spm"
  | "avg_heart_rate"
> & {
  id: string;
  uploaded_at: string | null;
};

// Response returned by the sessions list API.
export type RunHistoryResponse = {
  runs: RunSummary[];
};
