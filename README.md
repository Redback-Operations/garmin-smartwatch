# garmin-smartwatch

This project is a **custom Garmin Connect IQ watch app** designed for the **Garmin Forerunner 165**, focused on **cadence-based running feedback**.

The app allows runners to define a **target cadence zone** and receive:

- Real-time visual feedback  
- Haptic alerts when cadence falls outside the target zone  
- Live run metrics including cadence, heart rate, distance, and time  

The goal is to support **cadence awareness and consistency during runs** without overwhelming the runner with complex data.

---

## ✨ Core Features

### 🏃‍♂️ Target Cadence
- User-defined **target cadence value**
- The app automatically creates a ±5spm tolerance zone around this value
- Clear **in-zone / out-of-zone** visual feedback via cadence graph colour coding:
    - 🔴 Red = below target
    - 🟢 Green = within range

### 🔔 Real-Time Alerts
- Visual popup when cadence crosses zone boundaries, displaying:
    - Elapsed timer
    - Yellow warning triangle
    - "Increase Cadence" or "Decrease Cadence" message
    - Vibration ON/OFF status
    - Auto-dismisses after 3 seconds
- Haptic alerts when cadence drops below the target zone
- Single vibration for low cadence

### 📊 Live Run Metrics
- Cadence  
- Heart rate  
- Distance  
- Elapsed time
- Pace (min/km)

### ⏺️ Activity Recording Flow
- From the main screen, tap the screen to be prompted to start a recording
- Press START to begin recording, or BACK to cancel
- Tap the screen again during a recording to open the recording menu (Resume / Pause / Stop)
- Selecting Stop prompts you to save the activity (yes/no)
- Selecting Yes takes you to the summary screen

### 📋 Summary Screen
- Displayed after saving a completed activity, showing:
    - Time
    - Pace
    - Distance
    - Average cadence
    - Cadence Quality

### 🔕 Vibration Toggle
- Double tap the UP button on the main screen to quickly toggle haptic alerts on or off
- Full-screen feedback confirms the new state:
    - 🟢 Green = vibration ON
    - 🔴 Red = vibration OFF
- Pending vibrations are cancelled immediately when disabled

---

### ⚙️ Settings Menu
- Accessible by holding the UP button from the main screen. Scroll between the following screens using UP/DOWN:

### 🎯 Set Cadence Target
- Set your target cadence value in spm (steps per minute)
- Use UP/DOWN to adjust the value by ±1
- Press START to confirm

### 📊 Change Bar Chart Length
- Set the duration of the cadence bar chart displayed during a run
- Options: 15 min, 30 min, 1 hour, 2 hours
- Use UP/DOWN to cycle through options
- Press START to confirm

### 👁️ Summary View ON/OFF
- Toggle the post-run summary screen on or off

---
## Cadence Quality (CQ)

Cadence Quality represents the percentage of valid cadence samples within the configured target range.

## How Cadence Quality Works

CQ = (In-range samples / Valid samples) x 100

- Uses the existing rolling buffer of up to 280 cadence samples.

- Includes both boundaries of the configured range.

- Excludes missing cadence samples.

- Available from the first valid sample.

- Displays --% when no valid samples are available.

- Does not include a smoothness weighting.

- The final score is frozen when recording stops and retained in the saved workout summary.

The score measures target-range adherence, not clinical running efficiency.

## 🧪 Debugging & Diagnostics (Team Update Integration)
Significant development time was spent on debugging, validation, and traceability of the CQ metric.

### What Was Added / Refined
- Implemented Cadence Quality (CQ) as a new metric alongside live cadence
- Built a debug + diagnostic flow so CQ behaviour is visible and traceable in the terminal:
    - Cadence data availability
    - Live CQ values
    - Final frozen summary
- CQ is available from the first valid sample; confidence remains Low during the initial sample window
- Implemented final CQ freezing when cadence monitoring stops
- Added CQ confidence levels:
    - High
    - Medium
    - Low
    Based on cadence data completeness
- Added a CQ trend indicator:
    - Improving
    - Stable
    - Declining
    Using a rolling window of recent CQ values
- Refactored start/stop logic so:
    - Cadence monitoring is explicit
    - Nothing runs in the background unintentionally
- Ensured everything remains within Watch App constraints:
    - No activity recording
    - No FIT file generation

    ### Memory & Timing Validation

Validating the **runtime stability, timer accuracy, and application lifecycle behaviour** of the cadence monitoring system. 
---

### Timer Accuracy (1-Second Tick Validation)

Cadence sampling is driven by a repeating timer configured to execute at a strict **1-second interval**, ensuring predictable data collection and UI updates.

//monkeyc
globalTimer = new Timer.Timer();
globalTimer.start(method(:updateCadenceBarAvg), 1000, true);

Evidence:
Simulator terminal logs showing repeated [TIMER] Tick messages at 1-second intervals.

### Memory Stress Testing (200+ Timer Cycles)

The application was stress tested across 200+ timer cycles while cadence monitoring remained active. Memory diagnostics were periodically logged during runtime to detect leaks or heap growth.

Observed results:

-Stable memory usage (~5–6% of available heap)
-No monotonic increase in memory consumption
-No crashes or garbage collection pressure

This confirms that timer callbacks, cadence buffers, and Cadence Quality computations do not introduce memory leaks.

Evidence:
Simulator logs displaying consistent [MEMORY] Runtime values after extended execution.

###Application Lifecycle Validation (Startup, Pause, Shutdown)

Correct lifecycle handling was validated to ensure safe resource management and prevent unintended background execution.

-Timer initialised during application startup
-Activity safely paused via user interaction
-Timer explicitly stopped and released during application shutdown

Simulator logs confirmed clean startup, correct pause behaviour, and graceful shutdown with no residual timer activity.

Evidence:
Logs showing pause events followed by clean application termination.

## 🎯 Why Cadence Quality Matters

Cadence Quality measures the proportion of valid cadence samples within the configured target range.

This is important because:

- Consistent cadence is linked to **running efficiency**
- Smooth cadence transitions reduce **impact stress**
- Variability in cadence has been associated with **injury risk**
- Stakeholders benefit from **interpretable, higher-level insights** rather than raw sensor noise

CQ is therefore positioned as a **research-aligned exploratory metric** with clear future potential.

---

## 🧠 Abandoned Experiment: “Hardcore Mode” (Postmortem)

An attempted hidden **“hardcore mode” Easter egg** was explored, intended to:

- Dynamically tighten cadence thresholds
- Adapt difficulty for advanced users

However:

- This introduced **significant platform constraints**
- Required shifting from a **Watch App → Activity App**
- Had broader implications than initially anticipated
- Ultimately delayed progress and was rolled back

This served as a valuable lesson in **Connect IQ platform boundaries** and **app-type tradeoffs**.

---

## 🛠️ Compilation Instructions

You must generate your own **Garmin developer key** before compiling.

From the project root:

```

```monkeyc -o TestingCadence.prg -f monkey.jungle -y developer_key.der -w

Run in the simulator:

```
monkeydo TestingCadence.prg fr165
```

If fr165 is not available in your SDK version, a similar device (e.g. venu2) can be used for simulation.

## 📌 Notes
- Cadence Quality is experimental and intended for exploration and research
- Thresholds, confidence bands, and weightings are configurable
- The system is designed for iteration, validation, and future expansion
## Emulator Screenshots

### Forerunner 235
![Forerunner 235](screenshots/fr235.png)

### Forerunner 245
![Forerunner 245](screenshots/fr245.png)
