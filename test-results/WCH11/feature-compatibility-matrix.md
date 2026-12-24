# WCH-11 — Feature Compatibility Matrix

## Purpose

Provide Product Owners with an evidence-based view of feature compatibility across the Garmin target devices.

## Build verification

- Current manifest targets: 16
- Development builds: 16/16 PASS
- Release builds: 16/16 PASS
- Total builds: 32 PASS, 0 FAIL.
- SDK: Connect IQ 9.3.0.

Build PASS means compilation succeeded. It does not prove runtime behaviour.

## Feature compatibility

| Feature | FR165 | FR245 Music | Fenix 7 | Other manifest targets |
|---|---|---|---|---|
| App launch | PASS | PASS | Partial | Untested |
| Settings navigation | PASS | PASS | Partial | Untested |
| Cadence target adjustment | Untested | PASS | Untested | Untested |
| Cadence target persistence | Untested | PASS | Untested | Untested |
| Activity recording | PASS | PASS | Untested | Untested |
| Stop and save session | PASS | PASS | Untested | Untested |
| Summary screen | PASS | PASS | Untested | Untested |
| Logging suppression | PASS | PASS | Untested | Untested |
| Pause and resume | Further verification | Further verification | Untested | Untested |
| Cadence feedback | Further verification | Further verification | Untested | Untested |
| Vibration | Unverified | Unverified | Unverified | Untested |
| Sensor metric accuracy | Unverified | Unverified | Unverified | Untested |

## Evidence and interpretation

- FR165: WCH-08 and WCH-16 document simulator verification. WCH-08 records app launch, settings navigation, activity recording, saving, summary and logging suppression.
- FR245 Music: WCH-08 documents simulator smoke tests including app launch, settings navigation, cadence target adjustment and persistence, activity recording, stop/save, summary and logging suppression.
- Fenix 7: Earlier feature audit used SDK 9.2.0. Its evidence is historical and partial, not a verification of the current WCH-11 build.
- WCH-16 reports 10 manual checks passed, TC02 not independently verified and TC12 inconclusive. The individual test case descriptions have not been mapped to feature rows here.
- Other manifest targets have successful builds but no runtime feature verification established by this task.

## Important limitations

- Physical-watch verification has not been established.
- Sensor accuracy and vibration behaviour remain unverified.
- Pause/resume and cadence feedback require further verification.
- Simulator PASS refers to documented historical simulator evidence, not a new test of the current WCH-11 builds.
- The task card mentions 14 target watches, while the current manifest contains 16. This discrepancy needs Product Owner confirmation.

## Device build results

| Device | Development | Release |
|---|---|---|
| fenix7 | PASS | PASS |
| fenix7pro | PASS | PASS |
| fenix7s | PASS | PASS |
| fr165 | PASS | PASS |
| fr165m | PASS | PASS |
| fr245 | PASS | PASS |
| fr245m | PASS | PASS |
| fr255 | PASS | PASS |
| fr255m | PASS | PASS |
| fr255s | PASS | PASS |
| fr255sm | PASS | PASS |
| fr265 | PASS | PASS |
| fr265s | PASS | PASS |
| fr745 | PASS | PASS |
| fr955 | PASS | PASS |
| vivoactive5 | PASS | PASS |

## Supporting files

- `build-results.tsv` — per-device build results.
- `builds/` — compiled PRG files and compiler debug XML.
- `logs/` — individual compiler logs.
- `devices.txt` — manifest device list used for the build.
