# Linux VPS deployment and acceptance

## Host layout and service boundaries

Use three distinct HTTPS hostnames for public pages, interactive demo and sales staff. The public site is an unprivileged Nginx static root. Nginx sends the two demo and acquisition requests to loopback Node services. The existing authenticated ERP remains on its configured private hosting deployment and keeps its existing database and identity binding.

Suggested host paths:

| Path | Owner | Purpose |
|---|---|---|
| `/opt/houzey-acquisition/releases/<release>/` | root:read-only shared group | Immutable source and built release. |
| `/opt/houzey-acquisition/current` | release symlink | Selected, verified release for Node processes. |
| `/var/lib/houzey-acquisition/demo/` | `houzey-demo` | Visitor/session registry and disposable scenario copies. |
| `/var/lib/houzey-acquisition/intake/` | `houzey-intake` | Durable enquiries, assignments and audit events. |
| `/var/lib/houzey-acquisition/status/` | `houzey-status` | Atomic public service observation document. |
| `/etc/houzey-acquisition/` | root, service-readable individual files | Runtime origins, approved notice and retention, policy config, staff credential file and private-network CIDR. |

Create service users `houzey-demo`, `houzey-intake` and `houzey-status` without interactive login. Give each only its own writable state directory. Keep the package, configs, real lead DB, private credentials and backups outside publicly served files.

The demo templates ship in the immutable release at `dist-demo/seeds`. Demo copies and its session registry persist in `/var/lib` and use the configured version. Enquiries use a separate SQLite file. A release update leaves the lead store in place. The intake database migrations are additive. Back it up consistently and rehearse restore before upgrades.

## Build the candidate

Run the v0.6 and acquisition checks in the implementation checkout.

```sh
npm ci
npm run verify
npm run verify:acquisition
```

Build the public artifact with production values through the release environment and reviewed policies. Set `HOUZEY_PUBLIC_RELEASE`, `HOUZEY_ACQUISITION_RELEASE` and `HOUZEY_DEMO_SEED_VERSION` to the same release identifier. Build demo assets and nine scenario templates. Package only after checks pass.

```sh
npm run build:public
npm run build:demo
HOUZEY_ACQUISITION_RELEASE=0.7.0 npm run package:acquisition
```

`package:acquisition` writes a `.tar.gz` and adjacent SHA-256 file. The archive includes the source modules required by the Node service, public HTML, demo client assets and validated Acacia templates. It excludes personal application data, `.env` files and credential stores.

Copy the archive to a new release directory and check its digest. Install the supported Node runtime if missing. Runtime launch does not require Vite or test dependencies because the browser bundles and demo databases are included.

## Configure process environments

`demo.env` sets `HOUZEY_DEMO_ORIGIN`, `HOUZEY_PUBLIC_ORIGIN`, `HOUZEY_DEMO_PORT=8801`, `HOUZEY_DEMO_STATE=/var/lib/houzey-acquisition/demo`, `HOUZEY_DEMO_TEMPLATES=/opt/houzey-acquisition/current/dist-demo/seeds`, and `HOUZEY_DEMO_CLIENT=/opt/houzey-acquisition/current/dist-demo/client`.

`intake.env` sets `HOUZEY_INTAKE_MODE=both`, exact public and staff HTTPS origins, `HOUZEY_INTAKE_PORT=8803`, `HOUZEY_STAFF_PORT=8802`, the absolute `HOUZEY_LEADS_DB`, approved notice version, approved retention duration and `HOUZEY_STAFF_AUTH_FILE`.

`status.env` sets the public and demo origins and `HOUZEY_STATUS_DIRECTORY=/var/lib/houzey-acquisition/status`. Create the status folder before activating its service timer.

Read every env file as the target service account before starting the units. Do not place passwords or private credentials in process command arguments.

## Nginx and TLS

Set `HOUZEY_PUBLIC_ORIGIN`, `HOUZEY_DEMO_ORIGIN`, `HOUZEY_STAFF_ORIGIN` and `HOUZEY_STAFF_NETWORK` in the deployment shell, then render the Nginx include.

```sh
node acquisition/deploy/nginx.mjs > /etc/nginx/conf.d/houzey-acquisition.conf
nginx -t
```

The template emits distinct virtual hosts, HTTPS listeners, HTTP redirects, public static routing, allowlisted demo/API reverse proxies, public lead rate limits, staff network restriction and log fields that omit query parameters. It clears the hosted ERP identity headers before proxying. It overwrites the demo forwarded-client header from Nginx’s `$remote_addr`.

Obtain certificates for all three named hosts through the chosen certificate authority before activating TLS listeners. If there is a trusted proxy in front of Nginx, configure accepted proxy addresses and the canonical client IP before applying rate limits or staff network rules. Never trust a client-supplied forwarded identity or address.

Install and enable `houzey-acquisition-demo.service`, `houzey-acquisition-intake.service`, and the `houzey-acquisition-status.timer`. Validate each unit’s `User`, environment file, working directory and `ReadWritePaths`. Keep Nginx as the only internet-facing component for these services.

## Release and rollback

1. Copy the build into a new immutable release directory and verify SHA-256 before extracting.
2. Run `node acquisition/demo/seed.mjs` during candidate build or verify the shipped fixture manifest and hashes. Confirm the supported Node version can open the demo SQLite files.
3. Test migrations against a copy of the live lead database. Back it up using a consistent SQLite method and restore it to a separate directory. Compare a case reference, staff assignment, version and audit history.
4. Point `current` at the candidate, restart demo and intake, check `/live` and `/ready`, then test host routing, static pages, session start, reset and local staff access from the permitted network.
5. Check the public enquiry flow from the public hostname, recover the same reference after a dropped response and find that record in the staff queue. Keep one staging request clearly marked and purge it by the approved retention process.
6. Run the status observation once and confirm the public page displays a recent EAT timestamp. Wait through one complete timer interval and confirm refreshed checks.
7. After acceptance, switch the static root and `current` symlink to the approved candidate, restart services, verify the exact host again and record release ID plus observations.

For code rollback, switch static files and `current` to the previous immutable release. Preserve the current enquiry database. Keep additive lead migrations when the previous app can still read them. If schema compatibility is uncertain, restore to a separate database, compare records and coordinate a planned switch. Do not replace active enquiry data with an old release backup to roll back the code.

## Acceptance checklist

| Area | Expected evidence |
|---|---|
| Public host | HTTP redirects to HTTPS, expected landing HTML is present without JavaScript, no staging `noindex`, unique page metadata, brand, responsive assets and proper direct-route status. |
| Route handling | Each rendered page returns 200, unknown URL returns 404, and demo scenario parameters reach the intended demo scenario. `/api/` outside `/api/public/v1/` returns 404 on the public host. |
| Enquiry | Invalid field, cross-origin, changed retry body and stale notice produce clear feedback. Identical retry and receipt recovery return one reference. No private contact appears in the visitor receipt or routine access log. |
| Demo | All eight guided scenarios, nine roles, role switch, visitor isolation, cross-role scope, statement downloads, reset, expiry and stale requests behave as configured. |
| Staff queue | Private network and named staff auth both apply. Claim, reassign, contact, qualification, onboarding handoff and close are attributed and version checked. |
| Mobile and accessibility | 320px to 390px layouts, 200% zoom, keyboard focus, field errors, screen-reader status, sufficient contrast, reduced motion and slow connection behavior are checked. |
| Operations | Service identities, file permissions, migrations, backup restore, purge, session cleanup, status freshness and rollback are rehearsed. |

Record build commit, Node version, fixture release, test results, migration version, staging hostname, tested roles and any outstanding configuration. Public launch is complete only after the business owner supplies the real policy and identity inputs, and release evidence is dated against the actual public hosts.
