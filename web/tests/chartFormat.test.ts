import assert from "node:assert/strict";
import test from "node:test";
import { formatCadenceValue, formatElapsedMinutes, formatPercentInZone } from "../src/utils/chartFormat.ts";

test("shows elapsed time on the tooltip as minutes with one decimal", () => {
  assert.equal(formatElapsedMinutes(11.383333), "11.4 min");
  assert.equal(formatElapsedMinutes(0), "0.0 min");
  assert.equal(formatElapsedMinutes("5"), "5.0 min");
});

test("shows an empty tooltip label instead of NaN when the label is not a number", () => {
  assert.equal(formatElapsedMinutes(undefined), "");
  assert.equal(formatElapsedMinutes(null), "");
  assert.equal(formatElapsedMinutes("abc"), "");
  assert.equal(formatElapsedMinutes(""), "");
});

test("shows cadence on the tooltip in spm and missing values as No data", () => {
  assert.equal(formatCadenceValue(168), "168 spm");
  assert.equal(formatCadenceValue("172"), "172 spm");
  assert.equal(formatCadenceValue(undefined), "No data");
  assert.equal(formatCadenceValue(null), "No data");
  assert.equal(formatCadenceValue([150, 170]), "150 to 170 spm");
  assert.equal(formatCadenceValue([]), "No data");
});

test("shows time in target zone as a percentage, or No data like the run review page", () => {
  assert.equal(formatPercentInZone(55.4421), "55.4%");
  assert.equal(formatPercentInZone(0), "0.0%");
  assert.equal(formatPercentInZone(100), "100.0%");
  assert.equal(formatPercentInZone(null), "No data");
});
