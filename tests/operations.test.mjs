import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { openLocalDatabase } from '../server/db/sqlite.mjs';
import { apiRequest } from '../server/http.mjs';

const origin = 'https://houzey.test';
const owner = 'acacia-operator';
const manager = 'acacia-manager';
const clerk = 'acacia-finance';
const checker = 'acacia-reviewer';
const firstTenant = 'tenant-jane';
const secondTenant = 'tenant-ali';
const caretaker = 'field-sam';
const delegated = 'owner-delegate';
const outsider = 'unrelated-account';
const propertyConfig = {
  property: 'Acacia Court', propertyCode: 'ACACIA', mode: 'owner_managed',
  owner: 'Acacia Owner', operator: 'Acacia Property Services', mandate: 'AUTH-2026',
  bankAlias: 'acacia-bank', paybillAlias: 'acacia-paybill', feeBps: 0,
};

async function call(db, path, { subject = owner, body, status = 200, key = crypto.randomUUID() } = {}) {
  const request = new Request(origin + '/api/v1' + path, body === undefined ? {} : {
    method: 'POST', headers: { origin, 'content-type': 'application/json', 'idempotency-key': key }, body: JSON.stringify(body),
  });
  const response = await apiRequest(request, db, { id: subject });
  const result = await response.json();
  assert.equal(response.status, status, JSON.stringify(result).slice(0, 550));
  return result;
}

const create = (db, config = propertyConfig) => call(db, '/properties', { body: config, status: 201 });
const opPath = p => '/properties/' + p.id + '/operations';
const view = (db, p, subject = owner) => call(db, opPath(p), { subject });
const leaseBody = (unit, name, reference) => ({ unit, name, reference, contact: 'VERIFIED-CONTACT-' + reference,
  locale: 'en', start: '2026-01-01', end: '', rent: 1_000_000, water: 0, deposit: 500_000, dueDay: 5 });

async function ops(db, property, action, input, options = {}) {
  const subject = options.subject ?? owner;
  const version = options.version ?? (await view(db, property, subject)).version;
  return call(db, opPath(property) + '/' + action, { ...options, subject, body: { version, input } });
}

async function grant(db, property, subject, role, scope, units) {
  await ops(db, property, 'draft-grant', { subject, role, name: subject, scope, units });
  const draft = (await view(db, property)).grants.find(row => row.subject === subject && !row.revoked);
  await ops(db, property, 'grant-activate', { id: draft.id });
  return draft.id;
}

const addUnit = (db, p, code) => ops(db, p, 'unit-save', { code, block: 'A', type: 'Apartment', rent: 1_000_000 });
const addLease = (db, p, unit, name, reference) => ops(db, p, 'lease-create', leaseBody(unit, name, reference));
const openBook = (db, p, period = '2026-06') => call(db, '/properties/' + p.id + '/books', { body: { period, version: p.version }, status: 201 });
const bookAction = (db, book, action, input, { subject, status } = {}) => call(db, '/books/' + book.id + '/commands/' + action, {
  subject, status, body: { version: book.version, input },
});

async function issue(db, p, book, preparer = owner, approver = owner) {
  const roll = await call(db, opPath(p) + '/rent-roll?period=' + book.config.period, { subject: preparer });
  const draft = await bookAction(db, book, 'rent-roll', roll, { subject: preparer });
  return bookAction(db, draft, 'issue-bills', { confirm: true }, { subject: approver });
}

const header = 'account_alias,value_date,transaction_key,reference,event_type,currency,amount_minor,transfer_id\n';
const statement = (db, book, rail, rows, opening, closing) => bookAction(db, book, rail, {
  name: rail + '.csv', csv: header + rows.map(row => row.join(',') + '\n').join(''), source: 'Official test evidence', opening, closing,
});
const closeBook = async (db, book) => {
  book = await bookAction(db, book, 'prepare-close', { confirm: true });
  return bookAction(db, book, 'approve-close', { confirm: true, digest: book.candidate.digest });
};
async function firstClosed(db, p, tenantReference = 'JANE01') {
  const book = await issue(db, p, await openBook(db, p));
  const paybill = await statement(db, book, 'paybill', [], 0, 0);
  const bank = await statement(db, paybill, 'bank', [
    ['acacia-bank', '2026-06-05', 'BNK-JUNE', tenantReference, 'credit', 'KES', 1_200_000, ''],
    ['acacia-bank', '2026-06-06', 'DEP-JUNE', tenantReference, 'deposit_credit', 'KES', 500_000, ''],
  ], 0, 1_700_000);
  return closeBook(db, bank);
}

test('unit and tenancy history drives rent drafts with overlap, approval and archival controls', async () => {
  const db = openLocalDatabase();
  try {
    const p = await create(db, { ...propertyConfig, mode: 'agency_managed', feeBps: 800 });
    const unit = (await addUnit(db, p, '101')).target;
    const lease = (await addLease(db, p, unit, 'Jane Tenant', 'JANE01')).target;
    await ops(db, p, 'lease-create', leaseBody(unit, 'Overlapping tenant', 'OTHER'), { status: 422 });
    await grant(db, p, clerk, 'finance');
    const book = await openBook(db, p);
    let draft = await bookAction(db, book, 'add-reviewer', { subject: checker });
    const roll = await call(db, opPath(p) + '/rent-roll?period=2026-06', { subject: clerk });
    assert.match(roll.csv, /JANE01/);
    draft = await bookAction(db, draft, 'rent-roll', roll, { subject: clerk });
    assert.equal(draft.role, 'maker');
    const bell = (await call(db, '/workspace', { subject: checker })).alerts.find(row => row.task?.bookId === draft.id);
    assert.equal(bell?.read, false);
    await call(db, '/work-queue/seen', { body: { id: bell.id }, subject: outsider, status: 404 });
    await call(db, '/work-queue/seen', { body: { id: bell.id }, subject: checker });
    assert.equal((await call(db, '/workspace', { subject: checker })).alerts.find(row => row.id === bell.id).read, true);
    await bookAction(db, draft, 'issue-bills', { confirm: true }, { subject: clerk, status: 403 });
    draft = await bookAction(db, draft, 'archive-rent-roll', { confirm: true }, { subject: clerk });
    assert.equal(draft.stage, 'setup');
    assert.equal(draft.audit.some(row => row.file === roll.name), true);
    const issued = await issue(db, p, draft, clerk, checker);
    assert.equal(issued.issued.bills[0].tenancy, lease);
    assert.equal((await call(db, '/search?q=JANE01', { subject: clerk })).results.some(row => row.kind === 'bill'), true);
    await ops(db, p, 'lease-renew', { id: lease, start: '2026-07-01', rent: 1_100_000 });
    await ops(db, p, 'lease-move-out', { id: lease, date: '2026-08-17', note: 'Keys accepted' });
    await call(db, opPath(p) + '/rent-roll?period=2026-08', { status: 422 });
    assert.equal((await call(db, '/workspace', { subject: clerk })).tasks.some(row => row.group === 'Move-outs'), true);
    await ops(db, p, 'move-out-review', { id: lease, note: 'Review the funded deposit on the next open book.' }, { subject: clerk });
    assert.equal((await view(db, p)).tenancies[0].terms.length, 2);
    const id = (await view(db, p)).grants.find(row => row.subject === clerk).id;
    await ops(db, p, 'grant-revoke', { id });
    await call(db, '/books/' + book.id, { subject: clerk, status: 404 });
    await call(db, opPath(p), { subject: outsider, status: 404 });
  } finally { db.close(); }
});

test('repairs, field notes, messages and notices persist across signed-in roles and restarts', async () => {
  const folder = mkdtempSync(join(tmpdir(), 'houzey-operations-'));
  const file = join(folder, 'local.sqlite');
  let db = openLocalDatabase(file);
  try {
    const p = await create(db);
    const one = (await addUnit(db, p, '101')).target;
    const two = (await addUnit(db, p, '102')).target;
    const jane = (await addLease(db, p, one, 'Jane Tenant', 'JANE01')).target;
    const ali = (await addLease(db, p, two, 'Ali Tenant', 'ALI02')).target;
    await grant(db, p, manager, 'manager');
    await grant(db, p, firstTenant, 'tenant', jane);
    const aliGrant = await grant(db, p, secondTenant, 'tenant', ali);
    await grant(db, p, caretaker, 'caretaker', null, [one]);
    const repair = await ops(db, p, 'repair-create', { unit: two, title: 'Leaking tap', detail: 'Tap in kitchen', priority: 'urgent' }, { subject: firstTenant });
    assert.equal((await view(db, p, manager)).repairs[0].unit, one);
    assert.deepEqual((await view(db, p, secondTenant)).repairs, []);
    await ops(db, p, 'repair-update', { id: repair.target, status: 'assigned', assignee: caretaker }, { subject: manager });
    await ops(db, p, 'repair-update', { id: repair.target, status: 'done', note: 'Stockroom code: internal', tenantNote: 'Tap fixed' }, { subject: caretaker });
    await ops(db, p, 'field-note', { unit: one, kind: 'Inspection', note: 'Checked water pressure.' }, { subject: caretaker });
    await ops(db, p, 'repair-update', { id: repair.target, status: 'closed' }, { subject: manager });
    const version = (await view(db, p, manager)).version;
    const options = { subject: manager, version, key: 'team-message-retry-0001' };
    const message = { to: caretaker, title: 'Work order follow-up', body: 'Thanks for going on site.' };
    const sent = await ops(db, p, 'thread-create', message, options);
    const replay = await ops(db, p, 'thread-create', message, options);
    assert.deepEqual(sent, replay);
    await ops(db, p, 'thread-create', { ...message, title: 'New title' }, { ...options, status: 409 });
    const incoming = (await view(db, p, caretaker)).threads[0];
    assert.equal(incoming.unread, true);
    assert.deepEqual((await view(db, p, owner)).threads, []);
    await ops(db, p, 'thread-read', { id: sent.target }, { subject: caretaker });
    await ops(db, p, 'thread-reply', { id: sent.target, body: 'Done and inspected.' }, { subject: caretaker });
    await ops(db, p, 'grant-revoke', { id: aliGrant });
    await ops(db, p, 'notice-draft', { tenancy: ali, title: 'Rent reminder', body: 'Review your balance.', locale: 'en' }, { subject: manager });
    const notice = (await view(db, p, manager)).deliveries[0];
    await ops(db, p, 'notice-send', { id: notice.id }, { subject: manager });
    assert.equal((await view(db, p)).deliveries[0].status, 'failed');
    await grant(db, p, secondTenant, 'tenant', ali);
    await ops(db, p, 'notice-send', { id: notice.id }, { subject: manager });
    db.close();
    db = openLocalDatabase(file);
    const tenantView = await view(db, p, firstTenant);
    assert.equal(tenantView.repairs[0].status, 'closed');
    assert.equal(JSON.stringify(tenantView).includes('Stockroom code'), false);
    assert.equal(tenantView.fieldNotes.length, 0);
    assert.equal((await view(db, p, caretaker)).fieldNotes.length, 1);
    assert.equal((await view(db, p, secondTenant)).deliveries[0].status, 'delivered');
    assert.equal((await view(db, p, manager)).threads[0].messages.length, 2);
    const notification = (await call(db, '/workspace', { subject: manager })).alerts.find(row => row.target === sent.target);
    assert.equal(notification.read, false);
    await ops(db, p, 'alert-read', { id: notification.id }, { subject: manager });
    assert.equal((await call(db, '/workspace', { subject: manager })).alerts.find(row => row.id === notification.id).read, true);
    await ops(db, p, 'alert-read', { id: notification.id }, { subject: caretaker, status: 404 });
  } finally { db.close(); rmSync(folder, { recursive: true, force: true }); }
});

test('portals and document reports project approved records with isolated tenancy and property scope', async () => {
  const db = openLocalDatabase();
  try {
    const p = await create(db);
    const unit = (await addUnit(db, p, '101')).target;
    const jane = (await addLease(db, p, unit, 'Jane Tenant', 'JANE01')).target;
    const unitTwo = (await addUnit(db, p, '102')).target;
    const ali = (await addLease(db, p, unitTwo, 'Ali Tenant', 'ALI02')).target;
    await grant(db, p, firstTenant, 'tenant', jane);
    await grant(db, p, secondTenant, 'tenant', ali);
    await grant(db, p, delegated, 'delegate');
    await grant(db, p, 'front-desk', 'desk');
    const closed = await firstClosed(db, p);
    const receipt = closed.proof.receipts.find(row => row.key === 'BNK-JUNE');
    const enquiry = (await ops(db, p, 'payment-enquiry', { reference: 'BNK-JUNE', amount: 1_200_000, date: '2026-06-05' }, { subject: firstTenant })).target;
    const wrong = (await ops(db, p, 'payment-enquiry', { reference: 'BNK-JUNE', amount: 1_200_000, date: '2026-06-05' }, { subject: secondTenant })).target;
    await ops(db, p, 'payment-decision', { id: wrong, decision: 'verified', book: closed.id, receipt: receipt.id, reply: 'Wrong match' }, { status: 422 });
    await ops(db, p, 'payment-decision', { id: enquiry, decision: 'verified', book: closed.id, receipt: receipt.id, reply: 'Found your receipt.' });
    const tenant = await view(db, p, firstTenant);
    assert.equal(tenant.finance.bills.length, 1);
    assert.equal(tenant.finance.receipts.length, 2);
    assert.equal(tenant.enquiries[0].receipt.id, receipt.id);
    assert.equal(tenant.tenancies.some(row => row.id === ali), false);
    assert.deepEqual((await view(db, p, secondTenant)).finance.receipts, []);
    const delegate = await view(db, p, delegated);
    assert.equal(delegate.finance.statements[0].statementId, closed.close.statementId);
    assert.deepEqual(delegate.tenancies, []);
    await call(db, '/books/' + closed.id, { subject: delegated, status: 404 });
    await call(db, '/books/' + closed.id + '/evidence/' + closed.rentFile.id, { subject: firstTenant, status: 404 });
    const report = await call(db, '/portfolio?period=2026-06');
    assert.equal(report.totals.billed, 2_000_000);
    assert.equal(report.totals.due, 1_000_000);
    assert.equal(report.documents.some(row => row.id === receipt.id), true);
    assert.equal(report.occupancy[0].occupied, 2);
    const desk = await call(db, '/portfolio?period=2026-06', { subject: 'front-desk' });
    assert.ok(desk.documents.some(row => row.kind === 'Receipt' && row.print));
    assert.equal(desk.totals.protected, 0);
    assert.deepEqual(desk.statements, []);
    await call(db, '/books/' + closed.id, { subject: 'front-desk', status: 404 });
    const hidden = await call(db, '/portfolio?period=2026-06', { subject: outsider });
    assert.deepEqual(hidden.documents, []);
  } finally { db.close(); }
});

test('expense approval separates agency makers and finance checkers', async () => {
  const db = openLocalDatabase();
  try {
    const p = await create(db, { ...propertyConfig, mode: 'agency_managed', feeBps: 800 });
    await grant(db, p, clerk, 'finance');
    const id = (await ops(db, p, 'expense-create', { title: 'Replace tap', reference: 'INVOICE-123', amount: 150_000 }, { subject: clerk })).target;
    await ops(db, p, 'expense-decision', { id, decision: 'approved', note: 'Supplier verified' }, { subject: clerk, status: 403 });
    await ops(db, p, 'expense-decision', { id, decision: 'returned', note: 'Check amount' });
    await ops(db, p, 'expense-resubmit', { id, amount: 140_000, title: 'Replace tap and washers' }, { subject: clerk });
    await ops(db, p, 'expense-decision', { id, decision: 'approved', note: 'Supplier verified' });
    assert.equal((await view(db, p, clerk)).expenses[0].status, 'approved');
  } finally { db.close(); }
});

test('transcriptions, deposit refunds, reversals and credit applications reconcile with held cash', async () => {
  const db = openLocalDatabase();
  try {
    const p = await create(db);
    const unit = (await addUnit(db, p, '101')).target;
    const tenancy = (await addLease(db, p, unit, 'Jane Tenant', 'JANE01')).target;
    const june = await firstClosed(db, p);
    const digest = june.close.digest;
    let july = await bookAction(db, june, 'start-next-month', { confirm: true });
    july = await issue(db, p, july);
    july = await statement(db, july, 'paybill', [], 0, 0);
    july = await statement(db, july, 'bank', [
      ['acacia-bank', '2026-07-04', 'REFUND-JULY', 'JANE01', 'deposit_refund_debit', 'KES', -100_000, ''],
      ['acacia-bank', '2026-07-09', 'COLL-JULY', 'JANE01', 'credit', 'KES', 500_000, ''],
    ], 1_700_000, 2_100_000);
    const refundEvidence = july.proof.refunds[0].evidence.id;
    july = await bookAction(db, july, 'record-statement-row', {
      confirm: true, rail: 'bank', type: 'reversal_debit', key: 'REV-JULY', date: '2026-07-10', reference: 'Reversed by bank',
      amount: -500_000, original: 'COLL-JULY', opening: 1_700_000, closing: 1_600_000, source: 'Bank July page 1',
    });
    assert.equal(july.proof.refunds[0].evidence.id, refundEvidence);
    assert.equal(july.proof.receipts.find(row => row.key === 'COLL-JULY').reversed.key, 'REV-JULY');
    await bookAction(db, july, 'apply-held-credit', { tenancy, amount: 210_000, reason: 'Verified tenant instruction' }, { status: 422 });
    july = await bookAction(db, july, 'apply-held-credit', { tenancy, amount: 100_000, reason: 'Verified tenant instruction' });
    const closed = await closeBook(db, july);
    assert.equal(closed.proof.totals.available, 1_100_000);
    assert.equal(closed.proof.totals.credit, 100_000);
    assert.equal(closed.proof.totals.deposit, 400_000);
    assert.equal(closed.proof.totals.bank, 1_600_000);
    assert.equal((await call(db, '/books/' + june.id)).close.digest, digest);
  } finally { db.close(); }
});

test('a linked month can reverse an earlier receipt and reopen its bill without rewriting the approved close', async () => {
  const db = openLocalDatabase();
  try {
    const p = await create(db);
    const unit = (await addUnit(db, p, '101')).target;
    await addLease(db, p, unit, 'Jane Tenant', 'JANE01');
    const june = await firstClosed(db, p);
    let july = await bookAction(db, june, 'start-next-month', { confirm: true });
    july = await issue(db, p, july);
    july = await statement(db, july, 'paybill', [], 0, 0);
    july = await statement(db, july, 'bank', [
      ['acacia-bank', '2026-07-04', 'REVERSE-PREVIOUS', 'Bank reversal', 'reversal_debit', 'KES', -1_200_000, 'BNK-JUNE'],
    ], 1_700_000, 500_000);
    assert.deepEqual(july.proof.blockers, []);
    assert.equal(july.proof.totals.available, 0);
    assert.equal(july.proof.totals.due, 2_000_000);
    assert.equal(july.proof.outstandingBills.some(row => row.id === june.issued.bills[0].id), true);
    july = await closeBook(db, july);
    const next = await bookAction(db, july, 'start-next-month', { confirm: true });
    assert.equal(next.opening.reversible.some(row => row.key === 'BNK-JUNE'), false);
    assert.equal((await call(db, '/books/' + june.id)).close.digest, june.close.digest);
  } finally { db.close(); }
});
