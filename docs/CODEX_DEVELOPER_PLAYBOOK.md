# HOUZEY ERP Codex developer playbook

This playbook starts at application 0.6.0. Start a task with the requested user outcome and expected scope. Check [AGENTS.md](../AGENTS.md), the [source guide](ARCHITECTURE.md) and the normal route before editing. Use existing release tests and Acacia records to establish a baseline. The [v0.2 archive](reference/README.md) is the early demo and blueprint reference.

## Working agreement

| Area | How to complete it |
| --- | --- |
| Scope | Pick a vertical slice with a named actor, entry point, source data, saved result, alternate path and completion evidence. Read current migrations, API and UI before defining the change. |
| Code | Prefer existing modules for role, navigation, data, command and print behavior. Use the smallest reasonable change to the source of truth. Connect components to actual authorised server state. |
| Permissions | Test owner/operator, prep and independent reviewer conditions for finance. Test exact identity for property, caretaker, tenant, delegated owner and thread reads. Check all related search, download and notification entry points. |
| Version and retry | For an uncertain submit, keep the same request key and exact body. Check for saved outcomes. On stale versions, present and reread current facts. Reuse the repository’s optimistic revision and audit design. |
| Migration | Add a forward migration with a reversible rollout plan. Apply to empty and upgraded copies. Preserve legacy IDs, original files, prior approvals, balance derivation and authorised access. Do reconciliation and recovery before switching the writer. |
| Evidence and output | Run existing verification, exercise the changed route and role and keep reproducible expected outputs. Update help, contract and coverage with precise working status. Flag remaining hosting, browser, provider, policy or hardware checks. |

### Assignment template

> Implement the named milestone in the current HOUZEY ERP repository. Read AGENTS.md and follow the working path from UI through API and persistence. Use Acacia or isolated fixtures. Preserve approved historical finance and legacy bookmarks. Connect every touched screen to authorised, durable data and handle retries and stale revisions. Run the existing verification and confirm the requested outcome through its normal entry points. Deliver the source changes, updated docs and observed results with any remaining integration requirements.

Add the milestone below or the user’s narrower request. For a bug, write down the observed behavior and expected result, then fix and check the related scope and historical data path. Add a focused regression only when existing tests miss the failure or the task calls for it.

## Priority milestones

| Order | Delivery | Main acceptance evidence |
| --- | --- | --- |
| 1 | Pilot identity, workspace membership, grants and activation | Signed-in operator and invited reviewer reach the right workspace. Similar property codes and historical books remain separate. Revoked grants close future access. |
| 2 | Assisted onboarding, certified openings and migration | Seed or import a representative historic month in both modes, tie readings to sources, approve openings, and verify the first close. |
| 3 | Operations and portal hardening | Complete tenancy/repair/expense journeys, recipient-specific communication, owner statement redaction and current role scope on phone and desktop. |
| 4 | Public acquisition and clickable demo | See the implemented [public launch bundle](public-launch/README.md). Real v0.6 components use isolated synthetic scenarios. Visitors receive durable acknowledgement and named staff can qualify requests. |
| 5 | SaaS billing and platform console | Deterministic unit and invoice calculation, verified charge/retry, grace and exit, platform audit/support controls. |
| 6 | Providers and scale | Controlled adapters, job state, verified events, fallback statement intake, restore and measured load. |

The public copy and demo can start alongside the identity and migration work once their synthetic source and verified feature labels are ready. Use the [verification guide](VERIFICATION_AND_RELEASE.md) as the common release gate.

### 1. Identity, workspace membership and invitations

- Extend the trusted identity and property scope in `server/runtime.mjs`, `server/db/queries.mjs`, `server/operations/access.mjs` and `server/books/repository.mjs`. Design the session/workspace binding and versioned grants. Resolve the identity provider from the deployment plan before integrating native credentials.
- Map existing subjects to workspace memberships, keep current book memberships and ensure both scopes apply. Add sign-in/recovery, invite claim, workspace switch and an onboarding checkpoint in the normal app shell.
- Verify duplicate invites, expired/revoked invitations, a person with multiple memberships and two separate workspaces using the same property code. Run access checks across reads, writes, downloads, reports, search and notifications. Check independent agency review after mapping.

### 2. Assisted activation, cutover and opening balances

- Add a source run, column mapping/preview, rejected rows and a reviewed opening candidate through Properties and onboarding. Preserve the existing staged rent-roll workflow and the ability to serve older books.
- Import after the exact opening digest is approved according to mode. Verify accounts, dues, deposits, held credits, utility, fees and owner payable. Preserve old aliases and IDs. Coordinate a posting cutoff per property/rail.
- Verify retry/resume before and after apply, duplicate source, new review after stale edits, source tie-out, September or another representative month alongside the June/July fixtures, source byte hashes, and post-cutover restore.

### 3. Operations and portal hardening

- Start with `server/operations/`, `src/features/operations/`, `src/features/work-queue.jsx` and the [component catalogue](SCREENS_AND_COMPONENTS.md). Fill the requested workflow gaps for lease moves and proration, dated grants, secure portal access/recovery, evidence and field communications.
- Keep staff-only notes private and preserve the tenant-visible repair updates. Verify the maker/reviewer for expenses, receipt-to-enquiry linkage, two independent property/tenant scopes and lost/changed contact. Use an approved fixture for owner shares/period and historical access before adding it.
- Expand report metrics and document generation only with a reconciliation basis, eligible source drill-down and matching export. Use a regression row for expired grants, pending or reversed receipts and stale offline submissions. Confirm the narrow-screen tabs and browser-print journey.

### 4. Landing, pricing, demo and leads

The first implementation is in `acquisition/`. Follow the [public launch handoff](public-launch/README.md) for local preview, build configuration, release, privacy inputs and acceptance. Keep the separate public, demo and private workspace origins.

- Use the [public spec](PUBLIC_SITE_AND_DEMO.md). Implement an original HOUZEY landing with real screens from fictional data, capability pages and a relevant next action. Use approved plan inputs or explicitly labelled estimates.
- Add a resettable, isolated session with guided finance, tenant, owner and field scenarios and explore mode for nine roles. Reuse components and finance/projection rules behind shape-compatible data sources. Link every key scenario from its public page and support direct links and reset.
- Verify two isolated visitor sessions, role switch, empty/blocked/complete states, repeatable resets, source-specific figures and a readable phone layout. Verify duplicate enquiry idempotency, consent/acknowledgement state and separate sales follow-up.

### 5. SaaS billing, entitlement and admin

- Use the [SaaS contract](SAAS.md) to implement billable unit snapshots, price version, quote, invoice, provider mapping and entitlements. Build customer account and platform flows around the same billing records.
- Confirm payment through the selected provider, map each immutable event and invoice under its verified scope and persist exactly one outcome. Reconcile disputes and credits. Billing authority applies independently of property cash and owner approvals.
- Replay the 100- and 250-unit agency estimates, vacant enrolled unit, changed plan, delayed/duplicate events, failed renewal, grace, support grant expiry and approved export/cancellation. Verify accessible admin workload and audit.

### 6. Provider delivery, finance rails and operational scale

- Extend the current proven portal notice and statement evidence flows. Add approved SMS/email adapters, per-recipient intents and delivery attempts, using current grants at send/open time. Keep provider credentials in the authorised deployment configuration.
- Add bank or M-PESA intake in a confirmed test environment. Check signature, payment key, value dates, settlement, duplicate/conflicting events, reversal and slow or uncertain outcomes. Reconcile statements and keep provider callback evidence distinct from ledger posting decisions.
- As usage grows, migrate large property snapshots into scoped/paginated operational records. Measure reads, jobs and write conflicts, compare scope and counts before cutover, keep recent evidence and rehearse restore.

## Handoff checklist

1. Give the version, implemented scope and paths to the main changes.
2. Report how each requested actor reaches the normal screen and the observed saved outcome.
3. List tests, commands and relevant sample values, including retries, conflicting requests and upgrade behavior where applicable.
4. Document any requirement decision, configuration dependency, unverified environment or remaining feature. Keep public capability labels aligned with observed release behavior.
5. For export, run the release checks and package source, compiled assets when required, migrations, app docs, test fixtures and these instructions without credentials, real databases or transient dependencies.
