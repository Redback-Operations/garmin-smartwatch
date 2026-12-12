# QA-07: Garmin Dashboard Metrics Validation

## Overview

This QA task checks whether the metrics displayed on the Garmin web dashboard match the source running data.

Testing was carried out using two sample runs, with additional checks for missing and invalid data.

## Test Results

- **Total test cases:** 12
- **Passed:** 11
- **Partial pass:** 1
- **QA findings:** 1

The tests cover distance, duration, cadence, heart rate, kilometre splits, running dynamics and missing-data handling.

TC12 identified a minor navigation issue when opening `/runs/` without a run ID. The page content is blank, although the Run review navigation link still works.

For the full test steps, calculations, screenshots and results, see the [QA-07 Test Execution Report](QA-07_Test_Execution_Report_v1.0.pdf).

## Python Verification

Two scripts were created to check dashboard calculations against the sample data:

- `qa07_verify_splits.py` — verifies average cadence and heart rate for each kilometre split.
- `qa07_verify_dynamics.py` — verifies running dynamics metrics, including stride length, vertical oscillation, vertical ratio and ground contact time.

Run the scripts from the repository's root directory:

```bash
python test-results/QA-07/qa07_verify_splits.py
python test-results/QA-07/qa07_verify_dynamics.py
```

Both scripts use the original files in `web/sample-data/`.

## Reproducing TC11: Missing and Invalid Data

A temporary copy of the original Run 1 dataset was used for these tests.

### Setup

1. Copy `web/sample-data/R001_run1.json`.
2. Rename the copy to `R001_run1_missing.json` and keep it in the same directory.
3. Open `web/src/pages/RunDetail.tsx`.
4. Add this temporary import:

```tsx
// Temporary import for TC11 testing.
// Change the filename if your copied JSON has a different name.
import missingRun from "../../sample-data/R001_run1_missing.json";
```

5. Add this entry to the existing `sampleRuns` object:

```tsx
 // Temporary entry for TC11 testing.
R001_missing: missingRun,
```

6. Start the dashboard with `npm run dev` from the `web` directory.
7. Open `http://localhost:5173/runs/R001_missing`.

### Test Scenarios

Reset the temporary JSON file to the original Run 1 data before each independent scenario, except scenario 8.

| Scenario | Test modification | Expected behaviour |
|---|---|---|
| 1 | Set all `stride_length_m` readings to `null` | Stride length and vertical ratio show No data |
| 2 | Set all `vertical_oscillation_cm` readings to `null` | Vertical oscillation and vertical ratio show No data |
| 3 | Set all `ground_contact_ms` readings to `null` | Ground contact time shows No data |
| 4 | Use the original data without balance readings | Ground contact balance shows No data |
| 5 | Set all `cadence_spm` readings to `null` | Empty cadence chart, N/A for time in zone, and dashes for split cadence |
| 6 | Set all `heart_rate` readings to `null` | Split heart-rate values show dashes |
| 7 | Set the first three `stride_length_m` readings to `null` | Stride length 1.33 m; vertical ratio 7.7% |
| 8 | Keep scenario 7's changes, then set the fourth and fifth stride readings to `0` and `-1` | Stride length 1.34 m; vertical ratio 7.6% |

To check scenarios 7 and 8 using Python, temporarily add the following line to the bottom of `qa07_verify_dynamics.py`:

```python
check_run("R001_run1_missing.json")
```

Run the script again from the repository root and compare the calculated values with the dashboard.

The temporary file should reflect the scenario being checked. The same file is reused with different modifications rather than storing a separate file for every scenario.

### Cleanup

After testing:

1. Remove the temporary import and `R001_missing` entry from `RunDetail.tsx`.
2. Remove the temporary Python `check_run()` line.
3. Delete the temporary `R001_run1_missing.json` copy.

Do not modify or delete the original sample datasets.

## Testing Limitations

Testing was carried out using two sample runs and selected missing and invalid data scenarios. The Python scripts checked the dashboard calculations using the same calculation methods. Other application features and possible input scenarios were not covered.