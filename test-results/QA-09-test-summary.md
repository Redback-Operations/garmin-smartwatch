
# QA-09: Test Summary and Known Issues

Updated: 6 December 2026

Prepared by: Rahaf Alotaibi

Status: Ready for team review - integration testing pending

## 1. Testing Overview

This report consolidates testing activities completed for the Garmin smartwatch application and its associated web platform.

## 2. Watch Baseline Testing (QA-02)

Application version: v1.0.4

Device: Forerunner 165 Simulator

Connect IQ SDK: 9.3.0

Platform: macOS

| Test Case | Result |

|---|---|

| Application launch | PASS |

| Start activity | PASS |

| Pause activity | PASS |

| Resume activity | PASS |

| Stop and save activity | PASS |

| Live activity metrics | PASS |

| Workout summary | PASS |

| Settings access via UP button | FAIL |

- Total tests: 8

- Passed: 7

- Failed: 1

- Pass rate: 87.5%

Evidence: PR #99 and eight supporting screenshots.

## 3. Web Testing (QA-06)

Six manual web navigation tests were completed.

- Total tests: 6

- Passed: 6

- Failed: 0

- Pass rate: 100%

The tested navigation workflow operated as expected. Data accuracy and performance visualisation were outside the verified scope.

Evidence: PR #101, merged into main.

## 4. Activity-to-Web Testing (QA-08)

| Test Case | Result |

|---|---|

| FIT file selection | PASS |

| Runner ID and file readiness | PASS |

| File transfer | BLOCKED at time of testing |

| FIT data processing | NOT TESTED |

| End-to-end activity-to-web workflow | NOT VERIFIED |

The upload interface accepted the selected FIT file and runner ID. Successful backend transfer and processing have not been independently verified.

## 5. Regression Testing

### WCH-21 and WCH-21.1

Regression testing was performed following the removal of unused screens, delegates and outdated build files.

- Application build: SUCCESS

- Manual checks: 8

- Passed: 7

- Failed: 1

- Existing settings access issue remained reproducible.

- No additional defects were observed within the tested scope.

Evidence: PR #109.

### WCH-07

Regression testing was performed against main commit 88268d3 following the settings menu redesign.

- Application build: SUCCESS

- Application launch: PASS

- Activity start: PASS

- Activity pause: PASS

- Activity stop: PASS

- Activity discard: PASS

- Settings access: FAIL

The redesigned settings menu could not be directly verified because the existing UP button access issue prevented navigation to it.

## 6. Known Issues

### Issue #107 - Settings Menu Access

Status: Open - under investigation

On 6 December 2026, further troubleshooting was completed following feedback from Joshua and Nick.

- The v1.0.4 application MD5 hash matched Nick's build.

- Forerunner 165 device files were reinstalled.

- The simulator was restarted and TC-08 was retested.

- The issue remained reproducible locally.

- A screen recording was sent to Nick for investigation.

Joshua reported successful testing on a physical watch. Nick reported successful testing on his simulator.

The root cause remains unconfirmed.

### Historical Activity Saving Crash

A crash was previously observed when saving an activity in v1.0.2.

Activity saving and workout summary display passed during v1.0.4 baseline testing. Broader regression coverage is still required before confirming complete resolution.

### FIT Content Validation

Improved FIT content validation was recommended following web upload testing.

The current implementation status requires verification.

### Activity-to-Web Integration

Backend file transfer, FIT processing and displayed metric accuracy have not been independently verified as part of this report.

## 7. Evidence and Traceability

- PR #99: Baseline testing report and screenshots.

- PR #101: Web navigation testing report and screenshots.

- PR #108: Consolidated QA report and FIT upload evidence.

- PR #109: WCH-21 and WCH-21.1 regression report.

- Issue #107: Settings access investigation.

- Team communication and simulator screen recording.

## 8. Testing Limitations

- Personal watch testing was performed using the simulator.

- Physical device sensor accuracy and vibration were not independently verified.

- Complete backend integration remains unverified.

- Other team members' full test results have not yet been consolidated.

- Successful builds do not establish complete application functionality.

## 9. Remaining Actions

- Obtain team feedback on Issue #107.

- Verify access to the redesigned settings menu.

- Confirm FIT validation and backend integration.

- Consolidate outstanding physical device and team QA results.

- Obtain team review and approval of this report.

## 10. Conclusion

The completed testing provides documented evidence of core watch functionality, web navigation and selected regression checks.

Known issues, limitations and outstanding integration tests have been identified and documented.

This report is ready for team review. Full release readiness cannot yet be confirmed.


## 11. Additional Simulator Testing – 17 December 2026

### Build

- Target device: Garmin Forerunner 165 (fr165).

- Connect IQ SDK: 9.3.0.

- Build result: PASS.

- Output: /tmp/garmin-qa-test.prg.

- Four compiler warnings were reported; the build completed successfully.

### Simulator Test Results

The application was launched successfully in the Connect IQ simulator.

| Test | Result |

|---|---|

| Application launches in simulator | PASS |

| Open Settings using the UP button | PASS |

| Navigate through Settings options | PASS |

| Enter Settings options | PASS |

| Change an available setting | PASS |

### Limitations

- Settings access issue #107 was not reproduced during this simulator test.

- This result confirms successful behaviour in the Forerunner 165 simulator only.

- Physical-device testing has not been completed.

- Persistence of changed settings after restarting the application has not been independently verified.

- Full release readiness remains unconfirmed pending physical-device testing and team review.

