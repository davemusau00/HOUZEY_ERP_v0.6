import { readFileStats, scopedReportBooks } from './report-source.mjs';
import { accessibleProperties } from './access.mjs';
import { covers, staffRoles, todayInKenya } from '../../shared/operations.mjs';
import { periodDates } from '../books/inputs.mjs';
import { propertyBooks, proofFor } from './book-data.mjs';

export async function portfolio(db, subject, params, businessDate) {
  const [properties, books] = await Promise.all([accessibleProperties(db, subject), scopedReportBooks(db, subject)]);
  const today = businessDate ?? todayInKenya();
  const deskProperties = properties.filter(row => row.member.role === 'desk');
  const deskBooks = (await Promise.all(deskProperties.map(row => propertyBooks(db, row.id)))).flat();
  const filedPeriods = [...new Set([...books, ...deskBooks].map(row => row.state.config.period))].sort().reverse();
  const periods = [...new Set([today.slice(0, 7), ...filedPeriods])].sort().reverse();
  const propertyId = params.get('property') || null;
  const period = params.get('period') || filedPeriods[0] || periods[0];
  const { cutoff } = periodDates(period);
  const scope = row => !propertyId || (row.propertyId ?? row.id) === propertyId;
  const visible = books.filter(scope);
  const selected = visible.filter(row => row.state.config.period === period);
  const operational = properties.filter(row => staffRoles.includes(row.member.role));
  const totals = { billed: 0, received: 0, collected: 0, due: 0, protected: 0, available: 0, repairs: 0,
    rent: 0, water: 0, deposits: 0, credit: 0, agencyFee: 0 };
  const receipts = [];
  const arrears = [];
  const occupancy = new Map();
  const statements = [];
  const months = new Map();
  const documents = [];
  for (const row of visible) {
    const { state, id, propertyId: scope, stage } = row;
    const config = state.config;
    const count = readFileStats(state.rentFile);
    const record = { property: config.property, propertyId: scope, bookId: id, period: config.period, stage };
    const proof = proofFor(state);
    if (proof) {
      const periodValue = months.get(config.period) ?? { period: config.period, billed: 0, received: 0, collected: 0, approved: 0 };
      periodValue.billed += proof.totals.billed;
      if (state.close) {
        periodValue.approved++;
        periodValue.received += proof.receipts.filter(row => !row.reversed).reduce((sum, receipt) => sum + receipt.amount, 0);
        periodValue.collected += proof.totals.rent;
      }
      months.set(config.period, periodValue);
    }
    if (config.period !== period) continue;
    if (count.total) occupancy.set(scope, { ...record, ...count });
    if (!proof) continue;
    totals.billed += proof.totals.billed;
    for (const bill of proof.bills) documents.push({ ...record, id: bill.id, kind: 'Bill', date: bill.issueDate, amount: bill.rent + bill.water });
    if (!state.close) continue;
    const { totals: value } = proof;
    totals.received += proof.receipts.filter(row => !row.reversed).reduce((sum, receipt) => sum + receipt.amount, 0);
    totals.collected += value.rent;
    totals.due += value.due;
    totals.protected += value.protected;
    totals.available += value.available;
    totals.repairs += value.repairs;
    totals.rent += value.rent;
    totals.water += value.water;
    totals.deposits += value.deposit;
    totals.credit += value.credit;
    totals.agencyFee += value.fee;
    for (const receipt of proof.receipts) {
      const summary = { ...record, id: receipt.id, kind: 'Receipt', rail: receipt.rail, date: receipt.date,
        amount: receipt.amount, rent: receipt.rent, reversed: !!receipt.reversed };
      documents.push(summary);
      if (!receipt.reversed) receipts.push(summary);
    }
    const open = proof.outstandingBills ?? proof.bills.map(bill => ({ ...bill, rent: bill.rent - bill.rentPaid, water: bill.water - bill.waterPaid }));
    for (const bill of open.filter(bill => bill.rent || bill.water)) {
      const days = Math.max(0, Math.round((Date.parse(cutoff) - Date.parse(bill.due)) / 86_400_000));
      arrears.push({ ...record, id: bill.id, unit: [bill.block, bill.code].filter(Boolean).join(' / '),
        due: bill.due, days, amount: bill.rent + bill.water });
    }
    const statement = { ...record, id: state.close.statementId, kind: 'Statement', date: state.close.approvedAt.slice(0, 10),
      amount: value.available, repairs: value.repairs, fee: value.fee, protected: value.protected };
    statements.push(statement);
    documents.push(statement);
  }
  for (const ctx of operational.filter(scope)) {
    if (occupancy.has(ctx.id) || !ctx.data.units.length) continue;
    const date = cutoff < today ? cutoff : today;
    const occupied = new Set(ctx.data.tenancies.filter(lease => lease.terms.some(term => covers(term, date))).map(lease => lease.unit)).size;
    occupancy.set(ctx.id, { property: ctx.config.property, propertyId: ctx.id, total: ctx.data.units.length, occupied, period });
  }
  for (const ctx of operational.filter(row => row.member.role === 'desk' && scope(row))) {
    const filed = deskBooks.filter(row => row.propertyId === ctx.id && row.state.config.period === period && !selected.some(book => book.id === row.id));
    for (const { state, id } of filed) {
      const record = { property: ctx.config.property, propertyId: ctx.id, bookId: id, period };
      for (const bill of state.issued.bills) {
        documents.push({ ...record, id: bill.id, kind: 'Bill', date: bill.issueDate, amount: bill.rent + bill.water,
          print: { title: 'Rent bill', rows: [['Unit', [bill.block, bill.code].filter(Boolean).join(' / ')], ['Tenant', bill.name],
            ['Collection reference', bill.reference], ['Due date', bill.due], ['Rent', bill.rent], ['Fixed utility', bill.water], ['Amount', bill.rent + bill.water]] } });
      }
      for (const receipt of state.close?.snapshot.proof.receipts ?? []) {
        documents.push({ ...record, id: receipt.id, kind: 'Receipt', date: receipt.date, amount: receipt.amount, reversed: !!receipt.reversed,
          print: { title: 'Payment receipt', rows: [['Unit', [receipt.block, receipt.unit].filter(Boolean).join(' / ')], ['Transaction', receipt.key],
            ['Amount', receipt.amount], ...(receipt.reversed ? [['Status', 'Reversed']] : [])] } });
      }
    }
  }
  const choices = new Map(operational.map(ctx => [ctx.id, ctx.config.property]));
  for (const row of books) choices.set(row.propertyId, row.state.config.property);
  return { period, periods, properties: [...choices].map(([id, name]) => ({ id, name })), totals, receipts, arrears,
    occupancy: [...occupancy.values()], statements, documents, books: selected.map(({ id, stage, state, propertyId }) =>
      ({ id, stage, propertyId, property: state.config.property, period, approved: !!state.close, proof: state.issued ? readFileStats(state.rentFile) : null })),
    trend: [...months.values()].sort((a, b) => a.period.localeCompare(b.period)).slice(-12),
    approved: selected.filter(row => row.state.close).length,
  };
}
