
# WCH-16 - Time in Range Score

Tester: Rahaf Alotaibi

Date: 8 December 2026

## Objective

Replace the weighted Cadence Quality score with the percentage of valid cadence samples within the configured target range and maintain score consistency across screens.

## Implementation

- Removed the smoothness weighting.

- Reused the existing time-in-range calculation.

- Made the score available from the first valid sample.

- Distinguished missing data from a valid 0% score.

- Used the frozen final score in the workout summary.

- Updated project documentation.

- Added four automated source-code regression checks.

## Manual Simulator Verification

Device: Garmin Forerunner 165

SDK: Connect IQ 9.3.0

| Test | Description | Result |

|---|---|---|

| TC01 | Main screen without cadence data | PASS |

| TC02 | Workout summary without cadence data | Not independently verified |

| TC03 | Below-range cadence displays 0% | PASS |

| TC04 | Workout summary displays 0% | PASS |

| TC05 | Saved summary retains 0% | PASS |

| TC06 | In-range FIT playback displays a positive score | PASS |

| TC07 | Final workout score displays 95% | PASS |

| TC08 | Saved workout retains 95% | PASS |

| TC09 | Cadence screen without data | PASS |

| TC10 | Cadence screen displays 92% | PASS |

| TC11 | Main screen displays the matching 92% | PASS |

| TC12 | Complete cross-screen session verification | Inconclusive |

Ten screenshots are included in this directory.

## Automated Regression Checks

- Existing checks: 42 passed.

- New WCH-16 checks: 4 passed.

- Total: 46 passed, 0 failed.

- Execution time: 0.009 seconds.

These are source-code regression checks, not direct runtime numerical tests.

## Build Verification

| Device | Result | Warnings |

|---|---|---|

| Forerunner 165 | Successful | 4 |

| Forerunner 245 Music | Successful | 5 |

No compilation errors were reported.

## Observations and Limitations

- The existing rolling window of up to 280 samples is retained.

- The rolling window and removal of the initial scoring delay require team confirmation.

- Intermittent simulator navigation issues were observed. Their root cause has not been established.

- One final-summary check was inconclusive because the recording session did not match the earlier live-score session.

- Physical watch verification has not been performed.

- Runtime numerical accuracy across all possible cadence sequences has not been independently verified.

- The final FR245 Music build was compiled but not manually tested for WCH-16.

## Conclusion

The proposed implementation removes smoothness weighting and demonstrates matching scores across the tested live and saved summary screens.

All automated regression checks passed and both target builds succeeded.

Ready for team review, subject to confirmation of the scoring window and remaining verification limitations.
