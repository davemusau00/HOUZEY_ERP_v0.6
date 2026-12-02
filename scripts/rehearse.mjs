import { readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { once } from 'node:events';
import worker from '../dist/server/index.js';
import { nodeHandler } from '../server/node.mjs';
import { openLocalDatabase } from '../server/db/sqlite.mjs';

const accounts = [
  ['local-operator', 'Agency operator', 'Properties, Settings and month-end preparation'],
  ['acacia-manager', 'Property manager', 'Repairs, field notes and expenses'],
  ['acacia-preparer', 'Finance preparer', 'Bill drafts, collections and finance evidence'],
  ['acacia-reviewer', 'Finance reviewer', 'Independent approvals and published procedures'],
  ['acacia-desk', 'Front desk', 'Tenancies, document printing and payment evidence'],
  ['acacia-tenant', 'Tenant', 'Balance, payment history and help in two languages'],
  ['acacia-owner', 'Property owner', 'Approved statements and remittances'],
  ['acacia-delegate', 'Delegated owner', 'Approved statements for the assigned property'],
  ['acacia-caretaker', 'Caretaker', 'Assigned units, repair work and offline drafts'],
];
const firstPort = Number(process.env.HOUZEY_REHEARSAL_PORT ?? 8790);
if (!Number.isInteger(firstPort) || firstPort < 1024 || firstPort + accounts.length > 65_536) {
  throw new Error('Choose a HOUZEY_REHEARSAL_PORT with room for nine loopback ports.');
}

const db = openLocalDatabase();
const owner = accounts[0][0];
const reviewer = accounts[3][0];
const origin = 'http://127.0.0.1:' + firstPort;
const servers = [];
const fixture = name => ({ name, csv: readFileSync(new URL('../docs/fixtures/' + name, import.meta.url), 'utf8'), source: 'Acacia rehearsal ' + name });

async function call(path, body, subject = owner) {
  const headers = { origin, 'oai-authenticated-user-id': subject, 'content-type': 'application/json', 'idempotency-key': crypto.randomUUID() };
  const response = await worker.fetch(new Request(origin + '/api/v1' + path, {
    headers, method: body ? 'POST' : 'GET', ...(body && { body: JSON.stringify(body) }),
  }), { DB: db });
  const result = await response.json();
  if (!response.ok) throw new Error('Rehearsal setup failed at ' + path + '. ' + result.error);
  return result;
}

async function seed() {
  const property = await call('/properties', {
    property: 'Acacia Court', propertyCode: 'ACACIA', mode: 'agency_managed', operator: 'Acacia Property Services', owner: 'Acacia Holdings',
    mandate: 'demo-mandate-v1', bankAlias: 'bank-agency-demo', paybillAlias: 'paybill-demo', feeBps: 800,
  });
  let book = await call('/properties/' + property.id + '/books', { version: property.version, period: '2026-06' });
  const action = async (name, input, subject) => {
    book = await call('/books/' + book.id + '/commands/' + name, { version: book.version, input }, subject);
  };
  await action('add-reviewer', { subject: reviewer });
  await action('rent-roll', fixture('rent_roll.csv'));
  await action('issue-bills', { confirm: true }, reviewer);
  await action('paybill', { ...fixture('paybill_statement.csv'), opening: 0, closing: 0 });
  await action('bank', { ...fixture('bank_agency.csv'), opening: 0, closing: 4_040_000 });
  await action('prepare-close', { confirm: true });
  await action('approve-close', { confirm: true, digest: book.candidate.digest }, reviewer);
  await action('start-next-month', { confirm: true });
  const path = '/properties/' + property.id + '/operations';
  const change = async (name, input, subject) => {
    const model = await call(path, null, subject);
    return call(path + '/' + name, { version: model.version, input }, subject);
  };
  await change('import-register', {});
  const roles = ['manager', 'finance', null, 'desk', 'tenant', 'owner', 'delegate', 'caretaker'];
  for (const [index, role] of roles.entries()) {
    if (!role) continue;
    const [subject, name] = accounts[index + 1];
    await change('draft-grant', { subject, name, role, ...(role === 'tenant' && { scope: 'demo-lease-b04' }),
      ...(role === 'caretaker' && { units: ['demo-unit-b04'] }) });
    const model = await call(path);
    await change('grant-activate', { id: model.grants.find(grant => grant.subject === subject).id });
  }
  await change('settings-save', { instructions: 'Use the sample PayBill record in the rehearsal. Keep your collection reference with your payment.',
    instructionsSw: 'Tumia taarifa ya mfano ya PayBill. Weka kumbukumbu yako ya malipo.' });
  const repair = await change('repair-create', { title: 'Kitchen tap leaks', detail: 'The tap drips when closed.', unit: 'demo-unit-b04', priority: 'normal' });
  await change('repair-update', { id: repair.target, status: 'assigned', assignee: 'acacia-caretaker', tenantNote: 'A caretaker will inspect the tap.' });
  await change('thread-create', { to: 'acacia-caretaker', title: 'Unit B04 inspection', body: 'Please record the tap inspection in Field notes.' }, 'acacia-manager');
  await change('notice-draft', { tenancy: 'demo-lease-b04', title: 'Welcome to Acacia Court', body: 'You can find your issued bill and receipt under Balance and History.', locale: 'en' });
}

try {
  await seed();
  for (const [index, [id, name]] of accounts.entries()) {
    const port = firstPort + index;
    const server = createServer(nodeHandler(request => worker.fetch(request, { DB: db }), { port, managedPreview: false, account: { id, name } }));
    servers.push(server);
    server.listen(port, '127.0.0.1');
    await once(server, 'listening');
  }
  console.log('HOUZEY Acacia rehearsal. Fictional records are shared by the local role URLs.');
  for (const [index, [, name, purpose]] of accounts.entries()) console.log('http://127.0.0.1:' + (firstPort + index) + '/  ' + name + '  ' + purpose);
  console.log('Press Ctrl+C to close the rehearsal.');
  async function stop() {
    await Promise.all(servers.map(server => new Promise(resolve => server.close(resolve))));
    db.close();
  }
  process.once('SIGINT', stop);
  process.once('SIGTERM', stop);
} catch (error) {
  for (const server of servers) server.close();
  db.close();
  throw error;
}
