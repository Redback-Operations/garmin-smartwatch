
# Reusable FIT Testing Kit

Created by Rahaf Alotaibi

Redback Operations - Garmin Watch Project

## Purpose

This testing kit helps current and future students test FIT file processing using reusable synthetic activity files.

## Test Fixtures

| File | Purpose | Expected Result |

|---|---|---|

| TC05-short-run.fit | Short running activity | Accepted with 2 data points |

| TC06-paused-run.fit | Running activity with a pause | 10 seconds active time and 25 seconds elapsed time |

| TC07-missing-heart-rate.fit | Missing heart rate | Heart rate remains null |

| TC08-corrupted.fit | Damaged FIT file | File rejected |

| TC09-cycling.fit | Unsupported activity | File rejected |

## Running the Tests

From the web directory, run:

    npm ci

    node --test tests/fitFixtures.test.ts

All five tests should pass.

To run all web tests:

    node --test tests/*.test.ts

## Previous QA Findings

During WEB-05 testing, missing average heart rate was found to return zero instead of null.

This issue was fixed by Elina in PR #135.

TC07 now provides a reusable regression test for this issue.

## Guide for Future Students

1. Identify a new testing scenario.

2. Create a synthetic FIT file for that scenario.

3. Save the file in this fixtures directory.

4. Add an automated test in fitFixtures.test.ts.

5. Document the expected result.

6. Run the tests before submitting a pull request.

## Future Development

Suggested areas for future students:

- Create a reusable FIT fixture generator.

- Add missing cadence test cases.

- Test activities with no recorded data.

- Test longer running activities.

- Test duplicate file uploads.

- Add database saving and retrieval tests.

- Connect fixture tests to the full end-to-end testing workflow.

- Add automated execution to CI after team approval.

## Limitations

These tests cover FIT file processing, not the complete upload and database workflow.

Synthetic files do not replace physical Garmin device testing.

The paused activity uses artificial distance values and is intended for parsing tests.

## Original QA Report

See WEB05-Test-Report.md for the original manual testing results.
