# Interactive demo scenarios

The public demo is an isolated entry point to the existing HOUZEY React screens and domain commands. It serves at the root of its own hostname so existing book routes, API aliases and source-evidence downloads keep their expected shape.

## Session and data lifecycle

- The server creates an opaque, host-only, HttpOnly cookie and resolves every request to the current server-side visitor, scenario generation and one of nine allowed synthetic identities.
- Session state lives in a demo registry and per-scenario SQLite file. The registry stores the selected scenario, context, role and generation. Each visitor starts from an immutable, versioned, verified fixture database.
- The public HTTP gateway does not use the local operator adapter or accept an identity from a browser header. The demo database contains no connection to private D1, staff credentials or lead storage.
- A scenario reset copies that scenario’s matching versioned fixture and swaps its generation. It leaves other visitors’ files alone. A changed role invalidates the previous browser context. A reset or role switch remounts the app and namespaces local caretakers’ drafts by generation.
- The demo uses 24-hour maximum and two-hour idle expiry. Cleanup runs every minute and removes expired visitors and scenario files after in-flight requests finish. It limits open visitors and per-scenario writes.
- Use the fixed 3 July 2026 business date for reproducible lease and portfolio checks. Session age and file cleanup use real elapsed time.
- Sample finance uploads come from server-side allowlisted CSV fixtures. Payment details, arbitrary statements and external delivery are not accepted.

The manifest in `dist-demo/seeds/manifest.json` binds the fixture version, SQLite file, start route, initial role, each role’s route and the record IDs needed for completion checks. The build validates each database integrity and makes a journal-free copy before the manifest is published. Use one explicit `HOUZEY_DEMO_SEED_VERSION` for the release. The server expires a session with an older fixture version so a visitor starts against one complete matching release.

## Guided workflow catalog

| Scenario | Starting state | Completion evidence |
|---|---|---|
| `agency-close` | Agency June book with reviewed bills and both source statements staged | Operator prepares the candidate, a distinct reviewer approves its exact digest, and the reviewer confirms the 3 July sample payout. June remains KSh 16,400 payable at cutoff. |
| `owner-close` | Owner-operated June book with issued B04 bill | Operator stages both statement records, closes the month, verifies KSh 18,000 available, and opens the July basis. |
| `reviewer` | Agency rent roll awaiting reviewer and independently submitted procedure | Reviewer issues the staged bills, then publishes or returns the submitted procedure. The queue reflects its saved state. The finance issue flow does not invent a return command it does not support. |
| `tenant` | Closed agency book and B04-scoped tenant access | Tenant reads KSh 21,400 bill, KSh 18,000 and KSh 6,000 receipts and KSh 2,600 held credit. A missing-payment request saves without changing the verified balance. |
| `owner-portal` | Approved June book with reviewer-confirmed 3 July remittance before successor creation | Owner reads the KSh 16,400 statement and later payout evidence. Switching to a delegate retains the appropriate statement access. |
| `portfolio` | Two separate Acacia-family properties, June books and a July successor | Operator filters the report, opens the source row, and selects a valid empty report period. |
| `repair` | Tenant and assigned unit scoped grants with no repair case | Tenant raises a repair, manager assigns it, caretaker records completion, staff closes it, and tenant sees the published note. Internal comments remain role scoped. |
| `team` | Manager/caretaker property thread and a draft tenant notice | Caretaker responds, manager reviews the thread, manager delivers the in-product notice, and tenant sees the intended portal delivery. |
| `explore` | Shared sample book, two properties, generated queue items and role-specific grants | Visitor switches roles and scopes to their legitimate views. Reset and scenario selection remain per visitor. |

## Screen behavior

The banner shows **Fictional data**, Acacia Court, scenario progress and the selected synthetic actor. A direct public link such as `/demo?scenario=agency-close` starts the relevant session on first open. Scenario library links and the request-a-walkthrough action return to the public origin.

The guide describes the scenario but does not mark a step complete because a visitor opened a URL. Progress is computed from the authoritative book or operations projection. The demo hides finance correction uploads, real payment instructions and outbound providers. The forms submit only fixed sample commands and harmless example notes.

## Verification

`node acquisition/demo/seed.mjs` generates every fixture through the normal ERP API and commands. `node --test acquisition/demo/demo.test.mjs` builds isolated copies and checks readiness, direct scenario entry, identity resolution, role change, tenant denial, generation reset and independent visitors.

Browser checks should confirm each of the eight paths reaches the right actor, view, entry period and result. For finance, test both roles, a stale digest and one completed approval. For repairs and notices, check the tenant-visible record and the role that cannot see the internal text. For files, open a visible statement and sample CSV through the same context. Repeat a scenario after the session expires and during an independent visitor’s active work.
