import { readFileSync } from 'node:fs';
import { apiRoute } from '../../shared/api.mjs';
import { businessDate } from './scenarios.mjs';

const uuid = '[a-f0-9-]{36}';
const rootReads = new Set(['/session', '/properties', '/books', '/workspace', '/portfolio', '/work-queue', '/learning', '/search']);
const recordRead = new RegExp('^/(?:properties/' + uuid + '(?:/operations(?:/rent-roll)?)?|books/' + uuid + '(?:/procedures|/evidence/[a-z0-9-]{1,64})?)$');
const bookCommand = new RegExp('^/books/(' + uuid + ')/commands/([a-z-]+)$');
const operation = new RegExp('^/properties/' + uuid + '/operations/([a-z-]+)$');
const procedure = new RegExp('^/books/' + uuid + '/procedures/' + uuid + '$');
const bookActions = new Set(['rent-roll', 'archive-rent-roll', 'issue-bills', 'bank', 'paybill', 'prepare-close', 'return-close', 'approve-close', 'confirm-payout', 'start-next-month']);

export class DemoError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

const fixtureURL = name => new URL('../../docs/fixtures/' + name + '.csv', import.meta.url);
const files = new Map(['rent_roll', 'paybill_statement', 'bank_agency', 'bank_owner', 'bank_july_agency']
  .map(name => [name, readFileSync(fixtureURL(name), 'utf8')]));
const fixture = name => ({ name: name + '.csv', csv: files.get(name), source: 'Acacia demo sample evidence' });
const accepted = input => ({ confirm: input.confirm === true });

function bookInput(command, input, book) {
  if (command === 'rent-roll' || command === 'bank' || command === 'paybill') {
    if (input.sample !== true) throw new DemoError('Use the sample CSV provided for this demo.', 403);
    const agency = book.config.mode === 'agency_managed';
    const june = book.config.period === '2026-06';
    if (command === 'rent-roll') return fixture('rent_roll');
    if (command === 'paybill') return { ...fixture('paybill_statement'), csv: june ? files.get('paybill_statement') : files.get('paybill_statement').split(/\r?\n/, 1)[0] + '\n',
      opening: book.opening?.cash.paybill ?? 0, closing: book.opening?.cash.paybill ?? 0 };
    if (june) return { ...fixture(agency ? 'bank_agency' : 'bank_owner'), opening: 0, closing: agency ? 4_040_000 : 4_200_000 };
    if (agency && book.config.period === '2026-07' && !book.opening?.payouts?.length) {
      return { ...fixture('bank_july_agency'), opening: book.opening?.cash.bank ?? 4_040_000, closing: 2_400_000 };
    }
    const file = fixture(agency ? 'bank_agency' : 'bank_owner');
    return { ...file, csv: file.csv.split(/\r?\n/, 1)[0] + '\n', opening: book.opening?.cash.bank ?? 0, closing: book.opening?.cash.bank ?? 0 };
  }
  if (command === 'approve-close') return { ...accepted(input), digest: input.digest };
  if (command === 'confirm-payout') {
    if (input.key !== 'DEMO-BANK-PAYOUT' || input.upload) throw new DemoError('Choose the sample 3 July bank debit.', 403);
    return { ...accepted(input), key: input.key };
  }
  return accepted(input);
}

const opInputs = {
  'repair-create': input => ({ unit: input.unit, priority: input.priority, title: 'Kitchen tap leaks', detail: 'The tap drips when closed.' }),
  'repair-update': input => ({ id: input.id, assignee: input.assignee, status: input.status,
    note: input.note ? 'Sample staff update for the repair.' : '',
    tenantNote: input.tenantNote ? 'The caretaker repaired the kitchen tap.' : '' }),
  'field-note': input => ({ unit: input.unit, kind: input.kind, note: 'Sample observation from the Acacia inspection.' }),
  'payment-enquiry': () => ({ date: businessDate, amount: 160_000, reference: 'DEMO-UNMATCHED-01', detail: 'Sample payment awaiting verification.' }),
  'payment-evidence': input => ({ tenancy: input.tenancy, date: businessDate, amount: 160_000, reference: 'DEMO-UNMATCHED-01', detail: 'Sample payment awaiting verification.' }),
  'thread-create': input => ({ to: input.to, title: 'Acacia unit inspection', body: 'Please inspect the unit during the sample visit.' }),
  'thread-reply': input => ({ id: input.id, body: 'The inspection is complete. I recorded the sample findings.' }),
  'notice-draft': input => ({ tenancy: input.tenancy, locale: input.locale, title: 'Acacia portal notice',
    body: 'This is a fictional notice. Open Balance and History to see your sample records.' }),
  ...Object.fromEntries(['thread-read', 'notice-send', 'alert-read'].map(action => [action, input => ({ id: input.id })])),
};

function object(value) {
  return value && typeof value === 'object' && !Array.isArray(value);
}

export function canRead(path) {
  return rootReads.has(path) || recordRead.test(path);
}

export async function allowedSubmission(pathname, body, getBook) {
  const path = apiRoute(pathname);
  const book = bookCommand.exec(path ?? '');
  const action = operation.exec(path ?? '')?.[1];
  if (book && bookActions.has(book[2]) || action && Object.hasOwn(opInputs, action)) {
    if (!object(body.input)) throw new DemoError('Include the reviewed version and action.', 400);
    const input = book
      ? bookInput(book[2], body.input, ['rent-roll', 'bank', 'paybill'].includes(book[2]) ? await getBook(book[1]) : null)
      : opInputs[action](body.input);
    return { version: body.version, input };
  }
  if (path === '/learning') return { key: body.key, version: body.version, action: body.action, position: body.position };
  if (path === '/work-queue/seen') return { id: body.id };
  if (procedure.test(path ?? '') && ['return', 'publish'].includes(body.action)) {
    return { action: body.action, revision: body.revision, ...(body.action === 'return' && { note: 'Please verify the sample records again.' }) };
  }
  throw new DemoError('This action is unavailable in the fictional demo. Use the prepared scenarios to try changes.', 403);
}
