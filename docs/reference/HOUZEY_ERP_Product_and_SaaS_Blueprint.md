# HOUZEY ERP Product and SaaS Blueprint

**29 November 2026 · Product map and implementation specification**

HOUZEY is a Kenyan residential property workspace for agencies and owner-operators. A team can trace a rent bill to the incoming payment, the tenant’s receipt, the reconciled cash and the approved month-end statement. Residents use a lightweight tenant portal. Owners who delegate management use an entitlement-scoped owner portal. Field staff use an assigned-work view. The public site explains these jobs and lets prospects try them with fictional records.

- [1. Working release and product surfaces](#1-working-release-and-product-surfaces)
- [2. Public website and landing page](#2-public-website-and-landing-page)
- [3. Interactive demo and screen sources](#3-interactive-demo-and-screen-sources)
- [4. Sign-in, sign-up and onboarding](#4-sign-in-sign-up-and-onboarding)
- [5. ERP route and screen inventory](#5-erp-route-and-screen-inventory)
- [6. Tenant, owner and caretaker views](#6-tenant-owner-and-caretaker-views)
- [7. SaaS subscriptions and platform operations](#7-saas-subscriptions-and-platform-operations)
- [8. Shared components and interaction rules](#8-shared-components-and-interaction-rules)
- [9. End-to-end workflow register](#9-end-to-end-workflow-register)
- [10. Reports, alerts and documents](#10-reports-alerts-and-documents)
- [11. System architecture and migration](#11-system-architecture-and-migration)
- [12. Build sequence and release gates](#12-build-sequence-and-release-gates)
- [13. Source record](#13-source-record)

## 1. Working release and product surfaces

| Baseline | Verified coverage |
|---|---|
| **Current private Site v7, app 0.5.0** | ChatGPT sign-in, Properties with durable operating setup, first reporting month, latest issued unit and tenancy register, Property books, live role-aware Work queue, rent-roll review and issue, bank and PayBill reconciliation, close approval, receipts and journal, evidence originals, independent agency reviewers, external remittance, rollover, account panel, scoped search, guides, orientation, tours and agency procedures. |
| **Archived v0.2 handoff, design preview at `/demo`** | Today dashboard, expanded Work queue, property and unit detail, tenancy lifecycle, bill runs, payment review and credit actions, deposit/refund, owner accounting, six report views, repairs and observations, document hub, delivery log, team inbox, notifications, settings and nine switchable roles. Sample state is browser-local. |
| **Current availability of the interactive demo** | The private v7 app sends `/demo` and `/demo/` to its home with a 308 redirect. The earlier package supplies the interactive design preview. A public demo surface is part of this plan. |
| **SaaS and wider ERP work** | Native HOUZEY identity and onboarding, workspace-wide memberships, an agency/owner sales site, public demo, subscription billing, SaaS back office, and the server-backed versions of the archived workflows below. |

**Coverage key.** **Working** indicates a comparable workflow in v7. **Demo** indicates a control, screen or behavior in the archived sample. **Build** indicates proposed work. The route inventory uses proposed URLs. The current v7 URLs are recorded in [section 13](#13-source-record).

| Surface | Who enters it | Primary navigation |
|---|---|---|
| Public website | Prospects and partners | Product · For agencies · For owners · Pricing · Demo · Sign in |
| Demo | Prospects, trainees, sales staff | Guided journeys · Explore screens · Reset · Request a walkthrough |
| Staff ERP | Principal, finance, manager, front desk, owner-operator and approved auditor | Today · Work queue · Properties · Tenants · Billing · Payments · Owner or Property accounting · Reports · Repairs · Documents · Messages · Settings |
| Tenant portal | Verified resident or eligible former resident | Balance · History · Help |
| Owner portal | Beneficiary or verified delegate with an active grant | Overview · Statements · Activity |
| Caretaker workspace | Assigned caretaker or field team member | Today · Units · Repairs · Messages |
| Customer SaaS controls | Workspace owner, subscription billing contact | Overview · Usage · Plan · Invoices · Payment method · Support |
| HOUZEY platform console | Authorised HOUZEY staff | Workspaces · Sales and onboarding · Subscription operations · Support · Reliability · Audit |

### Roles and financial authority

| Role | Day-to-day actions and scope |
|---|---|
| Agency principal / workspace admin | Add staff, define property scope and policies, see portfolio and escalation queues. Financial approval requires an eligible grant and a distinct maker where required. |
| Finance maker | Stage rent runs and files, resolve matching exceptions, prepare expenses, reconciliations, closes and remittance requests in assigned properties and accounts. |
| Finance reviewer / approver | Review the exact source and version, approve or return with reason, verify external payment evidence and review agency procedures within granted scope. |
| Property manager | Manage assigned properties, lease handoffs, repairs and charge proposals. Escalate money exceptions to Finance. |
| Front desk | Verify contact updates under policy, handle enquiries and failed notices, retrieve allowed documents and refer money cases to Finance. |
| Owner-operator | Operate a private workspace and delegate by property. See property cash, holds, costs and close. Routine solo approval follows the owner-mode policy. |
| Caretaker | See assigned units and jobs. Capture field notes and evidence, acknowledge assignments and submit completion. |
| Resident tenant | See the verified balance, eligible history and their own cases. Payment evidence enters review before it changes a balance. |
| Delegated owner / beneficiary | Read approved statements, eligible property history and redacted evidence for entitled property, share and period. |
| External accountant / auditor | Read time-bound reports, reconciliations and evidence where granted. |
| SaaS billing contact | Manage HOUZEY plan, invoices and subscription payment settings. Property finance grants are assigned independently. |
| HOUZEY staff | Use explicit product roles for sales, support, SaaS finance, content and reliability. Customer-data access requires a separate, scoped support grant. |

**Terms.** A workspace is an agency or owner-operated account. A property book is the accounting record for one property and reporting month. A resident tenant has a tenancy grant. A property owner may operate a workspace or receive statements through an agency grant.

## 2. Public website and landing page

| Route | Screen and primary interaction |
|---|---|
| `/` | HOUZEY landing. Start the demo, request a walkthrough or sign in. |
| `/product` | Product overview with workflows for portfolio, rent, reconciliation, owner accounting, reporting, repairs and communications. |
| `/product/{capability}` | Indexable feature pages for rent billing, M-PESA and bank reconciliation, owner statements, reports, repairs and team workflows, and portals. Show a screen and link to the relevant demo scenario. |
| `/for/agencies` | Agency journey from bill run to approved owner statement. Lead with multi-property operations, reviewer handoff and fees. |
| `/for/owner-operators` | Private owner-operated journey, from first property to reconciled cash and month-end review. |
| `/pricing` | Plan summary, unit-based quote calculator, migration scope, support and limits, FAQs, request quote/start setup. |
| `/demo` | Clickable Acacia demo with workflow and role entry points. [See section 3](#3-interactive-demo-and-screen-sources). |
| `/book-a-walkthrough` | Lead form and availability, or a request-for-callback flow. Capture role, work contact, managed unit band, current system and goals. |
| `/pilot` | Agency or owner-operator pilot intake with setup prerequisites, contact owner and next step. |
| `/request-received` | Acknowledgement, submitted contact, confirmation reference and next action. Handle scheduling unavailable, duplicate submit and delivery retry. |
| `/resources` · `/resources/{slug}` | Migration checklist, rent-month sample, relevant guides and worked case documents. |
| `/help` · `/help/{slug}` | Public FAQs, portal access help, compatible browsers, support and acceptable public guidance. |
| `/contact` · `/status` · `/changelog` | Contact channels, current service health and incident updates, release notes with relevant feature availability. |
| `/privacy` · `/terms` · `/security` · `/data-processing` | Product policies and data handling or security overview with an effective date and contact. |
| `/sign-in` · `/sign-up` | Account entry. Tenant and owner portal recovery links point to the appropriate access flow. |
| Public fallback | 404, maintenance, service unavailable, form validation and a resume link. |

### Landing page composition

| Section | Content and behavior |
|---|---|
| Header | HOUZEY mark, Product, For agencies, For owners, Pricing, Sign in and **Try the demo**. Mobile menu keeps primary links reachable. |
| Hero | **Collect rent. Reconcile cash. Close the month.** Use the current Acacia property book in a browser frame. Show a legible reconciliation panel on desktop and a dedicated tenant balance crop on mobile. Pair **Try the demo** with **Book a walkthrough**. |
| One month, from bill to statement | Four linked steps using **Unit and tenancy register**, **Set up and issue rent**, **Reconciliation** and **Approved close**. Selecting a step moves to its live example or preview and identifies the role. |
| Agency and owner modes | Two paths with distinct outcomes. An agency prepares and reviews an owner payable and external remittance. An owner-operator closes their own property cash and protected balances. |
| Product previews | Use current capabilities for property, finance, help and rollover. Label reports, tenant/owner portal views, repairs and messaging as **Product preview** until a working release supports them. |
| Acacia proof | Use the sample **KSh 21,400** bill, **KSh 18,000** first rent receipt, **KSh 3,400** remaining, the second **KSh 6,000** receipt and the **KSh 2,600** held credit. Link to the approved close and published owner statement example. |
| Adopt and operate | Explain Excel/CSV migration, staff roles, verified collection details, guided setup, upgrade path and assisted onboarding. Put the first-month checklist on the page or in Resources. |
| Pricing and questions | Agency price calculator or quote, owner-operated enquiry, FAQs for payment rails, data migration, reimbursement/approval scope and support. |
| Closing CTA and footer | **Explore Acacia Court**, **Request a pilot** and returning-user Sign in. Footer includes portal recovery, support, status and policies. |

Use the app’s forest green, warm neutral background, Instrument Serif display type and DM Sans interface type. Use recorded screen states with readable labels and text alternatives. Load heavier charts or video previews after the initial content, and offer static frames with the same explanatory caption. Show sample case figures as examples. Publish customer outcomes, partner logos and live integration claims after verification.

## 3. Interactive demo and screen sources

The proposed public demo has two compatible paths. **Guided walkthrough** lets a visitor complete a specific job. **Explore screens** opens the broader role-based sample workspace. Keep the published private ERP at its current access level. The public demo uses synthetic records and an isolated environment.

| Proposed entry | Actual source for the screen | Interaction to preserve |
|---|---|---|
| `/demo?scenario=agency-close` | v7 Properties → Acacia Court → Property book → Reconciliation → Approved close | Open source rows, review both account ties, see protected balances, act as the demo reviewer, open the approved owner statement and follow the confirmed July debit. |
| `/demo?scenario=owner-close` | v7 owner-operated book, Opening balances and Next reporting month | Load sample CSVs, approve routine close, see KSh 18,000 cleared rental cash and open the approved successor. |
| `/demo?scenario=reviewer` | v7 Work queue → rent roll or close; Help → Tours and Procedures | See why the action is assigned, inspect evidence, return with reason or approve as the separate reviewer. |
| `/demo?scenario=tenant` | Archived `/demo#balance`, `#history`, `#help` using Tenant role | See part paid → paid with credit, copy fictional instructions, open a verified receipt and report a missing payment or request a repair. |
| `/demo?scenario=owner-portal` | Archived `#overview`, `#statements`, `#activity` using Property owner role | Read the approved statement, see expenses and cutoff, inspect evidence and open the separately confirmed payout. |
| `/demo?scenario=portfolio` | Archived `#today`, `#properties`, `#reports?view=collections`, `#reports?view=arrears`, `#reports?view=occupancy` | Switch property or month, activate a chart segment or table row and open the matching source record. |
| `/demo?scenario=repair` | Archived `#repairs`, caretaker `#field-today`, tenant `#help` | Tenant raises repair → manager assigns → caretaker completes → staff checks and closes → tenant sees the published update. |
| `/demo?scenario=team` | Archived `#work-queue`, `#messages`, bell drawer and `#field-team` | Open a linked record, send a sample thread/reply, see role-specific unread changes and return to the original queue. |
| `/demo/explore` | Archived v0.2 App shell plus versioned v7 screen captures/components | Free exploration with role, property and period selectors. Offer all nine archived views and link to the guided working finance scenarios. |

**Explore roles.** Preserve the archived **Agency administrator**, **Finance officer**, **Finance approver**, **Property manager**, **Front desk**, **Owner operator**, **Tenant**, **Property owner** and **Caretaker** choices. Use Acacia Property Services for the agency sample and Mwangaza Holdings for the owner-operated portfolio sample. Preserve the Settings tabs for Workspace, People & access and Getting started, as well as the quick actions for recording a payment, importing a statement, creating a bill run, logging a repair and adding a tenancy. Keep simulated offline use and reset so visitors can rehearse caretaker drafts and repeat a scenario.

**Screen library for public and sales use.** Capture the approved source build with seeded data. Each entry stores screen name, release/commit, role, route or section, seed ID, desktop and mobile viewport, alt text, feature availability and matching scenario link. Use these screen assets and view components:

| Capture | Required states |
|---|---|
| Property overview and register | Empty before first issue, occupied B04, vacant unit, original rent-roll link. |
| Review and reconcile | Staged rent roll with reviewer, unmatched payment or settlement blocker, two zero account differences, source line detail. |
| Month-end and rollover | Review, approved close with evidence, confirmed external remittance, prior statement and successor opening. |
| Today and Reports | Needs attention and work queue, collection pace, arrears ageing, occupancy, register drill-down. |
| Tenant and owner | Phone balance part paid and paid with credit, receipt and repair entry, owner statement and independent payout date. |
| Repair, team and help | Assigned field job, draft/sync state, tenant-visible update, unread linked thread, contextual guide and tour card. |

**Demo interactions.** Start without sign-up. Resume within the visitor’s practice session. Show **Fictional data** beside the scenario controls. Use synthetic server-issued subjects for operator and reviewer actions in working finance scenarios. Each subject keeps its own permissions. Restore fixtures only for that demo session, and expire sessions on a set timer. Generate non-routable sample payee details and keep payment controls in simulation. Browser-local preview flows can run without external sends. Interactive finance scenarios use dedicated storage, scoped credentials, strict per-session limits and disabled outbound provider adapters. Support keyboard operation, reduced motion and low-end phones. End with **Try another scenario**, **Request walkthrough** or **Start setup**. Preserve the selected scenario and acquisition source through the conversion, with consent controls for optional analytics.

## 4. Sign-in, sign-up and onboarding

The current private Site uses the ChatGPT identity gateway and book memberships. The following routes add a HOUZEY account lifecycle. A verified account can be invited into an existing workspace, create an eligible workspace, or access the portal covered by its grant.

| Proposed route | Screen | Required interactions |
|---|---|---|
| `/sign-in` | Staff and owner-operator sign-in | Identifier and password or approved identity provider, show/hide, in-place validation, recovery link, safe resume URL and sign-in support. |
| `/sign-up` | Account creation | Work email, contact name, password or approved identity provider, applicable terms and privacy links, email-verification status. Existing accounts take the sign-in path. |
| `/verify-email` | Verify or resend | Single-use expiring link or code, masked destination, resend timer, change email, expired and already verified states. |
| `/forgot-password` · `/reset-password` | Account recovery | Neutral acknowledgement, time-limited reset, revoked sessions after reset under policy and MFA recovery option. |
| `/mfa/setup` · `/mfa/challenge` · `/mfa/recovery` | Privileged access | Enrol approved factor, save recovery codes, verify challenge, verify again for sensitive actions, recover through an approved path. |
| `/invite/{token}` | Staff or owner invite | Identify role and organisation after verification. Accept using intended identity, resume requested record, request a new invite or contact inviter. |
| `/workspaces` | Workspace chooser | Show permitted organisational and portal contexts, pending invites, last authorised workspace and add-workspace action. |
| `/onboarding/mode` | Operating model | Agency-managed or owner-operated. Invitees land in the assigned workspace flow. |
| `/onboarding/workspace` | Organisation setup | Legal/display names, operator mode, country, EAT, KES, slug, contact, terms and assistance request. Idempotent create and continue. |
| `/onboarding/plan` | Pilot or plan selection | Working quote/plan, active-unit estimate, migration option, agreed prices and terms subject to activation. |
| `/onboarding/property` | First property | Name, address, stable code, mandate, owner/payee and collection account details. Save progress and verify the receiving instructions. |
| `/onboarding/import` | Import route | Download templates, upload and map rent roll, leases, owner entitlements and opening balances, inspect rows and control totals. |
| `/onboarding/team` | Team and reviewer | Invite by email, assign property/account scopes, require a separate agency reviewer for the governed finance flow, resend or revoke invites. |
| `/onboarding/readiness` | Activation checklist | Confirm opening position, recipient language and contact rules, review sample bill and receipts, fix blockers, open first bill-run preview. |
| `/onboarding/complete` | First work | Route to Today, a relevant walkthrough or the first open book. Show pending setup items and who owns them. |
| `/account/profile` · `/account/security` · `/account/preferences` | Individual account | Profile, verified contact, password/factors, active sessions, sign out other devices and locale/accessibility preferences. |
| Shared access states | Expired session, revoked grant, disabled account, access requested, auth service unavailable and sign-out complete | Explain the recovery action. Preserve only a safe return destination and access-controlled drafts. |

**Default conversion path.** Public → demo or pricing → request assisted pilot or create account → verify identity → create/select workspace → select plan → add property → verify payee and import opening records → assign reviewer → preview first rent run → approve and issue. For the initial commercial rollout, offer assisted pilot setup as the primary path. Enable self-serve activation after usage billing, recovery, onboarding and isolation pass their release gates.

**Entry resolution.** On a successful sign-in, resume a valid invite or an authorised deep link first. Otherwise resume unfinished workspace setup, open the most recent eligible workspace or show the chooser. Tenant links use phone verification and tenancy scope. Owner invites use beneficiary contact verification and explicit dated entitlement. When switching context, refresh grants, cancel in-flight requests and realign filters to the new permitted workspace.

## 5. ERP route and screen inventory

**Route base.** `{app}` is `/app/w/{workspaceId}`. `{book}` is `{app}/properties/{propertyId}/books/{period}`. Routes represent addressable views. A record can open in a drawer on desktop and on a full screen on phones. Stable IDs resolve the permitted record server-side.

### Workspace, portfolio and tenancies

| Surface | Coverage | Required views and actions |
|---|---|---|
| `{app}/today` | Demo → Build | Role-aware welcome, action cards, close progress, billed and collected context, urgent repair and failed delivery cards, financial ageing and direct links to **Needs attention**. |
| `{app}/work-queue` · `{app}/work-queue/{taskId}` | Working + Demo → Build | Keep live book and procedure actions. Add My queue, scoped search, filters for property, period, role, category, assignee and priority, assignment, due date, age, escalation and history. |
| `{app}/calendar` | Build | Rent dates, renewals, inspections, notices and closes. List and calendar views use the same authorised records and filters. |
| `{app}/properties` · `{app}/properties/new` | Working + Demo → Build | List or property cards, code/address search, filters for active/vacant/archive, add property and assisted-import entry. |
| `{app}/properties/{propertyId}` · `{app}/properties/{propertyId}/setup` | Working → Extend | Operating setup with mode, scope, mandate, beneficiary, verified payee/rails, fee, instruction version and effective dates. Separate pre-first-book correction and later governed change. |
| `{app}/properties/{propertyId}/units` · `{app}/units/{unitId}` | Working register + Demo detail → Build | Block and unit roster, occupied/vacant/maintenance, available-on date, dated tenancy history, charges, account reference, meter/inspection history and unit documents. Add/edit/archive unit and preserve prior history. |
| `{app}/properties/{propertyId}/books` · `{book}` | Working → Extend | Property books, first month creation, role and stage badge, reporting cutoff, book progress and anchors. Add setup, opening, rent roll, both statements, issues, close, documents, reviewers, audit and successor links. |
| `{app}/tenants` · `{app}/tenants/{tenantId}` | Demo → Build | Search by record, phone, unit or collection reference. Details show authorised contact, tenancy links, verified balance, charges, receipts, deposit, credit, communications and cases. |
| `{app}/tenancies/new` · `{app}/tenancies/{tenancyId}` | Demo → Build | Move-in, signed lease upload, dated terms and charges, due day, payment reference and lease history. Detect conflicting or overlapping occupancy and effective start. |
| `{app}/tenancies/{tenancyId}/renew` · `…/move` · `…/move-out` | Demo + Build | Review terms, renewal or transfer date, stable reference under renewal, end-of-lease inspection, final billing and deposit/arrears handoff. Show former-resident access outcome. |
| `{app}/owners` · `{app}/owners/{ownerId}` | Build | Owner register, contact and verification, assigned properties, entitlement periods, owner payables, statements and invitations. |
| `{app}/properties/{propertyId}/mandates` · `{app}/owners/{ownerId}/beneficiaries` | Working basic setup → Build | Dated owner shares, fee and proration rules, management authority, reserves, restrictions, payee version, approval and document history. |
| `{app}/imports` · `{app}/imports/{runId}` | Working canonical CSV + Demo preview → Build | Choose type, download template, map columns, preview every exception and count, export invalid rows, compare source and approved opening totals, apply, trace lineage, resume and view run history. |
| `{app}/handover` · `{app}/handover/{caseId}` | Build | Change manager or switch from an ERP. Review old-to-new aliases, exclusive posting cutoff, approved openings, transfer pack and retained read-only originals. |

Here and below `…` in a grouped route repeats the preceding record path. For example, the move-out route is `{app}/tenancies/{tenancyId}/move-out`.

### Billing, payments and reconciliation

| Surface | Coverage | Required views and actions |
|---|---|---|
| `{app}/billing` | Working issue + Demo → Build | Month, property and state filters. Tabs for **Issued bills** and **Bill runs**, coverage counts, issued/draft/held/part-paid/paid/overdue views. |
| `{app}/billing/schedules` · `{app}/billing/schedules/{scheduleId}` | Working fixed rent/utility → Build | Effective recurring rent and water, due day, approved extras, proration policy and recurrence version. Meter-derived tariffs are an expansion. |
| `{app}/billing/runs/new` · `{app}/billing/runs/{runId}` | Working reviewed issue + Demo → Build | Draft/update/archive before issue, compare with prior run, property/tenancy eligibility, charge totals, held rows and per-recipient notice previews. Reviewer can return or approve the exact version. Show recoverable batch progress and issued/skipped/failed rows. |
| `{app}/billing/bills/{billId}` | Working + Demo → Build | Issued original, lines, due date, credits, receipts/adjustments, running balance, document and delivery history. View exact approved operator instructions and send allowed copy. |
| `{app}/billing/adjustments` · `{app}/billing/adjustments/{adjustmentId}` | Build | Credit/debit adjustment proposal, reason, source bill, before/after and dated approval. Preserve original issue. |
| `{app}/payments` · `{app}/payments/{paymentId}` | Working book intake + Demo → Build | Verified, Needs review, Matched, Held, Cleared and Reversed filters where applicable. Record manual evidence, open original row, see amount/date/rail and allocation history, view verified receipt. |
| `{app}/payments/imports` · `{app}/payments/imports/{runId}` | Working + Demo → Build | PayBill/bank intake per account, show duplicate/skipped/invalid rows, validate opening and closing controls, statement replacement history and optional provider callback queue. |
| `{app}/payments/review` · `{app}/payments/review/{caseId}` | Working scoped assignment + Demo → Build | Side-by-side original evidence, tenancy candidates and open balance, verify/reject/unassign with reason, split if policy allows, match or hold and preview effect before posting. |
| `{app}/payments/credits` · `{app}/payments/reversals` | Working carry + Demo → Build | Unapplied credit by tenancy, authorised application or refund, reversal proposal and approval, open-period recovery and audit trail. |
| `{app}/reconciliation` · `{app}/reconciliation/{accountId}` | Working + Demo → Build | Rail/account/period matrix, external opening plus movements equals closing, ledger and external balances, net difference, matched and unmatched settlements, exceptions and sign-off. |
| `{app}/reconciliation/transfers/{transferId}` | Working exact two-leg match → Build | View incoming and outgoing legs, dates, values and source rows. Escalate missing leg or conflicting amount, resolve with approved evidence. |
| `{app}/deposits` · `{app}/deposits/{depositId}` | Working protected balance + Demo → Build | Holds, opening/received source, cash location, lease, deductions, held/refunded split, maker review and confirmed external refund evidence. |

### Owner accounting, reports and documents

| Surface | Coverage | Required views and actions |
|---|---|---|
| `{app}/accounting` · `{app}/accounting/close/{closeId}` | Working + Demo → Build | Overview and close checklist. Separate estimated and approved figures, explain each blocker, inspect approved digest, return or publish and open the statement. Owner-operated label **Property accounting**. |
| `{app}/accounting/expenses` · `{app}/accounting/expenses/{expenseId}` | Working statement expense evidence + Demo → Build | Capture related repair, invoice, payer and cost bearer, approvals, paid evidence, allocation and review timeline. |
| `{app}/accounting/statements` · `{app}/accounting/statements/{statementId}` | Working book output + Demo → Build | List and filter approved or superseded records, statement metadata, accessible web copy, immutable PDF/print, owner publication and redacted proof. |
| `{app}/accounting/remittances` · `{app}/accounting/remittances/{payoutId}` | Working external evidence + Demo → Build | Agency payable, reserved amount, beneficiary version, prepare/review instruction, external reference and state history, unknown/failed/returned/confirmed outcomes. |
| `{app}/accounting/journal` · `{app}/accounting/journal/{entryId}` | Working journal CSV → Build | Book, period and account filters, balanced entry detail, evidence line and correction link. Add trial balance, ledger and accountant export. |
| `{app}/reports` · `{app}/reports/{reportKey}` | Demo → Build | **Portfolio**, **Collections**, **Arrears**, **Occupancy**, **Month-end close** and **Registers**, with URL-backed filters, chart-to-record drill-downs, tabular views and CSV/print. [See section 10](#10-reports-alerts-and-documents). |
| `{app}/documents` · `{app}/documents/{documentId}` | Working print + Demo index → Build | Property/period/type filters, preview bill/receipt/statement/lease/mandate/redacted expense, access trail, A4 and 80 mm receipt format, share link or approved delivery. |
| `{app}/exports` · `{app}/exports/{jobId}` | Build | Scoped report/archive jobs, applied filters, ready/expired/failed states, authorised download, retry and export audit. |

### Repairs, communication, knowledge and settings

| Surface | Coverage | Required views and actions |
|---|---|---|
| `{app}/repairs` · `{app}/repairs/{ticketId}` | Demo → Build | Ticket list and detail, triage priority, assign, set due date, capture evidence, acknowledge, record done, verify and close or reopen. Internal and tenant-visible updates have separate controls. |
| `{app}/field-observations` · `{app}/field-observations/{observationId}` | Demo → Build | Caretaker notes, readings and inspection review with source unit, value, photo and timestamp. Promote a proposal to billable only through approved utility policy. |
| `{app}/inspections` · `{app}/vendors` · `{app}/work-orders` | Build · Expansion | Inspection templates/sign-off, vendor details, estimates and work orders. Connect approved expenses and evidence to repairs. |
| `{app}/messages` · `{app}/messages/threads/{threadId}` | Demo → Build | Team inbox, direct and permitted team threads, new compose, replies, search, unread and participants, linked records and mobile conversation-list switch. |
| `{app}/messages/enquiries` · `{app}/messages/enquiries/{caseId}` | Demo → Build | Tenant payment or charge enquiries, claimed reference, contact, current balance, review, existing receipt link or unresolved outcome, public reply and follow-up. |
| `{app}/messages/delivery` · `{app}/messages/delivery/{attemptId}` | Demo → Build | Queued/sent/delivered/failed/skipped, provider attempts, retry policy, contact corrections, scheduled notices and immutable delivery history. |
| `{app}/messages/templates` · `{app}/messages/templates/{templateId}` | Demo → Build | Versioned EN/SW previews, validation, placeholders, eligible audiences, cadence, approval and sample sends in a test environment. |
| `{app}/notifications` | Demo → Build | Header bell, recent and unread drawer, all notices, mark read, deep link to current authorised record, per-user preferences. |
| `{app}/search` | Working scoped book search + Demo broader search → Build | Search books, issued bills, approved receipts, evidence metadata, units, tenants, cases and authorised actions. Group results by type, support keyboard discovery, open target row and recheck grants. |
| `{app}/help` · `{app}/help/{guideId}` · `{app}/help/tours` | Working → Extend | Search manual and FAQs, contextual blocker link, Getting started, role tours, versioned progress, resume/postpone, missing-target help and jump back to the originating record. |
| `{app}/procedures` · `{app}/procedures/{procedureId}` | Working agency book scope → Extend | Published and Manage & review. Draft, submit, return with required note, publish, revise while last publication stays visible, and review from the queue. Extend inheritance to property and workspace. |
| `{app}/settings` · `{app}/settings/workspace` | Demo + basic Working settings → Build | Operator details, branding, locale, contact, defaults, document settings and access to billing owner. |
| `{app}/settings/team` · `{app}/settings/roles` · `{app}/settings/grants` | Working per-book reviewers + Demo invite drafts → Build | Workspace invitations, roles, property/account/caretaker assignments, owner/tenant grant review, activate/revoke, audit and expiry. |
| `{app}/settings/collection-accounts` · `{app}/settings/policies` | Working aliases + Demo settings → Build | Versions and effective dates for payees, accounts, fees, holds, credit/adjustment approval thresholds, required reviewers and allowlisted communications. |
| `{app}/settings/integrations` · `{app}/settings/notifications` | Demo controls → Build | Provider health, enabled file or provider adapters, credential test state, notification preferences and activity. Demo reset, View as and simulated offline are sandbox tools. |
| `{app}/settings/audit` · `{app}/settings/data` | Working book audit → Build | Scoped audit search, export requests, retention, profile correction, offboarding and access to historical issued records under policy. |

## 6. Tenant, owner and caretaker views

| Route | Screen and behavior | Coverage |
|---|---|---|
| `/tenant/access` · `/tenant/verify` · `/tenant/recover` | SMS/link request, masked phone challenge, token/code expiry, agency-assisted contact change and same-phone tenancy chooser after verification. | Build |
| `/tenant/balance` | Operator name, building/unit, reporting period, last verified balance, as-of time, due date, amount applied, credit and deposit summaries. Change between due/part paid/paid/credit/payment under review/inactive. | Demo → Build |
| `/tenant/pay` | Verified PayBill/bank instructions, separate copy buttons for payee and reference, exact amount and next step. Record **I’ve already paid** as a case. | Demo → Build |
| `/tenant/history` · `/tenant/history/{documentId}` | Bill, receipt and adjustment history, reversed receipt status, running balance, available receipt or bill download, historic access under policy. | Demo → Build |
| `/tenant/help` · `/tenant/help/new` · `/tenant/help/{caseId}` | Missing payment, charge query or repair. Capture the right details, provide a reference, next update date and public timeline. | Demo → Build |
| `/tenant/preferences` | EN/SW, accessibility, allowed contact and notices, help with a changed number. | Demo language → Build |
| `/owner/access` · `/owner/recover` | Owner/delegate invite, verified contact, granted property and date range, expired or removed access help. | Build |
| `/owner/overview` | Last confirmed payout or pending status, scoped properties, latest approved statement, billed/collected/arrears and occupancy at cutoff. | Demo → Build |
| `/owner/statements` · `/owner/statements/{statementId}` | Period/property filter, approved version, fees/costs and redacted evidence, download and printed copy. | Demo → Build |
| `/owner/activity` · `/owner/activity/{payoutId}` | Publication, eligible property updates and payout timeline with external confirmation date, state and reference. | Demo → Build |
| `/owner/help` · `/owner/preferences` | Ask a statement question, access support and manage eligible notifications. | Build |
| `/field/today` · `/field/units` · `/field/units/{unitId}` | Assigned jobs and units, urgency, due dates, safe site/contact fields and quick job actions, plus readings and inspection capture. | Demo → Build |
| `/field/repairs` · `/field/repairs/{ticketId}` | Acknowledge, update, submit done, visible progress, upload photo, check last sync and open linked record. | Demo → Build |
| `/field/messages` · `/field/messages/{threadId}` | Read and reply in permitted staff threads, assignment notifications and update on reconnect. | Demo → Build |
| `/field/drafts` | Saved on this phone, syncing, synced, needs review, expired or permission changed. Resume/discard draft and compare server revision on conflict. | Demo 24-hour drafts → Build |

Tenant and caretaker views prioritise the first action for a low-end phone. Restore the selected language, keep the tenant bill/receipt within two taps of the balance view where available, and require a confirmed server response for finance changes. A caretaker can capture an allowed field draft offline with a short expiry and a visible sync state.

## 7. SaaS subscriptions and platform operations

### Customer billing and account lifecycle

SaaS subscriptions bill the organisation for access to HOUZEY. SaaS invoices, subscription payment provider evidence, refunds and revenue reports use their own billing model. Property collections retain the operator’s verified tenant payment instructions and account records.

| Route | Required views and interactions |
|---|---|
| `{app}/subscription` | Plan, workspace status, next renewal, payment state, effective price and included/used units. |
| `{app}/subscription/usage` | Active enrolled units, billable vacant units, period cutoff, unit-level count and change log, included units, overage and count dispute. |
| `{app}/subscription/plans` · `{app}/subscription/change` | Plan and limit comparison, quote, upgrade/downgrade preview, effective date, authorised acceptance and audit. |
| `{app}/subscription/checkout` · `{app}/subscription/return` | Quote/invoice or selected host checkout, confirmed/processing/failed outcomes, retriable status and official receipt. The return view reads payment state from the backend. |
| `{app}/subscription/payment-methods` | Verified method or approved invoice instructions, replace, default and billing contact. |
| `{app}/subscription/invoices` · `{app}/subscription/invoices/{invoiceId}` | Number, period, amount, included/overage, setup/add-on lines, credits, due date, collection state, receipt and download. |
| `{app}/subscription/manage` | Pilot end, renewal, past due, grace, cancellation at renewal, reactivation, service limits, data export and agreed read access. |
| `{app}/support` · `{app}/support/{caseId}` | Guided help first, raise a case, permitted context, upload, priority, replies, processing status and handoff. |

**Working pricing assumption from the product specification.** Agency subscription, KSh 7,500/month for up to 100 active managed units, then KSh 60/month per additional unit. An enrolled lettable vacant unit counts. At 250 units the example totals **KSh 16,500/month**. Assisted migration is proposed at **KSh 15,000–35,000** once, quoted after source review. Owner-operator pricing, pilot duration, tax display, billing payment rail, discounts, grace and proration need commercial decisions. The calculator can show a labelled estimate pending approval.

### HOUZEY back office

All platform screens below are **Build**. Use platform MFA and disclose workspace context on cross-workspace views. Log administrative changes and make sensitive reattempts traceable.

| Route | Required views and actions |
|---|---|
| `/admin` | Service and commercial overview with active/pilot accounts, activation funnel, recurring revenue and failed onboarding, billing and delivery counts. |
| `/admin/leads` · `/admin/leads/{leadId}` | Demo and site intake, consent and attribution, contact history, qualification, meeting, quote and owner. |
| `/admin/onboarding` · `/admin/onboarding/{caseId}` | Assign implementation lead, collect prerequisites, review readiness/cutoff, track rehearsal and first verified close, handle stalled provisioning. |
| `/admin/workspaces` · `/admin/workspaces/{workspaceId}` | Customer directory, workspace mode/status, member/usage summary, entitlements, billing, support history, suspend/reactivate with reason, exports and offboarding. |
| `/admin/accounts` · `/admin/access` | Platform user and service-role management, MFA/recovery status, approval delegation, revocation and scoped support access. |
| `/admin/plans` · `/admin/subscriptions` · `/admin/billing` | Plan versions, entitlements, price overrides, activation, renewals, collection, credits/refunds, subscription payment reconciliation and finance exports. |
| `/admin/support` · `/admin/support/{caseId}` | Assign and prioritise tickets, account context, customer communications, review authorised access request, resolve and audit. |
| `/admin/jobs` · `/admin/integrations` · `/admin/incidents` | Known job states, retry and failure queue, provider health and request evidence, alert history, incident updates and status page publishing. |
| `/admin/content` · `/admin/demo-library` · `/admin/feature-flags` | Marketing/pricing, help article and demo asset control, release labels, exposure by environment/workspace and preview checks. |
| `/admin/audit` · `/admin/privacy-requests` · `/admin/analytics` | Privileged activity, workspace export/deletion lifecycle, lineage and retention, funnel/activation/renewal reporting and consent-aware analytics. |

## 8. Shared components and interaction rules

Use one design system across the public site, demo and applications. Public components can be more expressive. Data-dense screens preserve the current working app’s legible tables, role badges, proof cards and restrained green palette.

| Component family | Components and reuse |
|---|---|
| Foundations | Colour and spacing tokens, typography, icons, focus, borders, motion and skeletons. Date, amount, percentage and time-zone formatters. Responsive breakpoints, printable tokens and bilingual strings. |
| Site composition | Header, mobile menu, audience selector, screen preview frame, workflow stepper, side-by-side comparison, pricing calculator, quote form, FAQ accordion, public footer, policy and status notice. |
| Workspace shell | Brand, skip link, sidebar, collapsed/mobile menu, breadcrumbs, profile menu, workspace/property/account/period switchers, quick actions, offline indicator, search launcher and notifications. |
| Portal and field shell | Co-branded agency identity, short mobile tabs, property/unit capsule, locale toggle, session/recovery card, offline banner and draft sync indicator. |
| Layout and disclosure | Page title and action cluster, grid, section heading, card, tabs, drawer, modal, confirmation dialog, details disclosure, status tag, contextual callout and responsive two-pane inbox. |
| Forms and files | Field, numeric KES input, date/month, select, combobox, multi-select, phone and reference inputs, masked account text, copy button, uploader, file list, photo/evidence preview, scan state, error summary and review-and-confirm form. |
| Records and lists | Filter bar, search, saved filter, table with sortable headers, selectable rows, mobile list adaptation, pagination, bulk actions, activity list, document register, empty/no-match/error/retry states and export picker. |
| Workflow and approval | WorkflowSteps, WorkflowNext, WorkflowTimeline and WorkflowList patterns from the archived demo, plus assignee and due date, approval checklist, reason field, version comparison, evidence links, blockers and return notes. |
| Imports and migration | File type wizard, column mapping, sample CSV picker, row preview, issue cells, editable mapping, totals comparison, duplicate inspector, issue export, job progress and applied-run summary. |
| Billing, money and journals | Rent-run totals, tenant line-item bill, allocations table, credit and deposit cards, charge history, recurring schedule form, evidence-versus-match panel, balanced journal table and reversal/correction chain. |
| Cash controls | Opening/closing balance editor, two-rail reconciliation cards, source-line preview, transfer pair, discrepancy panel, protected cash breakdown, reviewer stamps, close statement, rollover summary and remittance evidence. |
| Charts and reports | KPI card, trend/cumulative chart, receipts mix, ageing bars, occupancy bars, close waterfall, legend, selectable data mark, accessible data table, report print header and filter metadata in exports. |
| Documents | Web document viewer, issued snapshot metadata, version badge, hold/reversal banner, redacted file preview, print/download actions, A4 and 80 mm layouts and publication history. |
| Communications | Thread list, reader, composer, participant picker, linked record chip, unread counts, recipient notification drawer, delivery log, EN/SW template preview and tenant-visible update composer. |
| Knowledge and onboarding | Getting started checklist, stepper, orientation dialog, Help Center search, article sections for prerequisites/actions/evidence, FAQs, role tour card, anchor highlight and procedure editor/review panel. |
| SaaS account | Plan card, unit usage meter, price breakdown, entitlement banner, checkout and payment state, invoice detail, cancellation preview, billing-contact picker, support/ticket drawer and admin workspace context badge. |

**Existing components to carry forward.** Keep the v7 property register, BookView, account proofs, opening and close sheets, HelpCenter, ProcedurePanel and scoped SearchDialog as the finance foundation. Adapt the archived DataTable, FilterBar, TabBar, WorkflowSteps/Next/Timeline/List, chart views, TeamInbox and NotificationDrawer to typed server-backed data as each module is restored.

### Behavior shared by every screen

| Interaction | Required behavior |
|---|---|
| Navigation and links | Addressable lists and records, stable back button, URL-backed period/property/tab filters, restored list scroll and focus, links that work after refresh where the user remains authorised. Clear filters that are invalid after a scope switch. |
| Action permissions | Show actions appropriate to actor, mode, scope, record state and approval policy. Explain why an otherwise eligible action is blocked. Server rechecks current grants, including on downloads, search results and jobs. |
| Form lifecycle | Validate inline, focus the first actionable error, surface row-level errors, warn on leaving an unsaved edit, keep accepted fields after retry. Show pending then a confirmed result, next step or explicit failure. |
| Conflicts and retries | On a stale revision, show what changed, refresh the source and require fresh review. On uncertain success, check command status or reuse the same request key. Show partial batch outcomes by row and retry only eligible work. |
| Loading and empty states | Separate initial, refreshing, no records, filtered empty, unavailable, access expired and disconnected states. Preserve prior data visibly marked as stale while refreshing if scope is unchanged. |
| Feedback | Use inline for business blockers, confirmation for irreversible actions, and concise status for saved/queued/sent. Announce pertinent changes through accessible live regions and retain error detail near the relevant field. |
| Dates and money | Use KSh, Nairobi business dates and displayed cutoff, posting, value, approval and payout dates as appropriate. Align tabular money and show what a total includes. A blank or pending figure has a distinct state from zero. |
| Accessibility and mobile | Keep label, focus and reading order, avoid colour-only statuses, support touch and keyboard, trap focus in dialogs and return it to the trigger. Charts have value labels and a table. Use readable print layouts and static/reduced-motion alternatives. |
| Connectivity | Cache static shell and allowed assets. Use confirmed online saves for protected records and finance. Permit scoped field drafts with expiry, explicit resume/sync and conflict handling. Clear confidential cached data on sign-out or revoked access. |

## 9. End-to-end workflow register

| Workflow | Actors and happy path | Important alternate path or guard |
|---|---|---|
| Lead to assisted pilot | Visitor tries demo → requests walkthrough → sales qualifies → onboarding assigns a lead → workspace invitation. | Duplicate lead dedupes by identity/context, status shows next action, and allowed contact consent follows the record. |
| Native signup and activation | Workspace creator verifies identity → chooses mode → provisions workspace → selects pilot/plan → adds first property and team. | Existing invite joins the intended workspace. Provision exactly once across refresh and show a recoverable pending state. |
| Staff and reviewer access | Admin enters contact → chooses role and property/account limits → invite accepted → first-run tour → assigned tasks. | Wrong account, stale or revoked invite, incomplete MFA and missing second reviewer have clear recovery. |
| Owner and tenant portal access | Staff verifies correct contact and grant → user opens expiring link → verifies identity → enters scoped portal. | A changed/recycled number, shared contact, former tenancy and owner mandate change require a dated access decision. |
| Property setup and opened book | Operator saves code, mode, mandate, payee and collection accounts → verifies settings → opens first month → stages rent roll. | Existing v7 first books use verified zero openings. A live cutover with nonzero balances needs approved imported openings and a source tie-out. |
| Import and opening cutover | Implementation maps sources and old aliases → finance reconciles balances and liabilities → reviewer approves → apply once → verify totals. | Blocking rows preserve source line and reason. Agree exclusive posting watermark. Previously issued records remain retrievable after corrections. |
| New lease, renewal and move | Property manager chooses verified tenant and unit → validates authority, dated terms, occupancy and schedule → records signed evidence → reviews first bill. | Renewal preserves valid reference. A move chooses the effective cutoff and new allocation scope, and handles overlap and stale state. |
| Move-out and deposit settlement | Manager records inspection/end date → finance calculates final charges and held funds → approver verifies deductions/refund → record external proof and owner/resident updates. | Open rent and disputed deductions go to review. Retain liability and evidence until approved settlement. |
| Bill run and delivery | Maker previews eligible rows, charges and recipients → approver reviews exact version → issue once → enqueue notice/documents → review outcome. | Stale previews require refresh and review. Ineligible rows stay visible with reasons. Recover an interrupted batch without duplicate charges or notices. |
| Adjustment after issue | Maker links original bill → selects correction and date → reviewer approves under policy → post new correction and notify as needed. | Preserve original issue, receipt and closed-period statement. Show linked delta and resulting balance. |
| Statement intake | Finance imports canonical PayBill/bank rows or receives supported provider event → archives original → validates account, period, totals and unique rail keys. | Identical duplicates are safe to replay. Conflicting rows stop or quarantine the affected input and display the original evidence. |
| Verify, match and allocate | Finance compares provider evidence with dated references → verifies tenancy → applies per policy → issues a receipt and retains allocations. | Unknown references, multiple candidates, partial payments, credits and split exceptions have explicit cases. Apply oldest bills first, then rent before fixed utilities within the bill under current policy. |
| Tenant payment enquiry | Tenant submits claim → finance verifies evidence → attaches an existing verified receipt or records the decision → tenant receives update. | Keep last verified balance visible. Suspend affected routine reminders during review and resume only after reassessment. An existing receipt link leaves postings intact. |
| Held credit and reversal | Finance checks credit source, balance and scope → proposes application, refund or compensating entry → reviewer approves → post and update affected documents. | An already closed month drives dated recovery in an open period and retains the approved snapshot. Preserve original receipt linkage and held-money limits. |
| Cash transfer and reconciliation | Match the PayBill debit and bank credit by transfer reference → verify both per-rail opening, movement and closing totals → review differences. | Escalate a missing leg, timing mismatch, insufficient cleared cash or unverified expense. Internal transfers are accounted for once as a cash movement. |
| Repair and expense | Tenant/staff logs request → manager assigns → caretaker acknowledges, updates and marks done → manager verifies or reopens → finance reviews eligible costs and paid proof. | Manager controls what the resident sees. Offline field changes carry a revision and need reconnection/review before becoming final. |
| Readings and inspections | Field staff opens assigned unit → captures reading/inspection evidence → submits for review → manager accepts or returns. | Permission change or stale unit revision leaves the draft recoverable within policy. Meter-derived billing has its own approval. |
| Close and publish | Finance ties all active accounts → calculates held funds, costs and available cash → prepares digest → eligible reviewer approves/publishes → statement and journal available. | A blocker or stale approval returns to review. Owner-operator cash and agency-owner payable follow distinct mode rules. |
| Owner remittance | Finance checks payable and verified beneficiary → authorised signer executes outside HOUZEY → reviewer matches bank debit and confirms → owner sees dated status. | Guard unknown, failed and returned outcomes, avoid reuse, and clear the reservation once against the month of bank value. |
| Next month | Operator opens one successor from approved close → review prior evidence and openings → issue successor bills → reconcile previous pending movements by value date. | Repeated requests resolve to the same successor. Retain rent arrears, holds, fees, reviewer scope and prior original. Escalate account/operator changes through handover. |
| Manager or ERP handover | Outgoing and incoming teams agree mandate cutoff → export balances/history with aliases → verify and approve openings → activate new scope. | Permit exactly one live issuer for the date and scope. Prior statements retain issuer and access rules. |
| Staff handoff | Actor commits a workflow action → create task or notification → assigned role opens authorised record → replies/acts → audit outcome. | Revoked recipient cannot open the record. Retain assignment, due date and reason. Private team notes remain in the internal thread scope. |
| Help and procedures | Staff opens contextual guide or role tour → saves progress → manager drafts a procedure → reviewer returns or publishes → team uses approved version. | Retain previous publication during revision. Version content and provide a fallback if the linked screen state has yet to expose a control. |
| Report and evidence retrieval | Authorised actor selects property/period → sees basis and drill-down → opens exact journal/evidence → exports same scope. | Historical approved figures retain their version. Revoked access invalidates a pending download link under the file policy. |
| Subscription renew/change/end | Billing owner reviews count/price → confirms plan/payment → verified subscription event activates entitlement → invoice and receipt available → renew, pause or cancel as requested. | Replay billing events by immutable key. Failed collection produces grace/recovery and explicit access effects. Offer authorised export during offboarding. |
| Support and incident | User opens case with safe context → support triages → request scoped access if needed → investigate → publish customer update → close and log. | Time-limit the grant, rely on audit for privileged actions, preserve customer finance maker/reviewer boundaries. |
| Data exit and recovery | Workspace admin requests export/closure → verifies scope → receives approved archive → platform applies agreed access and data lifecycle. | A staged export failure is recoverable. Use the recorded retention policy and preserve records subject to approved holds. |

## 10. Reports, alerts and documents

### Reporting views

| View | Visuals and decision | Drill-down |
|---|---|---|
| Portfolio | Billed rent, rent applied, collection rate, arrears, occupancy, property comparison and exceptions. | Property → affected unit, bill, cash or close register. |
| Collections | Cumulative rent applied against month target and prior comparable period, payment-method mix, verified cash, unmatched cash and recent receipts. | Day/method → original receipt rows, matching and allocation → source. |
| Arrears | Past due at the selected cutoff, ageing by band and property, open amounts and contact-ready work list. | Selected band → due bill, outstanding lines, eligible follow-up. |
| Occupancy | Occupied, vacant and eligible rentable units as of date, property bars and upcoming lease ends. | Property or status → unit and dated lease register. |
| Month-end close | Cash-to-available waterfall, paid costs, protected deposit/credit/utility, payable versus remitted, account difference and review status. | Open or approved book, account tie-out, statement version, source and remittance. |
| Registers | Bills, receipts, reconciliations, tenancies, deposits, credits, expenses, journal and owner statements over consistent filters. | Record, signed or approved document, original evidence where permitted and export. |

**Measurement rules.** Collection rate follows rent applied to the selected rent-bill cohort by cutoff divided by rent billed in that cohort. Verified cash receipts are measured by value date with verification availability defined. Deposits, rent allocations, unknown references, clearing and confirmed remittances appear as distinct measures. Arrears sum past-due open charges. Occupancy uses effective tenancy dates and the eligible unit roster at cutoff. Use the same row set and cutoffs for charts, tables and exports. An approved month reads the frozen record. Working figures and comparison availability are labelled. Report prebuilt views can show missing data and pending jobs without fabricating trends.

### Notifications and internal communication

| Trigger | In-app destination | External notice behavior |
|---|---|---|
| Bill issued, due soon or overdue | Billing, tenant balance, delivery history | EN/SW template, approved recipient and payee, full or partial balance at send time, secure link and duplicate prevention. |
| Receipt verified or reversed | Tenant history, finance payment record | Notify under policy with authorised receipt link and clear current state. |
| Missing payment or charge case | Finance/desk queue and tenant Help | Acknowledgement, next expected update, decision or verified receipt link. |
| Lease expiry, renewal or move-out | Staff queue, assigned manager and finance | Send only authorised resident updates with clear date and contact. |
| Repair received, assigned, done, closed | Manager, assigned field staff and scoped tenant view | Use tenant-visible status and comments for residents. Team messages stay within participants. |
| Bill or close review, returned procedure, blocker | Assigned reviewer/maker and Work queue | In-app by default. Escalation follows team settings and due time. |
| Statement published or remittance confirmed | Owner overview/activity and finance record | Verified owner/delegate and secure statement link. Keep cutoff and payout date visible. |
| Failing delivery or provider exception | Front desk/finance, delivery history | Classify retry eligibility, check current recipient and relevance, and record each attempt. |
| Subscription invoice, past due or plan change | Billing contact and subscription settings | SaaS email/receipt rules with clear effective date, payment status and help. |

Persist recipient-specific unread state, thread participants and send history across devices. Resolve current recipients when emitting and again when sending or opening a private link. Use stable keys for message intent and each delivery attempt. Configure SMS and email adapters for supported workflows and leave WhatsApp or push for validated channel rollout.

### Document catalogue

| Document | Versions and outputs |
|---|---|
| Rent bill and adjustment | Issued A4/web bill, stable identifier, lines, due date, issuer and verified instructions. Link later adjustment and delivery events. |
| Payment receipt | Verify provider evidence, list allocations, deposit and credit, show reversals on the corresponding record. Support web/A4 and 80 mm receipt. v7 currently exposes receipts from approved closes. Earlier verified receipt issue can follow a canonical per-payment posting. |
| Tenant statement | Opening due, dated charges, payments, adjustments, credits held, deposits held and running balance. |
| Owner or property close statement | Approved version, period/cutoff, cash, fees and costs, protected balances, payable or cleared owner-run cash, approved digest and redacted evidence. |
| External confirmation | Payout/refund reference, value date, related statement or settlement, cleared status and evidence. |
| Evidence and registers | Original CSV, row references, SHA-256, journal CSV, trial balance/accounting export, transfer proof, lease, mandate, inspection and relevant attachments. |
| SaaS invoice and receipt | Workspace billing identity, plan/usage, totals, verified collection and applicable invoice metadata. |

Generate final issued artifacts from approved data and issuer snapshots, with an accessible web summary and a tested paper layout. Link any applicable fiscal metadata after issuer and integration requirements are agreed. Redirect expired file links to an authorised reissue flow.

## 11. System architecture and migration

### Architecture today

| Layer | v7 implementation and boundary |
|---|---|
| Web and dispatch | React/Vite application plus a Cloudflare Worker on the private Site. Common handler serves /live, /ready, /api/v1 and /api/pilot compatibility. Node loopback uses the same application flow. |
| Identity | Hosted Site supplies verified ChatGPT identity and enforces Site access. The API resolves property ownership and book membership. The local runner supplies its local operator. |
| Persistence | Hosted D1 and local SQLite. Durable property records, versioned book state, members, append-only book events with original CSV text, versioned learner progress and agency book procedures. |
| Finance | Input validation, double-entry projections, per-rail reconciliation, immutable approved record, scoped evidence, dated external remittance and rollover. One property per book. Current file caps are 64,000 bytes, 100 rent-roll rows and 240 rows per bank or PayBill CSV. |
| UI composition | Properties and property detail, issued unit register, property books, review queue, account, help and search. Workflow decisions come from the server. |
| Integration status | Approved file intake and manual external confirmation are the working routes. Live provider callbacks, outbound message jobs, subscription collection, first-party SaaS identity and shared portal access are proposed. |

### Target architecture

Use a modular monolith with one product codebase, shared React/Vite UI and server-side rules. Keep the v7 runtime as the working starting point. For the general SaaS release, follow the original design’s Node API, PostgreSQL, background worker and private object storage after the migration controls below are proven.

```mermaid
flowchart TD
    SITE["Public site"] --> DEMO["Isolated demo runtime"]
    SITE --> ENTRY["Lead and signup endpoints"]
    ERP["ERP and portals"] --> ID["Identity and scoped access"]
    ADMIN["Platform console"] --> ID
    ENTRY --> API["Application API"]
    ID --> API
    API --> DB["PostgreSQL and outbox"]
    API --> FILES["Private file storage"]
    DB --> JOBS["Background worker"]
    JOBS --> FILES
    JOBS --> RAILS["Payment and delivery adapters"]
```

| Domain | Owns | Storage and key invariant |
|---|---|---|
| Identity and workspace | Person, verified contact and credential link, workspace, membership, role grant, invite, session, workspace switch and support grant | Authorisation combines workspace, role, assigned property/accounts, beneficiary/tenancy and effective date. Use server-derived scope and least-privilege DB/worker roles. |
| Portfolio and authority | Property, block, unit, tenancy, lease version, owner entitlement, mandate, operator assignment, verified collection account and reference | Effective periods govern occupancy, shares and mandates. Prevent exclusive assignment overlap and account changes outside workflow. Preserve stable source IDs and aliases. |
| Receivables | Schedule, recurrence, bill run, issued bill, charge line and adjustment | A unique recurrence occurrence issues once. Keep issued operator and payee versions, exact review digest and traceable adjustments. |
| Collections | Evidence, statement import, canonical provider movement, payment, allocation, settlement and reconciliation | Canonical key scoped by rail and verified account. Trace raw row and source hash. Recheck scope, balances and relevant versions at post. |
| Ledger and owner close | Journal and lines, deposit obligation, held credit, earmarked utility, expenses, approvals, close version, remittance and refund | Balance debits and credits per batch/currency. Seal journal and snapshot, use compensating entries for changes, reserve eligible funds once and keep payout status tied to external evidence. |
| Operations | Repair, assignment, work queue item, inspection, reading, expense proposal and support case | Scope each record to workspace and property/unit. Apply explicit transitions, assignee and due date, internal/public updates and optimistic concurrency. |
| Knowledge, documents and communications | Versioned article/tour, learning state, procedure, document and evidence asset, team thread/post, recipient notification, notice intent and delivery attempt | Preserve issued files, grants and hashes. Derive readers and message recipients from active scope. Keep verified document originals distinct from later annotations. |
| SaaS | Lead, quote, plan version, entitlement, subscription, billable-unit snapshot, invoice, subscription payment and onboarding case | Authoritative entitlement changes follow verified billing actions. Every invoice is reproducible from count inputs and applied price terms. |
| Cross-cutting | Command result, idempotency record, audit, outbox event and job | Apply authoritative changes, audit and outbox in the same transaction. Correlate follow-up work to the accepted command. |

**Request path.** The frontend sends a typed command with record scope, reviewed version, evidence and a retry key as appropriate. The API verifies identity, current grants, authority and mode, then checks transition and monetary invariants in a transaction. Persist the canonical record, posting, audit and outbox together. Dispatch provider calls after commit. Deduplicate callback and delivery attempts, account for network uncertainty with a status lookup, and reconcile an unresolved outcome before a financial retry. The UI renders a server-confirmed result.

**API groups.** Preserve the current `/api/v1` routes for session, properties, books and commands, evidence, work queue, search, learning and agency procedures. Maintain the `/api/pilot` alias during migration. Add documented endpoints by domain for identity/workspaces/invites, portfolio/tenancies, billing, collections/ledger, repairs, communications, reports/export jobs, portal reads/cases, subscription and platform administration. Examples of target resource groups include `/api/v1/workspaces/{id}/bill-runs`, `/api/v1/workspaces/{id}/payments`, `/api/v1/portal/tenant` and `/api/v1/subscriptions`. Publish an OpenAPI contract for the endpoints actually delivered, generated or checked against handlers. Preserve consistent errors for auth, unauthorised action, unavailable record, invalid input, stale revision and unavailable services.

**Identity boundary.** Use a managed identity service for staff credentials, MFA and recovery, with time-limited HOUZEY web sessions and same-origin protections on mutations. Resolve workspace and record grants from HOUZEY records. Verify tenant phone challenges and owner invitations before issuing a portal-scoped session. Require explicit platform scopes for the admin console and current, short-lived authorisation for sensitive support actions.

**Data and files.** Store currency and integer KES minor units. Record UTC instants and use Africa/Nairobi dates for operating cutoffs. Scope database relationships and row-level policies to workspace and property, test them with ordinary runtime roles, and apply field redaction for portal outputs. Use private object storage with access checks, short-lived download grants, safe filenames and quarantined uploads. Publish safe metadata for search. Keep original file bytes and hashes immutable through corrections and exports. Apply retention according to operator policy and approved obligations.

**Operations and providers.** Use separate development, synthetic demo, staging and production environments with their own credentials and datasets. Use verified SMS/email adapters with delivery status, bank/PayBill file fallback, and optional M-PESA callbacks after partner validation. Keep HOUZEY subscription provider keys and transaction scopes independent of rent evidence. Track request IDs, command outcomes, provider job lag, queues, reports, reconcile differences, stale reviews and scoped access errors. Rehearse backup/restore, key rotation, migration rollback and service recovery. Use audit metadata for support and redact private payloads from ordinary logs.

### Move from the working release to the unified app

1. Preserve v7 math, approved digests, book IDs, source evidence and features behind the current API. Add a durable workspace and grants foundation with property and book mappings. Use confirmed identity associations for membership migration.
2. Restore missing demo screens in the same app shell using existing components. Replace demo state with scoped data one end-to-end domain at a time. Build the public demo from the same views with synthetic data, role simulation and stable seed states.
3. Prepare target storage migration with a rehearsal copy. Map each existing property or verified legacy book lineage explicitly. Property codes can match across two independent lineages. Map book operator and reviewer grants to their exact scope.
4. Restore original files, source lines, issued IDs, permissions, openings and approved digests. Replay Acacia and a partner’s approved historical slice. Compare balances, journals, documents, duplicate decisions, access decisions and sampled original file hashes.
5. Redirect legacy book links and retain compatible evidence paths. Switch one authorised record writer at the agreed watermark for each workspace. Stage reconciliation of any in-flight jobs before cutover and retain a reviewed recovery/export path. Roll forward corrections under the existing approval model.

## 12. Build sequence and release gates

| Stage | Build | Release evidence |
|---|---|---|
| **1. Commercial pilot foundation** | HOUZEY sign-in and invites, workspace membership and roles, assisted setup, portfolio and first book, verified payee, opening import, live finance spine, existing help/search/procedures. | One representative historical month passes with valid roles and exact balances in each operating mode. Rehearse restore and private evidence access. |
| **2. Restore operations and reporting** | Today, expanded Work queue, leases, deposit and credit workflows, repair/caretaker, staff communications, notices, documents, six reports. | Each archived workflow completes through a normal entry, maintains server state across devices, and preserves scoped history. Reports, tables and exports agree. |
| **3. Resident and owner adoption** | Tenant and owner portal access, mobile flows, working notifications, statements and provider/print proofs. | Resident can identify amount, due date and reference and open a receipt on a low-end phone. Owner can explain statement, cutoff, deduction and payout date. Test revoked grants and shared contacts. |
| **4. Public acquisition and SaaS** | Launch site, real-screen demo, lead workflow, assisted quote and subscription lifecycle, platform controls. Public demo and landing can be built in parallel as soon as their screen states are labelled. | Demo reproducible from approved versions, isolated resets, subscription renewal/failure/recovery validated, entitlements checked on retries, support and offboarding rehearsed, and 100–500-unit agency workloads measured against the plan limits. |
| **5. Expansion** | Actual Daraja and additional bank adapters, meters/tariffs, vendor and inspection workflows, digital signatures, accounting connectors, additional channels, broader portfolio consolidation. | Each capability passes its domain, partner and operational controls before activation. |

### Regression examples that protect the existing product

| Case | Expected result |
|---|---|
| Acacia June tenant ledger | KSh 21,400 bill, KSh 18,000 first verified rent receipt, KSh 3,400 remains, KSh 6,000 second receipt clears bill and leaves KSh 2,600 credit. Separate KSh 20,000 deposit. |
| June reconciled cash | KSh 44,000 verified receipts including deposit. KSh 24,000 PayBill settlement moves between rails and closes PayBill at zero. KSh 24,000 protected cash comprises KSh 20,000 deposit, KSh 2,600 credit and KSh 1,400 utility. Both account differences are KSh 0 in the fixture. |
| Owner-operated close | KSh 42,000 bank cash after the KSh 2,000 repair, KSh 24,000 protected, KSh 18,000 cleared rental cash. |
| Agency close and rollover | KSh 40,400 June bank cash after repair and KSh 1,600 fee, KSh 16,400 owner payable. July opens at that cash and payable. After the verified July 3 debit, July closes at KSh 24,000 bank cash and KSh 0 owner payable, with the original June close preserved. |
| Access and evidence | Two distinct agency actors, approval of the exact reviewed item, revoked reader denied across list/search/API/download, and approved file bytes/digest still recoverable after restart or restore. |
| Conflict and recovery | One bill occurrence, one settlement pair, one accepted successor and one external debit when concurrent or retried. Unknown command outcome can be resolved, and a stale review returns for fresh action. |
| Reports and communications | Same scoped row/cutoff totals on chart and export, each drill-down opens its authorising record, notifications follow the current role and recipients, SMS retries avoid duplicates. |
| SaaS and demo | Usage cutoff gives a reproducible invoice, payment callback cannot double-activate, suspension/cancellation matches policy and resets affect only the visitor’s fictional demo. |

Pilot acceptance should include matching historical source records, reconciled owner statements, a working authorisation and recovery rehearsal and signed partner review. The earlier operating plan proposes two live closes and a paid renewal commitment as a commercial gate. Pricing, provider choice, owner solo approval limits, recipient policies, opening/cutover rules and authorised historic access still require explicit operating decisions.

## 13. Source record

| Evidence | What it was used for |
|---|---|
| [HOUZEY ERP private Site](https://houzey-erp.closedkid.chatgpt.site) · published v7 · `5e6da81` · package 0.5.0 | Current home and navigation, property records, finance, rollover, queue and help. Source reviewed at the deployed commit. |
| Current source paths | `src/App.jsx`, `src/features/properties.jsx`, `src/features/work-queue.jsx`, `src/features/books/`, `shared/help-content.mjs`, `server/runtime.mjs`, `server/http.mjs`, `server/books/`, `drizzle/`, `docs/HELP_SYSTEM.md` and `docs/ROLLOVER.md`. |
| [v0.2 Complete Handoff](https://chatgpt.com/library?file_id=libfile_99f90607925081918e8413e361613b74&account_id=personal) and [Release Handbook](https://chatgpt.com/library?file_id=libfile_9ba88d9cfd90819192c4836d7186861c&account_id=personal) · Site v4 baseline `db4afd0` | Owner and agency finance replay, plus original interactive design preview at local `/demo`. Preview routes and reports are in `src/App.jsx`, `src/screens/`, `src/ui/`, `src/dialogs.jsx`, `src/reporting.mjs` and `docs/WORKFLOWS.md`. |
| [Project Audit](https://chatgpt.com/library?file_id=libfile_22a6dd299c2c819184e28fe47a5c1e6e&account_id=personal) and [Product Experience Blueprint](https://chatgpt.com/library?file_id=libfile_259a3a9dfa88819188d2120892187772&account_id=personal) | Earlier workflow inventory, portal/mobile designs, staff handoffs, print layouts and Acacia case. |
| [Product Documentation](https://chatgpt.com/library?file_id=libfile_f83c1973d1e481918b0eacec1587efdd&account_id=personal) and [Editable Documentation](https://chatgpt.com/library?file_id=libfile_d8397336fd808191ac770c0e2f9b9b38&account_id=personal) | Pricing assumptions, role/authority rules, target architecture, pilot and working forms, 44 acceptance cases, fixtures and original API specification. |

**Current v7 bookmark map.** `/` opens Properties. `/?view=add` adds a property. `/?property={id}` opens a property, and `&edit=1` opens the eligible pre-book correction form. `/?view=books` opens Property books, `/?book={id}` opens a book, and `/?view=queue` opens Work queue. Help, account and search open in the shared shell. The historic `/demo` path redirects to `/` on this release.

**Verification completed for this blueprint.** Confirmed successful deployment of Site v7 and reviewed that commit. Ran the v7 test suite, build and compiled smoke check locally. All 18 tests passed. Ran the archived v0.2 suite, with all 26 tests passing, and the packaged Acacia restart/evidence replay. Hosted signed-in browser workflows, actual provider delivery and real-client pilot operation were outside those checks. All new routes in this blueprint are planned.
