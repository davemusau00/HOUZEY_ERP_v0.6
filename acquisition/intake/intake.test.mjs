import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { staffCredential } from './auth.mjs';
import { noticeVersionDefault } from './contract.mjs';
import { startIntake, intakeConfig } from './server.mjs';
import { openLeads } from './storage.mjs';

const publicOrigin = 'http://127.0.0.1:8800';
const staffOrigin = 'http://127.0.0.1:8802';
const enquiryPath = '/api/public/v1/enquiries';
const receiptPath = '/api/public/v1/receipt';
const lead = {
  name: 'Acacia Example <b>', contact: 'test@example.invalid', role: 'agency', unitBand: '51-100', requestType: 'walkthrough',
  noticeVersion: noticeVersionDefault, noticeAccepted: true, goals: 'Review June balances', source: 'agency-close',
};

function authorization(name, secret) {
  return 'Basic ' + Buffer.from(`${name}:${secret}`).toString('base64');
}

async function local(t) {
  const directory = mkdtempSync(join(tmpdir(), 'houzey-intake-test-'));
  const filename = join(directory, 'leads.sqlite');
  const authFile = join(directory, 'staff.json');
  const credentials = { 'acacia-sales': randomUUID(), 'acacia-backup': randomUUID() };
  writeFileSync(authFile, JSON.stringify(Object.fromEntries(Object.entries(credentials).map(([name, secret]) => [name, staffCredential(secret)]))));
  const config = intakeConfig({ HOUZEY_LEADS_DB: filename, HOUZEY_STAFF_AUTH_FILE: authFile });
  let instance = await startIntake({ ...config, publicPort: 0, staffPort: 0 });
  t.after(async () => {
    await instance.close();
    rmSync(directory, { recursive: true, force: true });
  });
  const base = scope => 'http://127.0.0.1:' + instance.servers[scope].address().port;
  const publicCall = (path, options) => fetch(base('public') + path, options);
  const staffCall = (path, options, user = 'acacia-sales') => fetch(base('staff') + path, { ...options,
    headers: { ...(user ? { authorization: authorization(user, credentials[user]) } : {}), ...options?.headers }, redirect: 'manual' });
  const cookie = async () => {
    const response = await publicCall(receiptPath);
    assert.equal(response.status, 200);
    assert.match(response.headers.get('set-cookie'), /HttpOnly; SameSite=Strict/);
    assert.deepEqual(await response.json(), { receipt: null });
    return response.headers.get('set-cookie').split(';')[0];
  };
  const submit = (cookie, key, body = lead, origin = publicOrigin) => publicCall(enquiryPath, {
    method: 'POST', headers: { cookie, origin, 'content-type': 'application/json', 'idempotency-key': key }, body: JSON.stringify(body),
  });
  const change = (path, input, user, origin = staffOrigin) => staffCall(path, { method: 'POST',
    headers: { origin, 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams(input) }, user);
  return { publicCall, staffCall, cookie, submit, change, async restart() {
    await instance.close();
    instance = await startIntake({ ...config, publicPort: 0, staffPort: 0 });
  } };
}

test('one durable acknowledgement survives a concurrent retry, lost response and service restart', async t => {
  const client = await local(t);
  const cookie = await client.cookie();
  const key = randomUUID();
  const results = await Promise.all([client.submit(cookie, key), client.submit(cookie, key)]);
  assert.deepEqual(results.map(response => response.status).sort(), [200, 201]);
  const first = await results[0].json();
  assert.deepEqual(first, await results[1].json());
  assert.match(first.receipt.reference, /^HZ-[0-9A-F]{24}$/);
  assert.deepEqual(Object.keys(first.receipt).sort(), ['receivedAt', 'reference', 'requestType']);
  assert.equal((await client.submit(cookie, key, { ...lead, goals: 'An edited request' })).status, 409);

  await client.restart();
  const recovered = await client.publicCall(receiptPath, { headers: { cookie, 'x-enquiry-key': key } });
  assert.deepEqual(await recovered.json(), first);
  assert.match(recovered.headers.get('cache-control'), /no-store/);
  const outsider = await client.cookie();
  assert.deepEqual(await (await client.publicCall(receiptPath, { headers: { cookie: outsider, 'x-enquiry-key': key } })).json(), { receipt: null });
  assert.equal((await client.publicCall('/requests/' + first.receipt.reference)).status, 404);
  const staff = await (await client.staffCall('/')).text();
  assert.equal(staff.split(first.receipt.reference).length, 3);
  assert.match(staff, /1 unassigned/);
  assert.match(staff, /Acacia Example &lt;b&gt;/);
  assert.doesNotMatch(staff, /test@example\.invalid/);
});

test('named staff claim, version-check and follow up one request with an audit trail', async t => {
  const client = await local(t);
  const reply = await client.submit(await client.cookie(), randomUUID());
  const { receipt } = await reply.json();
  const path = '/requests/' + receipt.reference;
  assert.equal((await client.staffCall(path, {}, null)).status, 401);
  assert.equal((await client.change(path, { version: '1', action: 'claim' }, undefined, 'https://not-houzey.invalid')).status, 403);
  const accepted = await client.change(path, { version: '1', action: 'claim' });
  assert.equal(accepted.status, 303);
  const page = await (await client.staffCall(accepted.headers.get('location'))).text();
  assert.match(page, /Follow-up saved/);
  assert.match(page, /test@example\.invalid/);
  assert.equal((await client.change(path, { version: '1', action: 'claim' }, 'acacia-backup')).status, 409);
  assert.equal((await client.change(path, { version: '2', action: 'contacted', note: 'Called' }, 'acacia-backup')).status, 403);
  assert.equal((await client.change(path, { version: '2', action: 'contacted', note: 'Called' })).status, 303);
  assert.equal((await client.change(path, { version: '3', action: 'qualified', note: 'Prepare quote' })).status, 303);
  assert.equal((await client.change(path, { version: '4', action: 'handed-off', note: 'Arrange assisted first close' })).status, 303);
  assert.equal((await client.change(path, { version: '5', action: 'closed', note: 'Duplicate' })).status, 409);
  await client.restart();
  const saved = await (await client.staffCall(path)).text();
  assert.match(saved, /Handed to onboarding/);
  assert.match(saved, /Arrange assisted first close/);
  assert.match(saved, /acacia-sales · Contacted/);
  assert.match(saved, /Claim for myself/);
});

test('public form enforces notice, bounded JSON, origin and browser throttling', async t => {
  const client = await local(t);
  const cookie = await client.cookie();
  const key = randomUUID();
  assert.equal((await client.submit('', key)).status, 428);
  assert.equal((await client.submit(cookie, key, lead, 'https://not-houzey.invalid')).status, 403);
  const invalid = await client.submit(cookie, key, { ...lead, contact: 'missing', noticeAccepted: false, noticeVersion: 'old' });
  assert.equal(invalid.status, 400);
  assert.deepEqual(Object.keys((await invalid.json()).fields).sort(), ['contact', 'noticeAccepted', 'noticeVersion']);
  assert.equal((await client.submit(cookie, key, { ...lead, goals: 'a'.repeat(9000) })).status, 413);
  for (let index = 0; index < 8; index++) assert.equal((await client.submit(cookie, randomUUID())).status, 201);
  assert.equal((await client.submit(cookie, key)).status, 429);
});

test('receipt expiry and retention remove public recovery and saved personal data at their own deadlines', () => {
  const day = 86_400_000;
  let now = Date.parse('2026-12-01T09:00:00+03:00');
  const store = openLeads(':memory:', { noticeVersion: noticeVersionDefault, retentionDays: 9, clock: () => now });
  try {
    const key = randomUUID();
    const first = store.receive('browser', key, JSON.stringify(lead));
    assert.equal(store.findReceipt('browser', key).reference, first.receipt.reference);
    now += 7 * day;
    assert.equal(store.findReceipt('browser', key), null);
    assert.throws(() => store.receive('browser', key, JSON.stringify(lead)), error => error.status === 410);
    assert.equal(store.purgeExpired(), 0);
    now += 2 * day;
    assert.equal(store.purgeExpired(), 1);
    assert.equal(store.detail(first.receipt.reference), null);
  } finally { store.close(); }
});
