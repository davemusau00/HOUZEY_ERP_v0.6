# HOUZEY ERP documentation

**Source release 0.6.0 · Handoff edition · 29 November 2026**

Start with the [root README](../README.md) to run the application. The working release serves an authenticated Kenyan residential property workspace. The intended users include agency operators, owner-operators, finance preparers and reviewers, property managers, front desk, residents, delegated owners and caretakers.

| Start here | Use it for |
| --- | --- |
| [Product guide](PRODUCT.md) | Product scope, roles, journeys, report semantics and what each surface can do today |
| [Screen and component catalogue](SCREENS_AND_COMPONENTS.md) | Actual URLs, tabs, linked records, reusable UI, mobile and print behavior |
| [Public site and demo specification](PUBLIC_SITE_AND_DEMO.md) | Landing pages, acquisition flow, screen sources, demo scenarios, isolated data and release criteria |
| [Public SaaS launch bundle](public-launch/README.md) | Implemented public site, isolated Acacia demo, durable enquiries, staff queue, Linux VPS release and acceptance |
| [SaaS product and platform specification](SAAS.md) | First-party access, onboarding, workspace grants, subscriptions, commercial assumptions, admin, support and offboarding |
| [Architecture and source guide](ARCHITECTURE.md) | Runtime boundaries, request flow, module map, deployment and target architecture |
| [Data and finance model](DATA_AND_FINANCE.md) | Migrations, stored records, evidence, finance rules, scope and cutover controls |
| [API reference](API.md) and [working OpenAPI contract](api/openapi.json) | Methods, versioned commands, request fields, status codes and response projections |
| [Verification and release](VERIFICATION_AND_RELEASE.md) | Reproduced results, test coverage, recovery, release criteria and outstanding validation |
| [AGENTS.md](../AGENTS.md) and [Codex playbook](CODEX_DEVELOPER_PLAYBOOK.md) | Repository instructions, implementation order, task briefs and acceptance criteria |

## Operator references

| Guide | Job |
| --- | --- |
| [Operator guide](OPERATOR_GUIDE.md) | Set up properties and reviewers, reconcile, resolve common blockers and operate the workspace |
| [Acacia Court fixtures](fixtures/README.md) | Rehearse the agency and owner-managed cases against canonical CSVs with expected balances |
| [Month rollover](ROLLOVER.md) | Trace openings, liabilities, late payout confirmation and prior-period evidence |
| [Help system](HELP_SYSTEM.md) | Maintain guides, orientation, tours, progress, procedures and file search |
| [Engineering and release guide](IMPLEMENTATION.md) | Read the original v0.6 implementation notes, local/hosted setup and operational commands |
| [Workflow coverage](WORKFLOW_COVERAGE.md) | Match workflows restored from the early design demo to their v0.6 entry points |

## Product history

The [reference files](reference/README.md) preserve the earlier product and SaaS blueprint, the complete v0.2 handoff and the original interactive design demo. The [design reference](design-reference/README.md) includes the original research, UX workflows and proposed API. Use this edition’s product, component and API references for v0.6 behavior.
