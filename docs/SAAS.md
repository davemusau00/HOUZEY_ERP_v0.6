# HOUZEY ERP SaaS product and platform

**Product specification · Planned**

A customer workspace is an organisation with one agency or owner-operated mode, staff membership, properties and SaaS billing authority. HOUZEY invoices the workspace for software access. Its subscription receipts, adjustments and revenue records belong to the platform billing domain. Tenant rent, deposits, fees and agency-to-owner remittances belong to each property’s operating records.

## Identity and onboarding

The v0.6 app has signed-in account IDs, active property grants and explicit agency book reviewers. The SaaS model adds first-party identity, organisation memberships, verified onboarding, invitations and session recovery. Preserve existing operator and reviewer access during mapping and cutover.

| Proposed route group | Actor and primary interaction | Required states and checks |
| --- | --- | --- |
| `/sign-in`, `/verify`, `/recover`, `/reset` | Staff or owner-operator verifies contact and opens or recovers an account. | Invalid, expired or used challenge. Retry limits and session expiry. Step-up for sensitive actions and platform staff. |
| `/sign-up`, `/activate` | Verified workspace creator chooses agency or owner-operator, confirms workspace and agreement, accepts pilot or plan. | Repeated submit recovers same workspace, pending provisioning, account already invited, conflict/error recovery. |
| `/invite/{token}` | Recipient accepts scoped role, sees the right workspace and starts the role tour. | Expired/revoked invitation, verified identity match, second reviewer requirement, already a member, resend and audit. |
| `/choose-workspace`, `/app/{workspaceSlug}` | An account enters an eligible workspace and selects property, month or assigned work. | Current membership and entitlement are derived server-side. Clear unscoped views, filters, uploads and local state on switch. Persist the authorised destination after refresh. |
| `/onboarding/*` | Guided setup for operator details, first property, verified collection accounts, dated mandate, staff roles, import and rehearsal. | Resume safe steps. Show blocking files/mappings, opening approval, authorised posting cutoff and first verified close. |
| `/tenant/access`, `/tenant/verify`, `/tenant/recover` | Resident verifies contact, picks an eligible tenancy and reaches Balance, History or Help. | Expiry, shared/reassigned numbers, contact corrections, revocation and former-resident history rules. Resolve access against the tenancy before responding. |
| `/owner/access`, `/owner/recover` | Owner or delegate confirms an invite and reads approved statements/activities under a dated entitlement. | Verify share, property, period and approved publication. Expired or revoked grants guide users to the operator. |
| `/field/*` | Caretaker opens assigned units, jobs, field notes and team conversations. | Verify current unit and assignment. Offline drafts retain scope, reviewed revisions and expiry and sync through normal command validation. |

### Grant and identity model

| Record | Minimum attributes | Enforcement |
| --- | --- | --- |
| Identity and verified contact | Stable subject, provider link and verified contact history | Account recovery and linking follow the selected identity service. Resolve duplicate and legacy identities using verified records. |
| Workspace and membership | Stable workspace ID, mode, status, legal/display record, member subject and lifecycle | Every app request resolves session/workspace. No application write uses a client-selected workspace without checking membership. |
| Role grant | Role and property/account/tenancy/beneficiary scope, effective interval, issuer, approval, revoke reason | Authorise every record and file. Supply readable denial and recovery states. Step-up or second actor where policy requires. |
| Owner mandate and portal grant | Beneficiary, effective shares, delegated owner, allowed periods and redaction policy | Entitlement changes are dated. Preserve historical approvals and expose only authorised views after a change. |
| Support grant | Request, reason, workspace, record scope, expiry, approver and access audit | Platform role authorises platform tasks. Customer-data access follows the short-lived scoped support grant. |

Financial authority is property-specific. SaaS billing contacts manage HOUZEY plan and invoices. Agency finance permissions remain per applicable property, book and approval. A reviewer approves the exact version from a distinct account when the workflow requires it.

## Pricing and usage

**Working commercial assumption.** Agency plan KSh 7,500 per month for up to 100 active managed units, plus KSh 60 for each additional unit. Count an enrolled lettable vacant unit. Assisted migration KSh 15,000–35,000 once after source review. The estimates are proposals and require an approved price version before publication. At 250 units the example is KSh 7,500 + 150 × KSh 60 = **KSh 16,500 per month**. Owner-operated plan and policy details remain commercial decisions.

Capture one reproducible usage snapshot per billing period and applicable price version. Record count cutoff, timezone, enrolled unit IDs, reason for each inclusion/exclusion, adjustments and approver. Retain the invoice’s applied plan, thresholds, fee and discount/proration decisions, currency, tax configuration under approved requirements and effective dates. Give the billing contact a way to inspect and dispute the count. Treat quote, invoice, provider payment, refund and entitlement as distinct records with a shared reference trail.

| Policy decision | Required input before commercial release |
| --- | --- |
| Plans | Owner-operated package, included modules, thresholds, usage by property type and pilot length |
| Unit count | Cutoff and data source, treatment of temporary disablement, merged properties and changes during a period |
| Fees and term | Setup fee scope, discounts, proration, taxes, effective dates, minimum term and renewal terms |
| Collection | Invoice or hosted checkout, chosen provider, receipt/reversal/disputes and reconciliation owner |
| Access lifecycle | Pending, grace, suspension, reactivation, cancellation and historical export rules |
| Service | Assisted migration effort, support hours, escalation, retention and exit terms |

## Customer billing screens

| Route relative to workspace | Primary views and interactions |
| --- | --- |
| `/subscription` | Current plan, included/used units, current state, next renewal, estimated charge and support. |
| `/subscription/usage` | Period cutoff, counted/excluded units, evidence, overage and dispute. |
| `/subscription/plans`, `/subscription/change` | Compare offers, approve quote or preview upgrade/downgrade with effective date and authorised acceptance. |
| `/subscription/checkout`, `/subscription/return` | Hosted checkout or invoice flow. After return, retrieve verified payment status from the service. Show processing, paid, failed or cancelled with next action. |
| `/subscription/payment-methods` | Approved billing method/invoice instructions, default/replacement, verified billing recipient and linked payment status. |
| `/subscription/invoices`, `/subscription/invoices/{invoiceId}` | Charges, setup/add-on, credits, due date, settlement/receipt, download and access history. |
| `/subscription/manage` | Trial/pilot end, renewal, failed payment, grace, cancel at term end, reactivation, exit and export. |
| `/support`, `/support/{caseId}` | Search public and in-product guides, raise a case with consented context, attach evidence, track response and resolve. |

### Subscription lifecycle

| State | Entry event | Access and billing rule to implement |
| --- | --- | --- |
| Setup pending | Verified signup or approved quote accepted | Recover pending provisioning using a stable request key. Grant only setup access until activation conditions hold. |
| Pilot | Approved pilot authorised | Apply dated scoped entitlements. Show end and migration/close goals. |
| Active | Verified SaaS payment or explicit approved invoice policy | Persist collection and entitlements together or via a recoverable event. Validate product access at the API. Process price changes at the accepted effective date. |
| Past due or grace | Renewal due or provider confirms payment failure | Preserve payment evidence, alert the billing contact, show countdown and approved access limits. Retrieve pending outcomes before attempting payment again. |
| Suspended | Grace ends or authorised account decision | Apply policy to writes, reads and exports consistently and keep records for authorised recovery. |
| Cancel scheduled | Billing contact confirms end at the relevant date | Show effective end, allowed access, renewal decision and export path. Restoring access follows policy and is audited. |
| Closed | Term ends/offboarding approved | Revoke active access as specified, deliver an authorised export, apply retention and record the outcome. |

A payment callback uses an immutable provider/event key, signature validation, verified amount and invoice mapping. Idempotent processing handles duplicates and delayed provider state. Maintain a writable audit and payment reconciliation queue. Refunds, chargebacks and credits use traceable records and follow the documented lifecycle. A write-gated service policy must keep the customer’s evidence and agreed exit paths available under grants.

## HOUZEY back office

| Proposed entry | Platform users and work |
| --- | --- |
| `/admin`, `/admin/analytics` | Product operations sees activation funnel, active and pilot workspaces, renewal, revenue, escalations and incidents. |
| `/admin/leads`, `/admin/onboarding` | Sales and implementation qualify leads, record quotes, assign onboarding, track migration/cutoff and verify first close. |
| `/admin/workspaces/{id}`, `/admin/accounts`, `/admin/access` | Authorised staff review workspace status, memberships, scope, usage, support grants and suspend/restore decisions with reason. |
| `/admin/plans`, `/admin/subscriptions`, `/admin/billing` | Platform finance manages plan versions, approved overrides, receipts, refunds, verified payment evidence and accounting exports. |
| `/admin/support/{id}`, `/admin/privacy-requests` | Support handles permitted context, approvals for access, exports, corrections, data exit and auditable handoff. |
| `/admin/jobs`, `/admin/integrations`, `/admin/incidents` | Reliability staff inspects lag, retries, failures, provider health, incidents and public status. Preserve correlation to the originating event. |
| `/admin/content`, `/admin/demo-library`, `/admin/feature-flags`, `/admin/audit` | Content and release staff approve demo assets, pricing presentation, KB updates and versioned exposures. Privileged actions carry workspace context and actor attribution. |

## SaaS acceptance

- A visitor can sign up or accept an invite, safely retry activation, open the authorised workspace and finish the first-property checklist.
- An ordinary account cannot cross workspace boundaries through deep links, search, exports, stale cookies or background jobs. Staff, owner, tenant and caretaker scopes remain distinct after revocation.
- Every usage total traces to the same source and count cutoff when viewed by the customer or HOUZEY finance. Checkout return, duplicate verified events, failed renewal, credit and plan-change scenarios preserve one authoritative subscription outcome.
- Support grants expire, leave an audit trail and preserve financial maker/reviewer controls. Offboarding export and restore rehearsals retain approved snapshots and source files.
- Validate load, storage and data recovery for agencies managing 100 to 500 units across properties before adopting that range as a supported capacity claim. Document the supported environment and limits alongside published plans.

See the [implementation order and task briefs](CODEX_DEVELOPER_PLAYBOOK.md) and [architecture](ARCHITECTURE.md) for the migration from v0.6.
