
# WCH-21 and WCH-21.1 Regression Testing

## Test Environment

- Tester: Rahaf Alotaibi

- Date: 1 December 2026

- Device: Forerunner 165 Music Simulator

- SDK: Connect IQ 9.3.0

- Operating System: macOS

- Tested Commit: 85051c7

- Related Pull Requests: #105 and #106

## Objective

Verify that the removal of unused screens, delegates

and outdated build files has not affected the core

functionality of the Garmin Watch application.

## Test Results

| ID | Test | Result |

|---|---|---|

| REG-01 | Application compilation | PASS |

| REG-02 | Application launch | PASS |

| REG-03 | START button navigation | PASS |

| REG-04 | Other navigation buttons | PASS |

| REG-05 | Start activity | PASS |

| REG-06 | Stop and save activity | PASS |

| REG-07 | Workout summary display | PASS |

| REG-08 | Settings access via UP button | FAIL |

## Build Results

- Build successful

- Compilation errors: 0

- Compiler warnings: 4

- Two unused member variables

- Two deprecated API references

## Known Issue

Settings access via the UP button remains unavailable

in the tested simulator environment.

This behaviour was previously reported in Issue #107.

It is not confirmed to be a regression introduced

by WCH-21 or WCH-21.1.

## Conclusion

Seven of eight recorded checks passed.

No new functional defects were observed within

the scope of the completed checks.

The existing settings access issue remains unresolved.

## Limitations

Testing was limited to the Forerunner 165 Music

simulator. Physical devices and extended runtime

stability were not tested in this session.

## Recommendations

- Continue investigating Issue #107.

- Review the remaining compiler warnings.

- Repeat regression testing after future fixes.

- Extend testing to physical devices when available.

