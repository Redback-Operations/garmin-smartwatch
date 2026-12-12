-- Database tables for the Garmin web dashboard
-- runs: one row for each run
-- run_points: one row for each moment of a run
-- We do not store names, GPS or the watch serial number.

CREATE TABLE runs (
    id INTEGER PRIMARY KEY,
    runner_id TEXT,
    device_model TEXT,
    start_time TEXT,
    uploaded_at TEXT,
    duration_s INTEGER,
    distance_m REAL,
    avg_cadence_spm REAL,
    avg_heart_rate REAL,
    height_m REAL,
    body_mass_kg REAL,
    target_cadence_spm REAL,
    pct_in_zone_visible REAL,
    pct_in_zone_hidden REAL
);

CREATE TABLE run_points (
    id INTEGER PRIMARY KEY,
    run_id INTEGER,
    elapsed_s INTEGER,
    cadence_spm REAL,
    speed_mps REAL,
    heart_rate REAL,
    distance_m REAL,
    altitude_m REAL,
    stride_length_m REAL,
    vertical_oscillation_cm REAL,
    ground_contact_ms REAL,
    feedback_visible INTEGER,
    FOREIGN KEY (run_id) REFERENCES runs(id)
);

-- Index so the points of one run can be read quickly in time order
CREATE INDEX idx_run_points_run_time ON run_points (run_id, elapsed_s);