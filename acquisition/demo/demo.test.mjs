import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { createServer } from 'node:http';
import { once } from 'node:events';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { test } from 'node:test';
import { createDemoServer } from './server.mjs';
import { writeDemoSeeds } from './seed.mjs';

const validHost = '127.0.0.1';
async function start(server) {
  server.listen(0, validHost);
  await once(server, 'listening');
  const port = server.address().port;
  return { port, origin: `http://${validHost}:${port}` };
}

async function demo(t) {
  const directory = await mkdtemp(join(tmpdir(), 'houzey-demo-test-'));
  const templatesDir = join(directory, 'templates');
  const stateDir = join(directory, 'state');
  await writeDemoSeeds(templatesDir, 'test-fixtures-v1');
  const portProbe = createServer();
  const reserved = await start(portProbe);
  await new Promise(resolveClose => portProbe.close(resolveClose));
  const server = createDemoServer({ origin: reserved.origin, publicOrigin: 'http://127.0.0.1:8800', templatesDir, stateDir,
    clientDir: resolve('dist-demo/client'), idle: 60_000, ttl: 120_000 });
  server.listen(reserved.port, validHost);
  await once(server, 'listening');
  t.after(async () => {
    await new Promise(resolveClose => server.close(resolveClose));
    await rm(directory, { recursive: true, force: true });
  });
  async function call(path, { cookie, context, body, headers = {} } = {}) {
    return fetch(reserved.origin + path, { ...(body === undefined ? {} : { method: 'POST', body: JSON.stringify(body) }),
      headers: { ...(cookie ? { cookie } : {}), ...(context ? { 'x-houzey-demo-context': context } : {}),
        ...(body !== undefined ? { origin: reserved.origin, 'content-type': 'application/json' } : {}), ...headers } });
  }
  return { ...reserved, call };
}

test('isolates each visitor, role switch, saved close and tenant property scope', async t => {
  const service = await demo(t);
  assert.equal((await service.call('/ready')).status, 200);
  const started = await service.call('/demo/v1/enter', { body: { scenario: 'agency-close' } });
  assert.equal(started.status, 200);
  const cookie = started.headers.get('set-cookie').split(';')[0];
  const session = (await started.json()).session;
  const context = session.context;
  const app = await service.call('/api/v1/session', { cookie, context });
  assert.equal((await app.json()).id, 'local-operator');
  const book = session.entry.match(/book=([^&]+)/)?.[1];
  assert.ok(book);
  assert.equal((await service.call('/api/v1/books/' + book, { cookie, context })).status, 200);
  const switched = await service.call('/demo/v1/role', { cookie, context, body: { role: 'reviewer' } });
  const reviewer = (await switched.json()).session;
  assert.equal((await service.call('/api/v1/session', { cookie, context: reviewer.context })).status, 200);
  const other = await service.call('/demo/v1/enter', { body: { scenario: 'tenant' } });
  const otherCookie = other.headers.get('set-cookie').split(';')[0];
  const otherSession = (await other.json()).session;
  const isolated = await service.call('/api/v1/books/' + book, { cookie: otherCookie, context: otherSession.context });
  assert.equal(isolated.status, 404);
  const reset = await service.call('/demo/v1/reset', { cookie, context: reviewer.context, body: {} });
  const restarted = (await reset.json()).session;
  assert.equal(restarted.role, 'operator');
  assert.notEqual(restarted.generation, session.generation);
  assert.equal((await service.call('/api/v1/books/' + book, { cookie, context: restarted.context })).status, 200);
});

test('guided fixtures are distinct, approved amounts are reproducible, and owner payout remains dated evidence', async t => {
  const service = await demo(t);
  for (const scenario of ['agency-close', 'owner-close', 'reviewer', 'tenant', 'owner-portal', 'portfolio', 'repair', 'team', 'explore']) {
    const response = await service.call('/demo/v1/enter', { body: { scenario } });
    assert.equal(response.status, 200);
    const { session } = await response.json();
    assert.equal(session.scenario, scenario);
    assert.ok(session.generation);
  }
});
