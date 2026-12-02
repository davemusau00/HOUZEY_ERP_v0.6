# HOUZEY ERP product guide

## The product

HOUZEY helps a Kenyan residential property team trace a bill from effective lease terms to incoming cash, allocation, receipts, reconciled accounts and an approved month-end statement. The operations workspace covers tenancies, repairs, expenses and staff handoffs. Tenant, owner, delegate and caretaker portals surface the records those users need.

A **property** stores operating mode, mandate and collection aliases. A **book** covers one property and one reporting month. The **filed register** is the latest issued rent roll visible to the reader. The **editable register** maintains current unit and lease terms and can generate a draft rent roll. The **workspace** in the v0.6 UI is the signed-in account’s scoped portfolio and work. The [SaaS plan](SAAS.md) introduces a separately provisioned organisation with shared membership and billing.

| Operating mode | Financial result |
| --- | --- |
| Owner-operated | The operator manages the property, stages evidence and approves eligible book actions. The close shows verified rental cash available after recorded costs and protected liabilities. |
| Agency-managed | The maker prepares and an independent book reviewer approves bill issue and month-end close. The close shows cleared amounts available for owner remittance after costs, fees and protected funds. Bank evidence confirms an external payout. |

## Accounts and authority

The hosted version uses a private Site identity. The operator obtains the recipient’s account ID through **My HOUZEY account**, drafts a property grant in **Settings**, assigns the right role and scope, then activates it. Site admission and product grants are separate steps. Grant revocation applies to subsequent authorised requests. A property grant exposes the scoped operational projection. Agency book review uses explicit book membership.

| Role | How scope is set | Working actions |
| --- | --- | --- |
| Property operator | Owner of a property record and associated books | Configure property and grants, oversee operations and finance, prepare any allowed actions, approve eligible owner-operated book actions and open the next month. |
| Property manager | Active property grant | Maintain units and leases, assign and close repairs, record field notes, prepare expenses, message the team and deliver tenant notices. |
| Finance preparer | Active Finance property grant | Prepare book inputs, reconcile, review payment evidence and move-outs, submit or review expenses under separation rules, and use internal threads. |
| Independent finance reviewer | Separate account assigned on an agency book | Review and issue the staged rent roll, approve an exact close digest, confirm eligible external payouts and publish reviewed procedures. An explicit book reviewer role takes precedence over the property finance role when the book is opened. |
| Front desk | Active property grant | Record lease operations, intake repairs, record payment evidence, use the team inbox and portal delivery, and print scoped bill and receipt extracts. |
| Tenant | Active grant scoped to one exact tenancy | See the approved balance and holds, issued bills, approved receipts and delivered notices. Submit payment evidence and, during a current term, repair requests. |
| Property owner or delegate | Active property-level grant | Read approved statement figures and eligible confirmed remittances for the granted property. Current grants are property-wide and have no dated beneficial shares. |
| Caretaker | Active grant with assigned units | See assigned units and jobs, start or finish assigned work, record notes, use permitted threads, and submit a locally saved draft when connected. |

## End-to-end operating guide

| Job | Normal entry and outcome | Exceptions and authority |
| --- | --- | --- |
| Create and open a property | **Properties → Add property → Open first book**. Save mode, mandate, codes and separate bank/PayBill aliases. Open the first month from the latest setup revision. | Setup locks when the first book opens. First-month verified opening values are zero. Later books open from approved rollover. |
| Manage the register | **Properties → Manage units and tenancies**. Add units, import a canonical CSV or merge eligible IDs from the latest issued roll. Use **Tenants** for new leases, renewal and move-out. | Duplicate unit codes and overlapping terms/references are rejected. Split-month charges need a later supported workflow. A finance review on move-out records a handoff and does not move cash by itself. |
| Prepare and issue rent | **Billing → Open book → Set up and issue rent**. Stage canonical CSV or generate it from the register. The authorised account confirms issue. The original bill and source become retrievable. | Review the exact book version. Archive or replace a draft before issue. An agency reviewer must differ from the maker. |
| Record and reconcile cash | **Payments → Reconciliation → Open book**. Stage bank and PayBill statements or eligible single-row transcriptions. Confirm external openings/closings, match both transfer legs and resolve unknown tenancy references with proof. | Imported amounts and dates follow the external evidence. Discard invalid or conflicting movements from the candidate. Preserve the reasons and original source. |
| Handle enquiries, refunds and credits | **Payments** for evidence cases and **Deposits and credits → Open book** for cash. Attach a matching existing approved receipt or send an unconfirmed outcome. Record verified external refund or reversal debits and apply eligible held credit. | The enquiry leaves the latest verified balance unchanged. A corrected posting needs eligible source evidence, enough protected funds, a valid open period and approval. |
| Record and review a repair | **Repairs** or **Property portal → Help**. Manager/operator assigns work, caretaker starts and completes it, manager/operator checks and closes or reopens. | Record tenant-facing updates separately from work notes. The caretaker must have unit scope. Failed offline submissions retain the scoped local draft until it expires or is discarded. |
| Submit and clear an expense | **Owner accounting → Expenses**. Enter invoice reference, amount and optional repair. Review or return with a note. Enter matching bank proof for cash recognition. | Agency maker and approver must differ. Operational approval and external evidence are separate. A close validates eligible linked repair evidence. |
| Close the month | **Property books → Prepare reconciled close**. Tie the accounts, review cost/fee and protected balances, prepare a digest, and approve the reviewed snapshot. Open statement and journal. | An unresolved reconciliation issue blocks preparation. Returning a candidate restores statement editing. A closed snapshot remains the reporting record for that cutoff. |
| Confirm payout and open successor | **Approved book → Owner remittance** for the eligible agency bank debit. **Next reporting month** opens one successor from the approved opening basis. | The approved original retains its cutoff. If the successor is open, record the external debit in the book for its value date. |
| Hand off work | **Work queue**, **Messages** and the bell. Finance and procedure work sit beside repairs, enquiry, expense, move-out and failed notice tasks. Staff can direct-message or address their property team. | The server applies the current role and participants. Portal notice attempts fail if there is no active matching tenant account. Retry after correcting access. |
| Find, print and explain | **Search**, **Documents**, **Reports**, **Help** and **Procedures**. Search books, issued bills, approved receipts and selected scoped operational records. Print browser layouts, download originals or export CSVs. | Raw evidence requires current book access. Published procedures are agency-book scoped. An in-progress procedure revision keeps the prior publication visible. |

## Reports and print

| View | What v0.6 computes | Where to inspect |
| --- | --- | --- |
| Today | Portfolio totals, work and recent activity under current account scope | Property and month filters, task links |
| Collections | Cumulative rent from approved non-reversed receipts by value date, payment-rail amounts and month trends | Approved receipt table and selected reporting month. The trend uses the scoped portfolio history for up to 12 periods. |
| Arrears | Outstanding rent and fixed utility from approved books, aged against period cutoff | Ageing bands, reconciliation drill-down and CSV |
| Occupancy | Issued register counts when available for a property and period, otherwise effective terms on the operational register as of the earlier of cutoff and today | Property’s filed rent roll or editable units |
| Owner position | Available funds, repairs, management fees and protected cash in approved closes | Statement register and individual book close |
| Documents | Issued bills plus approved receipts and statements under role-specific projections | Export selected index rows. Browser print provides standard pages and selected 80 mm receipts. |

Reports use the current scoped dataset. Held deposits and credits, rent applied, cash received and money remitted answer different questions. Review the approved close for formal figures and use the [data guide](DATA_AND_FINANCE.md) for the accounting basis. Statements published for agency accounts show the position at cutoff alongside eligible external payout confirmation.

## Release and growth boundary

| Surface | v0.6 position | Planned work |
| --- | --- | --- |
| Private ERP, portals and field | Core scoped workflows are implemented in a single app. | Dedicated onboarding/recovery, mandate shares, portal history policy, richer field evidence and independently validated accessibility and device coverage. |
| Reports and documents | Four report tabs, Today, document register, browser print/PDF, receipt format, journal and selected CSV exports. | Six proposed report destinations, shareable report subfilters, stored issued PDFs and a full export job. |
| Communications | Property-scoped threads, per-recipient alerts/read state, drafted notices, in-app delivery and retry. | Scheduled SMS/email, webhooks, preference management, delivery jobs and escalation under policy. |
| Bank and M-PESA | Canonical statement files, eligible transcriptions and manual external confirmation. | Provider authorisation, supported adapters, monitored ingestion, settlement reconciliation and recovery. |
| Public experience | v0.6 is an authenticated app. The local rehearsal provides nine separate synthetic accounts. | Public landing, clickable versioned demo, lead intake and pilot pages. |
| SaaS | A hosted identity and manually activated property access support current use. | First-party identity, organisation memberships, SaaS onboarding, pricing, charge collection, entitlements and admin. |

Use the [screen catalogue](SCREENS_AND_COMPONENTS.md) for available entry points and the [Codex playbook](CODEX_DEVELOPER_PLAYBOOK.md) to pick up an implementation milestone.
