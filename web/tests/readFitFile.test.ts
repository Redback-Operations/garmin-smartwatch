// Tests for WEB-05 (src/utils/readFitFile.ts)
// Run with: node --test tests/readFitFile.test.ts
import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
import { Decoder, Encoder, Profile, Stream } from "@garmin/fitsdk";
import { readFitFile } from "../src/utils/readFitFile.ts";

// A real running file from the repo (Instinct, has GPS and a serial number)
const realFile = new Uint8Array(fs.readFileSync("../TestingData/12391773953_ACTIVITY.fit"));

// Make a small fake run with running dynamics, GPS and a serial number.
// Our real test files don't have running dynamics, so we build one here.
function makeFakeRun(withHeartRate = true): Uint8Array {
  const start = new Date("2026-01-01T08:00:00Z");
  const encoder = new Encoder();

  encoder.onMesg(Profile.MesgNum.FILE_ID, {
    type: "activity",
    manufacturer: "garmin",
    product: 2158, // Forerunner 735XT
    serialNumber: 123456789,
    timeCreated: start,
  });
  encoder.onMesg(Profile.MesgNum.USER_PROFILE, {
    friendlyName: "Test Person",
    height: 1.75,
    weight: 76,
  });

  for (let i = 0; i < 3; i++) {
    encoder.onMesg(Profile.MesgNum.RECORD, {
      timestamp: new Date(start.getTime() + i * 5000),
      positionLat: 500000000,
      positionLong: 600000000,
      distance: i * 15,
      enhancedSpeed: 3.0,
      heartRate: withHeartRate ? 150 : undefined,
      cadence: 84,
      fractionalCadence: 0.5,
      stepLength: 1320,
      verticalOscillation: 99,
      stanceTime: 254,
    });
  }

  encoder.onMesg(Profile.MesgNum.SESSION, {
    timestamp: new Date(start.getTime() + 10000),
    startTime: start,
    sport: "running",
    totalTimerTime: 10,
    totalDistance: 30,
    avgCadence: 84, // read back as avgRunningCadence for runs
    avgFractionalCadence: 0.5,
    avgHeartRate: withHeartRate ? 150 : undefined,
    startPositionLat: 500000000,
    startPositionLong: 600000000,
  });

  return encoder.close();
}

// The only fields a run is allowed to have
const allowedSummaryFields = [
  "runner_id", "device_model", "start_time", "duration_s", "distance_m",
  "avg_cadence_spm", "avg_heart_rate", "height_m", "body_mass_kg", "points",
];
const allowedPointFields = [
  "elapsed_s", "cadence_spm", "speed_mps", "heart_rate", "distance_m", "altitude_m",
  "stride_length_m", "vertical_oscillation_cm", "ground_contact_ms", "feedback_visible",
];

test("removes GPS, the serial number and names", () => {
  const files = [realFile, makeFakeRun()];
  for (const file of files) {
    const run = readFitFile(file, "R999");

    // Only allowed fields, so nothing else (like GPS) can sneak in
    for (const field of Object.keys(run)) {
      assert.ok(allowedSummaryFields.includes(field), "Unexpected field: " + field);
    }
    for (const point of run.points) {
      for (const field of Object.keys(point)) {
        assert.ok(allowedPointFields.includes(field), "Unexpected field: " + field);
      }
    }
  }

  // Also check that the actual private values are gone
  const fakeText = JSON.stringify(readFitFile(makeFakeRun(), "R999"));
  assert.ok(!fakeText.includes("500000000"), "GPS value found");
  assert.ok(!fakeText.includes("600000000"), "GPS value found");
  assert.ok(!fakeText.includes("123456789"), "serial number found");
  assert.ok(!fakeText.includes("Test Person"), "name found");
});

test("doubles the cadence and adds the fraction", () => {
  const run = readFitFile(makeFakeRun(), "R999");
  // (84 + 0.5) x 2 = 169
  assert.equal(run.points[0].cadence_spm, 169);
  assert.equal(run.avg_cadence_spm, 169);
});

test("cadence matches the raw file for every point of a real run", () => {
  const run = readFitFile(realFile, "R999");
  const decoder = new Decoder(Stream.fromByteArray(realFile));
  const raw = decoder.read().messages.recordMesgs;

  assert.equal(run.points.length, raw.length);
  for (let i = 0; i < raw.length; i++) {
    if (raw[i].cadence === undefined) {
      assert.equal(run.points[i].cadence_spm, null);
    } else {
      const expected = (raw[i].cadence + (raw[i].fractionalCadence ?? 0)) * 2;
      assert.equal(run.points[i].cadence_spm, expected);
    }
  }
});

test("converts running dynamics to metres, cm and ms", () => {
  const run = readFitFile(makeFakeRun(), "R999");
  const point = run.points[0];
  assert.equal(point.stride_length_m, 1.32);
  assert.equal(point.vertical_oscillation_cm, 9.9);
  assert.equal(point.ground_contact_ms, 254);
});

test("keeps the summary fields we are allowed to keep", () => {
  const run = readFitFile(makeFakeRun(), "R999");
  assert.equal(run.runner_id, "R999");
  assert.equal(run.device_model, "Forerunner 735XT");
  assert.equal(run.start_time, "2026-01-01 08:00:00");
  assert.equal(run.duration_s, 10);
  assert.equal(run.distance_m, 30);
  assert.equal(run.height_m, 1.75);
  assert.equal(run.body_mass_kg, 76);
  assert.deepEqual(
    run.points.map((point) => point.elapsed_s),
    [0, 5, 10],
  );
});

test("running dynamics are empty (null) when the watch did not record them", () => {
  const run = readFitFile(realFile, "R999");
  assert.equal(run.points[10].stride_length_m, null);
  assert.equal(run.points[10].vertical_oscillation_cm, null);
  assert.equal(run.points[10].ground_contact_ms, null);
});

test("gives a clear error for a file that is not a FIT file", () => {
  const notFit = new TextEncoder().encode("hello, this is not a fit file");
  assert.throws(() => readFitFile(notFit, "R999"), /not a FIT file/);
});

test("average heart rate is empty (null), not 0, when the file has no heart rate", () => {
  const run = readFitFile(makeFakeRun(false), "R999");
  assert.equal(run.avg_heart_rate, null);
  assert.equal(run.points[0].heart_rate, null);

  // And it is still there when the file does have heart rate
  const runWithHeartRate = readFitFile(makeFakeRun(true), "R999");
  assert.equal(runWithHeartRate.avg_heart_rate, 150);
});
