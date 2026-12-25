// Tests for WEB-12: feedback visible vs hidden
// Run with: node --test tests/feedback.test.ts
import assert from "node:assert/strict";
import test from "node:test";
import { Encoder, Profile, Utils } from "@garmin/fitsdk";
import { hasFeedbackData, hiddenPeriods, timeInZoneByFeedback } from "../src/utils/feedback.ts";
import { readFitFile } from "../src/utils/readFitFile.ts";

// A fake run from our watch app. WCH-13 saves target_cadence and feedback_visible
// as developer fields on each record. feedbackPattern gives feedback_visible for
// each record (1 = visible, 0 = hidden). swapKeys puts the two fields the other way
// round, to check we find feedback_visible by its name and not by its position.
function makeWatchAppRun(feedbackPattern: number[], swapKeys = false): Uint8Array {
  const developerId = { developerDataIndex: 0, applicationId: Array(16).fill(1), applicationVersion: 1 };
  const targetField = {
    developerDataIndex: 0,
    fieldDefinitionNumber: 0,
    fitBaseTypeId: Utils.FitBaseType.UINT16,
    fieldName: "target_cadence",
    units: "spm",
  };
  const feedbackField = {
    developerDataIndex: 0,
    fieldDefinitionNumber: 1,
    fitBaseTypeId: Utils.FitBaseType.UINT8,
    fieldName: "feedback_visible",
    units: "",
  };

  const targetKey = swapKeys ? 1 : 0;
  const feedbackKey = swapKeys ? 0 : 1;
  const encoder = new Encoder({
    fieldDescriptions: {
      [targetKey]: { developerDataIdMesg: developerId, fieldDescriptionMesg: targetField },
      [feedbackKey]: { developerDataIdMesg: developerId, fieldDescriptionMesg: feedbackField },
    },
  });

  const start = new Date("2026-01-01T08:00:00Z");
  encoder.onMesg(Profile.MesgNum.FILE_ID, { type: "activity", manufacturer: "garmin", product: 2158, timeCreated: start });
  encoder.onMesg(Profile.MesgNum.DEVELOPER_DATA_ID, developerId);
  if (swapKeys) {
    encoder.onMesg(Profile.MesgNum.FIELD_DESCRIPTION, feedbackField);
    encoder.onMesg(Profile.MesgNum.FIELD_DESCRIPTION, targetField);
  } else {
    encoder.onMesg(Profile.MesgNum.FIELD_DESCRIPTION, targetField);
    encoder.onMesg(Profile.MesgNum.FIELD_DESCRIPTION, feedbackField);
  }

  for (let i = 0; i < feedbackPattern.length; i++) {
    encoder.onMesg(Profile.MesgNum.RECORD, {
      timestamp: new Date(start.getTime() + i * 5000),
      cadence: 80,
      enhancedSpeed: 3,
      distance: i * 15,
      developerFields: { [targetKey]: 160, [feedbackKey]: feedbackPattern[i] },
    });
  }

  encoder.onMesg(Profile.MesgNum.SESSION, {
    timestamp: new Date(start.getTime() + feedbackPattern.length * 5000),
    startTime: start,
    sport: "running",
    totalTimerTime: feedbackPattern.length * 5,
    totalDistance: feedbackPattern.length * 15,
    avgCadence: 80,
  });

  return encoder.close();
}

test("reads feedback_visible from runs recorded with our watch app", () => {
  const run = readFitFile(makeWatchAppRun([1, 1, 0, 0, 1]), "R999");
  assert.deepEqual(
    run.points.map((point) => point.feedback_visible),
    [1, 1, 0, 0, 1],
  );
});

test("finds feedback_visible by its name, whatever key it was given", () => {
  const run = readFitFile(makeWatchAppRun([0, 1, 0], true), "R999");
  assert.deepEqual(
    run.points.map((point) => point.feedback_visible),
    [0, 1, 0],
  );
});

test("feedback is empty (null) for files that did not record it", () => {
  const encoder = new Encoder();
  const start = new Date("2026-01-01T08:00:00Z");
  encoder.onMesg(Profile.MesgNum.FILE_ID, { type: "activity", manufacturer: "garmin", product: 2158, timeCreated: start });
  encoder.onMesg(Profile.MesgNum.RECORD, { timestamp: start, cadence: 80 });
  encoder.onMesg(Profile.MesgNum.SESSION, { timestamp: start, startTime: start, sport: "running", totalTimerTime: 1, totalDistance: 1 });

  const run = readFitFile(encoder.close(), "R999");
  assert.equal(run.points[0].feedback_visible, null);
});

test("knows when a run has feedback data", () => {
  assert.equal(hasFeedbackData([{ time: 0, cadence: 160, feedback: null }]), false);
  assert.equal(hasFeedbackData([{ time: 0, cadence: 160 }]), false);
  assert.equal(hasFeedbackData([{ time: 0, cadence: 160, feedback: 0 }]), true);
});

test("finds the hidden periods for shading the chart", () => {
  const points = [
    { time: 0, cadence: 160, feedback: 1 },
    { time: 1, cadence: 160, feedback: 0 },
    { time: 2, cadence: 160, feedback: 0 },
    { time: 3, cadence: 160, feedback: 1 },
    { time: 4, cadence: 160, feedback: 0 },
    { time: 5, cadence: 160, feedback: 0 },
  ];
  // The second period is still hidden when the run ends
  assert.deepEqual(hiddenPeriods(points), [
    { from: 1, to: 3 },
    { from: 4, to: 5 },
  ]);
});

test("works out time in zone separately for visible and hidden", () => {
  // Zone is 152 to 168. Each gap is 1 minute and counts for its first point.
  const points = [
    { time: 0, cadence: 160, feedback: 1 }, // visible, in zone
    { time: 1, cadence: 160, feedback: 1 }, // visible, in zone
    { time: 2, cadence: 140, feedback: 1 }, // visible, below zone
    { time: 3, cadence: 160, feedback: 0 }, // hidden, in zone
    { time: 4, cadence: 175, feedback: 0 }, // hidden, above zone
    { time: 5, cadence: 0, feedback: 0 }, // hidden, stopped (left out)
    { time: 6, cadence: 160, feedback: 0 }, // last point, no gap after it
  ];
  const result = timeInZoneByFeedback(points, 152, 168);
  assert.ok(Math.abs((result.visible ?? 0) - (2 / 3) * 100) < 0.001);
  assert.equal(result.hidden, 50);
});

test("time in zone is empty (null) when there is no visible or hidden time", () => {
  const result = timeInZoneByFeedback([{ time: 0, cadence: 160, feedback: 1 }, { time: 1, cadence: 160, feedback: 1 }], 152, 168);
  assert.equal(result.visible, 100);
  assert.equal(result.hidden, null);
});
