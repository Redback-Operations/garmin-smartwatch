# WCH-09 — FR165 Inconsistent Install and Access Investigation

## Summary
Investigated inconsistent application access on Garmin Forerunner 165
and Forerunner 165 Music simulators.

## Environment
- Garmin Connect IQ SDK: 9.3.0
- Device targets: fr165 and fr165m
- Debug and Release builds

## Build Results
All four builds completed successfully:
- FR165 Debug: PASS
- FR165 Release: PASS
- FR165 Music Debug: PASS
- FR165 Music Release: PASS

## Access Test Results
- UP button: FAIL — Settings did not open.
- DOWN button: PASS — Activity Paused menu opened during an active session.
- App initialization: PASS.
- App startup: PASS.

## Diagnostic Findings
- UP long-press handling uses a Timer with an 800 ms threshold.
- The callback is intended to call pushSettingsView().
- Diagnostic logging was added to investigate key event handling.
- A key event value of 4 appeared after an UP interaction; its mapping was not verified.
- The final diagnostic run did not provide conclusive UP event comparison logs.

## Conclusion
The Settings access issue remains reproducible in the tested simulator
builds. Successful compilation and application startup do not establish
successful physical-device installation or correct button behaviour.

The root cause remains unconfirmed. Further investigation is required
before implementing a permanent fix.

## Limitations
- Physical FR165 hardware behaviour has not been independently verified
  in this investigation.
- Simulator results must not be treated as proof of physical-device failure.
