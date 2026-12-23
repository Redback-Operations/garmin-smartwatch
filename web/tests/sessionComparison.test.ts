import assert from "node:assert/strict";
import test from "node:test";

import {
  canCompareSessions,
  comparisonValue,
} from "../src/utils/sessionComparison.ts";

test("allows two different sessions", () => {
  assert.equal(canCompareSessions("run-1", "run-2"), true);
});

test("rejects the same session twice", () => {
  assert.equal(canCompareSessions("run-1", "run-1"), false);
});

test("rejects an empty session selection", () => {
  assert.equal(canCompareSessions("", "run-2"), false);
  assert.equal(canCompareSessions("run-1", ""), false);
});

test("calculates positive differences", () => {
  assert.equal(comparisonValue(100, 110, "sec"), "+10.0 sec (+10.0%)");
});

test("calculates negative differences", () => {
  assert.equal(comparisonValue(100, 95, "sec"), "-5.0 sec (-5.0%)");
});

test("preserves small distance differences", () => {
  assert.equal(
    comparisonValue(5.007, 5.004, "km", 3),
    "-0.003 km (-0.1%)",
  );
});

test("returns No data when a measurement is missing", () => {
  assert.equal(comparisonValue(null, 110, "bpm"), "No data");
  assert.equal(comparisonValue(100, null, "bpm"), "No data");
});

test("rejects invalid measurements", () => {
  assert.equal(comparisonValue(0, 110, "bpm"), "No data");
  assert.equal(comparisonValue(100, -1, "bpm"), "No data");
  assert.equal(comparisonValue(Number.NaN, 110, "bpm"), "No data");
  assert.equal(
    comparisonValue(100, Number.POSITIVE_INFINITY, "bpm"),
    "No data",
  );
});
