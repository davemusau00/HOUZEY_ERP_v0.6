# HOUZEY public site and interactive demo

**Product specification · Planned surfaces**

The public experience explains how a Kenyan property team collects rent, reconciles its accounts and closes the month. A prospect should be able to try a relevant workflow, learn what onboarding requires, then request a walkthrough or begin setup. The v0.6 private workspace supplies source screens and the Acacia rehearsal supplies the data for examples.

## Public routes

| Proposed route | Visitor job | Components and interaction |
| --- | --- | --- |
| `/` | Understand the product and choose a next action | Header, audience link, short proposition, example property/book, **Try the demo**, **Book a walkthrough**, pricing and footer. |
| `/product`, `/product/{capability}` | Evaluate rent billing, bank and M-PESA reconciliation, owner reporting, repairs, messaging and portals | Capability summary, real screen example, process steps, relevant demo deep link and explanation of expected setup. |
| `/for/agencies` | Evaluate a multi-property agency workflow | Bill-to-statement walkthrough, independent reviewer, management fees, owner visibility, migration and quote CTA. |
| `/for/owner-operators` | Understand owner-managed cash and holds | First property, receipt and cash tie, repair and protected balance example, request setup. |
| `/pricing` | Estimate cost and understand the unit count | Plan summary, unit estimate, setup and ongoing lines, owner-operator enquiry, approved pricing notes, FAQ and quote form. See [SaaS](SAAS.md#pricing-and-usage). |
| `/demo`, `/demo/explore` | Try a scenario or jump into a synthetic app view | Scenario picker, role indicator, workflow steps, empty/blocked/success examples, reset and exit. |
| `/book-a-walkthrough`, `/pilot`, `/request-received` | Request help or a pilot and see what happens next | Verified form, field errors and pending state, confirmation reference, next step and resume. |
| `/resources`, `/resources/{slug}`, `/help`, `/help/{slug}` | Learn about CSV preparation, migration, sign-in and workflows | Searchable guides, version dates, template downloads and links to access help. |
| `/contact`, `/status`, `/changelog` | Get support and understand release or service state | Owner contact, status timeline, release and feature availability. |
| `/privacy`, `/terms`, `/security`, `/data-processing` | Find published policies, service expectations and contacts | Versioned page template, effective date, approved scope and contact. |
| `/sign-in`, `/sign-up` | Enter a staff account, accept an invite or start workspace setup | Routes from the [SaaS access specification](SAAS.md#identity-and-onboarding), including links to portal recovery. |

A landing page should lead with **Collect rent. Reconcile cash. Close the month.** Use the BookView reconciliation or approved close at desktop width and a readable tenant balance example on narrow screens. Show four steps with real source screens for the unit register, rent issue, account reconciliation and close. Follow with agency and owner-managed paths, an Acacia statement example, what customers prepare before onboarding, pricing assumptions when approved, and one closing action. Use the product’s forest green, warm neutrals, Instrument Serif and DM Sans. Provide text alternatives and static frames. Capture the screen only with synthetic records and include a build/scenario reference in its asset metadata.

## Walkthrough and lead flow

1. Visitors pick a scenario or send an enquiry. Collect name, work contact, agency or owner-managed role, unit band, current process, goals and necessary consent. Ask for portfolio files through an authorised onboarding channel.
2. Show browser validation, submission progress and an acknowledgement reference. Keep the same request key during a retry. Acknowledgement can remain available even if an optional confirmation message needs retry.
3. Sales opens the case with context and assigns an owner. Qualification gives the requester a next action. Approved leads move to a quote or assisted pilot case.
4. Onboarding verifies the operator, required property sources, access, posting cutoff and expected first report. Workspace provisioning follows the [activation flow](SAAS.md#identity-and-onboarding).

## Guided scenarios

Build guided and free-explore modes from isolated synthetic data. A scenario starts at an explicit version, offers a short job, exposes a defined alternate path and reports completion from the demo state. Free explore offers all nine rehearsal roles and shows suitable navigation for the role. The earlier v0.2 design preview can inform transitions and layout. Use v0.6 screens and projections for current capability claims.

| Proposed demo entry | Seed and screen source | Interaction and end state |
| --- | --- | --- |
| `?scenario=agency-close` | June Acacia agency book, Reconciliation and Approved close | Inspect both rail ties and a protected cash breakdown, review as the distinct reviewer and see KSh 16,400 owner payable. Follow the verified July debit. |
| `?scenario=owner-close` | June owner-managed fixtures and BookView | Open the month, stage both rails and approve a close with KSh 18,000 available. Check the successor’s approved basis. |
| `?scenario=reviewer` | Work queue plus agency book and ProcedurePanel | Open the exact staged rent roll/close. Inspect sources and previous state. Approve or return where applicable, then see the next task. |
| `?scenario=tenant` | Tenant Balance, History and Help | Follow the KSh 21,400 bill, KSh 18,000 first receipt and KSh 6,000 second receipt with KSh 2,600 held credit. Open a receipt or submit a fictional missing-payment case. |
| `?scenario=owner-portal` | Portal Overview, Statements and Activity | Explain cutoff, costs, fees, protected funds, amount payable and external confirmation through a seeded eligible payout record. |
| `?scenario=portfolio` | Today, report tabs and Documents | Filter by property and reporting month, activate a report mark or record and inspect the supporting book or original view. |
| `?scenario=repair` | Tenant Help, Repairs, caretaker portal | Tenant submits a repair, operator assigns it, caretaker completes work and manager closes it with a tenant-visible update. |
| `?scenario=team` | Work queue, Inbox and bell, tenant History | Open a role-specific alert, reply in a property thread, read it from the recipient view and deliver a separate portal notice. |
| `/demo/explore` | v0.6 component and model shapes with archived demo navigation patterns | Change role and property/period, open known seeded records, reset the synthetic session and resume a guided scenario. |

## Boundaries and acceptance

- Give the demo its own origin or isolated runtime, dataset and synthetic identity model. Scope all state changes and resets to the individual demo session. Restrict external channels to simulated responses.
- Reuse finance calculations, screen components and shape-compatible services with explicit scenario data. Put demo role selection and reset controls only in the demo shell.
- Verify the public landing, demo, pricing and lead flow at desktop and narrow phone widths with keyboard access and low bandwidth. Show an accessible explanation on any chart, capture or preview.
- Support restart, safe retry and expired session recovery. Seed IDs, major amounts and finish states should match the named scenario. Keep versions in asset and scenario metadata so marketing can cite the right release.
- Check tenancy, agency reviewer and owner-portal scope in each role demo. Ensure fictional payment instructions cannot direct funds to a live account.
- Confirm consent, rate handling, duplicate leads and acknowledgement recovery before publishing an intake form. Use approved commercial copy and only cite verified client outcomes and supported integrations.

The [original route and workflow inventory](reference/HOUZEY_ERP_Product_and_SaaS_Blueprint.md) adds full public information architecture and early scenario links. The [verification guide](VERIFICATION_AND_RELEASE.md) records how the local v0.6 rehearsal was exercised.
