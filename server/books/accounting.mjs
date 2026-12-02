import { reservedPayouts } from '../../shared/finance.mjs';
import { outstandingBalance, tenantDetails } from './rollover.mjs';

const CASH = { bank: 'bank_cash', paybill: 'paybill_clearing' };
const sum = (items, fn) => items.reduce((total, item) => total + fn(item), 0);

export function posting(date, label, references, debit, credit, amount) {
  return { date, label, references, debit, credit, amount };
}

export function issueBills(config, rentFile, actor, time) {
  const suffix = config.period.slice(2).replace('-', '');
  const prefix = 'BILL-' + config.propertyCode + '-' + suffix + '-';
  const journal = [];
  const bills = rentFile.rows.filter(row => row.status === 'occupied').map((row, index) => {
    const id = prefix + String(index + 1).padStart(3, '0');
    const { code, block, reference, tenancy, rent, water, deposit, due, name, line } = row;
    const sources = [{ id: rentFile.id, line, key: tenancy }];
    journal.push(posting(config.start, 'Rent billed', sources, 'rent_receivable', 'uncollected_rent', rent));
    if (water) journal.push(posting(config.start, 'Utility billed', sources, 'water_receivable', 'uncollected_water', water));
    return { id, code, block, reference, tenancy, rent, water, deposit, due, name, line, issueDate: config.start };
  });
  return { maker: rentFile.maker, approver: actor, approvedAt: time, bills, journal };
}

function movementDateOrder(a, b) {
  return a.date.localeCompare(b.date) || a.time.localeCompare(b.time) || Number(a.type === 'reversal_debit') - Number(b.type === 'reversal_debit') || a.key.localeCompare(b.key) || a.rail.localeCompare(b.rail);
}

export function evidenceFor(file, row) {
  return { id: file.id, key: row.key, line: row.line, reference: row.reference };
}

const unpaid = bill => bill.rent || bill.water;

function paymentAccounts(opening, bills) {
  const accounts = new Map();
  function find(row) {
    if (!accounts.has(row.tenancy)) {
      accounts.set(row.tenancy, { tenant: tenantDetails(row), bills: [], references: new Set(), deposit: 0, credit: 0 });
    }
    const account = accounts.get(row.tenancy);
    account.references.add(row.reference);
    return account;
  }
  for (const hold of opening?.holds ?? []) {
    Object.assign(find(hold), { deposit: hold.deposit, credit: hold.credit });
  }
  for (const receipt of opening?.reversible ?? []) find(receipt.tenant);
  for (const arrear of opening?.arrears ?? []) {
    find(arrear).bills.push({ ...arrear, rentPaid: 0, waterPaid: 0 });
  }
  for (const bill of bills) {
    const account = find(bill);
    account.tenant = tenantDetails(bill);
    account.current = bill;
    account.bills.push(bill);
  }
  return accounts;
}

export function paymentTargets(book) {
  return [...paymentAccounts(book.opening, book.issued.bills).values()].map(({ tenant, references }) => ({
    ...tenant, references: [...references],
  }));
}

function applyPayment(account, amount) {
  const allocations = [];
  let rent = 0, water = 0;
  for (const bill of account.bills) {
    if (!amount) break;
    const rentPart = Math.min(bill.rent - bill.rentPaid, amount);
    const waterPart = Math.min(bill.water - bill.waterPaid, amount - rentPart);
    if (rentPart || waterPart) {
      allocations.push({ bill: bill.id, rent: rentPart, water: waterPart });
      bill.rentPaid += rentPart;
      bill.waterPaid += waterPart;
      rent += rentPart;
      water += waterPart;
      amount -= rentPart + waterPart;
    }
  }
  return { rent, water, credit: amount, allocations };
}

function postOpening(journal, opening, date, fund) {
  const { source, cash, arrears, holds } = opening;
  const refs = [{ bookId: source.bookId, key: source.statementId, digest: source.digest }];
  const transfer = 'opening_balance_transfer';
  const balances = [
    ['Opening bank cash', CASH.bank, transfer, cash.bank],
    ['Opening PayBill cash', CASH.paybill, transfer, cash.paybill],
    ['Opening rent arrears', 'rent_receivable', 'uncollected_rent', sum(arrears, bill => bill.rent)],
    ['Opening utility arrears', 'water_receivable', 'uncollected_water', sum(arrears, bill => bill.water)],
    ['Opening deposits held', transfer, 'deposit_held', sum(holds, row => row.deposit)],
    ['Opening tenant credit', transfer, 'tenant_credit_held', sum(holds, row => row.credit)],
    ['Opening utility cash', transfer, 'water_held', opening.waterHeld],
    ['Opening management fees', transfer, 'agency_fee_payable', opening.feeOutstanding],
    ['Opening owner position', transfer, fund, opening.available],
  ];
  for (const [label, debit, credit, amount] of balances) {
    if (amount) journal.push(posting(date, label, refs, debit, credit, amount));
  }
}

export function project(book, onBlocker) {
  const { config, issued, statements, assignments, opening, creditApplications = [] } = book;
  if (!issued) return null;
  const agency = config.mode === 'agency_managed';
  const fund = agency ? 'owner_payable' : 'owner_operating_cash';
  const journal = [];
  if (opening) postOpening(journal, opening, config.start, fund);
  journal.push(...issued.journal);
  const bills = issued.bills.map(bill => ({ ...bill, rentPaid: 0, waterPaid: 0, depositHeld: 0, creditHeld: 0 }));
  const accounts = paymentAccounts(opening, bills);
  const byRef = new Map();
  for (const account of accounts.values()) {
    for (const reference of account.references) byRef.set(reference, byRef.has(reference) ? null : account);
  }
  const blockers = [];
  const block = (code, message) => {
    blockers.push(message);
    onBlocker?.(code);
  };
  const issues = [];
  const receipts = [];
  const transfers = new Map();
  const rows = Object.values(statements).flatMap(file => file.rows.map(row => ({ ...row, evidence: row.sourceEvidence ?? evidenceFor(file, row) }))).sort(movementDateOrder);
  const during = rows.filter(row => row.date <= config.cutoff);
  const confirmed = new Map((opening?.payouts ?? []).map(row => [row.key, row]));
  const pendingPayouts = [...confirmed.values()].filter(row => row.date > config.cutoff);
  const remittances = [];
  const reportedPayouts = new Set();
  const extras = [];
  const add = (date, label, references, debit, credit, amount) => {
    if (amount) journal.push(posting(date, label, references, debit, credit, amount));
  };
  let rent = 0, water = 0, feePaid = 0, repairs = 0, additionalPayouts = 0;
  const receiptSources = [];
  const receiptsByKey = new Map();
  const reversals = [];
  const refunds = [];
  let priorRentReversed = 0;
  const priorReversed = new Set();
  const priorReceipts = new Map((opening?.reversible ?? []).map(row => [row.rail + ':' + row.key, row]));
  for (const row of during) {
    const { type, key, date, evidence, rail, amount } = row;
    const sources = [evidence];
    if (type.startsWith('settlement_')) {
      const pair = transfers.get(row.transfer) ?? [];
      pair.push(row);
      transfers.set(row.transfer, pair);
      continue;
    }
    if (type === 'owner_payout_debit') {
      const prior = confirmed.get(key);
      reportedPayouts.add(key);
      if (prior && (prior.date !== date || prior.amount !== -amount || prior.evidence.reference !== row.reference)) {
        block('payout-evidence', 'Bank payout ' + key + ' differs from the confirmed date, amount or reference.');
        continue;
      }
      if (prior) sources.push({ ...prior.evidence, bookId: prior.bookId });
      else additionalPayouts -= amount;
      remittances.push({ key, date, amount: -amount, evidence, ...(prior && { confirmedIn: prior.bookId }) });
      add(date, 'External owner remittance', sources, fund, CASH.bank, -amount);
      continue;
    }
    if (type === 'repair_debit' || type === 'agency_fee_debit') {
      extras.push(row);
      if (type === 'repair_debit') repairs -= amount;
      else feePaid -= amount;
      continue;
    }
    if (type === 'reversal_debit') {
      const originalKey = rail + ':' + row.transfer;
      const original = receiptsByKey.get(originalKey);
      const prior = original ? null : priorReceipts.get(originalKey);
      const receipt = original ?? prior;
      const target = receipt && accounts.get(receipt.tenancy);
      if (!target || receipt.reversed || priorReversed.has(originalKey) || receipt.amount !== -amount ||
          target.credit < receipt.credit || target.deposit < receipt.deposit) {
        block('payment-reversal', 'Reversal ' + key + ' needs the full original receipt and its available protected balances.');
        continue;
      }
      const refs = [evidence, receipt.evidence];
      const components = [['Deposit', 'deposit_held', receipt.deposit], ['Tenant credit', 'tenant_credit_held', receipt.credit]];
      target.credit -= receipt.credit;
      target.deposit -= receipt.deposit;
      if (original) {
        original.reversed = { date, key, evidence };
        for (const allocation of original.allocations) {
          const bill = target.bills.find(row => row.id === allocation.bill);
          bill.rentPaid -= allocation.rent;
          bill.waterPaid -= allocation.water;
        }
        if (target.current) {
          target.current.depositHeld -= receipt.deposit;
          target.current.creditHeld -= receipt.credit;
        }
        rent -= receipt.rent;
        water -= receipt.water;
        components.push(['Rent', 'rent_receivable', receipt.rent], ['Utility', 'water_receivable', receipt.water]);
      } else {
        priorReversed.add(originalKey);
        priorRentReversed += receipt.rent;
        components.push(['Prior rent', fund, receipt.rent], ['Prior utility', 'water_held', receipt.water]);
        for (const part of receipt.reopen) {
          let bill = target.bills.find(row => row.id === part.id);
          if (!bill) {
            bill = { ...part, rent: 0, water: 0, rentPaid: 0, waterPaid: 0 };
            target.bills.push(bill);
          }
          bill.rent += part.rent;
          bill.water += part.water;
          add(date, 'Reopen prior rent receivable', refs, 'rent_receivable', 'uncollected_rent', part.rent);
          add(date, 'Reopen prior utility receivable', refs, 'water_receivable', 'uncollected_water', part.water);
        }
        target.bills.sort((a, b) => a.due.localeCompare(b.due));
      }
      for (const [label, debit, value] of components) add(date, 'Payment reversal · ' + label, refs, debit, CASH[rail], value);
      reversals.push({ key, original: row.transfer, amount: -amount, date, rail, tenancy: receipt.tenancy, evidence });
      continue;
    }
    const assignment = assignments[rail + ':' + key];
    const reference = assignment?.reference ?? row.reference.toUpperCase();
    const account = assignment?.tenancy ? accounts.get(assignment.tenancy) : byRef.get(reference);
    if (!account) {
      issues.push({ key, rail, amount, reference: row.reference, type, date, evidence });
      continue;
    }
    const bill = account.current ?? account.bills[0];
    const { code: unit, block: building } = account.tenant;
    if (type === 'deposit_refund_debit') {
      if (account.deposit < -amount) {
        block('deposit-refund', 'Refund ' + key + ' exceeds the verified deposit held for this tenancy.');
        continue;
      }
      account.deposit += amount;
      add(date, 'External deposit refund', sources, 'deposit_held', CASH[rail], -amount);
      refunds.push({ key, amount: -amount, date, tenancy: account.tenant.tenancy, unit, block: building, evidence });
      continue;
    }
    if (type === 'deposit_credit') {
      account.deposit += amount;
      if (account.current) account.current.depositHeld += amount;
      add(date, 'Deposit received', sources, CASH[rail], 'deposit_held', amount);
      receipts.push({ key, rail, date, bill: bill?.id ?? null, unit, block: building, tenancy: account.tenant.tenancy, amount, deposit: amount, rent: 0, water: 0, credit: 0, evidence, allocations: [] });
      receiptsByKey.set(rail + ':' + key, receipts.at(-1));
      continue;
    }
    const { rent: allocatedRent, water: allocatedWater, credit, allocations } = applyPayment(account, amount);
    account.credit += credit;
    if (account.current) account.current.creditHeld += credit;
    rent += allocatedRent;
    water += allocatedWater;
    receiptSources.push(evidence);
    add(date, 'Rent payment received', sources, CASH[rail], 'tenant_credit_held', amount);
    add(date, 'Apply to rent', sources, 'tenant_credit_held', 'rent_receivable', allocatedRent);
    add(date, 'Apply to fixed utility', sources, 'tenant_credit_held', 'water_receivable', allocatedWater);
    receipts.push({ key, rail, date, bill: allocations[0]?.bill ?? bill?.id ?? null, unit, block: building, amount, rent: allocatedRent,
      water: allocatedWater, credit, deposit: 0, tenancy: account.tenant.tenancy, evidence, assignment: assignment ?? null, allocations });
    receiptsByKey.set(rail + ':' + key, receipts.at(-1));
  }
  const appliedCredit = [];
  for (const application of creditApplications) {
    const account = accounts.get(application.tenancy);
    const due = account ? sum(account.bills, bill => bill.rent - bill.rentPaid + bill.water - bill.waterPaid) : 0;
    if (!account || account.credit < application.amount || due < application.amount) {
      block('credit-application', 'Review the credit application for ' + application.tenancy + ' after the statement changes.');
      continue;
    }
    const allocated = applyPayment(account, application.amount);
    account.credit -= application.amount;
    rent += allocated.rent;
    water += allocated.water;
    const sources = [{ id: application.id, key: application.tenancy }];
    receiptSources.push(...sources);
    add(config.cutoff, 'Apply held credit to rent', sources, 'tenant_credit_held', 'rent_receivable', allocated.rent);
    add(config.cutoff, 'Apply held credit to utility', sources, 'tenant_credit_held', 'water_receivable', allocated.water);
    appliedCredit.push({ ...application, allocations: allocated.allocations });
  }
  if (statements.bank) {
    for (const payout of confirmed.values()) {
      if (payout.date <= config.cutoff && !reportedPayouts.has(payout.key)) {
        block('payout-evidence', 'Include the confirmed bank payout ' + payout.key + ' dated ' + payout.date + ' in this month’s statement.');
      }
    }
  }
  if (additionalPayouts > (opening?.available ?? 0) - reservedPayouts([...confirmed.values()])) {
    block('payout-approval', 'Recorded payouts exceed the available owner payable approved in the opening balances.');
  }
  for (const [transfer, sides] of transfers) {
    const from = sides.find(row => row.type === 'settlement_debit');
    const to = sides.find(row => row.type === 'settlement_credit');
    if (sides.length !== 2 || !from || !to || -from.amount !== to.amount || to.date < from.date) {
      block('settlement-mismatch', 'Settlement ' + transfer + ' needs equal PayBill and bank sides in date order.');
      continue;
    }
    add(from.date, 'PayBill settlement out', [from.evidence, to.evidence], 'in_transit', CASH.paybill, -from.amount);
    add(to.date, 'Bank settlement in', [to.evidence, from.evidence], CASH.bank, 'in_transit', to.amount);
  }
  if (issues.length) block('tenancy-reference', issues.length + ' movement' + (issues.length === 1 ? ' needs' : 's need') + ' a verified tenancy reference.');
  for (const account of ['paybill', 'bank']) {
    let dailyBalance = opening?.cash[account] ?? 0;
    const byDay = new Map();
    for (const row of during.filter(row => row.rail === account)) byDay.set(row.date, (byDay.get(row.date) ?? 0) + row.amount);
    for (const [date, amount] of byDay) {
      dailyBalance += amount;
      if (dailyBalance < 0) {
        block('negative-cash', (account === 'bank' ? 'Bank' : 'PayBill') + ' cash goes below zero on ' + date + '. Review the statement and opening balance.');
        break;
      }
    }
  }
  const fee = Number((BigInt(rent) * BigInt(config.feeBps) + 5_000n) / 10_000n);
  if (feePaid > fee + (opening?.feeOutstanding ?? 0)) {
    block('fee-exceeds-mandate', 'The bank statement shows fees above the accrued management fee balance.');
  }
  if (rent + (opening?.available ?? 0) < fee + repairs + priorRentReversed + sum(remittances, row => row.amount) + reservedPayouts(pendingPayouts)) {
    block('cost-exceeds-rent', 'Paid repairs, accrued fees and owner remittances exceed available rental funds.');
  }
  add(config.cutoff, 'Recognise cleared rent', receiptSources, 'uncollected_rent', fund, rent);
  add(config.cutoff, 'Earmark utility collections', receiptSources, 'uncollected_water', 'water_held', water);
  add(config.cutoff, 'Accrue agency fee', [{ key: config.mandate }], fund, 'agency_fee_payable', fee);
  for (const row of extras) {
    const isRepair = row.type === 'repair_debit';
    add(row.date, isRepair ? 'Repair expense paid' : 'Agency fee paid', [row.evidence], isRepair ? fund : 'agency_fee_payable', CASH.bank, -row.amount);
  }
  const balances = new Map();
  const adjust = (account, value) => balances.set(account, (balances.get(account) ?? 0) + value);
  for (const row of journal) {
    adjust(row.debit, row.amount);
    adjust(row.credit, -row.amount);
  }
  const amountAt = account => balances.get(account) ?? 0;
  const deposit = -amountAt('deposit_held');
  const credit = -amountAt('tenant_credit_held');
  const waterHeld = -amountAt('water_held');
  const protectedCash = deposit + credit + waterHeld;
  if (waterHeld < 0) block('utility-coverage', 'A reversal exceeds utility cash held for the property.');
  const available = -amountAt(fund);
  const feeOutstanding = -amountAt('agency_fee_payable');
  const cash = ['bank', 'paybill'].map(rail => {
    const file = statements[rail];
    const ledger = amountAt(CASH[rail]);
    if (!file) {
      block('missing-statement', 'Add the ' + (rail === 'bank' ? 'bank' : 'PayBill') + ' statement and external balances.');
      return { rail, ledger, external: null, difference: null };
    }
    const difference = ledger - file.closing;
    if (difference) block('closing-difference', 'The ' + (rail === 'bank' ? 'bank' : 'PayBill') + ' ledger does not tie to the external closing balance.');
    return { rail, ledger, external: file.closing, opening: file.opening, difference, evidence: file.id };
  });
  const bank = amountAt(CASH.bank);
  if (statements.paybill && amountAt(CASH.paybill) !== 0) block('paybill-not-cleared', 'Clear all PayBill collections to the bank before this book can close.');
  if (amountAt('in_transit') !== 0 || amountAt('opening_balance_transfer') !== 0 || bank !== available + protectedCash + feeOutstanding) {
    block('protected-cash-tie', 'Cleared bank cash cannot be tied to the protected balances and owner account.');
  }
  const due = amountAt('rent_receivable') + amountAt('water_receivable');
  if (!Number.isSafeInteger(due)) block('balance-limit', 'The outstanding bill balance exceeds the supported reporting amount.');
  const suffix = config.period.slice(2).replace('-', '');
  return {
    bills: bills.map(bill => ({ ...bill, balance: bill.rent + bill.water - bill.rentPaid - bill.waterPaid })),
    receipts: receipts.map((receipt, i) => ({ ...receipt, id: 'RCT-' + config.propertyCode + '-' + suffix + '-' + String(i + 1).padStart(3, '0') })),
    cash, issues, blockers, refunds, reversals, appliedCredit, journal: journal.sort((a, b) => a.date.localeCompare(b.date)),
    totals: { billed: sum(bills, bill => bill.rent + bill.water), due,
      received: sum(receipts.filter(receipt => !receipt.reversed), receipt => receipt.amount), rent, water, deposit, credit, protected: protectedCash, bank,
      paybill: amountAt(CASH.paybill), fee, feePaid, feeOutstanding, repairs, available, ...(opening && { waterHeld }) },
    outstandingBills: [...accounts.values()].flatMap(account => account.bills.map(outstandingBalance).filter(unpaid)),
    tenantHolds: [...accounts.values()].filter(account => account.deposit || account.credit).map(account => ({
      ...account.tenant, deposit: account.deposit, credit: account.credit,
    })),
    ...(opening && { remittances, pendingPayouts }),
  };
}
