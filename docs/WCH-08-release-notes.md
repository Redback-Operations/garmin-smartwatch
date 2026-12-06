
# WCH-08 - Watch Release Preparation

Prepared by: Rahaf Alotaibi

Date: 6 December 2026

Status: Draft - Pending release verification

Source commit: 88268d3

## 1. Release Overview

The Garmin Watch application provides cadence-based

running feedback, activity recording, live metrics,

configurable settings and post-run summaries.

The latest existing packaged release is v1.0.4.

The next release version is pending team confirmation.

## 2. Recent Improvements

- Replacement of the settings carousel with a scrollable menu.

- Removal of unused screens and delegates.

- Improvements to activity session handling.

## 3. Device Compatibility

Existing v1.0.4 packages:

- Forerunner 165

- Forerunner 245 Music

The manifest declares 15 device targets.

Declared compatibility does not confirm successful testing

on every device.

Minimum Connect IQ API level: 3.2.0.

## 4. Known Issues and Limitations

- Issue #107: UP button interaction remains unresolved

  in the local FR165 simulator environment.

- Physical device compatibility requires confirmation.

- Cadence Quality remains an experimental metric.

- End-to-end FIT upload and web review testing is pending.

## 5. Debug Logging

DEBUG_MODE currently controls only selected diagnostics.

Additional logging statements require review before release.

Diagnostic logging must remain available during the

ongoing investigation of Issue #107.

## 6. Release Verification Checklist

- [ ] Confirm final release version.

- [ ] Confirm target devices.

- [ ] Review and disable unnecessary debug logging.

- [ ] Build release packages.

- [ ] Verify application launch.

- [ ] Verify activity start, pause, resume and stop.

- [ ] Verify activity saving and workout summary.

- [ ] Verify settings navigation.

- [ ] Verify cadence feedback and vibration controls.

- [ ] Complete physical device testing.

- [ ] Update installation instructions.

- [ ] Obtain team approval before publishing.

## 7. Release Status

Release preparation is in progress.

The final release has not yet been verified or approved.


## 8. Build and Installation Instructions

### Prerequisites

- Garmin Connect IQ SDK.

- Installed device definitions for the selected target.

- A valid developer signing key.

### Build

From the repository root, run:

    monkeyc -f monkey.jungle -d fr165 -y developer_key.der -o fr165_release.prg -w

For Forerunner 245 Music:

    monkeyc -f monkey.jungle -d fr245m -y developer_key.der -o fr245m_release.prg -w

### Simulator Installation

    monkeydo fr165_release.prg fr165

    monkeydo fr245m_release.prg fr245m

### Physical Device Installation

1. Connect the compatible Garmin watch to a computer.

2. Copy the matching PRG file into GARMIN/APPS.

3. Safely disconnect the watch.

4. Open the application and complete the verification checklist.

Never commit or distribute the private developer signing key.

## 9. Compatibility Status

All 15 manifest device targets are present in the local SDK

device directory.

Initial release preparation targets:

- Forerunner 165 (fr165)

- Forerunner 245 Music (fr245m)

Successful compilation and runtime compatibility must be

verified separately before release approval.


## 10. Build Verification - 6 December 2026

Source commit: 88268d3

| Device | Build Result | Warnings | Errors |

|---|---|---|---|

| FR165 | PASS | 4 | 0 |

| FR245 Music | PASS | 5 | 0 |

Warnings:

- Two unused cadence variables.

- Two deprecated activity recording API constants.

- FR245 Music launcher icon automatically resized.

## 11. FR245 Music Simulator Verification

| Test | Result |

|---|---|

| Application launch | PASS |

| Side button interaction | PASS |

| Long press UP to open settings | PASS |

| Cadence target adjustment | PASS |

| Updated cadence target applied | PASS |

| Settings persistence after restart | PASS |

| Activity recording | PASS |

| Activity stop | PASS |

| Activity save | PASS |

| Workout summary display | PASS |

The cadence target was changed to 170 spm and remained

saved after restarting the simulator.

The activity was saved successfully and the workout

summary displayed a duration of 00:01:00.

Sensor data was unavailable, so metric accuracy

was not verified.

## 12. Cross-Device Findings

Settings access works on the FR245 Music simulator.

The previously reported FR165 UP button issue remains

under investigation.

Nick has been informed of the new findings.

Physical device verification and release logging

configuration remain pending.


## 13. Test Evidence

- [FR245 Music Settings Menu](../test-results/WCH08-FR245M-Settings.png)

- [FR245 Music Workout Summary](../test-results/WCH08-FR245M-Workout-Summary.png)

