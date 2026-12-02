# HOUZEY ERP developer instructions

HOUZEY ERP serves Kenyan residential property agencies and owner-operators. Start with the [documentation index](docs/README.md) and the [Codex developer playbook](docs/CODEX_DEVELOPER_PLAYBOOK.md). Use the working source in this repository to verify release behavior. Use the public-site and SaaS specifications for requested future work.

## Work in this codebase

1. Follow the feature from its normal browser route through the API, role check, domain command, persisted result and related reads. Inspect the current callers and installed scripts before choosing what to change.
2. Reuse the established React shell, common components, book rules, operations projections and scoped access. Build a coherent path from setup or authorised input to a usable result and recovery. Retain existing bookmarks, IDs and both API prefixes where current callers use them.
3. Work with synthetic Acacia fixtures or separately authorised test data. Use loopback with an isolated database for local operation and the nine-role rehearsal for distinct actors. Keep the trusted identity boundary for hosted environments.
4. Keep approved evidence, statements, digests, issued versions, journal and historical access rules traceable through changes. Apply compatible forward migrations and exercise both fresh and upgrade databases. Preserve applied migration files and the journal.
5. Implement authorisation on the server. Read current scope before acting on property, book, tenant, owner, message, file, audit or job records. Preserve separate agency maker/reviewer approval and exact version and digest checks. Treat visibility in the UI as an aid to navigation.
6. Validate KES minor units, effective dates, bounds and source controls. Keep accepted action, version, audit and retry result consistent across transient errors and concurrent edits. Read verified state after uncertain external outcomes.
7. Confirm the server-backed outcome before showing success. Add clear loading, empty, stale, revoked and error states where needed. Include keyboard focus, phone width, accessible labels and available print behavior for new or changed screens. Keep in-product help and actionable copy current.
8. Keep platform billing, demo data and property finance in their respective scoped models. Any provider or SaaS feature needs configured and verified inputs before showing live outcomes or public availability.
9. After behavior changes, run `npm run verify` and a targeted check from the normal entry point. Inspect the working [API contract](docs/api/openapi.json), guides, components and coverage to update affected references. Record evidence, remaining validation and any decisions in the handoff.

## Commands

| Job | Command |
| --- | --- |
| Install pinned dependencies | `npm ci` |
| Work from source | `npm run dev` |
| Reproduce tests, build and API smoke | `npm run verify` |
| Run compiled app | `npm start` |
| Rehearse separate roles | `npm run rehearse` after building or from the compiled export |

Node.js 22.13 or newer is the app’s supported minimum. Read the [release guide](docs/VERIFICATION_AND_RELEASE.md) before migrations, hosting, restore, integration or print checks. The [historical archive](docs/reference/README.md) supplies design references and runs in an isolated folder.
