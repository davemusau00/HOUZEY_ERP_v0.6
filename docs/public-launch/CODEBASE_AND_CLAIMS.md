# Codebase boundaries and public claims

## Existing system and new public entry points

The v0.6 workspace is a React client served by a shared server dispatcher. Its `/` route immediately requests a signed-in session. It uses root query routes such as `/?book={id}&section=close`, both `/api/v1` and `/api/pilot` API prefixes, a hosted identity header, and a bound D1 database. Its `/demo` route redirects to the workspace. The compiled Worker embeds the static client from `dist/`.

The acquisition website builds into `dist-public/` as real HTML pages and same-origin static resources. The interactive demo builds into `dist-demo/client/`. Its session gateway calls the same `apiRequest` handlers against an isolated database and server-selected synthetic role. It has no connection to hosted D1 or the private identity header. The public enquiry store is a third, independent SQLite authority. `acquisition/preview.mjs` gives the same-origin browser public hostname and proxies only the exact public enquiry endpoints.

The demo requires a root origin because existing HOUZEY views use `/` query routes, API paths and original-evidence links. Production therefore gives the public pages and working demo different HTTPS hostnames. A visitor enters through `/demo?scenario=...` on the public site and follows its server-configured link to the demo host.

## What can be claimed today

| Public wording | Source evidence | Qualification |
|---|---|---|
| Rent bill prepared from a property register | Rent-roll and issue commands, `BookView` rent section and Acacia B04 record | The example uses fictional data and an explicit monthly period. |
| Bank and PayBill statements reconciled | Source parser, settlement proof, account ties and exact evidence reads | Statements provide evidence. No automatic payment initiation or provider feed is claimed. |
| KSh 24,000 protected at the June agency cutoff | Acacia fixture control, approved close and reviewer projection | Includes the KSh 20,000 deposit, KSh 1,400 utility and KSh 2,600 tenant credit. |
| KSh 16,400 owner payable at the June cutoff | Agency close and owner/delegate statement projection | The KSh 16,400 debit is verified separately on 3 July in the owner-portal scenario. |
| KSh 18,000 owner-managed cleared rental cash after holds and repair | The distinct owner-operated fixture and close calculation | This is a separate owner-managed case, not an agency result. |
| Role-scoped tenant, owner, delegate and caretaker views | Server checks plus the nine-role rehearsal | Public demo actors are synthetic and scenario scoped. |
| Repair handoff and tenant-visible notice | Operations commands, property and tenancy scope, role rehearsal | Portal notification is an in-product delivery. External SMS and email are not claimed. |

In the packaged local rehearsal, the tenant saw a KSh 21,400 bill, zero due, KSh 20,000 held deposit and KSh 2,600 held credit. A direct tenant request for the reviewer’s book returned 404. The generated owner statement ID was `OS-ACACIA-202606`. The fixture guide’s `OS-2606-0042` is illustrative and should not be shown as a generated document ID.

## Public page rules

- Public product statements and scenario results derive from `acquisition/site/content.mjs`, `pages.mjs`, the fixture controls and generated demo manifest.
- The numeric prices in `docs/SAAS.md` are a working proposal. `/pricing` explains a quote without publishing that proposal.
- Product integration copy describes supplied statement evidence. It must not imply an M-PESA, banking, email or SMS adapter exists.
- The local sample tenant instructions contain explicit fictional wording. Demo financial commands only accept the allowlisted Acacia fixture records and approved values.
- Changelog and status pages must describe the public release and current observations, not imply the private v0.6 artifact is a public hosted service.
- Capture files and `acquisition/site/assets/captures/provenance.json` record source build, workflow, actor, period, route, viewport and explanatory caption. Verify the source and generated IDs after any fixture change.

## Verification record

On 2 December 2026, `npm run verify` passed all 24 v0.6 tests, the production client and Worker builds, and the compiled HTTP smoke checks. The Windows asset-path normalization fix allows the packaged Worker to serve its generated files under this checkout's Windows runtime.

`npm run verify:acquisition` built 36 static pages, the demo client and nine fixture databases, then passed all nine acquisition tests. A fresh loopback browser session checked the five-view workspace preview, keyboard tabs, scroll reveals, reduced-motion behavior, 320 px and 390 px layouts, mobile navigation and enquiry receipt recovery. Direct demo entry now starts at its scenario guide. It then completed the agency close as two separate roles: operator preparation, reviewer approval and reviewer confirmation of the 3 July KSh 16,400 debit. The four saved scenario checkpoints all displayed as confirmed and the browser reported no page errors. The current run record and production gates are in [Verification and release](../VERIFICATION_AND_RELEASE.md) and the [VPS guide](VPS_RELEASE_AND_ACCEPTANCE.md). A synthetic .example production build also confirmed indexable metadata, sitemap generation, matching fixture release version and a clean 308-entry archive without local state or environment files. The temporary release files were removed and preview artifacts restored. No VPS or external host was available for live acceptance.