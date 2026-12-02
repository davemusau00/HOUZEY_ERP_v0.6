# HOUZEY data, finance and migration

## Storage and keys in v0.6

Hosted D1 and local SQLite share the SQL migrations below. JSON snapshots hold versioned property operations and book state. The runtime applies changes to those snapshots through domain commands and retains audit and source records separately.

| Migration | Table or change | Contents and guarantees |
| --- | --- | --- |
| [0000_pilot_books](../drizzle/0000_pilot_books.sql) | `pilot_book` | Book UUID, creation time, current revision and JSON state. |
| 0000 | `pilot_member` | One owner per book and explicit separate reviewers. Unique book/subject pair. |
| 0000 | `pilot_event` | Book revision, actor, action, client key/fingerprint, time, audit summary and optional original CSV contents, name and source. Unique book/revision and book/actor/key. Update/delete triggers protect events. |
| [0001_pilot_help](../drizzle/0001_pilot_help.sql) | `pilot_learning` | Per account, content ID and content version. Stores highest completed position, completion and an optional reminder date. |
| 0001 | `pilot_procedure` | Agency book and procedure IDs, optimistic revision, draft/review/published, editable copy, return note and most recent publication. |
| [0002_properties](../drizzle/0002_properties.sql) | `erp_property`, nullable `pilot_book.property_id` | Durable property, owner, setup revision and create request key. Unique property/month among linked books. Legacy records resolve using the root book. |
| [0003_operations](../drizzle/0003_operations.sql) | `erp_operations` | One versioned snapshot per property. |
| 0003 | `erp_operations_event` | Property/revision unique audit with actor, action, request key, fingerprint, timestamp, result summary and target. |
| 0003 | `erp_queue_seen` | Per-account finance/procedure acknowledgement using task ID plus the relevant task timestamp. |

### Stored shapes

| Record | Key fields and relationships |
| --- | --- |
| Property setup | Operator and beneficiary names, operating mode, canonical display code, mandate reference, collection aliases and management fee in basis points. |
| Units and leases | Unit ID, block, code, type, typical rent. Tenancy has stable ID, unit, alias/contact reference, locale, terms with start/optional exclusive end, reference and monthly terms, and optional move-out review. |
| Administration | Role grant with verified account ID, name, role and active/revoked state, scoped tenancy for tenant and unit assignments for caretaker. Payment instructions are stored in English and Kiswahili fields. |
| Operations | Repairs carry unit, tenancy, assigned actor, status/history and separate tenant notes. Field notes link to unit and actor. Payment enquiries, expense records and evidence links retain property context. |
| Communications | Thread ID, participants, posts and latest read message by subject. Alerts carry discrete target, subject and read state. Notices carry tenancy, locale, body, status and attempts. |
| Book working record | Config, rent-file metadata/rows, issued bill collection, statement per rail, explicit assignments and credit applications, candidate review and proof. |
| Approved record | Cutoff config, reviewed proof, source file hashes, receipt/allocations, journal, cash and held positions, approved digest, timestamp, reviewer and statement ID. Payout and successor are related lifecycle state. |
| Carried openings | Source book, statement, period and digest, bank/PayBill, arrears by original bill and tenancy, held deposits/credits, earmarked utility, fees, owner/property available, pending remittances and reversible receipt provenance. |

The book scope combines explicit membership with an active property finance grant. An explicit book reviewer takes precedence. The property operations service applies role-specific fields and recipient checks. A tenant projection sees the granted tenancy, approved position and associated receipts. Approved owner views follow their current property grant. Book evidence downloads recheck book access. See the [product roles](PRODUCT.md#accounts-and-authority).

### Time, amounts and limits

| Value | Representation |
| --- | --- |
| KES amounts | Integer minor units. KSh 21,400 is `2140000`. Statement credits are positive and supported debit events carry negative amounts. Display helpers convert for the UI. |
| Agency fee | Integer basis points. 8% is `800`. The engine rounds the accrued percentage of rent to minor units. |
| Business dates | `YYYY-MM-DD` and period `YYYY-MM`. Nairobi time supplies the operational day. Imported optional event times use EAT with `+03:00`. Event/approval instants use ISO timestamps. |
| Lease terms | Start inclusive, end exclusive, due day 1–28. Billing accepts eligible full-month terms. Generated roll rejects a mid-month split. |
| Import limits | 64,000 UTF-8 bytes per canonical CSV, max 100 rent-roll rows, max 240 per statement CSV. The property register permits 100 units. |
| API/storage limits | Writes accept up to 200,000 bytes of JSON. A property operations snapshot has a 1,500,000-byte application cap. Search returns up to 30 matches and a `more` flag. |

## Finance workflow and invariants

```mermaid
stateDiagram-v2
    [*] --> Setup
    Setup --> RentReview: Stage rent roll
    RentReview --> Setup: Archive draft
    RentReview --> Issued: Confirm issue
    Issued --> Review: Prepare reconciled close
    Review --> Issued: Return
    Review --> Closed: Approve digest
    Closed --> Successor: Open next month
```

1. **Issue once.** Stage the input against the property config and reviewed revision. Validate currency, mandate, rent lines and uniqueness. Issued bills preserve the original terms and identifiers. Agency reviewer differs from the maker. Owner mode uses the configured operator.
2. **Verify external cash.** The source identifies the rail account, transaction key, date, reference, movement type and amount. Keep identical duplicates traceable. Conflicting keys fail validation. Manual evidence retains the external reference and previous row lineage. Payment enquiry review only links a matching existing approved receipt or records the outcome.
3. **Allocate the receipt.** Resolve tenancy key from the active/carry set and use a sourced assignment for ambiguous references. Allocate oldest outstanding bills first, then rent before fixed utility within each bill. Excess remains tenant credit. Deposits and retained utility are held separately from operating cash.
4. **Protect liabilities.** Deposits, held credit and earmarked utility stay in the protected position. Credit application is limited by current held amount and outstanding dues. A refund needs a matching bank debit and must fit the verified deposit. A full reversal uses the original rail and receipt provenance, checks protected funds and reopens the supported original allocations. A later book can record the reversal while preserving the earlier approved snapshot.
5. **Tie two accounts.** External opening must match approved opening. For each account compare opening plus movements with closing. Match one PayBill debit and one bank credit by exact transfer key, equal amount and date order. Clear PayBill to zero for close. Closing bank equals available balance plus protected cash and unpaid agency fees. Agency fees and paid repairs reduce available rent subject to the financial checks.
6. **Close and publish.** Prepare after blockers clear, then approve the candidate digest through the correct actor and revision. Persist the approved snapshot with its sources. Approved bill/receipt ledgers, reports and owner statements read from that state for the cutoff.
7. **Confirm external remittance and carry.** Use a matching external bank debit for the full eligible agency payable before the successor opens. In subsequent books recognise verified earlier payouts at bank value date, limited by approved opening payable. Open one successor from approved cash, dues, holds, fees, reviewer scope and source digest. Repeat requests resolve to the existing successor.

Each posting records balanced debit and credit lines in the proof journal. Close blocks unresolved references, missing/inconsistent statements, cash below zero, unmet settlement/clearing, unsupported cost or fee and a failed protected cash tie. Keep the [canonical fixtures](fixtures/README.md) and the [rollover guide](ROLLOVER.md) alongside any bookkeeping change.

## Acacia reconciliation control

| Check | Expected result |
| --- | --- |
| June billing and receipts | KSh 20,000 rent plus KSh 1,400 fixed utility. KSh 18,000 first receipt leaves KSh 3,400 due. KSh 6,000 second receipt leaves KSh 2,600 held credit. Separate KSh 20,000 refundable deposit. |
| June cash controls | Verified KSh 44,000 cash across original receipts and deposit. KSh 24,000 internal transfer clears PayBill to zero. Protected KSh 24,000 = KSh 20,000 deposit + KSh 2,600 credit + KSh 1,400 utility. Both external differences are zero. |
| Owner-operated June | KSh 42,000 bank, KSh 24,000 protected, KSh 18,000 cleared available rent after KSh 2,000 repair. |
| Agency June | KSh 40,400 bank, KSh 24,000 protected and KSh 16,400 owner payable after KSh 2,000 repair and KSh 1,600 fee. |
| Agency July after external payout | Opening includes June cash and payable. One KSh 16,400 external debit on 3 July leaves KSh 24,000 bank and KSh 0 payable. The approved June basis is preserved. |

## Commands, evidence and legacy compatibility

Book and operations writes pair a client retry key with the authorised actor and record scope. Retry the same body and key after an uncertain result. A version or payload conflict requires a fresh read and context-specific review. A successful book retry returns the current authorised view of the accepted book or its successor. An operations retry returns the original effect summary and revision. Original CSV text is stored with the finance event and SHA-256 metadata. Keep stable evidence IDs and scope checks. Transcriptions produce deterministic-format CSV and preserve the previous source links of unchanged rows.

The first property-linked migration preserves older books with a nullable link. Their resolved property identity uses an explicit property ID, then a recorded rollover root, then the book ID. Independent lineages can share a display code. A legacy operator can materialise the property through the normal rollover or eligible operations path. Preserve access via both API prefixes and previous book links.

## Production migration contract

1. Inventory source books, allowed operators/reviewers, property lineage, mandates, aliases, units, leases, approved records and original files. Map stable identifiers explicitly. Resolve collisions by source ID and lineage.
2. For a new live property, agree the last exclusive legacy posting time. Prepare amounts for receivables, deposits, held credits, utility, account balances, fees, owner payable and in-flight movements. Require operator and applicable independent review of the same source evidence and digest. Arbitrary nonzero first-month migration is a planned capability.
3. Rehearse on a copy with synthetic or authorised redacted evidence. Count rows, reconcile bank and PayBill, compare journal pairs, approval digest, file hashes, held amounts, time cutoffs and search/download permissions for supported roles.
4. At cutover, permit one approved writer per scope and effective time. Keep the old source readable under policy, track exceptions and retain an authorised export/restore point. Use additive migration and explicit backfill checks. Preserve old readers and compatibility paths during transition.
5. For an ERP/storage change, reconcile before accepting new posting. Apply compensating entries in eligible periods for financial corrections. Data exit, deletion, privacy terms and retention follow the approved operator and product policies.
