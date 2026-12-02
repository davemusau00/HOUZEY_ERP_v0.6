import { digest } from '../books/commands.mjs';
import { PilotError, requireInput } from '../books/inputs.mjs';
import { readableBooks } from '../books/repository.mjs';
import { reviewQueue, taskKey } from '../review-queue.mjs';
import { all, one } from '../db/queries.mjs';
import { moneyRoles, portalRoles, staffRoles, teamRoles, walkRoles } from '../../shared/operations.mjs';
import { accessibleProperties, canReadThread, emptyOperations, propertyContext, team, tenancyUnits, visibleRepair } from './access.mjs';
import { applyOperation } from './actions.mjs';
import { portalFinance, proofFor, propertyBooks, receiptSummary, receiptTenancy } from './book-data.mjs';
import { filedRegister } from './register.mjs';

const publicUnit = ({ id, code, block, type }) => ({ id, code, block, type });
const leases = (data, id) => data.tenancies.filter(row => !id || row.id === id);
const messageView = (thread, subject) => ({
  id: thread.id, title: thread.title, updated: thread.updated, unread: thread.read[subject] !== thread.messages.at(-1).id,
  messages: thread.messages.map(message => ({ id: message.id, by: message.by, body: message.body, at: message.at, mine: subject === message.subject })),
});
const alertsFor = ({ data, member }) => data.alerts.filter(row => row.subject === member.subject).map(({ subject, ...row }) => row);

export async function operationView(db, id, subject) {
  const ctx = await propertyContext(db, id, subject);
  const { role, scope } = ctx.member;
  const { config, data } = ctx;
  const internal = staffRoles.includes(role);
  const field = role === 'caretaker';
  const staffMoney = moneyRoles.includes(role);
  const units = internal ? data.units : data.units.filter(unit => tenancyUnits(ctx).includes(unit.id)).map(publicUnit);
  const assigned = data.repairs.filter(repair => visibleRepair(ctx, repair));
  const repairs = role === 'tenant' ? assigned.map(({ id, title, detail, reporter, priority, status, at, updated, history }) => ({
    id, title, detail: reporter === subject ? detail : '', priority, status, at, updated,
    history: history.map(({ status, at, tenantNote }) => ({ status, at, tenantNote })),
  })) : assigned.map(({ reporter, tenancy, history, ...row }) => ({ ...row, ...(internal && { tenancy }), history }));
  const directory = teamRoles.includes(role) ? team(data, ctx.owner) : [];
  const people = directory.map(({ name, role, subject }) => ({ name, role, subject }));
  const view = { id, version: ctx.version, property: config.property, role, mode: config.mode,
    units, repairs, alerts: alertsFor(ctx),
    tenancies: internal ? leases(data).map(lease => walkRoles.includes(role) ? lease : { ...lease, contact: undefined })
      : role === 'tenant' ? leases(data, scope).map(({ contact, ...lease }) => lease) : [],
    fieldNotes: internal ? data.fieldNotes : field ? data.fieldNotes.filter(note => note.author === subject) : [],
    enquiries: staffMoney || role === 'desk' ? data.enquiries : role === 'tenant'
      ? data.enquiries.filter(row => row.tenancy === scope).map(({ origin, detail, ...row }) => row) : [],
    expenses: staffMoney || role === 'manager' ? data.expenses.map(({ maker, ...row }) => ({ ...row, mine: maker === subject })) : [],
    deliveries: walkRoles.includes(role) ? data.deliveries : role === 'tenant'
      ? data.deliveries.filter(notice => notice.tenancy === scope && notice.status === 'delivered') : [],
    settings: internal || role === 'tenant' ? data.settings : {},
    threads: data.threads.filter(row => canReadThread(ctx, row)).map(row => messageView(row, subject)).sort((a, b) => b.updated.localeCompare(a.updated)),
    people,
  };
  if (role === 'operator') view.grants = data.grants;
  if (['operator', 'manager'].includes(role)) {
    const file = await filedRegister(db, id);
    view.filed = file ? { period: file.period, bookId: file.bookId, count: file.rows.length } : null;
    if (role === 'operator') view.propertyCode = config.propertyCode;
    view.assignees = directory.filter(row => ['operator', 'manager', 'caretaker'].includes(row.role))
      .map(({ name, role, subject, units }) => ({ name, role, subject, units }));
  }
  if (staffMoney && data.enquiries.some(row => row.status === 'new')) {
    view.receipts = (await propertyBooks(db, id)).filter(({ state }) => state.close).flatMap(book => {
      const proof = proofFor(book.state);
      return proof.receipts.filter(receipt => !receipt.reversed && data.enquiries.some(row => row.status === 'new' &&
        row.tenancy === receiptTenancy(receipt, book.state, proof) && row.reference.toUpperCase() === receipt.key.toUpperCase() && row.amount === receipt.amount && row.date === receipt.date))
        .map(receipt => ({ ...receiptSummary(book, receipt), tenancy: receiptTenancy(receipt, book.state, proof) }));
    });
  }
  if (portalRoles.includes(role)) view.finance = await portalFinance(db, ctx);
  if (staffMoney && data.expenses.some(row => row.status === 'approved')) {
    const books = await propertyBooks(db, id);
    view.postedExpenses = books.filter(({ state }) => state.close).flatMap(({ id, state }) =>
      (state.statements.bank?.rows ?? []).filter(row => row.type === 'repair_debit').map(row =>
        ({ id, reference: row.reference, date: row.date, amount: -row.amount })));
  }
  return view;
}

async function ensureState(db, ctx) {
  if (ctx.legacy) {
    await db.prepare('insert into erp_property(id,owner_subject,created_at,settings_json) values(?,?,?,?) on conflict(id) do nothing')
      .bind(ctx.id, ctx.owner.subject, ctx.legacy.created_at, JSON.stringify(ctx.config)).run();
  }
  if (ctx.version === 0) {
    await db.prepare('insert into erp_operations(property_id,data_json) values(?,?) on conflict(property_id) do nothing')
      .bind(ctx.id, JSON.stringify(emptyOperations())).run();
  }
}

export async function updateOperations(db, id, subject, action, body, key, businessDate) {
  const ctx = await propertyContext(db, id, subject);
  const { input = {}, version } = body;
  requireInput(Number.isInteger(version) && version >= 0 && input && typeof input === 'object' && !Array.isArray(input),
    'Include an operation and the version you reviewed.', 400);
  const fingerprint = await digest(JSON.stringify({ action, version, input }));
  const saved = () => one(db, 'select fingerprint, revision, summary, target from erp_operations_event where property_id=? and actor=? and client_key=?', id, subject, key);
  const replay = row => {
    requireInput(row.fingerprint === fingerprint, 'This request key belongs to a different action.', 409);
    return { version: row.revision, summary: row.summary, target: row.target };
  };
  const existing = await saved();
  if (existing) return replay(existing);
  requireInput(version === ctx.version, 'The property changed. Refresh, review the update and try again.', 409);
  const at = new Date().toISOString();
  const { summary, target = null } = await applyOperation(db, ctx, action, input, at, businessDate);
  const json = JSON.stringify(ctx.data);
  requireInput(new TextEncoder().encode(json).length <= 1_500_000, 'This property has reached its operations storage limit.', 409);
  await ensureState(db, ctx);
  const next = version + 1;
  const statements = [
    db.prepare('insert into erp_operations_event(property_id,revision,actor,action,client_key,fingerprint,event_at,summary,target) select property_id,?,?,?,?,?,?,?,? from erp_operations where property_id=? and version=?')
      .bind(next, subject, action, key, fingerprint, at, summary, target, id, version),
    db.prepare('update erp_operations set version=?, data_json=? where property_id=? and version=? and exists (select 1 from erp_operations_event where property_id=? and revision=? and actor=? and client_key=?)')
      .bind(next, json, id, version, id, next, subject, key),
  ];
  try {
    const result = await db.batch(statements);
    if (result[1].meta.changes === 1) return { version: next, summary, target };
  } catch (error) {
    const prior = await saved();
    if (prior) return replay(prior);
    throw error;
  }
  const prior = await saved();
  if (prior) return replay(prior);
  throw new PilotError(409, 'The property changed. Refresh, review the update and try again.');
}

export function operationTasks(ctx) {
  const { id: propertyId, config, member, data } = ctx;
  const { role, subject } = member;
  const task = (row, view, group, label, mine, detail) => ({ propertyId, property: config.property, target: row.id,
    view, group, label, mine, detail, at: row.updated ?? row.at });
  const tasks = [];
  if (['operator', 'manager', 'desk', 'caretaker'].includes(role)) {
    tasks.push(...data.repairs.filter(row => visibleRepair(ctx, row) && row.status !== 'closed').map(row =>
      task(row, role === 'caretaker' ? 'portal' : 'repairs', 'Repairs', row.title, row.assignee === subject || !row.assignee && (row.reporter === subject || ['operator', 'manager'].includes(role)), row.priority)));
  }
  if (moneyRoles.includes(role)) {
    tasks.push(...data.enquiries.filter(row => row.status === 'new').map(row =>
      task(row, 'payments', 'Payment enquiries', 'Review ' + row.reference, true)));
    tasks.push(...data.expenses.filter(row => row.status === 'review' || row.status === 'returned' && row.maker === subject).map(row =>
      task(row, 'owner-finance', 'Expenses', row.title, row.status === 'returned' || config.mode !== 'agency_managed' || row.maker !== subject, row.status)));
    tasks.push(...data.tenancies.filter(row => row.movedOut && !row.movedOut.financeReviewed).map(row =>
      task({ ...row, at: row.movedOut.at }, 'tenants', 'Move-outs', 'Review move-out', true, row.name)));
  }
  if (walkRoles.includes(role)) tasks.push(...data.deliveries.filter(row => row.status === 'failed').map(row =>
    task(row, 'messages', 'Notices', 'Retry ' + row.title, true)));
  return tasks;
}

export async function workspace(db, subject) {
  const [properties, books] = await Promise.all([accessibleProperties(db, subject), readableBooks(db, subject)]);
  const active = properties.map(({ id, config, member }) => ({ id, name: config.property, role: member.role }));
  const staff = !active.length || active.some(row => staffRoles.includes(row.role)) || books.length > 0;
  const [financeTasks, reads] = await Promise.all([
    reviewQueue(db, subject, books), all(db, 'select task_key from erp_queue_seen where subject=?', subject),
  ]);
  const seen = new Set(reads.map(row => row.task_key));
  const activityEntries = await Promise.all(properties.filter(ctx => staffRoles.includes(ctx.member.role)).map(async ctx => {
    const recent = await all(db, "select revision, summary, event_at as at from erp_operations_event where property_id=? and action not in ('thread-create','thread-reply','thread-read','alert-read') order by revision desc limit 8", ctx.id);
    return recent.map(row => ({ ...row, property: ctx.config.property, propertyId: ctx.id }));
  }));
  const alerts = properties.flatMap(ctx => alertsFor(ctx).map(alert => ({
    ...alert, propertyId: ctx.id, version: ctx.version, property: ctx.config.property,
  })));
  alerts.push(...financeTasks.map(task => ({ task, id: taskKey(task), property: task.property, title: task.title,
    at: task.since, read: seen.has(taskKey(task)) })));
  return { properties: active, alerts: alerts.sort((a, b) => b.at.localeCompare(a.at)),
    staff, books: books.length, financeTasks, tasks: properties.flatMap(operationTasks).sort((a, b) => (b.at ?? '').localeCompare(a.at ?? '')),
    activity: activityEntries.flat().sort((a, b) => b.at.localeCompare(a.at)).slice(0, 12),
  };
}
