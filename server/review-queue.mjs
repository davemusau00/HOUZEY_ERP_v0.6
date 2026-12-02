import { readableBooks } from './books/repository.mjs';
import { all } from './db/queries.mjs';
import { requireInput } from './books/inputs.mjs';
import { remittable } from '../shared/finance.mjs';

function nextBookAction(book) {
  const { stage, config, role } = book;
  const { mode } = config;
  const operator = role === 'owner';
  const approver = mode === 'owner_managed' ? operator : role === 'reviewer';
  const prepares = operator || role === 'maker';
  if (stage === 'setup' && prepares) return ['Stage the rent roll', 'rent-roll'];
  if (stage === 'rent_review' && approver) return ['Review and issue rent bills', 'rent-roll'];
  if (stage === 'issued' && prepares) return ['Reconcile collection accounts', 'reconciliation'];
  if (stage === 'review' && approver) return ['Review the month-end close', 'close'];
  if (stage === 'closed' && !book.successor) {
    if (role === 'reviewer' && mode === 'agency_managed' && !book.payout &&
      remittable({ totals: { available: book.payable }, pendingPayouts: book.pendingPayouts }) > 0) {
      return ['Check external owner remittance', 'remittance'];
    }
    if (operator && config.next.startsWith('20')) return ['Open the next reporting month', 'next-month'];
  }
  return null;
}

export async function reviewQueue(db, subject, knownBooks) {
  const [books, procedures] = await Promise.all([
    knownBooks ?? readableBooks(db, subject),
    all(db, `select p.id, p.book_id as bookId, p.title, p.updated_at as since
      from pilot_procedure p join pilot_member m on m.book_id=p.book_id
      where m.subject=? and m.role='reviewer' and p.status='in_review'`, subject),
  ]);
  const records = new Map(books.map(book => [book.id, book]));
  const detail = book => ({ bookId: book.id, propertyId: book.propertyId, property: book.config.property, period: book.config.period,
    version: book.version, role: book.role });
  const tasks = books.flatMap(book => {
    const action = nextBookAction(book);
    if (!action) return [];
    const [title, section] = action;
    return [{ id: book.id + ':' + section, kind: 'book', title, section, since: book.since, ...detail(book) }];
  });
  for (const procedure of procedures) {
    const book = records.get(procedure.bookId);
    if (!book) continue;
    tasks.push({ ...detail(book), id: procedure.id, kind: 'procedure', title: 'Review procedure', summary: procedure.title, since: procedure.since });
  }
  return tasks.sort((a, b) => a.since.localeCompare(b.since) || a.id.localeCompare(b.id));
}

export const taskKey = task => task.id + '@' + task.since;

export async function markQueueSeen(db, subject, input) {
  requireInput(typeof input.id === 'string' && input.id.length <= 160, 'Choose a finance notification.');
  const tasks = await reviewQueue(db, subject);
  requireInput(tasks.some(task => taskKey(task) === input.id), 'This finance notification is no longer available.', 404);
  await db.prepare('insert into erp_queue_seen(subject,task_key) values(?,?) on conflict do nothing').bind(subject, input.id).run();
  return { id: input.id, read: true };
}
