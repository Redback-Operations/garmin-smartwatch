
# QA-09: Test Summary and Known Issues

Date: 1 December 2026

Status: Draft

## Watch Testing (QA-02)

Version: v1.0.4

Environment: Forerunner 165 Simulator

| Test | Result |

|---|---|

| Application launch | PASS |

| Start, pause and resume activity | PASS |

| Live activity metrics | PASS |

| Workout summary | PASS |

| Settings access via UP button | FAIL |

## Web Testing (QA-06)

- Total tests: 6

- Passed: 6

- Failed: 0

- Pass rate: 100%

All six navigation tests passed.

Data accuracy and performance visualisation remain unverified.

## Activity-to-Web Testing (QA-08)

| Test | Result |

|---|---|

| FIT file selection | PASS |

| Runner ID and file readiness | PASS |

| File transfer | BLOCKED |

| FIT data processing | NOT TESTED |

| Complete activity-to-web flow | BLOCKED |

## Known Issues

1. Settings menu inaccessible via UP button.

   GitHub Issue: #107

2. Activity saving crash observed in v1.0.2.

   Regression testing is required.

3. FIT content validation requires improvement.

4. File transfer is unavailable until the upload service is connected.

## Evidence

- QA-02 baseline testing pull request.

- QA-06 web user flow test report and screenshots.

- QA-08 FIT upload readiness screenshot.

- GitHub Issue #107.

## Next Steps

- Verify watch bug fixes.

- Retest settings navigation.

- Verify FIT file processing and displayed metrics.

- Complete end-to-end integration testing.

- Update and publish the final QA report.

## Conclusion

Core watch functionality and web navigation have been tested.

Full release readiness cannot be confirmed until the remaining

integration and regression tests are completed.

