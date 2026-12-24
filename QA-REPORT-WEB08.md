
# WEB-08 – QA Testing Report

**Project:** Garmin Smartwatch  

**Area:** FIT Upload, Run History, Sessions API and CSV Export  

**Environment:** Local development environment  

**Date:** 17 December 2026

## 1. Automated Test Results

| Test Suite | Passed | Failed |

|---|---:|---:|

| FIT and CSV regression tests | 13 | 0 |

| Sessions API integration tests | 6 | 0 |

| Duplicate upload test | 1 | 0 |

| FIT fixture tests | 5 | 0 |

| **Total** | **25** | **0** |

Additional checks:

- ESLint passed.

- Functions TypeScript check passed.

- Production build completed successfully.

- Three real Garmin FIT files parsed successfully, containing 2,927 data points in total.

## 2. Manual Browser Testing

| Test Case | Expected Result | Result |

|---|---|---|

| TC05 – Short running activity | Accept valid running FIT | PASS |

| TC06 – Paused running activity | Accept paused running FIT | PASS |

| TC07 – Missing heart rate | Display No data instead of zero | PASS |

| TC08 – Corrupted FIT | Reject damaged file with a clear message | PASS |

| TC09 – Cycling activity | Reject unsupported activity | PASS |

| CSV Export | Export activity data | PASS |

| Run History | Display saved activities, newest first | PASS |

### Observations

- Corrupted FIT files were rejected with a clear error message.

- Cycling activities were rejected because only running activities are supported.

- Missing heart rate was displayed as "No data".

- CSV export was successful and contained 15 columns.

- Run History displayed eight saved runs, newest first.

## 3. Duplicate Upload Observation

Uploading the same running activity more than once creates separate saved records with different IDs.

This behaviour was reproduced in the local D1 integration test.

**Recommendation:** Confirm whether duplicate uploads are intended. If not, consider implementing duplicate detection or an idempotency mechanism.

This remains an observation pending product confirmation, not a confirmed defect.

## 4. Testing Limitations

- Testing was performed in a local development environment using a disposable local D1 database.

- Production database and deployment behaviour were not tested.

- The paused-run upload was accepted, but exact paused-time calculations were not independently verified.

- Browser testing covered the scenarios listed above, not every possible end-to-end workflow.

## 5. Overall Result

The tested FIT validation scenarios, activity uploads, CSV export, and Run History behaved as expected.

One duplicate-upload observation requires product confirmation.

**Overall QA Status: Core tested scenarios passed, with one observation requiring team confirmation.**

