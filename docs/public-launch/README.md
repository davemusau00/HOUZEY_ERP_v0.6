# HOUZEY public SaaS launch

This package implements the public acquisition layer alongside the v0.6 private property workspace. It includes a server-rendered English website, a fictional interactive Acacia workspace, durable quote and walkthrough requests, a named-user sales queue, and Linux VPS deployment files.

The approved commercial posture is quote-led. Numerical SaaS prices remain unpublished. The public pages use only the supplied fictional Acacia records and verified v0.6 behavior. They do not claim automated bank or M-PESA feeds, live SMS/email, subscription billing, or customer results.

## Start locally

Use Node.js 22.13 or newer.

```sh
npm ci
npm run verify
npm run verify:acquisition
npm run preview:acquisition
```

Open `http://127.0.0.1:8800`. The public site runs on port 8800, the Acacia demo on 8801, the local staff queue on 8802 when explicitly enabled, and the public enquiry listener on 8803. Local preview stores enquiries and demo sessions under `.houzey-acquisition/preview`. The demo database can be discarded. Use synthetic contact details in the local form. Preview refuses to render draft production policy pages as final policy copy.

To turn on the local named-user staff queue, supply an explicit `HOUZEY_LOCAL_STAFF_PASSWORD` with at least 16 characters when starting the preview. The local account is `local-sales`. The preview service remains bound to loopback. Production uses the provisioned named staff file instead.

## Production release

Read [site and content](SITE_AND_CONTENT.md), [demo scenarios](DEMO_SCENARIOS.md), [enquiry and staff workflow](ENQUIRIES_AND_SALES.md), and [VPS release](VPS_RELEASE_AND_ACCEPTANCE.md) before a public launch. Configure the real public, demo and private application hostnames, approved policy text and effective dates, legal entity and contacts, enquiry notice version and retention, staff directory, private staff network, TLS certificates and persistent storage. Production build validation intentionally fails when required identity and policy inputs are missing.

Build and check with `npm run verify:acquisition`. Build the private ERP with `npm run verify`. Package with an explicit release name using `npm run package:acquisition`. The resulting `.tar.gz` and `.sha256` file contain built website and demo assets, versioned fictional demo databases, acquisition services, the ERP's shared domain runtime and necessary source fixtures. No production database, credentials, or `.env` file belongs in the package.

The source checkout does not specify a production domain, legal entity, staffed contact, approved policies, or VPS credentials. These values are release inputs. Local implementation and acceptance do not establish a live deployment.

## Source guide

| Area | Source |
|---|---|
| Static pages and build checks | `acquisition/site/` |
| Isolated demo, session lifecycle and Acacia database templates | `acquisition/demo/` |
| Durable visitor requests and staff queue | `acquisition/intake/` |
| Preview, deployment, status monitor and package | `acquisition/` |
| Public launch instructions and recorded evidence | `docs/public-launch/` |

The existing [public experience specification](../PUBLIC_SITE_AND_DEMO.md) and [SaaS specification](../SAAS.md) remain the product source references. This package records the implementation behavior and the new release controls.
