
# WEB-27: Privacy and Security Check

Tester: Rahaf Alotaibi

Date: 12 December 2026

## Security checklist

- [x] Reviewed the database schema for GPS coordinates, names and watch serial numbers.

- [x] Reviewed the FIT data privacy filtering.

- [x] Verified that database sample inserts use parameterized queries.

- [x] Added seven automated authentication tests.

- [x] Verified rejection of missing, incorrect and malformed credentials.

- [x] Verified that missing authentication settings deny access.

- [x] Improved Git ignore rules for local credentials.

- [x] Added a privacy reminder to the runner ID field.

- [x] Scanned available Git history using Gitleaks.

- [x] Refer the historical watch developer key finding to Nick and document the completed branch remediation.

- [ ] Confirm key validity and revocation with the Watch Development team.

- [ ] Verify authentication on the deployed website.

- [ ] Verify protection of implemented API endpoints.

- [ ] Verify privacy of data stored in the live D1 database.

- [ ] Verify that only approved factual data is sent to AI services.

- [ ] Agree on runner ID validation with the web development team.

## Automated test results

- New authentication tests: 7 passed.

- Existing web tests: 13 passed.

- Total: 20 passed, 0 failed.

- ESLint: Passed.

- Production build: Passed with a bundle size warning.

## Secret scanning

Tool: Gitleaks 8.30.1

Commits scanned: 316

Data scanned: approximately 53.26 MB

Findings: 1

A potential historical private key exposure was identified in developer_key.pem. This finding relates to the watch application development and signing process, rather than the web application.

No key material is included in this report.

The key is not tracked in the current working branch.

The finding was referred to Nick for coordination with the Watch Development team. The affected branch was deleted with his approval. Key validity and revocation remain unverified.

## Improvements implemented

1. Added automated authentication regression tests.

2. Protected additional local environment and Cloudflare configuration files.

3. Added a reminder to use anonymous runner IDs instead of personal information.

## Limitations

The authentication tests exercise the middleware locally, not the deployed website.

The database review covers the repository schema, not live D1 records.

The runner ID reminder does not enforce anonymous identifiers.

No AI integration was identified by the current application source search.

AI payload privacy must be verified when the integration is available.

Health metrics and activity timestamps still require appropriate privacy protection.

The affected remote branch was deleted with team approval. Key validity and revocation remain unverified.

A secret scan cannot guarantee the absence of every possible secret.

## Handover

Future developers should run the authentication tests after changing login or API functionality.

Repeat secret scanning before releases.

Review server-side data validation when database saving is implemented.

Track the remaining web security checks as the relevant features become available. The historical watch developer key finding is tracked separately from the web application security review.


## Security remediation - 12 December 2026

- Confirmed that the flagged commit was dated 18 April 2026.

- Obtained approval from Nick to remove the affected branch.

- Successfully deleted the affected remote branch.

- Confirmed no remaining remote branches contain the flagged commit.

- Repeated the Gitleaks security scan.

### Post-remediation results

- Commits scanned: 312

- Data scanned: 49.71 MB

- Findings: 0

- Exit code: 0

- Result: PASS within the scanned Git references.

The original finding is no longer detected in the scanned references.

Key revocation and removal from historical copies remain unverified.

No other branches were deleted by this remediation.
