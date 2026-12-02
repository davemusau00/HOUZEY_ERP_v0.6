import { periodDates, requireInput } from './inputs.mjs';

export function tenantDetails({ tenancy, reference, code, block, name }) {
  return { tenancy, reference, code, block, name };
}

export function outstandingBalance(bill) {
  return { id: bill.id, ...tenantDetails(bill), issueDate: bill.issueDate, due: bill.due,
    rent: bill.rent - bill.rentPaid, water: bill.water - bill.waterPaid };
}

export function nextPeriod(book, bookId) {
  requireInput(book.close, 'Approve and publish this month before opening the next one.', 409);
  const previous = book.close;
  const { proof } = previous.snapshot;
  const period = book.config.next.slice(0, 7);
  const config = { ...book.config, period, ...periodDates(period) };
  const arrears = proof.outstandingBills ?? proof.bills.map(outstandingBalance).filter(row => row.rent || row.water);
  const holds = proof.tenantHolds ?? proof.bills.filter(bill => bill.depositHeld || bill.creditHeld).map(bill => ({
    ...tenantDetails(bill), deposit: bill.depositHeld, credit: bill.creditHeld,
  }));
  const payouts = [...(proof.pendingPayouts ?? [])];
  if (book.payout) {
    const { key, date, amount, evidence, sourceHash } = book.payout;
    payouts.push({ key, date, amount, evidence, sourceHash, bookId, statementId: previous.statementId });
  }
  const bills = new Map([...(book.opening?.reversible ?? []).flatMap(row => row.reopen), ...proof.bills, ...(book.opening?.arrears ?? [])].map(row => [row.id, row]));
  const reversed = new Set((proof.reversals ?? []).map(row => row.rail + ':' + row.original));
  const reversible = proof.receipts.filter(row => !row.reversed).flatMap(({ key, rail, date, amount, rent, water, deposit, credit, evidence, tenancy, bill, allocations }) => {
    tenancy ??= bills.get(bill)?.tenancy;
    if (!tenancy) return [];
    const details = (allocations ?? (bill && (rent || water) ? [{ bill, rent, water }] : []));
    const reopen = details.flatMap(part => {
      const billed = bills.get(part.bill);
      return billed ? [{ id: billed.id, ...tenantDetails(billed), issueDate: billed.issueDate, due: billed.due, rent: part.rent, water: part.water }] : [];
    });
    requireInput(reopen.length === details.length, 'An original bill is missing from payment reversal evidence.');
    const original = proof.tenantHolds?.find(row => row.tenancy === tenancy) ?? proof.bills.find(row => row.tenancy === tenancy) ?? book.opening?.holds.find(row => row.tenancy === tenancy) ?? bills.get(bill);
    if (!original) return [];
    return [{ key, rail, date, amount, rent, water, deposit, credit, tenancy, tenant: tenantDetails(original), reopen, evidence: { ...evidence, bookId } }];
  });
  const carry = (book.opening?.reversible ?? []).filter(row => !reversed.has(row.rail + ':' + row.key) && Date.parse(config.start) - Date.parse(row.date) <= 185 * 86_400_000);
  return {
    config,
    opening: {
      rootId: book.opening?.rootId ?? bookId,
      source: { bookId, period: book.config.period, statementId: previous.statementId, digest: previous.digest },
      cash: { bank: proof.totals.bank, paybill: proof.totals.paybill },
      available: proof.totals.available,
      feeOutstanding: proof.totals.feeOutstanding,
      waterHeld: proof.totals.waterHeld ?? proof.totals.water,
      arrears, holds, payouts, reversible: [...carry, ...reversible],
    },
  };
}
