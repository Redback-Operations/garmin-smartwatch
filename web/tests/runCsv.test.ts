import assert from "node:assert/strict";
import test from "node:test";
import sampleRun1 from "../sample-data/R001_run1.json" with { type: "json" };
import sampleRun2 from "../sample-data/R001_run2.json" with { type: "json" };
import type { RunPoint } from "../src/types/run.ts";
import { buildRunCsv } from "../src/utils/runCsv.ts";

const header = "Runner ID,Device model,Height,Body mass,Date,Time,Feedback hidden/visible,Speed,Heart rate,Distance,Altitude,Cadence,Vertical oscillation,Stride length,Ground contact time";

const missingPoint: RunPoint = {
  elapsed_s: 0,
  cadence_spm: null,
  speed_mps: null,
  heart_rate: null,
  distance_m: null,
};

test("exports exactly 15 ordered columns and all recorded points from both runs", () => {
  const checkFixture = (run: typeof sampleRun1, expectedCount: number) => {
    const [actualHeader, ...rows] = buildRunCsv(run).slice(1, -2).split("\r\n");
    assert.equal(actualHeader, header);
    assert.equal(rows.length, expectedCount);
    const cells = rows.map((row) => row.split(","));
    for (const row of cells) {
      assert.equal(row.length, 15);
      assert.deepEqual(row.slice(0, 4), ["R001", "Forerunner 735XT", "1.75", "76"]);
      assert.equal(row[6], '""');
    }
    return cells;
  };

  const firstRun = checkFixture(sampleRun1, 294);
  const secondRun = checkFixture(sampleRun2, 277);
  assert.deepEqual(firstRun[0].slice(4, 11), [
    "2017-04-30", "05:39:20", '""', "0", "66", "0.4", "-7.8",
  ]);
  assert.deepEqual(firstRun.at(-1)?.slice(4, 11), [
    "2017-04-30", "06:01:56", '""', "3.807", "191", "5006.56", "26.6",
  ]);
  assert.equal(secondRun[113][10], "0");
});

test("writes missing cells as quoted blanks and preserves zero values", () => {
  const run = {
    ...sampleRun1,
    height_m: null,
    body_mass_kg: 0,
    points: [{ ...missingPoint, cadence_spm: 0, altitude_m: -2.5 }],
  };
  const row = buildRunCsv(run).split("\r\n")[1];
  assert.equal(row, 'R001,Forerunner 735XT,"",0,2017-04-30,05:39:20,"","","","",-2.5,0,"","",""');
});

test("maps both feedback states and independent UTC dates across midnight", () => {
  const states = [true, 1, false, 0, null, undefined, 2];
  const run = {
    ...sampleRun1,
    start_time: "2017-04-30 23:59:59",
    points: states.map((feedback_visible, index) => ({
      ...missingPoint,
      elapsed_s: index === 0 ? 0 : index + 1,
      feedback_visible,
    })),
  };
  const rows = buildRunCsv(run).split("\r\n").slice(1, -1);
  assert.deepEqual(rows.map((row) => row.split(",")[6]), [
    "visible", "visible", "hidden", "hidden", '""', '""', '""',
  ]);
  assert.deepEqual(rows.slice(0, 2).map((row) => row.split(",").slice(4, 6)), [
    ["2017-04-30", "23:59:59"],
    ["2017-05-01", "00:00:01"],
  ]);
});

test("escapes commas, quotes, and line breaks and includes a UTF-8 BOM and CRLF", () => {
  const run = { ...sampleRun1, device_model: 'Fóo, "Bar"\r\nBaz', points: [missingPoint] };
  const csv = buildRunCsv(run);
  assert.ok(csv.startsWith("\uFEFF" + header + "\r\n"));
  assert.ok(csv.includes('\r\nR001,"Fóo, ""Bar""\r\nBaz",1.75,76,'));
  assert.ok(csv.endsWith("\r\n"));
});

test("writes formula-like text as literal and excludes sensitive fields", () => {
  const run = {
    ...sampleRun1,
    runner_id: " =1+2",
    device_model: "@SUM(A1)",
    name: "private-name",
    serial_number: "private-serial",
    points: [{ ...missingPoint, position_lat: 87.12345, position_long: 89.76543 }],
  };
  const csv = buildRunCsv(run);
  assert.ok(csv.includes("\r\n' =1+2,'@SUM(A1),"));
  assert.doesNotMatch(csv, /private-name|private-serial|87\.12345|89\.76543/);
});
