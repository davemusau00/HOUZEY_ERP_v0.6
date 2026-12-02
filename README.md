# HOUZEY ERP v0.6 · Complete handoff

HOUZEY is a property operations and finance workspace for Kenyan residential agencies and owner-operators. Staff run tenancies, repairs, communications and monthly books. Tenants, owners, delegated owners and caretakers sign in to property-scoped portals. The same runtime serves local testing and the hosted application.

This source handoff includes the complete v0.6.0 application source, product and screen catalogue, SaaS and public demo specifications, working API contract, and repository instructions for Codex. Build outputs are generated from these sources with the documented commands.

[Documentation index](docs/README.md) · [Product guide](docs/PRODUCT.md) · [SaaS specification](docs/SAAS.md) · [Codex instructions](AGENTS.md) · [Verification](docs/VERIFICATION_AND_RELEASE.md)

The independently built public acquisition site and Acacia demo are documented in the [public launch bundle](docs/public-launch/README.md). Build and locally review them with `npm run verify:acquisition` and `npm run preview:acquisition`. The public and demo builds use separate outputs from the private ERP.

## Start the packaged build

Use Node.js 22.13 or newer and extract the whole ZIP into a writable directory.

| System | Startup |
| --- | --- |
| Windows | Open `START_HOUZEY.cmd`. |
| macOS and Linux | Run `sh START_HOUZEY.sh` from the extracted directory. |
| Any system with Node | Run `node scripts/start.mjs` from the extracted directory. |

Open the loopback address printed in the terminal, usually `http://127.0.0.1:8788/`. The supplied release ZIP includes the compiled app; a source checkout builds it when the compiled output is absent. The local runner supplies one operator and saves data in `.houzey-local/pilot.sqlite`. Use this runner for local work and isolated testing. Hosted access uses signed-in accounts.

## Practice with nine roles

Run `npm run rehearse` from the packaged or built directory. The terminal prints nine localhost URLs for the Acacia Court scenario, one for each role. They share one disposable database with an approved June book, its July successor, an assigned repair, a conversation and a draft tenant notice. Open the operator, manager, caretaker and tenant links in separate tabs to follow a handoff. Closing the rehearsal clears its fictional records.

## Build from source

```sh
npm ci
npm run verify
```

`verify` runs the application tests, builds the Vite client and Worker, and checks the compiled release against a disposable database. Run `npm run dev` to edit with live reload or `npm start` to serve the compiled build. Both use the same API with a local SQLite file. See [.env.example](.env.example) for local overrides.

## Work in HOUZEY

| Area | Workflow |
| --- | --- |
| Today and Work queue | See portfolio figures, recent activity and assigned book, procedure, repair, expense, payment and move-out work. Filter by property, month and work type. |
| Properties and Tenants | Add or import units and effective-dated lease terms, renew a lease, record move-out and hand off its finance review. |
| Monthly finance | Stage bills from the register or CSV. Reconcile bank and PayBill, record source transactions, match payments, protect deposits, record verified refunds and reversals, apply available credit, and approve a month-end close. |
| Owner accounting | Submit and review expenses. Review approved statements, paid repairs, protected cash and externally confirmed owner remittances. Carry approved opening balances to the next month. |
| Repairs and Messages | Log and assign repairs, add field notes, record work and tenant updates, use team threads, and deliver or retry notices in the tenant portal. |
| Portals | Tenant balance, bills, receipts and help. Owner and delegated-owner statements and activity. Caretaker units, field jobs, drafts and team messages. Switch English or Kiswahili in the portal. |
| Documents and Reports | Find bills, receipts and statements. Print standard pages and 80 mm receipts. Export scoped report data and approved journals. |
| Settings and Help | Activate staff and portal access, set tenant payment instructions, follow contextual guides, save walkthrough progress and publish reviewed agency procedures. |

[Operator guide](docs/OPERATOR_GUIDE.md) · [Workflow coverage](docs/WORKFLOW_COVERAGE.md) · [Acacia fixtures](docs/fixtures/README.md)

## Engineering and deployment

The source, migration journal, compiled Worker and instructions are included. The private Site binds the existing D1 database as `DB`. A separate deployment needs its own identity and database configuration. Never expose the loopback development identity as a hosted sign-in mechanism. Follow the [engineering and release guide](docs/IMPLEMENTATION.md) for setup, routes, deployment, backups and recovery.

Live SMS, bank initiation and automated M-PESA integration require provider accounts and a separate configuration. The current channels are signed-in portal delivery and external statement evidence. See the [coverage and operating limits](docs/WORKFLOW_COVERAGE.md).
