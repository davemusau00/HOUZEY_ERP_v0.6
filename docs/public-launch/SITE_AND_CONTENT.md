# Public pages and content

## Homepage narrative

The homepage explains HOUZEY as property management software for Kenyan rentals. It leads with **Manage rentals. Track rent. See the full month.** and an interactive HOUZEY workspace preview. “Explore the demo” and “Book a walkthrough” are parallel actions. Directly below the hero, equally prominent cards route owners managing their own properties and agencies managing homes for owners to their own pages. All screen data is clearly fictional.

The following sequence gives the visitor one concrete month and the relevant follow-up.

1. **Property and tenancy records.** Identify B04, its current term, monthly rent, fixed utility and payment reference.
2. **Rent bills.** Review the KSh 21,400 June bill.
3. **Check bank and PayBill statements.** Follow the KSh 18,000 and KSh 6,000 payments, the zero balance and KSh 2,600 held for the tenant.
4. **Reviewed month-end statement.** Read KSh 40,400 in the bank, KSh 24,000 set aside and KSh 16,400 due to the owner at the 30 June cutoff.

The owner-managed path uses its own Acacia fixture. It shows KSh 42,000 in June bank cash, KSh 24,000 set aside and KSh 18,000 available after the KSh 2,000 repair. The actual owner payment is dated 3 July and has separate evidence. This is a separate owner-managed result, not the agency statement.

## Language choices

- Use everyday terms in headings and first explanations: “statement check” for the visitor-facing action of matching statement entries to rent payments, “rent records” for a rent roll, and “amount due to the owner” for owner payable.
- Explain money held back with its purpose, such as tenant deposits, utility charges or an extra tenant payment. Retain the exact figures and accounting distinctions in the Acacia example.
- Keep “bank and M-PESA PayBill statements” as source descriptions. Do not imply automatic bank feeds, payment initiation, or SMS and email integrations.
- Keep “owner-operator” only where needed for route, role or stored enquiry values. Public labels say “owners who manage their own properties” or “I manage my own properties.”
- Keep quote-led pricing. Describe the unit count and setup factors without publishing draft rates from the internal SaaS proposal.

## Route inventory

The build currently emits 36 static entry routes. Each route has its own title, description, metadata and server-rendered body. `dist-public/routes.txt` records the build route list.

| Route family | Visitor task |
|---|---|
| `/` | Understand the product and open the demo or walkthrough. |
| `/product`, `/product/{capability}` | Evaluate rent billing, reconciliation, owner accounting, portfolio reports, repairs, team communication and portals. |
| `/for/agencies`, `/for/owner-operators` | Follow the agency or owner-managed workflow and its correct finance result. |
| `/pricing` | Request a scoped quote without an unapproved numerical rate. |
| `/demo`, `/demo/explore` | Choose one of eight guided workflows or explore the nine synthetic roles. |
| `/book-a-walkthrough`, `/pilot`, `/request-received` | Submit a saved request, recover its acknowledgement, and return to the next action. |
| `/resources`, `/resources/{slug}` | Download the blank rent-roll CSV, read the Acacia month, and prepare a first property. |
| `/help`, `/help/{slug}` | Resolve an existing portal-access question and understand the sample statement. |
| `/contact`, `/status`, `/changelog` | Reach the configured contact and see dated release or service information. Missing or stale status observations display Unknown. |
| `/privacy`, `/terms`, `/security`, `/data-processing` | Read the versioned, effective-date policy supplied by the business owner. |
| `/404`, `/maintenance` | Receive a useful recovery route. Unknown paths return HTTP 404. |

The sign-in link appears only when the verified private application URL is configured. Self-service signup and billing remain in later SaaS work.

## Build and indexing

`node acquisition/site/build.mjs` requires no web framework at runtime. It copies the original logo and captured Acacia screens, self-hosts licensed fonts, hashes CSS and JavaScript, emits direct HTML files, and writes `404.html`.

Preview emits `robots.txt` with `Disallow: /`, no canonical declarations and `noindex, nofollow` page metadata. Production requires distinct public, demo and private origins plus the reviewed legal and policy inputs. It emits an allowlist and sitemap based on built public routes. The acknowledgement and maintenance pages remain noindex.

Static output includes the unmodified fictional rent-roll input as `assets/rent-roll-template.csv`. It holds no personal tenant data. Public pages do not include property-file uploads.

## Design and accessibility

- The site shell is usable without JavaScript. The guided page links remain ordinary anchors. The demo itself uses client scripts and returns through the public host.
- Keep body text at the browser default 16px or larger, regular form labels at 14px or larger, visible keyboard focus, skip link and semantic headings. The homepage preview tabs use the tablist pattern with arrow, Home and End keyboard controls.
- Forms connect errors to the affected control and announce progress and receipt state. Check the menu, links, input order and target size at phone width and with a keyboard.
- Cards lift subtly on hover and sections reveal as they enter the viewport. Both respect `prefers-reduced-motion`; scroll, hover and focus states remain usable without a pointer.
- Captured screens have explanatory alternatives in the rendered markup. Capture the tenant portal at a real mobile viewport.

## Production content inputs

Before production, set the canonical public and demo origins and private application URL. Supply the real legal entity, staffed sales contact, privacy contact, notice version, approved retention duration and JSON file with effective-dated policy sections. Copy in reviewed wording. The build rejects a missing production value or a policy without a dated section.

Example production build variables belong in the service environment or an operator’s process, not source control.

```sh
export HOUZEY_PUBLIC_STAGE=production
export HOUZEY_PUBLIC_ORIGIN=https://www.example-domain.ke
export HOUZEY_DEMO_ORIGIN=https://demo.example-domain.ke
export HOUZEY_PRIVATE_APP_URL=https://app.example-domain.ke
export HOUZEY_PUBLIC_LEGAL_ENTITY='Approved legal entity'
export HOUZEY_PUBLIC_CONTACT='staffed@example-domain.ke'
export HOUZEY_PUBLIC_PRIVACY_CONTACT='privacy@example-domain.ke'
export HOUZEY_PUBLIC_NOTICE_VERSION='approved-notice-version'
export HOUZEY_PUBLIC_LEAD_RETENTION_DAYS='180'
export HOUZEY_PUBLIC_POLICIES_FILE='/secure/release/policies.json'
export HOUZEY_PUBLIC_RELEASE='approved-release-id'
export HOUZEY_DEMO_SEED_VERSION="$HOUZEY_PUBLIC_RELEASE"
npm run build:public
npm run build:demo
HOUZEY_ACQUISITION_RELEASE="$HOUZEY_PUBLIC_RELEASE" npm run package:acquisition
```

Use real values when building the release. This example does not provide legal wording or approve retention.

- Check text contrast against WCAG 2.2 AA, reduced-motion behavior, zoom to 200%, narrow viewport at 320px and low-bandwidth static imagery.
