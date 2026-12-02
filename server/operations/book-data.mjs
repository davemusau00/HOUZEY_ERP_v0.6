import { bookPropertyId, all, one } from '../db/queries.mjs';
import { stageOf } from '../books/commands.mjs';
import { project } from '../books/accounting.mjs';
import { requireInput } from '../books/inputs.mjs';

function unpack(row) {
  const state = JSON.parse(row.state_json);
  return { id: row.id, stage: stageOf(state), state, propertyId: row.propertyId };
}

export async function propertyBooks(db, propertyId) {
  const rows = await all(db, "select b.id, b.state_json, " + bookPropertyId + " as propertyId from pilot_book b where " + bookPropertyId +
    "=? and json_type(b.state_json,'$.issued')='object' order by json_extract(b.state_json,'$.config.period') desc", propertyId);
  return rows.map(unpack);
}

export function proofFor(state) {
  return state.close?.snapshot.proof ?? project(state);
}

export function receiptTenancy(receipt, state, proof) {
  const id = receipt.allocations?.[0]?.bill ?? receipt.bill;
  return receipt.tenancy ?? [...proof.bills, ...(state.opening?.arrears ?? [])].find(bill => bill.id === id)?.tenancy;
}

export function receiptSummary(book, receipt, reversedLater = false) {
  return { id: receipt.id, bookId: book.id, date: receipt.date, amount: receipt.amount, key: receipt.key,
    unit: [receipt.block, receipt.unit].filter(Boolean).join(' / '), rail: receipt.rail, bill: receipt.bill,
    reversed: !!receipt.reversed || reversedLater, deposit: receipt.deposit, rent: receipt.rent, water: receipt.water, credit: receipt.credit };
}

export async function lookupReceipt(db, property, enquiry, bookId, receiptId) {
  const row = await one(db, "select b.id, b.state_json from pilot_book b where b.id=? and " + bookPropertyId + "=? and json_type(b.state_json,'$.close')='object'", bookId, property);
  requireInput(row, 'Choose an approved receipt from this property.');
  const book = unpack(row);
  const proof = book.state.close.snapshot.proof;
  const receipt = proof.receipts.find(candidate => candidate.id === receiptId && !candidate.reversed);
  requireInput(receipt && receiptTenancy(receipt, book.state, proof) === enquiry.tenancy &&
    receipt.amount === enquiry.amount && receipt.date === enquiry.date && receipt.key.toUpperCase() === enquiry.reference.toUpperCase(),
  'The receipt must match the tenancy, transaction reference, value date and amount.');
  const later = await one(db, "select 1 as reversed from pilot_book b join json_each(b.state_json,'$.close.snapshot.proof.reversals') r where " +
    bookPropertyId + "=? and b.id<>? and json_extract(r.value,'$.original')=? and json_extract(r.value,'$.rail')=? limit 1",
    property, bookId, receipt.key, receipt.rail);
  requireInput(!later, 'This receipt was reversed in a later approved month.');
  return receiptSummary(book, receipt);
}

export async function portalFinance(db, ctx, books) {
  const { role, scope } = ctx.member;
  if (!['tenant', 'owner', 'delegate'].includes(role)) return null;
  books ??= await propertyBooks(db, ctx.id);
  if (role !== 'tenant') return {
    statements: books.filter(({ state }) => state.close).map(({ state, id }) => {
      const { close, config, payout } = state;
      const { totals } = close.snapshot.proof;
      return { bookId: id, period: config.period, statementId: close.statementId, approvedAt: close.approvedAt, digest: close.digest,
        billed: totals.billed, collected: totals.rent, due: totals.due, protected: totals.protected, repairs: totals.repairs,
        fee: totals.fee, payable: totals.available, payout: payout ? { date: payout.date, amount: payout.amount } : null };
    }),
  };
  const bills = [];
  const receipts = [];
  const reversed = new Set(books.flatMap(({ state }) => (state.close?.snapshot.proof.reversals ?? []).map(row => row.rail + ':' + row.original)));
  let position = null;
  for (const book of books) {
    const { state, id } = book;
    const proof = proofFor(state);
    const matching = proof.bills.filter(bill => bill.tenancy === scope);
    for (const bill of matching) {
      bills.push({ id: bill.id, bookId: id, period: state.config.period, due: bill.due, issued: bill.issueDate,
        rent: bill.rent, water: bill.water, amount: bill.rent + bill.water, balance: state.close ? bill.balance : null });
    }
    if (!state.close) continue;
    receipts.push(...proof.receipts.filter(receipt => receiptTenancy(receipt, state, proof) === scope).map(receipt => receiptSummary(book, receipt, reversed.has(receipt.rail + ':' + receipt.key))));
    if (!position) {
      const due = (proof.outstandingBills ?? matching.map(bill => ({ ...bill, rent: bill.rent - bill.rentPaid, water: bill.water - bill.waterPaid })))
        .filter(bill => bill.tenancy === scope).reduce((sum, bill) => sum + bill.rent + bill.water, 0);
      const held = (proof.tenantHolds ?? matching.map(bill => ({ ...bill, deposit: bill.depositHeld, credit: bill.creditHeld })))
        .find(hold => hold.tenancy === scope);
      position = { period: state.config.period, due, deposit: held?.deposit ?? 0, credit: held?.credit ?? 0 };
    }
  }
  return { position, bills, receipts };
}
