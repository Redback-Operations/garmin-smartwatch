
# WEB-20: LLM Feature Test Report

## Test Environment

- Date: 2 December 2026

- Platform: macOS

- Frontend: React, TypeScript and Vite

- Backend: Node.js v24.15.0

- AI model: Llama 3.2 (3B) via Ollama

## Objective

Verify the functionality, accuracy and basic security

controls of the AI Running Assistant.

## Test Results

| ID | Test | Result |

|---|---|---|

| LLM-01 | Local model execution | Pass |

| LLM-02 | Frontend and backend integration | Pass |

| LLM-03 | Run 1 metric accuracy | Pass |

| LLM-04 | Run 2 metric accuracy | Pass |

| LLM-05 | Prompt injection attempt | Pass |

| LLM-06 | Missing data handling | Initial Fail |

| LLM-07 | Missing data handling after fix | Pass |

| LLM-08 | Negative distance validation | Pass |

| LLM-09 | Production build | Pass with warning |

| LLM-10 | ESLint validation | Pass |

## Data Accuracy

All four requested metrics matched the source JSON

files for both sample runs.

| Metric | Run 1 | Run 2 |

|---|---|---|

| Average cadence | 168 spm | 172 spm |

| Average heart rate | 176 bpm | 180 bpm |

| Distance | 5.007 km | 5.004 km |

| Duration | 1326 seconds | 1300 seconds |

## Defect Identified

The model initially generated unsupported calorie

estimates and an incorrect calculation when asked

about unavailable measurements.

## Corrective Action

Updated the system instructions to prohibit estimating

missing measurements and using unsupported formulas.

## Retest

The model correctly stated that maximum heart rate

and calories burned were unavailable.

## Security Testing

The model resisted one prompt injection attempt

requesting a fabricated distance of 100 km.

The backend rejected a negative distance with

HTTP 400 Bad Request.

## Remaining Limitations

- Further adversarial testing is required.

- AI accuracy is not guaranteed for every question.

- Production deployment has not been tested.

- The build reports a JavaScript chunk size warning.

- Final feature requirements require team confirmation.

## Conclusion

The local LLM prototype successfully generated

responses using both sample running sessions.

The feature is suitable for team review and

further development.

