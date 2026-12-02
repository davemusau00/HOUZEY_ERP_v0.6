# HOUZEY ERP v0.6 API

The [OpenAPI contract](api/openapi.json) covers the working endpoints from [runtime.mjs](../server/runtime.mjs) and [http.mjs](../server/http.mjs). The frontend uses `/api/v1`. `/api/pilot` is a compatibility prefix for the same methods. Call from the signed-in application context. The hosted boundary supplies verified user identity. The loopback runner and rehearsal have their own local identities.

## Transport

- JSON mutations require `Content-Type: application/json`, same-origin `Origin`, and a JSON object within 200,000 bytes. The server also rejects a cross-site fetch indication. Use the application client or the compiled loopback runtime to test.
- Property creation, book creation, book commands and operational commands require `Idempotency-Key` consisting of 16–100 ASCII letters, digits, hyphens or underscores. A UUID is a suitable client key.
- Finance and operations take `{ "version": 0, "input": {} }` with the version read for that record. Procedure updates use their own `revision`. The first property book uses the property setup version.
- Retry an uncertain submit with the same route, body and key. A valid replay for a book command returns the current authorised book, or the resulting successor for rollover. A replay for an operations command returns the original `version`, `summary` and nullable `target`.
- Money fields use integer KES minor units. Dates, bounds, canonical CSV and accounting rules are listed in the [data guide](DATA_AND_FINANCE.md) and [fixture notes](fixtures/README.md).
- API data and attachment responses use `Cache-Control: private, no-store`. The UI must recheck scope when opening a record or file from a search result or notification.

## Endpoints

Paths in the table use the API prefix unless explicitly labelled as runtime.

| Method and path | Request or query | Response and use |
| --- | --- | --- |
| `GET /live` (runtime) | Health probe | `200 {status:"up"}`. |
| `GET /ready` (runtime) | Readiness probe | `200 {status:"ready"}` or `503 {status:"unavailable"}`. |
| `GET /session` | Current private account | `{id,name}`, name may be null. |
| `GET /properties` | Current account | Array of property summaries, containing setup config, role, visible book count and latest period. |
| `POST /properties` | Property setup and retry key | `201` property detail, using the saved ID for an identical retry. |
| `GET /properties/{propertyId}` | Property UUID | Summary with `books` and nullable filed `register` for the operator or reader with book access. |
| `PUT /properties/{propertyId}` | `{version,input}`, input is full property setup | Updated property detail. Operator and pre-first-book only. |
| `POST /properties/{propertyId}/books` | `{version,period}` and retry key | `201` first book. Subsequent books use rollover. |
| `GET /workspace` | Current account | `properties`, `staff`, readable book count, `financeTasks`, operation `tasks`, `activity` and recipient `alerts`. |
| `GET /portfolio` | Optional `period=YYYY-MM` and `property={id}` | Filter choices, selected period, `totals`, `books`, `receipts`, `arrears`, `occupancy`, `statements`, `documents`, `trend`, approved book count. |
| `GET /properties/{propertyId}/operations` | Property UUID | Authorised operational projection, version, property role, records, allowed grants and portal fields. Some arrays are empty for roles outside scope. |
| `GET /properties/{propertyId}/operations/rent-roll` | Required `period=YYYY-MM` | `{name,source,csv}` canonical draft from the operational register for operator/finance. Stage it in a book for issue. |
| `POST /properties/{propertyId}/operations/{action}` | Versioned input and retry key | `{version,summary,target}`. Refresh `operations` and `workspace` when relevant. |
| `GET /work-queue` | Current account | Array of book/agency procedure tasks with `id,kind,title,since,bookId,propertyId,property,period,version,role` and applicable `section` or `summary`. Operation tasks also appear in `/workspace`. |
| `POST /work-queue/seen` | `{id}` for an available finance/procedure task alert, built as task ID + `@` + `since` | `{id,read:true}`. |
| `GET /books` | Current account | Array of `{id,propertyId,version,role,mode,property,propertyCode,period,stage}`. |
| `POST /books` | Property setup plus `period` and retry key | `201` book. Compatibility path that creates its associated property in one batch. |
| `GET /books/{bookId}` | Book UUID | Book record, version, role, stage, config, proof, audit, reviewer and stage-dependent working, approved or successor state. |
| `POST /books/{bookId}/commands/{action}` | Versioned input and retry key | Updated book. `start-next-month` returns the successor book. |
| `GET /books/{bookId}/evidence/{eventId}` | Book UUID and original evidence event ID | Attachment `application/octet-stream` with safe filename derived from the evidence. Current book access applies. |
| `GET /search` | Required `q` with trimmed length 2–80 | `{results,more}`, up to 30 scoped metadata records. Result contains book/section or property/view depending on kind. |
| `GET /learning` | Current account | Array of current catalogue versions with `key,version,position,completed,snoozedUntil`. |
| `POST /learning` | `{key,version,action,position}`. Supported actions `complete`, `advance` for tours/orientation and `postpone` for orientation. | Updated row, position is zero-based and progress is monotonic. |
| `GET /books/{bookId}/procedures` | Active agency book membership | Array with `id,revision,status,title,body,updatedAt,reviewNote,publication`. Publication has `title,body,at` or is null. |
| `POST /books/{bookId}/procedures` | Operator-supplied `{id,title,body}` with a stable client-generated UUID for draft retry | `201` saved draft. |
| `POST /books/{bookId}/procedures/{procedureId}` | `{action,revision}`, title/body for `save`, note for `return`. Other actions `submit`, `publish`, `revise`. | Updated procedure, keeping the previous publication during a working revision. |

Property setup contains `property, propertyCode, mode, operator, owner, mandate, bankAlias, paybillAlias, feeBps`. Mode is `agency_managed` or `owner_managed`. Fee defaults to zero and must be zero in owner mode. Account aliases must differ. Stage keys are `setup`, `rent_review`, `issued`, `review`, `closed`. IDs follow the source returned by the API. Preserve them as opaque keys, particularly bill, receipt, event and tenancy references.

## Book command inputs

Common CSV input keys are `name` for filename, `csv` for UTF-8 text and `source` for the verified external reference. Statement uploads also pass `opening` and `closing`. Both account balances use the verified statement basis.

| Action | Fields inside `input` | Domain rule |
| --- | --- | --- |
| `rent-roll` | `name,csv,source` | Stage a valid editable rent roll before issue. |
| `archive-rent-roll` | `confirm:true` | Archive the unissued draft. Event history remains. |
| `issue-bills` | `confirm:true` | Approve the reviewed staged roll under the mode’s maker/reviewer rules. |
| `bank`, `paybill` | `name,csv,source,opening,closing` | Stage a statement in an issued book. Opening equals the verified book opening for that rail. |
| `record-statement-row` | `rail,type,key,date,reference,amount,source,opening,closing,confirm:true` with `original` for reversal and optional `time` | Supported types `credit`, `deposit_credit`, `deposit_refund_debit`, `reversal_debit` with account rules. Preserve exact outside transaction key and date. |
| `assign-payment` | `rail,key,reference,reason`, optional `tenancy` | For a payment or deposit movement, verify the exact eligible tenancy and evidence. |
| `apply-held-credit` | `tenancy,amount,reason` | Requires an open book, enough held credit and an outstanding balance. |
| `remove-credit-application` | `id` | Remove an eligible open-book allocation event from the current projection. |
| `prepare-close` | `confirm:true` | Zero blockers and an eligible source record. Save candidate snapshot and digest. |
| `return-close` | Empty object | A scoped book actor returns a candidate from review to issued state. |
| `approve-close` | `confirm:true,digest` | Approve exact candidate and publish. Agency requires a distinct reviewer. |
| `confirm-payout` | `confirm:true,key`, optional `upload:{name,csv,source}` | Confirm exact eligible post-cutoff bank debit. After successor creation, file the debit in the correct value-date book. |
| `add-reviewer`, `remove-reviewer` | `subject` | Agency operator manages separate book reviewers. Account must already be allowed on the private host. |
| `start-next-month` | `confirm:true` | Book operator opens one successor from the approved basis. |

## Operational command inputs

All operations use the property snapshot version. Tenant scope is derived from the active grant. Caretaker mutations check assignment where required. Monetary fields in operational forms arrive as JSON integers.

| Action | Fields inside `input` | Actor or state rule |
| --- | --- | --- |
| `unit-save` | `code,rent` with optional existing `id,block,type` | Operator/manager, unique block and unit code within the property. |
| `import-register` | Empty to merge the latest filed roll, or `csv,period` for supplied canonical CSV | Operator/manager, stable IDs and nonoverlapping terms. |
| `lease-create` | `unit,name,contact,locale,start,dueDay,rent,reference` with optional `end,water,deposit` | Operator/manager/desk with valid term, scope and reference. |
| `lease-renew` | `id,start` with optional `end,rent,water,deposit,reference,dueDay` | Uses existing term values where eligible. Latest term’s end and renewal start must agree if a prior end exists. |
| `lease-move-out`, `move-out-review` | `id,date,note` for move-out, `id,note` for finance review | End the last term, then record reviewed follow-up in an eligible finance role. |
| `draft-grant` | `subject,name,role` with tenant `scope` or caretaker `units` as applicable | Operator with verified signed-in subject, valid role and current property records. |
| `grant-activate`, `grant-revoke` | `id` | Operator and eligible lifecycle. |
| `grant-assign-units` | `id,units` | Operator with valid caretaker grant and eligible property units. |
| `settings-save` | `instructions,instructionsSw` | Operator can set up to 500 characters per language. |
| `repair-create` | `title,detail,priority` and `unit` for non-tenant | Staff/field/tenant access as applicable, priority `normal` or `urgent`. A tenant must have a current term. |
| `repair-update` | `id,status` and `assignee` for staff assignment, with optional `note,tenantNote` | See allowed transitions and unit checks in `actions.mjs`. Only the assigned caretaker advances field work. |
| `field-note` | `unit,kind,note` | Operator, manager or assigned field account. Kinds `Reading`, `Inspection`, `Handover`. |
| `payment-enquiry`, `payment-evidence` | `date,amount,reference`, optional `detail`. Staff evidence includes `tenancy`. | Tenant or eligible staff intake. Duplicate open evidence returns a conflict. |
| `payment-decision` | `id,decision,reply` plus `book,receipt` for `verified` | Operator/finance chooses `verified` to link the exact approved receipt or `unconfirmed` to record the outcome. |
| `expense-create` | `title,amount,reference`, optional `repair` | Operator/manager/finance with a distinct invoice reference. |
| `expense-decision` | `id,decision,note` | Operator/finance can approve or return the item. Agency mode requires a distinct maker and checker. |
| `expense-resubmit` | `id,title,amount` | Maker of a returned expense returns it to review. |
| `thread-create` | `to,title,body` | Active team member. `to` is eligible subject or `team`. |
| `thread-reply`, `thread-read` | `id,body` to reply, `id` to mark read | A current participant. Replies need another active participant. |
| `notice-draft` | `tenancy,title,body,locale` | Operator/manager/desk. Locale `en` or `sw`. |
| `notice-send` | `id` | Same staff roles. Attempt draft/failed delivery to currently matching tenant account. Check response summary and the delivery record. |
| `alert-read` | `id` | Exact recipient, with thread read tracking where applicable. |

## Error and retry semantics

| Status | Meaning | Client action |
| --- | --- | --- |
| `400` | Bad request body, version, query, missing/invalid key or malformed JSON | Correct the request and preserve the form where appropriate. |
| `401` | Missing trusted identity | Re-enter through the authenticated host. |
| `403` | Origin or permitted role/action check failed | Verify current grant and role before a new request. |
| `404` | Scope or route unavailable | Resume from the current permitted record list. Recheck access to old links. |
| `409` | Stale revision, conflict, duplicate action, invalid state or storage cap | For a revision conflict, refresh and compare before issuing a new mutation. Check availability or earlier outcome for an unchanged retry. |
| `413`, `415` | Request too large or JSON media type required | Reduce input to supported limits or correct content type. |
| `422` | Domain validation or reconciliation blockers | Inspect `details` when present, including row/blocker reasons, and correct sources. |
| `500`, `503` | Unexpected error or service unavailable | Retain the original request key for uncertain outcome. Capture the displayed support reference where provided. Check `/ready` as appropriate. |

User-facing JSON errors contain `error` and optionally `details`. Do not treat a provider or client assertion as verified cash. For reserve, approve, reverse or close flows, inspect the resulting book state, proof and evidence.
