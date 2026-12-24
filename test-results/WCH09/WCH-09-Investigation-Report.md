# WCH-09: FR165 Inconsistent Install and Access Investigation

## 1. Objective

Investigate inconsistent application installation and button access behaviour on Garmin Forerunner 165 (FR165) and Forerunner 165 Music (FR165M), with particular attention to UP-button access to Settings.

The investigation aims to distinguish application behaviour, simulator configuration, build environment limitations, and device-specific behaviour.

## 2. Scope and Environment

- Devices: Garmin FR165 and FR165M
- Connect IQ SDK: 9.3.0
- Host environment: macOS
- Repository baseline: `ceadbdf` — WEB-27: Privacy and security review (#140)
- Investigation branch: `feature/wch-09-fr165-install-investigation`

## 3. Previous Application Test Evidence

Three existing application packages were tested in the local simulator:

| Package | Simulator target | Observed result |
|---|---|---|
| FR165 v1.0.4 | FR165 | UP did not open Settings |
| FR165 v1.0.3 | FR165 | UP did not open Settings |
| FR165M v1.0.3 | FR165M | UP did not open Settings |

Additional observations:

- DOWN mouse interaction worked in the FR165 simulator and opened the activity-paused screen.
- BACK mouse interaction worked.
- UP mouse interaction did not open Settings.
- Application startup was observed in the FR165 simulator.
- Previous team reports documented differing results between team members' simulators and a physical FR165 device.

These results are limited to the reported test environments and do not establish behaviour across all devices.

## 4. Code Investigation

The following components and configuration files were inspected:

- `source/Delegates/SimpleViewDelegate.mc`
- `source/Views/SimpleView.mc`
- `source/Delegates/AdvancedViewDelegate.mc`
- `source/GarminApp.mc`
- `manifest.xml`
- `monkey.jungle`
- `monkey-release.jungle`

Findings:

- The manifest includes both FR165 and FR165M.
- `GarminApp.getInitialView()` returns `SimpleView` with `SimpleViewDelegate`.
- `SimpleViewDelegate.onKeyPressed()` handles `KEY_UP` by starting a long-press timer.
- The timer callback invokes `pushSettingsView()`.
- The UP release handler distinguishes long-press handling from a short press.

The inspected code shows an intended UP long-press path to Settings. It does not establish why the event or navigation fails in the local simulator.

## 5. Simulator Configuration Investigation

The local simulator configuration files were compared:

- `Devices/fr165/simulator.json`
- `Devices/fr165m/simulator.json`

Both configurations contain the same button behaviour mappings:

| Button | Configured behaviour |
|---|---|
| ENTER | `onSelect` |
| UP | `previousPage` |
| MENU | `onMenu` (`isHold: true`) |
| DOWN | `nextPage` |
| BACK | `onBack` |

Differences observed between the two files include button hit-area dimensions and coordinates, and the device image.

The UP mapping is a relevant investigation lead because the application delegate contains explicit `KEY_UP` handling. However, the configuration comparison alone does not prove that this mapping prevents the application from receiving the expected key event.

## 6. Build Verification and Limitation

Build attempts were made for:

- FR165 debug
- FR165 release
- FR165M debug
- FR165M release

All four attempts stopped because the configured signing key was unavailable.

The recorded error was:

`Unable to load private key: /Users/riri/developer_key.der (No such file or directory)`

A subsequent build attempt without `-y` also stopped because the SDK requires a private key.

Therefore:

- No successful build was produced by this investigation worktree.
- Compilation of the current source was not verified by these attempts.
- The failures must not be reported as application compilation errors.

## 7. Signing-Key Security Context

The WEB-27 security checklist records one potential historical private-key exposure involving `developer_key.pem`.

The checklist states that:

- The key is not tracked in the current working branch.
- The finding was referred to the Watch Development team.
- The affected branch was deleted with approval.
- Key validity and revocation remain unverified.

Git history also shows that `developer_key.der` was added in commit `76f5829` on `origin/feature/simple-home-screen-ui`.

This historical record does not establish that the `.der` and `.pem` files are the same key, nor does it establish the current validity or revocation status of either key.

No historical private key was recovered or used during this investigation.

A valid, approved signing key is required before further signed build verification.

## 8. Manual Verification Status

| Test | FR165 | FR165M |
|---|---|---|
| Install on physical device | Pending | Pending |
| Launch on physical device | Pending | Pending |
| UP short press | Simulator evidence only | Not fully verified |
| UP long press | Simulator failure observed | Simulator failure observed |
| Settings opens | Simulator failure observed | Simulator failure observed |
| DOWN button | Simulator interaction observed | Not fully verified |
| BACK button | Simulator interaction observed | Not fully verified |
| Reinstall and retest on physical device | Pending | Pending |

Physical-device verification for this investigation has not been completed.

## 9. Findings and Root-Cause Assessment

The UP-to-Settings issue was reproduced in the local simulator with the previously tested application packages.

The simulator configuration comparison identified an UP mapping of `previousPage` on both FR165 and FR165M. This is a relevant lead, but it is not sufficient to establish causation.

The current evidence does not determine whether the underlying cause is:

- Simulator key-event mapping or handling;
- Application delegate event handling;
- Settings navigation behaviour;
- A difference in simulator or device environment.

Build verification is also incomplete because an approved signing key was unavailable.

No code fix is proposed because the root cause has not been established.

## 10. Recommended Next Steps

1. Obtain confirmation from the Watch Development team about the approved signing key and its security status.
2. Repeat signed builds using an approved key, without recovering or reusing an unverified historical key.
3. Add or capture event-level diagnostics to establish whether UP press and release events reach the application delegate.
4. Compare simulator behaviour with a controlled physical FR165 and FR165M test.
5. Verify installation, launch, UP short press, UP long press, Settings navigation, DOWN, and BACK on each target.
6. Record the exact simulator version, application package, source commit, and test outcome for each run.

## 11. Conclusion

WCH-09 identified repeatable UP-to-Settings access failures in the local simulator across three previously tested application packages and identified a relevant simulator button-mapping lead.

The investigation did not establish a root cause or verify a corrective code change.

New build verification was blocked by the absence of an approved signing key. Physical-device verification also remains outstanding.

The issue should remain open pending event-level diagnostics, approved build verification, and controlled physical-device testing.

## 12. Evidence Files

- `investigation-log.txt`
- `device-config-diff.txt`
- `build/fr165-build.log`
- `build/`
