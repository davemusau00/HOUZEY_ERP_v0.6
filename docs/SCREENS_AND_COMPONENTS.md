# HOUZEY ERP screens and components

## Working browser routes

The v0.6 shell lives at `/`. It reads query parameters and uses browser history for navigation. Copy query links from a scoped account and reopen them using the same current authorisation. The complete set of recognised application views comes from [App.jsx](../src/App.jsx), [OperationsPage.jsx](../src/features/operations/OperationsPage.jsx) and [portfolio.jsx](../src/features/operations/portfolio.jsx).

| URL or entry | Controls and outcome | Primary component |
| --- | --- | --- |
| `/` or `/?view=today` | Staff Today, portfolio figures, recent activity and open tasks. A portal-only account entering here sees its portal. | `PortfolioPage` |
| `/?view=queue` | Property, period, keyword, work type and In my queue. An item opens the relevant book section, procedure review or operation. | `UnifiedQueue` |
| `/?view=properties` | Add property, select property, see accessible reporting books. Roles with a property grant can enter their scoped operating views from the list. | `PropertyList`, shell |
| `/?view=add` | Property mode, operator, mandate, beneficiary, aliases and fee. Save and open the new property. | `PropertyForm` |
| `/?property={id}` | Operating setup, latest filed unit register, source CSV, book list, first month and manage units shortcut when eligible. | `PropertyView`, `UnitRegister` |
| `/?property={id}&edit=1` | Correct setup before the first book, with the reviewed property version. | `PropertyForm` |
| `/?view=units&scope={id}` | Unit add/edit, import and filed register lineage. | `Units`, `UnitForm` |
| `/?view=tenants&scope={id}` | Add tenancy or open its details, view term history, renew, record move-out and complete finance follow-up. | `Tenancies`, `TenancyCard`, `Terms` |
| `/?view=books` | Available reporting books and their stage. | `BookList` |
| `/?book={id}` | Book progress, source intake, allocations, review, documents, approved close, grants and next month. | `BookView` |
| `/?view=billing&scope={id}&period=YYYY-MM` | Monthly bill runs, open rent-roll controls, issued bills and selected CSV export. | `PortfolioPage`, `DocumentIndex` |
| `/?view=payments&scope={id}&period=YYYY-MM` | Approved receipts, account-work links and eligible evidence/enquiry forms. | `PortfolioPage`, `Enquiries` |
| `/?view=reconciliation` and `/?view=deposits` | Payment tabs link to reconciliation and held-funds sections in the chosen property/month book. | `PortfolioPage`, `Books` |
| `/?view=owner-finance` | Available cash, holds, repairs paid, statement links and role-eligible expense workflow. | `PortfolioPage`, `Statements`, `Expenses` |
| `/?view=reports` | Collections, Arrears, Occupancy and Owner position, with period/property filters and matching CSV rows. | `Reports`, `Chart`, `PortfolioFilters` |
| `/?view=documents` | Bill, receipt and statement search/filter, open detail or scoped print. | `DocumentIndex` |
| `/?view=repairs&scope={id}&target={id}` | Repair intake, list and status, work and tenant updates, field notes. | `Repairs`, `RepairRecord`, `RepairRequest` |
| `/?view=messages&scope={id}&target={id}` | Direct or property-team conversation, replies, unread state, and role-eligible notice drafting/delivery. | `Messages`, `Inbox`, `Notices` |
| `/?view=settings&scope={id}` | Draft, activate or revoke a grant, assign caretaker units and save EN/SW tenant payment instructions. | `AccessSettings` |
| `/?view=portal&scope={id}&tab=Balance` | Tenant tabs **Balance**, **History**, **Help**. Issued bills, approved receipts/holds, notices, repairs and payment enquiries. | `Portal`, `Tenant` |
| `/?view=portal&scope={id}&tab=Statements` | Owner and delegate tabs **Overview**, **Statements**, **Activity**. Approved statements and eligible payout information. | `Portal`, `Owner` |
| `/?view=portal&scope={id}&tab=Repairs` | Caretaker tabs **Today**, **Units**, **Repairs**, **Messages**. Unit-assigned queues, locally saved drafts and permitted threads. | `Portal`, `Caretaker` |
| Header, book tools and contextual links | Search, quick actions, notification drawer, account ID, Help, tours, onboarding and agency procedures. Each opens in the current shell. | `App`, `AccountPanel`, `SearchDialog`, `Notifications`, `HelpCenter`, `ProcedurePanel` |
| `/demo`, `/demo/` | HTTP 308 to the workspace root in v0.6. For the original clickable design preview use the [v0.2 archive](reference/README.md). | `applicationFetch` |

For operational and portfolio views, `scope` is a property ID and `target` identifies a record or form to open when it is visible. Portfolio and queue routes support `period=YYYY-MM`. Portal tabs are case-sensitive and stored in the URL. Report tabs, document filters and most other in-view toggles are local component state. Property detail and book links use `property` and `book` respectively. The shell’s route precedence is book, property, then view.

## Book sections

Use `/?book={id}&section={section}`. The link scrolls and focuses when the section is present for the book stage and user. Use `target=bill-{id}`, `receipt-{id}` or `evidence-{eventId}` with the corresponding section to focus a visible record.

| Section key | Working content | Availability |
| --- | --- | --- |
| `book-header` | Property, period, mode, role and progress | Book access |
| `opening` | Source period, opening cash, outstanding bills and protected positions | A linked book with carried openings |
| `rent-roll` | Draft upload/archive/issue before approval and filed register after issue | Stage and role govern actions |
| `reconciliation` | Bank and PayBill proofs, amount differences, transcriptions, matching and issue list | Issued book with proof |
| `held-funds` | Credits, deposits, eligible refunds/reversals and credit application | Available within reconciliation |
| `close` | Readiness, digest candidate, approved statement, print and journal | Book projection and stage |
| `documents` | Issued bill rows and approved receipt details | Bills and receipts appear after their respective issue or approval |
| `remittance` | Eligible externally confirmed owner payout and source reference | Closed agency book |
| `next-month` | Open or follow successor | Closed book |
| `reviewers` | Current agency book reviewer access and revoke | Eligible agency operator |
| `evidence` | Original source files and audit trail | Current book scope |

## Component catalogue by module

### App shell, common forms and lists

| Source | Components | Integration contract |
| --- | --- | --- |
| [main.jsx](../src/main.jsx), [App.jsx](../src/App.jsx) | `App`, `WorkspaceNav`, `AccountPanel` | Client entry and typography, session check, URL/navigation, resource fetches, action feedback, preview/print, workspace dialogs and role-filtered navigation. |
| [components.jsx](../src/components.jsx) | `Brand`, `Icon`, `Button`, `IconButton`, `Tag`, `IconTile`, `SectionHeading`, `TabBar`, `Modal` | Shared action tones, Lucide map, tagged state, disclosure tabs and native dialog. Icon-only actions carry labels. Modal restores focus to a still-mounted trigger. |
| [forms.jsx](../src/features/operations/forms.jsx) | `Field`, `Select`, `Note`, `Amount`, `CommandForm`, `Panel`, `Reveal`, `Status` | Form data collection, KES conversion, busy controls, compact help, details disclosure and status display. Some field variants are reused from BookForms. |
| [forms.jsx](../src/features/operations/forms.jsx) | `Table`, `Timeline`, `PropertyPicker`, `MoneyMetrics` | Scoped property controls, titled tables with stable row keys, timestamped history, tenant-visible timeline and amount cards. |
| [work-queue.jsx](../src/features/work-queue.jsx) | `UnifiedQueue` | Combines API book/procedure work with operation tasks from the workspace projection. Filters and opens authorised records. |
| [properties.jsx](../src/features/properties.jsx) | `PropertyList`, `PropertyForm`, `BookList`, `UnitRegister`, `PropertyView` | Property setup and version, book summaries and latest filed register. Show the evidence link where the account has book access. |

### Finance, reports and knowledge

| Source | Components | Integration contract |
| --- | --- | --- |
| [BookView.jsx](../src/features/books/BookView.jsx) | `BookView`, `Progress`, `Amounts`, `FlowTable`, `RentRoll`, `AccountSummary`, `ArrearsTable`, `OpeningBalances`, `NextMonth`, `AuditTrail`, `Reviewers` | Book stage orchestration, working projections, origin references, separate reviewer control and carried balance detail. |
| [BookView.jsx](../src/features/books/BookView.jsx) | `FinancialDocuments`, `PrintReceipt`, `CloseSheet`, `PrintSheet`, `BrandLine` | Issued bill and approved receipt tables, print controls, review of a close digest, statement and journal. |
| [BookForms.jsx](../src/features/books/BookForms.jsx) | `Field`, `EvidenceLink`, `UploadForm`, `ConfirmAction`, `AssignmentForm`, `RemittanceForm` | Canonical input and scoped download, confirmations, tenancy evidence and external payout source. |
| [Transactions.jsx](../src/features/books/Transactions.jsx) | `StatementTranscription`, `HeldFunds` | Eligible external cash rows, deposit refunds, full reversals and open-book credit applications. |
| [portfolio.jsx](../src/features/operations/portfolio.jsx) | `PortfolioPage`, `PortfolioFilters`, `TaskList`, `Chart`, `Books`, `DocumentIndex`, `Reports`, `Statements` | Server portfolio model, report drill-down, visual values and eligible CSV export. Use the model’s applicable scope and cutoff. |
| [SearchDialog.jsx](../src/features/books/SearchDialog.jsx) | `SearchDialog` | Debounced authorised search, result selection and scoped CSV links. |
| [HelpCenter.jsx](../src/features/books/HelpCenter.jsx) | `HelpCenter`, `GuideArticle`, `GuideList`, `TourList`, `GettingStarted`, `OrientationDialog`, `TourCard` | Searchable content and FAQs, saved versioned progress, contextual actions and focus on live sections. |
| [ProcedurePanel.jsx](../src/features/books/ProcedurePanel.jsx) | `ProcedurePanel`, `ProcedureEditor` | Published and review views, operator edit/submit and reviewer return/publish, version conflict handling. |

### Property operations and portals

| Source | Components | Integration contract |
| --- | --- | --- |
| [OperationsPage.jsx](../src/features/operations/OperationsPage.jsx) | `OperationsPage` | Resolves eligible property roles, passes the projected model and command callback, opens a target record and links context help. |
| [register.jsx](../src/features/operations/register.jsx) | `UnitForm`, `Units`, `Terms`, `TenancyCard`, `Tenancies` | Edit operational register, import latest filed data, display lease versions and hand off move-outs. |
| [maintenance.jsx](../src/features/operations/maintenance.jsx) | `RepairRequest`, `RepairRecord`, `Repairs` | Intake, assignment and permitted state transitions, two note scopes, field notes and reconnect submission. |
| [expenses.jsx](../src/features/operations/expenses.jsx) | `Expenses` | Request, approve or return, correct as maker and show matching approved external debit evidence. |
| [communications.jsx](../src/features/operations/communications.jsx) | `Inbox`, `Notices`, `Messages`, `Notifications` | Team/directed conversations, participant-linked reads, manual notice drafts and delivery retry, recipient-specific links. |
| [communications.jsx](../src/features/operations/communications.jsx) | `EnquiryForm`, `Enquiries`, `AccessSettings` | Evidence intake and resolution, matching receipt, operator grant changes and payment text. |
| [portal.jsx](../src/features/operations/portal.jsx) | `Tabs`, `Portal`, `Tenant`, `Owner`, `Caretaker`, `useFieldDrafts` | Role views, locale and browser-scoped late submission. Projects approved finance data or assigned field work. |

## UI foundations and state

| Source | Use |
| --- | --- |
| [styles.css](../src/styles.css), [books.css](../src/features/books/books.css), [help.css](../src/features/books/help.css), [operations.css](../src/features/operations/operations.css) | Forest green and warm neutral tokens, DM Sans Variable UI, Instrument Serif display, responsive navigation, dense forms, status/focus treatment and print layouts. |
| [format.mjs](../src/lib/format.mjs), [finance.mjs](../shared/finance.mjs), [operations.mjs](../shared/operations.mjs) | KSh display from integer minor units, stage labels, business dates, role sets, term windows and shared credit/payout calculations. |
| [api.mjs](../src/lib/api.mjs), [useResource.js](../src/lib/useResource.js) | Same-origin API, pending and failure feedback, cancel obsolete reads and keep data during refresh for the same path where specified. An action result triggers eligible reads. |
| [files.mjs](../src/features/books/files.mjs), [download.mjs](../src/lib/download.mjs) | Read canonical files, emit book journal or selected register/report CSV and handle downloadable data. |
| [help-content.mjs](../shared/help-content.mjs) | Versioned guides, FAQs and role tours with live section identifiers. Update the jump target and guide alongside workflow changes. |
| [manifest.webmanifest](../public/manifest.webmanifest), [worker.mjs](../server/worker.mjs) | Installable app metadata and icons. The old demo’s cache retirement endpoint unregisters its legacy service worker. |

Portal locale preference is device/browser scoped by property and account, with English fallback for strings outside the Kiswahili dictionary. Caretaker drafts are scoped the same way, expire after 24 hours and are submitted through the online command flow. Refresh and browser Back should retain the current authorised URL. Evidence review and real money actions use online authority. Manual mobile, keyboard and printer checks are in the [release guide](VERIFICATION_AND_RELEASE.md).

## Planned interactions to build

The [public site and demo specification](PUBLIC_SITE_AND_DEMO.md) defines product preview, quote calculator, lead intake and demo reset interactions. The [SaaS specification](SAAS.md) covers sign-in and invitation screens, workspace switching, entitlement banners, plan cards, invoice tables, case detail and admin controls. The [original component-family register](reference/HOUZEY_ERP_Product_and_SaaS_Blueprint.md#8-shared-components-and-interaction-rules) retains the complete longer-term inventory. Evaluate which v0.6 component contracts can support each new screen before creating a new pattern.
