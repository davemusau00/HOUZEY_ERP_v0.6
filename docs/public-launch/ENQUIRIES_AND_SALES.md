# Public enquiries and sales follow-up

Walkthrough, quote and pilot forms submit to the HOUZEY-owned acquisition intake service. One protected SQLite database stores requests and staff actions. The isolated demo stores unrelated, resettable Acacia practice state.

## Browser and API contract

The visitor opens the form on the public site. `GET /api/public/v1/receipt` establishes a host-only, HttpOnly browser cookie and returns no prior receipt on first use. The form sends `POST /api/public/v1/enquiries` with same-origin JSON and a UUID `Idempotency-Key`. An accepted request returns HTTP 201 with an opaque `HZ-` acknowledgement reference and received timestamp. The response contains no visitor contact or sales case status.

An identical replay by the same browser with the same key returns the same receipt. A changed body under a used key returns HTTP 409. The browser-bound receipt read uses `GET /api/public/v1/receipt` and optional `X-Enquiry-Key`. That lets a visitor recover an acknowledgement after a dropped response. Receipts have a seven-day retrieval window. The saved case uses the configured retention duration and purges expired personal information together with its audit trail.

Accepted fields are name, one work email or phone number, operating role, managed-unit band, request type, notice version and acceptance, plus optional current-process and goals text. The form also stores an allowlisted source. It rejects portfolio uploads, arbitrary request fields, stale notice versions, cross-origin submissions and oversized input.

The OpenAPI document is [openapi.json](../../acquisition/intake/openapi.json). The default notice version and retention are local preview values. Production requires an approved notice version, exact HTTPS public and staff origins, an external durable database path and explicit retention configuration.

## HOUZEY staff workflow

The staff queue runs on a separate hostname and same SQLite acquisition authority. Staff authenticate as named users backed by a salted scrypt credential file. Nginx restricts the hostname to the nominated private or VPN network. The application validates browser origin for changes, versions each request and retains an attributed action history.

Staff can claim or assign the request, record contact, qualify it, hand it to assisted onboarding or close it with an outcome. Each action has a required next-action note where relevant. Stale writes receive a conflict and re-open the current case. The queue surfaces unassigned count, oldest unassigned date, request type, unit band and originating intent.

Provision users in a private directory using the interactive utility. It reads secrets from a hidden prompt.

```sh
node acquisition/intake/manage-staff.mjs set /etc/houzey-acquisition/staff.json staff-user
node acquisition/intake/manage-staff.mjs remove /etc/houzey-acquisition/staff.json former-user
```

Deploy the staff JSON readable only to the intake service account. Restart the intake service to reload it. Remove departing staff and rotate their credentials. Do not include the credential file in a release archive.

## Operations

- Public request bodies, contacts, names, goals, cookie IDs and authorization values stay out of Nginx access logs. The supplied Nginx format records remote address, method, path without query, status and duration.
- Nginx applies a per-IP limit on public submissions. The intake also applies browser-based limits. Use trusted client IP handling if placing another proxy or CDN in front of the VPS.
- The public reverse proxy serves only the enquiry and receipt API paths. Demo and private ERP API routes are not exposed from the public origin.
- Receipts do not disclose information through query strings. Use the browser storage key and cookie to resume acknowledgement retrieval.
- Keep operational backups with an approved retention policy. Back up SQLite consistently. Restore into a separate directory and check acknowledgement, case version, assignment and history before using the restored store.
- Ensure receipt and sales retention agree with the reviewed public privacy notice and the service’s actual backup-expiry practice.

Tests cover duplicate concurrent submission, lost response after restart, browser scope, validation, rate limits, named-user authorization, stale versions, assignment and audit, and personal-data retention. The intended reverse proxy and staff network still require staging acceptance.
