# FIT Fixture Generator

Author: Rahaf Alotaibi

Project: Redback Operations - Garmin Smartwatch

Date: 12 December 2026

## Purpose

This tool helps current and future students generate synthetic FIT files for testing without needing a physical Garmin watch or real personal activity data.

The generator uses the existing Garmin FIT SDK and does not require additional dependencies.

## Getting started

From the web directory, install the project dependencies:

    npm ci

Display the available generator options:

    npm run fit:generate -- --help

## Supported scenarios

- normal: A standard running activity.

- short: A five-second running activity by default.

- paused: A run with a pause and resume event.

- missing-heart-rate: A run without heart rate data.

- missing-cadence: A run without cadence data.

- corrupted: A deliberately damaged FIT file.

- cycling: An unsupported activity for testing rejection.

- custom: A run with user-defined settings.

## Usage examples

Generate a normal run:

    npm run fit:generate -- --scenario normal --output /tmp/normal.fit

Generate a paused run:

    npm run fit:generate -- --scenario paused --duration 60 --pause 15 --output /tmp/paused.fit

Generate a run without heart rate:

    npm run fit:generate -- --scenario missing-heart-rate --output /tmp/missing-hr.fit

Generate a custom run:

    npm run fit:generate -- --scenario custom --duration 120 --interval 10 --cadence 181 --heart-rate 165 --speed 4 --output /tmp/custom.fit

The custom example produces 120 seconds of active time, 480 metres of distance, 181 steps per minute and 165 beats per minute.

## Configuration

- duration: Active time in seconds, 1 to 14400.

- interval: Sampling interval in seconds, 1 to 60.

- cadence: Steps per minute, 0 to 250.

- heart-rate: Beats per minute, 0 to 254.

- speed: Metres per second, 0 to 15.

- pause: Pause duration in seconds, 1 to 3600.

- output: Destination path ending in .fit.

All numeric settings currently require integers.

Paused runs require at least two seconds of active time.

The generator refuses to overwrite existing files. Choose a new output filename when repeating an example.

## Expected behaviour

Normal, short, paused, missing-data and custom running files should be accepted by the existing FIT reader.

Missing heart rate and cadence should remain null rather than being converted to zero.

Corrupted files should fail integrity validation.

Cycling activities should be rejected by the running activity reader.

Paused activities preserve active duration and do not increase distance during the pause.

## Automated testing

Run the generator tests:

    node --test tests/fitGenerator.test.mjs

Run all current web tests:

    node --test tests/*.test.ts tests/*.test.mjs

Validation completed on 12 December 2026:

- Eight supported scenarios generated successfully.

- Fourteen new generator tests passed.

- Thirteen existing web tests passed.

- Total: 27 passed, zero failed.

- ESLint passed.

- Production build passed with a bundle size warning.

## Privacy and safety

The generator creates synthetic data.

It does not include real names, GPS coordinates, watch serial numbers or user profiles.

Generated files are intended for testing, not clinical analysis or real athlete performance assessment.

Do not commit generated FIT files to Git. Save generated files outside the repository, for example in /tmp.

The fixed start timestamp supports repeatable testing.

## Reusing the generator

The generateFitFixture function can be imported into automated tests.

Example:

    import { generateFitFixture } from "../scripts/generate-fit-fixture.mjs";

    const bytes = generateFitFixture({

      scenario: "custom",

      duration: 120,

      cadence: 181,

    });

This allows students to generate test data directly without maintaining a separate binary file for every test case.

## Future development

Future students can extend the generator to support:

- Changing cadence and heart rate throughout a run.

- Multiple pause and resume periods.

- Running dynamics and additional FIT fields.

- Different activity start times and device models.

- Larger datasets for performance testing.

- Database and end-to-end integration tests.

- Automated generation within CI workflows.

## Limitations

The current generator uses simplified activity data and constant metrics.

The generator has been validated against the existing FIT reader. On 13 December 2026, Jensen independently verified browser uploads for normal, missing-heart-rate, corrupted and cycling files. Database storage and physical Garmin device compatibility remain unverified.

The generated files do not replace testing with real Garmin devices and recorded activities.
