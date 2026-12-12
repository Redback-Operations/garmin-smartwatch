import assert from "node:assert/strict";
import test from "node:test";
import { Decoder, Stream } from "@garmin/fitsdk";
import { generateFitFixture, scenarios } from "../scripts/generate-fit-fixture.mjs";
import { readFitFile } from "../src/utils/readFitFile.ts";
function read(options) {
  return readFitFile(generateFitFixture(options), "R999");
}
test("GEN01: all supported scenarios produce FIT files", () => {
  for (const scenario of scenarios) {
    const bytes = generateFitFixture({ scenario });
    const decoder = new Decoder(Stream.fromByteArray(bytes));
    assert.equal(decoder.isFIT(), true, scenario);
    assert.equal(decoder.checkIntegrity(), scenario !== "corrupted", scenario);
  }
});
test("GEN02: normal run contains correct metrics", () => {
  const run = read({ scenario: "normal" });
  assert.equal(run.duration_s, 60);
  assert.equal(run.distance_m, 180);
  assert.equal(run.avg_cadence_spm, 169);
  assert.equal(run.avg_heart_rate, 150);
  assert.equal(run.points.length, 13);
});
test("GEN03: short run contains two samples", () => {
  const run = read({ scenario: "short" });
  assert.equal(run.duration_s, 5);
  assert.equal(run.points.length, 2);
  assert.equal(run.distance_m, 15);
});
test("GEN04: paused run preserves active time and distance", () => {
  const run = read({
    scenario: "paused",
    duration: 10,
    interval: 5,
    pause: 15,
  });
  assert.equal(run.duration_s, 10);
  assert.equal(run.distance_m, 30);
  assert.deepEqual(run.points.map(p => p.elapsed_s), [0, 5, 20, 25]);
  assert.deepEqual(run.points.map(p => p.distance_m), [0, 15, 15, 30]);
});
test("GEN05: missing heart rate remains null", () => {
  const run = read({ scenario: "missing-heart-rate" });
  assert.equal(run.avg_heart_rate, null);
  assert.ok(run.points.every(p => p.heart_rate === null));
});
test("GEN06: missing cadence remains null", () => {
  const run = read({ scenario: "missing-cadence" });
  assert.equal(run.avg_cadence_spm, null);
  assert.ok(run.points.every(p => p.cadence_spm === null));
});
test("GEN07: corrupted files are rejected", () => {
  assert.throws(() => read({ scenario: "corrupted" }), /damaged/);
});
test("GEN08: cycling activities are rejected", () => {
  assert.throws(() => read({ scenario: "cycling" }), /not a run/);
});
test("GEN09: custom settings produce expected metrics", () => {
  const run = read({
    scenario: "custom",
    duration: 120,
    interval: 10,
    cadence: 181,
    heartRate: 165,
    speed: 4,
  });
  assert.equal(run.duration_s, 120);
  assert.equal(run.distance_m, 480);
  assert.equal(run.avg_cadence_spm, 181);
  assert.equal(run.avg_heart_rate, 165);
  assert.equal(run.points.length, 13);
});
test("GEN10: invalid settings are rejected", () => {
  for (const options of [
    { duration: 0 },
    { interval: 0 },
    { cadence: -1 },
    { heartRate: 300 },
    { speed: -1 },
    { duration: 1.5 },
    { scenario: "unknown" },
    { scenario: "paused", duration: 1 },
  ]) {
    assert.throws(() => generateFitFixture(options));
  }
});
test("GEN11: identical settings produce identical files", () => {
  assert.deepEqual(
    generateFitFixture({ scenario: "normal" }),
    generateFitFixture({ scenario: "normal" }),
  );
});
test("GEN12: generated files contain no personal identifiers", () => {
  const bytes = generateFitFixture();
  const decoder = new Decoder(Stream.fromByteArray(bytes));
  const { messages, errors } = decoder.read();
  assert.equal(errors.length, 0);
  assert.equal(messages.fileIdMesgs[0].serialNumber, undefined);
  assert.equal(messages.userProfileMesgs?.length ?? 0, 0);
  for (const point of messages.recordMesgs) {
    assert.equal(point.positionLat, undefined);
    assert.equal(point.positionLong, undefined);
  }
});

import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
test("GEN13: CLI generates a custom FIT file", () => {
  const dir = mkdtempSync(join(tmpdir(), "fit-cli-"));
  try {
    const output = join(dir, "custom.fit");
    execFileSync(process.execPath, [
      "scripts/generate-fit-fixture.mjs",
      "--scenario", "custom",
      "--duration", "120",
      "--cadence", "181",
      "--heart-rate", "165",
      "--output", output,
    ]);
    const run = readFitFile(readFileSync(output), "R999");
    assert.equal(run.duration_s, 120);
    assert.equal(run.avg_cadence_spm, 181);
    assert.equal(run.avg_heart_rate, 165);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
test("GEN14: CLI protects existing files from being overwritten", () => {
  const dir = mkdtempSync(join(tmpdir(), "fit-cli-"));
  try {
    const output = join(dir, "protected.fit");
    const args = [
      "scripts/generate-fit-fixture.mjs",
      "--output", output,
    ];
    execFileSync(process.execPath, args);
    const original = readFileSync(output);
    const result = spawnSync(process.execPath, [
      ...args,
      "--duration", "120",
    ]);
    assert.equal(result.status, 1);
    assert.match(result.stderr.toString(), /EEXIST/);
    assert.deepEqual(readFileSync(output), original);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
