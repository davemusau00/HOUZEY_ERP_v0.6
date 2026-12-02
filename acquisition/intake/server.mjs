import { randomBytes } from 'node:crypto';
import { mkdirSync } from 'node:fs';
import { createServer } from 'node:http';
import { dirname } from 'node:path';
import { authenticate, loadStaffAccounts } from './auth.mjs';
import { IntakeError, leadReference, noticeVersionDefault, requestKey, stages, validateStaffAction } from './contract.mjs';
import { browserReceiptDays, hash, openLeads } from './storage.mjs';
import { detailPage, errorPage, queuePage, styles } from './staff-ui.mjs';

const headers = {
  'cache-control': 'private, no-store',
  'x-content-type-options': 'nosniff',
  'x-frame-options': 'DENY',
  'referrer-policy': 'no-referrer',
  'x-robots-tag': 'noindex, nofollow',
  'content-security-policy': "default-src 'none'; style-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'",
};
const leadPath = '/api/public/v1/enquiries';
const receiptPath = '/api/public/v1/receipt';
const tokenFormat = /^[a-f0-9]{64}$/;

function send(outgoing, status, content, contentType, extra) {
  outgoing.writeHead(status, { ...headers, 'content-type': contentType, ...extra });
  outgoing.end(content);
}

const json = (outgoing, status, content, extra) => send(outgoing, status, JSON.stringify(content), 'application/json; charset=utf-8', extra);
const html = (outgoing, status, content, extra) => send(outgoing, status, content, 'text/html; charset=utf-8', extra);

function pathOf(incoming, origin) {
  if (!incoming.url?.startsWith('/') || incoming.url.startsWith('//') || incoming.url.includes('\\')) {
    throw new IntakeError(400, 'Use a valid request path.');
  }
  return new URL(incoming.url, origin);
}

function requireSameOrigin(incoming, origin) {
  if (incoming.headers.origin !== origin || incoming.headers['sec-fetch-site'] === 'cross-site') {
    throw new IntakeError(403, 'Open this form on HOUZEY to send a request.');
  }
}

async function readBody(incoming, type) {
  const limit = 8192;
  if (incoming.headers['content-type']?.split(';')[0].trim().toLowerCase() !== type) {
    throw new IntakeError(415, 'Use the request form for this action.');
  }
  if (Number(incoming.headers['content-length']) > limit) {
    incoming.resume();
    throw new IntakeError(413, 'The request is too large.');
  }
  const chunks = [];
  let size = 0;
  // With destroyOnReturn disabled, a bounded rejection still reaches the browser.
  for await (const chunk of incoming.iterator({ destroyOnReturn: false })) {
    size += chunk.length;
    if (size > limit) {
      incoming.resume();
      throw new IntakeError(413, 'The request is too large.');
    }
    chunks.push(chunk);
  }
  try { return new TextDecoder('utf-8', { fatal: true }).decode(Buffer.concat(chunks)); }
  catch { throw new IntakeError(400, 'Send UTF-8 text in this request.'); }
}

function browserCookie(incoming, secure) {
  const name = secure ? '__Host-houzey-receipt' : 'houzey-receipt';
  const parts = (incoming.headers.cookie ?? '').split(';').map(part => part.trim()).filter(part => part.startsWith(name + '='));
  const value = parts.length === 1 ? parts[0].slice(name.length + 1) : '';
  return {
    hash: tokenFormat.test(value) ? hash(value) : null,
    create() {
      const fresh = randomBytes(32).toString('hex');
      return { 'set-cookie': `${name}=${fresh}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${browserReceiptDays * 86400}${secure ? '; Secure' : ''}` };
    },
  };
}

function health(incoming, outgoing, path, store) {
  if (incoming.method !== 'GET') return false;
  if (path === '/live') { json(outgoing, 200, { status: 'up' }); return true; }
  if (path !== '/ready') return false;
  const ready = store.ready();
  json(outgoing, ready ? 200 : 503, { status: ready ? 'ready' : 'unavailable' });
  return true;
}

function reportError(error, area) {
  if (error instanceof IntakeError) return error;
  console.error(`HOUZEY ${area} unavailable`, error.code ?? error.name);
  return new IntakeError(503, 'This service is temporarily unavailable. Please try again.');
}

function publicHandler(store, origin) {
  const secure = origin.startsWith('https:');
  return async (incoming, outgoing) => {
    try {
      const { pathname } = pathOf(incoming, origin);
      if (health(incoming, outgoing, pathname, store)) return;
      if (pathname === leadPath && incoming.method !== 'POST') {
        return json(outgoing, 405, { error: 'Submit a request through the enquiry form.' }, { allow: 'POST' });
      }
      if (pathname === receiptPath && incoming.method !== 'GET') {
        return json(outgoing, 405, { error: 'Retrieve the receipt through the public site.' }, { allow: 'GET' });
      }
      const browser = browserCookie(incoming, secure);
      if (pathname === receiptPath) {
        if (incoming.headers['sec-fetch-site'] === 'cross-site') throw new IntakeError(403, 'Open the acknowledgement on HOUZEY.');
        const key = incoming.headers['x-enquiry-key'];
        if (key !== undefined && !requestKey.test(key)) throw new IntakeError(400, 'The enquiry key is invalid.');
        return browser.hash ? json(outgoing, 200, { receipt: store.findReceipt(browser.hash, key) })
          : json(outgoing, 200, { receipt: null }, browser.create());
      }
      if (pathname === leadPath) {
        requireSameOrigin(incoming, origin);
        const key = incoming.headers['idempotency-key'];
        if (typeof key !== 'string' || !requestKey.test(key)) throw new IntakeError(400, 'Open the form to start a new request.');
        if (!browser.hash) throw new IntakeError(428, 'Enable cookies and open the enquiry form again.');
        const body = await readBody(incoming, 'application/json');
        const { receipt, replay } = store.receive(browser.hash, key, body);
        return json(outgoing, replay ? 200 : 201, { receipt });
      }
      return json(outgoing, 404, { error: 'This page is unavailable.' });
    } catch (error) {
      const failure = reportError(error, 'intake');
      const extra = failure.status === 429 ? { 'retry-after': '3600' } : undefined;
      return json(outgoing, failure.status, { error: failure.message, fields: failure.fields }, extra);
    }
  };
}

function staffHandler(store, origin, accounts) {
  return async (incoming, outgoing) => {
    let actor;
    try {
      const { pathname, searchParams } = pathOf(incoming, origin);
      if (health(incoming, outgoing, pathname, store)) return;
      actor = await authenticate(incoming.headers.authorization, accounts);
      if (!actor) return html(outgoing, 401, errorPage(null, 'Sign in with your staff account.'),
        { 'www-authenticate': 'Basic realm="HOUZEY sales", charset="UTF-8"' });
      if (pathname === '/styles.css' && incoming.method === 'GET') return send(outgoing, 200, styles, 'text/css; charset=utf-8');
      if (pathname === '/' && incoming.method === 'GET') {
        const chosen = searchParams.get('stage');
        const stage = chosen === 'all' || (chosen && Object.hasOwn(stages, chosen)) ? chosen : 'open';
        const rawPage = searchParams.get('page');
        const page = /^[1-9][0-9]{0,5}$/.test(rawPage ?? '') ? Number(rawPage) : 1;
        return html(outgoing, 200, queuePage(actor, store.queue(stage, page, 25), stage, page));
      }
      const reference = pathname.match(/^\/requests\/([^/]+)$/)?.[1];
      if (!reference || !leadReference.test(reference)) throw new IntakeError(404, 'This enquiry page is unavailable.');
      if (incoming.method === 'POST') {
        requireSameOrigin(incoming, origin);
        try {
          const body = await readBody(incoming, 'application/x-www-form-urlencoded');
          const change = validateStaffAction(Object.fromEntries(new URLSearchParams(body)), accounts);
          const version = store.update(reference, actor, change);
          return html(outgoing, 303, '', { location: `${pathname}?saved=${version}` });
        } catch (error) {
          const failure = reportError(error, 'staff update');
          const detail = store.detail(reference);
          return html(outgoing, failure.status, detail ? detailPage(actor, accounts, detail, { error: failure.message }) : errorPage(actor, failure.message));
        }
      }
      if (incoming.method !== 'GET') return html(outgoing, 405, errorPage(actor, 'Open this enquiry to continue.'), { allow: 'GET, POST' });
      const detail = store.detail(reference);
      if (!detail) throw new IntakeError(404, 'This enquiry is unavailable.');
      const last = detail.history[0];
      const saved = last?.version > 1 && last.actor === actor && searchParams.get('saved') === String(last.version);
      return html(outgoing, 200, detailPage(actor, accounts, detail, { saved }));
    } catch (error) {
      const failure = reportError(error, 'staff queue');
      return html(outgoing, failure.status, errorPage(actor, failure.message));
    }
  };
}

function originValue(value) {
  const url = new URL(value);
  if (url.pathname !== '/' || url.search || url.hash || url.username || url.password ||
      (url.protocol !== 'https:' && !(url.protocol === 'http:' && ['127.0.0.1', 'localhost'].includes(url.hostname)))) {
    throw new Error('Configure an HTTPS acquisition origin or a local loopback origin.');
  }
  return url.origin;
}

function portValue(input, fallback) {
  const port = Number(input ?? fallback);
  if (!Number.isSafeInteger(port) || port < 1 || port > 65535) throw new Error('Choose a valid acquisition listener port.');
  return port;
}

export function intakeConfig(env = process.env) {
  const publicOrigin = originValue(env.HOUZEY_PUBLIC_ORIGIN ?? 'http://127.0.0.1:8800');
  const staffOrigin = originValue(env.HOUZEY_STAFF_ORIGIN ?? 'http://127.0.0.1:8802');
  const mode = env.HOUZEY_INTAKE_MODE ?? 'both';
  const hosted = publicOrigin.startsWith('https:') || staffOrigin.startsWith('https:');
  const filename = env.HOUZEY_LEADS_DB ?? '.houzey-acquisition/leads.sqlite';
  const noticeVersion = env.HOUZEY_PUBLIC_NOTICE_VERSION ?? noticeVersionDefault;
  const retentionDays = Number(env.HOUZEY_PUBLIC_LEAD_RETENTION_DAYS ?? 180);
  const localPassword = env.HOUZEY_LOCAL_STAFF_PASSWORD;
  if (!['both', 'public', 'staff'].includes(mode)) throw new Error('HOUZEY_INTAKE_MODE must be both, public or staff.');
  if (hosted && (localPassword || filename === ':memory:' || !env.HOUZEY_LEADS_DB ||
    !env.HOUZEY_PUBLIC_NOTICE_VERSION || !env.HOUZEY_PUBLIC_LEAD_RETENTION_DAYS ||
    (mode !== 'staff' && !publicOrigin.startsWith('https:')) || (mode !== 'public' && !staffOrigin.startsWith('https:')))) {
    throw new Error('Hosted intake requires HTTPS, durable storage, the approved notice and retention configuration.');
  }
  if (!/^[A-Za-z0-9._-]{1,60}$/.test(noticeVersion) || !Number.isInteger(retentionDays) || retentionDays < browserReceiptDays || retentionDays > 3650) {
    throw new Error('Configure a notice version and retention duration from 7 to 3650 days.');
  }
  const accounts = mode === 'public' ? null : loadStaffAccounts(env.HOUZEY_STAFF_AUTH_FILE, localPassword);
  return { mode, filename, noticeVersion, retentionDays, publicOrigin, staffOrigin, accounts,
    publicPort: portValue(env.HOUZEY_INTAKE_PORT, 8803), staffPort: portValue(env.HOUZEY_STAFF_PORT, 8802) };
}

function listen(server, port) {
  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(port, '127.0.0.1', () => {
      server.removeListener('error', reject);
      resolve();
    });
  });
}

function closeServer(server) {
  return new Promise(resolve => server.close(resolve));
}

export async function startIntake(config = intakeConfig()) {
  if (config.filename !== ':memory:') mkdirSync(dirname(config.filename), { recursive: true, mode: 0o700 });
  const store = openLeads(config.filename, config);
  const options = { requestTimeout: 15000, headersTimeout: 8000, keepAliveTimeout: 5000 };
  const servers = {};
  try {
    store.purgeExpired();
    if (config.mode !== 'staff') {
      servers.public = createServer(options, publicHandler(store, config.publicOrigin));
      await listen(servers.public, config.publicPort);
    }
    if (config.mode !== 'public') {
      servers.staff = createServer(options, staffHandler(store, config.staffOrigin, config.accounts));
      await listen(servers.staff, config.staffPort);
    }
  } catch (error) {
    await Promise.all(Object.values(servers).map(closeServer));
    store.close();
    throw error;
  }
  const cleanup = setInterval(() => {
    try { store.purgeExpired(); }
    catch (error) { reportError(error, 'retention'); }
  }, 3_600_000);
  cleanup.unref();
  return { servers, async close() {
    clearInterval(cleanup);
    await Promise.all(Object.values(servers).map(closeServer));
    store.close();
  } };
}
