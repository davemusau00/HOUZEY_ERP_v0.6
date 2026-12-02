# HOUZEY ERP v0.6 workflow coverage

The pre-consolidation demo is archived at Git commit `c3c11dbc7d7b330dbba61dde5b07661e78b554c4`. This release restores the following workflows inside the signed-in application. Each row gives the current entry point and the record to verify. The [local rehearsal](../README.md#practice-with-nine-roles) supplies separate account URLs for the Acacia scenario.

| Demo surface | Current entry point | Result to check |
| --- | --- | --- |
| Today portfolio and activity | **Today** | Property and month filters, bills and protected balances, open tasks and recent property activity. |
| Work queue and quick actions | **Work queue** or **+** in the header | Finance and procedure tasks join operational assignments, move-outs, expenses, payment evidence and failed notices. An open task links to its record. |
| Properties and rent-roll import | **Properties → Manage units and tenancies** | Persistent unit codes, vacancy and current tenancy. Merge existing issued IDs or import a canonical CSV. Open the filed source book independently. |
| Tenancy lifecycle | **Tenants** | Lease creation, effective-dated renewals, end-exclusive move-out and finance follow-up. Earlier issued rent records remain immutable. |
| Bill runs | **Billing → Open book → Set up and issue rent** | Stage a draft from the property register or a CSV, refresh before issue, archive an unissued draft and approve using the applicable account. |
| Payments and reconciliation | **Payments → Reconciliation** | Upload both sources or transcribe a single external transaction, verify exact value dates and amounts, resolve references and tie both accounts. |
| Deposit and payment corrections | **Payments → Deposits** and the book’s **Deposits, credits and corrections** | Record external refunds and reversals, retain original evidence, and apply or remove credit in an open book. |
| Missing payment enquiries | **Tenant portal → Help** and **Payments** for finance | Staff or tenants record evidence. An authorised reviewer links a matching approved receipt or saves a tenant-facing decision. |
| Owner accounting | **Owner accounting** and approved book | Expense request, independent agency review, returned correction, evidence-matched payment, protected cash, published statement, and proof of external owner payout. |
| Repairs and field notes | **Repairs** and **Caretaker portal → Repairs** | Request, assign, start, finish, close or reopen. Compare internal notes with the separate tenant updates. Save a device draft while offline and submit after reconnecting. |
| Team inbox, bell and tenant notices | **Messages** and **Notifications** | Durable threads, replies, read markers, recipient-specific alerts, draft and deliver a notice, failed outcome and retry. The tenant reads delivered notices in **History**. |
| Tenant, owner and caretaker portals | **Property portal** | Tenant bills, receipts, credit, deposits and service enquiries. Owner and delegated owner see approved statements. Caretaker sees assigned units and jobs. English and Kiswahili controls are available. |
| Documents and receipt printing | **Documents**, **Bills and receipts**, or portal history | Scoped bill, receipt and statement registers, browser print or PDF, standard pages and an 80 mm receipt layout. |
| Reports | **Reports** | Daily collection pace, payment methods, monthly trend, due ageing, occupancy, owner position, links to supporting records and CSV export. |
| Settings, role access and guides | **Settings** and **Help** | Draft, activate and revoke property grants. Save payment instructions. Use searchable guides and role tours with persisted progress, and agency procedures with publication review. |

## Operating limits and follow-up

| Area | Release behaviour | Follow-up |
| --- | --- | --- |
| Accounts | Private hosting authenticates the user. The operator activates property access for an exact account ID. Book reviewer grants use a separate control. | Onboard real staff and portal users with approved Site access. The product retains the rehearsal’s nine roles through separate local accounts. |
| Billing | Fixed monthly rent and fixed utility. Register staging checks full-month eligibility. Standalone first books use zero verified openings. | Add explicit proration, rate changes within a month and migration of independently certified opening balances. |
| Corrections | An external debit supports a full reversal on the same rail. Linked books carry refundable receipt provenance for the immediately prior month and retain carry items within the retention window documented in the engineering guide. Insufficient funds block approval. | Add partial reversals and explicit treatment for prior agency fee adjustments. |
| Providers | Statements and transcription are evidence-based. Tenant notices are delivered and tracked in-app. | Configure provider credentials and acceptance testing for SMS or email, direct bank and M-PESA integrations, automated remittance and fiscal document adapters. |
| Field drafts | An open caretaker portal can save a draft on its device for 24 hours and submit on reconnect. Signed-in records and documents use authenticated online reads. | Verify low-end Android performance and a full offline restart workflow with a deliberate device policy. |
| Printing | Standard page and 80 mm layouts work through browser print. | Test the thermal layout with the intended browser and actual printer driver, paper profile and cutter. |
| Storage scale | Each property has a bounded, versioned operations record. Financial evidence and events have independent storage and approvals. | As message and job volume grows, move open work and communication history to paginated record tables and schedule recovery rehearsals. |

The current navigation and layout were adapted for persisted records and role-based access. The original browser-only role switch and data reset are kept in the archived demo. Use [Acacia rehearsal](../README.md#practice-with-nine-roles) to exercise independent roles locally.
