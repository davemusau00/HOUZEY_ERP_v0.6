# HOUZEY verification and release

**v0.6.0 documentation and source handoff · 29 November 2026**

The package starts from the v0.6 source export corresponding to checkout `8845713f72e3583495a4176fca8691702c5e8fd7`. The app source, build output, lockfile, assets, migrations and existing tests come from that release. This handoff adds an indexed documentation set, current API contract and Codex instructions. It also includes the earlier product blueprint and complete v0.2 reference archive.

## What passed

| Check | Observed result |
| --- | --- |
| Source and dependency baseline | All tracked checkout files matched the original v0.6 source export before the handoff. Dependencies installed from the lockfile. |
| `npm run verify` on Node.js 24.22.3 | 24 tests passed, Vite client and Worker built, compiled smoke passed for assets, readiness, identity boundary, property setup, separate reviewer, issued register, queue and API alias. Rebuilt compiled files matched the original export byte for byte. |
| Compiled Acacia HTTP rehearsal | All nine signed-in role listeners served the packaged app and identified the correct fixture accounts. Verified approved June figures, restricted tenant book access, both owner projections, assigned field unit, tenant-visible repair update without internal text, portal delivery and alert, team reply/read and a selected July report. |
| Working OpenAPI contract | One successful example for every documented HTTP method/path, including health, matched its response and applicable request schema. The command lists match the 16 book actions and 26 property operations in source. |
| Package integrity | Archive extraction and checksums verify the included tree. The packaged current runner starts with Node and included files, and the earlier archive serves its `/demo` entry from its own runner. |

The 24 existing tests are organised as follows.

| Test file | Cases | Coverage |
| --- | --- | --- |
| [finance.test.mjs](../tests/finance.test.mjs) | 14 | Both Acacia modes, source recovery, invalid and duplicate input, concurrent revisions, same-origin writes, direct bank rent, test upgrade and learning, procedure review, current search and evidence, rollover, arrears, fees, reused references, late payable and confirmed debit. |
| [operations.test.mjs](../tests/operations.test.mjs) | 6 | Effective lease dates and draft archive, repairs/messages/notices across restart, scoped portal/report documents, agency expense separation, transcriptions/credits/refunds and previous receipt reversal. |
| [workspace.test.mjs](../tests/workspace.test.mjs) | 4 | Durable versioned setup and first book, scoped filed register and finance queue, independent legacy lineages, common runtime and legacy demo redirect. |

The package checks use compiled runtime requests over loopback HTTP. Hosted D1, hosted signed-in browser journeys, live provider delivery, real-client pilot data and physical printing need validation in their intended environments. Browser rendering, keyboard navigation and narrow-screen interaction also belong in the release checks below.

## Reproduce

```sh
npm ci
npm run verify
npm run rehearse
```

Use a supported Node.js runtime. The [quick start](../README.md#start-the-packaged-build) also works with the included build. The seeded rehearsal emits nine addresses and discards changes on stop. For explicit agency- and owner-managed controls use the [June and July fixture walkthrough](fixtures/README.md). The totals in the [data guide](DATA_AND_FINANCE.md#acacia-reconciliation-control) remain the acceptance basis.

### Manual checks for a pilot release

| Screen/operation | Completion evidence |
| --- | --- |
| First use | Open the app with the intended hosted accounts. Confirm correct identity, eligible scopes and safe onboarding. Use one operator and a distinct agency reviewer. |
| Property setup and authorisation | Add an owner-managed and agency property. Verify normal entry paths, register and account aliases. Grant and revoke test staff, tenant, owner and caretaker. Check scoped API, search, evidence and prior links after revocation. |
| Finance happy path | Stage rent and both rails, resolve settlement, compare held cash, approve through the right actor, print statement and export balanced journal. Reconcile July payout once and check original June digest. |
| Declined and uncertain states | Cover stale version, duplicate action, mismatched source, unavailable attachment and connectivity loss. Verify a clear blocker/recovery and one accepted result. |
| Notifications and internal communications | Cross-role repair assignment, tenant-visible updates, payment decision and team replies persist. Deliver a portal notice and retry a failed attempt after grant correction. Verify in-app recipient and read state. |
| Reports and evidence | Choose a property/month, compare visual values to table and CSV, drill into the authorised record, confirm exact original file retrieval. |
| Browser and operations | Test keyboard/focus, Escape and Back, mobile layout, language, PDF/80 mm output on the intended browser and physical driver, field reconnect and draft expiry. |
| Hosted D1 and release readiness | Apply the migration in test hosting, confirm `/ready`, rehearse restoration and rollout, then compare a representative approved output under actual signed-in allowed roles. |

## Release, upgrade and restore

1. Record source commit, tested runtime, fixture, targeted workflows and deployment configuration. Choose an isolated staging environment and protect real data and access by scope.
2. For upgrades, take a provider-supported D1 snapshot or a consistent SQLite backup. For file copies, stop the local app before copying. If using a live backup method, include SQLite’s required write-ahead state through that method. Keep evidence and migration journal with the backup plan.
3. Run the recorded tests and fixture controls against an empty database and a restored upgrade copy. Each migration has a forward journal entry. Local migrations use SQLite `user_version` in a transaction. D1 migration/application belongs to the hosting deployment.
4. Deploy to the intended private Site with the correct authenticated boundary and `DB` binding. Check `/live`, `/ready`, site entry and the scoped end-to-end workflow. Review close outliers and assignment errors through authorised checks.
5. To recover, restore into a separate place first. Compare revision, counts, cash and held balances, journal and original evidence hashes. If rolling back app code, preserve additive migrations and approved events. Resolve data movement with an authorised reconciliation and posting cutoff before resuming live writes.

## Gates for planned features

| Scope | Required before general availability |
| --- | --- |
| Native SaaS identity | Invite, recovery, multi-workspace switch, revocation, historical access and independent reviewer acceptance. |
| Live migration | Certified openings, old/new scope and aliases, exact balances and originals, restore rehearsal, approved exclusive posting cutoff. |
| Public site and demo | Approved scope and pricing copy, synthetic-session isolation, reset/workflow correctness, accessible support, lead intake recovery and consent. |
| Provider integrations | Verified sandbox event, signature/replay handling, event correlation, retries and reconciliation. Confirm receipt and payout states from evidence. |
| SaaS billing | Reproducible usage and invoice, verified charge and refund, entitlement recovery, grace and cancellation, scoped platform access audit. |
| Pilot operations | Confirm real-source case and verified workflows in both operating modes where applicable, plus operator signoff and measured performance for the agreed property volume. |

## Public SaaS acquisition launch candidate

The acquisition bundle is an implemented, locally reproducible launch candidate; it is not a live public service. Its release-specific routes, copy, limitations, demo scenarios, lead workflow and host configuration are documented in the [public launch handoff](public-launch/README.md). The operational release gates and required owner inputs are in the [VPS release guide](public-launch/VPS_RELEASE_AND_ACCEPTANCE.md).

| Check | Current evidence |
| --- | --- |
| 2 December 2026 homepage copy and layout refresh | Homepage now presents equal owner-managed and agency paths below the hero, uses plain language for payment and statement terms, and keeps demo and walkthrough actions side by side. Owner and agency pages retain their separate Acacia outcomes. `npm run verify:acquisition` passed all nine checks; `npm run verify` passed all 24 tests, build and HTTP smoke. Local Chrome checks at 320 px and 390 px found no horizontal page overflow; the five preview tabs wrap within their cards. No production deployment was made. |
| `npm run verify:acquisition` | Builds 36 server-rendered pages and the isolated demo client, creates nine versioned Acacia scenario databases, and runs nine checks across public pages, demo isolation, lead intake and the public status headline probe. |
| `npm run verify` | The v0.6 baseline tests, Vite build, compiled Worker build and HTTP smoke pass. The asset packer normalizes Windows path separators so compiled static asset routes work on Windows and Linux. |
| Browser review | Local Playwright review covered the interactive five-view preview and keyboard tabs, scroll reveals, reduced-motion preference, 320/390 px pages without horizontal overflow, walkthrough receipt recovery and the full two-role sample close. Direct demo entry opens on its guide; all four payout checkpoints save without browser errors. |
| Release packaging | A synthetic `.example` production build emitted indexable metadata and sitemap, versioned all nine demo templates consistently, and produced a 308-entry tarball containing the site and fixtures without `.env` or local state. The temporary archive and policy file were removed and the preview artifacts rebuilt. |
| Hosted release | Not yet verified. The owner must configure the production hostname, legal identity and approved policies, real contact details, staff VPN/network and named staff accounts; then rehearse the supplied Linux VPS procedure and record checks against the exact public hosts. |

For a local review, run `npm run preview:acquisition` after the acquisition build. It binds only to loopback. Local state lives under `.houzey-acquisition/` and `.houzey-demo/` and must not be copied into a release. Package a hosted candidate only after production configuration and acceptance inputs are available; `package:acquisition` rejects the preview build and mismatched release identifiers.

SHA-256 checksums for this package tree are in [SHA256SUMS.txt](../SHA256SUMS.txt). On Linux, run `sha256sum -c SHA256SUMS.txt` from the extracted project root.
