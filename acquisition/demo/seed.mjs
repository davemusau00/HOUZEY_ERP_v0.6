import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { randomUUID } from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';
import { openLocalDatabase } from '../../server/db/sqlite.mjs';
import { apiRequest } from '../../server/http.mjs';

const origin = 'https://acacia.example';
const actors = {
  operator: ['local-operator', 'Agency operator'], manager: ['acacia-manager', 'Property manager'],
  preparer: ['acacia-preparer', 'Finance preparer'], reviewer: ['acacia-reviewer', 'Finance reviewer'],
  desk: ['acacia-desk', 'Front desk'], tenant: ['acacia-tenant', 'Tenant'], owner: ['acacia-owner', 'Property owner'],
  delegate: ['acacia-delegate', 'Delegated owner'], caretaker: ['acacia-caretaker', 'Caretaker'],
};
const operatingRoles = { manager: 'manager', preparer: 'finance', desk: 'desk', tenant: 'tenant', owner: 'owner', delegate: 'delegate', caretaker: 'caretaker' };
const tenant = 'demo-lease-b04';
const unit = 'demo-unit-b04';
const scenarioOrder = ['agency-close', 'owner-close', 'reviewer', 'tenant', 'owner-portal', 'portfolio', 'repair', 'team', 'explore'];

function fixture(name, transform = value => value) {
  const csv = readFileSync(new URL('../../docs/fixtures/' + name, import.meta.url), 'utf8');
  return { name, csv: transform(csv), source: `Acacia fictional demo · ${name}` };
}

function domain(db) {
  return async (path, body, role = 'operator') => {
    const [id, name] = actors[role];
    const response = await apiRequest(new Request(origin + '/api/v1' + path, body === undefined ? {} : {
      method: 'POST', headers: { origin, 'content-type': 'application/json', 'idempotency-key': randomUUID() }, body: JSON.stringify(body),
    }), db, { id, name });
    const value = await response.json();
    if (!response.ok) throw new Error(`Seed ${role} ${path} (${response.status}): ${value.error}`);
    return value;
  };
}

const bookEntry = (id, section) => `/?book=${id}&section=${section}`;
const scopedEntry = (view, property, tail = '') => `/?view=${view}&scope=${property}${tail}`;

async function prepare(call, { agency = true, second = false, checkpoint } = {}) {
  const mode = agency ? 'agency_managed' : 'owner_managed';
  const property = await call('/properties', {
    property: second ? 'Jacaranda Court' : 'Acacia Court', propertyCode: second ? 'JACARANDA' : 'ACACIA', mode,
    operator: agency ? 'Acacia Property Services' : 'Fictional owner-operator', owner: 'Fictional property owner',
    mandate: 'demo-mandate-v1', bankAlias: agency ? 'bank-agency-demo' : 'bank-owner-demo', paybillAlias: 'paybill-demo', feeBps: agency ? 800 : 0,
  });
  let book = await call(`/properties/${property.id}/books`, { version: property.version, period: '2026-06' });
  const command = async (action, input = { confirm: true }, actor = 'operator') => {
    book = await call(`/books/${book.id}/commands/${action}`, { version: book.version, input }, actor);
    return book;
  };
  const approver = agency ? 'reviewer' : 'operator';
  if (agency) await command('add-reviewer', { subject: actors.reviewer[0] });
  const transform = input => second ? input.replaceAll('ACACIA', 'JACARANDA') : input;
  await command('rent-roll', fixture('rent_roll.csv', transform));
  if (checkpoint === 'rent-review') return { property, book, command };
  await command('issue-bills', { confirm: true }, approver);
  if (checkpoint === 'issued') return { property, book, command };
  await command('paybill', { ...fixture('paybill_statement.csv', transform), opening: 0, closing: 0 });
  await command('bank', { ...fixture(agency ? 'bank_agency.csv' : 'bank_owner.csv', transform), opening: 0, closing: agency ? 4_040_000 : 4_200_000 });
  assert.equal(book.proof.totals.available, agency ? 1_640_000 : 1_800_000);
  assert.equal(book.proof.totals.protected, 2_400_000);
  if (checkpoint === 'reconciliation') return { property, book, command };
  await command('prepare-close');
  await command('approve-close', { digest: book.candidate.digest, confirm: true }, approver);
  return { property, book, command };
}

async function operations(call, property, configureRoles = false) {
  const path = `/properties/${property.id}/operations`;
  const view = role => call(path, undefined, role);
  const change = async (action, input, role = 'operator') => call(`${path}/${action}`, { version: (await view(role)).version, input }, role);
  await change('import-register', {});
  if (configureRoles) {
    for (const [key, role] of Object.entries(operatingRoles)) {
      const [subject, name] = actors[key];
      await change('draft-grant', { subject, name, role, ...(role === 'tenant' && { scope: tenant }), ...(role === 'caretaker' && { units: [unit] }) });
      await change('grant-activate', { id: (await view()).grants.find(grant => grant.subject === subject).id });
    }
    await change('settings-save', {
      instructions: 'This is fictional practice. Use the sample receipts shown in History.',
      instructionsSw: 'Huu ni mfano wa mazoezi. Tumia risiti za mfano zilizo kwenye Historia.',
    });
  }
  return { view, change };
}

async function seedScenario(db, slug) {
  const call = domain(db);
  const checkpoint = { 'agency-close': 'reconciliation', 'owner-close': 'issued', reviewer: 'rent-review' }[slug];
  const { property, book, command } = await prepare(call, { checkpoint, agency: slug !== 'owner-close' });
  const records = { property: property.id, book: book.id, tenant, unit };
  const entryBySlug = {
    'agency-close': bookEntry(book.id, 'reconciliation'), 'owner-close': bookEntry(book.id, 'reconciliation'), reviewer: '/?view=queue',
    tenant: scopedEntry('portal', property.id, '&tab=Balance'), 'owner-portal': scopedEntry('portal', property.id, '&tab=Statements'),
    portfolio: scopedEntry('reports', property.id, '&period=2026-06'), repair: scopedEntry('portal', property.id, '&tab=Help'),
    team: scopedEntry('messages', property.id), explore: '/?view=today&period=2026-06',
  };
  const links = {
    operator: entryBySlug[slug], manager: scopedEntry(slug === 'team' ? 'messages' : 'repairs', property.id),
    preparer: '/?view=queue', reviewer: slug === 'agency-close' ? bookEntry(book.id, 'close') : '/?view=queue',
    desk: scopedEntry('tenants', property.id), tenant: scopedEntry('portal', property.id, `&tab=${slug === 'repair' ? 'Help' : 'Balance'}`),
    owner: scopedEntry('portal', property.id, '&tab=Statements'), delegate: scopedEntry('portal', property.id, '&tab=Statements'),
    caretaker: scopedEntry('portal', property.id, `&tab=${slug === 'team' ? 'Messages' : 'Repairs'}`),
  };
  if (slug === 'reviewer') {
    const path = `/books/${book.id}/procedures`;
    const procedure = await call(path, { id: randomUUID(), title: 'Reconcile the settlement', body: 'Compare both accounts. Record how the PayBill settlement ties to the bank.' });
    await call(`${path}/${procedure.id}`, { revision: procedure.revision, action: 'submit' });
    records.procedure = procedure.id;
  }
  if (slug === 'owner-portal') {
    const paid = await command('confirm-payout', { key: 'DEMO-BANK-PAYOUT', confirm: true }, 'reviewer');
    assert.equal(paid.payout.date, '2026-07-03');
    assert.equal(paid.payout.amount, 1_640_000);
  }
  if (slug === 'portfolio' || slug === 'explore') {
    const next = await command('start-next-month');
    records.successor = next.id;
    const other = await prepare(call, { agency: false, second: true });
    await operations(call, other.property);
    records.otherProperty = other.property.id;
  }
  if (['tenant', 'owner-portal', 'portfolio', 'repair', 'team', 'explore'].includes(slug)) {
    const { change } = await operations(call, property, true);
    if (slug === 'explore') {
      const repair = await change('repair-create', { unit, title: 'Kitchen tap leaks', detail: 'The tap drips when closed.', priority: 'normal' });
      await change('repair-update', { id: repair.target, status: 'assigned', assignee: actors.caretaker[0], tenantNote: 'A caretaker will inspect the tap.' });
    }
    if (slug === 'team' || slug === 'explore') {
      const thread = await change('thread-create', { to: actors.caretaker[0], title: 'Unit B04 inspection', body: 'Please record the tap inspection in Field notes.' }, 'manager');
      const notice = await change('notice-draft', { tenancy: tenant, title: 'Welcome to Acacia Court', body: 'Find your issued bill and receipt under Balance and History.', locale: 'en' }, 'manager');
      records.thread = thread.target;
      records.notice = notice.target;
    }
  }
  const initialRole = { reviewer: 'reviewer', tenant: 'tenant', 'owner-portal': 'owner', repair: 'tenant', team: 'manager' }[slug] ?? 'operator';
  return { entry: entryBySlug[slug], initialRole, links, records };
}

export async function writeDemoSeeds(directory, version = 'acacia-2026-06-v1') {
  mkdirSync(directory, { recursive: true });
  const scenarios = {};
  for (const slug of scenarioOrder) {
    const file = `${slug}-${randomUUID().slice(0, 8)}.sqlite`;
    const path = join(directory, file);
    const db = openLocalDatabase(path);
    try { scenarios[slug] = { file, ...await seedScenario(db, slug) }; }
    finally { db.close(); }
    const check = new DatabaseSync(path);
    try {
      check.exec('PRAGMA wal_checkpoint(TRUNCATE); PRAGMA journal_mode=DELETE;');
      assert.equal(check.prepare('PRAGMA integrity_check').get().integrity_check, 'ok');
    } finally { check.close(); }
  }
  const manifest = join(directory, 'manifest.json');
  const pending = manifest + '.partial';
  writeFileSync(pending, JSON.stringify({ version, scenarios }, null, 2) + '\n');
  renameSync(pending, manifest);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const directory = resolve(process.argv[2] ?? process.env.HOUZEY_DEMO_TEMPLATES ?? 'dist-demo/seeds');
  const version = process.env.HOUZEY_DEMO_SEED_VERSION ?? process.env.HOUZEY_PUBLIC_RELEASE ?? 'acacia-2026-06-v1';
  await writeDemoSeeds(directory, version);
  console.log(`Verified ${scenarioOrder.length} fixture databases in ${directory}`);
}
