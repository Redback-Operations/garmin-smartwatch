import { Encoder, Profile } from "@garmin/fitsdk";
import { writeFileSync, mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { parseArgs } from "node:util";
export const scenarios = [
  "normal",
  "short",
  "paused",
  "missing-heart-rate",
  "missing-cadence",
  "corrupted",
  "cycling",
  "custom",
];
export function generateFitFixture(options = {}) {
  const {
    scenario = "normal",
    duration = scenario === "short" ? 5 : 60,
    interval = 5,
    cadence = 169,
    heartRate = 150,
    speed = 3,
    pause = 15,
  } = options;
  if (!scenarios.includes(scenario)) {
    throw new Error("Unknown scenario: " + scenario);
  }
  for (const [name, value, min, max] of [
    ["duration", duration, 1, 14400],
    ["interval", interval, 1, 60],
    ["cadence", cadence, 0, 250],
    ["heartRate", heartRate, 0, 254],
    ["speed", speed, 0, 15],
    ["pause", pause, 1, 3600],
  ]) {
    if (!Number.isInteger(value) || value < min || value > max) {
      throw new Error(`${name} must be an integer between ${min} and ${max}`);
    }
  }
  const encoder = new Encoder();
  const start = new Date("2026-01-01T08:00:00Z");
  const paused = scenario === "paused";
  const pauseAt = Math.floor(duration / 2);
  if (paused && duration < 2) {
    throw new Error("Paused runs require at least 2 seconds");
  }
  const timestamp = (seconds) =>
    new Date(start.getTime() + seconds * 1000);
  const wholeCadence = Math.floor(cadence / 2);
  const fractionalCadence = cadence / 2 - wholeCadence;
  const includeHeartRate = scenario !== "missing-heart-rate";
  const includeCadence = scenario !== "missing-cadence";
  encoder.onMesg(Profile.MesgNum.FILE_ID, {
    type: "activity",
    manufacturer: "garmin",
    product: 2158,
    timeCreated: start,
  });
  function timerEvent(seconds, eventType) {
    encoder.onMesg(Profile.MesgNum.EVENT, {
      timestamp: timestamp(seconds),
      event: "timer",
      eventType,
    });
  }
  timerEvent(0, "start");
  const sampleTimes = new Set([0, duration]);
  for (let t = interval; t < duration; t += interval) {
    sampleTimes.add(t);
  }
  if (paused) {
    sampleTimes.add(pauseAt);
  }
  function record(activeTime, elapsedTime) {
    encoder.onMesg(Profile.MesgNum.RECORD, {
      timestamp: timestamp(elapsedTime),
      distance: activeTime * speed,
      enhancedSpeed: speed,
      heartRate: includeHeartRate ? heartRate : undefined,
      cadence: includeCadence ? wholeCadence : undefined,
      fractionalCadence: includeCadence ? fractionalCadence : undefined,
    });
  }
  for (const activeTime of [...sampleTimes].sort((a, b) => a - b)) {
    const elapsedTime =
      activeTime + (paused && activeTime > pauseAt ? pause : 0);
    record(activeTime, elapsedTime);
    if (paused && activeTime === pauseAt) {
      timerEvent(pauseAt, "stopAll");
      timerEvent(pauseAt + pause, "start");
      record(activeTime, pauseAt + pause);
    }
  }
  const elapsed = duration + (paused ? pause : 0);
  timerEvent(elapsed, "stopAll");
  encoder.onMesg(Profile.MesgNum.SESSION, {
    timestamp: timestamp(elapsed),
    startTime: start,
    sport: scenario === "cycling" ? "cycling" : "running",
    totalElapsedTime: elapsed,
    totalTimerTime: duration,
    totalDistance: duration * speed,
    avgHeartRate: includeHeartRate ? heartRate : undefined,
    avgCadence: includeCadence ? wholeCadence : undefined,
    avgFractionalCadence: includeCadence ? fractionalCadence : undefined,
  });
  const bytes = encoder.close();
  if (scenario === "corrupted") {
    bytes[bytes.length - 3] ^= 0xff;
  }
  return bytes;
}
function main() {
  const { values } = parseArgs({
    options: {
      scenario: { type: "string", default: "normal" },
      output: { type: "string" },
      duration: { type: "string" },
      interval: { type: "string" },
      cadence: { type: "string" },
      "heart-rate": { type: "string" },
      speed: { type: "string" },
      pause: { type: "string" },
      help: { type: "boolean" },
    },
  });
  if (values.help) {
    console.log("FIT Fixture Generator");
    console.log("Scenarios: " + scenarios.join(", "));
    console.log("Options: --scenario --output --duration --interval");
    console.log("         --cadence --heart-rate --speed --pause");
    console.log("Duration, interval and pause are in seconds.");
    console.log("Cadence is in steps per minute.");
    console.log("Heart rate is in beats per minute.");
    console.log("Speed is in metres per second.");
    return;
  }
  if (!values.output || !values.output.endsWith(".fit")) {
    throw new Error("Provide an output path ending in .fit");
  }
  const options = { scenario: values.scenario };
  for (const name of ["duration", "interval", "cadence", "speed", "pause"]) {
    if (values[name] !== undefined) {
      options[name] = Number(values[name]);
    }
  }
  if (values["heart-rate"] !== undefined) {
    options.heartRate = Number(values["heart-rate"]);
  }
  const bytes = generateFitFixture(options);
  const output = resolve(values.output);
  mkdirSync(dirname(output), { recursive: true });
  writeFileSync(output, bytes, { flag: "wx" });
  console.log("Scenario: " + values.scenario);
  console.log("Created: " + output);
  console.log("Size: " + bytes.length + " bytes");
}
if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  try {
    main();
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
