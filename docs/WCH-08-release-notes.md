
# WCH-08 - Watch Release Preparation

Prepared by: Rahaf Alotaibi

Updated: 7 December 2026

Status: Ready for team review

Base commit: 88268d3

## 1. Release Overview

The Garmin Watch application provides cadence-based running feedback, activity recording, live metrics, configurable settings and post-run summaries.

The existing packaged release is v1.0.4. The new release version is pending team approval.

## 2. Recent Improvements

- Scrollable Garmin-style settings menu.

- Removal of unused screens and delegates.

- Improved activity session handling.

- Separate development and release build configurations.

- Centralised diagnostic logging.

- Diagnostic logging disabled in release builds.

- Important error and warning messages retained.

## 3. Device Compatibility

- Forerunner 165 (fr165).

- Forerunner 245 Music (fr245m).

The manifest declares 15 device targets. Only the two devices listed above were tested for this release candidate.

Minimum Connect IQ API level: 3.2.0.

## 4. Logging Configuration

BuildConfig.mc controls whether diagnostic logging is enabled.

ReleaseLogger.mc provides centralised diagnostic logging.

Development builds retain diagnostic messages for troubleshooting.

Release builds suppress routine diagnostic messages, including activity metrics and profile-related diagnostic output.

Important error and warning messages remain available.

## 5. Build Verification

Test environment: macOS, Connect IQ SDK 9.3.0.

FR245 Music development build:

- Result: PASS.

- Warnings: 5.

- Errors: 0.

FR245 Music release build:

- Result: PASS.

- Warnings: 5.

- Errors: 0.

FR165 release build:

- Result: PASS.

- Warnings: 4.

- Errors: 0.

Existing warnings include unused cadence variables, deprecated activity recording constants and FR245 Music launcher icon scaling.

## 6. Preliminary Simulator Verification - 6 December

FR245 Music:

- Application launch: PASS.

- Side button interaction: PASS.

- Settings navigation: PASS.

- Cadence target adjustment: PASS.

- Settings persistence: PASS.

- Activity recording: PASS.

- Activity stop and save: PASS.

- Workout summary: PASS.

The cadence target was changed to 170 spm and remained saved after restarting the simulator.

The workout summary displayed a duration of 00:01:00.

These tests were performed before the final logging changes.

## 7. Release Candidate Verification - 7 December

FR245 Music release build:

- Application launch: PASS.

- Settings access: PASS.

- Activity recording: PASS.

- Activity save and summary: PASS.

- Diagnostic logging suppression: PASS.

- Workout summary duration: 00:00:27.

FR245 Music development build:

- Application launch: PASS.

- Diagnostic logging enabled: PASS.

- Saved cadence target of 170 spm displayed.

FR165 release build:

- Application launch: PASS.

- UP button and settings access: PASS.

- Activity recording: PASS.

- Activity save and summary: PASS.

- Diagnostic logging suppression: PASS.

- Workout summary duration: 00:00:12.

No application crashes were observed during these checks.

## 8. Issue #107 Update

The previously reported UP button issue was not reproduced on the latest FR165 release candidate.

The settings menu opened successfully using the UP button.

This candidate includes newer main branch changes and WCH-08 logging changes. It is not the original v1.0.4 package.

The root cause of the original issue remains unconfirmed. Further team verification is recommended before closing Issue #107.

## 9. Build Instructions

Prerequisites:

- Garmin Connect IQ SDK.

- Installed target device definitions.

- Valid developer signing key.

FR165 release:

    monkeyc -f monkey-release.jungle -d fr165 -y developer_key.der -o fr165_release.prg -r -w

FR245 Music release:

    monkeyc -f monkey-release.jungle -d fr245m -y developer_key.der -o fr245m_release.prg -r -w

Development build:

    monkeyc -f monkey.jungle -d fr245m -y developer_key.der -o fr245m_development.prg -w

Never commit or distribute the private developer signing key.

## 10. Installation Instructions

Start the Connect IQ simulator before running:

    monkeydo fr165_release.prg fr165

    monkeydo fr245m_release.prg fr245m

Physical device installation:

1. Connect the compatible Garmin watch to a computer.

2. Copy the matching PRG file into GARMIN/APPS.

3. Safely disconnect the watch.

4. Open the application and complete physical device verification.

Physical installation has not been verified as part of this task.

## 11. Known Limitations

- Physical device testing remains pending.

- Sensor and activity metric accuracy were not verified.

- Pause and resume require additional documented release verification.

- Cadence feedback and vibration require further verification.

- Cadence Quality remains experimental.

- End-to-end FIT upload and web review testing remains pending.

- Other manifest device targets have not been verified.

- The original cause of Issue #107 remains unconfirmed.

## 12. Release Verification Checklist

- [x] Separate development and release configurations.

- [x] Disable routine release diagnostic logging.

- [x] Preserve important error and warning messages.

- [x] Build both release target devices.

- [x] Verify application launch.

- [x] Verify activity recording, stopping and saving.

- [x] Verify workout summary display.

- [x] Verify settings access.

- [x] Verify development diagnostic output.

- [x] Update installation instructions.

- [ ] Complete remaining functional verification.

- [ ] Complete physical device testing.

- [ ] Confirm final release version and target devices.

- [ ] Obtain team approval before publishing.

## 13. Test Evidence

- [FR245 Music preliminary settings](../test-results/WCH08-FR245M-Settings.png)

- [FR245 Music preliminary workout summary](../test-results/WCH08-FR245M-Workout-Summary.png)

- [FR245 Music release verification](../test-results/WCH08-Release-Verification.png)

- [Development logging verification](../test-results/WCH08-Development-Verification.png)

- [FR165 settings verification](../test-results/WCH08-FR165-Settings-PASS.png)

## 14. Conclusion

Release preparation and simulator smoke testing have been completed for the two selected devices.

The release candidate is ready for team review. Final release approval remains pending physical device testing and completion of the outstanding verification activities.
