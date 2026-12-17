
import assert from "node:assert/strict";

import fs from "node:fs";

import test from "node:test";

import { readFitFile } from "../src/utils/readFitFile.ts";

function loadFixture(name: string): Uint8Array {

  return new Uint8Array(

    fs.readFileSync(new URL(`./fixtures/${name}`, import.meta.url))

  );

}

test("TC05: reads a short running activity", () => {

  const run = readFitFile(loadFixture("TC05-short-run.fit"), "R999");

  assert.equal(run.points.length, 2);

  assert.equal(run.avg_cadence_spm, 169);

  assert.equal(run.duration_s, 5);

});

test("TC06: preserves elapsed time across a paused run", () => {

  const run = readFitFile(loadFixture("TC06-paused-run.fit"), "R999");

  assert.equal(run.points.length, 4);

  assert.equal(run.duration_s, 10);

  assert.deepEqual(

    run.points.map(point => point.elapsed_s),

    [0, 5, 20, 25]

  );

});

test("TC07: preserves missing heart rate as null", () => {

  const run = readFitFile(loadFixture("TC07-missing-heart-rate.fit"), "R999");

  assert.equal(run.points.length, 3);

  assert.equal(run.avg_heart_rate, null);

  assert.ok(run.points.every(point => point.heart_rate === null));

  assert.equal(run.avg_cadence_spm, 169);

});

test("TC08: rejects a corrupted FIT file", () => {

  assert.throws(

    () => readFitFile(loadFixture("TC08-corrupted.fit"), "R999"),

    /FIT file looks damaged/

  );

});

test("TC09: rejects unsupported cycling activities", () => {

  assert.throws(

    () => readFitFile(loadFixture("TC09-cycling.fit"), "R999"),

    /Only running activities are supported/

  );

});
