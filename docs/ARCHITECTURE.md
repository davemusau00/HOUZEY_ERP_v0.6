# HOUZEY architecture and source guide

## Working topology

```mermaid
flowchart TD
    WEB["React app and portals"] --> HOST["Private Site identity"]
    WEB --> LOCAL["Node loopback runner"]
    HOST --> COMMON["Shared request handler"]
    LOCAL --> COMMON
    COMMON --> API["Role-scoped API and domain services"]
    COMMON --> ASSETS["Bundled static assets"]
    API --> D1["Hosted D1"]
    API --> SQL["Local SQLite"]
```

Vite compiles the React client. The Worker build embeds the static files and bundles the server as one ES module. Both the private hosted Worker and the compiled Node loopback runner call the same request dispatcher. Vite development intercepts application API/health paths into that runtime and serves the UI from source.

1. `server/runtime.mjs` routes API paths, legacy demo redirects, health or static content. A trusted hosting layer supplies the authenticated user in private environments. The loopback adapter provides a local identity for development and rehearsal.
2. `server/http.mjs` resolves the route, checks identity and database, parses bounded same-origin JSON writes and calls the relevant service. API results are private and uncached.
3. Services resolve the authenticated subject’s applicable property and book scope. Books resolve the reviewed revision and source evidence. Property operations resolve the grant and project fields by role. UI controls reflect the model returned by the API.
4. Repositories enforce the workflow and persist accepted version changes with their event records. The app refreshes affected reads and opens the server-confirmed record. Reports and portals read from the stored facts or approved projections that their roles can see.
5. The private Site holds access control ahead of the Worker. Keep this trust boundary when configuring an equivalent host. Use only loopback for ordinary local identities. The managed Vite preview uses a disposable database and an isolated preview session.

## Source ownership

| Paths | Responsibility and typical change |
| --- | --- |
| [index.html](../index.html), [vite.config.js](../vite.config.js), [package.json](../package.json), [package-lock.json](../package-lock.json) | Browser entry, dev API middleware, scripts, build targets and pinned dependencies. |
| [src/App.jsx](../src/App.jsx), [src/main.jsx](../src/main.jsx), [src/components.jsx](../src/components.jsx) | Mount application, session/workspace lifecycle, browser routing and UI primitives. Feature responsibilities are in the [component catalogue](SCREENS_AND_COMPONENTS.md). |
| [shared/api.mjs](../shared/api.mjs), [shared/finance.mjs](../shared/finance.mjs), [shared/operations.mjs](../shared/operations.mjs), [shared/help-content.mjs](../shared/help-content.mjs) | API path compatibility, payable calculation, role and term helpers, cash format helpers and versioned help records. |
| [server/runtime.mjs](../server/runtime.mjs), [server/http.mjs](../server/http.mjs) | Common dispatch, trusted identity, API transport, readiness, error and download response. |
| [server/node.mjs](../server/node.mjs), [server/worker.mjs](../server/worker.mjs) | Node adapter for loopback with local identity, hosted Worker and static asset responses. |
| [server/db/sqlite.mjs](../server/db/sqlite.mjs), [server/db/queries.mjs](../server/db/queries.mjs), [drizzle/](../drizzle/) | D1-shaped local adapter, transaction batching, shared book scope SQL and migrations. |
| [server/properties.mjs](../server/properties.mjs) | Property setup, pre-book edit and legacy-linked/scoped book and filed register views. |
| [server/books/inputs.mjs](../server/books/inputs.mjs), [server/books/accounting.mjs](../server/books/accounting.mjs) | Validation of settings, periods, CSV and statement controls. Deterministic bills, allocations, protection, refunds, reversals, journal and reconciliation. |
| [server/books/commands.mjs](../server/books/commands.mjs), [server/books/repository.mjs](../server/books/repository.mjs), [server/books/rollover.mjs](../server/books/rollover.mjs) | Finance stage rules, approved digests, maker/reviewer, guarded persistence and retries, original evidence, openings and successor. |
| [server/operations/access.mjs](../server/operations/access.mjs), [server/operations/actions.mjs](../server/operations/actions.mjs), [server/operations/workspace.mjs](../server/operations/workspace.mjs) | Property and recipient grants, operational transitions, participant/portal fields, optimistic event writes, tasks and notification aggregation. |
| [server/operations/register.mjs](../server/operations/register.mjs), [server/operations/book-data.mjs](../server/operations/book-data.mjs) | Operational register merge and draft generation, property-book reads, tenant position and owner publication, exact receipt lookup. |
| [server/operations/portfolio.mjs](../server/operations/portfolio.mjs), [server/operations/report-source.mjs](../server/operations/report-source.mjs) | Scoped period metrics, occupancy, reports and document field projections. |
| [server/review-queue.mjs](../server/review-queue.mjs), [server/search.mjs](../server/search.mjs), [server/operations/search.mjs](../server/operations/search.mjs) | Derived finance and procedure tasks, read markers and scoped financial/operational search. |
| [server/learning.mjs](../server/learning.mjs), [server/procedures.mjs](../server/procedures.mjs) | Account progress at current version and independently reviewed agency procedures. |
| [scripts/build-worker.mjs](../scripts/build-worker.mjs), [scripts/start.mjs](../scripts/start.mjs), [scripts/rehearse.mjs](../scripts/rehearse.mjs), [scripts/smoke.mjs](../scripts/smoke.mjs) | Bundle Worker, serve compiled build, seed nine local roles in disposable state and check compiled application. |
| [tests/](../tests/), [docs/fixtures/](fixtures/) | Existing workflows, regression outcomes and canonical synthetic fixture inputs. |

## Running and deploying

All commands run from the extracted project root.

| Mode | Command and data | Purpose |
| --- | --- | --- |
| Compiled loopback | `npm start` or the platform launcher. Existing `dist/` runs with Node.js 22.13+ and the bundled migrations. Defaults to `127.0.0.1:8788`. | Review the packaged app on an isolated machine. Single injected operator. |
| Vite development | `npm ci`, then `npm run dev`. Default `127.0.0.1:5173`. The same API runs through local SQLite. | Edit application source and exercise regular routes. |
| Nine-role rehearsal | `npm run rehearse` after building or with the included `dist/`. Defaults to ports 8790–8798. | Acacia agency and cross-role handoff. One in-memory database is shared by the nine loopback listeners and discarded on stop. |
| Compiled release check | `npm run verify`. | Run the 24 existing tests, rebuild client and Worker, check compiled assets, auth and core API against disposable SQLite. |
| Private hosted | Build with `npm run build`. Keep the trusted Sites identity layer, migration journal and D1 `DB` binding. Worker entry `dist/server/index.js`. | Existing private HOUZEY deployment. Use separate environments/bindings for other deployments. |

| Setting | Behavior |
| --- | --- |
| `HOUZEY_LOCAL_PORT` | Local compiled or Vite port override. `PORT` is the fallback override, then the mode default. |
| `HOUZEY_LOCAL_DB` | Local SQLite path or `:memory:`. Default `.houzey-local/pilot.sqlite` relative to the project root. |
| `HOUZEY_REHEARSAL_PORT` | First of nine consecutive loopback ports. Defaults to 8790. Set it in the process environment before launch. |
| `SITES_MANAGED_LINUX_CONTAINER` | Sites-managed Vite preview flag. The managed preview binds the container listener and uses an in-memory database. |
| Hosted `DB` | D1 binding used by Worker. Hosting configuration references the existing Site. Reconfigure identity/access, project and binding for a separate deployment. |

Use `/live` for process health and `/ready` for the required schema check. In a fresh standalone setup, confirm the intended database before creating any records. The [release guide](VERIFICATION_AND_RELEASE.md) covers backup, upgrade, restore and tests.

## SaaS target architecture

The [SaaS specification](SAAS.md) describes planned routes and domain behavior. Keep a modular application, shared React UI and server-side domain rules. Add the workspace model alongside the existing book and property mappings. Evaluate the planned Node API, PostgreSQL, private object storage and background workers with migration and restore evidence before moving live records.

| Layer | Planned change | Invariant |
| --- | --- | --- |
| Public web and demo | Add landing, pricing, lead intake and server-backed synthetic demo | Demo uses synthetic data and session-specific reset. Public and private data authorities stay independent. |
| Identity/workspaces | Verified identity, sessions, recovery, organisation membership, scoped grants | Derive scope from current session and grant. Maintain explicit maker/reviewer and separate platform privileges. |
| Property and financial domain | Dated mandates, account and tenancy terms, normalised receivables, evidence and ledger | Stable source IDs and controlled effective dates. Preserve approved snapshots/digests, original bytes and accountant reconciliation. |
| Operations and communication | Record tables for repairs, cases, messages, notifications and delivery attempts | Transactionally connect the event and its accepted action. Apply scope before opening or dispatching a private link. |
| Jobs/outbox | Commit accepted domain change and outbox together, then dispatch by stable job/intent key | Recover uncertain outcomes, deduplicate provider attempts, observe errors and reconcile financial callbacks. |
| Files | Private originals and generated artifacts, metadata index and authorised downloads | Preserve hashes, retention and lineage. A grant change controls later access, including exports and protected files. |
| Platform billing | Workspace plans, usage, quote, invoice, payment and entitlement | Reproduce invoices from recorded terms and counts. Verify payments independently of collection rails in property books. |
| Observability | Request correlation, migration progress, reconciliation exceptions, job age and service health | Keep private financial payloads and personal data out of routine logs. Rehearse recovery against isolated copies. |

The [data guide](DATA_AND_FINANCE.md) describes what must survive storage migration. The [Codex playbook](CODEX_DEVELOPER_PLAYBOOK.md) gives slice-by-slice acceptance and rollout.
