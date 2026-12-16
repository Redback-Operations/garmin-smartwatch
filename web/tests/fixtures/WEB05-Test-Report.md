
# WEB-05 QA Test Report

## Test Information

- Tester: Rahaf Alotaibi

- Date: 8 December 2026

- Project: Redback Garmin Watch

- Pull Request: #125

- Tested commit: a072d05

- Environment: macOS, Node.js v24.15.0

- Scope: Browser-based FIT file processing

## Objective

Verify FIT file processing, input validation, cadence conversion, privacy filtering and handling of edge cases.

## Manual Test Results

| ID | Test Case | Actual Result | Status |

|---|---|---|---|

| TC01 | Valid FIT file | 378 points, 4.03 km, 154 spm | PASS |

| TC02 | Invalid FIT file | Invalid file rejected | PASS |

| TC03 | Second valid FIT file | 1283 points, 21.15 km, 156 spm | PASS |

| TC04 | Third valid FIT file | 1266 points, 15.57 km, 153 spm | PASS |

| TC05 | Short run | 2 points, 169 spm | PASS |

| TC06 | Paused run | 4 points, 169 spm | PASS |

| TC07 | Missing heart rate | File accepted without HR samples | PASS |

| TC08 | Corrupted FIT file | Damaged file rejected | PASS |

| TC09 | Cycling activity | Unsupported activity rejected | PASS |

## Automated Testing

The existing WEB-05 automated test suite was executed successfully.

- Tests executed: 7

- Passed: 7

- Failed: 0

The existing tests cover privacy filtering, cadence conversion, running dynamics, summary fields and invalid file handling.

## Additional QA Contributions

Five synthetic FIT fixtures were created and checked using the Garmin FIT SDK.

- TC05-short-run.fit

- TC06-paused-run.fit

- TC07-missing-heart-rate.fit

- TC08-corrupted.fit

- TC09-cycling.fit

All five fixtures were tested directly against the FIT processing function and through the browser interface.

The paused activity retained 10 seconds of active duration and 25 seconds of elapsed time.

The corrupted fixture failed the integrity check as intended.

## Observation

When heart rate data is missing, individual samples return null, but the summary average returns 0.

Recommend confirming whether the summary should represent missing heart rate as null rather than zero.

This is an observation requiring clarification, not a confirmed defect.

## Limitations

Synthetic fixtures do not replace physical Garmin device testing.

The paused fixture uses artificial distance values and is intended to test parsing rather than real-world distance accuracy.

Database saving and full end-to-end integration remain unverified because the upload service is not connected.

## Evidence

The evidence folder contains nine manual test screenshots and one automated test screenshot.

The fixtures folder contains five synthetic FIT files.

## Conclusion

All nine manual tests passed within the tested scope.

All seven existing automated tests passed.

WEB-05 browser-based FIT processing is ready for team review within the tested scope.

No application source files were modified during this QA activity.
