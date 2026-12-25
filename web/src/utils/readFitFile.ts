// WEB-05: Read a FIT file in the browser and remove private data.
//
// This uses the same rules we found in the WEB-02 notebook
// (web/analysis/FIT_data_exploration.ipynb):
// - Cadence is saved for one foot (strides per minute), so we do (cadence + fraction) x 2
// - step_length is in mm, so we divide by 1000 to get metres
// - vertical_oscillation is in mm, so we divide by 10 to get cm
// - stance_time is already in milliseconds
//
// Privacy: we never copy a whole message from the file. We build new objects
// with only the fields we are allowed to keep, so GPS, the watch serial number
// and anything else we don't need never leaves this function.

import { Decoder, Stream } from "@garmin/fitsdk";
import type { RunData, RunPoint } from "../types/run";

// Garmin saves the watch model as a short code, so we turn known ones into a name
const watchNames: Record<string, string> = {
  fr735xt: "Forerunner 735XT",
  instinctEsports: "Instinct Esports",
  vivoActiveHr: "vivoactive HR",
};

// Turn a Date into the same text format as the sample files, e.g. "2017-04-30 05:39:20"
function formatTime(date: Date): string {
  const text = date.toISOString(); // "2017-04-30T05:39:20.000Z"
  return text.slice(0, 10) + " " + text.slice(11, 19);
}

// Return the number, or null if the field is missing
function numberOrNull(value: unknown): number | null {
  if (typeof value === "number" && !Number.isNaN(value)) {
    return value;
  }
  return null;
}

// Cadence in steps per minute: (whole number + fraction) x 2
function toStepsPerMinute(cadence: unknown, fraction: unknown): number | null {
  const wholePart = numberOrNull(cadence);
  if (wholePart === null) {
    return null;
  }
  let fractionPart = numberOrNull(fraction);
  if (fractionPart === null) {
    fractionPart = 0;
  }
  return (wholePart + fractionPart) * 2;
}

// Read feedback_visible from a record: 1 = visible, 0 = hidden, null = not recorded
function readFeedback(developerFields: unknown, feedbackKey: number | null): number | null {
  if (feedbackKey === null || typeof developerFields !== "object" || developerFields === null) {
    return null;
  }
  const value = (developerFields as Record<number, unknown>)[feedbackKey];
  if (value === 0 || value === 1) {
    return value;
  }
  return null;
}

export function readFitFile(bytes: Uint8Array, runnerId: string): RunData {
  // 1. Check that this really is a FIT file and that it is not broken
  const stream = Stream.fromByteArray(bytes);
  const decoder = new Decoder(stream);

  if (!decoder.isFIT()) {
    throw new Error("This is not a FIT file.");
  }
  if (!decoder.checkIntegrity()) {
    throw new Error("This FIT file looks damaged. Try exporting it again from Garmin Connect.");
  }

  // 2. Read all the messages in the file
  const { messages, errors } = decoder.read();
  if (errors.length > 0) {
    throw new Error("Could not read this FIT file.");
  }

  const records = messages.recordMesgs ?? [];
  const session = messages.sessionMesgs?.[0];
  const profile = messages.userProfileMesgs?.[0];
  const fileId = messages.fileIdMesgs?.[0];

  // WEB-12: our watch app (WCH-13) saves "feedback_visible" on each record
  // as a developer field (1 = visible, 0 = hidden). Each file gives the field
  // its own key, so we look it up by name in the field descriptions.
  let feedbackKey: number | null = null;
  for (const description of messages.fieldDescriptionMesgs ?? []) {
    // The SDK adds "key" when it reads the file, but it is not in its types
    const key = (description as { key?: number }).key;
    if (description.fieldName === "feedback_visible" && typeof key === "number") {
      feedbackKey = key;
    }
  }

  if (records.length === 0 || !session) {
    throw new Error("This file has no run data in it.");
  }
  if (session.sport !== "running") {
    throw new Error("This file is not a run. Only running activities are supported.");
  }

  // 3. The points: one for each moment of the run
  const startTime = records[0].timestamp as Date;
  const points: RunPoint[] = [];

  for (const record of records) {
    const time = record.timestamp as Date;
    const elapsedSeconds = Math.round((time.getTime() - startTime.getTime()) / 1000);

    // Altitude: round to 1 decimal place
    let altitude = numberOrNull(record.enhancedAltitude);
    if (altitude !== null) {
      altitude = Math.round(altitude * 10) / 10;
    }

    // step_length is in mm, so divide by 1000 to get metres
    let strideLength = numberOrNull(record.stepLength);
    if (strideLength !== null) {
      strideLength = strideLength / 1000;
    }

    // vertical_oscillation is in mm, so divide by 10 to get cm
    let verticalOscillation = numberOrNull(record.verticalOscillation);
    if (verticalOscillation !== null) {
      verticalOscillation = verticalOscillation / 10;
    }

    // Only the fields we are allowed to keep (no GPS)
    const point: RunPoint = {
      elapsed_s: elapsedSeconds,
      cadence_spm: toStepsPerMinute(record.cadence, record.fractionalCadence),
      speed_mps: numberOrNull(record.enhancedSpeed),
      heart_rate: numberOrNull(record.heartRate),
      distance_m: numberOrNull(record.distance),
      altitude_m: altitude,
      stride_length_m: strideLength,
      vertical_oscillation_cm: verticalOscillation,
      ground_contact_ms: numberOrNull(record.stanceTime),
      feedback_visible: readFeedback(record.developerFields, feedbackKey),
    };
    points.push(point);
  }

  // 4. The run summary (no GPS, no serial number, no name)
  // If the watch did not record cadence or heart rate, keep it empty (null),
  // so the page shows "No data" instead of a wrong 0
  let averageCadence = toStepsPerMinute(session.avgRunningCadence, session.avgFractionalCadence);
  if (averageCadence !== null) {
    averageCadence = Math.round(averageCadence);
  }

  let deviceModel = "Unknown watch";
  if (fileId && fileId.garminProduct !== undefined) {
    const code = String(fileId.garminProduct);
    deviceModel = watchNames[code] ?? code;
  }

  const run: RunData = {
    runner_id: runnerId,
    device_model: deviceModel,
    start_time: formatTime(session.startTime as Date),
    duration_s: Math.round(numberOrNull(session.totalTimerTime) ?? 0),
    distance_m: Math.round(numberOrNull(session.totalDistance) ?? 0),
    avg_cadence_spm: averageCadence,
    avg_heart_rate: numberOrNull(session.avgHeartRate),
    height_m: numberOrNull(profile?.height),
    body_mass_kg: numberOrNull(profile?.weight),
    points: points,
  };

  return run;
}
