#!/bin/bash

set -u

ROOT="$(pwd)"
SDK="$HOME/Library/Application Support/Garmin/ConnectIQ/Sdks/connectiq-sdk-mac-9.3.0-2026-10-20-95888f262"
OUT="$ROOT/test-results/WCH09"
REPORT="$OUT/WCH-09-Investigation-Report.md"

mkdir -p "$OUT"

exec > >(tee "$OUT/investigation-log.txt") 2>&1

echo "======================================"
echo "WCH-09 FR165 INSTALL / ACCESS INVESTIGATION"
echo "Date: $(date)"
echo "======================================"

echo
echo "1. GIT STATUS"
git status --short
git branch --show-current
git log -1 --oneline

echo
echo "2. SDK INFORMATION"
echo "SDK: $SDK"
"$SDK/bin/monkeyc" --version 2>&1 || true

echo
echo "3. DEVICE CONFIGURATION"
for DEVICE in fr165 fr165m; do
    FILE="$HOME/Library/Application Support/Garmin/ConnectIQ/Devices/$DEVICE/simulator.json"
    echo "--- $DEVICE ---"
    if [ -f "$FILE" ]; then
        shasum -a 256 "$FILE"
        grep -ni -C 2 -E '"gesture"|"id"|"display"' "$FILE" | head -80
    else
        echo "Configuration file missing"
    fi
done

echo
echo "4. DEVICE CONFIG DIFFERENCES"
diff -u \
"$HOME/Library/Application Support/Garmin/ConnectIQ/Devices/fr165/simulator.json" \
"$HOME/Library/Application Support/Garmin/ConnectIQ/Devices/fr165m/simulator.json" \
> "$OUT/device-config-diff.txt" || true

cat "$OUT/device-config-diff.txt"

echo
echo "5. MANIFEST AND BUILD CONFIGURATION"
cat manifest.xml
cat monkey.jungle
cat monkey-release.jungle

echo
echo "6. UP BUTTON HANDLING"
grep -RniE \
"KEY_UP|onKeyPressed|onKeyReleased|triggerLongPress|pushSettingsView" \
source/Delegates source/Views

echo
echo "7. SETTINGS VIEW REGISTRATION"
grep -n -C 5 -E \
"getInitialView|pushSettingsView|SettingsView|SettingsMenuDelegate" \
source/GarminApp.mc source/Delegates/*.mc

echo
echo "8. AVAILABLE RELEASE BUILDS"
find prod -type f -name "*.prg" -print

echo
echo "9. BUILD TESTS"

mkdir -p "$OUT/build"

for DEVICE in fr165 fr165m; do
    for CONFIG in monkey.jungle monkey-release.jungle; do

        NAME="${DEVICE}-$(basename "$CONFIG" .jungle)"

        echo
        echo "Building $NAME"

        "$SDK/bin/monkeyc" \
            -f "$CONFIG" \
            -d "$DEVICE" \
            -o "$OUT/build/$NAME.prg" \
            -y "$HOME/developer_key.der" \
            2>&1

        RESULT=$?

        if [ "$RESULT" -eq 0 ]; then
            echo "BUILD PASS: $NAME"
            shasum -a 256 "$OUT/build/$NAME.prg"
        else
            echo "BUILD FAIL: $NAME"
        fi

    done
done

echo
echo "10. SIMULATOR STATUS"
ps aux | grep -i '[s]imulator' || true

echo
echo "11. PREVIOUS TEST EVIDENCE"
grep -RniE \
"FR165|settings|UP button|install|simulator|reinstall" \
test-results docs 2>/dev/null | head -200

echo
echo "12. ORIGINAL PRG HASHES"
find prod -type f -name "*.prg" -exec shasum -a 256 {} \;

echo
echo "13. GENERATING INVESTIGATION REPORT"

cat > "$REPORT" <<'EOF'
# WCH-09: FR165 Inconsistent Install and Access Investigation

## Objective

Investigate inconsistent installation and application access on Garmin
Forerunner 165 devices and simulators.

## Scope

- Forerunner 165 (FR165)
- Forerunner 165 Music (FR165M)
- Connect IQ SDK 9.3.0
- Application build configurations
- UP button event handling
- Settings navigation
- Simulator device configurations

## Previous Test Evidence

Three application builds were previously tested:

- FR165 v1.0.4
- FR165 v1.0.3
- FR165 Music v1.0.3

The UP button did not open Settings in the local simulator during these tests.

Mouse interaction with the DOWN button worked in the FR165 simulator.
Mouse interaction with UP did not open Settings.

Previous reports also documented inconsistent results between team members'
simulators and a physical FR165 device.

## Code Investigation

The following components were inspected:

- SimpleViewDelegate
- SimpleView
- GarminApp
- SettingsView
- AdvancedViewDelegate
- manifest.xml
- monkey.jungle
- monkey-release.jungle

The application manifest includes both FR165 and FR165M.

The UP long-press handler uses a timer started from onKeyPressed.
The timer callback calls pushSettingsView().

The root cause has not yet been established.

## Build Verification

See investigation-log.txt for build results.

A successful build confirms compilation only. It does not prove successful
installation or correct button behaviour on a physical device.

## Device Configuration

See device-config-diff.txt for the comparison between FR165 and FR165M
simulator configurations.

## Manual Verification Required

The following tests must be completed and recorded:

| Test | FR165 | FR165M |
|---|---|---|
| Install application | Pending | Pending |
| Launch application | Pending | Pending |
| UP short press | Pending | Pending |
| UP long press | Pending | Pending |
| Settings opens | Pending | Pending |
| DOWN button | Pending | Pending |
| BACK button | Pending | Pending |
| Reinstall and retest | Pending | Pending |

## Conclusion

The UP-to-Settings access issue is reproducible in the local simulator
across the previously tested application builds.

The available evidence does not establish whether the root cause is
application event handling, simulator configuration, or an environment
specific issue.

Further physical-device verification and event-level diagnostics are
required before proposing a code fix.

## Evidence Files

- investigation-log.txt
- device-config-diff.txt
- build/

EOF

echo
echo "======================================"
echo "WCH-09 INVESTIGATION COMMANDS COMPLETE"
echo "======================================"
echo "Report: $REPORT"
echo "Log: $OUT/investigation-log.txt"
echo "Device comparison: $OUT/device-config-diff.txt"
echo "Builds: $OUT/build/"
