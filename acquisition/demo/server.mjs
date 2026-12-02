import { createServer } from 'node:http';
import { createReadStream, existsSync } from 'node:fs';
import { resolve, extname } from 'node:path';
import { Readable } from 'node:stream';
import { fileURLToPath } from 'node:url';
import { openLocalDatabase } from '../../server/db/sqlite.mjs';
import { apiRequest } from '../../server/http.mjs';
import { apiBase, apiRoute } from '../../shared/api.mjs';
import { allowedSubmission, canRead, DemoError } from './allowed.mjs';
import { scenarioProgress } from './progress.mjs';
import { actors, businessDate, scenarios } from './scenarios.mjs';
import { sessionStore } from './sessions.mjs';

const tokenName = 'houzey_demo';
const contextHeader = 'x-houzey-demo-context';
const baseHeaders = {
  'cache-control': 'private, no-store',
  'referrer-policy': 'no-referrer',
  'x-content-type-options': 'nosniff',
  'x-robots-tag': 'noindex, nofollow',
  'content-security-policy': "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; object-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'",
};
const mime = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.svg': 'image/svg+xml',
};

function validatedOrigin(value) {
  const url = new URL(value);
  if (url.origin !== value || url.protocol !== 'https:' && !(url.protocol === 'http:' && ['127.0.0.1', 'localhost'].includes(url.hostname))) {
    throw new Error('Configure the demo and public origins as HTTPS origins or local loopback HTTP.');
  }
  return url.origin;
}

function response(outgoing, status, body, headers = {}) {
  outgoing.writeHead(status, { ...baseHeaders, 'content-type': 'application/json; charset=utf-8', ...headers });
  outgoing.end(JSON.stringify(body));
}

function browserToken(req) {
  return req.headers.cookie?.split(';').map(value => value.trim()).map(value => value.split('='))
    .find(([key, value]) => key === tokenName && /^[\w-]{43}$/.test(value))?.[1] ?? null;
}

async function requestBody(req, origin) {
  if (req.headers.origin !== origin || req.headers['sec-fetch-site'] === 'cross-site') {
    throw new DemoError('Open this demo on its own page before saving a change.', 403);
  }
  if (req.headers['content-type']?.split(';')[0] !== 'application/json') throw new DemoError('Send JSON for this demo action.', 415);
  const body = [];
  let bytes = 0;
  for await (const chunk of req.iterator({ destroyOnReturn: false })) {
    bytes += chunk.length;
    if (bytes > 16_384) {
      req.resume();
      throw new DemoError('Use the prepared Acacia records for this exercise.', 413);
    }
    body.push(chunk);
  }
  try {
    const value = JSON.parse(Buffer.concat(body).toString('utf8'));
    if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error();
    return value;
  } catch {
    throw new DemoError('Send a JSON object for this demo action.', 400);
  }
}

function serveFile({ outgoing, method, pathname, clientDir, mark }) {
  let file;
  if (pathname === '/') file = resolve(clientDir, 'index.html');
  if (pathname === '/assets/houzey.svg') file = mark;
  else if (/^\/assets\/[a-zA-Z0-9_.-]+$/.test(pathname) && mime[extname(pathname)]) file = resolve(clientDir, pathname.slice(1));
  if (!file || !existsSync(file)) return response(outgoing, 404, { error: 'This Acacia demo page is unavailable.' });
  const cache = pathname === '/' || pathname === '/assets/houzey.svg' ? 'no-cache' : 'public, max-age=31536000, immutable';
  outgoing.writeHead(200, { ...baseHeaders, 'cache-control': cache, 'content-type': mime[extname(file)] });
  if (method === 'HEAD') return outgoing.end();
  createReadStream(file).on('error', () => outgoing.destroy()).pipe(outgoing);
}

function scopedRead(db, origin, path, actor) {
  return apiRequest(new Request(origin + apiBase + path), db, actors[actor], { businessDate });
}

export function createDemoServer({
  origin, publicOrigin, stateDir, templatesDir, clientDir,
  maxSessions, ttl, idle, now,
}) {
  origin = validatedOrigin(origin);
  publicOrigin = validatedOrigin(publicOrigin);
  const store = sessionStore({ stateDir, templatesDir, maxSessions, ttl, idle, now });
  const mark = fileURLToPath(new URL('../../public/assets/houzey.svg', import.meta.url));
  const cookie = origin.startsWith('https:') ? '; Secure' : '';
  const limited = new Map();

  function limitStarts(remote) {
    const time = Date.now();
    const previous = limited.get(remote);
    const current = previous && previous.expires > time ? previous : { count: 0, expires: time + 60_000 };
    current.count += 1;
    if (limited.size > 2_000 && !previous) throw new DemoError('The demo is busy. Try again shortly.', 429);
    limited.set(remote, current);
    if (current.count > 12) throw new DemoError('Too many demo starts. Try again shortly.', 429);
  }

  const timer = setInterval(() => {
    try {
      store.prune();
      for (const [peer, entry] of limited) if (entry.expires <= Date.now()) limited.delete(peer);
    } catch (error) {
      console.error('Demo cleanup failed', error?.name);
    }
  }, 60_000);
  timer.unref();

  const server = createServer(async (req, outgoing) => {
    try {
      if (!req.url?.startsWith('/') || req.url.startsWith('//') || req.url.length > 4096) throw new DemoError('Choose a valid demo route.', 400);
      const url = new URL(origin + req.url);
      const { pathname } = url;
      const { method } = req;
      const token = browserToken(req);
      const context = req.headers[contextHeader] ?? (method === 'GET' && pathname.includes('/evidence/') ? url.searchParams.get('context') : null);
      if (method === 'GET' && pathname === '/live') return response(outgoing, 200, { status: 'up' });
      if (method === 'GET' && pathname === '/ready') {
        const ready = existsSync(resolve(clientDir, 'index.html'));
        return response(outgoing, ready ? 200 : 503, { status: ready ? 'ready' : 'unavailable' });
      }
      if (method === 'GET' && pathname === '/demo/v1/session') {
        return await store.serial(token, () => response(outgoing, 200, { session: store.describe(token), publicOrigin, businessDate }));
      }
      if (method === 'POST' && ['/demo/v1/enter', '/demo/v1/reset', '/demo/v1/role'].includes(pathname)) {
        const body = await requestBody(req, origin);
        return await store.serial(token, () => {
          if (pathname === '/demo/v1/role') {
            return response(outgoing, 200, { session: store.changeRole(token, context, body.role), publicOrigin, businessDate });
          }
          if (pathname === '/demo/v1/reset') {
            const { row } = store.checked(token, context);
            return response(outgoing, 200, { session: store.enter(token, row.scenario, true).session, publicOrigin, businessDate });
          }
          if (token && context) store.checked(token, context);
          // Only accept the client address when Nginx overwrites this header.
          if (!store.hasVisitor(token)) limitStarts(req.headers['x-houzey-forwarded-client'] ?? req.socket.remoteAddress);
          const started = store.enter(token, body.scenario);
          return response(outgoing, 200, { session: started.session, publicOrigin, businessDate }, {
            'set-cookie': tokenName + '=' + started.token + '; Path=/; HttpOnly; SameSite=Lax; Max-Age=86400' + cookie,
          });
        });
      }
      if (method === 'GET' && pathname === '/demo/v1/progress') {
        return await store.serial(token, async () => {
          const { row, selected } = store.checked(token, context);
          const db = openLocalDatabase(selected.file);
          try {
            const progress = await scenarioProgress(row.scenario, selected.meta.records, row.role, async (path, actor) => {
              const result = await scopedRead(db, origin, path, actor);
              return result.ok ? result.json() : null;
            });
            return response(outgoing, 200, { progress });
          } finally { db.close(); }
        });
      }
      const path = apiRoute(pathname);
      if (path !== null) {
        if (method === 'GET' ? !canRead(path) : method !== 'POST') throw new DemoError('This route is unavailable in the demo.', 404);
        const body = method === 'POST' ? await requestBody(req, origin) : null;
        return await store.serial(token, async () => {
          const { row, selected } = store.checked(token, context);
          const db = openLocalDatabase(selected.file);
          try {
            let options;
            if (body) {
              const limitedBody = await allowedSubmission(pathname, body, async id => {
                const checked = await scopedRead(db, origin, '/books/' + id, row.role);
                if (!checked.ok) throw new DemoError('This book is unavailable for the selected demo role.', checked.status);
                return checked.json();
              });
              store.markWrite(selected);
              const headers = { origin, 'content-type': 'application/json' };
              if (req.headers['idempotency-key']) headers['idempotency-key'] = req.headers['idempotency-key'];
              options = { method, headers, body: JSON.stringify(limitedBody) };
            }
            const reply = await apiRequest(new Request(url, options), db, actors[row.role], { businessDate });
            outgoing.writeHead(reply.status, { ...Object.fromEntries(reply.headers), ...baseHeaders });
            if (reply.body) Readable.fromWeb(reply.body).on('error', () => outgoing.destroy()).pipe(outgoing);
            else outgoing.end();
          } finally { db.close(); }
        });
      }
      if (!['GET', 'HEAD'].includes(method)) throw new DemoError('This Acacia demo page is unavailable.', 404);
      return serveFile({ outgoing, method, pathname, clientDir, mark });
    } catch (error) {
      if (outgoing.headersSent) return outgoing.destroy();
      if (error instanceof DemoError) return response(outgoing, error.status, { error: error.message, publicOrigin, businessDate });
      console.error('Acacia demo request failed', error?.code ?? error?.name);
      return response(outgoing, 503, { error: 'The Acacia demo is temporarily unavailable. Try again shortly.', publicOrigin, businessDate });
    }
  });
  server.requestTimeout = 15_000;
  server.headersTimeout = 10_000;
  server.once('close', () => { clearInterval(timer); store.close(); });
  return server;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const port = Number(process.env.HOUZEY_DEMO_PORT ?? 8801);
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('Choose a valid HOUZEY_DEMO_PORT.');
  const origin = process.env.HOUZEY_DEMO_ORIGIN ?? 'http://127.0.0.1:' + port;
  const server = createDemoServer({
    origin,
    publicOrigin: process.env.HOUZEY_PUBLIC_ORIGIN ?? 'http://127.0.0.1:8800',
    stateDir: resolve(process.env.HOUZEY_DEMO_STATE ?? '.houzey-demo'),
    templatesDir: resolve(process.env.HOUZEY_DEMO_TEMPLATES ?? 'dist-demo/seeds'),
    clientDir: resolve(process.env.HOUZEY_DEMO_CLIENT ?? 'dist-demo/client'),
  });
  server.listen(port, '127.0.0.1', () => console.log('HOUZEY Acacia demo listening for ' + Object.keys(scenarios).length + ' scenarios at ' + origin));
  process.once('SIGTERM', () => server.close());
  process.once('SIGINT', () => server.close());
}
