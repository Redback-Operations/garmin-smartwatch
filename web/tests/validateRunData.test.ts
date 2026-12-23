import assert from "node:assert/strict";
import test from "node:test";
import { validateRunData } from "../src/utils/validateRunData.ts";
import type { RunData } from "../src/types/run.ts";

function makeRun(): RunData {
  return {
    runner_id: "R001",
    device_model: "Test watch",
    start_time: "2026-01-01 08:00:00",
    duration_s: 10,
    distance_m: 30,
    avg_cadence_spm: 169,
    avg_heart_rate: 150,
    points: [
      {
        elapsed_s: 0,
        cadence_spm: 169,
        speed_mps: 3,
        heart_rate: 150,
        distance_m: 0,
      },
      {
        elapsed_s: 5,
        cadence_spm: 169,
        speed_mps: 3,
        heart_rate: 150,
        distance_m: 15,
      },
    ],
  };
}

test("passes when run data is valid and measurements are present", () => {
  const report = validateRunData(makeRun());

  assert.equal(report.status, "passed");
  assert.equal(report.issues.length, 0);
  assert.equal(report.warnings.length, 0);
});

test("warns when optional measurements are missing", () => {
  const run = makeRun();
  run.points.forEach((point) => {
    point.heart_rate = null;
    point.cadence_spm = null;
  });

  const report = validateRunData(run);

  assert.equal(report.status, "warnings");
  assert.equal(report.warnings.length, 2);
  assert.equal(report.issues.length, 0);
});

test("reports invalid summary values", () => {
  const run = makeRun();
  run.duration_s = -1;
  run.distance_m = Number.NaN;

  const report = validateRunData(run);

  assert.equal(report.status, "issues");
  assert.ok(report.issues.some((issue) => issue.code === "invalid-duration"));
  assert.ok(report.issues.some((issue) => issue.code === "invalid-distance"));
});

test("reports timestamps that move backwards", () => {
  const run = makeRun();
  run.points[1].elapsed_s = -1;

  const report = validateRunData(run);

  assert.equal(report.status, "issues");
  assert.ok(report.issues.some((issue) => issue.code === "invalid-elapsed-time"));
});

test("reports invalid measurement values", () => {
  const run = makeRun();
  run.points[0].speed_mps = -2;

  const report = validateRunData(run);

  assert.equal(report.status, "issues");
  assert.ok(report.issues.some((issue) => issue.code === "invalid-measurement"));
});

test("reports an empty run", () => {
  const run = makeRun();
  run.points = [];

  const report = validateRunData(run);

  assert.equal(report.status, "issues");
  assert.ok(report.issues.some((issue) => issue.code === "no-records"));
});

test("reports elapsed times that are out of order", () => {
  const run = makeRun();
  run.points.push({
    elapsed_s: 3,
    cadence_spm: 169,
    speed_mps: 3,
    heart_rate: 150,
    distance_m: 9,
  });

  const report = validateRunData(run);

  assert.equal(report.status, "issues");
  assert.ok(report.issues.some((issue) => issue.code === "unordered-timestamps"));
});

test("reports an invalid start time", () => {
  const run = makeRun();
  run.start_time = "not-a-date";

  const report = validateRunData(run);

  assert.equal(report.status, "issues");
  assert.ok(report.issues.some((issue) => issue.code === "invalid-start-time"));
});
